/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 表格连接层的表体：表体分组与收口在它上面的键盘（行级与单元格级导航、选中、展开与换位）。

import type { NavIntent, PropTypes } from '@xihan-ui/core'
import type { TableConnectContext } from './table.connect.shared'
import type { TableApi } from './table.types'
import { contains, dataAttr, focusItem, focusSafely, getTabbables, inlineArrowKeys, isComposingEvent, isItemDisabled, ITEM_VALUE_ATTR, itemQuerySelector, itemValue, navigateItems, navIntentFromKey, queryItems } from '@xihan-ui/core'
import { virtualCollectionTarget } from '../shared/collection/virtual-collection'
import { isEditableTarget } from '../shared/dom/editable-target'
import { flatMoveIntentFromKey } from '../shared/drag/drag'
import { tableAnatomy, tableRowQuery } from './table.anatomy'
import { tableRowMoveCommand, treeRowIntentFromKey } from './table.drag'

const parts = tableAnatomy.build()

/** 表体分组的取属性函数。 */
export function tableBodyGetters<T extends PropTypes>(
  ctx: TableConnectContext<T>,
): Pick<TableApi<T>, 'getBodyProps'> {
  const {
    service,
    normalize,
    context,
    prop,
    send,
    dir,
    loop,
    virtualizer,
    dataRows,
    visibleRows,
    nested,
    mode,
    cellMode,
    focusedRow,
    anchor,
    isEmpty,
    metaOf,
    isSelected,
    isRowDisabled,
    rowReorderable,
    rowBlocked,
    focusValue,
  } = ctx

  /**
   * 数据行元素，按可见序排列，只在事件那一刻读活 DOM。
   * 容器取 body 而不是 root：表头行与脚注行同样写成 row 部件，以 root 为容器会把它们也算进来。
   */
  const rowEls = (body: HTMLElement): HTMLElement[] => {
    const byValue = new Map<string, HTMLElement>()
    // 同一个 id 只认先出现的元素
    for (const el of queryItems(body, tableRowQuery)) {
      const value = itemValue(el)
      // 读不到 id 的元素跳过
      if (value != null && !byValue.has(value))
        byValue.set(value, el)
    }
    return dataRows
      .map(row => byValue.get(row.id))
      .filter((el): el is HTMLElement => el != null)
  }

  /**
   * 方向键落点：起点用锚点，终点在可见数据行上算，禁用行自动跳过。
   * 接了 Virtualizer 时按完整行序求落点：窗口外的行不在 DOM 里，先记下锚点、让它把那一行滚进来再交焦点。
   */
  const focusBy = (body: HTMLElement, intent: NavIntent): void => {
    // 接了虚拟化：窗口外的行不在 DOM 里，按完整行序算落点，再让它把那一行滚进来
    if (virtualizer) {
      const target = virtualCollectionTarget(dataRows, anchor, intent, { value: row => row.id, disabled: row => row.disabled, loop })
      // 没有可落的行：不动
      if (!target)
        return
      send({ type: 'ROW.FOCUS', value: target.value })
      virtualizer.focusIndex(target.index, { align: 'auto', selector: itemQuerySelector(tableRowQuery) })
      return
    }
    focusValue(navigateItems(rowEls(body), anchor, intent, { loop }))
  }

  /** 一行里能落焦的格子，按 DOM 序：被合并掉、藏起来的不算，嵌套表格里的格子不算。 */
  const cellEls = (rowEl: HTMLElement): HTMLElement[] =>
    [...rowEl.querySelectorAll<HTMLElement>(parts.cell.selector)]
      .filter(el => el.closest(parts.row.selector) === rowEl && !el.hidden && !el.hasAttribute('data-covered'))

  /** 某一列的格子选择器：虚拟滚动把行滚进窗口后，按它在那一行里找落点。 */
  const cellSelector = (column: string): string => `${parts.cell.selector}[${ITEM_VALUE_ATTR}=${JSON.stringify(column)}]`

  /**
   * 格子上的上下键与 Ctrl + Home / End：在可见数据行上走（禁用行跳过），落到同一列。
   * 目标行里这一列没有能落焦的格子（被合并掉了）时落到那一行上。
   */
  const focusColumnBy = (body: HTMLElement, from: string, column: string, intent: NavIntent): void => {
    // 接了虚拟化：按完整行序算落点，让目标行滚进窗口后再落到同一列
    if (virtualizer) {
      const target = virtualCollectionTarget(dataRows, from, intent, { value: row => row.id, disabled: row => row.disabled, loop })
      // 没有可落的行：不动
      if (!target)
        return
      send({ type: 'CELL.FOCUS', row: target.value, column })
      virtualizer.focusIndex(target.index, { align: 'auto', selector: cellSelector(column) })
      return
    }
    const rowEl = navigateItems(rowEls(body), from, intent, { loop })
    // 没有落点行：不动
    if (!rowEl)
      return
    const cell = cellEls(rowEl).find(el => el.getAttribute(ITEM_VALUE_ATTR) === column)
    // 目标行里这一列有可落焦的格子就落格子；被合并掉了就落到那一行上
    if (cell)
      focusItem(cell)
    else
      focusValue(rowEl)
  }

  /** 焦点交给某一行：虚拟滚动下先让它滚进窗口。 */
  const focusRowById = (body: HTMLElement, id: string): void => {
    // 接了虚拟化：按完整行序找这一行的下标，先记锚点再让它滚进窗口
    if (virtualizer) {
      const index = dataRows.findIndex(row => row.id === id)
      // 这一行不在可见数据行里：不动
      if (index < 0)
        return
      send({ type: 'ROW.FOCUS', value: id })
      virtualizer.focusIndex(index, { align: 'auto', selector: itemQuerySelector(tableRowQuery) })
      return
    }
    focusValue(rowEls(body).find(el => itemValue(el) === id) ?? null)
  }

  /**
   * navigation 为 cell 时先过这一道。返回 true 表示这次按键已有着落，表体的行级处理不再接手。
   *
   * - 焦点在格内控件上（格内编辑）：按键都归控件，只认 Esc 与 F2，退回格子；
   * - 焦点在格子上：左右键在格子之间走（首格再按左键回到行），上下键走同一列，Home / End 到本行首末格，
   *   Ctrl + Home / End 到本列首末行；Enter 或 F2 进到格内第一个可聚焦的控件，没有控件时 Enter 触发行主操作；
   * - 焦点在行上：已展开或不可展开时右键进到首格、左键回到父行，Ctrl + Home / End 到首末行，展开 / 收起照旧。
   * 选中（Space）、Alt + 方向键换位与改层级、Ctrl + A 不在这里，照旧由行级处理接手。
   */
  const cellKeyDown = (event: KeyboardEvent): boolean => {
    const body = event.currentTarget as HTMLElement
    const target = event.target as HTMLElement | null
    const rowEl = target?.closest<HTMLElement>(parts.row.selector) ?? null
    // 事件不是发生在本表体的某一行里：不归这里管
    if (!rowEl || !contains(body, rowEl))
      return false
    const rowId = itemValue(rowEl)
    const row = rowId != null ? metaOf(rowId) : undefined
    // 行 id 读不到，或这一行不在可见数据行里：不归这里管
    if (rowId == null || !row)
      return false
    const cellEl = target!.closest<HTMLElement>(parts.cell.selector)
    const onCell = cellEl != null && cellEl.closest(parts.row.selector) === rowEl
    const command = event.ctrlKey || event.metaKey
    const bare = !command && !event.altKey && !event.shiftKey

    if (onCell && target !== cellEl) {
      // 格内控件自己用掉了 Esc（比如收起它的下拉）就不退出编辑
      if ((event.key === 'Escape' || event.key === 'F2') && bare && !event.defaultPrevented) {
        event.preventDefault()
        focusItem(cellEl)
      }
      // 编辑中 Tab / Shift + Tab 只在这一格的控件之间走，到头回绕；控件自己用掉了 Tab 的不管
      if (event.key === 'Tab' && !command && !event.altKey && !event.defaultPrevented) {
        const widgets = getTabbables(cellEl).filter(el => el !== cellEl)
        // 格内没有可聚焦的控件：Tab 放行给浏览器
        if (widgets.length) {
          event.preventDefault()
          const at = widgets.findIndex(el => el === target || el.contains(target))
          const step = event.shiftKey ? -1 : 1
          const next = at === -1 ? (event.shiftKey ? widgets.length - 1 : 0) : (at + step + widgets.length) % widgets.length
          focusSafely(widgets[next])
        }
      }
      return true
    }

    // rtl 下左右键整体对调：往里去的方向恒是「下一格 / 展开」
    const { forward, backward } = inlineArrowKeys(dir)
    const edge = event.key === 'Home' ? 'first' : event.key === 'End' ? 'last' : null

    // 焦点不在格子上，而在行上或行内别的东西上
    if (!onCell) {
      // 焦点在行内的控件或把手上：交给行级处理
      if (target !== rowEl)
        return false
      // Ctrl / Cmd + Home / End：到首 / 末行
      if (edge && command && !event.altKey && !event.shiftKey) {
        event.preventDefault()
        focusBy(body, edge)
        return true
      }
      // 其余带 Shift / Alt / Ctrl 的组合：不归格级导航管
      if (!bare)
        return false
      // 往里去的键：行能展开却还没展开时留给行级处理去展开；否则进到本行第一个格子
      if (event.key === forward && !(row.expandable && !row.expanded && !row.disabled)) {
        const first = cellEls(rowEl)[0]
        // 本行没有能落焦的格子
        if (!first)
          return false
        event.preventDefault()
        focusItem(first)
        return true
      }
      // 往回去的键：行已展开时留给行级处理去收起；否则回到父行
      if (event.key === backward && !(row.expandable && row.expanded && !row.disabled)) {
        const parent = row.parentId
        // 没有父行，或父行不在可见行里：不动
        if (parent == null || !metaOf(parent))
          return false
        event.preventDefault()
        focusRowById(body, parent)
        return true
      }
      return false
    }

    const column = cellEl.getAttribute(ITEM_VALUE_ATTR)
    // 格子没有列 id：不归这里管
    if (column == null)
      return false
    // Ctrl / Cmd + Home / End：沿同一列到首 / 末行
    if (edge && command && !event.altKey && !event.shiftKey) {
      event.preventDefault()
      focusColumnBy(body, rowId, column, edge)
      return true
    }
    // 其余带修饰键的组合：不归格级导航管
    if (!bare)
      return false
    const cells = cellEls(rowEl)
    const at = cells.indexOf(cellEl)
    // 焦点在格子上：左右键在格子之间走，上下键沿同一列走，Home / End 到本行首 / 末格，Enter / F2 进格内编辑
    switch (event.key) {
      case forward:
        // 已在末格就停住，键照样吞掉：不然页面会横向滚一截
        event.preventDefault()
        focusItem(cells[at + 1] ?? null)
        return true
      case backward:
        event.preventDefault()
        // 首格再往回走就回到行上
        if (at > 0)
          focusItem(cells[at - 1]!)
        else
          focusValue(rowEl)
        return true
      case 'ArrowDown':
      case 'ArrowUp':
        event.preventDefault()
        focusColumnBy(body, rowId, column, event.key === 'ArrowDown' ? 'next' : 'prev')
        return true
      case 'Home':
      case 'End':
        event.preventDefault()
        focusItem((event.key === 'Home' ? cells[0] : cells.at(-1)) ?? null)
        return true
      case 'Enter':
      case 'F2': {
        // 格内控件平时锁在 Tab 序列之外：先放开这一格，再取第一个控件
        const lock = service.refs.get('cellWidgets')
        const widget = (lock ? lock.release(cellEl) : getTabbables(cellEl).filter(el => el !== cellEl))[0]
        // 格内有可聚焦的控件：把焦点交给它，进入格内编辑
        if (widget) {
          event.preventDefault()
          focusSafely(widget)
          return true
        }
        lock?.relock()
        // 格内没有控件：Enter 是这一格的行主操作，F2 无事可做
        if (event.key === 'Enter' && !row.disabled) {
          event.preventDefault()
          // 按住不放的 Enter 不重复触发行主操作
          if (!event.repeat)
            prop('onAction')?.({ value: rowId, column })
        }
        return true
      }
      default:
        return false
    }
  }

  return {
    // 键盘全在 body 上收口，行只管声明自己。
    // 收口点选 body 而不是 root，否则 root 的兜底 Tab 位会让表头把手被跳过。
    getBodyProps: () => normalize.element({
      ...parts.body.attrs,
      'role': 'rowgroup',
      // 子行的进退场接上之前的首帧，已有的行直接呈现、不播进场
      'data-instant': dataAttr(!context.get('rowMotionTracked')),
      // 焦点在表体外时容器兜底进 Tab 序列，由 onFocus 转投给行。
      // 判据用 focusedRow 而非 anchor：anchor 可能指向已删掉或不在本页的行，那时无人认领 tabindex=0
      'tabindex': focusedRow == null ? 0 : -1,
      'data-empty': dataAttr(isEmpty),
      // 键盘按序处理：格级导航（navigation 为 cell）→ 可编辑目标放行 → Ctrl/Cmd + A 全选
      // → Alt + 方向键换位 → 导航键 → Enter 行主操作 → 左右键展开收起 → Space 选中
      'onKeyDown': (event: KeyboardEvent) => {
        // 输入法组合中的按键是给候选框的，不是给表格的
        if (isComposingEvent(event))
          return
        if (cellMode && cellKeyDown(event))
          return
        // 落在可编辑控件上的按键归那个控件
        if (isEditableTarget(event.target))
          return
        const body = event.currentTarget as HTMLElement
        const command = event.ctrlKey || event.metaKey

        // Ctrl/Cmd + A 全选。单选与不可选的表格不接这个键，让它回落到浏览器的全选
        if (command && !event.altKey && (event.key === 'a' || event.key === 'A')) {
          // 只有复选的表格才认全选，单选与不可选的放行给浏览器
          if (mode !== 'multiple')
            return
          event.preventDefault()
          // 按住不放会连发 keydown，这是切换：重复执行会来回翻转
          if (event.repeat)
            return
          send({ type: 'SELECTION.ALL_TOGGLE' })
          return
        }

        // Alt + 上下键换行位。一按就是一次已过守卫的完整提交，不进拖动态——
        // 裸方向键是导航、Space 是选中、左右键是展开收起，模态拾起在这里无处落脚
        if (event.altKey && !command && focusedRow != null && !isRowDisabled(focusedRow)) {
          // 行是纵向排的；轴之外的键不归换位管
          // 树形表多认左右键：改一层缩进。平表没有层级，那两个键放行给页面
          const intent = nested
            ? treeRowIntentFromKey(event.key, dir === 'rtl')
            : flatMoveIntentFromKey(event.key, 'vertical')
          if (intent) {
            // 没打开换位就不归表格管，这个组合键放行给页面——
            // 与另外三处（列、树、标签）同一个写法
            if (!rowReorderable)
              return
            // Alt + 方向键在部分浏览器是前进后退，认了就得挡住。
            // 降级时照样挡：键是认下了的，只是这张表此刻搬不动
            event.preventDefault()
            // 没被挡住（没有排序链、没有虚拟化）才真正换位
            if (rowBlocked == null) {
              const target = tableRowMoveCommand(visibleRows, focusedRow, intent)
              // 已在同层首 / 末、没有可去的落点：不发事件
              if (target)
                send({ type: 'ROW.MOVE_BY', rowId: focusedRow, target })
            }
            return
          }
        }

        // 其余带 Ctrl/Cmd/Alt 的组合一律不归表格管（Ctrl+Home 之类归浏览器与读屏）
        if (command || event.altKey)
          return

        // 上下键与 Home/End 走可见数据行；轴固定 vertical，左右键另有展开/收起语义
        const intent = navIntentFromKey(event, { axis: 'vertical' })
        // 上下键与 Home / End：移动焦点行
        if (intent) {
          event.preventDefault()
          focusBy(body, intent)
          return
        }

        const row = focusedRow != null ? metaOf(focusedRow) : undefined
        // 没有焦点行：下面这些行级键无从谈起
        if (!row)
          return

        // Enter 触发行主操作：只认焦点停在行上，落在行内控件上的 Enter 归那个控件
        if (event.key === 'Enter') {
          const target = event.target as HTMLElement | null
          // 焦点不在行本身（比如落在行内控件上），或这一行不是锚点行、已禁用：不触发
          if (!target?.matches(parts.row.selector) || itemValue(target) !== row.id || row.disabled)
            return
          event.preventDefault()
          // 按住不放的 Enter 不重复触发行主操作
          if (!event.repeat)
            prop('onAction')?.({ value: row.id, column: null })
          return
        }

        // rtl 下左右键整体对调：展开永远是"往里去"的那个方向
        const { forward, backward } = inlineArrowKeys(dir)

        if (event.key === forward) {
          // 不可展开、已展开或禁用的行改不了展开态，这个键放行给页面
          if (!row.expandable || row.expanded || row.disabled)
            return
          event.preventDefault()
          send({ type: 'ROW.EXPAND', value: row.id })
          return
        }

        // 往回去的键：只有可展开、已展开且未禁用的行才收起，其余放行
        if (event.key === backward) {
          if (!row.expandable || !row.expanded || row.disabled)
            return
          event.preventDefault()
          send({ type: 'ROW.COLLAPSE', value: row.id })
          return
        }

        if (event.key === ' ') {
          // 选不动就不吞这个键：Space 必须放行给页面滚动
          if (mode === 'none' || row.disabled)
            return
          event.preventDefault()
          send({ type: 'ROW.SELECT', value: row.id, extend: event.shiftKey })
        }
      },
      // 焦点进入表体：落到选中行，没有就落到首个可停留的行
      'onFocus': (event: FocusEvent) => {
        const body = event.currentTarget as HTMLElement
        // 只接管从表体外进来的焦点：体内 Shift+Tab 往外退时转投会把人困在表格里
        if (contains(body, event.relatedTarget as Node | null))
          return
        const list = rowEls(body)
        // 焦点进入表体落在选中行上；不可停留时退回首个可停留行，两路都取不到则留在容器上
        const selected = list.find((el) => {
          const value = itemValue(el)
          return value != null && isSelected(value) && !isItemDisabled(el)
        })
        // 落点行自己的 onFocus 会把锚点接过去
        focusItem(selected ?? navigateItems(list, null, 'first'))
      },
      // 焦点移出表体：上报失焦，让焦点锚点重新选择
      'onFocusOut': (event: FocusEvent) => {
        const body = event.currentTarget as HTMLElement
        // 焦点还在表体内部：不算离开
        if (contains(body, event.relatedTarget as Node | null))
          return
        send({ type: 'TABLE.BLUR' })
      },
    }),
  }
}
