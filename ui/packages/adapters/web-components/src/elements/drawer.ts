/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { OverlayBackdropVariant, Service, Size } from '@xihan-ui/core'
import type { DialogActionIntents, DrawerApi, DrawerConfirmErrorDetails, DrawerOpenChangeDetails, DrawerPanelSizeChangeDetails, DrawerSchema, DrawerStructureActions } from '@xihan-ui/headless'
import type { ElementStructure } from '../element-base'
import { connectDrawer, drawerAnatomy, drawerMachine, drawerMeta, drawerStructure } from '@xihan-ui/headless'
import { BOOLEAN_CONVERTER, NUMBER_CONVERTER, STRING_CONVERTER } from '../dom/converters'
import { emitEvent } from '../dom/emit-event'
import { wcNormalize } from '../dom/normalize'
import { renderedTitleDescription } from '../dom/title-description'
import { XhModalSurfaceElement } from '../runtime/modal-surface-element'
import { withoutHidden } from '../runtime/overlay-exit'

/**
 * `<xh-drawer>`：Light-DOM 行为宿主，运行 drawer 状态机并把 connect 产出接到角色节点上，
 * 关闭时用内联 style.display 隐藏浮层子树。
 *
 * 键盘与 ARIA 契约同 dialog；placement 决定滑入方向，以 data-placement 写在 root 与 content 上供样式取用。
 *
 * 不写部件时元素按标准结构生成：trigger-text、title-text、description 几个属性（或宿主直接子节点上写
 * `slot="trigger"`、`slot="title"`、`slot="description"`、`slot="body"`、`slot="footer"` 的节点）给出各段内容，
 * 页脚按 actions 铺取消与确定两颗钮。确定钮发 confirm；要等异步动作落定再收起，给元素赋
 * `confirmAction = () => thenable`：抽屉等兑现才收、确定钮转圈，拒绝留在原地并发 confirm-error。
 *
 * @customElement xh-drawer
 * @attr {boolean} open - 受控开合；未提供该属性即非受控
 * @attr {boolean} default-open - 非受控初始为打开
 * @attr {boolean} modal - 模态（陷入焦点、锁定滚动、遮罩交互外关闭），默认 true
 * @attr {boolean} contained - 局部抽屉：遮罩与定位层从 fixed 改为 absolute，只覆盖最近的定位祖先而不是整屏。
 *   本元素是 Light DOM，浮层位于作者书写的位置，因此挂载容器本身不需要属性；写上它是为了让皮肤按容器绘制
 * @attr {'top'|'right'|'bottom'|'left'} placement - 滑出的边，默认 right
 * @attr {'dialog'|'alertdialog'} dialog-role - 语义角色，写在 content 上，默认 dialog。不命名为 role：那是 HTML 全局属性，写在宿主上宿主自己就成了抽屉，连同里面的触发钮
 * @attr {boolean} close-on-escape - Esc 关闭，默认 true
 * @attr {boolean} close-on-interact-outside - 点击浮层外关闭；默认跟随 modal，alertdialog 恒不关闭
 * @attr {boolean} restore-focus - 关闭后把焦点归还触发元素，默认 true
 * @attr {string} initial-focus - 展开后先聚焦到 content 内匹配此选择器的元素
 * @attr {'sm'|'md'|'lg'} size - 尺寸：横向放置时影响面板宽度、纵向放置时影响面板高度
 * @attr {'opaque'|'blur'|'transparent'} variant - 遮罩形态：只影响 backdrop 的底色与模糊
 * @attr {boolean} resizable - 可调厚度：朝向页面那条边上的 resize-trigger 拖动或用方向键推
 * @attr {number} panel-size - 受控厚度（像素）；未提供即非受控
 * @attr {number} default-panel-size - 非受控的初始厚度（像素）；不给即按 size 档
 * @attr {number} min-panel-size - 厚度下限（像素），默认 160
 * @attr {number} max-panel-size - 厚度上限（像素）；不给时只受视口（或所在容器）限制
 * @attr {boolean} unmount-on-exit - 收起动画播完后卸掉 content 里 `<template>` 克隆出的内容，默认 true；写 "false" 时第一次打开克隆、此后常驻。没写模板的作者节点始终常驻
 * @attr {string} trigger-text - 标准结构里触发按钮的文字；没有它也没有 slot="trigger" 时不生成触发器
 * @attr {string} title-text - 标准结构里的标题文字。不用 HTML 全局属性 title：写在宿主上会出浏览器原生提示
 * @attr {string} description - 标准结构里的说明文字
 * @attr {'confirm'|'alert'|'none'} actions - 标准结构的页脚：confirm 为取消 + 确定（缺省），alert 只有确定，none 不铺；slot="footer" 整段接管
 * @attr {string} confirm-text - 确定钮的文字，缺省取语言包
 * @attr {string} cancel-text - 取消钮的文字，缺省取语言包
 * @fires open-change - open 状态变化；detail 为 `{ open: boolean }`
 * @fires confirm - 点了确定钮；随后收起。异步门经 confirmAction 属性：事件拿不到监听函数的返回值，
 *   给元素赋 `confirmAction = () => thenable` 即挂起确认门，confirm 事件照发只作通知
 * @fires confirm-error - 确认动作同步抛出或 thenable 拒绝；detail 为 `{ cause }`，保留原始原因
 * @fires cancel-press - 点了取消钮；随后收起。Escape、层外交互与关闭钮只发 open-change
 * @fires exit-complete - 退出完成且本层资源已释放
 * @fires panel-size-change - 厚度变化意图；detail 为 `{ panelSize: number }`
 * @csspart root - 留在页面原地的容器，承载 data-placement / data-size / data-state
 * @csspart trigger - 触发按钮
 * @csspart backdrop - 遮罩层
 * @csspart positioner - 浮层定位容器（贴边布局写在它身上）
 * @csspart content - 抽屉面板（role / aria-modal / 焦点陷阱所在，另带 data-placement / data-size）
 * @csspart header - 面板头：标题与说明所在的段，不随正文滚动
 * @csspart title - 标题（aria-labelledby 目标）
 * @csspart description - 描述（aria-describedby 目标）
 * @csspart body - 正文：面板中唯一会滚动的段
 * @csspart footer - 面板尾：动作按钮所在的段，不随正文滚动
 * @csspart confirm-trigger - 确定钮：页脚的主动作，异步确认挂起时转圈
 * @csspart cancel-trigger - 取消钮：页脚的次要出口
 * @csspart close-trigger - 关闭按钮
 * @csspart resize-trigger - 改尺把手（role=separator），落在朝向页面的那条边上；没开 resizable 时收起
 */
export class XhDrawerElement extends XhModalSurfaceElement<DrawerSchema, DrawerApi> {
  /** 本实例的 Portal 容器；显式解析失败不回退配置默认。 */
  declare portalContainer?: () => Element | null

  static override partContract = { anatomy: drawerAnatomy, meta: drawerMeta }

  static override structure: ElementStructure<XhDrawerElement> = {
    build: host => drawerStructure({
      ...(host.triggerText === undefined ? {} : { triggerText: host.triggerText }),
      ...(host.titleText === undefined ? {} : { title: host.titleText }),
      ...(host.description === undefined ? {} : { description: host.description }),
      ...(host.actions === undefined ? {} : { actions: host.actions }),
      ...(host.confirmText === undefined ? {} : { confirmText: host.confirmText }),
      ...(host.cancelText === undefined ? {} : { cancelText: host.cancelText }),
      ...(host.resizable === undefined ? {} : { resizable: host.resizable }),
      translations: host.structureTranslations(),
      slotted: (name, key) => host.slotted(name, key),
    }),
  }

  // 描述符逐个写全，CEM 分析器读不了对象展开。
  static override properties = {
    open: { converter: BOOLEAN_CONVERTER },
    defaultOpen: { converter: BOOLEAN_CONVERTER, attribute: 'default-open' },
    dialogRole: { converter: STRING_CONVERTER, attribute: 'dialog-role' },
    modal: { converter: BOOLEAN_CONVERTER },
    contained: { converter: BOOLEAN_CONVERTER },
    placement: { converter: STRING_CONVERTER },
    closeOnEscape: { converter: BOOLEAN_CONVERTER, attribute: 'close-on-escape' },
    closeOnInteractOutside: { converter: BOOLEAN_CONVERTER, attribute: 'close-on-interact-outside' },
    restoreFocus: { converter: BOOLEAN_CONVERTER, attribute: 'restore-focus' },
    initialFocus: { converter: STRING_CONVERTER, attribute: 'initial-focus' },
    size: { converter: STRING_CONVERTER },
    variant: { converter: STRING_CONVERTER },
    resizable: { converter: BOOLEAN_CONVERTER },
    panelSize: { converter: NUMBER_CONVERTER, attribute: 'panel-size' },
    defaultPanelSize: { converter: NUMBER_CONVERTER, attribute: 'default-panel-size' },
    minPanelSize: { converter: NUMBER_CONVERTER, attribute: 'min-panel-size' },
    maxPanelSize: { converter: NUMBER_CONVERTER, attribute: 'max-panel-size' },
    unmountOnExit: { converter: BOOLEAN_CONVERTER, attribute: 'unmount-on-exit' },
    // 文案是对象，只走 property
    translations: { attribute: false },
    // —— 标准结构 ——
    triggerText: { converter: STRING_CONVERTER, attribute: 'trigger-text' },
    titleText: { converter: STRING_CONVERTER, attribute: 'title-text' },
    description: { converter: STRING_CONVERTER },
    actions: { converter: STRING_CONVERTER },
    confirmText: { converter: STRING_CONVERTER, attribute: 'confirm-text' },
    cancelText: { converter: STRING_CONVERTER, attribute: 'cancel-text' },
  }

  declare open?: boolean
  declare defaultOpen?: boolean
  declare dialogRole?: DrawerSchema['props']['role']
  declare modal?: boolean
  declare contained?: boolean
  declare placement?: DrawerSchema['props']['placement']
  declare closeOnEscape?: boolean
  declare closeOnInteractOutside?: boolean
  declare restoreFocus?: boolean
  declare initialFocus?: string
  declare size?: Size
  declare variant?: OverlayBackdropVariant
  declare resizable?: boolean
  declare panelSize?: number
  declare defaultPanelSize?: number
  declare minPanelSize?: number
  declare maxPanelSize?: number
  declare unmountOnExit?: boolean
  declare translations?: DrawerSchema['props']['translations']
  declare triggerText?: string
  declare titleText?: string
  declare description?: string
  declare actions?: DrawerStructureActions
  declare confirmText?: string
  declare cancelText?: string

  /**
   * 确定钮的异步门：返回 thenable 即挂起，等兑现才收起、确定钮转圈；拒绝留在原地并发 confirm-error。
   * confirm 事件照常触发，仅作通知。
   */
  declare confirmAction?: () => void | PromiseLike<unknown>

  /** 确认是否正挂起（异步确认还没兑现）。 */
  override get pending(): boolean {
    return super.pending
  }

  /** 最近一次确认被拒绝的详情，没有则为 null。 */
  override get actionError(): DrawerConfirmErrorDetails | null {
    return super.actionError
  }

  /** 确认被拒绝时派出 confirm-error 事件。 */
  protected override emitConfirmError(error: DrawerConfirmErrorDetails): void {
    emitEvent<DrawerConfirmErrorDetails>(this, 'confirm-error', error)
  }

  constructor() {
    super(drawerMachine, 'Drawer 视口模态')
  }

  /** 把元素上的 property 汇成机器 props；确认挂起时 Escape 与点外部都不能收起。 */
  protected override machineProps(): Partial<DrawerSchema['props']> {
    return {
      open: this.open,
      defaultOpen: this.defaultOpen ?? false,
      modal: this.modal,
      contained: this.contained ?? false,
      placement: this.placement,
      role: this.dialogRole,
      closeOnEscape: this.pendingState ? false : this.closeOnEscape,
      closeOnInteractOutside: this.pendingState ? false : this.closeOnInteractOutside,
      restoreFocus: this.restoreFocus,
      initialFocus: this.initialFocus,
      size: this.size,
      variant: this.variant,
      translations: this.translations,
      unmountOnExit: this.unmountOnExit,
      // content 只引用作者写了的标题与说明；写了正文段就分成三段，写了关闭钮标题就让出那块角
      parts: {
        ...renderedTitleDescription(this.getPart('title'), this.getPart('description')),
        body: this.getPart('body') != null,
        closeTrigger: this.getPart('close-trigger') != null,
      },
      resizable: this.resizable,
      panelSize: this.panelSize,
      defaultPanelSize: this.defaultPanelSize,
      minPanelSize: this.minPanelSize,
      maxPanelSize: this.maxPanelSize,
      onOpenChange: details => emitEvent<DrawerOpenChangeDetails>(this, 'open-change', details),
      onExitComplete: () => emitEvent(this, 'exit-complete'),
      onPanelSizeChange: details => emitEvent<DrawerPanelSizeChangeDetails>(this, 'panel-size-change', details),
    }
  }

  /** 是否按局部方式绘制：只看 contained，不看有没有容器。 */
  protected override isContained(): boolean {
    return this.contained === true
  }

  /** 标准结构里两颗钮的缺省文字：作者写在元素上的那份并上全局配置里这一桶。 */
  private structureTranslations(): DrawerSchema['props']['translations'] {
    return this.configured('drawer', { translations: this.translations }).translations
  }

  /** 用抽屉的 connect 生成 api，确定 / 取消的意图由基类传入。 */
  protected override connectSurface(svc: Service<DrawerSchema>, intents: DialogActionIntents): DrawerApi {
    return connectDrawer(svc, wcNormalize, intents)
  }

  /** 按部件名把 api 的属性写到对应角色节点；content 去掉 hidden，等退场播完再由闸门落。 */
  protected override wireParts(api: DrawerApi): void {
    this.put('root', api.getRootProps())
    this.put('trigger', api.getTriggerProps())
    this.put('backdrop', api.getBackdropProps())
    this.put('positioner', api.getPositionerProps())
    this.put('content', withoutHidden(api.getContentProps()))
    this.put('header', api.getHeaderProps())
    this.put('title', api.getTitleProps())
    this.put('description', api.getDescriptionProps())
    this.put('body', api.getBodyProps())
    this.put('footer', api.getFooterProps())
    this.put('confirm-trigger', api.getConfirmTriggerProps())
    this.put('cancel-trigger', api.getCancelTriggerProps())
    this.put('close-trigger', api.getCloseTriggerProps())
    this.put('resize-trigger', api.getResizeTriggerProps())
  }
}
