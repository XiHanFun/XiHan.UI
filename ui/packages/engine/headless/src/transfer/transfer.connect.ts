/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { NavIntent, NormalizeProps, PressHandlers, PropTypes, Service } from '@xihan-ui/core'
import type {
  TransferApi,
  TransferCheckState,
  TransferGroupProps,
  TransferItemProps,
  TransferPressedKey,
  TransferSchema,
  TransferSide,
} from './transfer.types'
import { contains, dataAttr, focusItem, inlineArrowKeys, isItemDisabled, ITEM_VALUE_ATTR, itemQuerySelector, itemValue, navigateItems, navIntentFromKey, queryItems, VISUALLY_HIDDEN_STYLE } from '@xihan-ui/core'
import { TRANSFER_EN_US } from '../locale/en-US'
import { assertVirtualizerCollection, assertVirtualizerCount, virtualCollectionAria, virtualCollectionTarget } from '../shared/collection/virtual-collection'
import { disabledByFieldset } from '../shared/dom/fieldset-disabled'
import { hiddenInputProps } from '../shared/dom/hidden-input'
import { keyedPressProps } from '../shared/press'
import { resolveTranslations } from '../shared/translations'
import { transferAnatomy, transferItemQuery } from './transfer.anatomy'
import { transferFocusKey, transferOppositeSide, transferPageKey, transferQueryKey } from './transfer.machine'
import {
  transferCheckedValues,
  transferCheckState,
  transferClampPage,
  transferGroupItems,
  transferIsCheckable,
  transferOperableValues,
  transferPageCount,
  transferPageItems,
  transferPageSize,
  transferSideOf,
  transferVisibleItems,
} from './transfer.sets'

const parts = transferAnatomy.build()

/** 两侧各存一份的数据用这个形状。 */
type BySide<V> = Record<TransferSide, V>

/** 对两侧各算一份，返回 { source, target }。 */
function bySide<V>(make: (side: TransferSide) => V): BySide<V> {
  return { source: make('source'), target: make('target') }
}

/** 把穿梭框机器连成各部件的属性：先在渲染期算好两侧的筛选、分页、勾选态，再按部件产出属性与事件处理器。 */
export function connectTransfer<T extends PropTypes>(
  service: Service<TransferSchema>,
  normalize: NormalizeProps<T>,
): TransferApi<T> {
  const { context, prop, send, scope } = service
  const collection = prop('collection') ?? []
  const value = context.get('value')
  const selection = context.get('selection')
  const disabled = !!prop('disabled')
  // 只因原生 fieldset 而禁用时，里面的原生控件已由浏览器停用，不另写 disabled
  const nativeDisabled = disabled && !disabledByFieldset(prop)
  const loading = !!prop('loading')
  const readOnly = !!prop('readOnly')
  const invalid = !!prop('invalid')
  const required = !!prop('required')
  const oneWay = !!prop('oneWay')
  const searchable = !!prop('searchable')
  const loop = prop('loop') ?? true
  const dir = prop('dir') ?? 'ltr'
  const filter = prop('filter')
  const label = resolveTranslations(TRANSFER_EN_US, prop('translations'))
  const ids = scope.ids('transfer', 'source-title', 'target-title', 'source-list', 'target-list')

  const titleId: BySide<string> = { source: ids['source-title'], target: ids['target-title'] }
  // 分组标题的 id：两侧各挂一份同名分组，身份要连 side 一起算
  const groupLabelId = (group: TransferGroupProps): string =>
    scope.partId(transferAnatomy.name, `group-label:${group.side}:${group.value}`)
  const listId: BySide<string> = { source: ids['source-list'], target: ids['target-list'] }

  /** 条目元信息的唯一事实源是 collection，不是标记。 */
  const index = new Map(collection.map(item => [item.value, item]))

  const queries = bySide<string>(side => (searchable ? context.get(transferQueryKey(side)) : ''))

  // connect 在 render 期求值，此时 DOM 尚不存在，不得读 DOM
  // filtered 是分侧 + 搜索之后的整侧，全选、三态、计数与搬运按它算；visible 再切出当前这一页，渲染与方向键按它走
  const filtered = bySide(side => transferVisibleItems(collection, value, side, queries[side], filter))
  const pageSize = transferPageSize(prop('pageSize'))
  const pageCounts = bySide(side => transferPageCount(filtered[side].length, pageSize))
  const pages = bySide(side => transferClampPage(context.get(transferPageKey(side)), pageCounts[side]))
  const visible = bySide(side => transferPageItems(filtered[side], pages[side], pageSize))
  const virtualizers = prop('virtualizers') ?? {}
  // 条数不在这里核：虚拟列表嵌在面板里，搜索或搬运之后要等面板渲染完才拿到新条数（见 focusVirtualTarget）
  assertVirtualizerCollection('Transfer source', virtualizers.source, prop('collection') != null)
  assertVirtualizerCollection('Transfer target', virtualizers.target, prop('collection') != null)
  const visibleIndex = bySide(side => new Map(visible[side].map((item, index) => [item.value, index])))
  const operable = bySide(side => transferOperableValues(filtered[side]))
  const checked = bySide(side => transferCheckedValues(operable[side], selection))
  const checkStates = bySide<TransferCheckState>(side => transferCheckState(operable[side], selection))
  /** 某一侧某一组的可操作值：组员按条目的 group 认，可操作口径与整侧相同（分页不影响）。 */
  const groupOperable = (side: TransferSide, group: string): string[] =>
    transferOperableValues(transferGroupItems(filtered[side], group))

  const selectable = bySide(side => transferIsCheckable(side, oneWay))
  // 只读与禁用都改不了勾选、也搬不动，区别在于禁用连键盘入口都收走
  const editable = bySide(side => !disabled && !readOnly && selectable[side])

  const visibleSet = bySide(side => new Set(visible[side].map(item => item.value)))

  /** 焦点锚点投影成本侧当下可见的值：搬走或被搜索藏起的条目已 hidden、不可聚焦，不能认领 tabindex=0。 */
  const focusedValue = bySide<string | null>((side) => {
    const raw = context.get(transferFocusKey(side))
    return raw != null && visibleSet[side].has(raw) ? raw : null
  })

  /** roving tabindex 的锚点。 */
  const anchor = bySide<string | null>(side =>
    focusedValue[side] ?? visible[side].find(item => selection.includes(item.value))?.value ?? null)

  const isChecked = (v: string): boolean => selection.includes(v)
  const sideOf = (v: string): TransferSide => transferSideOf(value, v)
  const isItemLocked = (v: string): boolean => disabled || !!index.get(v)?.disabled

  /**
   * 条目语气：只认 collection 里这一条自己写的那族色，整份穿梭框的 tone 不下发。
   * 没写时返回 undefined，作者直接写在部件上的 data-tone 原样留着。
   */
  const itemTone = (v: string): string | undefined => index.get(v)?.tone ?? undefined

  /** 往 to 侧搬此刻是否可行；blocked 缺省为禁用或只读，原生 disabled 传不算只因原生 fieldset 的那一份。 */
  const canMove = (to: TransferSide, blocked = disabled || readOnly): boolean => {
    // 禁用或只读：不能搬
    if (blocked)
      return false
    // 单向模式下不能从目标侧搬回源侧
    if (to === 'source' && oneWay)
      return false
    // 其余情况看被搬出的那一侧（对面）有没有勾中的条目
    return checked[transferOppositeSide(to)].length > 0
  }

  // 按压通道：四类可按部件共用一个机器，真源是 context 里「正被按住的那一个」（按部件键记），各自合成一份
  // 跟踪器；Space / Enter 与触屏按住投影 data-pressed，指针按住由 :active 表出，家族配方两者同一档。
  // 部件自身的禁用（条目禁用或被藏起、全选格无可操作条目、搬运按钮没有勾中的条目）只有 connect 知道，
  // 随 PRESS.START 带给机器的 canPress 守卫
  const pressedKey = context.get('pressed')
  const press = (key: TransferPressedKey, off: boolean): PressHandlers & { 'data-pressed': '' | undefined } => keyedPressProps({
    pressed: pressedKey === key,
    isPressed: () => context.get('pressed') === key,
    start: () => send({ type: 'PRESS.START', key, disabled: off }),
    end: () => send({ type: 'PRESS.END', key }),
  })

  /** 条目一系（item / item-text / item-checkbox）共用的状态标记。 */
  const itemState = (item: TransferItemProps): Record<string, string | undefined> => {
    // 同一个 value 在两侧各有一个节点，只有归属那一侧才算数
    const belongs = sideOf(item.value) === item.side
    const shown = belongs && visibleSet[item.side].has(item.value)
    return {
      'data-side': item.side,
      'data-state': shown && isChecked(item.value) ? 'checked' : 'unchecked',
      'data-disabled': dataAttr(isItemLocked(item.value)),
      'data-highlighted': dataAttr(shown && focusedValue[item.side] === item.value),
    }
  }

  /** 这个条目节点此刻该不该显形。两侧各挂一份全集，不属于本侧的那一份一律隐去。 */
  const isShown = (item: TransferItemProps): boolean =>
    sideOf(item.value) === item.side && visibleSet[item.side].has(item.value)

  // ── 以下都在事件那一刻读活 DOM。渲染期不得调用 ──

  const rootOf = (el: HTMLElement): HTMLElement | null => el.closest<HTMLElement>(parts.root.selector)

  /** 某一侧的列表容器。 */
  const listElOf = (from: HTMLElement, side: TransferSide): HTMLElement | null => {
    const panel = rootOf(from)?.querySelector<HTMLElement>(parts[`${side}-panel`].selector)
    return panel?.querySelector<HTMLElement>(parts.list.selector) ?? null
  }

  /** 某一侧看得见的条目元素，按推导序（collection 原序）排列；文档序里混着 hidden 条目，不能用。 */
  const visibleEls = (list: HTMLElement, side: TransferSide): HTMLElement[] => {
    const byValue = new Map<string, HTMLElement>()
    // 同一个 value 两侧各有一个节点，只认文档里先出现的那个
    for (const el of queryItems(list, transferItemQuery)) {
      const v = itemValue(el)
      // 没有 value 标记的节点不算条目；重复的只取第一份
      if (v != null && !byValue.has(v))
        byValue.set(v, el)
    }
    return visible[side]
      .map(item => byValue.get(item.value))
      .filter((el): el is HTMLElement => el != null)
  }

  /** 把焦点落到某个条目元素并记下锚点；返回条目的值，元素没有值标记时返回 null。 */
  const focusValue = (side: TransferSide, el: HTMLElement | null): string | null => {
    const next = itemValue(el)
    // 元素没有值标记：不是条目，不处理
    if (next == null)
      return null
    focusItem(el)
    send({ type: 'ITEM.FOCUS', side, value: next })
    return next
  }

  /** 虚拟化一侧的焦点落点：先记锚点，再让 Virtualizer 把目标行滚进来并聚焦；没有目标时返回 null。 */
  const focusVirtualTarget = (side: TransferSide, target: { index: number, value: string } | null): string | null => {
    const virtualizer = virtualizers[side]
    // 没有可落的目标，或这一侧并非虚拟化：不动
    if (!target || !virtualizer)
      return null
    // 到这里面板早已渲染完，条数仍对不上就是接线错了：下标会指到别的条目，直接报错
    assertVirtualizerCount(`Transfer ${side}`, virtualizer, visible[side].length)
    send({ type: 'ITEM.FOCUS', side, value: target.value })
    virtualizer.focusIndex(target.index, { align: 'auto', selector: itemQuerySelector(transferItemQuery) })
    return target.value
  }

  /** 方向键落点。 */
  const focusBy = (list: HTMLElement, side: TransferSide, intent: NavIntent): string | null => {
    // 虚拟化的一侧大多数条目不在 DOM 里，按数据算落点；否则在已渲染的可见条目里导航
    if (virtualizers[side]) {
      return focusVirtualTarget(side, virtualCollectionTarget(visible[side], anchor[side], intent, {
        value: item => item.value,
        disabled: item => isItemLocked(item.value),
        loop,
      }))
    }
    return focusValue(side, navigateItems(visibleEls(list, side), anchor[side], intent, { loop }))
  }

  /** 确认键：切换焦点当下所在的条目。 */
  const commit = (side: TransferSide): void => {
    const focused = focusedValue[side]
    // 没有焦点条目、本侧改不了勾选、或该条目不可操作（禁用 / 被搜索藏起）：不切换
    if (focused == null || !editable[side] || !operable[side].includes(focused))
      return
    send({ type: 'ITEM.TOGGLE', value: focused })
  }

  /** 搬运并安排焦点去处：焦点必须先安置再发搬运事件，否则落点取决于宿主提交 DOM 的时机。 */
  const moveTo = (from: HTMLElement, to: TransferSide): void => {
    const active = scope.getActiveElement()
    const holds = !!active && (active === from || from.contains(active))
    // 焦点就在发起搬运的元素内（搬运按钮或本侧列表）：先转到目的侧列表，免得条目搬走后焦点掉回 body
    if (holds)
      listElOf(from, to)?.focus()
    send({ type: 'ITEMS.MOVE', to })
  }

  return {
    collection,
    value,
    selection,
    disabled,
    readOnly,
    invalid,
    required,
    oneWay,
    searchable,
    translations: label,
    visibleItems: side => visible[side],
    filteredItems: side => filtered[side],
    pageSize,
    page: side => pages[side],
    pageCount: side => pageCounts[side],
    setPage: (side, page) => send({ type: 'PAGE.SET', side, page }),
    checkedValues: side => checked[side],
    checkState: side => checkStates[side],
    groupCheckState: (side, group) => transferCheckState(groupOperable(side, group), selection),
    query: side => queries[side],
    canMove,
    isChecked,
    sideOf,
    setValue: next => send({ type: 'VALUE.SET', value: next }),
    setSelection: next => send({ type: 'SELECTION.SET', value: next }),
    setQuery: (side, next) => send({ type: 'SEARCH.SET', side, query: next }),
    toggle: (v, options) => send({ type: 'ITEM.TOGGLE', value: v, extend: options?.extend }),
    toggleAll: side => send({ type: 'SIDE.TOGGLE_ALL', side }),
    toggleGroup: (side, group) => send({ type: 'GROUP.TOGGLE_ALL', side, group }),
    move: to => send({ type: 'ITEMS.MOVE', to }),

    getHiddenInputProps: input => input
      ? normalize.input({
          ...parts['hidden-input'].attrs,
          ...hiddenInputProps({
            name: prop('name'),
            value: input.value,
            disabled: nativeDisabled,
            form: prop('form'),
          }),
        })
      // 空值占位：hidden 不参与约束校验，写成视觉隐藏的文本输入，required 才拦得住
      : normalize.input({
          ...parts['hidden-input'].attrs,
          'type': 'text',
          'name': prop('name'),
          'form': prop('form'),
          'value': '',
          'required': required || undefined,
          'disabled': nativeDisabled || undefined,
          'tabindex': -1,
          'aria-hidden': true,
          'style': VISUALLY_HIDDEN_STYLE,
        }),

    getRootProps: () => normalize.element({
      ...parts.root.attrs,
      'role': prop('ariaLabel') ? 'group' : undefined,
      'aria-label': prop('ariaLabel'),
      // 两个视觉轴打在根上，两侧面板与条目从这里继承私有槽，子部件不重复标注
      'data-tone': prop('tone'),
      'data-size': prop('size'),
      'data-disabled': dataAttr(disabled),
      'data-readonly': dataAttr(readOnly),
      'data-invalid': dataAttr(invalid),
      'data-required': dataAttr(required),
      'data-loading': dataAttr(loading),
      'data-one-way': dataAttr(oneWay),
      // 只在作者显式给了 dir 时才写，默认写 ltr 会盖掉外层文档的 rtl
      'dir': prop('dir'),
    }),

    getPanelProps: panel => normalize.element({
      ...parts[`${panel.side}-panel`].attrs,
      'data-side': panel.side,
      'data-disabled': dataAttr(disabled),
    }),

    getPanelHeaderProps: panel => normalize.element({
      ...parts['panel-header'].attrs,
      'data-side': panel.side,
      'data-disabled': dataAttr(disabled),
    }),

    getPanelTitleProps: panel => normalize.element({
      ...parts['panel-title'].attrs,
      'id': titleId[panel.side],
      'data-side': panel.side,
    }),

    /** 计数只出数字，不出文案。 */
    getPanelCountProps: panel => normalize.element({
      ...parts['panel-count'].attrs,
      'data-side': panel.side,
      'data-count': String(filtered[panel.side].length),
      'data-checked-count': String(checked[panel.side].length),
    }),

    getSearchProps: panel => normalize.input({
      ...parts.search.attrs,
      'type': 'text',
      'autocomplete': 'off',
      'autocapitalize': 'none',
      'value': queries[panel.side],
      // 单体控件用原生 disabled，集合条目才用 aria-disabled
      'disabled': nativeDisabled || undefined,
      'aria-controls': listId[panel.side],
      // 搜索框无可见标签，借本侧标题当可及名字
      'aria-labelledby': titleId[panel.side],
      // 面板内嵌的搜索框：重置与占位前景走字段家族，下划线与高度由皮肤给
      'data-xh-field-input': '',
      'data-side': panel.side,
      // 关掉搜索时只隐去，不卸载作者节点
      'hidden': !searchable || undefined,
      // 输入框内容变化：写回机器里本侧的搜索串
      'onInput': (event: Event) => {
        // 控件已禁用：不接收输入
        if (disabled)
          return
        send({ type: 'SEARCH.SET', side: panel.side, query: (event.target as HTMLInputElement).value })
      },
    }),

    // 键盘在 list 上收口，条目不各挂处理器
    getListProps: panel => normalize.element({
      ...parts.list.attrs,
      'id': listId[panel.side],
      // 增删动效接上之前的首帧，已有的条目直接呈现、不播进场
      'data-instant': dataAttr(!context.get('listTracked')),
      'role': 'listbox',
      'aria-labelledby': titleId[panel.side],
      // 复选与否必须显式输出，oneWay 下 target 侧确实选不了
      'aria-multiselectable': selectable[panel.side] ? 'true' : 'false',
      'aria-disabled': disabled ? 'true' : 'false',
      'aria-readonly': readOnly ? 'true' : 'false',
      'aria-invalid': invalid ? 'true' : 'false',
      // 必填说的是已选那一侧：至少移过去一项
      'aria-required': panel.side === 'target' ? (required ? 'true' : 'false') : undefined,
      // 取数在途的播报归列表本体：两个相位占位自己不带这一位
      'aria-busy': loading ? 'true' : undefined,
      // 判据用 focusedValue 而非锚点：锚点可能指向已搬走的值，那时没有条目认领 tabindex=0
      'tabindex': focusedValue[panel.side] == null ? 0 : -1,
      'data-side': panel.side,
      'data-disabled': dataAttr(disabled),
      'data-readonly': dataAttr(readOnly),
      'data-invalid': dataAttr(invalid),
      // 虚拟化时 list 只保留 Transfer 的定高职责，滚动与内边距交给内层 viewport。
      'data-xh-virtualized': dataAttr(virtualizers[panel.side] != null),
      // 键盘全收口在列表上：Ctrl/Cmd+Shift+A 全选焦点所在组，Ctrl/Cmd+A 全选本侧，Ctrl/Cmd+空格与裸空格同义，
      // 左右键搬运，上下 / Home / End 移动焦点（Shift 同时按着则扩选），Enter / 空格切换焦点条目的勾选
      'onKeyDown': (event: KeyboardEvent) => {
        // 整体禁用：不处理任何按键
        if (disabled)
          return
        const list = event.currentTarget as HTMLElement
        const side = panel.side
        const key = event.key
        const command = event.ctrlKey || event.metaKey

        // Ctrl/Cmd + Shift + A 全选焦点条目所在的组，再按一次取消；焦点条目不属于任何组时放行给页面
        if (command && !event.altKey && event.shiftKey && (key === 'a' || key === 'A')) {
          const focused = focusedValue[side]
          const group = focused == null ? undefined : index.get(focused)?.group
          // 焦点条目不属于任何组，或本侧改不了勾选：放行给页面
          if (group == null || !editable[side])
            return
          event.preventDefault()
          // 长按会连发 keydown：只响应第一下
          if (event.repeat)
            return
          send({ type: 'GROUP.TOGGLE_ALL', side, group })
          return
        }
        // Ctrl/Cmd + A 全选本侧可操作条目，再按一次取消
        if (command && !event.altKey && (key === 'a' || key === 'A')) {
          // 本侧改不了勾选：不拦这个键
          if (!editable[side])
            return
          event.preventDefault()
          // 按住不放会连发 keydown，这是切换：重复执行会来回翻转
          if (event.repeat)
            return
          send({ type: 'SIDE.TOGGLE_ALL', side })
          return
        }
        // Ctrl/Cmd + Space：与裸空格同义，切换焦点条目
        if (command && key === ' ') {
          // 本侧改不了勾选：不拦这个键
          if (!editable[side])
            return
          event.preventDefault()
          commit(side)
          return
        }

        // 横向方向键 = 把本侧勾中的条目搬向对面；rtl 下方向对调
        if (!command && !event.altKey && (key === 'ArrowRight' || key === 'ArrowLeft')) {
          const toTarget = key === inlineArrowKeys(dir).forward
          const to: TransferSide = toTarget ? 'target' : 'source'
          // 本侧就是目的地时不拦这个键，放行给页面
          if (to === side || !canMove(to))
            return
          event.preventDefault()
          moveTo(list, to)
          return
        }

        // 按键名判而不走 navIntentFromKey 的事件重载：那个重载对任何修饰键都返回 null，会吞掉 Shift 扩选
        const intent = command || event.altKey ? null : navIntentFromKey(key, { axis: 'vertical' })
        // 上下 / Home / End 移动焦点；Shift 同时按着则顺带扩选
        if (intent) {
          event.preventDefault()
          const next = focusBy(list, side, intent)
          // 扩选只认前后一步
          if (next != null && event.shiftKey && editable[side] && (intent === 'next' || intent === 'prev'))
            send({ type: 'ITEM.TOGGLE', value: next })
          return
        }

        // Enter / 空格：切换焦点条目的勾选
        if (key === 'Enter' || key === ' ') {
          event.preventDefault()
          // 按住不放会连发 keydown，这是切换：重复执行会来回翻转
          if (event.repeat)
            return
          commit(side)
        }
      },
      // 焦点从列表外进来：转投给勾中的可停留条目，没有就给第一个可停留条目
      'onFocus': (event: FocusEvent) => {
        const list = event.currentTarget as HTMLElement
        // 只接管从本列表之外进来的焦点：组内 Shift+Tab 往外退时转投会把人困在列表里
        if (contains(list, event.relatedTarget as Node | null))
          return
        // 虚拟化的一侧：按数据算落点，由 Virtualizer 渲染并聚焦
        if (virtualizers[panel.side]) {
          const selected = visible[panel.side].find(item => isChecked(item.value) && !isItemLocked(item.value))
          const target = selected
            ? { index: visibleIndex[panel.side].get(selected.value)!, value: selected.value }
            : virtualCollectionTarget(visible[panel.side], null, 'first', {
                value: item => item.value,
                disabled: item => isItemLocked(item.value),
              })
          focusVirtualTarget(panel.side, target)
          return
        }
        const els = visibleEls(list, panel.side)
        // 焦点进入应当落在勾中项上；它不可停留（禁用）时退回首个可停留条目。
        // 整体禁用时两路都取不到，焦点就留在容器上
        const hit = els.find((el) => {
          const v = itemValue(el)
          return v != null && isChecked(v) && !isItemDisabled(el)
        })
        // 落点条目自己的 onFocus 会把锚点接过去
        focusItem(hit ?? navigateItems(els, null, 'first'))
      },
      // 焦点离开整个列表时，上报本侧失焦并清掉焦点锚点
      'onFocusOut': (event: FocusEvent) => {
        const list = event.currentTarget as HTMLElement
        // 焦点只是在列表内部换条目：不算离开
        if (contains(list, event.relatedTarget as Node | null))
          return
        send({ type: 'LIST.BLUR', side: panel.side })
      },
    }),

    /**
     * 全选格是原生按钮 + role=checkbox：Enter/Space 的激活由平台负责，
     * 原生 disabled 才拦得住（单体控件一律如此）。
     * mixed 是这个部件存在的理由——勾了一部分时读屏要念"部分选中"，
     * 而不是在 true/false 里二选一硬凑。
     */
    getSelectAllTriggerProps: (panel) => {
      const state = checkStates[panel.side]
      const off = !editable[panel.side] || operable[panel.side].length === 0
      // 原生 disabled 不算只因原生 fieldset 的那份禁用
      const nativeOff = nativeDisabled || readOnly || !selectable[panel.side] || operable[panel.side].length === 0
      return normalize.button({
        ...parts['select-all-trigger'].attrs,
        // Space / Enter 与触屏按住投影 data-pressed，家族的按下面同时认它与指针 :active；无可操作条目时不进
        ...press(`select-all:${panel.side}`, off),
        'type': 'button',
        'role': 'checkbox',
        // 「方框 + 文案」的整行命中区：接 Action Control text 档、ghost 形态，悬停 / 按下 / 禁用面由家族给，
        // 按下只换面不缩放（皮肤钉 --xh-action-scale-pressed: none）；xs 档 24px 是命中地板，方框 16px 居中其间
        'data-xh-action-control': '',
        'data-xh-action-profile': 'text',
        'data-xh-action-variant': 'ghost',
        'data-xh-action-display': 'always',
        'data-xh-action-size': 'xs',
        'aria-checked': state === 'checked' ? 'true' : state === 'indeterminate' ? 'mixed' : 'false',
        'aria-controls': listId[panel.side],
        'disabled': nativeOff || undefined,
        'data-side': panel.side,
        'data-state': state,
        // 方框是皮肤画在行首的 ::before，勾与半选杠由勾选标记配方叠在方框正中
        'data-xh-check-mark': state,
        'data-xh-check-mark-profile': 'row',
        'data-disabled': dataAttr(off),
        // 点击：全选或取消全选本侧可操作条目
        'onClick': () => {
          // 没有可操作条目或本侧改不了勾选：无效
          if (off)
            return
          send({ type: 'SIDE.TOGGLE_ALL', side: panel.side })
        },
      })
    },

    // 空态占位：放在面板里、list 的兄弟（role=listbox 只许拥有 option 与 group）。
    // 本侧一条可见条目都没有时露面：搬空了、或搜索把它筛干净了都算
    getEmptyProps: panel => normalize.element({
      ...parts.empty.attrs,
      // 占位态家族配方按它画排版、淡入与 [hidden]（与在途、错误占位同一副）
      'data-xh-placeholder': 'empty',
      'data-side': panel.side,
      'data-disabled': dataAttr(disabled),
      // 取数在途时让位给在途占位，两者不同屏
      'hidden': loading || filtered[panel.side].length > 0 || undefined,
    }),

    // 在途占位：与空态占位同一个位置、同一副观感，两者不同屏。只接管这一侧的首次加载：
    // 已有看得见的条目时列表原样留着、只报 aria-busy，占位让位
    getLoadingProps: panel => normalize.element({
      ...parts.loading.attrs,
      'data-xh-placeholder': 'loading',
      'data-side': panel.side,
      'data-disabled': dataAttr(disabled),
      // 首次加载的那枚环由加载环配方画，随 data-loading 淡入淡出
      'data-xh-loading-ring': '',
      'data-loading': dataAttr(loading),
      'hidden': !loading || visible[panel.side].length > 0 || undefined,
    }),

    // 分组容器：role=group 是 role=listbox 允许拥有的两种子节点之一，条目照常挂在它里面，
    // 方向键与勾选按最近的 list 归属条目，隔着分组一样走得到
    getGroupProps: group => normalize.element({
      ...parts.group.attrs,
      'role': 'group',
      // 分组标题不是选项，只能靠 aria-labelledby 挂上来
      'aria-labelledby': groupLabelId(group),
      'data-side': group.side,
      'data-disabled': dataAttr(disabled),
    }),

    getGroupLabelProps: group => normalize.element({
      ...parts['group-label'].attrs,
      'id': groupLabelId(group),
      'data-side': group.side,
      'data-disabled': dataAttr(disabled),
    }),

    /**
     * 分组全选格：与整侧全选格同一副方框，只把可操作集合收窄到这一组；组名写在它里面，方框与组名合成一个命中区。
     * 它长在 listbox 里，而 listbox 只许拥有 option 与 group，勾选钮放不进可及性树：这里只是指针的快捷入口，
     * 对读屏隐藏，读屏与键盘由列表上的 Ctrl+Shift+A 承担，组名仍经 group 的 aria-labelledby 报出。
     * 进了 Tab 序列每一侧列表就不再只占一个 Tab 位，所以退出 Tab 序列、按下不抢焦点，焦点留在条目上、roving 锚点不丢
     */
    getGroupSelectAllTriggerProps: (group) => {
      const groupValues = groupOperable(group.side, group.value)
      const state = transferCheckState(groupValues, selection)
      const off = !editable[group.side] || groupValues.length === 0
      const nativeOff = nativeDisabled || readOnly || !selectable[group.side] || groupValues.length === 0
      const pressHandlers = press(`group-select-all:${group.side}:${group.value}`, off)
      return normalize.button({
        ...parts['group-select-all-trigger'].attrs,
        ...pressHandlers,
        'type': 'button',
        // 「方框 + 组名」的整行命中区：接 Action Control text 档、ghost 形态，悬停 / 按下 / 禁用面由家族给，
        // 按下只换面不缩放；方框与勾、半选杠的画法与整侧全选格同一份
        'data-xh-action-control': '',
        'data-xh-action-profile': 'text',
        'data-xh-action-variant': 'ghost',
        'data-xh-action-display': 'always',
        'data-xh-action-size': 'xs',
        'tabindex': -1,
        'aria-hidden': true,
        'disabled': nativeOff || undefined,
        'data-side': group.side,
        'data-state': state,
        'data-xh-check-mark': state,
        'data-xh-check-mark-profile': 'row',
        'data-disabled': dataAttr(off),
        // 主键按下不抢焦点；按压通道照常记下这一下
        'onPointerDown': (event: PointerEvent) => {
          if (event.button === 0)
            event.preventDefault()
          pressHandlers.onPointerDown(event)
        },
        // 点击：切换这一组可操作条目的全选状态
        'onClick': () => {
          // 本组没有可操作条目或本侧改不了勾选：无效
          if (off)
            return
          send({ type: 'GROUP.TOGGLE_ALL', side: group.side, group: group.value })
        },
      })
    },

    // 条目属性：身份、勾选与高亮状态、roving tabindex，以及点击与聚焦处理；不属于本侧或被搜索筛掉的那份只隐去
    getItemProps: (item) => {
      const shown = isShown(item)
      const locked = isItemLocked(item.value)
      return normalize.element({
        ...parts.item.attrs,
        ...itemState(item),
        // Space / Enter 与触屏按住投影 data-pressed，家族的按下面同时认它与指针 :active；
        // 按压只记事实，Space 的勾选语义仍由冒泡到 list 的处理器承担。藏起、禁用或本侧不可编辑时不进
        ...press(`item:${item.side}:${item.value}`, !shown || locked || !editable[item.side]),
        // 条目走 Collection Item 的 page 语境（页内持久集合）：悬停 / 高亮 / 按下面与勾选行的选中面
        // （品牌淡底 + 淡底前景）由家族按 aria-selected / aria-disabled 给出，标记由行首的勾选方框承担
        'data-xh-collection-item': '',
        'data-xh-collection-size': prop('size') ?? 'md',
        'data-xh-collection-context': 'page',
        // 该条自身的性质；家族据此换字与悬停 / 按下的面，勾选与禁用压过它
        'data-tone': itemTone(item.value),
        // 导航、焦点与勾选都以此为条目身份
        [ITEM_VALUE_ATTR]: item.value,
        ...virtualCollectionAria(visibleIndex[item.side].get(item.value), visible[item.side].length),
        'role': 'option',
        // listbox 的选中语义是 aria-selected；未选中必须显式输出 false，
        // 省略会让读屏无从区分「没勾」与「不是选项」
        'aria-selected': shown && isChecked(item.value) ? 'true' : 'false',
        // 集合条目一律 aria-disabled，绝不输出原生 disabled：原生 disabled 不可聚焦、
        // 也不派发 click，禁用条目就再也当不成方向键的起点，样式与行为也会就此分裂
        'aria-disabled': locked ? 'true' : 'false',
        // roving tabindex：每一侧只有锚点条目留在 Tab 序列内。
        // 隐去的条目绝不认领——它不可聚焦，占了停靠位就等于这一侧没有停靠位
        'tabindex': shown && anchor[item.side] === item.value ? 0 : -1,
        // 不属于本侧、或被搜索筛掉的那一份只隐去，不卸载作者节点
        'hidden': !shown || undefined,
        // 点击切换勾选，按住 Shift 点击做范围扩选
        'onClick': (event: MouseEvent) => {
          // 条目隐去、禁用或本侧改不了勾选：点击无效
          if (!shown || locked || !editable[item.side])
            return
          send({ type: 'ITEM.TOGGLE', value: item.value, extend: event.shiftKey })
        },
        // 焦点是事实不是许可：禁用条目被点到也记锚点，方向键才知道从哪儿起步
        'onFocus': () => {
          // 条目显形时才记焦点锚点（隐去的节点不可聚焦）
          if (shown)
            send({ type: 'ITEM.FOCUS', side: item.side, value: item.value })
        },
      })
    },

    getItemTextProps: item => normalize.element({
      ...parts['item-text'].attrs,
      ...itemState(item),
      'data-xh-collection-slot': 'text',
    }),

    // 条目的第 2 行：跨 text 槽、走 muted 档，不跟语气
    getItemDescriptionProps: item => normalize.element({
      ...parts['item-description'].attrs,
      ...itemState(item),
      'data-xh-collection-slot': 'description',
    }),

    // 行尾那一格：内容由作者给（计数、徽标）。行首归勾选框与展开箭头，这一格才是作者的
    getItemSuffixProps: item => normalize.element({
      ...parts['item-suffix'].attrs,
      ...itemState(item),
      'data-xh-collection-slot': 'suffix',
    }),

    // 视觉方框，读屏不需要它——勾选态由条目自己的 aria-selected 承担。
    // 它是前导勾选部件、自己就是选中标记（页内持久集合），不占家族的 indicator 槽。
    // oneWay 下的 target 侧勾不了任何东西，这一格也就不该在场
    getItemCheckboxProps: (item) => {
      const state = itemState(item)
      return normalize.element({
        ...parts['item-checkbox'].attrs,
        ...state,
        // 方框里的勾由勾选标记配方画，常驻、按状态淡变
        'data-xh-check-mark': state['data-state'],
        'data-xh-check-mark-profile': 'box',
        'data-xh-collection-slot': 'prefix',
        'aria-hidden': true,
        'hidden': !selectable[item.side] || undefined,
      })
    },

    // 两颗搬运钮是本组件唯一的操作出口，且默认只画一枚箭头、没有可读文字，
    // 名字无条件发：缺了它读屏就只念得出「按钮」，整个组件对读屏不可用。
    // 它们是只有字形的离散动作钮：接 Action Control 的 icon 档、subtle 形态（淡底、无边的圆钮），
    // 盒、悬停 / 按下与按压、粗指针热区、禁用面由家族按这几位给；正方盒固定取 sm 档一个控件高
    getToTargetTriggerProps: () => normalize.button({
      ...parts['to-target-trigger'].attrs,
      'data-xh-glyph': '',
      // Space / Enter 与触屏按住投影 data-pressed；没有勾中的条目时原生 disabled，机器守卫同步不进
      ...press('to-target', !canMove('target')),
      'data-xh-action-control': '',
      'data-xh-action-profile': 'icon',
      'data-xh-action-variant': 'subtle',
      'data-xh-action-display': 'always',
      'data-xh-action-size': 'sm',
      'type': 'button',
      'aria-label': label.toTarget,
      // 单体控件用原生 disabled：没勾中任何可搬的条目时按下去什么也不会发生，
      // 它就该退出 Tab 序列，而不是留在那儿让人按一下、没反应、再按一下
      'disabled': !canMove('target', nativeDisabled || readOnly) || undefined,
      'aria-controls': listId.target,
      'data-disabled': dataAttr(!canMove('target')),
      // 点击：把本侧勾中的条目搬到目标侧
      'onClick': (event: MouseEvent) => {
        // 没有可搬的条目，或被禁用 / 只读封死：无效
        if (!canMove('target'))
          return
        moveTo(event.currentTarget as HTMLElement, 'target')
      },
    }),

    getToSourceTriggerProps: () => normalize.button({
      ...parts['to-source-trigger'].attrs,
      'data-xh-glyph': '',
      ...press('to-source', !canMove('source')),
      'data-xh-action-control': '',
      'data-xh-action-profile': 'icon',
      'data-xh-action-variant': 'subtle',
      'data-xh-action-display': 'always',
      'data-xh-action-size': 'sm',
      'type': 'button',
      'aria-label': label.toSource,
      // oneWay 把这条路整个封死，此时它恒为禁用
      'disabled': !canMove('source', nativeDisabled || readOnly) || undefined,
      'aria-controls': listId.source,
      'data-disabled': dataAttr(!canMove('source')),
      // 点击：把本侧勾中的条目搬回源侧
      'onClick': (event: MouseEvent) => {
        // 没有可搬的条目，或单向 / 禁用 / 只读封死：无效
        if (!canMove('source'))
          return
        moveTo(event.currentTarget as HTMLElement, 'source')
      },
    }),
  }
}
