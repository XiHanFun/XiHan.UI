/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 select 相关实现。

import type { NavIntent, NormalizeProps, PressHandlers, PropTypes, Service } from '@xihan-ui/core'
import type { SelectApi, SelectItemProps, SelectNodeMeta, SelectSchema } from './select.types'
import { contains, createPressTracker, dataAttr, focusItem, focusSafely, indexOfValue, isItemDisabled, ITEM_VALUE_ATTR, itemQuerySelector, itemValue, matchTypeahead, navigateItems, navIntentFromKey, queryItems, VISUALLY_HIDDEN_STYLE } from '@xihan-ui/core'
import { SELECT_EN_US } from '../locale/en-US'
import { resolveMaxSelected } from '../shared/collection/max-selected'
import { connectSelectionTags } from '../shared/collection/selection-tags'
import { decodeMetas, decodeValues, encodeSelection, keyedGetters, valueCodecOf } from '../shared/collection/value-codec'
import { assertCollectionVirtualizer, virtualCollectionAria, virtualCollectionMatch, virtualCollectionTarget } from '../shared/collection/virtual-collection'
import { overlayContentMounted } from '../shared/disclosure/disclosure-mount'
import { overlayAnchorWidthVar, overlayAvailableSpaceVars, overlayFixedStyle, overlayPositioned } from '../shared/overlay/overlay'
import { resolveTranslations } from '../shared/translations'
import { selectAnatomy, selectItemQuery, selectItemText } from './select.anatomy'
import { SELECT_DEFAULT_MAX_TAG_COUNT, SELECT_DEFAULT_PLACEMENT } from './select.machine'

const parts = selectAnatomy.build()

// 指针亲手点亮过的条目：pointerleave 只收自己点的漆，键盘建立的高亮被指针路过不受影响
const pointerHot = new WeakSet<Element>()

/**
 * 值边界之外的那一层：作者的值在这里解回原值、收进来的值编成键，里面的 connectSelectKeys 只认键。
 * V 是作者那一侧的值类型，由根组件按 value / collection 推断后交下来。
 */
export function connectSelect<T extends PropTypes, V = string>(
  service: Service<SelectSchema>,
  normalize: NormalizeProps<T>,
): SelectApi<T, V> {
  const api = connectSelectKeys(service, normalize)
  const codec = valueCodecOf(service.scope)
  return {
    ...api,
    collection: decodeMetas(codec, api.collection, service.prop('collection')),
    value: decodeValues(codec, api.value),
    tags: decodeMetas(codec, api.tags),
    highlightedValue: api.highlightedValue == null ? null : codec.value(api.highlightedValue),
    setValue: next => api.setValue(encodeSelection(codec, next) ?? []),
    deselect: value => api.deselect(codec.key(value)),
    // 收值的 getter 按名单换成先编码的版本
    ...keyedGetters(codec, api, ['getTagProps', 'getItemDeleteTriggerProps', 'getItemProps', 'getItemPrefixProps', 'getItemTextProps', 'getItemDescriptionProps', 'getItemSuffixProps', 'getItemIndicatorProps']),
  } as SelectApi<T, V>
}

function connectSelectKeys<T extends PropTypes>(
  service: Service<SelectSchema>,
  normalize: NormalizeProps<T>,
): SelectApi<T> {
  const { state, prop, send, context, refs, scope } = service
  const translations = resolveTranslations(SELECT_EN_US, prop('translations'))
  const open = state.get() === 'open'
  const ids = scope.ids('select', 'label', 'trigger', 'content', 'value-text')
  // 分组标题的 id：group 与 group-label 靠这一个值互相认领
  const groupLabelId = (group: string): string => scope.partId(selectAnatomy.name, `group-label:${group}`)

  // 带 Ctrl/Meta/Alt 的组合不归连打检索管，否则 Ctrl+A / Cmd+R 会被 preventDefault 吞掉；
  // Shift+字母是大写字母，仍参与检索。
  const isTypeaheadEvent = (event: KeyboardEvent): boolean =>
    !event.ctrlKey && !event.metaKey && !event.altKey
  const stateAttr = open ? 'open' : 'closed'
  // 位置由引擎写进 context，这里只读结果，不量 DOM、不调引擎
  const position = context.get('position')
  const placement = position?.placement ?? prop('placement') ?? SELECT_DEFAULT_PLACEMENT
  const multiple = !!prop('multiple')
  const value = context.get('value')

  // collection 推出的条目元信息：显示文本与禁用都在这里定案，条目部件只报 value
  const collection: SelectNodeMeta[] = (prop('collection') ?? []).map(node => ({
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
  // lazyMount 第一次展开之前、unmountOnExit 收起之后，列表内容不在 DOM 里：收起态连打与选中文字都只能按 collection 算。
  // unmountOnExit 收起后一律按数据算，不看退场动画播没播完，同一下按键不因时机不同落到两条路上
  const listDetached = (!!prop('lazyMount') && !context.get('opened')) || (!!prop('unmountOnExit') && !open)
  assertCollectionVirtualizer('Select', virtualizer, collection.length, prop('collection') != null)

  // 给了 collection 就当场按数据算，首帧即准；没给才读机器现查 DOM 后回填的那一份。
  // 两条路都保证与 value 逐项等长对齐，查不到的那一项退回值本身。
  const valueText = prop('collection')
    ? value.map(v => metaOf.get(v)?.label ?? v)
    : context.get('valueText')
  const placeholder = prop('placeholder') ?? null
  // 多选把各项文本连起来显示；分隔符固定，作者要别的排版就自己渲染 valueText
  const displayText = valueText.length > 0 ? valueText.join(', ') : placeholder ?? ''
  // roving tabindex 与方向键起点共用这一个锚点；收起时为 null（条目此刻不可达）
  const highlighted = context.get('highlightedValue') ?? null
  const disabled = !!prop('disabled')
  const readOnly = !!prop('readOnly')
  // 形态默认落 outline：不写时 root 与 positioner 如实投影，皮肤不再依赖缺省档；标签的形态也从这个常量派
  const variant = prop('variant') ?? 'outline'
  // 标签形态：与 value/valueText 同序，maxTagCount 只截可见的、余数进 overflowCount 并合成 overflow-tag 那一枚。
  // 删除钮摘值回到机器：只读时 VALUE.SET 被 isReadOnly 守卫挡下
  const selectionTags = connectSelectionTags({
    entries: value.map((v, i) => ({ key: v, label: valueText[i] ?? v })),
    maxTagCount: prop('maxTagCount') ?? SELECT_DEFAULT_MAX_TAG_COUNT,
    overflowTag: translations.overflowTag,
    deleteItem: translations.deleteItem,
    variant,
    tone: prop('tone'),
    size: prop('size'),
    disabled,
    readOnly,
    onDelete: v => send({ type: 'VALUE.SET', value: value.filter(x => x !== v) }),
  }, normalize)
  const tags = selectionTags.visible.map(tag => ({ value: tag.key, key: tag.key, label: tag.label }))
  const { overflowCount, overflowText } = selectionTags
  const loading = !!prop('loading')
  // 整表取数失败：在途优先，失败提示只在不在途时露出
  const failed = !!prop('error') && !loading
  // 集合交给库时相位由库判；条目手写时库数不出有几条
  const counted = prop('collection') != null
  const invalid = !!prop('invalid')
  // 只读与禁用都改不了选中值，区别在于禁用连浮层都展不开
  const interactive = !disabled && !readOnly
  const canClear = interactive && value.length > 0
  const loop = prop('loop') ?? true
  const dir = prop('dir')

  /** 条目自身的禁用：部件上写的优先，没写就回 collection 里查。 */
  const ownDisabled = (item: SelectItemProps): boolean =>
    item.disabled ?? metaOf.get(item.value)?.disabled ?? false

  const maxSelected = multiple ? resolveMaxSelected(prop('maxSelected')) : null
  /** 多选已到上限：没选中的条目加不进去，已选的仍能点掉。 */
  const full = maxSelected != null && value.length >= maxSelected
  const blockedByLimit = (v: string): boolean => full && !value.includes(v)

  /** 这一条此刻按下去能不能改值：自身禁用，或选满后加不进去。条目的禁用面、导航、点击与确认键都按它。 */
  const itemDisabled = (item: SelectItemProps): boolean => ownDisabled(item) || blockedByLimit(item.value)

  /**
   * 条目语气：只认 collection 里这一条自己写的那族色，根上的 tone 不下发。
   * 没有 collection 时返回 undefined，作者直接写在部件上的 data-tone 原样留着
   * （连接层发 undefined 表示「这一条我不给」，不撤作者写过的属性）。
   */
  const itemTone = (item: SelectItemProps): string | undefined =>
    metaOf.get(item.value)?.tone ?? undefined

  // 按压通道：真源是机器 context 里「正被按住的那一个」（条目按 value 记，清空按钮只记 part），各自合成一份跟踪器；
  // Space / Enter 与触屏按住投影 data-pressed，指针按住由 :active 表出，家族配方两者同一档。
  // 条目自身的禁用只有 connect 知道（部件声明或 collection），随 PRESS.START 带给机器的 canPress 守卫
  const pressedPart = context.get('pressedPart')
  const pressedValue = context.get('pressedValue')
  const press = (part: 'item' | 'clear-trigger', value?: string, disabled?: boolean): PressHandlers => createPressTracker({
    isPressed: () => context.get('pressedPart') === part && context.get('pressedValue') === (value ?? null),
    onChange: down => send(down ? { type: 'PRESS.START', part, value, disabled } : { type: 'PRESS.END', part, value }),
  })

  // item / item-text / item-indicator 共用同一份状态标记，样式层各处一致
  const itemStateAttrs = (item: SelectItemProps): Record<string, string | undefined> => ({
    'data-state': value.includes(item.value) ? 'checked' : 'unchecked',
    'data-disabled': dataAttr(itemDisabled(item)),
  })

  /**
   * 条目集合只在事件那一刻读活 DOM，顺序即文档序。
   * 收起态条目虽 hidden 但仍在文档里，查询照样命中，收起态连打靠这一点。
   */
  const items = (): HTMLElement[] => queryItems(refs.get('getContentEl')(), selectItemQuery)

  /** 连打检索落点：从当前起点的下一个绕一圈找，禁用条目跳过；未命中返回 null。 */
  const match = (query: string, from: string | null): HTMLElement | null => {
    const list = items()
    return matchTypeahead(list, indexOfValue(list, from), query, {
      text: selectItemText,
      skip: isItemDisabled,
    })
  }

  /** 按 collection 数据连打检索：虚拟列表恒走这条；列表内容不在 DOM 里（lazyMount 还没展开过、unmountOnExit 收起后）时收起态连打也走这条。 */
  const matchCollection = (query: string, from: string | null): { index: number, value: string } | null => {
    return virtualCollectionMatch(collection, from, query, {
      value: item => item.value,
      text: item => item.label,
      disabled: item => item.disabled || blockedByLimit(item.value),
      loop,
    })
  }

  const highlightEl = (el: HTMLElement | null): void => {
    const next = itemValue(el)
    if (next == null)
      return
    focusItem(el)
    send({ type: 'ITEM.HIGHLIGHT', value: next })
  }

  /** 方向键落点：起点用锚点，终点用活 DOM 算，禁用条目自动跳过。 */
  const highlightBy = (intent: NavIntent): void => {
    if (virtualizer) {
      const target = virtualCollectionTarget(collection, highlighted, intent, {
        value: item => item.value,
        disabled: item => item.disabled || blockedByLimit(item.value),
        loop,
      })
      if (target) {
        send({ type: 'ITEM.HIGHLIGHT', value: target.value })
        virtualizer.focusIndex(target.index, { align: 'auto', selector: itemQuerySelector(selectItemQuery) })
      }
      return
    }
    highlightEl(navigateItems(items(), highlighted, intent, { loop }))
  }

  /** 确认键：认高亮所在的条目，自报禁用的不认。 */
  const activate = (event: KeyboardEvent): void => {
    if (highlighted == null || !interactive)
      return
    if (virtualizer) {
      if (metaOf.get(highlighted)?.disabled || blockedByLimit(highlighted))
        return
    }
    else {
      const el = items().find(item => itemValue(item) === highlighted)
      if (!el || isItemDisabled(el))
        return
    }
    event.preventDefault()
    send({ type: 'ITEM.SELECT', value: highlighted })
  }

  return {
    open,
    collection,
    value,
    valueKeys: value,
    valueText,
    displayText,
    multiple,
    error: failed,
    translations,
    invalid,
    readOnly,
    canClear,
    tags,
    overflowCount,
    maxSelected,
    overflowText,
    highlightedValue: highlighted,
    setOpen: (next) => {
      if (next !== open)
        send(next ? { type: 'OPEN', focus: 'selected' } : { type: 'CLOSE' })
    },
    setValue: next => send({ type: 'VALUE.SET', value: next }),
    clear: () => send({ type: 'VALUE.CLEAR' }),
    deselect: v => send({ type: 'VALUE.SET', value: value.filter(x => x !== v) }),
    // 三个视觉轴打在根与 positioner 上：触发器与条目各从就近的那一处继承私有槽，其余子部件不重复标注
    getRootProps: () => normalize.element({
      ...parts.root.attrs,
      'data-state': stateAttr,
      'data-variant': variant,
      'data-tone': prop('tone'),
      'data-size': prop('size'),
      'data-disabled': dataAttr(disabled),
      'data-readonly': dataAttr(readOnly),
      'data-invalid': dataAttr(invalid),
      'data-loading': dataAttr(loading),
    }),
    getLabelProps: () => normalize.element({
      ...parts.label.attrs,
      'id': ids.label,
      'data-disabled': dataAttr(disabled),
    }),
    // 盒：描边、底色与聚焦环由 Field Chrome 家族画在它身上，样式要认的状态因此在这里发全；
    // size 缺省 md，variant 与 root 同源
    getControlProps: () => normalize.element({
      ...parts.control.attrs,
      // 字段盒是清空钮显隐的宿主：可悬停的精细指针下，指针落在盒上或盒里有焦点时清空钮才显出
      'data-xh-action-owner': '',
      'data-xh-field-chrome': '',
      'data-xh-field-size': prop('size') ?? 'md',
      'data-variant': variant,
      'data-state': stateAttr,
      'data-disabled': dataAttr(disabled),
      'data-readonly': dataAttr(readOnly),
      'data-invalid': dataAttr(invalid),
    }),
    getTriggerProps: () => normalize.button({
      ...parts.trigger.attrs,
      'id': ids.trigger,
      'type': 'button',
      // trigger 是单体控件：用原生 disabled，不可聚焦也不派 click
      'disabled': disabled || undefined,
      // 按钮扮演 combobox（select-only 形态）：读屏据此播报「组合框，已折叠」并把 aria-controls 指向列表框
      'role': 'combobox',
      'aria-haspopup': 'listbox',
      'aria-expanded': open ? 'true' : 'false',
      'aria-controls': ids.content,
      // 名字 = 标签 + 当前值：aria-labelledby 优先级高于元素内容，只指 label 会挤掉 value-text。
      // 作者没写 label 时那段是悬空 IDREF，按 accname 规则跳过。
      'aria-labelledby': prop('labelled')
        ? `${ids.label} ${ids['value-text']}`
        : prop('ariaLabel') ? `${ids.trigger} ${ids['value-text']}` : ids['value-text'],
      'aria-label': prop('ariaLabel'),
      'aria-invalid': invalid ? 'true' : 'false',
      'aria-readonly': readOnly ? 'true' : 'false',
      'data-state': stateAttr,
      'data-disabled': dataAttr(disabled),
      'data-readonly': dataAttr(readOnly),
      'data-invalid': dataAttr(invalid),
      'data-placeholder': dataAttr(value.length === 0),
      'onClick': () => send({ type: 'TOGGLE', focus: 'selected' }),
      'onKeydown': (event: KeyboardEvent) => {
        // 收起态的键盘清空：Delete 清空全部，Backspace 单选清空、多选去掉最后一个
        if (canClear && (event.key === 'Delete' || event.key === 'Backspace')) {
          event.preventDefault()
          if (event.key === 'Delete' || !multiple)
            send({ type: 'VALUE.CLEAR' })
          else
            send({ type: 'VALUE.SET', value: value.slice(0, -1) })
          return
        }
        // 纵向轴且不收 Home/End；返回 null 的按键不归导航管，不得 preventDefault
        const intent = navIntentFromKey(event, { axis: 'vertical', home: false })
        if (intent) {
          event.preventDefault()
          send({ type: 'OPEN', focus: intent })
          return
        }
        // Enter 必须吞掉：按钮默认激活会再合成一次 click，展开会被那次 TOGGLE 关掉。
        // 键盘打开要有可见落点：无选中值时锚定首个条目，有选中仍定位到选中项
        if (event.key === 'Enter') {
          event.preventDefault()
          send({ type: 'OPEN', focus: value.length ? 'selected' : 'first' })
          return
        }
        // 收起态连打直接改选中值，不展开；缓冲区空时空格不算字符，落到下面按展开处理
        const query = isTypeaheadEvent(event) ? refs.get('typeahead').push(event.key) : null
        if (query != null) {
          event.preventDefault()
          const next = virtualizer || listDetached
            ? matchCollection(query, value.at(-1) ?? null)?.value ?? null
            : itemValue(match(query, value.at(-1) ?? null))
          if (next != null && interactive)
            send({ type: 'VALUE.SET', value: multiple ? (value.includes(next) ? value : [...value, next]) : [next] })
          return
        }
        if (event.key === ' ') {
          event.preventDefault()
          send({ type: 'OPEN', focus: value.length ? 'selected' : 'first' })
        }
      },
    }),
    getValueTextProps: () => normalize.element({
      ...parts['value-text'].attrs,
      // trigger 的 aria-labelledby 指过来，当前值才进得了可及名字
      'id': ids['value-text'],
      // 无选中：样式据此把占位文字画淡
      'data-placeholder': dataAttr(value.length === 0),
      'data-disabled': dataAttr(disabled),
    }),
    getIndicatorProps: () => normalize.element({
      ...parts.indicator.attrs,
      'aria-hidden': true,
      // 有值时清空钮顶上来，箭头让位：两个图标并排堆在框里，用户分不清点哪个
      'data-clearable': dataAttr(canClear),
      'data-state': stateAttr,
      'data-disabled': dataAttr(disabled),
    }),
    // 标签行：无选中时整个收起，皮肤据此让 value-text 回来显示占位文字；行怎么排归标签行家族配方
    getTagListProps: () => normalize.element({
      ...parts['tag-list'].attrs,
      'data-xh-tag-list': '',
      'hidden': value.length === 0 || undefined,
      'data-disabled': dataAttr(disabled),
      // 列表动效接上之前，首帧的标签直接呈现
      'data-instant': dataAttr(!context.get('tagListTracked')),
    }),
    // 标签本体就是 tag 的 root（data-scope="tag"），只多一个 data-value 记它代表哪个选中值
    getTagProps: ({ value: v }) => ({
      ...selectionTags.tag(v).getRootProps() as Record<string, unknown>,
      'data-value': v,
    }) as T['element'],
    // 折起来的那些合成一枚：也是 tag 的 root，data-count 记折了几枚；没有折起的就整个收起，不留空位
    getOverflowTagProps: () => ({
      ...selectionTags.overflow.getRootProps() as Record<string, unknown>,
      'data-count': String(overflowCount),
    }) as T['element'],
    // 两种标签的文字都落在 tag 的 label 上，截断规则挂在那一层
    getTagLabelProps: () => selectionTags.overflow.getLabelProps(),
    // 删除钮就是所在标签那份 tag 的 close-trigger：可及名、禁用与点按都由 tag 给，
    // 只读时点按送到机器的 VALUE.SET 被 isReadOnly 守卫挡下
    getItemDeleteTriggerProps: ({ value: v }) => selectionTags.tag(v).getCloseTriggerProps(),
    // 清空按钮是 trigger 的兄弟节点（按钮不能套按钮），点按只清值不碰开合；
    // 走 Action Control 的 field-inset ghost 档：字段底是 canvas，透明 → 悬停 100 → 按下 200，按 has-value 显隐
    getClearTriggerProps: () => {
      const handlers = press('clear-trigger')
      return normalize.button({
        ...parts['clear-trigger'].attrs,
        'data-xh-action-control': '',
        'data-xh-action-profile': 'field-inset',
        'data-xh-action-variant': 'ghost',
        'data-xh-action-display': 'has-value',
        'data-xh-action-size': prop('size') ?? 'md',
        'data-xh-action-has-value': dataAttr(canClear),
        // Space / Enter 与触屏按住投影 data-pressed，家族的按下面同时认它与指针 :active
        'data-pressed': dataAttr(pressedPart === 'clear-trigger'),
        'type': 'button',
        // 整个控件只占一个 Tab 位（trigger）：清空钮不进 Tab 序，但仍对读屏可见
        'tabindex': -1,
        'aria-label': translations.clearTrigger,
        // 清不了就整个收起，不灰留位
        'hidden': !canClear || undefined,
        // 拦掉默认聚焦，否则焦点会从 trigger 挪到这个按钮上；触屏按下仍要进按压通道
        'onPointerDown': (event: PointerEvent) => {
          if (event.button === 0)
            event.preventDefault()
          handlers.onPointerDown(event)
        },
        'onPointerUp': handlers.onPointerUp,
        'onPointerCancel': handlers.onPointerCancel,
        'onKeyDown': handlers.onKeyDown,
        'onKeyUp': handlers.onKeyUp,
        'onBlur': handlers.onBlur,
        'onClick': (event: MouseEvent) => {
          if (!canClear)
            return
          send({ type: 'VALUE.CLEAR' })
          // 按清空钮这一下单独通知：调用方常要在清空后重新查询，只看值变化分不出是清空还是删光了字
          prop('onClear')?.()
          // 键盘/程序化激活这一路没走 pointerdown，主动把焦点送回 trigger；
          // 适配器没挂触发按钮 ref 时按 id 在同一文档里找
          const doc = (event.currentTarget as HTMLElement | null)?.ownerDocument
          const trigger = refs.get('getTriggerEl')() ?? doc?.getElementById(ids.trigger) ?? null
          trigger?.focus()
        },
      })
    },
    getPositionerProps: () => normalize.element({
      ...parts.positioner.attrs,
      // 定位层被搬到 portal 落点，继承不到作者子树上的方向；作者没给就不写，交给落点处的继承
      'dir': prop('dir'),
      // 视觉轴在浮层这一侧再打一次：positioner 被搬到 portal 落点，继承不到根上的私有槽
      'data-variant': variant,
      'data-tone': prop('tone'),
      'data-size': prop('size'),
      'data-state': stateAttr,
      'data-placement': placement,
      // 锚点被滚出可视区时引擎会置 hidden，样式据此收起浮层
      // 锚点被滚出可视区时引擎置 hidden，样式据此收起浮层
      'data-hidden': dataAttr(position?.hidden),
      // 落位才露：皮肤基线把定位层藏着，带这个才显示。展开那几帧坐标还没算出来时就是藏的
      'data-positioned': dataAttr(overlayPositioned(position)),
      'style': {
        ...overlayFixedStyle(position),
        // content 继承这个高度上限，超出的条目在浮层内部滚
        ...overlayAvailableSpaceVars('select', position),
        // content 继承这个宽度下界，浮层至少与触发器同宽
        ...overlayAnchorWidthVar('select', position?.anchorWidth),
      },
    }),
    // 浮层的外壳：描边、底色、阴影画在它身上，键盘也在它上面收口（条目只管声明自己）。
    // 列表框语义与滚动都归 list——底部操作区要留在滚动之外，且 listbox 里不能塞按钮。
    // Escape 归消解层管，只有栈顶层响应。
    isContentMounted: overlayContentMounted(prop, context.get('opened'), open),
    getContentProps: () => normalize.element({
      ...parts.content.attrs,
      // 锚定瞬态浮层的内容面：皮肤按材质家族配方画 frosted 四件套与 1px 顶光
      'data-xh-material': 'frosted',
      'data-state': stateAttr,
      // 挂载时就开着的这一段直接呈现，不播进场
      'data-instant': dataAttr(context.get('openedAtMount')),
      'data-placement': placement,
      // Presence 会把视觉节点留到动画结束；逻辑关闭后立即退出交互与可访问树。
      'inert': !open || undefined,
      'aria-hidden': !open || undefined,
      // 收起时留在 DOM 只隐藏，不卸载作者节点
      'hidden': !open || undefined,
      'onKeydown': (event: KeyboardEvent) => {
        // 纵向列表：左右键返回 null，放行给页面滚动与读屏
        const intent = navIntentFromKey(event, { axis: 'vertical', dir })
        if (intent) {
          event.preventDefault()
          highlightBy(intent)
          return
        }
        // 不 preventDefault：列表让开，焦点按 Tab 序列自然离开
        if (event.key === 'Tab') {
          send({ type: 'CLOSE', src: 'tab' })
          return
        }
        // 取数失败、也没有条目可高亮时，确认键就是重试：重试钮不占 Tab 位，键盘从这里够得着它
        if (failed && highlighted == null && (event.key === 'Enter' || event.key === ' ')) {
          event.preventDefault()
          prop('onRetry')?.()
          return
        }
        if (event.key === 'Enter') {
          activate(event)
          return
        }
        // 多选下 Space 是切换选中的首选键，不让连打检索把它吃掉
        if (multiple && event.key === ' ') {
          activate(event)
          return
        }
        // 连打只移高亮不选中；键已被检索吞掉，一律拦下默认行为，否则空格会滚页
        const query = isTypeaheadEvent(event) ? refs.get('typeahead').push(event.key) : null
        if (query != null) {
          event.preventDefault()
          if (virtualizer) {
            const target = matchCollection(query, highlighted)
            if (target) {
              send({ type: 'ITEM.HIGHLIGHT', value: target.value })
              virtualizer.focusIndex(target.index, { align: 'auto', selector: itemQuerySelector(selectItemQuery) })
            }
          }
          else {
            highlightEl(match(query, highlighted))
          }
          return
        }
        if (event.key === ' ')
          activate(event)
      },
    }),
    // 列表框本体：滚动在这一层，底部操作区因此留在视口里不随条目滚走；
    // role=listbox 只许拥有 option 与 group，按钮那类东西放进 footer 才不违规
    getListProps: () => normalize.element({
      ...parts.list.attrs,
      'id': ids.content,
      'role': 'listbox',
      // 名字与 trigger 同源（标签 + 当前值）：无锚点时焦点歇在这儿，读屏只报得出容器的名字与角色。
      // 作者没渲染 label / value-text 时两段都是悬空 IDREF，按 accname 规则整条落空，
      // 名字退回下面那个可写的兜底
      'aria-labelledby': prop('labelled')
        ? `${ids.label} ${ids['value-text']}`
        : prop('ariaLabel') ? `${ids.trigger} ${ids['value-text']}` : ids['value-text'],
      'aria-label': translations.content,
      // 多选语义显式报出，读屏据此播报「可多选」
      'aria-multiselectable': multiple ? 'true' : 'false',
      // 取数在途的播报归列表本体：两个相位占位自己不带 role
      'aria-busy': loading ? 'true' : undefined,
      // 有锚点时 Tab 位归高亮条目；展开却无锚点时由容器兜底，否则列表没有任何 Tab 停靠点。
      // 收起态不需要兜底，外层 content 此时是 hidden。
      'tabindex': open && highlighted == null ? 0 : -1,
      'data-state': stateAttr,
    }),
    // 浮层底部的操作区：作者往里放「新建」「全选」这类按钮。
    // 它是 content 的子节点、list 的兄弟，故不在列表框的拥有关系里，方向键与连打检索也不认它
    getFooterProps: () => normalize.element({
      ...parts.footer.attrs,
      'data-state': stateAttr,
    }),
    // 分组容器：role=group 是 role=listbox 允许拥有的两种子节点之一，条目照常挂在它里面，
    // 方向键与连打检索按最近的 list 归属条目，隔着分组一样走得到
    getGroupProps: group => normalize.element({
      ...parts.group.attrs,
      'role': 'group',
      // 分组标题不是选项，只能靠 aria-labelledby 挂上来
      'aria-labelledby': groupLabelId(group.value),
    }),
    // 空态占位：放在 content 里、list 的兄弟（role=listbox 只许拥有 option 与 group）。
    // 给了 collection 才由连接层判定露不露面；条目手写时库数不出有几条，那一档不写 hidden，归作者自己收放
    getEmptyProps: () => normalize.element({
      ...parts.empty.attrs,
      // 占位态家族配方按它画排版、淡入与 [hidden]（与在途、错误占位同一副）
      'data-xh-placeholder': 'empty',
      'data-state': stateAttr,
      'hidden': counted ? (loading || failed || collection.length > 0) || undefined : (loading || failed) || undefined,
    }),

    // 在途占位：与空态占位同一个位置、同一套收放判据，只是条件相反。
    // 已经有条目可看时不顶上来
    getLoadingProps: () => normalize.element({
      ...parts.loading.attrs,
      'data-xh-placeholder': 'loading',
      // 首次加载的那枚环由加载环配方画，随 data-loading 淡入淡出
      'data-xh-loading-ring': '',
      'data-loading': dataAttr(loading),
      'data-state': stateAttr,
      'hidden': counted ? (!loading || collection.length > 0) || undefined : !loading || undefined,
    }),

    // 整表取数失败的提示：与空态、在途占位同一个位置，三者至多露一种
    getErrorProps: () => normalize.element({
      ...parts.error.attrs,
      'data-xh-placeholder': 'error',
      'role': 'alert',
      'data-state': stateAttr,
      'hidden': !failed || undefined,
    }),

    // 重试钮不占 Tab 位：浮层里的焦点走条目的 roving，键盘在浮层上按确认键重试
    getRetryTriggerProps: () => normalize.button({
      ...parts['retry-trigger'].attrs,
      'type': 'button',
      // 一颗文字动作钮：盒、悬停 / 按下与按压、焦点环、禁用面由 Action Control 家族的 text ghost 档给
      'data-xh-action-control': '',
      'data-xh-action-profile': 'text',
      'data-xh-action-variant': 'ghost',
      'data-xh-action-display': 'always',
      'data-xh-action-size': prop('size') ?? 'md',
      'tabindex': -1,
      'hidden': !failed || undefined,
      // 按下不抢焦点：焦点留在浮层里，高亮锚点不丢
      'onPointerDown': (event: PointerEvent) => {
        if (event.button === 0)
          event.preventDefault()
      },
      'onClick': () => prop('onRetry')?.(),
    }),
    getGroupLabelProps: group => normalize.element({
      ...parts['group-label'].attrs,
      id: groupLabelId(group.value),
    }),
    getItemProps: (item) => {
      const handlers = press('item', item.value, itemDisabled(item))
      return normalize.element({
        ...parts.item.attrs,
        ...itemStateAttrs(item),
        // Collection Item 家族只读取稳定角色、上下文与状态事实；Select 的条目是浮层瞬态集合，选中只画行尾对号。
        'data-xh-collection-item': '',
        'data-xh-collection-size': prop('size') ?? 'md',
        'data-xh-collection-context': 'overlay',
        // 该条自身的性质；家族据此换字与悬停 / 按下的面，禁用与选中压过它
        'data-tone': itemTone(item),
        // 导航、检索与选中都以此为条目身份
        [ITEM_VALUE_ATTR]: item.value,
        ...virtualCollectionAria(indexOf.get(item.value), collection.length),
        'role': 'option',
        // listbox 的选中语义是 aria-selected（不是 aria-checked）；未选中必须显式输出 false，
        // 省略会让读屏无从区分「未选中」与「不是选项」
        'aria-selected': value.includes(item.value) ? 'true' : 'false',
        // 集合条目一律 aria-disabled，不用原生 disabled：原生 disabled 不可聚焦、也不派 click
        'aria-disabled': itemDisabled(item) ? 'true' : 'false',
        // 高亮是键盘焦点所在，与选中互相独立：可以高亮着未选中的条目
        'data-highlighted': dataAttr(highlighted === item.value),
        // Space / Enter 与触屏按住投影 data-pressed，家族的按下面同时认它与指针 :active
        'data-pressed': dataAttr(pressedPart === 'item' && pressedValue === item.value),
        // roving tabindex：整组只有高亮条目留在 Tab 序列内；收起态无锚点
        'tabindex': highlighted === item.value ? 0 : -1,
        'onClick': () => {
          if (interactive && !itemDisabled(item))
            send({ type: 'ITEM.SELECT', value: item.value })
        },
        // 焦点是事实不是许可：禁用条目被点到也记锚点，方向键才知道从哪儿起步
        'onFocus': () => send({ type: 'ITEM.HIGHLIGHT', value: item.value }),
        'onKeyDown': handlers.onKeyDown,
        'onKeyUp': handlers.onKeyUp,
        'onBlur': handlers.onBlur,
        'onPointerDown': handlers.onPointerDown,
        'onPointerUp': handlers.onPointerUp,
        'onPointerCancel': handlers.onPointerCancel,
        // 指针划过即把焦点连同高亮一起搬来：不同步的话，鼠标停在 A 上、回车却提交了键盘高亮的 B；
        // 只聚焦不滚动，滚动留给键盘导航
        'onPointerMove': (event: PointerEvent) => {
          if (itemDisabled(item) || highlighted === item.value)
            return
          const el = event.currentTarget as HTMLElement
          pointerHot.add(el)
          focusSafely(el)
          send({ type: 'ITEM.HIGHLIGHT', value: item.value })
        },
        // 指针离开列表层：收掉高亮、焦点还给列表，hover 不留漆。
        // 判据是「还在不在 list 里」——条目之间有间距时，指针落在缝上，relatedTarget 是 list 本身；
        // footer 是 list 的兄弟，指针挪到那儿仍按离开处理。
        // 触摸 tap 序列里的 leave 不作数
        'onPointerLeave': (event: PointerEvent) => {
          const el = event.currentTarget as HTMLElement
          if (event.pointerType === 'touch' || !pointerHot.delete(el))
            return
          if (highlighted !== item.value)
            return
          // list 认领着 listbox 的 id
          const list = el.ownerDocument.getElementById(ids.content)
          if (contains(list, event.relatedTarget as Node | null))
            return
          send({ type: 'HIGHLIGHT.CLEAR' })
          list?.focus()
        },
      })
    },

    // 行首那一格：内容由作者给（图标、色块、头像）。纯装饰，可及名由条目文字承担
    getItemPrefixProps: item => normalize.element({
      ...parts['item-prefix'].attrs,
      ...itemStateAttrs(item),
      'data-xh-collection-slot': 'prefix',
      'aria-hidden': true,
    }),

    // 行尾那一格：内容同样由作者给（计数、徽标）。家族只管落位，不规定字号与颜色
    getItemSuffixProps: item => normalize.element({
      ...parts['item-suffix'].attrs,
      ...itemStateAttrs(item),
      'data-xh-collection-slot': 'suffix',
    }),

    getItemTextProps: item => normalize.element({
      ...parts['item-text'].attrs,
      ...itemStateAttrs(item),
      'data-xh-collection-slot': 'text',
    }),

    // 条目的第 2 行：跨 text 槽、走 muted 档，不跟语气
    getItemDescriptionProps: item => normalize.element({
      ...parts['item-description'].attrs,
      ...itemStateAttrs(item),
      'data-xh-collection-slot': 'description',
    }),
    getItemIndicatorProps: item => normalize.element({
      ...parts['item-indicator'].attrs,
      ...itemStateAttrs(item),
      'data-xh-collection-slot': 'indicator',
      'aria-hidden': true,
    }),
    // 表单出口：选中值靠这份原生 select 提交并被 required 校验看见，对键盘与读屏不存在。
    getHiddenSelectProps: () => normalize.select({
      ...parts['hidden-select'].attrs,
      // name 缺省即不产出该属性，此时这份 select 不参与提交
      'name': prop('name'),
      // 多选提交要 name 带 [] 之外的语义由作者定，这里只如实开原生多选
      'multiple': multiple || undefined,
      'required': prop('required') || undefined,
      // 单体控件用原生 disabled（与条目的 aria-disabled 相反）：禁用的控件不该提交出值
      'disabled': disabled || undefined,
      'tabindex': -1,
      'aria-hidden': true,
      'style': VISUALLY_HIDDEN_STYLE,
    }),
  }
}
