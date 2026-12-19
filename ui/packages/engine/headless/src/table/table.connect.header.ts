/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 表格连接层的表头与列：表头行、列头（含分组格与纵向跨行的占位）、列名、排序钮与改宽把手。

import type { PropTypes } from '@xihan-ui/core'
import type { TableConnectContext } from './table.connect.shared'
import type { TableApi } from './table.types'
import { dataAttr, hasCommandModifier, ITEM_VALUE_ATTR } from '@xihan-ui/core'
import { tableAnatomy } from './table.anatomy'
import { columnSizeStyle } from './table.connect.shared'
import { TABLE_COLUMN_LARGE_STEP, TABLE_COLUMN_MIN_WIDTH, TABLE_COLUMN_STEP } from './table.machine'

const parts = tableAnatomy.build()

/**
 * 量出这一行里全部列此刻的宽度。
 *
 * 从表头格往上找到它所在的那一行再往下查，而不是从 root 查：详情行与脚注行里也有格子，
 * 以行为界才只拿到列标题这一排。
 */
function measureColumns(header: HTMLElement): Record<string, number> {
  const row = header.closest<HTMLElement>('[data-scope="table"][data-part="row"]') ?? header.parentElement
  const out: Record<string, number> = {}
  // 找不到所在的表头行：量不出来，返回空
  if (!row)
    return out
  // 取这一行里每个列头此刻的宽度（边框盒宽）
  for (const el of row.querySelectorAll<HTMLElement>('[data-scope="table"][data-part="column-header"]')) {
    const id = el.getAttribute(ITEM_VALUE_ATTR)
    // 没有列 id 的列头跳过
    if (id)
      out[id] = el.getBoundingClientRect().width
  }
  return out
}

/** 改宽把手上的方向键：往行尾侧推是加宽。rtl 下左右两键对调，语义恒是「加宽 / 收窄」。 */
function resizeStepFromKey(key: string, rtl: boolean): number | null {
  // 往行尾侧推是加宽，rtl 下反过来
  if (key === 'ArrowRight')
    return rtl ? -1 : 1
  if (key === 'ArrowLeft')
    return rtl ? 1 : -1
  return null
}

/** 表头与列系部件的取属性函数。 */
export function tableHeaderGetters<T extends PropTypes>(
  ctx: TableConnectContext<T>,
): Pick<TableApi<T>, 'getHeaderRowProps' | 'getColumnHeaderProps' | 'getColumnLabelProps' | 'getSortTriggerProps' | 'getColumnResizeTriggerProps'> {
  const {
    normalize,
    context,
    prop,
    send,
    label,
    dir,
    headerRowCount,
    headerCells,
    headerCellFirst,
    columnIndex,
    columnOf,
    stickyAttrs,
    hasWidthOverride,
    basisWidth,
    spanColumnsStyle,
    rowSpanStyle,
    numericWidth,
    filterValue,
    sortDirection,
    sortPriority,
    toggleSortOf,
    draggingColumn,
    dropSide,
    press,
    isCommitKey,
  } = ctx

  /** 列系部件（column-header / sort-trigger）共用的排序标记。 */
  const sortState = (value: string): Record<string, string | number | undefined> => {
    const direction = sortDirection(value)
    return {
      'data-sort': direction ?? undefined,
      // 优先级只在参与排序时给：多字段排序的序号是皮肤画角标的依据
      'data-sort-index': direction ? sortPriority(value) : undefined,
    }
  }

  return {
    // 表头行不进方向键序列，也不认领 Tab 位；表头里的排序与全选把手各自占位
    getHeaderRowProps: header => normalize.element({
      ...parts.row.attrs,
      'role': 'row',
      // 多级表头逐层占行号：第几行表头就是第几行
      'aria-rowindex': Math.max(1, Math.min(Math.trunc(header?.level ?? 1) || 1, headerRowCount)),
      'data-section': 'header',
    }),

    // 列头有三种形态：被上层叶子列纵向跨过的占位（对读屏隐藏）、分组格（横跨它的叶子列，不排序）、叶子列（带排序、改宽、冻结与拖动落点状态）
    getColumnHeaderProps: (column) => {
      const cell = column.level != null
        ? headerCells.get(`${column.value}\u0000${column.level}`)
        : headerCellFirst.get(column.value)
      // 被上层的叶子列纵向跨过的占位：保住那一列的宽度与冻结，对读屏隐藏
      if (cell?.covered) {
        const def = columnOf(column.value)
        const sticky = stickyAttrs(def)
        const sizeStyle = columnSizeStyle(def, hasWidthOverride(column.value), basisWidth(def))
        return normalize.element({
          ...parts['column-header'].attrs,
          [ITEM_VALUE_ATTR]: column.value,
          'aria-hidden': true,
          'data-covered': dataAttr(true),
          ...sticky,
          ...(Object.keys(sizeStyle).length ? { style: { ...sticky.style as Record<string, unknown>, ...sizeStyle } } : {}),
        })
      }
      // 分组格：横跨它的叶子列，不排序、不改宽、不冻结
      if (cell && !cell.leaf) {
        return normalize.element({
          ...parts['column-header'].attrs,
          [ITEM_VALUE_ATTR]: column.value,
          'role': 'columnheader',
          'aria-colindex': cell.colIndex,
          'aria-colspan': cell.colSpan > 1 ? cell.colSpan : undefined,
          'data-group': dataAttr(true),
          'style': spanColumnsStyle(cell.colIndex - 1, cell.colSpan),
        })
      }
      const def = columnOf(column.value)
      // 较浅的叶子列纵向跨到最后一行表头
      const headerSpan = cell && cell.rowSpan > 1 ? cell.rowSpan : undefined
      const sortable = !!def?.sortable
      const direction = sortDirection(column.value)
      const sizeStyle = columnSizeStyle(def, hasWidthOverride(column.value), basisWidth(def))
      const sticky = stickyAttrs(def)
      return normalize.element({
        ...parts['column-header'].attrs,
        ...sortState(column.value),
        [ITEM_VALUE_ATTR]: column.value,
        'role': 'columnheader',
        'aria-colindex': columnIndex.get(column.value),
        'aria-rowspan': headerSpan,
        'data-row-span': dataAttr(!!headerSpan),
        // 可排序但没在排的列报 none，不可排序的列不写 aria-sort
        'aria-sort': sortable
          ? (direction === 'asc' ? 'ascending' : direction === 'desc' ? 'descending' : 'none')
          : undefined,
        'data-sortable': dataAttr(sortable),
        // 这一列正在筛：皮肤据此把列头里的筛选钮换成品牌色
        'data-filtered': dataAttr((filterValue[column.value]?.length ?? 0) > 0),
        // 拖动中：被拖的那一列自己降透明度，落点那一列画指示线。
        // 两个属性都不带位移——被拖的列原地不动，冻结列的吸附才不会被祖先 transform 打死
        'data-dragging': dataAttr(draggingColumn === column.value),
        'data-drop': dropSide(column.value),
        'data-align': def?.align,
        ...sticky,
        // 列宽由连接层写进内联 inline-size：那条轴归它，皮肤不再声明；吸附偏移与纵向合并的高度与它同住一个 style
        ...(() => {
          const style = {
            ...sticky.style as Record<string, unknown>,
            ...sizeStyle,
            ...(headerSpan && cell ? rowSpanStyle(cell.level, headerSpan) : {}),
          }
          return Object.keys(style).length ? { style } : {}
        })(),
      })
    },

    // 列名装在自己的部件里而不是裸文本：列头是 flex 行，裸文本是匿名 flex item，min-inline-size 为 auto
    // （nowrap 文本的 min-content）缩不下去，窄列上会把定尺的把手连同 auto 外边距一起挤出列头盒；
    // 皮肤给不了匿名项 min-inline-size: 0 / text-overflow，只有真实节点才能收窄出省略号。无状态，只投部件属性
    getColumnLabelProps: () => normalize.element({
      ...parts['column-label'].attrs,
    }),

    // 排序钮：点击或 Enter / Space 切换排序，按住 Shift 是追加到排序链；不可排序的列退出 Tab 序列
    getSortTriggerProps: (column) => {
      const def = columnOf(column.value)
      const sortable = !!def?.sortable
      const pressing = press(`sort:${column.value}`, !sortable)
      return normalize.element({
        ...parts['sort-trigger'].attrs,
        'data-xh-glyph': '',
        ...sortState(column.value),
        // Space / Enter 与触屏按住投影 data-pressed，家族的按下面同时认它与指针 :active
        ...pressing,
        // 显式给角色：作者常写成 <span>，读屏听不出能按。
        // 当前排序方向由祖先 column-header 的 aria-sort 报出，不在这儿重复
        'role': 'button',
        // 钮不包列名：列名留在 column-header 上，钮里只有一枚箭头，名字得自己说清是给哪一列排序
        'aria-label': label.sort(def?.label ?? column.value),
        // 独立的定尺图标钮：接 Action Control icon 档、ghost 形态，与展开箭头同款——
        // 面与 0.97 按压由家族给，边长由皮肤钉在指示符档；悬停 / 按下面按表头 host 槽下发的淡底阶梯走
        'data-xh-action-control': '',
        'data-xh-action-profile': 'icon',
        'data-xh-action-variant': 'ghost',
        'data-xh-action-display': 'always',
        'data-xh-action-size': prop('size') ?? 'md',
        // 排序把手不属于 roving 行组，自己占一个 Tab 位；不可排序的列退出 Tab 序列
        'tabindex': sortable ? 0 : -1,
        'aria-disabled': sortable ? 'false' : 'true',
        'data-disabled': dataAttr(!sortable),
        // 按住 Shift 点是"追加到排序链"，裸点是"整条链换成这一列"
        'onClick': (event: MouseEvent) => {
          // 不可排序的列：忽略点击
          if (sortable)
            toggleSortOf(column.value, event.shiftKey)
        },
        // 先记按压态，再把 Enter / Space 当作一次点击
        'onKeyDown': (event: KeyboardEvent) => {
          pressing.onKeyDown(event)
          // 不是确认键，或这一列不可排序：不处理
          if (!isCommitKey(event) || !sortable)
            return
          event.preventDefault()
          toggleSortOf(column.value, event.shiftKey)
        },
      })
    },

    // 列宽把手：指针按下开始拖动改宽，方向键按步长调整；算不出 px 宽度的列不可改宽
    getColumnResizeTriggerProps: (column) => {
      const def = columnOf(column.value)
      // 可聚焦的 separator 是个 widget，读屏要一个数值。算不出 px 宽度（列宽写成
      // 百分比这类）就不认可改宽——键盘本来也动不了它，只让指针拖会留下一个
      // 读屏读不出、键盘够不着的半残控件
      const width = numericWidth(column.value, def)
      const resizable = !!def?.resizable && width != null
      const active = context.get('resizingColumn') === column.value
      return normalize.element({
        ...parts['column-resize-trigger'].attrs,
        [ITEM_VALUE_ATTR]: column.value,
        // 显式给角色：作者常写成 <span>，读屏听不出能操作
        'role': 'separator',
        // 分隔条自身是竖的：它把左右两列分开
        'aria-orientation': 'vertical',
        'aria-label': label.columnResize(def?.label ?? column.value),
        'aria-valuenow': width ?? undefined,
        'aria-valuemin': resizable ? (def?.minWidth ?? TABLE_COLUMN_MIN_WIDTH) : undefined,
        'aria-valuemax': resizable ? def?.maxWidth : undefined,
        // 改宽把手自己占一个 Tab 位，不属于表体的 roving 行组；不可改宽的列退出 Tab 序列
        'tabindex': resizable ? 0 : -1,
        'aria-disabled': resizable ? 'false' : 'true',
        'data-disabled': dataAttr(!resizable),
        'data-resizing': dataAttr(active),
        // 不关掉这一轴的默认手势，触屏上手指一划就被系统收走（pointercancel）
        'style': { touchAction: resizable ? 'none' : undefined },
        // 按下即起拖：量出此刻的真实列宽与各列宽度快照，再进入改宽状态
        'onPointerDown': (event: PointerEvent) => {
          // 只认主键：右键要弹上下文菜单，中键是自动滚动
          if (!resizable || event.button !== 0)
            return
          // 量一次真实列宽：列定义里的 width 可能没写、也可能是百分比这类算不出 px 的写法。
          // 事件处理器里碰 DOM 是允许的，渲染期才不许
          const trigger = event.currentTarget as HTMLElement | null
          const header = trigger?.closest<HTMLElement>('[data-scope="table"][data-part="column-header"]')
          // 找不到所在的列头：不拖
          if (!header)
            return
          event.preventDefault()
          send({
            type: 'COLUMN_RESIZE.START',
            columnId: column.value,
            startWidth: header.getBoundingClientRect().width,
            originX: event.clientX,
            snapshot: measureColumns(header),
          })
        },
        // 方向键调宽，按住 Shift 用大步长
        'onKeyDown': (event: KeyboardEvent) => {
          // 不可改宽的列：不处理
          if (!resizable)
            return
          // 带 Ctrl/Cmd/Alt 的组合一律不归改宽管（Alt+方向键之类归浏览器与读屏）。
          // Shift 不在此列：它是大步，见下
          if (hasCommandModifier(event))
            return
          const step = resizeStepFromKey(event.key, dir === 'rtl')
          // 不是左右方向键：放行
          if (step == null)
            return
          event.preventDefault()
          send({ type: 'COLUMN_RESIZE.STEP', columnId: column.value, delta: step * (event.shiftKey ? TABLE_COLUMN_LARGE_STEP : TABLE_COLUMN_STEP) })
        },
      })
    },
  }
}
