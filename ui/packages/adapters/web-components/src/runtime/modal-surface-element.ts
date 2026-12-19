/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 对话框与抽屉共用的模态面骨架：两者在 headless 跑同一台机器（抽屉在它上面多了贴边与改尺），
// 确认事务、浮层与退场闸门、视口租约、引用注入与离场收尾都一样。各自的属性声明、CEM 文档
// 与铺哪些部件留在元素自己身上，这里只差三样由子类给：机器、connect 与交给机器的 props。

import type { IdGenerator, MachineConfig, Service } from '@xihan-ui/core'
import type { DialogActionIntents, DialogConfirmErrorDetails, DialogSchema, DrawerSchema } from '@xihan-ui/headless'
import { createCounterIdGenerator, createScope } from '@xihan-ui/core'
import { emitEvent } from '../dom/emit-event'
import { createNamingContentWatch } from '../dom/naming-watch'
import { LazyContent } from './lazy-content'
import { MachineController } from './machine-controller'
import { OverlayController } from './overlay-controller'
import { XhPortalHostElement } from './portal-host'

/** 骨架只读 connect 产出里的这一项：内容此刻该不该挂着。 */
export interface ModalSurfaceApi {
  isContentMounted: (visible: boolean) => boolean
}

export abstract class XhModalSurfaceElement<S extends DialogSchema | DrawerSchema, Api extends ModalSurfaceApi> extends XhPortalHostElement {
  /**
   * 确定钮的异步门：返回 thenable 即挂起，等兑现才收起、确定钮转圈；拒绝留在原地并发 confirm-error。
   * confirm 事件照常触发，仅作通知。
   */
  declare confirmAction?: () => void | PromiseLike<unknown>

  /** 交给机器的 props；挂起期间的 Escape 与层外交互拦截由子类照 pendingState 写进来。 */
  protected abstract machineProps(): Partial<S['props']>
  /** 用这台机器的 connect 产出这一帧的部件属性。 */
  protected abstract connectSurface(service: Service<S>, intents: DialogActionIntents): Api
  /** 把这一帧的属性铺到各个部件上；content 要在这里铺，退场探测器才读得到它的 data-state。 */
  protected abstract wireParts(api: Api): void
  /**
   * 派发 confirm-error。写在元素自己身上：清单补全脚本按元素源码里的 emitEvent<类型> 给事件标 detail 类型，
   * 对话框与抽屉的类型名各是各的。
   */
  protected abstract emitConfirmError(error: DialogConfirmErrorDetails): void

  /** 局部抽屉以作者容器为坐标系，不领视口租约。对话框没有这一档。 */
  protected isContained(): boolean {
    return false
  }

  /** 异步确认进行中；Escape 与层外交互此时不收起。 */
  protected pendingState = false
  /** 最近一次确认动作的错误。 */
  private actionErrorState: DialogConfirmErrorDetails | null = null

  /** 确认动作是否正在进行。 */
  get pending(): boolean {
    return this.pendingState
  }

  /** 最近一次确认失败的详情，没有则为 null。 */
  get actionError(): DialogConfirmErrorDetails | null {
    return this.actionErrorState
  }

  /** 汇出对话框动作意图：确认、取消，以及进行中与失败状态的读写。 */
  private actionIntents(): DialogActionIntents {
    return {
      onConfirm: () => {
        emitEvent(this, 'confirm')
        return this.confirmAction?.()
      },
      onConfirmError: details => this.emitConfirmError(details),
      onCancelPress: () => {
        emitEvent(this, 'cancel-press')
      },
      pending: this.pendingState,
      onPendingChange: (next) => {
        this.pendingState = next
        this.requestUpdate()
      },
      actionError: this.actionErrorState,
      onActionErrorChange: (next) => {
        this.actionErrorState = next
        this.requestUpdate()
      },
    }
  }

  private readonly idGen: IdGenerator = createCounterIdGenerator()
  // 运行时环境必须始终取宿主当前所属 Document：iframe 创建或 adopt 之后不能继续用构造时的全局 realm。
  private readonly surfaceScope = createScope(() => this, this.idGen)
  protected contentNode: HTMLElement | null = null
  protected backdropNode: HTMLElement | null = null
  private readonly lazyContent = new LazyContent({ stash: false })
  private readonly portal: ReturnType<XhPortalHostElement['createPortalLeaseController']>

  /** 配置、消隐层与退场闸门：收起从跟着 open 走改成跟着 presence 走，退场动画播完才真收。 */
  private readonly overlay = new OverlayController(this, {
    scope: this.surfaceScope,
    idGenerator: this.idGen,
    layer: () => ({
      kind: 'modal',
      node: () => this.contentNode,
      branches: () => [],
      isModal: () => this.machineProps().modal ?? true,
      surfaces: () => [this.backdropNode].filter(Boolean) as Element[],
    }),
    // 不靠落位藏面板：焦点陷阱与滚动锁所在的浮层按需块到了才露出内容
    awaitOverlayKit: true,
  })

  protected readonly ctrl: MachineController<S>

  /**
   * @param machine 这台面跑的机器
   * @param name 视口租约的名字，出现在诊断里
   */
  constructor(machine: MachineConfig<S>, name: string) {
    super()
    this.portal = this.createPortalLeaseController({
      name,
      config: () => this.overlay.currentConfig,
      source: () => this,
      roots: () => {
        const positioner = this.getPart('positioner')
        return this.backdropNode && positioner ? [this.backdropNode, positioner] : []
      },
      onChange: () => this.requestUpdate(),
    })
    this.ctrl = new MachineController<S>(
      this,
      machine,
      () => this.machineProps(),
      { scope: this.surfaceScope, onBuilt: svc => this.injectRefs(svc) },
    )
  }

  /** 浮层搬到落点后的根，也算本宿主的角色根。 */
  protected override externalPartRoots(): readonly HTMLElement[] {
    return this.portal.roots
  }

  // onBuilt 在 ctrl 构造期就跑，service 由参数传入。
  private injectRefs(svc: Service<S>): void {
    this.overlay.inject(svc.refs, svc.state.get() === 'open')
    svc.refs.set('getContentEl', () => this.contentNode)
    svc.refs.set('getTriggerEl', () => this.getPart('trigger'))
    svc.refs.set('branches', () => [])
  }

  /** 说明部件的内容从无到有、从有到无时重新接线：读不出一句话的说明不进 content 的描述链。 */
  private readonly descriptionWatch = createNamingContentWatch(() => this.requestUpdate())

  /** 接线：铺各部件；再按退场闸门决定可见性，同步 Portal 与懒挂载内容。 */
  protected wire(): void {
    this.descriptionWatch.watch(this.getPart('description'))
    const svc = this.ctrl.service
    const api = this.connectSurface(svc, this.actionIntents())
    const open = svc.state.get() === 'open'

    this.contentNode = this.getPart('content')
    this.backdropNode = this.getPart('backdrop')

    this.wireParts(api)

    // 退场动画播完之前先别收：presence 读 content 的 animationName 决定要不要多留一会儿。
    // 必须排在铺 content 之后——data-state 得先落进 DOM，探测器才读得到退场那支动画
    const exit = this.overlay.ensureExit(open)
    const modal = this.machineProps().modal ?? true
    exit.track(this.contentNode, modal ? this.backdropNode : null)
    exit.update(open)
    const visible = exit.visible

    const positioner = this.getPart('positioner')
    // 非模态与局部抽屉不领取视口租约：前者继续原位、遮罩维持隐藏，后者以作者容器为坐标系；
    // 缺一个根时共享控制器保持既有 Light-DOM 结构
    this.portal.sync(modal && !this.isContained() && (open || visible))

    // 收起用内联 display，优先级高于样式表对 [hidden] 的覆盖
    if (positioner)
      this.setPartHidden(positioner, !visible)
    if (this.backdropNode)
      this.setPartHidden(this.backdropNode, !visible || !modal)
    // positioner 不是必需部件，content 自己也要收起
    this.setPartHidden(this.contentNode, !visible, { attribute: true })

    // 写在 content 里 <template> 中的内容按 headless 的判定克隆或撤走；新挂上的部件由部件观察器补一轮 wire 接上属性
    this.lazyContent.sync(this.contentNode, api.isContentMounted(visible))
  }

  /** 断开：结清退场并拆 Portal；机器已收起时才强收内容。 */
  override disconnectedCallback(): void {
    this.descriptionWatch.disconnect()
    super.disconnectedCallback()
    // 退场没播完就离场：立刻结清并把子树收起，否则作者的节点会带着已被撤掉的 data-state 留在页面上。
    // 只在机器已经收起时才强收——元素被移动（remove 后立刻 append）时展开态不该被打断
    this.overlay.dispose()
    this.portal.dispose()
    if (this.ctrl.service.state.get() !== 'open')
      this.setPartHidden(this.contentNode, true, { attribute: true })
  }
}
