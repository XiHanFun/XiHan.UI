/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { NavIntent, NormalizeProps, PressHandlers, PropTypes, SelectionOrder, Service } from '@xihan-ui/core'
import type { ListboxApi, ListboxItemProps, ListboxNodeMeta, ListboxSchema } from './listbox.types'
import { applySelection, contains, createPressTracker, dataAttr, focusItem, indexOfValue, isItemDisabled, ITEM_VALUE_ATTR, itemQuerySelector, itemValue, matchTypeahead, navigateItems, navIntentFromKey, queryItems, toggleSelectAll } from '@xihan-ui/core'
import { LISTBOX_EN_US } from '../locale/en-US'
import { decodeMetas, decodeValues, keyedGetters, valueCodecOf } from '../shared/collection/value-codec'
import { assertCollectionVirtualizer, virtualCollectionAria, virtualCollectionMatch, virtualCollectionTarget } from '../shared/collection/virtual-collection'
import { disabledByFieldset } from '../shared/dom/fieldset-disabled'
import { resolveTranslations } from '../shared/translations'
import { listboxAnatomy, listboxItemQuery, listboxItemText } from './listbox.anatomy'

const parts = listboxAnatomy.build()

/**
 * 值边界之外的那一层：作者的值在这里解回原值、收进来的值编成键，里面的 connectListboxKeys 只认键。
 * V 是作者那一侧的值类型，由根组件按 value / collection 推断后交下来。
 */
export function connectListbox<T extends PropTypes, V = string>(
  service: Service<ListboxSchema>,
  normalize: NormalizeProps<T>,
): ListboxApi<T, V> {
  const api = connectListboxKeys(service, normalize)
  const codec = valueCodecOf(service.scope)
  return {
    ...api,
    collection: decodeMetas(codec, api.collection, service.prop('collection')),
    value: decodeValues(codec, api.value),
    focusedValue: api.focusedValue == null ? null : codec.value(api.focusedValue),
    isSelected: value => api.isSelected(codec.key(value)),
    setValue: next => api.setValue(next.map(codec.key)),
    select: value => api.select(codec.key(value)),
    toggle: value => api.toggle(codec.key(value)),
    // 收值的 getter 按名单换成先编码的版本
    ...keyedGetters(codec, api, ['getItemProps', 'getItemPrefixProps', 'getItemTextProps', 'getItemDescriptionProps', 'getItemSuffixProps', 'getItemIndicatorProps']),
  } as ListboxApi<T, V>
}

/** 列表框 connect 的主体：按状态算出各部件的属性，并实现键盘导航、连打检索与点击选中。 */
function connectListboxKeys<T extends PropTypes>(
  service: Service<ListboxSchema>,
  normalize: NormalizeProps<T>,
): ListboxApi<T> {
  const { context, prop, send, refs, scope } = service
  const value = context.get('value')
  const focusedValue = context.get('focusedValue') ?? null
  const anchorValue = context.get('anchorValue') ?? null
  const listDisabled = !!prop('disabled')
  // 只因原生 fieldset 而禁用时，里面的原生控件已由浏览器停用，不另写 disabled
  const nativeDisabled = listDisabled && !disabledByFieldset(prop)
  const readOnly = !!prop('readOnly')
  const invalid = !!prop('invalid')
  const loading = !!prop('loading')
  // 集合交给库时相位由库判；条目手写时库数不出有几条
  const counted = prop('collection') != null
  // 只读与禁用都改不了选中值，区别在于禁用连焦点带都退出
  const editable = !listDisabled && !readOnly
  const orientation = prop('orientation') ?? 'vertical'
  const dir = prop('dir') ?? 'ltr'
  const loop = prop('loop') ?? true
  const typeaheadOn = prop('typeahead') ?? true
  const mode = prop('selectionMode') ?? 'single'
  const multiselectable = mode !== 'single'
  const ids = scope.ids('listbox', 'label', 'content')

  // roving tabindex 锚点：焦点在列表内跟焦点走，否则落在选中集合的第一个。
  // 不取文档序里最靠前的选中项，那要查 DOM，而 connect 在 render 期求值、此时 DOM 尚不存在
  const anchor = focusedValue ?? value[0] ?? null

  // collection 推出的条目元信息：显示文本与禁用都在这里定案，条目部件只报 value
  const collection: ListboxNodeMeta[] = (prop('collection') ?? []).map(node => ({
    value: node.value,
    key: node.value,
    label: node.label ?? node.value,
    disabled: !!node.disabled,
    tone: node.tone ?? null,
    description: node.description ?? null,
  }))
  const metaOf = new Map(collection.map(meta => [meta.value, meta]))
  const indexOf = new Map(collection.map((meta, index) => [meta.value, index]))
  const virtualizer = prop('virtualizer')
  assertCollectionVirtualizer('Listbox', virtualizer, collection.length, counted)
  const empty = counted && collection.length === 0

  const isSelected = (v: string): boolean => value.includes(v)
  /** 条目禁用：整列禁用一票通过，其次看部件上写的，再没有就回 collection 里查。 */
  const isDisabled = (item: ListboxItemProps): boolean =>
    listDisabled || (item.disabled ?? metaOf.get(item.value)?.disabled ?? false)

  /**
   * 条目语气：只认 collection 里这一条自己写的那族色，根上的 tone 不下发。
   * 没有 collection 时返回 undefined，作者直接写在部件上的 data-tone 原样留着
   * （连接层发 undefined 表示「这一条我不给」，不撤作者写过的属性）。
   */
  const itemTone = (item: ListboxItemProps): string | undefined =>
    metaOf.get(item.value)?.tone ?? undefined

  // 按压通道：真源是机器 context 里「正被按住的那一个」（条目按 value 记，取下一页只记 part），各自合成一份跟踪器；
  // Space / Enter 与触屏按住投影 data-pressed，指针按住由 :active 表出，家族配方两者同一档。
  // 条目自身的禁用只有 connect 知道（部件声明或 collection），随 PRESS.START 带给机器的 canPress 守卫
  const pressedPart = context.get('pressedPart')
  const pressedValue = context.get('pressedValue')
  const press = (part: 'item' | 'load-more-trigger', value?: string, disabled?: boolean): PressHandlers => createPressTracker({
    isPressed: () => context.get('pressedPart') === part && context.get('pressedValue') === (value ?? null),
    onChange: down => send(down ? { type: 'PRESS.START', part, value, disabled } : { type: 'PRESS.END', part, value }),
  })

  // item / item-text / item-indicator 共用同一份状态标记
  const stateAttrs = (item: ListboxItemProps): Record<string, string | undefined> => ({
    'data-state': isSelected(item.value) ? 'checked' : 'unchecked',
    'data-disabled': dataAttr(isDisabled(item)),
    'data-highlighted': dataAttr(focusedValue === item.value),
  })

  const groupLabelId = (group: string): string => scope.partId(listboxAnatomy.name, `group-label:${group}`)

  /** 按文档序现读可见条目；hidden 条目或 hidden 分组不参与导航、连打与全选。 */
  const items = (content: HTMLElement): HTMLElement[] =>
    queryItems(content, listboxItemQuery).filter(item => item.closest('[hidden]') == null)

  /** 事件目标所在的列表容器。 */
  const contentOf = (el: HTMLElement): HTMLElement | null => el.closest<HTMLElement>(parts.content.selector)

  // 把焦点移到该条目并上报机器；元素不是条目时返回 null，否则返回条目的 value
  const focusValue = (el: HTMLElement | null): string | null => {
    const next = itemValue(el)
    // 元素没有条目身份：不动
    if (next == null)
      return null
    focusItem(el)
    send({ type: 'ITEM.FOCUS', value: next })
    return next
  }

  // 虚拟列表的落点：目标可能还没渲染，先上报机器，再让虚拟器滚到并聚焦它
  const focusVirtualTarget = (target: { index: number, value: string } | null): string | null => {
    // 没有落点：不动，返回 null
    if (!target || !virtualizer)
      return null
    send({ type: 'ITEM.FOCUS', value: target.value })
    virtualizer.focusIndex(target.index, { align: 'auto', selector: itemQuerySelector(listboxItemQuery) })
    return target.value
  }

  /** 方向键落点：以锚点为起点在活 DOM 上求解，禁用条目跳过。 */
  const focusBy = (content: HTMLElement, intent: NavIntent): string | null => {
    // 虚拟列表：全部数据在 collection 里，按集合求落点；普通列表按 DOM 里现有条目求
    if (virtualizer) {
      return focusVirtualTarget(virtualCollectionTarget(collection, anchor, intent, {
        value: item => item.value,
        disabled: item => item.disabled,
        loop,
      }))
    }
    return focusValue(navigateItems(items(content), anchor, intent, { loop }))
  }

  /** 连打检索落点：从当前锚点的下一个绕一圈查找，未命中保持原状。 */
  const focusMatch = (content: HTMLElement, query: string): void => {
    // 虚拟列表：按集合里的文字检索；普通列表按 DOM 里现有条目检索
    if (virtualizer) {
      focusVirtualTarget(virtualCollectionMatch(collection, anchor, query, {
        value: item => item.value,
        text: item => item.label,
        disabled: item => item.disabled,
        loop,
      }))
      return
    }
    const list = items(content)
    focusValue(matchTypeahead(list, indexOfValue(list, anchor), query, {
      text: listboxItemText,
      skip: isItemDisabled,
    }))
  }

  /** 确认键：作用于焦点所在的非禁用条目。只读时只搬焦点、不改值。 */
  const commit = (content: HTMLElement, kind: 'replace' | 'toggle'): void => {
    // 没有焦点条目，或列表是只读 / 禁用：只搬焦点，不改选中
    if (focusedValue == null || !editable)
      return
    // 虚拟列表的条目未必都在 DOM 里，禁用状态查集合元信息
    if (virtualizer) {
      // 焦点条目是禁用的：不确认
      if (metaOf.get(focusedValue)?.disabled)
        return
    }
    else {
      const el = items(content).find(item => itemValue(item) === focusedValue)
      // DOM 里找不到焦点条目，或它是禁用的：不确认
      if (!el || isItemDisabled(el))
        return
    }
    send({ type: kind === 'toggle' ? 'ITEM.TOGGLE' : 'ITEM.SELECT', value: focusedValue })
  }

  /** 区间连选与全选共用的全序与禁用判定：虚拟列表取集合顺序，普通列表取 DOM 顺序；选中集合怎么算归原语。 */
  const orderOf = (content: HTMLElement): SelectionOrder => {
    // 虚拟列表：顺序与禁用都取自 collection；普通列表现读 DOM
    if (virtualizer) {
      const disabled = new Set(collection.filter(item => item.disabled).map(item => item.value))
      return {
        items: collection.map(item => item.value),
        isDisabled: (itemValue: string) => disabled.has(itemValue),
      }
    }
    const list = items(content)
    const disabled = new Set(list.filter(el => isItemDisabled(el)).map(itemValue).filter((v): v is string => v != null))
    return {
      items: list.map(itemValue).filter((v): v is string => v != null),
      isDisabled: (value: string) => disabled.has(value),
    }
  }

  /** 区间连选：以区间起点为端点，整段替换原选中，段内禁用条目不入选。 */
  const extendTo = (content: HTMLElement, to: string): void => {
    // 只读或禁用：不改选中
    if (!editable)
      return
    const next = applySelection({
      state: { selected: value, anchor: anchorValue ?? to },
      mode: 'multiple',
      value: to,
      extend: true,
      ...orderOf(content),
    })
    send({ type: 'VALUE.SET', value: [...next.selected] })
  }

  /** 全选/取消全选；取消时保留选中的禁用条目。 */
  const selectAll = (content: HTMLElement): void => {
    // 只读或禁用：不改选中
    if (!editable)
      return
    const next = toggleSelectAll({ selected: value, anchor: anchorValue }, orderOf(content))
    send({ type: 'VALUE.SET', value: [...next.selected] })
  }

  return {
    value,
    valueKeys: value,
    collection,
    selectionMode: mode,
    focusedValue,
    disabled: listDisabled,
    readOnly,
    invalid,
    loading,
    translations: resolveTranslations(LISTBOX_EN_US, prop('translations')),
    isSelected,
    setValue: next => send({ type: 'VALUE.SET', value: next }),
    select: v => send({ type: 'ITEM.SELECT', value: v }),
    toggle: v => send({ type: 'ITEM.TOGGLE', value: v }),

    getRootProps: () => normalize.element({
      ...parts.root.attrs,
      'data-orientation': orientation,
      // 两个视觉轴打在根上，条目与勾选标记从这里继承私有槽，子部件不重复标注
      'data-tone': prop('tone'),
      'data-size': prop('size'),
      'data-disabled': dataAttr(listDisabled),
      'data-readonly': dataAttr(readOnly),
      'data-invalid': dataAttr(invalid),
      'data-loading': dataAttr(loading),
    }),

    getLabelProps: () => normalize.element({
      ...parts.label.attrs,
      'id': ids.label,
      'data-disabled': dataAttr(listDisabled),
    }),

    // 键盘在 content 上收口，靠冒泡统一处理
    getContentProps: () => normalize.element({
      ...parts.content.attrs,
      'id': ids.content,
      'role': 'listbox',
      'aria-labelledby': prop('labelled') ? ids.label : undefined,
      'aria-label': prop('ariaLabel'),
      'aria-multiselectable': multiselectable ? 'true' : 'false',
      'aria-orientation': orientation,
      'aria-disabled': listDisabled ? 'true' : 'false',
      'aria-readonly': readOnly ? 'true' : 'false',
      'aria-invalid': invalid ? 'true' : 'false',
      // 取数在途的播报归列表本体：两个相位占位自己不带 role
      'aria-busy': loading ? 'true' : undefined,
      // 零候选不保留一副空框；状态文案由 content 外的 empty / loading 承接。
      'hidden': empty || undefined,
      // 焦点在列表外时容器进 Tab 序列，onFocus 再转投给条目。
      // 判据只能用 focusedValue：anchor 可能指向一个不存在的条目，那时没有条目认领 tabindex=0
      'tabindex': !empty && focusedValue == null ? 0 : -1,
      'data-orientation': orientation,
      'data-disabled': dataAttr(listDisabled),
      'data-readonly': dataAttr(readOnly),
      'data-invalid': dataAttr(invalid),
      'data-xh-virtualized': dataAttr(virtualizer != null),
      // 键盘在 content 上统一处理：Ctrl/Cmd+A 全选，Ctrl/Cmd+Space 切换，方向键移动并可 Shift 扩选，Enter / 空格确认，其余字符走连打检索
      'onKeyDown': (event: KeyboardEvent) => {
        // 整列禁用：不响应键盘
        if (listDisabled)
          return
        const content = event.currentTarget as HTMLElement
        const key = event.key
        const command = event.ctrlKey || event.metaKey

        // Ctrl/Cmd + A 全选，单选列表不接这个键
        if (command && !event.altKey && (key === 'a' || key === 'A')) {
          // 单选列表没有全选
          if (!multiselectable)
            return
          event.preventDefault()
          // 按住不放会连发 keydown，这是切换：重复执行会来回翻转
          if (event.repeat)
            return
          selectAll(content)
          return
        }
        // Ctrl/Cmd + Space：只切换焦点条目，不动其余选中
        if (command && key === ' ') {
          // 单选列表没有「只切换不替换」
          if (!multiselectable)
            return
          event.preventDefault()
          // 按住不放会连发 keydown，这是切换：重复执行会来回翻转
          if (event.repeat)
            return
          commit(content, 'toggle')
          return
        }
        // 方向键：带 Ctrl/Cmd/Alt 的组合不算导航，Shift 例外（多选扩选）。
        // 按键名判而不走 navIntentFromKey 的事件重载：那个重载对任何修饰键都返回 null，会吞掉 Shift 扩选
        const intent = command || event.altKey ? null : navIntentFromKey(key, { axis: orientation, dir })
        // 方向键：移动焦点；多选下 Shift+前后键同时切换沿途条目的选中
        if (intent) {
          event.preventDefault()
          const next = focusBy(content, intent)
          // 扩选只认前后一步，Shift+Home/End 只搬焦点
          if (next != null && event.shiftKey && multiselectable && editable && (intent === 'next' || intent === 'prev'))
            send({ type: 'ITEM.TOGGLE', value: next })
          return
        }
        // Enter：多选切换、其余替换焦点条目的选中
        if (key === 'Enter') {
          event.preventDefault()
          commit(content, mode === 'multiple' ? 'toggle' : 'replace')
          return
        }
        // 连打检索只搬焦点、不改选中。缓冲区空时 push(' ') 返回 null，空格才落到下面当确认键
        const query = typeaheadOn && !command && !event.altKey ? refs.get('typeahead').push(key) : null
        // 连打检索命中：只搬焦点，不改选中
        if (query != null) {
          event.preventDefault()
          focusMatch(content, query)
          return
        }
        // 缓冲区为空时的空格：当作确认键
        if (key === ' ') {
          event.preventDefault()
          commit(content, mode === 'multiple' ? 'toggle' : 'replace')
        }
      },
      /** 焦点从列表外进入时转投给条目：优先落在首个可停留的选中项，否则落在首个可停留条目。 */
      'onFocus': (event: FocusEvent) => {
        const content = event.currentTarget as HTMLElement
        // 只接管从列表外进来的焦点
        if (contains(content, event.relatedTarget as Node | null))
          return
        // 虚拟列表：从 collection 里挑选中项或首项，经虚拟器聚焦
        if (virtualizer) {
          const selected = collection.find(item => isSelected(item.value) && !item.disabled)
          const target = selected
            ? { index: indexOf.get(selected.value)!, value: selected.value }
            : virtualCollectionTarget(collection, null, 'first', {
                value: item => item.value,
                disabled: item => item.disabled,
              })
          focusVirtualTarget(target)
          return
        }
        const list = items(content)
        // 焦点落在首个可停留的选中项上，取不到则退回首个可停留条目
        const selected = list.find((el) => {
          const v = itemValue(el)
          return v != null && isSelected(v) && !isItemDisabled(el)
        })
        // 落点条目自己的 onFocus 会把锚点接过去
        focusItem(selected ?? navigateItems(list, null, 'first'))
      },
      /** 焦点离开整个列表时清掉焦点锚点与检索缓冲。 */
      'onFocusOut': (event: FocusEvent) => {
        const content = event.currentTarget as HTMLElement
        // 焦点只是在列表内部换了条目：不算离开
        if (contains(content, event.relatedTarget as Node | null))
          return
        send({ type: 'LIST.BLUR' })
      },
    }),

    // 空态占位：放在 root 里、content 的兄弟（role=listbox 只许拥有 option 与 group）。
    // 给了 collection 才由连接层判定露不露面；条目手写时库数不出有几条，那一档不写 hidden，归作者自己收放。
    // 取数在途时让位给在途占位，两者不同屏
    getEmptyProps: () => normalize.element({
      ...parts.empty.attrs,
      // 占位态家族配方按它画排版、淡入与 [hidden]（与在途、错误占位同一副）
      'data-xh-placeholder': 'empty',
      'data-disabled': dataAttr(listDisabled),
      'hidden': counted ? (loading || collection.length > 0) || undefined : loading || undefined,
    }),

    // 在途占位：与空态占位同一个位置、同一套收放判据，只是条件相反。
    // 已经有条目可看时不顶上来，翻下一页的回执归 load-more-trigger
    getLoadingProps: () => normalize.element({
      ...parts.loading.attrs,
      'data-xh-placeholder': 'loading',
      // 首次加载的那枚环由加载环配方画，随 data-loading 淡入淡出
      'data-xh-loading-ring': '',
      'data-loading': dataAttr(loading),
      'data-disabled': dataAttr(listDisabled),
      'hidden': counted ? (!loading || collection.length > 0) || undefined : !loading || undefined,
    }),

    // 取下一页的入口：还有没有下一页只有作者知道，露不露面与点了做什么都归他，
    // 连接层只焊死「在途中与整列禁用点不动」。
    // 它是铺满一行的独立动作条目（load-more trigger）：接 Action Control 的 row 档、ghost 形态，
    // 宽度由容器给、高度随内容、按下只换面不缩放；悬停 / 按下 / 禁用面与粗指针热区由家族给，档位随 size
    getLoadMoreTriggerProps: () => {
      const handlers = press('load-more-trigger')
      return normalize.button({
        ...parts['load-more-trigger'].attrs,
        'data-xh-action-control': '',
        'data-xh-action-profile': 'row',
        'data-xh-action-variant': 'ghost',
        'data-xh-action-display': 'always',
        'data-xh-action-size': prop('size') ?? 'md',
        'type': 'button',
        'disabled': loading || nativeDisabled || undefined,
        'data-loading': dataAttr(loading),
        'data-disabled': dataAttr(listDisabled),
        // Space / Enter 与触屏按住投影 data-pressed，家族的按下面同时认它与指针 :active
        'data-pressed': dataAttr(pressedPart === 'load-more-trigger'),
        'onKeyDown': handlers.onKeyDown,
        'onKeyUp': handlers.onKeyUp,
        'onBlur': handlers.onBlur,
        'onPointerDown': handlers.onPointerDown,
        'onPointerUp': handlers.onPointerUp,
        'onPointerCancel': handlers.onPointerCancel,
      })
    },

    getGroupProps: group => normalize.element({
      ...parts.group.attrs,
      'role': 'group',
      // 分组标题经 aria-labelledby 关联
      'aria-labelledby': groupLabelId(group.value),
      'data-disabled': dataAttr(listDisabled),
    }),

    getGroupLabelProps: group => normalize.element({
      ...parts['group-label'].attrs,
      'id': groupLabelId(group.value),
      'data-disabled': dataAttr(listDisabled),
    }),

    // 条目走 Collection Item 的 overlay 语境，与树选择同一种选中读法：网格、尺寸档、悬停 / 高亮 / 按下面
    // 与选中（透明底 + 行尾对号）都由家族配方按 aria-selected / aria-disabled 给出，皮肤只映射公开槽
    getItemProps: (item) => {
      const handlers = press('item', item.value, isDisabled(item))
      return normalize.element({
        ...parts.item.attrs,
        ...stateAttrs(item),
        'data-xh-collection-item': '',
        'data-xh-collection-size': prop('size') ?? 'md',
        'data-xh-collection-context': 'overlay',
        // 该条自身的性质；家族据此换字与悬停 / 按下的面，禁用与选中压过它
        'data-tone': itemTone(item),
        // 导航、检索与选中的条目身份
        [ITEM_VALUE_ATTR]: item.value,
        ...virtualCollectionAria(indexOf.get(item.value), collection.length),
        'role': 'option',
        // 未选中也显式输出 false
        'aria-selected': isSelected(item.value) ? 'true' : 'false',
        // 用 aria-disabled 而非原生 disabled，禁用条目仍可聚焦
        'aria-disabled': isDisabled(item) ? 'true' : 'false',
        // Space / Enter 与触屏按住投影 data-pressed，家族的按下面同时认它与指针 :active
        'data-pressed': dataAttr(pressedPart === 'item' && pressedValue === item.value),
        // roving tabindex：整组只有锚点条目留在 Tab 序列内
        'tabindex': anchor === item.value ? 0 : -1,
        // 点击：禁用 / 只读不响应；单选直接选中，多选切换，extended 看修饰键
        'onClick': (event: MouseEvent) => {
          // 条目禁用或列表只读：忽略点击
          if (isDisabled(item) || !editable)
            return
          // 单选：选中这一项
          if (mode === 'single') {
            send({ type: 'ITEM.SELECT', value: item.value })
            return
          }
          // 多选：点一下切换这一项
          if (mode === 'multiple') {
            send({ type: 'ITEM.TOGGLE', value: item.value })
            return
          }
          // extended：Shift 连选区间、Ctrl/Cmd 加选单个、裸点替换
          if (event.shiftKey) {
            const content = contentOf(event.currentTarget as HTMLElement)
            // 找不到所属列表容器：无法确定区间，不连选
            if (content)
              extendTo(content, item.value)
            return
          }
          send(event.ctrlKey || event.metaKey
            ? { type: 'ITEM.TOGGLE', value: item.value }
            : { type: 'ITEM.SELECT', value: item.value })
        },
        // 禁用条目被聚焦也记锚点，作为方向键起点
        'onFocus': () => send({ type: 'ITEM.FOCUS', value: item.value }),
        'onKeyDown': handlers.onKeyDown,
        'onKeyUp': handlers.onKeyUp,
        'onBlur': handlers.onBlur,
        'onPointerDown': handlers.onPointerDown,
        'onPointerUp': handlers.onPointerUp,
        'onPointerCancel': handlers.onPointerCancel,
      })
    },

    // 行首那一格：内容由作者给（图标、色块、头像）。纯装饰，可及名由条目文字承担
    getItemPrefixProps: item => normalize.element({
      ...parts['item-prefix'].attrs,
      ...stateAttrs(item),
      'data-xh-collection-slot': 'prefix',
      'aria-hidden': true,
    }),

    // 行尾那一格：内容同样由作者给（计数、徽标）。家族只管落位，不规定字号与颜色
    getItemSuffixProps: item => normalize.element({
      ...parts['item-suffix'].attrs,
      ...stateAttrs(item),
      'data-xh-collection-slot': 'suffix',
    }),

    getItemTextProps: item => normalize.element({
      ...parts['item-text'].attrs,
      ...stateAttrs(item),
      'data-xh-collection-slot': 'text',
    }),

    // 条目的第 2 行：跨 text 槽、走 muted 档，不跟语气
    getItemDescriptionProps: item => normalize.element({
      ...parts['item-description'].attrs,
      ...stateAttrs(item),
      'data-xh-collection-slot': 'description',
    }),

    // 单选与 extended（裸点击是换成这一项）的选中标记是家族网格行尾的对号，显隐由家族按 data-state='checked' 给；
    // multiple 换成行首勾选框，排在行首内容（item-prefix 的图标、头像）之前的 check-lead 列，
    // 一眼看得出点一下是勾上这一项、而不是换掉已选的那一项。方框里的勾由勾选标记配方画
    getItemIndicatorProps: item => normalize.element({
      ...parts['item-indicator'].attrs,
      'data-xh-glyph': '',
      ...stateAttrs(item),
      'data-xh-collection-slot': mode === 'multiple' ? 'check-lead' : 'indicator',
      'data-xh-check-mark': mode === 'multiple' ? (isSelected(item.value) ? 'checked' : 'unchecked') : undefined,
      'data-xh-check-mark-profile': mode === 'multiple' ? 'box' : undefined,
      'aria-hidden': true,
    }),
  }
}
