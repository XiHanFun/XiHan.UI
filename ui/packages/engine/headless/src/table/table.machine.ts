/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ContextFacade, RefsFacade } from '@xihan-ui/core'
import type { DragAnnounceKind } from '../shared/drag/drag'
import type { TableRowMove } from './table.drag'
import type { TableLayoutNeeds } from './table.layout'
import type {
  TableCellHint,
  TableColumnPreference,
  TableDropTarget,
  TableFilterValue,
  TableLayout,
  TablePressedKey,
  TableRowDef,
  TableRowReorderReason,
  TableSchema,
  TableScrollEdges,
  TableSelection,
  TableSelectionMode,
  TableSortDescriptor,
} from './table.types'
import { applySelection, cascadeState, cascadeToggle, collapseChecked, createResizeObserver, focusItem, ITEM_VALUE_ATTR, readDirection, setup, trackDisclosureMotion, trackListMotion, trackReorder } from '@xihan-ui/core'
import { clampSize, createPointerSession, resolveSessionDoc, shouldActivate } from '@xihan-ui/pointer'
import { sameArray as sameValues, uniqueArray as unique } from '../shared/collection/array'
import { inlineScrollEdges } from '../shared/dom/scroll-edges'
import { hitAlong, hitAlongNested, insertionIndex } from '../shared/drag/drag'
import { dragAnnouncement } from '../shared/drag/drag-announce'
import { snapshotDrift } from '../shared/drag/drag-drift'
import { TABLE_BODY_ROW_SELECTOR, TABLE_BODY_SELECTOR, TABLE_CELL_SELECTOR, TABLE_EXPANDED_ROW_SELECTOR, TABLE_MOTION_ROW_SELECTOR, TABLE_ROW_SELECTOR } from './table.anatomy'
import { createCellWidgetLock } from './table.cell-widgets'
import { orderColumnIds, resolveTableColumns, tableLeafColumns } from './table.columns'
import { canOwnChildren, draggableColumnIds, reorderTableRows, tableRowMoveOf, toColumnPreferenceIndex } from './table.drag'
import { measureTableLayout, sameTableLayout, TABLE_EMPTY_LAYOUT, tableLayoutNeeds } from './table.layout'
import { TABLE_DEFAULT_PAGE_SIZE, tableRowDefs } from './table.pipeline'
import { expandableTableRows, flattenTableRows, tableCascadeRoots, tableCascadeSelectableLeaves, tableRowCanExpand, tableSelectableRowIds, tableSelectionIds, tableToggleRowSelection, tableToggleSelectAll } from './table.rows'
import { tableNormalizeSort, tableToggleSort } from './table.sort'

/** 拖动改列宽时的缺省下限（px）。列定义可用 minWidth 覆盖。 */
export const TABLE_COLUMN_MIN_WIDTH = 48

const { createMachine } = setup<TableSchema>()

/** 级联勾选只在复选的树形表里成立：平表没有父子，单选没有「整枝」可言。 */
export function tableCascades(cascade: boolean | undefined, mode: TableSelectionMode, rows: readonly { parentId?: string }[]): boolean {
  return !!cascade && mode === 'multiple' && rows.some(row => row.parentId != null)
}

/**
 * 生效的选择模式，缺省 none：不声明就没有选择这回事。
 * 缺省 multiple 会让普通数据表都报出 aria-multiselectable=true 而实际一行也选不动。
 */
export function tableSelectionMode(mode: TableSelectionMode | undefined): TableSelectionMode {
  return mode ?? 'none'
}

/**
 * 选中集合的不变量：单选恒为长度 ≤ 1，复选去重。
 * 单选下的裸 'all' 自相矛盾（一次只中一行），落成空集合。
 */
function normalizeSelection(next: TableSelection, mode: TableSelectionMode): TableSelection {
  // 裸 'all'：单选下自相矛盾，落成空集合；复选保持 'all'
  if (next === 'all')
    return mode === 'single' ? [] : 'all'
  const uniq = unique(next)
  return mode === 'single' ? uniq.slice(0, 1) : uniq
}

/** 选中集合多一个裸 'all' 形态：它与「恰好列全了同一批 id」不是一回事，不能互判相等。 */
function sameSelection(a: TableSelection, b: TableSelection | undefined): boolean {
  // 没有可比的另一份：当作不同
  if (b === undefined)
    return false
  // 任一边是裸 'all'：必须两边都是才相等
  if (a === 'all' || b === 'all')
    return a === b
  return sameValues(a, b)
}

/** 排序链按 id 与方向逐环比，顺序也算——链序就是排序优先级。 */
function sameSort(a: TableSortDescriptor[], b: TableSortDescriptor[] | undefined): boolean {
  return !!b && a.length === b.length
    && a.every((item, i) => item.id === b[i]!.id && item.direction === b[i]!.direction)
}

/** 筛选值按列比，每列的勾选按先后比；勾选为空的列与没有这一列同义。 */
function sameFilterValue(a: TableFilterValue, b: TableFilterValue | undefined): boolean {
  // 没有可比的另一份：当作不同
  if (!b)
    return false
  const keys = (value: TableFilterValue): string[] => Object.keys(value).filter(key => value[key]!.length > 0).sort()
  const left = keys(a)
  const right = keys(b)
  return sameValues(left, right) && left.every(key => sameValues(a[key]!, b[key]!))
}

// 排序、选中与展开都住在 context 的 cell 里，受控/非受控在 cell 收口，
// 不需要影子事件与受控守卫。
export const tableMachine = createMachine({
  name: 'table',
  context: ({ prop, cell }) => ({
    sort: cell<TableSortDescriptor[]>(() => ({
      value: prop('sort'),
      defaultValue: prop('defaultSort') ?? [],
      isEqual: sameSort,
      onChange: value => prop('onSortChange')?.({ value }),
    })),
    filterValue: cell<TableFilterValue>(() => ({
      value: prop('filterValue'),
      defaultValue: prop('defaultFilterValue') ?? {},
      isEqual: sameFilterValue,
      onChange: value => prop('onFilterValueChange')?.({ value }),
    })),
    // 手写结构时页码只算序号：没给 page 时这一格停在缺省值上，序号照旧回退为可见序（connect 看的是 prop）
    page: cell<number>(() => ({
      value: prop('page'),
      defaultValue: prop('defaultPage') ?? 1,
      onChange: value => prop('onPageChange')?.({ value }),
    })),
    // 只给数据驱动模式的分页用：手写结构的序号照旧看 prop，没给 pageSize 时退回可见序
    pageSize: cell<number>(() => ({
      value: prop('pageSize'),
      defaultValue: prop('defaultPageSize') ?? TABLE_DEFAULT_PAGE_SIZE,
      onChange: value => prop('onPageSizeChange')?.({ value }),
    })),
    // 截断格子的原生提示：只记指针停着的那一格，值没变不写，移进没被裁掉的格子不重渲
    cellHint: cell<TableCellHint | null>(() => ({
      defaultValue: null,
      isEqual: (a, b) => b !== undefined && (a === b || (a != null && b != null && a.cell === b.cell && a.text === b.text)),
    })),
    selection: cell<TableSelection>(() => ({
      value: prop('selection'),
      defaultValue: prop('defaultSelection') ?? [],
      isEqual: sameSelection,
      onChange: value => prop('onSelectionChange')?.({ value }),
    })),
    expandedValue: cell<string[]>(() => ({
      value: prop('expandedValue'),
      // 写成 getter：受控判定每次读值都会重求这份参数，全部展开要走一遍全部行，只在建值与重置时才算。
      // 可展开的行只出在手写的 rows 里，数据驱动模式的行是平的
      get defaultValue() {
        return prop('defaultExpandedValue') ?? (prop('defaultExpandAll') ? expandableTableRows(prop('rows') ?? []) : [])
      },
      isEqual: sameValues,
      onChange: value => prop('onExpandedValueChange')?.({ value }),
    })),
    // 焦点锚点不受控、不对外通知：它只服务行级 roving tabindex 与方向键起点
    focusedRow: cell<string | null>(() => ({ defaultValue: null })),
    rowMotionTracked: cell<boolean>(() => ({ defaultValue: false })),
    focusedColumn: cell<string | null>(() => ({ defaultValue: null })),
    selectionAnchor: cell<string | null>(() => ({ defaultValue: null })),
    selectionBaseline: cell<string[] | null>(() => ({ defaultValue: null })),
    columnPreference: cell<TableColumnPreference>(() => ({
      value: prop('columnPreference'),
      defaultValue: prop('defaultColumnPreference') ?? {},
      onChange: value => prop('onColumnPreferenceChange')?.({ value }),
    })),
    resizingColumn: cell<string | null>(() => ({ defaultValue: null })),
    draggingColumn: cell<string | null>(() => ({ defaultValue: null })),
    draggingRow: cell<string | null>(() => ({ defaultValue: null })),
    rowReorderBlocked: cell<TableRowReorderReason | null>(() => ({ defaultValue: null })),
    dropTarget: cell<TableDropTarget | null>(() => ({ defaultValue: null })),
    announcement: cell<string>(() => ({ defaultValue: '' })),
    // 按压通道：正被按住的那一个，按部件键记；与排序、选中、展开无关
    pressed: cell<TablePressedKey | null>(() => ({ defaultValue: null })),
    // 实测版面：只由 measureLayout 效应写，值没变不写
    layout: cell<TableLayout>(() => ({ defaultValue: TABLE_EMPTY_LAYOUT, isEqual: sameTableLayout })),
    // 横向滚动相对两端：只由 trackScrollEdges 效应写，值没变不写
    scrollEdges: cell<TableScrollEdges>(() => ({
      defaultValue: { atStart: true, atEnd: true },
      isEqual: (a, b) => !!b && a.atStart === b.atStart && a.atEnd === b.atEnd,
    })),
  }),
  // 按住途中转入加载：取数在途各把手都动不了，不会再来 keyup，按压面由机器自己收
  watch: ({ track, prop, action }) => {
    track([() => prop('loading')], () => action(['releaseWhenInert']))
    track([() => prop('navigation')], () => action(['syncCellWidgets']))
    track([() => prop('rows')], () => action(['seedExpandAll']))
    // 行换了一批（翻页、重新取数），指针底下那一格的字也许已经不是记下的那段，原生提示先撤掉，等指针再移进来重量
    track([() => prop('rows'), () => prop('data')], () => action(['clearCellHint']))
  },
  refs: ({ prop }) => ({
    expandAllPending: prop('defaultExpandAll') === true
      && prop('defaultExpandedValue') === undefined
      && prop('expandedValue') === undefined
      && (prop('rows') ?? []).length === 0,
    getRootEl: () => null,
    armRowMotion: null,
    resize: null,
    columnDrag: null,
    rowDrag: null,
    reorder: null,
    swallowClick: false,
    cellWidgets: null,
  }),
  initialState: () => 'idle',
  // 版面实测与拖动 / 改宽的过程无关，全程挂着；需不需要量由 props 现判
  effects: ['measureLayout', 'trackScrollEdges', 'lockCellWidgets', 'trackRowMotion', 'trackDetailDisclosure'],
  // 按压通道与拖动 / 改宽的过程无关，四个状态都认；加载中不进，部件自身的禁用随事件带入
  on: {
    'PRESS.START': { guard: 'canPress', actions: ['startPress'] },
    'PRESS.END': { actions: ['endPress'] },
  },
  states: {
    // idle：空闲态。排序、筛选、分页、选中、展开、焦点与列偏好都在这里处理（只改 context、不换状态）；改宽、拖列、拖行的按下事件从这里转入对应的拖动态
    idle: {
      // 省略 target：只跑 actions，不换状态
      on: {
        'COLUMN_PREF.SET': { actions: ['setColumnPreference'] },
        'COLUMN_PREF.PATCH': { actions: ['patchColumnPreference'] },
        'SORT.SET': { actions: ['setSort'] },
        'SORT.TOGGLE': { actions: ['toggleSort'] },
        'FILTER.SET': { actions: ['setFilter'] },
        'PAGE.SET': { actions: ['setPage'] },
        'PAGE_SIZE.SET': { actions: ['setPageSize'] },
        'CELL.HINT': { actions: ['setCellHint'] },
        'SELECTION.SET': { actions: ['setSelection'] },
        'ROW.SELECT': { actions: ['selectRow'] },
        'SELECTION.ALL_TOGGLE': { actions: ['toggleSelectAll'] },
        'EXPANDED.SET': { actions: ['setExpanded'] },
        'ROW.EXPAND': { actions: ['expandRow'] },
        'ROW.COLLAPSE': { actions: ['collapseRow'] },
        'ROW.EXPAND_TOGGLE': { actions: ['toggleExpandRow'] },
        'ROW_MOTION.TRACKED': { actions: ['markRowMotionTracked'] },
        'ROW.FOCUS': { actions: ['setFocusedRow'] },
        'CELL.FOCUS': { actions: ['setFocusedCell'] },
        'TABLE.BLUR': { actions: ['clearFocusedRow'] },
        // 键盘改宽不进拖动态：按一下改一步，没有「进行中」这回事
        'COLUMN_RESIZE.STEP': { actions: ['stepColumnWidth'] },
        'COLUMN_RESIZE.START': { target: 'resizing', actions: ['startColumnResize'] },
        // 键盘换位同理不进拖动态：按一下就是一次已过守卫的完整提交
        'COLUMN.MOVE_BY': { actions: ['moveColumnBy'] },
        'COLUMN_DRAG.START': { target: 'columnDragging', actions: ['startColumnDrag'] },
        'ROW.MOVE_BY': { actions: ['moveRowBy'] },
        'ROW.REORDER_BLOCKED': { actions: ['blockRowReorder'] },
        'ROW_DRAG.START': { target: 'rowDragging', actions: ['startRowDrag'] },
      },
    },
    // 按下即进这个状态，但「按住」还不是拖动：激活之前 draggingRow 恒是 null，
    // 界面上一点变化都没有。这么挂是为了让指针会话与长按计时器一次挂好，
    // 激活时不必拆了重挂
    rowDragging: {
      effects: ['trackRowDragPointer'],
      on: {
        'ROW_DRAG.MOVE': { actions: ['trackRowDrag'] },
        'ROW_DRAG.END': { target: 'idle', actions: ['endRowDrag'] },
        'ROW_DRAG.CANCEL': { target: 'idle', actions: ['cancelRowDrag'] },
      },
    },
    // columnDragging：正在拖列。拖动期间挂指针会话；MOVE 更新落点，END 提交列序改写，CANCEL 放弃，都回到 idle
    columnDragging: {
      effects: ['trackColumnDragPointer'],
      on: {
        'COLUMN_DRAG.MOVE': { actions: ['trackColumnDrag'] },
        'COLUMN_DRAG.END': { target: 'idle', actions: ['endColumnDrag'] },
        // 系统收走指针按取消算：列序一步不动
        'COLUMN_DRAG.CANCEL': { target: 'idle', actions: ['cancelColumnDrag'] },
      },
    },
    // resizing：正在拖动改宽。MOVE 跟手改宽，END 结束，CANCEL 把宽度退回按下那一刻，都回到 idle
    resizing: {
      effects: ['trackResizePointer'],
      on: {
        'COLUMN_RESIZE.MOVE': { actions: ['trackColumnResize'] },
        'COLUMN_RESIZE.END': { target: 'idle', actions: ['endColumnResize'] },
        // 系统收走指针按取消算：宽度退回按下那一刻
        'COLUMN_RESIZE.CANCEL': { target: 'idle', actions: ['cancelColumnResize'] },
      },
    },
  },
  implementations: {
    guards: {
      // 取数在途各把手都动不了，一票否决；部件自身的禁用（行禁用、列不可排序、全选无基数等）随事件带入
      canPress: ({ prop, event }) => {
        const e = event.current()
        return e.type === 'PRESS.START' && !prop('loading') && !e.disabled
      },
    },
    effects: {
      /**
       * 树形表格展开、收起子行：新到的子行进场、同一批按到达顺序错开，收起的子行由替身留在原处淡出，
       * 下面的行从旧位置滑到新位置。只在展开、收起那一批播（动作里先 armRowMotion 开两帧的窗）；
       * 排序、换页、刷新换来的整批行直接呈现。虚拟滚动的行由虚拟化逐帧定位、会被回收复用，不接
       */
      trackRowMotion: ({ refs, prop, scope, send, flush }) => {
        // 接了虚拟化：行由它逐帧定位、会被回收复用，不接补间
        if (prop('virtualizer'))
          return
        const win = scope.getWin()
        let disposed = false
        let armed = false
        let frame = 0
        let stop: (() => void) | undefined
        refs.set('armRowMotion', () => {
          armed = true
          win.cancelAnimationFrame(frame)
          // 两帧：受控的展开集合经宿主回写，React 的调度可能把提交排到下一帧之后
          frame = win.requestAnimationFrame(() => {
            frame = win.requestAnimationFrame(() => {
              armed = false
              frame = 0
            })
          })
        })
        flush(() => {
          win.queueMicrotask(() => {
            const body = refs.get('getRootEl')()?.querySelector<HTMLElement>(TABLE_BODY_SELECTOR) ?? null
            // 已卸载，或表体不在：不接
            if (disposed || !body)
              return
            stop = trackListMotion(body, { item: TABLE_MOTION_ROW_SELECTOR, enabled: () => armed })
            send({ type: 'ROW_MOTION.TRACKED' })
          })
        })
        return () => {
          disposed = true
          win.cancelAnimationFrame(frame)
          refs.set('armRowMotion', null)
          stop?.()
        }
      },
      /** 详情行的展开与收起按实测高度补间，下面的行随之挪过去。虚拟滚动的行会被回收复用，不补 */
      trackDetailDisclosure: ({ refs, prop, scope, flush }) => {
        // 接了虚拟化：不补详情行的展开补间
        if (prop('virtualizer'))
          return
        let disposed = false
        let stop: (() => void) | undefined
        flush(() => {
          scope.getWin().queueMicrotask(() => {
            const body = refs.get('getRootEl')()?.querySelector<HTMLElement>(TABLE_BODY_SELECTOR) ?? null
            // 已卸载，或表体不在：不接
            if (disposed || !body)
              return
            // 详情行随它的数据行一起来去（收起父行）时，交给行的进退场
            stop = trackDisclosureMotion(body, { content: TABLE_EXPANDED_ROW_SELECTOR, alongside: TABLE_MOTION_ROW_SELECTOR }).stop
          })
        })
        return () => {
          disposed = true
          stop?.()
        }
      },
      /**
       * 挂载后实测版面：冻结列里没写数字宽度的列要量列头宽度才算得出吸附偏移，
       * 纵向合并格（cellSpan、多级表头里较浅的叶子列）要量行位才铺得到最后一行。
       * 两样都不需要时不观察任何行与列头；root 的子树变了（行进出、表头换层）再现判一次。
       * 量在下一帧：一次渲染里连着好几处变化，只量一回。
       */
      measureLayout: ({ refs, prop, context, scope, flush }) => {
        let disposed = false
        let frame = 0
        let stop: (() => void) | null = null
        const needs = (): TableLayoutNeeds => tableLayoutNeeds(prop('columns') ?? [], context.get('columnPreference'), !!prop('cellSpan') || !!prop('footerCellSpan'))
        // 量一次版面写进 context
        const measure = (): void => {
          frame = 0
          const root = refs.get('getRootEl')()
          // 已卸载，或根节点不在：不量
          if (disposed || !root)
            return
          context.set('layout', measureTableLayout(root, needs()))
        }
        // 排到下一帧量，一帧内多次触发只量一回
        const schedule = (): void => {
          // 已卸载，或这一帧已排过：不重复排
          if (disposed || frame)
            return
          const win = scope.getWin()
          // 环境里有 requestAnimationFrame 就排到下一帧，否则当场量
          if (typeof win.requestAnimationFrame === 'function')
            frame = win.requestAnimationFrame(measure)
          else measure()
        }
        flush(() => {
          const root = refs.get('getRootEl')()
          // 已卸载，或根节点不在：不挂观察
          if (disposed || !root)
            return
          const win = scope.getWin()
          const observed = new Set<Element>()
          const resize = createResizeObserver(win, schedule)
          // 行与列头是一批批进出的：只盯需要的那一类，新来的补上观察
          const observeParts = (): void => {
            const need = needs()
            // 没有 ResizeObserver，或既不需要列宽也不需要行位：不观察
            if (!resize || (!need.columns && !need.rows))
              return
            const selector = [
              need.rows ? '[data-scope="table"][data-part="row"]' : '',
              need.columns ? '[data-scope="table"][data-part="column-header"]' : '',
            ].filter(Boolean).join(',')
            // 只给还没观察的行与列头补上观察
            for (const el of root.querySelectorAll(selector)) {
              if (!observed.has(el)) {
                resize.observe(el)
                observed.add(el)
              }
            }
          }
          const mutation = typeof win.MutationObserver === 'function'
            ? new win.MutationObserver(() => {
                observeParts()
                schedule()
              })
            : null
          mutation?.observe(root, { childList: true, subtree: true })
          resize?.observe(root)
          observeParts()
          schedule()
          stop = () => {
            resize?.disconnect()
            mutation?.disconnect()
            observed.clear()
          }
        })
        return () => {
          disposed = true
          // 卸载时还有排好的一帧：取消
          if (frame)
            scope.getWin().cancelAnimationFrame?.(frame)
          stop?.()
          refs.get('reorder')?.()
          refs.set('reorder', null)
        }
      },
      /**
       * 单元格级导航时表体格内的控件平时退出 Tab 序列，整张表只留锚点一个 Tab 位；进编辑只放开那一格。
       * 锁全程挂着，开关现读 navigation，切换时由 watch 同步一次。
       */
      lockCellWidgets: ({ refs, prop, flush }) => {
        let disposed = false
        flush(() => {
          const root = refs.get('getRootEl')()
          // 已卸载，或根节点不在：不建锁
          if (disposed || !root)
            return
          refs.set('cellWidgets', createCellWidgetLock(root, () => prop('navigation') === 'cell'))
        })
        return () => {
          disposed = true
          refs.get('cellWidgets')?.dispose()
          refs.set('cellWidgets', null)
        }
      },
      /**
       * 盯住横向滚动离两端还有多远，给冻结列的边界提示用：只在有冻结列时才写，滚动与尺寸变化时现量。
       * 滚动容器是 root 自己；放进滚动区的表格不自己滚，两端一直贴着，不画提示。
       */
      trackScrollEdges: ({ refs, prop, context, scope, flush }) => {
        let stop: (() => void) | null = null
        let disposed = false
        const frozen = (): boolean => {
          const sticky = context.get('columnPreference').sticky
          return tableLeafColumns(prop('columns') ?? []).some(column => !!(sticky?.[column.id] ?? column.sticky))
        }
        flush(() => {
          const root = refs.get('getRootEl')()
          // 已卸载，或根节点不在：不挂监听
          if (disposed || !root)
            return
          const win = scope.getWin()
          // 读横向滚动离两端的位置写进 context；没有冻结列时不读
          const read = (): void => {
            // 没有冻结列：不需要边界提示
            if (!frozen())
              return
            context.set('scrollEdges', inlineScrollEdges(root, readDirection(root) === 'rtl'))
          }
          root.addEventListener('scroll', read, { passive: true })
          // 两端的位置还随内容宽度变：区段容器按最宽的一行撑开，盯住它们的尺寸
          const resize = createResizeObserver(win, read)
          resize?.observe(root)
          // 区段容器（表头、表体、表尾）的宽度变化也会改变两端位置，一并盯住
          for (const section of root.children)
            resize?.observe(section)
          read()
          stop = () => {
            root.removeEventListener('scroll', read)
            resize?.disconnect()
          }
        })
        return () => {
          disposed = true
          stop?.()
        }
      },

      /** 跟手交给指针会话：拖出表头仍要跟，系统收走指针也会收尾。 */
      trackResizePointer: ({ scope, send }) => {
        const session = createPointerSession({
          doc: resolveSessionDoc(scope.getDoc().documentElement),
          onMove: ({ point }) => send({ type: 'COLUMN_RESIZE.MOVE', clientX: point.clientX }),
          onEnd: ({ reason }) => send({ type: reason === 'pointercancel' ? 'COLUMN_RESIZE.CANCEL' : 'COLUMN_RESIZE.END' }),
        })
        return () => session.dispose()
      },

      /** 换行位跟手。整行可拖，按下即挂会话——激活与否由动作层判。 */
      trackRowDragPointer: ({ refs, scope, send }) => {
        const session = createPointerSession({
          doc: resolveSessionDoc(scope.getDoc().documentElement),
          pointerId: refs.get('rowDrag')?.pointerId,
          onMove: ({ point }) => send({ type: 'ROW_DRAG.MOVE', clientY: point.clientY }),
          onEnd: ({ reason }) => send({ type: reason === 'pointercancel' ? 'ROW_DRAG.CANCEL' : 'ROW_DRAG.END' }),
        })
        return () => session.dispose()
      },

      /** 换列位同样跟手：只认按下那一根指针，触屏上第二根落下不劫持这一场。 */
      trackColumnDragPointer: ({ refs, scope, send }) => {
        const session = createPointerSession({
          doc: resolveSessionDoc(scope.getDoc().documentElement),
          pointerId: refs.get('columnDrag')?.pointerId,
          onMove: ({ point }) => send({ type: 'COLUMN_DRAG.MOVE', clientX: point.clientX }),
          onEnd: ({ reason }) => send({ type: reason === 'pointercancel' ? 'COLUMN_DRAG.CANCEL' : 'COLUMN_DRAG.END' }),
        })
        return () => session.dispose()
      },
    },
    actions: {
      // 记下正被按住的部件键
      startPress: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'PRESS.START')
          context.set('pressed', e.key)
      },
      // 只收自己那一下：另一个部件的 keyup 不该把正按着的这个松开
      endPress: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'PRESS.END' && context.get('pressed') === e.key)
          context.set('pressed', null)
      },
      // 正按着的部件在转入加载时松开（见 watch 里对 loading 的跟踪）
      releaseWhenInert: ({ context, prop }) => {
        // 取数转入加载时仍有部件被按着：松开按压面（之后不会再来 keyup）
        if (context.get('pressed') != null && prop('loading'))
          context.set('pressed', null)
      },
      syncCellWidgets: ({ refs }) => {
        refs.get('cellWidgets')?.sync()
      },

      // 开始改宽：记下被拖的列与起点，并把全部列此刻的宽度钉成基线
      startColumnResize: ({ context, refs, event }) => {
        const e = event.current()
        if (e.type !== 'COLUMN_RESIZE.START')
          return
        refs.set('resize', { columnId: e.columnId, startWidth: e.startWidth, originX: e.originX })
        // 先把全部列此刻的宽度钉成基线。单元格默认按 flex 分配剩余空间，
        // 只钉一列会让其余列跟着重排——拖一列、整排都在动。
        // 已经有覆盖的列不碰：那是用户先前调过的，比这一刻量到的更权威
        const current = context.get('columnPreference')
        const widths = { ...current.widths }
        let added = false
        // 把快照里还没有覆盖的列的宽度记进偏好；已有覆盖的不动
        for (const [id, width] of Object.entries(e.snapshot)) {
          if (widths[id] == null && Number.isFinite(width)) {
            widths[id] = width
            added = true
          }
        }
        if (added)
          context.set('columnPreference', { ...current, widths })
        context.set('resizingColumn', e.columnId)
      },

      // 按指针位移改宽（rtl 下方向相反）；没有进行中的改宽会话时不处理
      trackColumnResize: ({ context, prop, refs, event }) => {
        const e = event.current()
        const session = refs.get('resize')
        if (e.type !== 'COLUMN_RESIZE.MOVE' || !session)
          return
        // rtl 下往左拖才是加宽：位移的正负跟着文字方向翻
        const towards = prop('dir') === 'rtl' ? session.originX - e.clientX : e.clientX - session.originX
        writeColumnWidth(context, prop, session.columnId, session.startWidth + towards)
      },

      // 键盘改宽：在当前宽度上加一步
      stepColumnWidth: ({ context, prop, event }) => {
        const e = event.current()
        if (e.type !== 'COLUMN_RESIZE.STEP')
          return
        const current = currentColumnWidth(context, prop, e.columnId)
        // 算不出当前宽度：不动
        if (current == null)
          return
        writeColumnWidth(context, prop, e.columnId, current + e.delta)
      },

      endColumnResize: ({ context, refs }) => {
        refs.set('resize', null)
        context.set('resizingColumn', null)
      },

      // 开始拖列：记下被拖的列与列位置快照，落点先空着
      startColumnDrag: ({ context, refs, event }) => {
        const e = event.current()
        if (e.type !== 'COLUMN_DRAG.START')
          return
        refs.set('columnDrag', { columnId: e.columnId, rects: e.rects, originX: e.originX, pointerId: e.pointerId, source: e.source })
        context.set('draggingColumn', e.columnId)
        // 按下那一刻还没挪，落点先空着：指示线要等指针真的走到某一列上才出现
        context.set('dropTarget', null)
        context.set('announcement', '')
      },

      // 按指针位置算落点列与前后侧
      trackColumnDrag: ({ context, prop, refs, event }) => {
        const e = event.current()
        const session = refs.get('columnDrag')
        if (e.type !== 'COLUMN_DRAG.MOVE' || !session)
          return
        // 快照是按下那一刻量的；拖动中版面整体挪了多远，拿拖动源自己量出来减掉
        const drift = snapshotDrift(session.source, session.rects, session.columnId, 'x')
        // 列是横排的：rtl 下几何左右与逻辑前后相反
        const hit = hitAlong(session.rects, e.clientX - drift, prop('dir') === 'rtl')
        // 落在自己身上不算落点：那不是一次移动，指示线该消失
        context.set('dropTarget', hit && hit.targetValue !== session.columnId ? hit : null)
      },

      // 松手：有落点就提交列序改写，没有就播报「拒绝」
      endColumnDrag: ({ context, prop, refs, send }) => {
        const session = refs.get('columnDrag')
        const target = context.get('dropTarget')
        clearColumnDrag(context, refs)
        // 没有进行中的拖动：不处理
        if (!session)
          return
        if (!target) {
          // 松手时没有合法落点：视觉上「那条线没出现」已经说明了，读屏里得有人说一句
          announceColumnDrag(context, prop, 'rejected', session.columnId)
          return
        }
        commitColumnMove(context, prop, send, session.columnId, target, 'dropped')
      },

      // 取消拖列：清掉拖动状态并播报「取消」
      cancelColumnDrag: ({ context, prop, refs }) => {
        const session = refs.get('columnDrag')
        clearColumnDrag(context, refs)
        // 有进行中的拖动才播报
        if (session)
          announceColumnDrag(context, prop, 'canceled', session.columnId)
      },

      // 开始行拖：记下被拖的行与行位快照；从把手起手立即算拖动，整行起手要等走够激活距离
      startRowDrag: ({ context, refs, event }) => {
        const e = event.current()
        if (e.type !== 'ROW_DRAG.START')
          return
        refs.set('rowDrag', {
          rowId: e.rowId,
          rects: e.rects,
          originY: e.originY,
          pointerId: e.pointerId,
          activated: !!e.activate,
          source: e.source,
        })
        // 从把手起手即刻算拖；整行起手时按下还不算拖，要等走够激活距离
        context.set('draggingRow', e.activate ? e.rowId : null)
        context.set('dropTarget', null)
        context.set('announcement', '')
      },

      // 按指针位置算落点：整行起手先判是否走够激活距离，激活后才出落点；不允许的落点置空
      trackRowDrag: ({ context, prop, refs, event }) => {
        const e = event.current()
        const session = refs.get('rowDrag')
        if (e.type !== 'ROW_DRAG.MOVE' || !session)
          return
        // 两件事在两个坐标系里判：
        // 激活看的是「手指动没动」，用原始视口坐标——内容滚过去了但手没动，不算拖了一段；
        // 命中看的是「指针此刻指着哪一项」，要减掉版面漂移换算回快照那一刻的坐标
        if (!session.activated) {
          // 还没走够激活距离：不算拖动
          if (!shouldActivate({ x: 0, y: e.clientY - session.originY }))
            return
          refs.set('rowDrag', { ...session, activated: true })
          context.set('draggingRow', session.rowId)
        }
        const drift = snapshotDrift(session.source, session.rects, session.rowId, 'y')
        const rects = refs.get('rowDrag')?.rects ?? []
        const point = e.clientY - drift
        // 树形表多一档「落进去」：能收孩子的行才给这一档，声明了 tree 时每一行都给；平表只有前后两档
        const rows = tableRowDefs({ prop, context })
        const tree = !!prop('tree')
        const nested = tree || rows.some((row: TableRowDef) => row.parentId != null)
        const hit = nested
          ? hitAlongNested(rects, point, value => tree || canOwnChildren(rows, value))
          : hitAlong(rects, point)
        // 落不下去的地方不该出现指示线：落在自己身上、落进自己的后代、
        // 算下来还是原位、以及作者的 allowRowDrop 说了不行
        context.set('dropTarget', hit && rowDropAllowed(context, prop, session.rowId, hit) ? hit : null)
      },

      // 松手：没激活过就只是点了一下；有落点就提交搬家，没有就播报「拒绝」，并吞掉随后那次点击
      endRowDrag: ({ context, prop, refs, send }) => {
        const session = refs.get('rowDrag')
        const target = context.get('dropTarget')
        clearRowDrag(context, refs)
        // 没激活过就只是按了一下：不是拖动，什么都不做也不播报
        if (!session?.activated)
          return
        refs.set('swallowClick', true)
        // 没有合法落点：播报「拒绝」
        if (!target) {
          announceRowMove(context, prop, 'rejected', session.rowId)
          return
        }
        commitRowMove(context, prop, send, session.rowId, target, 'dropped', () => armRowReorder(refs))
      },

      // 取消行拖：清掉拖动状态；激活过的才播报并吞掉随后那次点击
      cancelRowDrag: ({ context, prop, refs }) => {
        const session = refs.get('rowDrag')
        clearRowDrag(context, refs)
        // 激活过：播报「取消」并吞掉随后的点击
        if (session?.activated) {
          refs.set('swallowClick', true)
          announceRowMove(context, prop, 'canceled', session.rowId)
        }
      },

      // 记下（或清除）行拖不动的原因，比如虚拟化
      blockRowReorder: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'ROW.REORDER_BLOCKED')
          context.set('rowReorderBlocked', e.reason)
      },

      // 键盘换行位：提交搬家，再把焦点交回搬走的那一行
      moveRowBy: ({ context, prop, event, send, refs }) => {
        const e = event.current()
        if (e.type !== 'ROW.MOVE_BY')
          return
        // 提交前记下锚点的列：宿主写回时若挪动了持有焦点的节点，离场会把锚点连同列一起清掉
        const column = context.get('focusedColumn')
        commitRowMove(context, prop, send, e.rowId, e.target, 'moved', () => armRowReorder(refs))
        refocusMovedRow(refs, e.rowId, column)
      },

      // 键盘换列位：提交列序改写并播报
      moveColumnBy: ({ context, prop, event, send }) => {
        const e = event.current()
        if (e.type !== 'COLUMN.MOVE_BY')
          return
        commitColumnMove(context, prop, send, e.columnId, e.target, 'moved')
      },

      // 取消改宽：宽度退回按下那一刻，结束改宽
      cancelColumnResize: ({ context, prop, refs }) => {
        const session = refs.get('resize')
        // 有进行中的改宽才还原
        if (session)
          writeColumnWidth(context, prop, session.columnId, session.startWidth)
        refs.set('resize', null)
        context.set('resizingColumn', null)
      },

      // 整份替换列偏好
      setColumnPreference: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'COLUMN_PREF.SET')
          context.set('columnPreference', e.value ?? {})
      },
      /**
       * 逐列增改。三件事互不相干，各自缺席即不动那一项。
       *
       * order 每次都写成一份完整列序而不是「只记挪动过的那几个」：
       * 只记一部分的话，作者改了 columns 的原始顺序之后，两份顺序拼起来的结果
       * 依赖于合并算法的细节，谁也说不清最终是什么样。
       */
      patchColumnPreference: ({ context, prop, event }) => {
        const e = event.current()
        if (e.type !== 'COLUMN_PREF.PATCH')
          return
        const current = context.get('columnPreference')
        const next: TableColumnPreference = { ...current }

        // 显隐：加入或移出隐藏集合
        if (e.hidden !== undefined) {
          const hidden = new Set(current.hidden ?? [])
          // 要隐藏就加入隐藏集合，否则移出
          if (e.hidden)
            hidden.add(e.columnId)
          else
            hidden.delete(e.columnId)
          next.hidden = [...hidden]
        }

        // 宽度：写入这一列的宽度覆盖
        if (e.width !== undefined)
          next.widths = { ...current.widths, [e.columnId]: e.width }

        // 冻结：写入这一列的冻结侧
        if (e.sticky !== undefined)
          next.sticky = { ...current.sticky, [e.columnId]: e.sticky }

        // 列序：把这一列挪到第 toIndex 位，写成完整列序
        if (e.toIndex !== undefined) {
          // 基线取「当下的列序」：没有偏好时就是作者给的原顺序
          const ids = tableLeafColumns(prop('columns') ?? []).map(column => column.id)
          const ordered = orderColumnIds(ids, current.order)
          const from = ordered.indexOf(e.columnId)
          // 这一列已不存在：不动
          if (from >= 0) {
            ordered.splice(from, 1)
            ordered.splice(Math.max(0, Math.min(e.toIndex, ordered.length)), 0, e.columnId)
            next.order = ordered
          }
        }

        context.set('columnPreference', next)
      },
      // 整条排序链替换；先开启行位补间，让行滑到新位置
      setSort: ({ context, prop, refs, event }) => {
        const e = event.current()
        if (e.type !== 'SORT.SET')
          return
        armSortReorder(refs, prop)
        context.set('sort', tableNormalizeSort(e.value))
      },
      // 切换一列的排序（升序 → 降序 → 不排序）；append 为真时追加到排序链
      toggleSort: ({ context, prop, refs, event }) => {
        const e = event.current()
        if (e.type !== 'SORT.TOGGLE')
          return
        // 没声明 sortable 的列不进排序链，否则那一列的表头不报 aria-sort
        const column = tableLeafColumns(prop('columns') ?? []).find(item => item.id === e.value)
        // 没声明 sortable 的列：不进排序链
        if (!column?.sortable)
          return
        armSortReorder(refs, prop)
        context.set('sort', tableToggleSort(context.get('sort'), e.value, { append: e.append }))
      },
      // 勾选为空的列不留条目；筛选结果的条数变了，停在原来那一页可能已经没有行，回到第 1 页
      setFilter: ({ context, prop, refs, event }) => {
        const e = event.current()
        if (e.type !== 'FILTER.SET')
          return
        armSortReorder(refs, prop)
        const next: TableFilterValue = { ...context.get('filterValue') }
        const values = unique(e.value)
        // 勾选为空的列不留条目
        if (values.length > 0)
          next[e.column] = values
        else
          delete next[e.column]
        context.set('filterValue', next)
        context.set('page', 1)
      },
      // 写页码：非数字不处理，向下取整并至少为 1
      setPage: ({ context, event }) => {
        const e = event.current()
        if (e.type !== 'PAGE.SET' || !Number.isFinite(e.value))
          return
        context.set('page', Math.max(1, Math.trunc(e.value)))
      },
      // 换档连页码一起改：先写页码再写档位，两条回调发出去时看到的是同一份新状态
      setPageSize: ({ context, event }) => {
        const e = event.current()
        if (e.type !== 'PAGE_SIZE.SET' || !Number.isFinite(e.value))
          return
        const next = Math.max(1, Math.trunc(e.value))
        // 档位没变：不写，页码也不动
        if (next === context.get('pageSize'))
          return
        context.set('page', Math.max(1, Math.trunc(e.page) || 1))
        context.set('pageSize', next)
      },
      // 记下指针停着的那一格的提示全文，或清空
      setCellHint: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'CELL.HINT')
          context.set('cellHint', e.value)
      },
      clearCellHint: ({ context }) => context.set('cellHint', null),
      // 外部整体写入选中集合：不可选时忽略，写入前按单选 / 复选归一
      setSelection: ({ context, prop, event }) => {
        const e = event.current()
        if (e.type !== 'SELECTION.SET')
          return
        const mode = tableSelectionMode(prop('selectionMode'))
        // 选择关停：忽略
        if (mode === 'none')
          return
        context.set('selection', normalizeSelection(e.value, mode))
      },
      // 点选一行：Shift 连选并进当前选中；级联时整枝传导；其余按单选 / 复选切换，并更新锚点
      selectRow: ({ context, prop, event }) => {
        const e = event.current()
        if (e.type !== 'ROW.SELECT')
          return
        const mode = tableSelectionMode(prop('selectionMode'))
        // 选择关停：忽略
        if (mode === 'none')
          return
        const rows = tableRowDefs({ prop, context })
        const row = rows.find(item => item.id === e.value)
        // 禁用行选不动；不在 rows 里的行也不认，那种选中值算不出行号
        if (!row || row.disabled)
          return
        const ids = tableSelectableRowIds(rows)
        const anchor = context.get('selectionAnchor')
        const cascade = tableCascades(prop('cascade'), mode, rows)

        // 按住 Shift：锚点到这一行那一段并进当前选中。表格是复选框语义，
        // 不像文件管理器那样整份替换——用户先前勾的不该被这一下清掉。
        // 级联那一路不接：勾一行本来就带一整枝，再叠上范围选，选出来什么难以预料
        if (e.extend && mode === 'multiple' && !cascade && anchor != null) {
          // 第一次按住 Shift 时把当下的选中集拍下来当基线，后面每一下都从它重算
          const baseline = context.get('selectionBaseline') ?? tableSelectionIds(context.get('selection'), ids)
          context.set('selectionBaseline', baseline)
          const next = applySelection({
            state: { selected: baseline, anchor },
            mode: 'multiple',
            value: e.value,
            extend: true,
            additive: true,
            items: rows.map(item => item.id),
            isDisabled: id => !ids.includes(id),
          })
          context.set('selection', [...next.selected])
          // 锚点不动：连着按 Shift 能从同一行反复改这一段的长短
          return
        }

        // 级联：整枝传导后按收敛策略落对外值，与 Tree 同一套算法
        if (cascade) {
          const roots = tableCascadeRoots(rows)
          const state = cascadeToggle(roots, tableSelectionIds(context.get('selection'), ids), e.value)
          context.set('selection', collapseChecked(roots, state.checked, prop('checkedStrategy') ?? 'child'))
        }
        else {
          context.set('selection', tableToggleRowSelection(context.get('selection'), e.value, mode, ids))
        }
        context.set('selectionAnchor', e.value)
        // 非 Shift 的这一下作废基线：下一段 Shift 从这里重新拍
        context.set('selectionBaseline', null)
      },
      // 全选 / 全不选：可选行已全选就摘掉，否则并入；级联时逐棵根整枝传导
      toggleSelectAll: ({ context, prop }) => {
        // 全选只在复选下成立
        if (tableSelectionMode(prop('selectionMode')) !== 'multiple')
          return
        const rows = tableRowDefs({ prop, context })
        const ids = tableSelectableRowIds(rows)
        // 非级联：整段并入或摘掉
        if (!tableCascades(prop('cascade'), 'multiple', rows)) {
          context.set('selection', tableToggleSelectAll(context.get('selection'), ids))
          return
        }
        // 级联下逐棵根整枝传导：直接把父行塞进勾选集会连带禁用子树一起勾上。
        // 可选行已全勾就整体摘掉，否则整体勾上；结果按收敛策略折叠，形状与逐行勾选一致
        const roots = tableCascadeRoots(rows)
        let checked = cascadeState(roots, tableSelectionIds(context.get('selection'), ids)).checked
        const target = !tableCascadeSelectableLeaves(rows).every(id => checked.has(id))
        // 逐棵根整枝设成同一个目标值
        for (const root of roots)
          checked = cascadeToggle(roots, checked, root.value, target).checked
        context.set('selection', collapseChecked(roots, checked, prop('checkedStrategy') ?? 'child'))
      },
      markRowMotionTracked: ({ context }) => context.set('rowMotionTracked', true),
      // 默认全部展开而数据晚到：挂载时 rows 还是空的，第一份非空的到了才展开，只此一次。
      // 等的这段时间里展开集合已被写过或转成了受控，就不再替作者决定
      seedExpandAll: ({ context, prop, refs }) => {
        // 没有在等第一份数据：不处理
        if (!refs.get('expandAllPending'))
          return
        const rows = prop('rows') ?? []
        // 数据还没到：继续等
        if (rows.length === 0)
          return
        refs.set('expandAllPending', false)
        // 等的期间展开集合已被写过或转成受控：不再替作者决定
        if (prop('expandedValue') === undefined && context.get('expandedValue').length === 0)
          context.set('expandedValue', expandableTableRows(rows))
      },
      // 整体写入展开集合
      setExpanded: ({ context, event }) => {
        const e = event.current()
        if (e.type !== 'EXPANDED.SET')
          return
        // 只去重不筛可不可展开：数据晚到时先记下意愿，摊平那一步会拦住不可展开的行
        context.set('expandedValue', unique(e.value))
      },
      // 展开一行：只对可展开、还没展开的行生效，并开启行进场补间的窗口
      expandRow: ({ context, prop, event, refs }) => {
        const e = event.current()
        if (e.type !== 'ROW.EXPAND')
          return
        // 不可展开（没有子行 / 详情、已禁用，或不在 rows 里）：不处理
        if (!tableRowCanExpand(tableRowDefs({ prop, context }), e.value))
          return
        const current = context.get('expandedValue')
        // 已展开：不重复
        if (current.includes(e.value))
          return
        refs.get('armRowMotion')?.()
        context.set('expandedValue', [...current, e.value])
      },
      // 收起一行，并开启行退场补间的窗口
      collapseRow: ({ context, event, refs }) => {
        const e = event.current()
        if (e.type !== 'ROW.COLLAPSE')
          return
        refs.get('armRowMotion')?.()
        // 收起不查 rows，能摘就摘干净
        context.set('expandedValue', context.get('expandedValue').filter(v => v !== e.value))
      },
      // 切换一行的展开态：已展开就收起；未展开且可展开才展开
      toggleExpandRow: ({ context, prop, event, refs }) => {
        const e = event.current()
        if (e.type !== 'ROW.EXPAND_TOGGLE')
          return
        refs.get('armRowMotion')?.()
        const current = context.get('expandedValue')
        // 已展开：收起
        if (current.includes(e.value)) {
          context.set('expandedValue', current.filter(v => v !== e.value))
          return
        }
        // 未展开且不可展开：不处理
        if (!tableRowCanExpand(tableRowDefs({ prop, context }), e.value))
          return
        context.set('expandedValue', [...current, e.value])
      },
      // 记焦点锚点行；默认同时清掉锚点列，键盘换位后要求保留
      setFocusedRow: ({ context, event }) => {
        const e = event.current()
        if (e.type !== 'ROW.FOCUS')
          return
        context.set('focusedRow', e.value)
        // 没要求保留列：清掉锚点列
        if (!e.keepColumn)
          context.set('focusedColumn', null)
      },
      // 单元格级导航：记焦点锚点的行与列
      setFocusedCell: ({ context, event }) => {
        const e = event.current()
        if (e.type !== 'CELL.FOCUS')
          return
        context.set('focusedRow', e.row)
        context.set('focusedColumn', e.column)
      },
      // 焦点离场只清焦点锚点，排序、选中与展开留着
      clearFocusedRow: ({ context }) => {
        context.set('focusedRow', null)
        context.set('focusedColumn', null)
      },
    },
  },
})

/** 这一列眼下的宽度（px）。列定义写的是字符串（如 `40%`）时算不出数，返回 null。 */
function currentColumnWidth(
  context: { get: (k: 'columnPreference') => TableColumnPreference },
  prop: <K extends keyof TableSchema['props']>(k: K) => TableSchema['props'][K],
  columnId: string,
): number | null {
  const override = context.get('columnPreference').widths?.[columnId]
  const raw = override ?? tableLeafColumns(prop('columns') ?? []).find(c => c.id === columnId)?.width
  return typeof raw === 'number' && Number.isFinite(raw) ? raw : null
}

/**
 * 把新宽度夹进这一列的上下限再写回偏好。
 * 夹取走 pointer 的 resize 层，与面板、可调容器同一份实现。
 */
function writeColumnWidth(
  context: {
    get: (k: 'columnPreference') => TableColumnPreference
    set: (k: 'columnPreference', v: TableColumnPreference) => void
  },
  prop: <K extends keyof TableSchema['props']>(k: K) => TableSchema['props'][K],
  columnId: string,
  next: number,
): void {
  const def = tableLeafColumns(prop('columns') ?? []).find(c => c.id === columnId)
  const { width } = clampSize({ width: next, height: 0 }, {
    minWidth: def?.minWidth ?? TABLE_COLUMN_MIN_WIDTH,
    maxWidth: def?.maxWidth,
  })
  const current = context.get('columnPreference')
  context.set('columnPreference', { ...current, widths: { ...current.widths, [columnId]: width } })
}

/** 键盘改宽的步长（px）。 */
export const TABLE_COLUMN_STEP = 8
/** Shift + 方向键的步长（px）。 */
export const TABLE_COLUMN_LARGE_STEP = 40

/** 行拖拽那一路的最小接口。读口收整个 context：行定义经数据管线取，排序链、筛选值与页码都在里面。 */
interface RowDragContext {
  get: ContextFacade<TableSchema>['get']
  set: (k: 'announcement', v: string) => void
}

/** 播报与落点两处都要写 announcement，抽一个最小接口，别把整个 service 拖进来。 */
interface ColumnDragContext {
  get: (k: 'columnPreference') => TableColumnPreference
  set: (k: 'announcement', v: string) => void
}

/** 可拖的那一段列。落点、位置播报与键盘命令三处都以它为准，口径必须是同一份。 */
function draggableSegment(
  context: { get: (k: 'columnPreference') => TableColumnPreference },
  prop: <K extends keyof TableSchema['props']>(k: K) => TableSchema['props'][K],
): string[] {
  return draggableColumnIds(resolveTableColumns(
    tableLeafColumns(prop('columns') ?? []),
    prop('prefixColumns') ?? [],
    context.get('columnPreference'),
  ))
}

/** 播报一句。位置说的是「可拖的这一段里第几个」——用户能挪到的范围就是这一段。 */
function announceColumnDrag(
  context: ColumnDragContext,
  prop: <K extends keyof TableSchema['props']>(k: K) => TableSchema['props'][K],
  kind: DragAnnounceKind,
  columnId: string,
  position?: number,
): void {
  const segment = draggableSegment(context, prop)
  const t = prop('translations')
  context.set('announcement', dragAnnouncement(kind, {
    value: columnId,
    position: position ?? segment.indexOf(columnId) + 1,
    total: segment.length,
    // 列名比列 id 好听。作者没给 translations.item 时退回列的 label
    translations: {
      item: (value: string) => tableLeafColumns(prop('columns') ?? []).find(c => c.id === value)?.label ?? value,
      ...t,
    },
  }))
}

/**
 * 落点折算成一次列序改写，并播报改完之后的位置。
 *
 * 写偏好走既有的 COLUMN_PREF.PATCH 那一条路（列序只有一处在改）；播报的位置自己算，
 * 因为嵌套发出去的事件要排到队尾，这一刻还读不到改完的偏好。
 */
function commitColumnMove(
  context: ColumnDragContext,
  prop: <K extends keyof TableSchema['props']>(k: K) => TableSchema['props'][K],
  send: (event: { type: 'COLUMN_PREF.PATCH', columnId: string, toIndex: number }) => void,
  columnId: string,
  target: TableDropTarget,
  kind: DragAnnounceKind,
): void {
  const segment = draggableSegment(context, prop)
  const within = insertionIndex(segment, columnId, target)
  const toIndex = toColumnPreferenceIndex(
    tableLeafColumns(prop('columns') ?? []).map(column => column.id),
    context.get('columnPreference').order,
    columnId,
    target,
  )
  // 折算不出落点：播报「拒绝」，不改列序
  if (within == null || toIndex == null) {
    announceColumnDrag(context, prop, 'rejected', columnId)
    return
  }
  send({ type: 'COLUMN_PREF.PATCH', columnId, toIndex })
  announceColumnDrag(context, prop, kind, columnId, within + 1)
}

/** 收尾：拖动态的三样一起清干净，别留半截。 */
function clearColumnDrag(
  context: { set: (k: 'draggingColumn' | 'dropTarget', v: null) => void },
  refs: { set: (k: 'columnDrag', v: null) => void },
): void {
  refs.set('columnDrag', null)
  context.set('draggingColumn', null)
  context.set('dropTarget', null)
}

/** 可见数据行的 id 序列。落点、位置播报与键盘命令三处都以它为准。 */
function visibleRowIds(
  context: Pick<ContextFacade<TableSchema>, 'get'>,
  prop: <K extends keyof TableSchema['props']>(k: K) => TableSchema['props'][K],
): string[] {
  return flattenTableRows(tableRowDefs({ prop, context }), context.get('expandedValue'))
    .filter(row => row.kind === 'data')
    .map(row => row.id)
}

/**
 * 播报一句。平表说的是可见数据行里的第几行；树形表（声明了 tree，或有行带 parentId）说放进了哪一层，
 * 位次与总数按那一层的兄弟行算，父行的名字经 translations.item 取，根层交给 rootLevel。
 * move 是这一次搬家；没有时（拒绝、取消）按这一行此刻所在的那一层说。
 */
function announceRowMove(
  context: RowDragContext,
  prop: <K extends keyof TableSchema['props']>(k: K) => TableSchema['props'][K],
  kind: DragAnnounceKind,
  rowId: string,
  move?: TableRowMove,
): void {
  const rows = tableRowDefs({ prop, context })
  const translations = prop('translations')
  // 平表：说的是可见数据行里的第几行
  if (!prop('tree') && !rows.some(row => row.parentId != null)) {
    const ids = visibleRowIds(context, prop)
    context.set('announcement', dragAnnouncement(kind, {
      value: rowId,
      position: move ? move.index + 1 : ids.indexOf(rowId) + 1,
      total: ids.length,
      translations,
    }))
    return
  }
  // 父行不存在的子行按根行处理，与摊平同一口径
  const known = new Set(rows.map(row => row.id))
  const parentOf = (row: TableRowDef): string | null => (row.parentId != null && known.has(row.parentId) ? row.parentId : null)
  const self = rows.find(row => row.id === rowId)
  const from = self ? parentOf(self) : null
  const parent = move ? move.parent : from
  const siblings = rows.filter(row => parentOf(row) === parent)
  context.set('announcement', dragAnnouncement(kind, {
    value: rowId,
    position: move ? move.index + 1 : siblings.findIndex(row => row.id === rowId) + 1,
    // 从别的层搬进来的，这一层多出它自己
    total: move && move.parent !== from ? siblings.length + 1 : siblings.length,
    into: parent == null ? null : (translations?.item?.(parent) ?? parent),
    translations,
  }))
}

/**
 * 落点折算成一次搬家，报给宿主并播报。
 *
 * 平表与树形表走同一条路：算出「搬到哪个父下面的第几位」，
 * 平表下 parent 恒为 null、index 就是可见序里的第几位。
 *
 * 行序不进机器：rows 是 prop，库没有一份自己的行序可写。这里只发意图，
 * 写回归宿主——按 ids 重排，再把这一行的 parentId 设成 parent。
 */
function commitRowMove(
  context: RowDragContext,
  prop: <K extends keyof TableSchema['props']>(k: K) => TableSchema['props'][K],
  send: (event: { type: 'ROW.FOCUS', value: string, keepColumn?: boolean }) => void,
  rowId: string,
  target: TableDropTarget,
  kind: DragAnnounceKind,
  beforeCommit: () => void,
): void {
  const rows = tableRowDefs({ prop, context })
  const move = tableRowMoveOf(flattenTableRows(rows, context.get('expandedValue')), rowId, target)
  // 搬家无效（落在自己身上、后代里或原位）：播报「拒绝」
  if (!move) {
    announceRowMove(context, prop, 'rejected', rowId)
    return
  }
  const details = { id: rowId, parent: move.parent, index: move.index, ids: reorderTableRows(rows, move) }
  const allow = prop('allowRowDrop')
  // 作者的 allowRowDrop 不允许：播报「拒绝」
  if (allow && !allow(details)) {
    announceRowMove(context, prop, 'rejected', rowId)
    return
  }
  beforeCommit()
  prop('onRowMove')?.(details)
  // 焦点锚点跟着搬走的那一行，键盘连着挪几格才不会挪一次就丢了起点；格子上的焦点留在那一格
  send({ type: 'ROW.FOCUS', value: rowId, keepColumn: true })
  announceRowMove(context, prop, kind, rowId, move)
}

/**
 * 报出换位之前记下表体里每一行（连同展开的详情行）此刻的排布位，宿主按 ids 重排的那一批变更里，
 * 行从旧位置滑到新位置（皮肤给行的 translate 过渡）。数据行按 data-value、详情行按 id 认身份。
 * 上一次没等到写回的先停掉。
 */
function armRowReorder(refs: RefsFacade<TableSchema>): void {
  refs.get('reorder')?.()
  const body = refs.get('getRootEl')()?.querySelector<HTMLElement>(TABLE_BODY_SELECTOR) ?? null
  refs.set('reorder', body
    ? trackReorder(body, { item: TABLE_BODY_ROW_SELECTOR, key: row => row.getAttribute(ITEM_VALUE_ATTR) ?? row.id })
    : null)
}

/**
 * 排序、筛选改了行序：留下来的行从旧位置滑到新位置，与拖放换位同一套补偿（行的 translate 过渡）。
 * 虚拟滚动的行由虚拟化逐帧定位，补偿会与它打架，不接
 */
function armSortReorder(refs: RefsFacade<TableSchema>, prop: (key: 'virtualizer') => unknown): void {
  // 接了虚拟化：不接补偿
  if (prop('virtualizer'))
    return
  armRowReorder(refs)
}

/**
 * 键盘换位之后把焦点交回搬走的那一行（锚点在格子上时交回那一格）。
 *
 * 宿主按 ids 重排时若挪的正是持有焦点的节点（Light DOM 里把行节点按新次序 append 回表体就是这样），
 * 节点一摘下焦点就掉回 body，连着按 Alt + 方向键挪几格的那一路就断了。宿主同步写回的当场查一次，
 * 经框架重渲写回的下一帧再查一次；焦点已被移到表格以外别处的不去抢。落点自己的落焦处理会把锚点接回来。
 */
function refocusMovedRow(refs: RefsFacade<TableSchema>, rowId: string, column: string | null): void {
  const root = refs.get('getRootEl')()
  // 根节点不在：无处找回焦点
  if (!root)
    return
  const doc = root.ownerDocument
  // 焦点掉回 body 才去找回；已落在别处的不抢
  const restore = (): void => {
    const active = doc.activeElement
    // 焦点已在别处：不抢
    if (active && active !== doc.body)
      return
    const body = root.querySelector<HTMLElement>(TABLE_BODY_SELECTOR)
    const rowEl = [...(body?.querySelectorAll<HTMLElement>(TABLE_ROW_SELECTOR) ?? [])]
      .find(el => el.getAttribute(ITEM_VALUE_ATTR) === rowId)
    // 搬走的行不在 DOM 里：不处理
    if (!rowEl)
      return
    const cell = column == null
      ? null
      : [...rowEl.querySelectorAll<HTMLElement>(TABLE_CELL_SELECTOR)]
          .find(el => el.closest(TABLE_ROW_SELECTOR) === rowEl && el.getAttribute(ITEM_VALUE_ATTR) === column)
    focusItem(cell ?? rowEl)
  }
  restore()
  doc.defaultView?.requestAnimationFrame(restore)
}

/** 收尾：拖动态的三样一起清干净，别留半截。 */
function clearRowDrag(
  context: { set: (k: 'draggingRow' | 'dropTarget', v: null) => void },
  refs: { set: (k: 'rowDrag', v: null) => void },
): void {
  refs.set('rowDrag', null)
  context.set('draggingRow', null)
  context.set('dropTarget', null)
}

/**
 * 这个落点落不落得下去。
 *
 * 库自己兜住三条：落在自己身上、落进自己的后代、算下来还是原位。
 * 第四条是作者的 allowRowDrop——它收到的是折算好的搬家，与提交时那份一模一样。
 */
function rowDropAllowed(
  context: Pick<ContextFacade<TableSchema>, 'get'>,
  prop: <K extends keyof TableSchema['props']>(k: K) => TableSchema['props'][K],
  rowId: string,
  target: TableDropTarget,
): boolean {
  const rows = tableRowDefs({ prop, context })
  const move = tableRowMoveOf(flattenTableRows(rows, context.get('expandedValue')), rowId, target)
  // 落点不是有效搬家：不允许
  if (!move)
    return false
  const allow = prop('allowRowDrop')
  // 作者没提供 allowRowDrop：允许
  if (!allow)
    return true
  return allow({ id: rowId, parent: move.parent, index: move.index, ids: reorderTableRows(rows, move) })
}
