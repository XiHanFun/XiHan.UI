/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ButtonSchema } from './button.types'
import { DIAGNOSTIC_CODES, isDev, reportDiagnostic, setup } from '@xihan-ui/core'
import { pressChannelActions } from '../shared/press'

const { createMachine } = setup<ButtonSchema>()

// 按钮没有业务状态：激活（click）交给平台，禁用 / 加载由 props 与原生伪类表达。
// 机器只承载按压通道——Space / Enter 与触屏按住期间的 context.pressed（投影 data-pressed），
// 让键盘与触屏看见和指针 :active 同一副按压面。禁用或进入加载途中按住的一律松开。
// 唯一的副作用是开发期的缺名提醒：仅图标的按钮挂载后读一次根节点，生产构建里直接跳过。
export const buttonMachine = createMachine({
  name: 'button',
  context: ({ cell }) => ({
    pressed: cell<boolean>(() => ({ defaultValue: false })),
  }),
  refs: () => ({
    getRootEl: () => null,
  }),
  initialState: () => 'idle',
  effects: ['checkAccessibleName'],
  watch: ({ track, prop, action }) => track([() => prop('disabled'), () => prop('loading')], () => action(['releaseWhenInert'])),
  states: {
    // 唯一状态：按钮没有业务状态，这里只接按压的开始与结束
    idle: {
      on: {
        'PRESS.START': { guard: 'canPress', actions: ['startPress'] },
        'PRESS.END': { actions: ['endPress'] },
      },
    },
  },
  implementations: {
    guards: {
      canPress: ({ prop }) => !prop('disabled') && !prop('loading'),
    },
    actions: {
      ...pressChannelActions,
      // 按住途中被禁用或转入加载：原生 disabled 的按钮不再派 keyup / blur，按压面得由机器自己收
      releaseWhenInert: ({ context, prop }) => {
        // 按住途中被禁用或转入加载：松开按压面
        if (prop('disabled') || prop('loading'))
          context.set('pressed', false)
      },
    },
    effects: {
      // 名字只看挂载后的真实节点：作者写在根上的属性、按钮里的文字（视觉隐藏的也算）三端都在这里，
      // 只看 props 认不出放在插槽里的那段文字
      checkAccessibleName: ({ refs, prop, flush }) => {
        // 生产构建不做这项检查
        if (!isDev())
          return undefined
        let disposed = false
        flush(() => {
          // 已清理，或不是仅图标按钮（别的按钮有文字）：不检查
          if (disposed || !prop('iconOnly'))
            return
          const root = refs.get('getRootEl')()
          // 没有根节点，或已有可及名：正常
          if (!root || hasAccessibleName(root))
            return
          reportDiagnostic({
            code: DIAGNOSTIC_CODES.buttonMissingName,
            level: 'warn',
            scope: 'button',
            node: root,
            message: 'iconOnly 按钮没有可及名：根上写 aria-label / aria-labelledby，或在按钮里放一段视觉隐藏的文字',
          })
        })
        return () => {
          disposed = true
        }
      },
    },
  },
})

/** 根上有名字属性，或按钮里除去 aria-hidden 的部分有文字、有带名字的元素（img 的 alt、子元素的 aria-label）。 */
function hasAccessibleName(root: HTMLElement): boolean {
  // 根上自带的名字类属性
  for (const name of ['aria-label', 'aria-labelledby', 'title']) {
    // 属性值不是纯空白：算有名字
    if (root.getAttribute(name)?.trim())
      return true
  }
  return hasNamedContent(root)
}

/** 递归找按钮里有没有可读的名字：非空文本、img 的 alt、带 aria-label 的元素；aria-hidden 的子树不算。 */
function hasNamedContent(node: Node): boolean {
  // 逐个子节点判断，任何一处有名字即有名字
  for (const child of node.childNodes) {
    // 文本节点且有非空白文字：有名字
    if (child.nodeType === 3 && child.textContent?.trim())
      return true
    // 既不是文本也不是元素（如注释）：跳过
    if (child.nodeType !== 1)
      continue
    const el = child as Element
    // 对读屏隐藏的子树不算
    if (el.getAttribute('aria-hidden') === 'true')
      continue
    // 元素自带 aria-label，或是带 alt 的图片：有名字
    if (el.getAttribute('aria-label')?.trim() || (el.localName === 'img' && el.getAttribute('alt')?.trim()))
      return true
    // 再往下一层找
    if (hasNamedContent(el))
      return true
  }
  return false
}
