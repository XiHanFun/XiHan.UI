/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 dialog service.controller 相关实现。

import type { Tone } from '@xihan-ui/core'
import type { DialogTranslations } from './dialog.types'
import { DIALOG_EN_US } from '../locale/en-US'
import { resolveTranslations } from '../shared/translations'

/** 命令式告知框标题旁的语义徽记。 */
export type DialogServiceBadge = 'info' | 'success' | 'warning' | 'error'

/** 徽记的 error 语义在视觉语气轴上统一命名为 danger。 */
export function dialogServiceBadgeTone(badge: DialogServiceBadge): Tone {
  return badge === 'error' ? 'danger' : badge
}

/**
 * 服务里的按钮与报错文字：服务自己的配置里 dialog 那一桶垫在英文语言包之上。
 * 调用时显式给的 okText / cancelText / actionErrorText 由适配器再压在它上面。
 */
export function dialogServiceTranslations(overrides: Partial<DialogTranslations> | undefined): DialogTranslations {
  return resolveTranslations(DIALOG_EN_US, overrides)
}

/** 命令式对话框动作异常；保留原始原因，展示文案由适配器决定。 */
export interface DialogServiceActionError {
  cause: unknown
}

/** 核心只读取动作端口；标题、正文与框架节点等渲染数据由泛型原样携带。 */
export interface DialogServiceControllerSpec {
  onOk?: () => unknown
  onActionError?: (error: DialogServiceActionError) => void | Promise<void>
}

/** 一次请求的稳定身份。退出完成必须带回这份身份，迟到通知才不会串到下一项。 */
export interface DialogServiceRequest<TSpec> {
  readonly spec: TSpec
}

export interface DialogServiceControllerState<TSpec> {
  readonly current: DialogServiceRequest<TSpec> | null
  readonly exiting: DialogServiceRequest<TSpec> | null
  readonly open: boolean
  readonly busy: boolean
  readonly actionError: DialogServiceActionError | null
  readonly failure: { readonly cause: unknown } | null
}

export interface DialogServiceControllerOptions<TSpec> {
  /** 状态快照变化后通知宿主；DOM 与框架更新全部留在这个端口之外。 */
  onStateChange?: (state: DialogServiceControllerState<TSpec>) => void
}

export interface DialogServiceController<TSpec> {
  readonly state: DialogServiceControllerState<TSpec>
  /** 排队一次请求；Promise 在确认/取消当刻结算，不等待退场。 */
  request: (spec: TSpec) => Promise<boolean>
  /** 确认当前请求；动作返回 false 时保持打开，异常进入 actionError。 */
  confirmCurrent: () => Promise<void>
  /** 结算当前请求并开始退场。 */
  close: (accepted: boolean) => void
  /** 只完成给定请求的退场；返回是否真正推进了队列。 */
  finishExit: (request: DialogServiceRequest<TSpec> | null) => boolean
  /** 宿主失败：拒绝当前及排队请求，后续请求继续拒绝同一原因。 */
  fail: (cause: unknown) => void
  /** 卸载：当前及排队请求全部按取消结算。 */
  dispose: () => void
}

interface RequestEntry<TSpec> extends DialogServiceRequest<TSpec> {
  resolve: (accepted: boolean) => void
  reject: (cause: unknown) => void
  settled: boolean
  attempt: number
}

/**
 * 命令式 DialogService 的框架无关控制器。
 *
 * 队列、结算、退出身份、动作 attempt 与失败清场只在这里存在；适配器仅渲染 state，
 * 并在真实退出完成时把捕获的 request 身份交回 finishExit。
 */
export function createDialogServiceController<TSpec extends DialogServiceControllerSpec>(
  options: DialogServiceControllerOptions<TSpec> = {},
): DialogServiceController<TSpec> {
  const queue: RequestEntry<TSpec>[] = []
  let current: RequestEntry<TSpec> | null = null
  let exiting: RequestEntry<TSpec> | null = null
  let open = false
  let busy = false
  let actionError: DialogServiceActionError | null = null
  let failure: { cause: unknown } | null = null
  let disposed = false
  let state = snapshot()

  function snapshot(): DialogServiceControllerState<TSpec> {
    return { current, exiting, open, busy, actionError, failure }
  }

  function notify(): void {
    state = snapshot()
    options.onStateChange?.(state)
  }

  function next(): boolean {
    if (disposed || failure || current || queue.length === 0)
      return false
    current = queue.shift()!
    actionError = null
    busy = false
    open = true
    notify()
    return true
  }

  function settle(request: RequestEntry<TSpec>, accepted: boolean): boolean {
    if (request.settled)
      return false
    request.settled = true
    actionError = null
    request.resolve(accepted)
    return true
  }

  function reject(request: RequestEntry<TSpec>, cause: unknown): boolean {
    if (request.settled)
      return false
    request.settled = true
    actionError = null
    request.reject(cause)
    return true
  }

  function beginExit(request: RequestEntry<TSpec>): void {
    if (disposed || failure || current !== request)
      return
    exiting = request
    open = false
    notify()
  }

  function isAttemptActive(request: RequestEntry<TSpec>, attempt: number): boolean {
    return !disposed && !failure && current === request && !request.settled && request.attempt === attempt
  }

  const controller: DialogServiceController<TSpec> = {
    get state() {
      return state
    },
    request(spec) {
      if (failure)
        return Promise.reject(failure.cause)
      if (disposed)
        return Promise.reject(new Error('dialog 服务已卸载'))
      return new Promise<boolean>((resolve, rejectPromise) => {
        queue.push({ spec, resolve, reject: rejectPromise, settled: false, attempt: 0 })
        next()
      })
    },
    async confirmCurrent() {
      const request = current
      if (!request || request.settled || busy || disposed || failure)
        return
      const attempt = ++request.attempt
      actionError = null
      if (request.spec.onOk) {
        busy = true
        notify()
        if (!isAttemptActive(request, attempt))
          return
        try {
          const verdict = await request.spec.onOk()
          if (!isAttemptActive(request, attempt))
            return
          if (verdict === false) {
            busy = false
            notify()
            return
          }
        }
        catch (cause) {
          if (!isAttemptActive(request, attempt))
            return
          busy = false
          const error = { cause }
          actionError = error
          notify()
          if (!isAttemptActive(request, attempt))
            return
          try {
            await request.spec.onActionError?.(error)
          }
          catch (notificationCause) {
            if (isAttemptActive(request, attempt)) {
              reject(request, notificationCause)
              beginExit(request)
            }
          }
          return
        }
        busy = false
        notify()
      }
      if (isAttemptActive(request, attempt)) {
        settle(request, true)
        beginExit(request)
      }
    },
    close(accepted) {
      const request = current
      if (!request || disposed || failure)
        return
      settle(request, accepted)
      beginExit(request)
    },
    finishExit(request) {
      if (!request || disposed || failure || current !== request || exiting !== request || open)
        return false
      exiting = null
      current = null
      busy = false
      if (!next())
        notify()
      return true
    },
    fail(cause) {
      if (disposed || failure)
        return
      failure = { cause }
      const pending = current ? [current, ...queue.splice(0)] : queue.splice(0)
      for (const request of pending)
        reject(request, cause)
      current = null
      exiting = null
      actionError = null
      open = false
      busy = false
      notify()
    },
    dispose() {
      if (disposed)
        return
      disposed = true
      const pending = current ? [current, ...queue.splice(0)] : queue.splice(0)
      for (const request of pending)
        settle(request, false)
      current = null
      exiting = null
      actionError = null
      open = false
      busy = false
      notify()
    },
  }

  return controller
}

/** confirm 与告知框共有的入参。文字与正文的类型由适配器决定：Vue 收 ref 与渲染函数，Web Components 收正文回调。 */
export interface DialogServiceConfirmInput<Text, Body> {
  title: string
  content?: Body
  /** 确认按钮语气，缺省 brand；危险操作传 danger。 */
  tone?: Tone
  /** 标题旁的类型徽记，缺省不显示。 */
  badge?: DialogServiceBadge
  okText?: Text
  cancelText?: Text
  onOk?: () => unknown
  onActionError?: DialogServiceControllerSpec['onActionError']
}

/** 单按钮告知框的入参：没有取消按钮，徽记由预设档决定。 */
export type DialogServiceAlertInput<Text, Body> = Omit<DialogServiceConfirmInput<Text, Body>, 'tone' | 'badge'>

/** confirm 与告知框交给控制器的那一份；showCancel 区分两者。 */
export interface DialogServiceConfirmSpec<Text, Body> extends DialogServiceControllerSpec {
  title: string
  content?: Body
  tone: Tone
  okText?: Text
  cancelText?: Text
  showCancel: boolean
  badge?: DialogServiceBadge
}

/** 服务建立时给的按钮文案；调用时显式给的压在它上面。 */
export interface DialogServiceTextDefaults<Text> {
  okText?: Text
  cancelText?: Text
}

/**
 * 带取消按钮的那一份请求：语气缺省 brand，按钮文案没给就取服务的。
 * prompt 在它上面再叠正文与取值。
 */
export function dialogServiceConfirmSpec<Text, Body>(
  options: DialogServiceConfirmInput<Text, Body>,
  defaults: DialogServiceTextDefaults<Text>,
): DialogServiceConfirmSpec<Text, Body> {
  return {
    title: options.title,
    content: options.content,
    tone: options.tone ?? 'brand',
    okText: options.okText ?? defaults.okText,
    cancelText: options.cancelText ?? defaults.cancelText,
    showCancel: true,
    badge: options.badge,
    onOk: options.onOk,
    onActionError: options.onActionError,
  }
}

export interface DialogServiceCommands<Text, Body> {
  /** 确认经 onOk 后 resolve true；取消 / Esc resolve false。 */
  confirm: (options: DialogServiceConfirmInput<Text, Body>) => Promise<boolean>
  info: (options: DialogServiceAlertInput<Text, Body>) => Promise<void>
  success: (options: DialogServiceAlertInput<Text, Body>) => Promise<void>
  warning: (options: DialogServiceAlertInput<Text, Body>) => Promise<void>
  error: (options: DialogServiceAlertInput<Text, Body>) => Promise<void>
}

/**
 * 确认框服务的命令面：confirm 与四个单按钮告知框（徽记的 error 语义对应 danger 语气）。
 * TSpec 是适配器自己的请求形状，可以多带正文渲染需要的字段；这里只填两者共有的那几项。
 */
export function dialogServiceCommands<Text, Body, TSpec extends DialogServiceControllerSpec>(
  controller: DialogServiceController<TSpec>,
  defaults: DialogServiceTextDefaults<Text>,
): DialogServiceCommands<Text, Body> {
  const request = (spec: DialogServiceConfirmSpec<Text, Body>): Promise<boolean> => controller.request(spec as unknown as TSpec)
  const alert = (badge: DialogServiceBadge) => async (options: DialogServiceAlertInput<Text, Body>): Promise<void> => {
    await request({
      title: options.title,
      content: options.content,
      tone: dialogServiceBadgeTone(badge),
      okText: options.okText ?? defaults.okText,
      cancelText: defaults.cancelText,
      showCancel: false,
      badge,
      onOk: options.onOk,
      onActionError: options.onActionError,
    })
  }
  return {
    confirm: options => request(dialogServiceConfirmSpec(options, defaults)),
    info: alert('info'),
    success: alert('success'),
    warning: alert('warning'),
    error: alert('error'),
  }
}
