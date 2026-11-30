/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 导出 form reset 模块的公共接口。

import type { Disposable } from '../../kernel'
import type { MachineSchema, Service } from '../../machine/types'
import { isDocument, isElement, isHTMLElement, isShadowRoot } from '../../kernel'
import { FORM_RESET_EVENT } from '../../machine/form-reset'

export interface FormResetBridgeOptions {
  /** 组件在文档里的锚点，每次用时现取：重渲会换掉它。 */
  readonly getNode: () => Node | null | undefined
  /** 显式 form 属性；缺省沿祖先查找，给定但不存在时不关联任何表单。 */
  readonly getFormId?: () => string | undefined
  /** 所属表单被重置、且重置的默认行为没被拦下时回调。 */
  readonly onReset: () => void
}

const INERT: Disposable = { disposed: true, dispose: () => {} }

function elementOf(node: Node | null | undefined): Element | null {
  if (!node)
    return null
  return isElement(node) ? node : node.parentElement
}

/**
 * 监听组件所属表单的重置，翻成一次回调。
 *
 * 监听挂在锚点的 root node 上而不是那个 form 上：form 会被条件渲染换掉、组件也会被搬走，
 * 挂在 form 身上的监听器随之指错人；root node 在组件挂载期间不变，归属在事件那一刻现算。
 * 从锚点取 root 而不是从 scope 取：多数组件的 scope 以 null 建，getRootNode 会兜底回全局 document，
 * 组件长在影子树里时就监听在了一个永远收不到那条事件的节点上。
 */
export function createFormResetBridge(options: FormResetBridgeOptions): Disposable {
  const root = elementOf(options.getNode())?.getRootNode?.()
  if (!root || !(isDocument(root) || isShadowRoot(root)))
    return INERT
  const target = root as Document | ShadowRoot

  const handler = (event: Event): void => {
    const form = event.target
    if (!isHTMLElement(form) || form.localName !== 'form')
      return
    const node = elementOf(options.getNode())
    const formId = options.getFormId?.()
    // 显式归属优先；空 ID、失效 ID 不回退祖先。按 root 查找，与原生 form 属性同域。
    // 缺省仍比对 closest 而不是 contains，外层重置不误伤嵌套表单里的组件。
    const owner = formId === undefined ? node?.closest('form') : target.getElementById(formId)
    if (!isHTMLElement(owner) || owner.localName !== 'form' || owner !== form)
      return
    // 同步读：会拦重置的那一方挂在 form 元素自己身上（目标期），必定早于这里的冒泡期监听。
    // 拦下的重置里作者自己的原生控件也没还原，组件单方面还原会拼出半份默认值
    if (event.defaultPrevented)
      return
    options.onReset()
  }

  target.addEventListener('reset', handler)
  let disposed = false
  return {
    get disposed() {
      return disposed
    },
    dispose: () => {
      if (disposed)
        return
      disposed = true
      target.removeEventListener('reset', handler)
    },
  }
}

/**
 * 把宿主表单的重置转成状态机的 FORM.RESET：表单 id 读机器的 form prop，机器已启动才发。
 * 机器可能重建（自定义元素重连），所以经 getService 现取；锚点经 getNode 现取（重渲会替换它）。
 * 机器声不声明表单重置由调用方先判（declaresFormReset），没声明的不必架桥。
 */
export function createServiceFormResetBridge<T extends MachineSchema>(getService: () => Service<T>, getNode: () => Node | null): Disposable {
  return createFormResetBridge({
    getNode,
    getFormId: () => getService().prop('form') as string | undefined,
    onReset: () => {
      const service = getService()
      if (service.getStatus() === 'Started')
        service.send({ type: FORM_RESET_EVENT } as T['event'])
    },
  })
}
