/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 定义 types 类型契约。

import type { Tone } from '@xihan-ui/core'
import type {
  DialogServiceBadge,
  LoadingBarTranslations,
  NotificationDedupe,
  NotificationPlacement,
  NotificationPreset,
  NotificationServiceCommands,
  NotificationTranslations,
} from '@xihan-ui/headless'

/**
 * 三个服务共有的入参。
 *
 * 这一侧没有 config：全局配置沿 DOM 祖先链解析，服务的宿主容器就挂在文档里，
 * 语言、尺寸、浮层落点直接由 setXhConfig 与外层 `<xh-config>` 说了算。
 */
export interface ServiceHostOptions {
  /** 宿主容器；未提供时在浮层落点下新建一个。 */
  target?: HTMLElement
}

// —— 通知 ——

export type { NotificationCreateOptions, NotificationMessageOptions, NotificationPromiseOptions } from '@xihan-ui/headless'

export interface NotificationServiceOptions extends ServiceHostOptions {
  /** 形态预设，默认 card；轻提示传 'toast'。决定下面几项没写时的缺省值与卡片排版。 */
  preset?: NotificationPreset
  /** 默认落位：card 为 bottom-end，toast 为 bottom；单条可用 options.placement 覆盖。 */
  placement?: NotificationPlacement
  /** 每个位置最多同时留几条，超出先挤低优先级的、同级里挤最旧的：card 为 5、toast 为 3；给 Infinity 即不限。 */
  maxVisible?: number
  /** 重复怎么算，默认 'id'；给 'content' 则同一句话合并成一条并计数。 */
  dedupe?: NotificationDedupe
  /** 同一堆叠内的间距（px）：card 为 16、toast 为 12。 */
  gap?: number
  /** 单条未写 duration 时的停留毫秒：card 为 5000、toast 为 4000。 */
  duration?: number
  /** 同一位置的几条叠成一摞：card 默认不叠，toast 默认叠。 */
  stacked?: boolean
  /** 页面切到后台时暂停计时：card 默认关闭，toast 默认开启。 */
  pauseOnPageIdle?: boolean
  /** 通知的文案：堆叠区的读屏名与卡片上关闭按钮的读屏名，统一在一个桶中。 */
  translations?: Partial<NotificationTranslations>
}

export interface NotificationService extends NotificationServiceCommands {
  /** 把当下这些卡片的计时全按住。 */
  pauseAll: () => void
  resumeAll: () => void
  dispose: () => void
}

// —— 确认框 ——

/** 对话框正文：给串走 description 部件（读屏的 aria-describedby 接在它上面）。 */
export type DialogBody = string | ((body: HTMLElement) => void)

/** 动作异常保留原始原因；可见文案由 actionErrorText 提供。 */
export interface DialogActionError {
  cause: unknown
}

export interface ConfirmOptions {
  title: string
  content?: DialogBody
  /** 确认按钮语气，默认 brand；危险操作传 danger。 */
  tone?: Tone
  /** 标题旁的类型徽记。未提供时不显示徽记。 */
  badge?: DialogServiceBadge
  okText?: string
  cancelText?: string
  /** false 阻止关闭；抛错或 Promise 拒绝进入 actionError，保持打开。 */
  onOk?: () => boolean | void | Promise<unknown>
  /** 动作失败通知；通知自身失败时拒绝所属请求。 */
  onActionError?: (error: DialogActionError) => void | Promise<void>
}

/** 单按钮告知框的入参：没有取消按钮，徽记由预设档决定，其余同 confirm。 */
export type AlertOptions = Omit<ConfirmOptions, 'tone' | 'badge'>

/** 取值型弹窗的入参。正文自行拼装表单，确认时把那份值带回。 */
export interface PromptOptions<T extends object> extends Omit<ConfirmOptions, 'onOk' | 'content'> {
  /** 每次打开照它建一份可写的值；正文与 onOk 拿到的是同一个对象，调用方给的这份不会被改。 */
  initialValue: T
  /** 往正文节点里拼表单，输入变了就写回 value。每次请求只调用一次，忙闲切换不重铺。 */
  body: (body: HTMLElement, value: T) => void
  /** 落焦到哪个节点，CSS 选择器；不给时落在正文里第一个可聚焦的控件上。 */
  initialFocus?: string
  /** false 只阻止关闭；抛错或拒绝进入独立动作异常，弹窗保持打开。 */
  onOk?: (value: T) => boolean | void | Promise<unknown>
}

export interface DialogServiceOptions extends ServiceHostOptions {
  /** 确认按钮文案；未提供时取宿主所在处全局配置的 translations.dialog.ok，再退英文语言包（OK）。 */
  okText?: string
  /** 取消按钮文案；未提供时取 translations.dialog.cancel，再退英文语言包（Cancel）。 */
  cancelText?: string
  /** 动作失败时的安全提示；未提供时取 translations.dialog.actionError。 */
  actionErrorText?: string
}

export interface DialogService {
  /** 当前请求的动作异常，重试、关闭和切换请求时清空。 */
  readonly actionError: DialogActionError | null
  /** 确认走 onOk 后 resolve true；取消/Esc resolve false。 */
  confirm: (options: ConfirmOptions) => Promise<boolean>
  info: (options: AlertOptions) => Promise<void>
  success: (options: AlertOptions) => Promise<void>
  warning: (options: AlertOptions) => Promise<void>
  error: (options: AlertOptions) => Promise<void>
  /** 确认后 resolve 一份值的普通对象快照；取消 / Esc / 卸载 resolve null。 */
  prompt: <T extends object>(options: PromptOptions<T>) => Promise<T | null>
  dispose: () => void
}

// —— 顶部进度条 ——

export interface LoadingBarServiceOptions extends ServiceHostOptions {
  /** 正常收尾的语气，默认 brand。 */
  tone?: Tone
  /** error() 收尾使用的语气，默认 danger：出错的收尾要与正常收尾区分开。 */
  errorTone?: Tone
  height?: string | number
  trickle?: boolean
  trickleSpeed?: number
  startValue?: number
  fadeDuration?: number
  translations?: Partial<LoadingBarTranslations>
}

export interface LoadingBarService {
  /** 在途计数 +1；从 0 起跳即开始爬升。 */
  start: () => void
  /** 在途计数 -1（夹到 0，多调不会变负）；归零才收。 */
  finish: () => void
  /** 强制归零并以 errorTone 收。 */
  error: () => void
  /** 不管还剩几笔在途一律收掉（路由跳走时用）。 */
  finishAll: () => void
  /** 切换为确定进度：提供值时按值显示，内部爬升停止；再次 start() 回到不确定。 */
  set: (value: number) => void
  dispose: () => void
}
