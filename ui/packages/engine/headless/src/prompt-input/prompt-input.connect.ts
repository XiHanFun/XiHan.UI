/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { NormalizeProps, PropTypes, Service } from '@xihan-ui/core'
import type { PromptInputApi, PromptInputSchema } from './prompt-input.types'
import { dataAttr, isComposingEvent } from '@xihan-ui/core'
import { PROMPT_INPUT_EN_US } from '../locale/en-US'
import { disabledByFieldset } from '../shared/dom/fieldset-disabled'
import { pressHandlers } from '../shared/press'
import { resolveTranslations } from '../shared/translations'
import { promptInputAnatomy } from './prompt-input.anatomy'

const parts = promptInputAnatomy.build()

/** 提示输入的连接层：值、组合态与禁用来自机器，产出根、控制层、输入框与发送 / 停止钮的属性。 */
export function connectPromptInput<T extends PropTypes>(
  service: Service<PromptInputSchema>,
  normalize: NormalizeProps<T>,
): PromptInputApi<T> {
  const { state, prop, send, context } = service

  const value = context.get('value')
  const isComposing = context.get('isComposing')
  const disabled = state.matches('disabled')
  // 只因原生 fieldset 而禁用时，里面的原生控件已由浏览器停用，不另写 disabled
  const nativeDisabled = disabled && !disabledByFieldset(prop)
  const loading = prop('loading') === true
  const submitKey = prop('submitKey') ?? 'enter'
  const allowEmptySubmit = prop('allowEmptySubmit') === true
  const translations = resolveTranslations(PROMPT_INPUT_EN_US, prop('translations'))
  // 形态默认落 outline：不写时 root 如实投影，皮肤不再依赖缺省档
  const variant = prop('variant') ?? 'outline'

  /**
   * 比机器守卫多一条「非禁用」：守卫管事件放不放行，这一份管按钮长什么样。
   * 两处必须一起改，否则会出现「按钮亮着但按不动」。
   */
  const submittable = !loading && !isComposing && (allowEmptySubmit || value.trim() !== '')
  const canSubmit = !disabled && submittable
  // 按压通道：真源在机器 context，跟踪器只把 Space / Enter 与触屏按住翻成事件；指针按住由 :active 表出
  const pressed = context.get('pressed')
  const press = pressHandlers(service)

  return {
    value,
    isComposing,
    canSubmit,
    loading,
    disabled,
    setValue: next => send({ type: 'VALUE.SET', value: next }),
    submit: () => send({ type: 'SUBMIT' }),
    stop: () => send({ type: 'STOP' }),

    // 不发 aria-busy：在途的是会话那一层的活区，输入壳自己没在更新；
    // 报了它反而会压住同一棵子树内播报区的播报
    // root 就是视觉盒：描边、底色、聚焦环由 Field Chrome 家族画在它身上（8px surface 圆角是登记例外），
    // disabled / loading 两个状态属性供家族切换盒观感；size 缺省 md
    getRootProps: () => normalize.element({
      ...parts.root.attrs,
      'data-xh-field-chrome': '',
      'data-xh-field-size': prop('size') ?? 'md',
      'data-disabled': dataAttr(disabled),
      'data-loading': dataAttr(loading),
      'data-variant': variant,
      'data-tone': prop('tone'),
      'data-size': prop('size'),
    }),

    getControlProps: () => normalize.element({
      ...parts.control.attrs,
    }),

    // 输入段透明、底由外框承担：重置与字色由家族的 [data-xh-field-input] 给。
    // 刻意不投影 data-xh-field-layout：家族 textarea 布局的 :has() 变体会压掉皮肤在 root 上的排布
    getInputProps: () => normalize.textarea({
      ...parts.input.attrs,
      'data-xh-field-input': '',
      // 用原生 disabled 属性，同时挡住聚焦与输入
      'disabled': nativeDisabled || undefined,
      // 只在作者给了文案时才发：无条件发会盖掉他自己的 <label for> 与 aria-label
      'aria-label': translations.input,
      'data-state': state.get(),
      'value': value,
      'onInput': (event: Event) => {
        send({ type: 'VALUE.SET', value: (event.target as HTMLTextAreaElement).value })
      },
      'onCompositionStart': () => {
        send({ type: 'COMPOSITION.START' })
      },
      'onCompositionEnd': () => {
        send({ type: 'COMPOSITION.END' })
      },
      // 键盘提交：按 submitKey 档位决定 Enter 提交还是放行换行；输入法组合中、Shift+Enter、已被别处理过的按键都不提交
      'onKeyDown': (event: KeyboardEvent) => {
        // 同一个输入框上叠了别的处理器且它已经处理过，就让位。
        // mergeProps 对 onXxx 是顺序链式组合，前一个 preventDefault 挡不住后一个，
        // 这条判断写在这里，作者不必再包一层
        if (event.defaultPrevented)
          return
        // 组合期间的 Enter 是在确认候选词，不提交也不 preventDefault
        if (isComposingEvent(event))
          return
        if (event.key !== 'Enter')
          return
        // Shift+Enter 恒为换行
        if (event.shiftKey)
          return
        // none 档：键盘一律不提交，Enter 与 Mod+Enter 都原样放行去插换行
        if (submitKey === 'none')
          return
        const mod = event.ctrlKey || event.metaKey
        // enter 档：裸 Enter 与 Mod+Enter 都提交；mod-enter 档：只有 Mod+Enter 提交
        if (submitKey === 'mod-enter' && !mod)
          return
        // 阻止浏览器插入换行
        event.preventDefault()
        // 按住不放会连发 keydown，一次按压只提交一次；键照样吞掉，只是不重复执行
        if (event.repeat)
          return
        send({ type: 'KEY.SUBMIT' })
      },
    }),

    // 发送钮是组件的主要动作，走 Action Control 的 text solid 档（与 Button 缺省同为品牌实心）；
    // 生成中换成停止身份，降到中性淡底（subtle）。text 档而不是 icon 档：作者可以放文案，不钉成正方
    getSubmitTriggerProps: () => normalize.button({
      ...parts['submit-trigger'].attrs,
      'data-xh-glyph': '',
      'data-xh-action-control': '',
      'data-xh-action-profile': 'text',
      'data-xh-action-variant': loading ? 'subtle' : 'solid',
      'data-xh-action-display': 'always',
      'data-xh-action-size': prop('size') ?? 'md',
      'type': 'button',
      // 同一颗按钮按 loading 在发送与停止两种身份间切换
      'data-mode': loading ? 'stop' : 'send',
      // 身份换过之前兜底字形直接呈现；换过之后换上来的那一枚淡入
      'data-instant': dataAttr(!context.get('modeChanged')),
      'aria-label': loading ? translations.stop : translations.send,
      // 生成期间恒可用，此刻按钮的语义是停止；家族按 data-disabled 给禁用面，与原生 disabled 同步
      // 原生 disabled 不算只因原生 fieldset 的那份禁用
      'disabled': (!loading && !(!nativeDisabled && submittable)) || undefined,
      'data-disabled': dataAttr(!loading && !canSubmit),
      // Space / Enter 与触屏按住投影 data-pressed，家族的按下面同时认它与指针 :active；
      // 停止身份下同样有回执，身份切换（loading 翻转）时由机器松开
      'data-pressed': dataAttr(pressed),
      'onKeyDown': press.onKeyDown,
      'onKeyUp': press.onKeyUp,
      'onBlur': press.onBlur,
      'onPointerDown': press.onPointerDown,
      'onPointerUp': press.onPointerUp,
      'onPointerCancel': press.onPointerCancel,
      'onClick': () => {
        send(loading ? { type: 'STOP' } : { type: 'SUBMIT' })
      },
    }),
  }
}
