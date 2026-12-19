/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 表格连接层的行与单元格：表体行、表尾行与格子（含合并区、截断提示与单元格级导航的落点）。

import type { PropTypes } from '@xihan-ui/core'
import type { TableConnectContext } from './table.connect.shared'
import type { TableApi } from './table.types'
import { dataAttr, ITEM_VALUE_ATTR, warn } from '@xihan-ui/core'
import { fromInlineControl } from '../shared/dom/interactive-target'
import { tableAnatomy } from './table.anatomy'
import { columnSizeStyle, measureRowGroups } from './table.connect.shared'
import { rowGroupRects, rowReorderReason } from './table.drag'

const parts = tableAnatomy.build()

/** 压线判定的容差（px），与文本截断同一个数：滚动宽度与可视宽度各自取整，恰好放得下的一行会差出 1 来。 */
const TRUNCATE_EDGE_TOLERANCE = 1

/**
 * 截断格子此刻的全文：真被裁掉了才给，连续空白压成一个空格（原生提示照 HTML 的排版规则念）；没被裁掉或没有字时为 null。
 * 只在指针移进来那一下的事件处理里量一次，不挂观察器：一张表几百格各盯一份尺寸不值当。
 */
function truncatedText(el: HTMLElement): string | null {
  // 没被裁掉：没有要提示的全文
  if (el.scrollWidth <= el.clientWidth + TRUNCATE_EDGE_TOLERANCE)
    return null
  const text = (el.textContent ?? '').replace(/\s+/g, ' ').trim()
  return text || null
}

/** 行与单元格的取属性函数。 */
export function tableRowGetters<T extends PropTypes>(
  ctx: TableConnectContext<T>,
): Pick<TableApi<T>, 'getFooterRowProps' | 'getRowProps' | 'getCellProps'> {
  const {
    service,
    normalize,
    context,
    prop,
    send,
    sort,
    visibleRows,
    dataRows,
    headerRowCount,
    footerRowCount,
    hierarchical,
    parentRows,
    metaIndex,
    dataRowIndex,
    rowPosition,
    rowSetSize,
    metaOf,
    isRowHeader,
    isRowDisabled,
    rowState,
    detailId,
    columnIndex,
    columnOf,
    stickyAttrs,
    hasWidthOverride,
    basisWidth,
    spanColumnsStyle,
    spanKey,
    spanCovers,
    spanOrigins,
    spanRelays,
    footerSpanRow,
    rowSpanStyle,
    cellHint,
    mode,
    isSelected,
    cellMode,
    focusedRow,
    focusedColumn,
    anchor,
    draggingColumn,
    dropSide,
    rowReorderable,
    draggingRow,
    rowBlocked,
    rowDropSide,
    press,
  } = ctx

  /**
   * 行的按压只认落在行自己（含普通格子）上的事件：行选 / 展开把手各有自己的按压面，作者放进格子里的
   * 控件按下去是要点它们，不是要按这一行。
   */
  const onRowItself = <E extends Event>(handler: (event: E) => void) => (event: E): void => {
    const target = event.target as HTMLElement | null
    // 事件落在行内的控件或行选 / 展开把手上：不算行自己，忽略
    if (target?.closest(`input,textarea,select,button,a,[contenteditable],[role="button"],[role="checkbox"],${parts['row-select-trigger'].selector},${parts['expand-trigger'].selector}`))
      return
    handler(event)
  }

  return {
    // 表尾行：行号排在数据行之后，按 level 往后数；没声明行数或层号超出时不报行号
    getFooterRowProps: (footer) => {
      // 行号空间是按 footerRows 算的。渲了表尾行却没声明行数，或层号越过了行数，报出去会与别的行撞号；
      // 此时宁可不报行号，也不给一个错的
      const level = Math.trunc(footer?.level ?? 1) || 1
      const counted = level >= 1 && level <= footerRowCount
      warn(counted, `table: 第 ${level} 行表尾超出了 footerRows（${footerRowCount}），这一行不会报 aria-rowindex`)
      return normalize.element({
        ...parts.row.attrs,
        'role': 'row',
        // 表尾排在行号空间的最后几行，第几行表尾按 level 往后数
        'aria-rowindex': counted ? headerRowCount + visibleRows.length + level : undefined,
        'data-section': 'footer',
      })
    },

    // 数据行：身份、选中、展开、禁用与焦点锚点都落在这里；键盘由表体收口，行自己只管声明与按压
    getRowProps: (row) => {
      const meta = metaOf(row.value)
      const selectable = mode !== 'none'
      // 按压只记事实：Space 的选中语义仍由冒泡到 body 的处理器承担；禁用行不进
      const pressing = press(`row:${row.value}`, isRowDisabled(row.value))
      return normalize.element({
        ...parts.row.attrs,
        ...rowState(row.value),
        // Space / Enter 与触屏按住投影 data-pressed，家族的按下面同时认它与指针 :active。
        // 行里的两颗把手与作者放进格子的控件各有自己的按压面：落在它们身上的按下与按键冒泡上来不算行的
        ...pressing,
        'onKeyDown': onRowItself(pressing.onKeyDown),
        'onKeyUp': onRowItself(pressing.onKeyUp),
        'onPointerUp': onRowItself(pressing.onPointerUp),
        'onPointerCancel': onRowItself(pressing.onPointerCancel),
        // 表体行走 Collection Item 的 page 语境（页内持久集合）：悬停 / 高亮 / 按下面与选中面（品牌淡底 +
        // 淡底前景）由家族按 aria-selected / aria-disabled 给出；标记由行首的勾选把手承担，行不投影子槽。
        // 表头 / 脚注行不投影：它们不是可选中的条目
        'data-xh-collection-item': '',
        'data-xh-collection-size': prop('size') ?? 'md',
        'data-xh-collection-context': 'page',
        // 导航、选中与展开都以此为行身份
        [ITEM_VALUE_ATTR]: row.value,
        'role': 'row',
        // 行号的事实源是 rows 加展开集合，不是 DOM 顺序；不在 rows 里的行不报行号
        'aria-rowindex': dataRowIndex.get(row.value),
        // 选择关停时不写 aria-selected：省略是不可选，false 是可选但没选中
        'aria-selected': selectable ? (isSelected(row.value) ? 'true' : 'false') : undefined,
        // 不可展开的行不报 aria-expanded，那是能展开却没展开的意思
        'aria-expanded': meta?.expandable ? (meta.expanded ? 'true' : 'false') : undefined,
        // aria-controls 只指向详情行：树形表的父行展开出的是子行，没有可指的那一行
        'aria-controls': meta?.expandable && !parentRows.has(row.value) ? detailId(row.value) : undefined,
        // treegrid 的层级不体现在 DOM 嵌套上，只能逐行报出来：数据行都在第一层
        'aria-level': hierarchical ? (metaIndex.get(row.value)?.level ?? 1) : undefined,
        // 层级三件套按摊平结果给：写死 1 的话树形表格所有行都报第一层
        'aria-posinset': hierarchical ? (metaIndex.get(row.value)?.posInSet ?? rowPosition.get(row.value)) : undefined,
        'aria-setsize': hierarchical ? (metaIndex.get(row.value)?.setSize ?? rowSetSize) : undefined,
        // 集合条目一律 aria-disabled，不用原生 disabled：原生 disabled 不可聚焦、不派 click
        'aria-disabled': isRowDisabled(row.value) ? 'true' : 'false',
        // roving tabindex：整张表只有锚点留在 Tab 序列内；单元格级导航时锚点落在格子上，行就退出
        'tabindex': anchor === row.value && !(cellMode && focusedColumn != null) ? 0 : -1,
        'data-section': 'body',
        'data-dragging': dataAttr(draggingRow === row.value),
        'data-drop': rowDropSide(row.value),
        'data-draggable': dataAttr(rowReorderable && rowBlocked == null && !isRowDisabled(row.value)),
        // 焦点是事实不是许可：禁用行被点到也记锚点，方向键才知道从哪儿起步。
        // 单元格级导航时只认落在行自己身上的焦点：React 的 onFocus 会冒泡，格子落焦不能把锚点拉回行
        'onFocus': (event: FocusEvent) => {
          // 单元格级导航时格子自己的焦点会冒泡到行上：不让它把锚点从格子拉回行
          if (cellMode && event.target !== event.currentTarget)
            return
          send({ type: 'ROW.FOCUS', value: row.value })
        },
        // 行主操作：点中的那一格给出列 id。行内控件与把手各有自己的点击，拖动松手的那一次不算
        'onClick': onRowItself((event: MouseEvent) => {
          // 刚拖动松手触发的那一次点击：吞掉，不当作行主操作
          if (service.refs.get('swallowClick')) {
            service.refs.set('swallowClick', false)
            return
          }
          const target = event.target as HTMLElement | null
          // 非主键、行已禁用、或点在行拖拽把手上：不触发行主操作
          if (event.button !== 0 || isRowDisabled(row.value) || target?.closest(parts['row-drag-trigger'].selector))
            return
          const rowEl = event.currentTarget as HTMLElement
          const cell = target?.closest<HTMLElement>(parts.cell.selector)
          const column = cell && cell.closest(parts.row.selector) === rowEl ? cell.getAttribute(ITEM_VALUE_ATTR) : null
          prop('onAction')?.({ value: row.value, column })
        }),
        // 整行都是拖动源，没有把手。按在行里的交互控件上不起拖：
        // 那些地方按下去是要点它们，不是要搬这一行。触屏按下进按压通道，与起拖两路互不相干
        'onPointerDown': (event: PointerEvent) => {
          service.refs.set('swallowClick', false)
          onRowItself(pressing.onPointerDown)(event)
          // 只认主键：右键要弹上下文菜单，中键是自动滚动。
          // 触屏也不认：拖行是纵向的，而纵向手势在按下那一刻就归了浏览器滚动，
          // touch-action 事后改不回来。触屏那一路走 row-drag-trigger 把手。
          // 禁用的行不是拖动源：它自己动不了，别人仍可以落在它前后
          if (!rowReorderable || isRowDisabled(row.value)
            || event.button !== 0 || event.pointerType === 'touch') {
            return
          }
          // 排序链与树形在渲染期就知道；虚拟滚动那一条要量过才知道，
          // 所以它不进这道守卫——否则判过一次就再也没有重新测量的机会
          if (rowReorderReason(sort.length) != null)
            return
          const el = event.currentTarget as HTMLElement | null
          // 按在行内的交互控件上：不起拖
          if (fromInlineControl(event.target, el))
            return
          const body = el?.closest<HTMLElement>('[data-scope="table"][data-part="body"]')
          // 找不到所在的表体：不拖
          if (!body)
            return
          const rects = rowGroupRects(measureRowGroups(body))
          // 量到的行数与数据行数对不上 = 宿主只渲了一段，窗口外的行没有矩形。
          // 无条件写回：这一下量出来能拖，就把上一次记下的原因清掉
          const blocked = rects.length !== dataRows.length ? 'virtualized' : null
          send({ type: 'ROW.REORDER_BLOCKED', reason: blocked })
          // 行数对不上（虚拟化）：已记下原因，不起拖
          if (blocked)
            return
          send({
            type: 'ROW_DRAG.START',
            rowId: row.value,
            rects,
            originY: event.clientY,
            pointerId: event.pointerId,
            source: el,
          })
        },

      })
    },

    // 单元格：被合并区盖住的格子（横向跨过的不渲染，下面行里合并区最左一列留占位）；合并起点带跨列跨行；其余按列定义给宽度、冻结与对齐
    getCellProps: (cell) => {
      const def = columnOf(cell.value)
      const sticky = stickyAttrs(def)
      // 合并区按行身份查：表体格子是行 id，表尾格子是第几行表尾
      const spanRow = cell.row ?? (cell.footer != null ? footerSpanRow(Math.trunc(cell.footer) || 1) : undefined)
      const relay = cell.row != null ? spanRelays.get(spanKey(cell.row, cell.value)) : undefined
      const cover = relay ? undefined : spanRow != null ? spanCovers.get(spanKey(spanRow, cell.value)) : undefined
      // 被合并掉的格子：同一行里横向跨过的不渲染；下面行里合并区最左那一列留占位保住宽度，其余不渲染
      if (cover) {
        return normalize.element({
          ...parts.cell.attrs,
          [ITEM_VALUE_ATTR]: cell.value,
          'aria-hidden': true,
          'data-covered': dataAttr(true),
          'hidden': cover.spacer ? undefined : true,
          ...sticky,
          'style': { ...sticky.style as Record<string, unknown>, ...spanColumnsStyle(cover.columnIndex, cover.colSpan) },
        })
      }
      const origin = relay ?? (spanRow != null ? spanOrigins.get(spanKey(spanRow, cell.value)) : undefined)
      // 跨列数只在真的跨了列时报，1 是默认值；合并区算出来的与作者写的取大者
      const spanCols = Math.max(cell.colSpan ?? 1, origin?.colSpan ?? 1)
      const colSpan = spanCols > 1 ? spanCols : undefined
      const rowSpan = origin && origin.rowSpan > 1 ? origin.rowSpan : undefined
      // 宽度跟报给读屏的跨列数走：作者写的 colSpan（详情行整行铺开）同样按跨过的列相加，
      // 只按起点列算会把整行内容关进那一列的定宽里
      const startIndex = columnIndex.get(cell.value)
      const sizeStyle = colSpan && startIndex != null
        ? spanColumnsStyle(startIndex - 1, colSpan)
        : columnSizeStyle(def, hasWidthOverride(cell.value), basisWidth(def))
      const spanStyle = rowSpan && origin ? rowSpanStyle(origin.rowIndex, rowSpan) : {}
      // 截断格子：表体按行、表尾按第几行表尾认这一格，原生提示只写给指针停着、字又被裁掉的那一格
      const hintKey = def?.truncate && spanRow != null ? spanKey(spanRow, cell.value) : undefined
      const truncateProps = hintKey === undefined
        ? {}
        : {
            'data-truncate': dataAttr(true),
            ...(cellHint?.cell === hintKey ? { title: cellHint.text } : {}),
            // 触屏没有悬停提示可出，不为它量
            'onPointerEnter': (event: PointerEvent) => {
              const el = event.currentTarget as HTMLElement | null
              // 触屏、或节点已不在：不量
              if (!el || event.pointerType === 'touch')
                return
              const text = truncatedText(el)
              send({ type: 'CELL.HINT', value: text == null ? null : { cell: hintKey, text } })
            },
            // 指针离开：撤掉这一格的提示
            'onPointerLeave': () => {
              // 提示还属于这一格才撤，别的格子的提示不动
              if (context.get('cellHint')?.cell === hintKey)
                send({ type: 'CELL.HINT', value: null })
            },
          }
      return normalize.element({
        ...parts.cell.attrs,
        // 列身份与表头格发同一份：少了它，使用者按列写的样式只命中表头，
        // 同一列在表头与表体分到的余量就不一样，列边界跟着错开
        [ITEM_VALUE_ATTR]: cell.value,
        // 行表头列的格子报 rowheader：读屏念某一格时连着念出这一行的表头
        'role': isRowHeader(def, cell.row, cell.footer != null) ? 'rowheader' : 'gridcell',
        'aria-colindex': columnIndex.get(cell.value),
        'aria-colspan': colSpan,
        'aria-rowspan': rowSpan,
        'data-row-span': dataAttr(!!rowSpan),
        // 表头与脚注的格子不给 row，也就没有选中/禁用可言
        'data-selected': cell.row != null ? dataAttr(isSelected(cell.row)) : undefined,
        'data-disabled': cell.row != null ? dataAttr(isRowDisabled(cell.row)) : undefined,
        // 单元格级导航：表体格子是焦点落点，roving 只留锚点格在 Tab 序列内。格内控件落焦也记成这一格
        ...(cellMode && cell.row != null && cell.footer == null
          ? {
              tabindex: focusedRow === cell.row && focusedColumn === cell.value ? 0 : -1,
              // 每次落焦都记一次，不与现有锚点比对
              onFocusIn: () => send({ type: 'CELL.FOCUS', row: cell.row!, column: cell.value }),
            }
          : {}),
        // 与表头格同发：指示线要贯穿整张表，只画在列头上会看不出落到哪儿
        'data-dragging': dataAttr(draggingColumn === cell.value),
        'data-drop': dropSide(cell.value),
        'data-align': def?.align,
        ...truncateProps,
        ...sticky,
        ...(Object.keys(sizeStyle).length || Object.keys(spanStyle).length
          ? { style: { ...sticky.style as Record<string, unknown>, ...sizeStyle, ...spanStyle } }
          : {}),
      })
    },
  }
}
