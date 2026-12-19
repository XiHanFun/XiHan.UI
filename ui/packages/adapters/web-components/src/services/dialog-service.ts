/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 全局命令式确认框服务：confirm/info/success/warning/error 一次调用弹出，
// 自带标题徽记、正文与按钮行。同一时刻只挂一个对话框，后来的排队顺次弹出，
// 避开多层模态叠加。onOk 返回 Promise 时确认钮自动进入 pending 并拦住关闭，
// 失败保持打开以便重试或取消。
import type { Tone } from '@xihan-ui/core'
import type { DialogServiceBadge, DialogServiceControllerSpec, DialogServiceRequest } from '@xihan-ui/headless'
import type { XhButtonElement } from '../elements/button'
import type { XhDialogElement } from '../elements/dialog'
import type { DialogActionError, DialogBody, DialogService, DialogServiceOptions, PromptOptions } from './types'
import { ensurePortalRoot } from '@xihan-ui/core'
import { createDialogServiceController, dialogServiceBadgeTone, dialogServiceCommands, dialogServiceConfirmSpec, dialogServiceTranslations } from '@xihan-ui/headless'
import { resolveXhConfig } from '../config'
import { spinArc } from './glyph'
import { partNode } from './host'
import { defineFeedbackElements } from './register'

interface Spec extends DialogServiceControllerSpec {
  title: string
  content?: DialogBody
  tone: Tone
  /** 未给时取宿主所在处的全局配置里 dialog 那一桶的 ok，再退英文语言包。 */
  okText?: string
  cancelText?: string
  showCancel: boolean
  /** 标题旁的类型徽记（预设档用），confirm 不带。 */
  badge?: DialogServiceBadge
  onOk?: () => unknown
  onActionError?: (error: DialogActionError) => void | Promise<void>
  /** 取值型弹窗的表单：换了请求才调一次，拼进正文里专门的那一格。 */
  renderForm?: (form: HTMLElement) => void
  /** 展开后先落焦到面板里匹配这个选择器的元素。 */
  initialFocus?: string
}

/** 创建命令式对话框服务：用 xh-dialog 元素搭出对话框，命令经控制器排队，结果以 Promise 交回。 */
export function createDialogService(options: DialogServiceOptions = {}): DialogService {
  if (typeof document === 'undefined')
    throw new Error('[xh] createDialogService 需要 document；SSR 里请等到客户端再创建')

  // 没给的那几句在渲染时按宿主所在处的全局配置取语言包
  const defaults = { okText: options.okText, cancelText: options.cancelText }
  const holder = options.target ?? document.createElement('div')
  // 自建的容器才由本服务摘除；外部传入的 target 归调用方
  const release = (): void => {
    if (!options.target)
      holder.remove()
  }
  let hostFailure: { cause: unknown } | null = null
  // 先注册反馈类元素并把宿主容器挂进文档；失败不抛给调用方，记下原因后交给控制器标记失败
  try {
    defineFeedbackElements()
    // 没指定 target：自建容器挂到公共 Portal 根下
    if (!options.target)
      ensurePortalRoot(document).appendChild(holder)
    // 指定的 target 必须是当前文档里已连接的元素
    if (holder.nodeType !== 1 || holder.ownerDocument !== document || !holder.isConnected)
      throw new Error('[xh] DialogService target 必须是当前文档中已连接的元素')
  }
  catch (cause) {
    hostFailure = { cause }
  }

  const dialog = document.createElement('xh-dialog') as XhDialogElement
  // 告知类弹窗一律 alertdialog：点外面不关，得明确按一下才算读过
  dialog.dialogRole = 'alertdialog'
  dialog.modal = true

  const backdrop = partNode('div', 'backdrop')
  const positioner = partNode('div', 'positioner')
  const content = partNode('div', 'content')
  const header = partNode('div', 'header')
  // 徽记留空：那一枚字形由皮肤按 data-tone 画在伪元素上，模板不塞图形
  const indicator = partNode('div', 'indicator')
  const title = partNode('div', 'title')
  const body = partNode('div', 'body')
  const description = partNode('div', 'description')
  // 取值型弹窗的表单另占一格，不放进 description：读屏会把 description 整段当说明念，表单不该在里面
  const form = document.createElement('div')
  form.hidden = true
  /** 表单是替哪个请求拼的：只在换了请求时重铺。 */
  let formOwner: DialogServiceRequest<Spec> | null = null
  const errorMessage = document.createElement('p')
  errorMessage.setAttribute('role', 'alert')
  errorMessage.style.color = 'var(--xh-fg-danger)'
  errorMessage.hidden = true
  const footer = partNode('div', 'footer')
  const cancel = document.createElement('xh-button') as XhButtonElement
  const cancelRoot = partNode('button', 'root')
  const cancelLabel = partNode('span', 'label')
  const ok = document.createElement('xh-button') as XhButtonElement
  const okRoot = partNode('button', 'root')
  const okIndicator = partNode('span', 'indicator')
  const okLabel = partNode('span', 'label')

  header.append(indicator, title)
  body.append(description, form, errorMessage)
  cancelRoot.append(cancelLabel)
  cancel.append(cancelRoot)
  cancel.variant = 'ghost'
  okRoot.append(okIndicator, okLabel)
  ok.append(okRoot)
  ok.variant = 'solid'
  footer.append(cancel, ok)
  content.append(header, body, footer)
  positioner.append(content)
  dialog.append(backdrop, positioner)

  const controller = createDialogServiceController<Spec>({ onStateChange: () => paint() })

  // 宿主校验没失败才把对话框元素挂进容器；挂不上就记下原因并释放自建容器
  if (!hostFailure) {
    try {
      holder.appendChild(dialog)
    }
    catch (cause) {
      hostFailure = { cause }
      release()
    }
  }
  // 按控制器当前请求把标题、徽记、正文、表单与按钮画到元素上
  function paintContent(): void {
    const serviceState = controller.state
    const spec = serviceState.current?.spec
    // 当前没有请求：不画
    if (!spec)
      return
    title.textContent = spec.title
    indicator.hidden = spec.badge == null
    // 有徽记：写语气；没有则撤掉语气
    if (spec.badge)
      indicator.setAttribute('data-tone', dialogServiceBadgeTone(spec.badge))
    else
      indicator.removeAttribute('data-tone')
    // 串走 description 部件（读屏的 aria-describedby 接在它上面），
    // 渲染函数拿到正文节点自己往里写
    // 正文是渲染函数：清空后交给它自己往里写；否则当文本
    if (typeof spec.content === 'function') {
      description.replaceChildren()
      spec.content(description)
    }
    else {
      description.textContent = spec.content ?? ''
    }
    // 表单只在换了请求时铺一次：忙闲切换与一次不放行都会走到这里重画按钮，
    // 每次都重铺的话输到一半的内容就被清掉了
    const request = serviceState.current
    // 换了请求才重铺表单
    if (request !== formOwner) {
      formOwner = request
      form.replaceChildren()
      form.hidden = !spec.renderForm
      spec.renderForm?.(form)
    }
    dialog.initialFocus = spec.initialFocus
    const text = dialogServiceTranslations(resolveXhConfig(dialog).translations?.dialog)
    const okText = spec.okText ?? text.ok
    cancel.hidden = !spec.showCancel
    cancel.disabled = serviceState.busy
    cancelLabel.textContent = spec.cancelText ?? text.cancel
    ok.tone = spec.tone
    ok.loading = serviceState.busy
    okIndicator.replaceChildren(...(serviceState.busy ? [spinArc()] : []))
    okLabel.textContent = serviceState.busy ? `${okText}…` : okText
    errorMessage.hidden = serviceState.actionError === null
    errorMessage.textContent = serviceState.actionError ? options.actionErrorText ?? text.actionError : ''
    // 忙的时候 Esc 也拦住：正在提交的那一下不该被一个按键撤销
    dialog.closeOnEscape = !serviceState.busy
  }

  // 渲染出错时交给控制器结清
  function failHost(cause: unknown): void {
    controller.fail(cause)
  }

  let exitRequest: DialogServiceRequest<Spec> | null = null
  let exitListener: (() => void) | null = null
  // 退场请求变了：换掉退场完成的一次性监听，完成后通知控制器收尾
  function syncExitListener(): void {
    const request = controller.state.exiting
    // 退场请求没变：不动
    if (request === exitRequest)
      return
    // 摘掉上一份监听
    if (exitListener)
      dialog.removeEventListener('exit-complete', exitListener)
    exitRequest = request
    exitListener = request ? () => void controller.finishExit(request) : null
    // 有退场请求才装新的
    if (exitListener)
      dialog.addEventListener('exit-complete', exitListener, { once: true })
  }

  // 画一帧：内容、退场监听与开合状态；出错交给 failHost
  function paint(): void {
    try {
      paintContent()
      syncExitListener()
      dialog.open = controller.state.open
    }
    catch (cause) {
      failHost(cause)
    }
  }
  // 宿主校验失败：把原因交给控制器
  if (hostFailure)
    controller.fail(hostFailure.cause)

  // 元素侧的关闭（Esc 等）从这里回来：未定的一律按取消结
  const onOpenChange = (event: Event): void => {
    const detail = (event as CustomEvent<{ open: boolean }>).detail
    // 打开时不用处理；收起（Esc 等）时未定的请求按取消结算
    if (detail?.open)
      return
    controller.close(false)
  }
  dialog.addEventListener('open-change', onOpenChange)

  // 取消钮：提交中不响应，否则按取消结算
  const onCancel = (): void => {
    if (!controller.state.busy)
      controller.close(false)
  }
  const onOk = (): void => {
    void controller.confirmCurrent()
  }
  cancelRoot.addEventListener('click', onCancel)
  okRoot.addEventListener('click', onOk)

  return {
    // 确认动作失败时的错误；没出错为空
    get actionError() { return controller.state.actionError },
    ...dialogServiceCommands(controller, defaults),
    prompt: <T extends object>(opts: PromptOptions<T>): Promise<T | null> => {
      // 正文与 onOk 拿的是同一份可写的值：表单里改了什么，确认时就读到什么
      const value = { ...opts.initialValue } as T
      // 取消按钮、语气与按钮文案的缺省同 confirm；onOk 换成带上这份值的那一个
      return controller.request({
        ...dialogServiceConfirmSpec({ title: opts.title, tone: opts.tone, badge: opts.badge, okText: opts.okText, cancelText: opts.cancelText, onActionError: opts.onActionError }, defaults),
        initialFocus: opts.initialFocus,
        renderForm: host => opts.body(host, value),
        onOk: opts.onOk ? () => opts.onOk!(value) : undefined,
      }).then(ok => (ok ? { ...value } : null))
    },
    // 销毁：停掉控制器，摘掉监听，移除元素，释放自建容器
    dispose: () => {
      controller.dispose()
      dialog.removeEventListener('open-change', onOpenChange)
      // 退场监听还在就摘掉
      if (exitListener)
        dialog.removeEventListener('exit-complete', exitListener)
      cancelRoot.removeEventListener('click', onCancel)
      okRoot.removeEventListener('click', onOk)
      dialog.remove()
      release()
    },
  }
}
