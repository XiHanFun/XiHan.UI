/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { NormalizeProps, PropTypes, Service } from '@xihan-ui/core'
import type { ToolCallSchema } from '../tool-call'
import type { ReasoningApi, ReasoningProps, ReasoningTranslations } from './reasoning.types'
import { dataAttr } from '@xihan-ui/core'
import { REASONING_EN_US } from '../locale/en-US'
import { disabledByFieldset } from '../shared/dom/fieldset-disabled'
import { pressHandlers } from '../shared/press'
import { resolveTranslations } from '../shared/translations'
import { reasoningAnatomy } from './reasoning.anatomy'
import { reasoningDuration } from './reasoning.types'

const parts = reasoningAnatomy.build()

/**
 * 当前应显示的状态文案。
 *
 * 仍在思考时：知道已经想了多久就把整秒数代入 thinkingFor，否则是思考中文案；
 * 已完成且可计算时长时，把秒数代入模板串；
 * 时长无法计算（流被中止、未写结束时刻）时回退为折叠区的名字。
 */
export function reasoningStatusText(
  streaming: boolean,
  durationMs: number | undefined,
  translations?: Partial<ReasoningTranslations>,
  elapsedMs?: number,
): string {
  const text = resolveTranslations(REASONING_EN_US, translations)
  if (streaming) {
    // 只换了 thinking 没给 thinkingFor 的，照旧显示 thinking：不把英文缺省串混进本地化过的文案。
    // 判据看作者原本给的那份，并上语言包之后两个键恒有值，分不出来
    const keepThinking = translations?.thinkingFor === undefined && translations?.thinking !== undefined
    // 还没有已用时可报，或作者只本地化了 thinking：显示不带秒数的思考中文案
    if (elapsedMs === undefined || keepThinking)
      return text.thinking
    return text.thinkingFor.replace('{seconds}', String(Math.floor(elapsedMs / 1000)))
  }
  // 想完了却算不出时长（流被中止或没写结束时刻）：回退为折叠区的名字
  if (durationMs === undefined)
    return text.label
  const seconds = Math.round(durationMs / 100) / 10
  return text.thoughtFor.replace('{seconds}', String(seconds))
}

/**
 * 思考过程的连接层。自动开合整套复用 tool-call 的机器：那台机器不认解剖，
 * 只认「在跑 / 不在跑」与四个叶态，故本组件用自己的 anatomy 配它。
 *
 * 视图属性走第二参：Web Components 侧按机器名给全局文案分桶，
 * 走机器 props 的话本组件的文案会全取到 tool-call 那一格。
 */
export function connectReasoning<T extends PropTypes>(
  service: Service<ToolCallSchema>,
  props: ReasoningProps,
  normalize: NormalizeProps<T>,
): ReasoningApi<T> {
  const { state, prop, send, scope, context } = service
  const open = state.get().endsWith('.expanded')
  const disabled = !!prop('disabled')
  // 只因原生 fieldset 而禁用时，里面的原生控件已由浏览器停用，不另写 disabled
  const nativeDisabled = disabled && !disabledByFieldset(prop)
  // 按压通道：真源在 tool-call 机器的 context.pressed，跟踪器只把 Space / Enter 与触屏按住翻成事件；
  // 指针按住由 :active 表出
  const pressed = context.get('pressed')
  const press = pressHandlers(service)
  const streaming = !!props.streaming
  const ids = scope.ids('reasoning', 'trigger', 'content')
  const stateAttr = open ? 'open' : 'closed'
  // 挂载后没开合过：首帧就在的展开 / 收起直接呈现；挂载后没想完过：文案不播替换的淡入
  const instant = dataAttr(!context.get('moved'))
  const settledInstant = dataAttr(!context.get('phaseMoved'))
  const durationMs = reasoningDuration(props.startTime, props.endTime)
  // 思考中按机器每秒走一次的表算已用时（适配器开着 clock）；想完就是时长
  const now = context.get('now') ?? null
  const elapsedMs = streaming
    ? (props.startTime !== undefined && now !== null ? Math.max(0, now - props.startTime) : undefined)
    : durationMs

  // 命令式开合：已经是目标状态就不发事件
  const setOpen = (next: boolean): void => {
    if (next !== open)
      send({ type: next ? 'OPEN' : 'CLOSE' })
  }

  return {
    open,
    streaming,
    disabled,
    durationMs,
    elapsedMs,
    statusText: reasoningStatusText(streaming, durationMs, props.translations, elapsedMs),
    setOpen,

    // 不发 aria-busy：全族只认会话级的那一个活区
    getRootProps: () => normalize.element({
      ...parts.root.attrs,
      'data-state': stateAttr,
      'data-streaming': dataAttr(streaming),
      'data-variant': props.variant ?? 'outline',
      'data-tone': props.tone,
      'data-size': props.size,
      'data-disabled': dataAttr(disabled),
    }),

    // label 与 duration 排在里面，「思考过程，用时 12 秒」自然构成可访问名——
    // 再发一个 aria-label 会盖过节点里的文字，两者不一致时读屏念的和屏幕上看到的对不上
    // 开关是铺满一行的 disclosure trigger：接 Action Control 的 disclosure-trigger 档，ghost 形态、
    // 按下只换面不缩放；承载面的阶梯由根按 variant 经 host 槽下发；档位随 size 走，缺省 md
    getTriggerProps: () => normalize.button({
      ...parts.trigger.attrs,
      'id': ids.trigger,
      'type': 'button',
      'data-xh-action-control': '',
      'data-xh-action-profile': 'disclosure-trigger',
      'data-xh-action-variant': 'ghost',
      'data-xh-action-display': 'always',
      'data-xh-action-size': props.size ?? 'md',
      'aria-controls': ids.content,
      'aria-expanded': open ? 'true' : 'false',
      'disabled': nativeDisabled || undefined,
      'data-state': stateAttr,
      'data-streaming': dataAttr(streaming),
      'data-disabled': dataAttr(disabled),
      // Space / Enter 与触屏按住投影 data-pressed，家族的按下面同时认它与指针 :active（disclosure-trigger 只换面）；
      // 与开合、在不在想互相独立：思考中 trigger 照常可点，按压面同样照有
      'data-pressed': dataAttr(pressed),
      'onKeyDown': press.onKeyDown,
      'onKeyUp': press.onKeyUp,
      'onBlur': press.onBlur,
      'onPointerDown': press.onPointerDown,
      'onPointerUp': press.onPointerUp,
      'onPointerCancel': press.onPointerCancel,
      // 点击切换开合；禁用时不响应
      'onClick': () => {
        if (!disabled)
          send({ type: 'TOGGLE' })
      },
    }),

    // 状态图形位：跟着在不在想换色，对读屏隐藏——它说的话 label 已经说过了
    getIconProps: () => normalize.element({
      ...parts.icon.attrs,
      'aria-hidden': true,
      'data-streaming': dataAttr(streaming),
    }),

    getIndicatorProps: () => normalize.element({
      ...parts.indicator.attrs,
      'data-xh-glyph': '',
      'aria-hidden': true,
      'data-state': stateAttr,
      'data-instant': instant,
    }),

    getLabelProps: () => normalize.element({
      ...parts.label.attrs,
      'data-streaming': dataAttr(streaming),
      'data-instant': settledInstant,
    }),

    getDurationProps: () => normalize.element({
      ...parts.duration.attrs,
      'data-streaming': dataAttr(streaming),
      'data-instant': settledInstant,
    }),

    getContentProps: () => normalize.element({
      ...parts.content.attrs,
      'id': ids.content,
      'role': 'region',
      'aria-labelledby': ids.trigger,
      'data-state': stateAttr,
      'data-instant': instant,
      'hidden': !open || undefined,
      // 收起动画播完之前内容还在渲染，inert 把这段窗口挡在读屏与 Tab 序之外
      'inert': !open || undefined,
    }),
  }
}
