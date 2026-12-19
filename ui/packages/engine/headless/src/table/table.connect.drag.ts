/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 表格连接层的拖动换位：行的拖动把手、列的拖拽把手与拖动过程的读屏播报区。

import type { PropTypes } from '@xihan-ui/core'
import type { TableConnectContext } from './table.connect.shared'
import type { TableApi } from './table.types'
import { dataAttr, hasCommandModifier, ITEM_VALUE_ATTR, VISUALLY_HIDDEN_STYLE } from '@xihan-ui/core'
import { tableAnatomy } from './table.anatomy'
import { measureRowGroups } from './table.connect.shared'
import { columnDragRects, columnMoveCommand, columnMoveIntentFromKey, rowGroupRects, rowReorderReason } from './table.drag'

const parts = tableAnatomy.build()

/** 拖动换位部件的取属性函数。 */
export function tableDragGetters<T extends PropTypes>(
  ctx: TableConnectContext<T>,
): Pick<TableApi<T>, 'getRowDragTriggerProps' | 'getColumnDragTriggerProps' | 'getLiveRegionProps'> {
  const {
    normalize,
    send,
    label,
    dir,
    sort,
    columns,
    dataRows,
    columnOf,
    isRowDisabled,
    draggableColumns,
    draggingColumn,
    rowReorderable,
    draggingRow,
    rowBlocked,
    focusOwnerRow,
  } = ctx
  return {
    getRowDragTriggerProps: (row) => {
      const draggable = rowReorderable && rowBlocked == null
      return normalize.element({
        ...parts['row-drag-trigger'].attrs,
        [ITEM_VALUE_ATTR]: row.value,
        // 把手对读屏隐藏、也不占 Tab 位：键盘那一路由表体上的 Alt + 上下键承担
        'aria-hidden': true,
        'tabindex': -1,
        'data-disabled': dataAttr(!draggable),
        'data-dragging': dataAttr(draggingRow === row.value),
        // 手势从按下那一刻就归拖动。这一小块地方因此不再跟着表格滚，
        // 换来的是触屏上拖得动——整行起手在触屏上做不到这件事
        'style': { touchAction: draggable ? 'none' : undefined },
        // 把手按下即起拖：先过守卫（可拖、行未禁用、主键、没有排序链），再量行位；量到的行数与数据行数对不上说明被虚拟化只渲了一段，此时不拖
        'onPointerDown': (event: PointerEvent) => {
          // 不看 rowBlocked：虚拟滚动那一条要量过才知道，把它放进守卫
          // 就等于判过一次再也回不来
          if (!rowReorderable || isRowDisabled(row.value) || event.button !== 0)
            return
          if (rowReorderReason(sort.length) != null)
            return
          const el = event.currentTarget as HTMLElement | null
          const body = el?.closest<HTMLElement>('[data-scope="table"][data-part="body"]')
          // 找不到所在的表体：不拖
          if (!body)
            return
          const rects = rowGroupRects(measureRowGroups(body))
          // 无条件写回：这一下量出来能拖，就把上一次记下的原因清掉
          const blocked = rects.length !== dataRows.length ? 'virtualized' : null
          send({ type: 'ROW.REORDER_BLOCKED', reason: blocked })
          // 行数对不上（虚拟化）：已记下原因，不起拖
          if (blocked)
            return
          event.preventDefault()
          // tabindex=-1 的节点是点得到焦点的：不显式接管，焦点会停在这个 aria-hidden 的把手上。
          // 同一行里另外两个把手（选择、展开）也是这么做的
          focusOwnerRow(event.currentTarget as HTMLElement)
          send({
            type: 'ROW_DRAG.START',
            rowId: row.value,
            rects,
            originY: event.clientY,
            pointerId: event.pointerId,
            // 拖动源取把手所属的那一行：把手跟着行一起挪
            source: el?.closest<HTMLElement>('[data-scope="table"][data-part="row"]') ?? null,
            // 把手是专门的拖动入口，意图无歧义：按下即拖，不等激活距离
            activate: true,
          })
        },
      })
    },

    // 列拖拽把手：指针按下起拖，键盘用方向键在可拖段内挪位；不可拖的列产出报不可用的把手
    getColumnDragTriggerProps: (column) => {
      const def = columnOf(column.value)
      // 可拖的判据由 draggableColumnIds 一处说了算：声明了 reorderable、不是冻结列、
      // 且与本列同处最长的那一段。不在段里的列产出一个报不可用的把手，
      // 而不是干脆不渲——列头的构成随拖动状态变会让 Tab 序列在拖动中跳动
      const draggable = draggableColumns.includes(column.value)
      return normalize.element({
        ...parts['column-drag-trigger'].attrs,
        [ITEM_VALUE_ATTR]: column.value,
        // 显式给角色：作者常写成 <span>，读屏听不出能按
        'role': 'button',
        'aria-label': label.columnDrag(def?.label ?? column.value),
        // 与同一个列头里的改宽把手（role=separator）区分开：两个都答方向键，
        // 一个改宽一个换位，读屏得能说清按的是哪一个
        'aria-roledescription': label.columnDragRoleDescription,
        // 拖拽把手自己占一个 Tab 位，不属于表体的 roving 行组；不可拖的列退出 Tab 序列
        'tabindex': draggable ? 0 : -1,
        'aria-disabled': draggable ? 'false' : 'true',
        'data-disabled': dataAttr(!draggable),
        'data-dragging': dataAttr(draggingColumn === column.value),
        // 不关掉这一轴的默认手势，触屏上手指一划就被系统收走（pointercancel）
        'style': { touchAction: draggable ? 'none' : undefined },
        // 按下即起拖：量一次可拖列此刻的横向位置作快照，再进入列拖动
        'onPointerDown': (event: PointerEvent) => {
          // 只认主键：右键要弹上下文菜单，中键是自动滚动
          if (!draggable || event.button !== 0)
            return
          const trigger = event.currentTarget as HTMLElement | null
          const header = trigger?.closest<HTMLElement>('[data-scope="table"][data-part="column-header"]')
          const row = header?.closest<HTMLElement>('[data-scope="table"][data-part="row"]') ?? header?.parentElement
          // 找不到所在的表头行：不拖
          if (!row)
            return
          // 量一次可拖列此刻的横向位置。事件处理器里碰 DOM 是允许的，渲染期才不许。
          // 快照全程不重量：重量会让「让位之后再判落点」自激振荡
          const boxes = new Map<string, { start: number, size: number }>()
          // 读每个列头的横向位置与宽度，作为落点判定的快照
          for (const el of row.querySelectorAll<HTMLElement>('[data-scope="table"][data-part="column-header"]')) {
            const id = el.getAttribute(ITEM_VALUE_ATTR)
            // 列头没有列 id：跳过
            if (id) {
              const rect = el.getBoundingClientRect()
              boxes.set(id, { start: rect.left, size: rect.width })
            }
          }
          event.preventDefault()
          send({
            type: 'COLUMN_DRAG.START',
            columnId: column.value,
            rects: columnDragRects(columns, id => boxes.get(id) ?? null),
            originX: event.clientX,
            pointerId: event.pointerId,
            // 拖动源取列头本身：把手是它的孩子，跟着它一起挪
            source: header ?? null,
          })
        },
        // 键盘换位：方向键挪一格，Home / End 挪到可拖段首 / 末
        'onKeyDown': (event: KeyboardEvent) => {
          // 这一列不可拖：不处理
          if (!draggable)
            return
          // 带 Ctrl/Cmd/Alt 的组合一律不归换位管（Alt+方向键之类归浏览器与读屏）
          if (hasCommandModifier(event))
            return
          const intent = columnMoveIntentFromKey(event.key, dir === 'rtl')
          // 不是换位键：放行
          if (intent == null)
            return
          event.preventDefault()
          const target = columnMoveCommand(draggableColumns, column.value, intent)
          // 已经在段首/段末：挡住默认行为但不发事件，也不回绕——回绕会让人以为按坏了
          if (target)
            send({ type: 'COLUMN.MOVE_BY', columnId: column.value, target })
        },
      })
    },

    /**
     * 拖动过程只说给读屏听。
     *
     * 它必须渲在 root **之外**：root 是 role=grid，grid 的子节点只能是 row 与 rowgroup，
     * 塞一个活动区域进去是 aria-required-children（critical）——不带 role 也一样，
     * 无角色但带全局 aria 属性的节点照样被算进 owned。两个适配器都把它渲成 root 的兄弟。
     *
     * 也必须在拖动开始之前就在 DOM 上——读屏不播报后插入的节点。
     */
    getLiveRegionProps: () => normalize.element({
      ...parts['live-region'].attrs,
      'data-xh-visually-hidden': '',
      'role': 'status',
      'aria-live': 'polite',
      'aria-atomic': 'true',
      'style': VISUALLY_HIDDEN_STYLE,
    }),
  }
}
