/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { CodeViewSchema } from './code-view.types'
import { setup } from '@xihan-ui/core'
import { sameArray } from '../shared/collection/array'
import { pressChannelActions } from '../shared/press'
import { isCodeViewFoldable } from './code-view.types'

const { createMachine } = setup<CodeViewSchema>()

// 代码块没有业务状态：整段收起纯受控，着色与切行都是纯函数。
// 机器承载两件事：一是按压通道——Space / Enter 与触屏按住期间的 context.pressed（fold-trigger 投影 data-pressed），
// 让键盘与触屏看见和指针 :active 同一副按压面。折叠条只在可折叠时在场：不可折叠时它带 hidden，
// 不进按压面；按住途中代码或阈值变了、折叠条随之收起的，节点转 hidden 不一定派 blur，按压面由机器自己收。
// 二是语法块的折叠集合（可受控）与行首折叠钮组的 Tab 停靠点。无副作用。
export const codeViewMachine = createMachine({
  name: 'code-view',
  context: ({ cell, prop }) => ({
    pressed: cell<boolean>(() => ({ defaultValue: false })),
    folded: cell<readonly number[]>(() => ({
      value: prop('folded'),
      defaultValue: prop('defaultFolded') ?? [],
      // 每次翻转都产出新数组，逐项比内容，不给 isEqual 会重复通知宿主
      isEqual: sameArray,
      onChange: folded => prop('onFoldedChange')?.({ folded: [...folded] }),
    })),
    foldFocus: cell<number | null>(() => ({ defaultValue: null })),
    unfolded: cell<number[]>(() => ({ defaultValue: [] })),
  }),
  initialState: () => 'idle',
  // 代码或夹行阈值变了：折叠条可能随之消失，按压面要由机器收掉
  watch: ({ track, prop, action }) => track([() => prop('code'), () => prop('clamp')], () => action(['releaseWhenUnfoldable'])),
  states: {
    // 唯一状态：没有业务状态，只承载按压通道、折叠集合与折叠钮的 Tab 停靠点
    idle: {
      on: {
        // 按压：只有可折叠时才进
        'PRESS.START': { guard: 'canPress', actions: ['startPress'] },
        'PRESS.END': { actions: ['endPress'] },
        // 切换某个语法块的折叠
        'FOLD.TOGGLE': { actions: ['toggleFold'] },
        // 记下折叠钮组当前的 Tab 停靠点
        'FOLD.FOCUS': { actions: ['setFoldFocus'] },
      },
    },
  },
  implementations: {
    guards: {
      canPress: ({ prop }) => isCodeViewFoldable(prop('code'), prop('clamp')),
    },
    actions: {
      ...pressChannelActions,
      // 已不可折叠（代码变短或阈值没了）：松开按压面
      releaseWhenUnfoldable: ({ context, prop }) => {
        // 仍可折叠：保持
        if (!isCodeViewFoldable(prop('code'), prop('clamp')))
          context.set('pressed', false)
      },
      // 切换语法块：收起的展开、展开的收起，折叠集合按行号升序
      toggleFold: ({ context, event }) => {
        const e = event.current()
        if (e.type !== 'FOLD.TOGGLE')
          return
        const current = context.get('folded')
        // 这个块现在是收起的：这一下是展开
        const opening = current.includes(e.line)
        const next = opening
          ? current.filter(line => line !== e.line)
          : [...current, e.line].sort((a, b) => a - b)
        // 点开过的块记下来：它的行之后每次从收起变回露出都播入场
        if (opening && !context.get('unfolded').includes(e.line))
          context.set('unfolded', [...context.get('unfolded'), e.line])
        context.set('folded', next)
      },
      // 记下折叠钮的 Tab 停靠点
      setFoldFocus: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'FOLD.FOCUS')
          context.set('foldFocus', e.line)
      },
    },
  },
})
