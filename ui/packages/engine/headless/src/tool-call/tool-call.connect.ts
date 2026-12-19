/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { NormalizeProps, PropTypes, Service, Tone } from '@xihan-ui/core'
import type { ToolCallApi, ToolCallPhase, ToolCallProps, ToolCallSchema, ToolCallTranslations } from './tool-call.types'
import { dataAttr } from '@xihan-ui/core'
import { TOOL_CALL_EN_US } from '../locale/en-US'
import { disabledByFieldset } from '../shared/dom/fieldset-disabled'
import { pressHandlers } from '../shared/press'
import { resolveTranslations } from '../shared/translations'
import { toolCallAnatomy } from './tool-call.anatomy'
import { isToolCallErrored, isToolCallRunning, isToolCallSettled, toolCallDuration } from './tool-call.types'

const parts = toolCallAnatomy.build()

/** 阶段对应的兜底播报文案。 */
export function toolCallStatusText(phase: ToolCallPhase, translations?: Partial<ToolCallTranslations>): string {
  const text = resolveTranslations(TOOL_CALL_EN_US, translations)
  // 按阶段取播报文案，input-available 与其余落到缺省那一句
  switch (phase) {
    case 'input-streaming':
      return text.inputStreaming
    case 'awaiting-approval':
      return text.awaitingApproval
    case 'output-available':
      return text.outputAvailable
    case 'output-error':
      return text.outputError
    default:
      return text.inputAvailable
  }
}

/** 状态 chip 的语气：落定的阶段各有一族颜色，在跑的阶段不带语气。 */
function statusTone(phase: ToolCallPhase): Tone | undefined {
  // 等审批 warning、有结果 success、出错 danger，其余阶段返回 undefined
  if (phase === 'awaiting-approval')
    return 'warning'
  if (phase === 'output-available')
    return 'success'
  if (phase === 'output-error')
    return 'danger'
  return undefined
}

/**
 * 把工具调用机器的状态投影成 api：先算开合、禁用、阶段等派生值，再逐部件产出属性。
 * 视图属性走第二参而不是机器 props：Web Components 侧按机器名给全局文案分桶，
 * 而本族两个组件共用一台机器，走机器 props 的话文案会全取到 tool-call 那一格。
 */
export function connectToolCall<T extends PropTypes>(
  service: Service<ToolCallSchema>,
  props: ToolCallProps,
  normalize: NormalizeProps<T>,
): ToolCallApi<T> {
  const { state, prop, send, scope, context } = service
  // 展开态就是状态路径以 .expanded 结尾（auto 与 held 两个分支都算）
  const open = state.get().endsWith('.expanded')
  const disabled = !!prop('disabled')
  // 只因原生 fieldset 而禁用时，里面的原生控件已由浏览器停用，不另写 disabled
  const nativeDisabled = disabled && !disabledByFieldset(prop)
  // 按压通道：真源在机器 context，跟踪器只把 Space / Enter 与触屏按住翻成事件；指针按住由 :active 表出
  const pressed = context.get('pressed')
  const press = pressHandlers(service)
  const phase = props.phase ?? 'input-available'
  const running = isToolCallRunning(phase)
  const settled = isToolCallSettled(phase)
  const errored = isToolCallErrored(phase)
  const ids = scope.ids('tool-call', 'trigger', 'content', 'error')
  const stateAttr = open ? 'open' : 'closed'
  // 挂载后没开合过：首帧就在的展开 / 收起直接呈现
  const instant = dataAttr(!context.get('moved'))

  // 命令式开合：已是目标状态就不发事件
  const setOpen = (next: boolean): void => {
    if (next !== open)
      send({ type: next ? 'OPEN' : 'CLOSE' })
  }

  return {
    open,
    phase,
    running,
    settled,
    errored,
    disabled,
    statusText: toolCallStatusText(phase, props.translations),
    // 两个时刻都由宿主给：连接层是渲染期纯函数，不读时钟也不起定时器
    durationMs: toolCallDuration(props.startTime, props.endTime),
    setOpen,

    // 不发 aria-busy：它会压住同一棵子树内播报区的播报，而全族只认会话级的那一个活区。
    // 根上的 data-state 是开合：阶段与开合是两条正交的轴，一个属性只装得下一条，
    // 展开与否是折叠件根上通用的那一条，阶段落在下面各部件的 data-state 上
    getRootProps: () => normalize.element({
      ...parts.root.attrs,
      // 审批面的高度补间按 id 找到根
      'id': scope.partId('tool-call', 'root'),
      'data-state': stateAttr,
      'data-variant': props.variant ?? 'outline',
      'data-tone': props.tone,
      'data-size': props.size,
      'data-disabled': dataAttr(disabled),
      'data-loading': dataAttr(running),
      // 判定落定与出错两位布尔：阶段被开合占了 data-state，选中「已经跑完」与
      // 「跑完但出错」这两件事需要能直接落在根上
      'data-settled': dataAttr(settled),
      'data-error': dataAttr(errored),
    }),

    // 开关是铺满一行的 disclosure trigger：接 Action Control 的 disclosure-trigger 档，ghost 形态、
    // 按下只换面不缩放；承载面的阶梯由根按 variant 经 host 槽下发；档位随 size 走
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
      // 出错时才把错误文本挂进描述链：无条件挂会指向一个作者根本没渲的节点
      'aria-describedby': phase === 'output-error' ? ids.error : undefined,
      // 单体控件用原生 disabled，只留 data-disabled 的话禁用态只是样式
      'disabled': nativeDisabled || undefined,
      'data-state': stateAttr,
      'data-disabled': dataAttr(disabled),
      // Space / Enter 与触屏按住投影 data-pressed，家族的按下面同时认它与指针 :active（disclosure-trigger 只换面）；
      // 与开合、阶段互相独立：运行中 trigger 照常可点，按压面同样照有
      'data-pressed': dataAttr(pressed),
      'onKeyDown': press.onKeyDown,
      'onKeyUp': press.onKeyUp,
      'onBlur': press.onBlur,
      'onPointerDown': press.onPointerDown,
      'onPointerUp': press.onPointerUp,
      'onPointerCancel': press.onPointerCancel,
      // 点击切换开合；禁用时忽略
      'onClick': () => {
        if (!disabled)
          send({ type: 'TOGGLE' })
      },
    }),

    // 纯视觉，不进可访问名
    getIndicatorProps: () => normalize.element({
      ...parts.indicator.attrs,
      'data-xh-glyph': '',
      'aria-hidden': true,
      'data-state': stateAttr,
      'data-instant': instant,
    }),

    // name 与 status 排在 trigger 之内，自然计入它的可访问名（「搜索，已完成」），
    // 各自都不另开活区
    getLabelProps: () => normalize.element({
      ...parts.label.attrs,
      'data-state': phase,
    }),

    // 一行参数摘要，排在工具名之后：详情收起时也看得见这次查的是什么
    getSummaryProps: () => normalize.element({
      ...parts.summary.attrs,
      'data-state': phase,
    }),

    // 落定的三档收成状态 chip，语气随阶段：等审批 warning、有结果 success、出错 danger；在跑的两档不带语气
    getStatusProps: () => normalize.element({
      ...parts.status.attrs,
      'data-state': phase,
      'data-tone': statusTone(phase),
    }),

    // 秒数由宿主现场代入 ranFor 模板串，这一格只负责排版与阶段
    getDurationProps: () => normalize.element({
      ...parts.duration.attrs,
      'data-state': phase,
      'data-loading': dataAttr(running),
    }),

    // 常驻在 trigger 与 content 之间：审批闸门不该被折叠藏起来
    getApprovalProps: () => normalize.element({
      ...parts.approval.attrs,
      'data-state': phase,
      'hidden': phase !== 'awaiting-approval' || undefined,
    }),

    getContentProps: () => normalize.element({
      ...parts.content.attrs,
      'id': ids.content,
      'role': 'region',
      'aria-labelledby': ids.trigger,
      'data-state': stateAttr,
      'data-instant': instant,
      'hidden': !open || undefined,
      // 收起动画播完之前 content 还在渲染，此时 hidden 已被皮肤的 display 盖掉，
      // 靠 inert 把这一段窗口里的内容挡在读屏与 Tab 序之外
      'inert': !open || undefined,
    }),

    getInputProps: () => normalize.element({
      ...parts.input.attrs,
      'data-state': phase,
    }),

    getOutputProps: () => normalize.element({
      ...parts.output.attrs,
      'data-state': phase,
    }),

    // 流被中止时未拿到结果的工具会被收尾成出错态且不带错误文本，这一格要容忍空内容
    getErrorProps: () => normalize.element({
      ...parts.error.attrs,
      'id': ids.error,
      'data-state': phase,
    }),
  }
}
