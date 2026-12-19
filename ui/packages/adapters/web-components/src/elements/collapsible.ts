/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Direction, IdGenerator, RuntimeConfig, Size, Tone } from '@xihan-ui/core'
import type { ExitGate } from '@xihan-ui/core/presence'
import type { CollapsibleOpenChangeDetails, CollapsibleSchema } from '@xihan-ui/headless'
import { createCounterIdGenerator, createRuntimeConfig, createScope } from '@xihan-ui/core'
import { createExitGate } from '@xihan-ui/core/presence'
import { collapsibleAnatomy, collapsibleMachine, collapsibleMeta, connectCollapsible } from '@xihan-ui/headless'
import { BOOLEAN_CONVERTER } from '../dom/converters'
import { emitEvent } from '../dom/emit-event'
import { wcNormalize } from '../dom/normalize'
import { XhElement } from '../element-base'
import { LazyContent } from '../runtime/lazy-content'
import { MachineController } from '../runtime/machine-controller'
import { withoutHidden } from '../runtime/overlay-exit'

/**
 * `<xh-collapsible>`：Light-DOM 行为宿主，运行 collapsible 状态机并接到 root / trigger / content / indicator
 * 角色节点，收起时用内联 style.display 隐藏 content。
 *
 * @customElement xh-collapsible
 * @attr {boolean} open - 受控开合；未提供该属性即非受控
 * @attr {boolean} default-open - 非受控初始为展开
 * @attr {boolean} disabled - 禁用 trigger 切换
 * @attr {'brand'|'neutral'|'success'|'warning'|'danger'|'info'} tone - 语气
 * @attr {'sm'|'md'|'lg'} size - 尺寸
 * @attr {'ltr'|'rtl'} dir - 文字方向，写到 root 上；未提供时继承祖先
 * @attr {boolean} lazy-mount - 内容第一次展开时才挂载；内容写在 content 里的一个 `<template>` 中时首次展开才实例化
 * @attr {boolean} unmount-on-exit - 收起动画播完后卸载内容，再展开时从 `<template>` 重新克隆（没写模板时原样放回）
 * @fires open-change - open 状态变化；detail 为 `{ open: boolean }`
 * @csspart root - 披露根容器
 * @csspart header - 触发器与其同排内容所在的行，可省略
 * @csspart trigger - 触发按钮（aria-expanded / aria-controls 所在）
 * @csspart content - 可折叠内容（收起时隐藏）
 * @csspart indicator - 开合方向标记（展开时转向）
 */
export class XhCollapsibleElement extends XhElement {
  private exit: ExitGate | null = null
  private readonly idGen: IdGenerator = createCounterIdGenerator()
  private readonly collapsibleScope = createScope(null, this.idGen)
  private config: RuntimeConfig | null = null

  // 退场闸门要一份运行期配置来问减弱动效偏好；本组件不入层栈，所以只建这一样
  private ensureConfig(): void {
    // 已建过就不重建
    if (this.config)
      return
    this.config = createRuntimeConfig({ scope: this.collapsibleScope, idGenerator: this.idGen })
  }

  static override partContract = { anatomy: collapsibleAnatomy, meta: collapsibleMeta }

  static override properties = {
    open: { converter: BOOLEAN_CONVERTER },
    defaultOpen: { converter: BOOLEAN_CONVERTER, attribute: 'default-open' },
    disabled: { converter: BOOLEAN_CONVERTER },
    tone: {},
    size: {},
    // property 另起名字，避开 HTMLElement 自带的 dir 存取器
    direction: { attribute: 'dir' },
    lazyMount: { converter: BOOLEAN_CONVERTER, attribute: 'lazy-mount' },
    unmountOnExit: { converter: BOOLEAN_CONVERTER, attribute: 'unmount-on-exit' },
  }

  declare open?: boolean
  declare defaultOpen?: boolean
  declare disabled?: boolean
  declare tone?: Tone
  declare size?: Size
  declare direction?: Direction
  declare lazyMount?: boolean
  declare unmountOnExit?: boolean

  /** content 里内容的挂卸落点。 */
  private readonly lazyContent = new LazyContent()

  private readonly notify = (details: CollapsibleOpenChangeDetails): void => {
    emitEvent(this, 'open-change', details)
  }

  private readonly ctrl = new MachineController<CollapsibleSchema>(
    this,
    collapsibleMachine,
    () => this.machineProps(),
  )

  /** 机器的 props：元素上的各项声明。 */
  private machineProps(): Partial<CollapsibleSchema['props']> {
    return {
      open: this.open,
      defaultOpen: this.defaultOpen ?? false,
      disabled: this.disabled ?? false,
      tone: this.tone,
      size: this.size,
      dir: this.direction,
      lazyMount: this.lazyMount ?? false,
      unmountOnExit: this.unmountOnExit ?? false,
      onOpenChange: this.notify,
    }
  }

  /** 把机器状态接到作者的节点上：先写各部件属性，再让退场闸门接管内容区的显隐与懒挂载。 */
  protected wire(): void {
    const svc = this.ctrl.service
    const api = connectCollapsible(svc, wcNormalize)

    this.put('root', api.getRootProps())
    this.put('header', api.getHeaderProps())
    this.put('trigger', api.getTriggerProps())
    this.put('content', withoutHidden(api.getContentProps()))
    this.put('indicator', api.getIndicatorProps())

    // 收起跟着退场闸门走：hidden 与内联 display 都等退场播完才落。宿主的
    // [hidden]{display:none!important}（Tailwind preflight）压得过皮肤，hidden 跟着开合走退场就一帧都播不出来
    const content = this.getPart('content')
    this.ensureConfig()
    this.exit ??= createExitGate({
      open: api.open,
      onExitComplete: () => this.requestUpdate(),
    })
    this.exit.track(content)
    this.exit.update(api.open)
    this.setPartHidden(content, !this.exit.visible, { attribute: true })
    this.lazyContent.sync(content, api.isContentMounted(this.exit.visible))
  }
}
