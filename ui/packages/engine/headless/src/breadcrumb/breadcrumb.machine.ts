/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { BreadcrumbSchema } from './breadcrumb.types'
import { setup, trackListMotion } from '@xihan-ui/core'
import { breadcrumbAnatomy } from './breadcrumb.anatomy'

const { createMachine } = setup<BreadcrumbSchema>()

/** 列表动效认的条目：层级、分隔符与省略位，都是 list 里的一条 li。 */
const BREADCRUMB_LIST_ITEMS = `[data-scope='${breadcrumbAnatomy.name}']:is([data-part='item'], [data-part='separator'], [data-part='ellipsis'])`

const LINK_SELECTOR = breadcrumbAnatomy.build().link.selector

// 面包屑的业务状态只有一件：折叠的路径是否已被展开。跟随链接交给原生 <a href>，当前页由 props 表达。
// 其余是按压通道——Space / Enter 与触屏按住期间的 context.pressedValue（按链接 value 记，投影
// data-pressed），让键盘与触屏看见和指针 :active 同一副按压面。当前页那条不可点，不进按压面。
// 没有整组禁用，也就没有要盯的 props，不设 watch。无副作用。
export const breadcrumbMachine = createMachine({
  name: 'breadcrumb',
  context: ({ cell }) => ({
    pressedValue: cell<string | null>(() => ({ defaultValue: null })),
    expanded: cell<boolean>(() => ({ defaultValue: false })),
    listTracked: cell<boolean>(() => ({ defaultValue: false })),
  }),
  initialState: () => 'idle',
  effects: ['trackListMotion'],
  states: {
    // 唯一状态：面包屑没有流转，只在这里登记按压、展开与列表动效接上三类事件
    idle: {
      on: {
        'PRESS.START': { guard: 'canPress', actions: ['startPress'] },
        'PRESS.END': { actions: ['endPress'] },
        'EXPAND': { actions: ['expand'] },
        'LIST.TRACKED': { actions: ['markListTracked'] },
      },
    },
  },
  implementations: {
    guards: {
      // 当前页那条带 aria-current 与 aria-disabled，是不可点的终点：它的当前页事实随 PRESS.START 带进来
      canPress: ({ event }) => {
        const e = event.current()
        return e.type === 'PRESS.START' && !e.current
      },
    },
    effects: {
      /**
       * 层级的增删：换了一条路径时新到的层级与分隔符淡入、同一批按到达顺序错开，走掉的由替身留在原处淡出，
       * 留下来的从旧位置滑到新位置；点开省略号露出来的层级同样淡入。列表等宿主提交后再取，接上之后撤掉它身上的 data-instant
       */
      trackListMotion: ({ scope, send, flush }) => {
        let disposed = false
        let stop: (() => void) | undefined
        flush(() => {
          scope.getWin().queueMicrotask(() => {
            const list = scope.getById(scope.partId('breadcrumb', 'list'))
            // 已清理，或列表没渲出来：不接动效
            if (disposed || !list)
              return
            stop = trackListMotion(list, { item: BREADCRUMB_LIST_ITEMS })
            send({ type: 'LIST.TRACKED' })
          })
        })
        return () => {
          disposed = true
          stop?.()
        }
      },
    },
    actions: {
      markListTracked: ({ context }) => context.set('listTracked', true),
      // 记下正按住的是哪一条链接（按 value）
      startPress: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'PRESS.START')
          context.set('pressedValue', e.value)
      },
      // 只收自己那一下：另一条链接的 keyup 不该把正按着的这条松开
      endPress: ({ context, event }) => {
        const e = event.current()
        // 只松开自己那一条：别的链接的松开事件不动它
        if (e.type === 'PRESS.END' && context.get('pressedValue') === e.value)
          context.set('pressedValue', null)
      },
      /**
       * 展开路径。触发器随展开一起消失，焦点要有去处：等宿主把展开后的路径渲出来，
       * 落到第一条展开出来的链接上（触发器之前有几条链接，它就是第几条）。
       */
      expand: ({ context, event, flush }) => {
        const e = event.current()
        if (e.type !== 'EXPAND')
          return
        context.set('expanded', true)
        const list = e.list
        const index = e.focusIndex
        // 没带列表或落点（只是程序展开）：只展开，不挪焦点
        if (!list || index == null)
          return
        flush(() => {
          list.querySelectorAll<HTMLElement>(LINK_SELECTOR)[index]?.focus()
        })
      },
    },
  },
})
