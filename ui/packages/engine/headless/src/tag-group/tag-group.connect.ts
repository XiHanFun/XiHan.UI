/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { NormalizeProps, PropTypes, Service } from '@xihan-ui/core'
import type { TagApi, TagPressPort } from '../tag'
import type { TagGroupApi, TagGroupItemProps, TagGroupNodeMeta, TagGroupSchema } from './tag-group.types'
import { contains, createPressTracker, dataAttr, focusItem, indexOfValue, isComposingEvent, isItemDisabled, ITEM_VALUE_ATTR, itemValue, mergeProps, VISUALLY_HIDDEN_STYLE } from '@xihan-ui/core'
import { TAG_GROUP_EN_US } from '../locale/en-US'
import { createGridCollection, readGridKey } from '../shared/collection/grid-collection'
import { isEditableTarget } from '../shared/dom/editable-target'
import { disabledByFieldset, FIELDSET_DISABLED_PROP } from '../shared/dom/fieldset-disabled'
import { fromInlineControl } from '../shared/dom/interactive-target'
import { resolveTranslations } from '../shared/translations'
import { connectStaticTag } from '../tag'
import { tagGroupAnatomy, tagGroupItems, tagGroupItemText } from './tag-group.anatomy'

const parts = tagGroupAnatomy.build()

/** 把标签组的机器状态投影成三端共用的 connect 接口：各部件属性、事件处理与派生量。 */
export function connectTagGroup<T extends PropTypes>(
  service: Service<TagGroupSchema>,
  normalize: NormalizeProps<T>,
): TagGroupApi<T> {
  const { context, prop, send, refs, scope } = service
  const value = context.get('value')
  const focusedValue = context.get('focusedValue') ?? null
  const groupDisabled = !!prop('disabled')
  // 只因原生 fieldset 而禁用时，里面的原生控件已由浏览器停用，不另写 disabled
  const nativeGroupDisabled = groupDisabled && !disabledByFieldset(prop)
  const readOnly = !!prop('readOnly')
  const invalid = !!prop('invalid')
  const required = !!prop('required')
  const orientation = prop('orientation') ?? 'horizontal'
  const dir = prop('dir') ?? 'ltr'
  const loop = prop('loop') ?? true
  const typeaheadOn = prop('typeahead') ?? true
  const mode = prop('selectionMode') ?? 'none'
  const selectable = mode !== 'none'
  const multiselectable = mode === 'multiple'
  const groupDeletable = prop('deletable') ?? false
  const editable = !groupDisabled && !readOnly
  const ids = scope.ids('tag-group', 'label', 'list')

  const label = resolveTranslations(TAG_GROUP_EN_US, prop('translations'))

  // roving tabindex 锚点：焦点在组内跟焦点走，否则落在选中集合的第一个。
  // 不取文档序里最靠前的选中项，那要查 DOM，而 connect 在 render 期求值、此时 DOM 尚不存在
  const anchor = focusedValue ?? value[0] ?? null

  // collection 推出的条目元信息：显示文本、禁用与可摘都在这里定案，条目部件只报 value
  const collection: TagGroupNodeMeta[] = (prop('collection') ?? []).map(node => ({
    value: node.value,
    label: node.label ?? node.value,
    disabled: !!node.disabled,
    deletable: node.deletable,
  }))
  const metaOf = new Map(collection.map(meta => [meta.value, meta]))

  const isSelected = (v: string): boolean => selectable && value.includes(v)
  /** 条目禁用：整组禁用一票通过，其次看部件上写的，再没有就回 collection 里查。 */
  const isDisabled = (item: TagGroupItemProps): boolean =>
    groupDisabled || (item.disabled ?? metaOf.get(item.value)?.disabled ?? false)
  /** 这一枚摘不摘得掉：部件上写的优先，其次 collection，再没有就跟随整组。 */
  const isDeletable = (item: TagGroupItemProps): boolean =>
    item.deletable ?? metaOf.get(item.value)?.deletable ?? groupDeletable
  const canDelete = (item: TagGroupItemProps): boolean => editable && isDeletable(item) && !isDisabled(item)

  // 标签本体与格子共用同一份状态标记；选中是布尔位，data-state 留给 tag 的 open 族
  const stateAttrs = (item: TagGroupItemProps): Record<string, string | undefined> => ({
    'data-selected': dataAttr(isSelected(item.value)),
    'data-disabled': dataAttr(isDisabled(item)),
    'data-highlighted': dataAttr(focusedValue === item.value),
  })

  /** 按文档序现读条目集合；仅在事件回调中调用。 */
  const items = (list: HTMLElement): HTMLElement[] => tagGroupItems(list)

  // 导航、检索、入组落点与全选归网格集合；全序从标记里取——集合怎么算归原语，谁在前谁在后归 DOM
  const grid = createGridCollection({
    items,
    text: tagGroupItemText,
    anchor,
    loop,
    isSelected,
    onFocus: next => send({ type: 'ITEM.FOCUS', value: next }),
  })

  /** 确认键：作用于焦点所在的非禁用条目。 */
  const commit = (list: HTMLElement, kind: 'replace' | 'toggle'): void => {
    // 焦点不在任何标签上：确认键无处可用
    if (focusedValue == null)
      return
    const el = items(list).find(item => itemValue(item) === focusedValue)
    // 焦点标签已不在 DOM 里或被禁用：不认
    if (!el || isItemDisabled(el))
      return
    send({ type: kind === 'toggle' ? 'ITEM.TOGGLE' : 'ITEM.SELECT', value: focusedValue })
  }

  /**
   * 摘掉一枚，并先把焦点安排好。
   *
   * 落点取前一枚：摘完之后它在文档里的位置原样不动，节点必然还在；后一枚的位子会被
   * 后面的条目顶上来，宿主按下标复用节点时手里攥着的那个恰好被卸载，焦点当场又丢了。
   * 前面一枚都没有才退回后一枚，一枚不剩就交给列表容器——它恒在，且此刻锚点即将清空，
   * 容器会重新认领 Tab 停靠点。
   *
   * 只在焦点确实落在这一枚里时才搬：鼠标点摘除钮时焦点压根没进来，搬走它等于把用户
   * 从别处拽过来。列表按 id 取——键盘与摘除钮两条路都到这里，不必各自带着出发点。
   */
  const requestDelete = (item: TagGroupItemProps): void => {
    const list = scope.getById(ids.list)
    // 列表还没渲染：不处理
    if (!list)
      return
    const all = items(list)
    const index = indexOfValue(all, item.value)
    const owner = index < 0 ? null : all[index]!
    // 焦点正落在被摘的这一枚里才搬走；鼠标点叉时焦点不在里面，不动
    if (owner && contains(owner, scope.getActiveElement())) {
      const next = all[index - 1] ?? all[index + 1] ?? null
      // 有前一枚（否则后一枚）就把焦点交给它，一枚不剩交给列表容器
      if (next)
        grid.focusValue(next)
      else
        focusItem(list)
    }
    send({ type: 'ITEM.DELETE', value: item.value })
  }

  // 按压通道：真源是机器 context 里「正被按住的那一枚的哪个部件」，经 connectStaticTag 的 press 入参交给静态标签，
  // 标签本体（可选条目）与移除钮各自投影 data-pressed；指针按住由 :active 表出，皮肤两者同一档。
  // 条目禁用、不可选、不可移除这些按不动的事实由这里判定后随 PRESS.START 带给机器的守卫，整组禁用与只读由机器按 prop 自己判
  const pressedPart = context.get('pressedPart')
  const pressedValue = context.get('pressedValue')
  const pressPort = (item: TagGroupItemProps): TagPressPort => ({
    pressed: pressedValue === item.value ? pressedPart : null,
    handlers: (part) => {
      // 本体按不动：不参与选中或条目禁用；移除钮按不动：这一枚摘不掉或条目禁用
      const inert = isDisabled(item) || (part === 'root' ? !selectable : !isDeletable(item))
      return createPressTracker({
        isPressed: () => context.get('pressedPart') === part && context.get('pressedValue') === item.value,
        onChange: down => send(down
          ? { type: 'PRESS.START', part, value: item.value, disabled: inert }
          : { type: 'PRESS.END', part, value: item.value }),
      })
    },
  })

  // 一枚标签套的是库里的 tag：三轴与只读从整组传下去，禁用与可摘逐枚定。
  // 显隐受控在这里——标签在不在由宿主的数据决定，不建机器。
  // 关闭钮即摘除钮：受控 open 下按它只发 onOpenChange，摘除从这里回到机器；
  // 禁用与只读都由 tag 挡在钮上，这里不再守一次
  const hostedTag = (item: TagGroupItemProps): TagApi<T> => connectStaticTag(
    {
      variant: prop('variant'),
      tone: prop('tone'),
      size: prop('size'),
      readOnly,
      disabled: isDisabled(item),
      // 只因原生 fieldset 而禁用的那一份交给 tag：它的关闭钮同样不另写原生 disabled
      ...(disabledByFieldset(prop) && !(item.disabled ?? metaOf.get(item.value)?.disabled ?? false) ? { [FIELDSET_DISABLED_PROP]: true } : {}),
      closable: isDeletable(item),
      open: true,
      translations: { close: label.deleteItem(metaOf.get(item.value)?.label ?? item.value) },
      // 标签的关闭钮被按下：受控的 open 只发意图，这里转成摘除请求
      onOpenChange: ({ open }) => {
        if (!open)
          requestDelete(item)
      },
    },
    { get: () => true, set: () => {} },
    normalize,
    pressPort(item),
  )

  return {
    value,
    collection,
    selectionMode: mode,
    focusedValue,
    disabled: groupDisabled,
    readOnly,
    invalid,
    required,
    deletable: groupDeletable,
    isSelected,
    setValue: next => send({ type: 'VALUE.SET', value: next }),
    select: v => send({ type: 'ITEM.SELECT', value: v }),
    toggle: v => send({ type: 'ITEM.TOGGLE', value: v }),
    deleteItem: v => send({ type: 'ITEM.DELETE', value: v }),

    getRootProps: () => normalize.element({
      ...parts.root.attrs,
      'data-orientation': orientation,
      'data-disabled': dataAttr(groupDisabled),
      'data-readonly': dataAttr(readOnly),
      'data-invalid': dataAttr(invalid),
      'data-required': dataAttr(required),
    }),

    getLabelProps: () => normalize.element({
      ...parts.label.attrs,
      'id': ids.label,
      'data-disabled': dataAttr(groupDisabled),
    }),

    // 键盘在 list 上收口，靠冒泡统一处理
    getListProps: () => normalize.element({
      ...parts.list.attrs,
      'id': ids.list,
      'role': 'grid',
      // 作者渲染了 label 就引它；没渲染时不写这条引用，名字取下面的兜底
      'aria-labelledby': prop('labelled') ? ids.label : undefined,
      'aria-label': prop('ariaLabel') ?? label.list,
      'aria-multiselectable': multiselectable ? 'true' : 'false',
      'aria-disabled': groupDisabled ? 'true' : 'false',
      // 列表动效接上之前，首帧的标签直接呈现
      'data-instant': dataAttr(!context.get('listTracked')),
      'aria-readonly': readOnly ? 'true' : 'false',
      'aria-invalid': invalid ? 'true' : 'false',
      // 焦点在组外时容器进 Tab 序列，onFocus 再转投给条目。
      // 判据只能用 focusedValue：anchor 可能指向一枚已被摘掉、或压根不在列表里的标签，
      // 那时没有条目认领 tabindex=0，容器若也退出 Tab 序列，整组对键盘用户永久不可达
      'tabindex': focusedValue == null ? 0 : -1,
      'data-orientation': orientation,
      'data-disabled': dataAttr(groupDisabled),
      'data-invalid': dataAttr(invalid),
      'data-required': dataAttr(required),
      // 键盘在列表上收口：Ctrl/Cmd + A 全选，方向键移动焦点，Delete / Backspace 摘除，Enter / Space 切换选中，字符连打检索
      'onKeyDown': (event: KeyboardEvent) => {
        // 输入法组合中的按键归候选框，落在可编辑控件上的按键归那个控件
        if (groupDisabled || isComposingEvent(event) || isEditableTarget(event.target))
          return
        const list = event.currentTarget as HTMLElement
        const key = readGridKey(event, { axis: orientation, dir, typeahead: typeaheadOn ? refs.get('typeahead') : null })
        // 按键归类后分派：全选、导航、摘除、检索、确认
        switch (key?.kind) {
          // Ctrl/Cmd + A 全选，只在可多选时接这个键
          case 'select-all': {
            // 不是多选或不可编辑（禁用、只读）：不接全选
            if (!multiselectable || !editable)
              return
            event.preventDefault()
            // 按住不放会连发 keydown，这是切换：重复执行会来回翻转
            if (event.repeat)
              return
            send({ type: 'VALUE.SET', value: grid.selectAll(list, value) })
            return
          }
          // 方向键：带 Shift 的组合不算导航，标签组没有范围选
          case 'navigate': {
            if (key.extend)
              return
            event.preventDefault()
            grid.focusBy(list, key.intent)
            return
          }
          // 摘除走 Delete / Backspace：摘除钮不占 Tab 位，键盘那一路只能落在这儿
          case 'delete': {
            // 焦点不在任何标签上：没有可摘的
            if (focusedValue == null)
              return
            const el = items(list).find(item => itemValue(item) === focusedValue)
            // 焦点标签已不在 DOM 里：不处理
            if (!el)
              return
            // 禁用与可摘从节点上现读：作者写在部件上的那一份声明已由上一帧落到 DOM，
            // 键盘这一路手里只有一个值，回不到作者的原始声明
            const item = {
              value: focusedValue,
              disabled: isItemDisabled(el),
              deletable: el.hasAttribute('data-deletable'),
            }
            // 整组不可编辑、这一枚不可摘或被禁用：不摘
            if (!canDelete(item))
              return
            event.preventDefault()
            requestDelete(item)
            return
          }
          // 连打检索只搬焦点、不改选中
          case 'typeahead': {
            event.preventDefault()
            grid.focusMatch(list, key.query)
            return
          }
          // 确认键是切换：按住不放的连发只认第一下，否则复选会来回翻转
          case 'enter':
          case 'space': {
            // 不参与选中或不可编辑（禁用、只读）：确认键不认
            if (!selectable || !editable)
              return
            event.preventDefault()
            // 只认第一下，按住不放的连发忽略
            if (!event.repeat)
              commit(list, multiselectable ? 'toggle' : 'replace')
          }
        }
      },
      // 只接管从组外进来的焦点：摘完最后一枚时焦点是从组内交到容器手上的，不能再弹出去
      'onFocus': (event: FocusEvent) => grid.enter(event),
      // 焦点离开列表：通知机器清掉焦点锚点
      'onFocusOut': (event: FocusEvent) => {
        // 只有焦点真的离开整组才上报，组内换标签不算
        if (grid.leaves(event))
          send({ type: 'LIST.BLUR' })
      },
    }),

    // 标签本体就是 tag 的 root（data-scope="tag"）：三轴与置灰由 tag 给，
    // 集合里的那些事——行角色、身份、roving tabindex、选中与锚点——叠在它上面
    getItemProps: item => mergeProps<T['element']>(
      hostedTag(item).getRootProps(),
      normalize.element({
        ...stateAttrs(item),
        // 导航、检索、选中与摘除的条目身份
        [ITEM_VALUE_ATTR]: item.value,
        'role': 'row',
        // 不参与选中时干脆不出这个属性：一排纯标记标签报「未选中」是句假话
        'aria-selected': selectable ? (isSelected(item.value) ? 'true' : 'false') : undefined,
        // 用 aria-disabled 而非原生 disabled，禁用条目仍可聚焦、仍是导航起点
        'aria-disabled': isDisabled(item) ? 'true' : 'false',
        // roving tabindex：整组只有锚点条目留在 Tab 序列内
        'tabindex': anchor === item.value ? 0 : -1,
        'data-selectable': dataAttr(selectable),
        'data-deletable': dataAttr(isDeletable(item)),
        // 标签里作者放的链接、按钮归它们自己，点它们不改选中
        'onClick': (event: MouseEvent) => {
          // 不参与选中、不可编辑、条目禁用，或点的是标签里作者放的链接 / 按钮：不改选中
          if (!selectable || !editable || isDisabled(item) || fromInlineControl(event.target, event.currentTarget as HTMLElement))
            return
          send(multiselectable
            ? { type: 'ITEM.TOGGLE', value: item.value }
            : { type: 'ITEM.SELECT', value: item.value })
        },
        // 禁用条目被聚焦也记锚点，作为方向键起点
        'onFocus': () => send({ type: 'ITEM.FOCUS', value: item.value }),
      }),
    ),

    // 标签里那一格：摘除钮可聚焦，只有落在 gridcell 下面才是合法嵌套
    getCellProps: item => normalize.element({
      ...parts.cell.attrs,
      ...stateAttrs(item),
      role: 'gridcell',
    }),

    // 选中标记跟在文字后面：标签的面不换，选中的那一枚只亮一枚对号。
    // 未选中即 hidden 收起，selectionMode none 时 isSelected 恒假、标记永不出现；
    // 读屏不用它——选中态由标签上的 aria-selected 报
    getItemIndicatorProps: item => normalize.element({
      ...parts['item-indicator'].attrs,
      'data-xh-glyph': '',
      ...stateAttrs(item),
      'aria-hidden': true,
      'hidden': !isSelected(item.value) || undefined,
    }),

    // 标签文字落在 tag 的 label 上，截断规则挂在那一层
    getItemTextProps: item => hostedTag(item).getLabelProps(),

    // 摘除钮就是所在标签那份 tag 的 close-trigger：可及名、禁用、收起与点按都由 tag 给。
    // 不占 Tab 位：一排十枚标签，逐枚摘除钮各占一个停靠点时 Tab 就没法用了；
    // 键盘那一路走方向键选中标签再按 Delete / Backspace。
    // click 先截断冒泡，再执行 tag 的删除逻辑：否则同一次点击会继续撞上 item 的选择处理器。
    getItemDeleteTriggerProps: item => mergeProps<T['button']>(
      normalize.button({
        onClick: (event: MouseEvent) => event.stopPropagation(),
      }),
      hostedTag(item).getCloseTriggerProps(),
      normalize.button({
        tabindex: -1,
        // 按下摘除钮不改焦点，摘完之后的去处由 requestDelete 决定
        onPointerDown: (event: PointerEvent) => {
          // 只认主键，右键留给上下文菜单。
          // 焦点不因点这颗叉而改变：焦点在组外就留在组外，在某一枚标签上就留在那一枚上，
          // 摘完之后的去处由 requestDelete 按当下的焦点位置决定
          if (event.button === 0)
            event.preventDefault()
        },
      }),
    ),

    // 表单出口：整组只有一份，提交的就是当前选中值。写成视觉隐藏的文本输入而不是 type=hidden：
    // hidden 不参与约束校验，required 拦不住空值提交
    getHiddenInputProps: () => normalize.input({
      ...parts['hidden-input'].attrs,
      // type 须先于 value 写入：改 type 会重置输入的值
      'type': 'text',
      // 未给 name 时不产出该属性，这份输入便不参与提交
      'name': prop('name'),
      // 多选把整组值并成一串：一份输入只提交得出一个值；没选时是空串，required 据此拦下
      'value': value.join(','),
      'required': required || undefined,
      // 禁用的组不该提交出值
      'disabled': nativeGroupDisabled || undefined,
      // 只读随 prop 走，恒真会让 required 不生效
      'readonly': readOnly || undefined,
      'tabindex': -1,
      'aria-hidden': true,
      'style': VISUALLY_HIDDEN_STYLE,
    }),
  }
}
