/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ContextFacade, Params, PropFn } from '@xihan-ui/core'
import type { TransferItem, TransferPressedKey, TransferSchema, TransferSide } from './transfer.types'
import { applySelection, resetDeclaredValue, setup, trackListMotion } from '@xihan-ui/core'
import { sameArray as sameValues, uniqueArray as unique } from '../shared/collection/array'
import { scrollResultsToStart } from '../shared/collection/results-scroll'
import {
  transferCheckedValues,
  transferClampPage,
  transferGroupItems,
  transferIsCheckable,
  transferMove,
  transferOperableValues,
  transferPageCount,
  transferPageSize,
  transferSideOf,
  transferToggleAll,
  transferToggleValue,
  transferVisibleItems,
} from './transfer.sets'

const { createMachine } = setup<TransferSchema>()

/** 某一侧的搜索串住在哪个 cell 里，连接层与动作共用这一份映射。 */
export function transferQueryKey(side: TransferSide): 'sourceQuery' | 'targetQuery' {
  return side === 'source' ? 'sourceQuery' : 'targetQuery'
}

/** 某一侧的页码住在哪个 cell 里。 */
export function transferPageKey(side: TransferSide): 'sourcePage' | 'targetPage' {
  return side === 'source' ? 'sourcePage' : 'targetPage'
}

/** 某一侧的焦点锚点住在哪个 cell 里。 */
export function transferFocusKey(side: TransferSide): 'sourceFocusedValue' | 'targetFocusedValue' {
  return side === 'source' ? 'sourceFocusedValue' : 'targetFocusedValue'
}

/** 对面是哪一侧。 */
export function transferOppositeSide(side: TransferSide): TransferSide {
  return side === 'source' ? 'target' : 'source'
}

type SetParams = Pick<Params<TransferSchema>, 'prop' | 'context'>

/**
 * 某一侧此刻可操作（可见且未禁用）的值，全部从 props + context 推导，不读 DOM。
 * searchable 关掉时搜索串一律按空处理，那个框此刻带着 hidden。
 */
function operableOn(params: SetParams, side: TransferSide): string[] {
  return transferOperableValues(filteredOn(params, side))
}

/** 某一侧某一组此刻可操作的值：组员按条目的 group 认，可操作口径与整侧相同。 */
function groupOperableOn(params: SetParams, side: TransferSide, group: string): string[] {
  return transferOperableValues(transferGroupItems(filteredOn(params, side), group))
}

/** 某一侧分侧 + 搜索之后的全部条目（不分页）。 */
function filteredOn(params: SetParams, side: TransferSide): TransferItem[] {
  const { prop, context } = params
  const query = prop('searchable') ? context.get(transferQueryKey(side)) : ''
  return transferVisibleItems(
    prop('collection') ?? [],
    context.get('value'),
    side,
    query,
    prop('filter'),
  )
}

/** 某一侧此刻的页数。 */
function pageCountOn(params: SetParams, side: TransferSide): number {
  return transferPageCount(filteredOn(params, side).length, transferPageSize(params.prop('pageSize')))
}

/** 禁用、只读与加载：三者都改不了勾选、也搬不动，按压通道一律不进。 */
function inert(prop: PropFn<TransferSchema>): boolean {
  return !!prop('disabled') || !!prop('readOnly') || !!prop('loading')
}

/** 往 to 侧搬此刻是否可行：与 connect 的 canMove 同一口径（oneWay 封死往回搬，对面要有勾中的条目）。 */
function canMoveTo(params: SetParams, to: TransferSide): boolean {
  const { prop, context } = params
  // 禁用、只读，或单向模式下往源侧搬：不可搬
  if (prop('disabled') || prop('readOnly') || (to === 'source' && prop('oneWay')))
    return false
  return transferCheckedValues(operableOn(params, transferOppositeSide(to)), context.get('selection')).length > 0
}

/** 整个控件禁用时用户改不动任何东西；程序化入口（VALUE.SET / SELECTION.SET）不受此限。 */
function locked(prop: PropFn<TransferSchema>): boolean {
  return !!prop('disabled')
}

/** 焦点锚点写入的收口：两侧各自一份。 */
function setFocused(context: ContextFacade<TransferSchema>, side: TransferSide, value: string | null): void {
  context.set(transferFocusKey(side), value)
}

// value（右侧集合）、selection（勾选集合）与两侧搜索串都住在 context 的 cell 里，
// 受控/非受控在 cell 收口，不需要影子事件与受控守卫。
export const transferMachine = createMachine({
  name: 'transfer',
  context: ({ prop, cell }) => ({
    value: cell<string[]>(() => ({
      value: prop('value'),
      defaultValue: prop('defaultValue') ?? [],
      isEqual: sameValues,
      onChange: value => prop('onValueChange')?.({ value }),
    })),
    selection: cell<string[]>(() => ({
      value: prop('selection'),
      defaultValue: prop('defaultSelection') ?? [],
      isEqual: sameValues,
      onChange: value => prop('onSelectionChange')?.({ value }),
    })),
    selectionAnchor: cell<string | null>(() => ({ defaultValue: null })),
    selectionBaseline: cell<string[] | null>(() => ({ defaultValue: null })),
    // 搜索串与焦点锚点都不受控、不对外通知：前者只影响看得见什么，后者只服务 roving tabindex
    sourceQuery: cell<string>(() => ({ defaultValue: '' })),
    targetQuery: cell<string>(() => ({ defaultValue: '' })),
    sourceFocusedValue: cell<string | null>(() => ({ defaultValue: null })),
    targetFocusedValue: cell<string | null>(() => ({ defaultValue: null })),
    // 两侧页码也不受控、不对外通知：翻页只影响这一页渲染哪些条目
    sourcePage: cell<number>(() => ({ defaultValue: 1 })),
    targetPage: cell<number>(() => ({ defaultValue: 1 })),
    // 按压通道：正被按住的那一个，按部件键记；与勾选、搬运无关
    pressed: cell<TransferPressedKey | null>(() => ({ defaultValue: null })),
    listTracked: cell<boolean>(() => ({ defaultValue: false })),
  }),
  initialState: () => 'idle',
  effects: ['trackItemMotion'],
  // 按住途中转入禁用 / 只读 / 加载，或按住 Enter 搬完后按钮失去可搬的条目（原生 disabled 不再来 keyup）：
  // 按压面由机器自己收
  watch: ({ track, prop, context, action }) => {
    track([() => prop('disabled'), () => prop('readOnly'), () => prop('loading')], () => action(['releaseWhenInert']))
    track([context.dep('value'), context.dep('selection')], () => action(['releaseWhenInert']))
    // 条目搬走、全集或每页条数变了之后页数可能变少：把两侧页码夹回去，免得页数回升时跳回一个过期的页码
    track([context.dep('value'), () => prop('collection'), () => prop('pageSize')], () => action(['clampPages']))
  },
  on: {
    'FORM.RESET': { actions: ['resetToDefault'] },
    // 按压通道：禁用 / 只读 / 加载不进，部件自身的禁用随事件带入
    'PRESS.START': { guard: 'canPress', actions: ['startPress'] },
    'PRESS.END': { actions: ['endPress'] },
  },
  states: {
    idle: {
      // 省略 target：只跑 actions，不换状态
      on: {
        'VALUE.SET': { actions: ['setValue'] },
        'SELECTION.SET': { actions: ['setSelection'] },
        'ITEM.TOGGLE': { actions: ['toggleItem'] },
        'SIDE.TOGGLE_ALL': { actions: ['toggleAll'] },
        'GROUP.TOGGLE_ALL': { actions: ['toggleGroup'] },
        'ITEMS.MOVE': { actions: ['moveItems'] },
        'LIST.TRACKED': { actions: ['markListTracked'] },
        'SEARCH.SET': { actions: ['setQuery', 'scrollToFirstResult'] },
        'PAGE.SET': { actions: ['setPage'] },
        'ITEM.FOCUS': { actions: ['setFocusedValue'] },
        'LIST.BLUR': { actions: ['clearFocusedValue'] },
      },
    },
  },
  implementations: {
    guards: {
      // 禁用、只读与加载都改不了勾选也搬不动，一票否决；部件自身的禁用随事件带入
      canPress: ({ prop, event }) => {
        const e = event.current()
        return e.type === 'PRESS.START' && !inert(prop) && !e.disabled
      },
    },
    effects: {
      /**
       * 两侧列表的增删：搬过去的条目在目标一侧进场、同一批按到达顺序错开，在原来那一侧由替身留在原处淡出，
       * 留下来的从旧位置滑到新位置。只在搬运（选值变化，受控时宿主的回写也算）那一批播，检索与翻页换来的条目直接呈现；
       * 虚拟滚动的一侧不接
       */
      trackItemMotion: ({ scope, prop, context, send, track, flush }) => {
        const win = scope.getWin()
        let disposed = false
        let armed = false
        let frame = 0
        const stops: Array<() => void> = []
        // 选值变化时开一个短窗口（两帧后关），只有窗口内增删的条目才播动效；检索与翻页换来的条目不播
        track([() => context.get('value')], () => {
          armed = true
          win.cancelAnimationFrame(frame)
          // 两帧：受控的选值经宿主回写，React 的调度可能把提交排到下一帧之后
          frame = win.requestAnimationFrame(() => {
            frame = win.requestAnimationFrame(() => {
              armed = false
              frame = 0
            })
          })
        })
        // 机器启动后的微任务里给两侧列表各挂一份增删动效，再通知连接层可以播动效了
        flush(() => {
          win.queueMicrotask(() => {
            // 机器已停止：不再接
            if (disposed)
              return
            // 两侧各接一份；虚拟滚动的一侧不接
            for (const side of ['source', 'target'] as const) {
              const list = prop('virtualizers')?.[side] ? null : scope.getById(scope.partId('transfer', `${side}-list`))
              // 取不到列表节点（虚拟滚动或尚未渲染）：跳过这一侧
              if (list)
                stops.push(trackListMotion(list, { item: `[data-scope='transfer'][data-part='item']`, enabled: () => armed }))
            }
            send({ type: 'LIST.TRACKED' })
          })
        })
        // 停止时：打上销毁标记、取消待执行的帧、撤掉两侧动效
        return () => {
          disposed = true
          win.cancelAnimationFrame(frame)
          stops.forEach(stop => stop())
        }
      },
    },
    actions: {
      markListTracked: ({ context }) => context.set('listTracked', true),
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
      // 按住途中控件变得不可操作，或搬运按钮失去可搬条目：替它松开
      releaseWhenInert: (params) => {
        const { context, prop } = params
        const pressed = context.get('pressed')
        // 没有按着任何部件：不用管
        if (pressed == null)
          return
        // 搬运按钮：按住 Enter 搬完这一批后对面再没有勾中的条目，按钮转入原生 disabled，不会再来 keyup
        const stranded = (pressed === 'to-target' || pressed === 'to-source')
          && !canMoveTo(params, pressed === 'to-target' ? 'target' : 'source')
        // 整体不可操作，或搬运按钮已无条目可搬：松开
        if (inert(prop) || stranded)
          context.set('pressed', null)
      },

      // 表单重置：值与勾选还原到各自的 default，其余瞬时状态一并清空
      resetToDefault: (params) => {
        resetDeclaredValue(params, 'value', 'value', 'defaultValue')
        resetDeclaredValue(params, 'selection', 'selection', 'defaultSelection')
        // 搜索串、焦点锚点、页码与选段锚点都还原成初值
        for (const key of ['selectionAnchor', 'selectionBaseline', 'sourceQuery', 'targetQuery', 'sourceFocusedValue', 'targetFocusedValue', 'sourcePage', 'targetPage'] as const)
          params.context.reset(key)
      },

      // 外部整组替换右侧集合，去重后写入
      setValue: ({ context, event }) => {
        const e = event.current()
        if (e.type !== 'VALUE.SET')
          return
        context.set('value', unique(e.value))
      },

      // 外部整组替换勾选集合，去重后写入
      setSelection: ({ context, event }) => {
        const e = event.current()
        if (e.type !== 'SELECTION.SET')
          return
        context.set('selection', unique(e.value))
      },

      /**
       * 勾选切换，三道闸门在这里收口：整体禁用、oneWay 下的 target 侧、
       * 以及这个条目此刻并不可操作（禁用了或被搜索藏起来了）。
       */
      toggleItem: ({ prop, context, event }) => {
        const e = event.current()
        // 整体禁用：用户改不动勾选
        if (e.type !== 'ITEM.TOGGLE' || locked(prop))
          return
        const side = transferSideOf(context.get('value'), e.value)
        // oneWay 下目标侧不能勾选
        if (!transferIsCheckable(side, prop('oneWay')))
          return
        const order = operableOn({ prop, context }, side)
        // 条目此刻不可操作（禁用或被搜索藏起）
        if (!order.includes(e.value))
          return

        // 按住 Shift 选一段。锚点不在这一侧的可操作序里就退化成普通切换——
        // 两侧是各自独立的列表，跨着取「一段」没有意义
        const anchor = context.get('selectionAnchor')
        if (e.extend && anchor != null && order.includes(anchor)) {
          const baseline = context.get('selectionBaseline') ?? context.get('selection')
          context.set('selectionBaseline', baseline)
          const next = applySelection({
            state: { selected: baseline, anchor },
            mode: 'multiple',
            value: e.value,
            extend: true,
            additive: true,
            items: order,
          })
          context.set('selection', [...next.selected])
          return
        }

        context.set('selection', transferToggleValue(context.get('selection'), e.value))
        context.set('selectionAnchor', e.value)
        context.set('selectionBaseline', null)
      },

      // 全选或取消全选一侧的可操作条目
      toggleAll: ({ prop, context, event }) => {
        const e = event.current()
        if (e.type !== 'SIDE.TOGGLE_ALL' || locked(prop))
          return
        // oneWay 下目标侧不能勾选
        if (!transferIsCheckable(e.side, prop('oneWay')))
          return
        context.set('selection', transferToggleAll(operableOn({ prop, context }, e.side), context.get('selection')))
      },

      // 与整侧全选同一副闸门，只把可操作集合收窄到这一组
      toggleGroup: ({ prop, context, event }) => {
        const e = event.current()
        if (e.type !== 'GROUP.TOGGLE_ALL' || locked(prop))
          return
        // oneWay 下目标侧不能勾选
        if (!transferIsCheckable(e.side, prop('oneWay')))
          return
        context.set('selection', transferToggleAll(groupOperableOn({ prop, context }, e.side, e.group), context.get('selection')))
      },

      /**
       * 搬运。搬的是对面此刻可操作且勾中的那些，与三态、按钮禁用态同一口径；
       * 被搜索藏起来的勾选留在原地。
       */
      moveItems: ({ prop, context, event }) => {
        const e = event.current()
        if (e.type !== 'ITEMS.MOVE' || locked(prop))
          return
        const from = transferOppositeSide(e.to)
        const selection = context.get('selection')
        const moving = transferCheckedValues(operableOn({ prop, context }, from), selection)
        const next = transferMove({
          value: context.get('value'),
          selection,
          moving,
          to: e.to,
          oneWay: prop('oneWay'),
        })
        context.set('value', next.value)
        context.set('selection', next.selection)
      },

      // 写入某一侧的搜索串
      setQuery: ({ context, event }) => {
        const e = event.current()
        if (e.type !== 'SEARCH.SET')
          return
        context.set(transferQueryKey(e.side), e.query)
        // 搜到的是另一批条目，停在原来的页码上多半是空页：回到第 1 页
        context.set(transferPageKey(e.side), 1)
        // 不动焦点锚点：搜索把它藏起来时连接层会把锚点投影成 null，清空搜索后焦点还回得到原处
      },

      /** 某一侧的检索词变了：等新条目提交后这一侧滚回开头，另一侧不动。 */
      scrollToFirstResult: (params) => {
        const { prop, scope, event, flush } = params
        const e = event.current()
        if (e.type !== 'SEARCH.SET')
          return
        flush(() => {
          const virtualizer = prop('virtualizers')?.[e.side]
          // 虚拟滚动的一侧：滚动面在虚拟器手里；一条都没匹配时没有可滚到的
          if (virtualizer) {
            if (filteredOn(params, e.side).length > 0)
              virtualizer.scrollToIndex(0, { align: 'start' })
            return
          }
          scrollResultsToStart(scope.getById(scope.partId('transfer', `${e.side}-list`)))
        })
      },

      // 翻到某一侧的指定页，夹回页数之内
      setPage: (params) => {
        const e = params.event.current()
        if (e.type !== 'PAGE.SET')
          return
        params.context.set(transferPageKey(e.side), transferClampPage(e.page, pageCountOn(params, e.side)))
      },

      // 页数变少后，把两侧页码夹回合法范围
      clampPages: (params) => {
        for (const side of ['source', 'target'] as const) {
          const key = transferPageKey(side)
          const clamped = transferClampPage(params.context.get(key), pageCountOn(params, side))
          // 页码没变就不写，免得无谓触发更新
          if (clamped !== params.context.get(key))
            params.context.set(key, clamped)
        }
      },

      // 记下某一侧的焦点锚点
      setFocusedValue: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'ITEM.FOCUS')
          setFocused(context, e.side, e.value)
      },

      // 焦点离场只清这一侧的锚点，另一侧的锚点与两边的勾选都留着
      clearFocusedValue: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'LIST.BLUR')
          setFocused(context, e.side, null)
      },
    },
  },
})
