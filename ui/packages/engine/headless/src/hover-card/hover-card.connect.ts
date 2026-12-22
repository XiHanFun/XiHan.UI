/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { NormalizeProps, PropTypes, Service } from '@xihan-ui/core'
import type { HoverCardApi, HoverCardSchema } from './hover-card.types'
import { contains, dataAttr } from '@xihan-ui/core'
import { overlayContentMounted } from '../shared/disclosure/disclosure-mount'
import { overlayArrowVars, overlayAvailableSpaceVars, overlayFixedStyle, overlayPositioned } from '../shared/overlay/overlay'
import { hoverCardAnatomy } from './hover-card.anatomy'
import { HOVER_CARD_DEFAULT_PLACEMENT } from './hover-card.machine'

const parts = hoverCardAnatomy.build()

/** 把机器状态翻译成各部件的属性与事件：指针进出、聚焦与 Escape 都只发事件给机器，开合与延时由机器决定。 */
export function connectHoverCard<T extends PropTypes>(
  service: Service<HoverCardSchema>,
  normalize: NormalizeProps<T>,
): HoverCardApi<T> {
  const { state, context, prop, send, refs, scope } = service
  // visible 的两个子态下浮层都可见
  const open = state.matches('visible')
  const disabled = !!prop('disabled')
  const ids = scope.ids('hover-card', 'trigger', 'content', 'title', 'description')
  const stateAttr = open ? 'open' : 'closed'
  const position = context.get('position')
  // 箭头落点：引擎没算（没要箭头 / 尚未落位）时缺席，皮肤退回居中
  const arrowAt = position?.arrow
  const placement = position?.placement ?? prop('placement') ?? HOVER_CARD_DEFAULT_PLACEMENT

  /**
   * 焦点是否仍落在卡片内（trigger 或 content 子树）。
   * 只在事件回调里调用：connect 在 render 期求值，那一刻这些节点还不存在。
   */
  const staysInside = (related: EventTarget | null): boolean => {
    const node = related as Node | null
    return contains(refs.get('getAnchorEl')(), node) || contains(refs.get('getContentEl')(), node)
  }

  // 落点仍在卡片内不算离场
  const onFocusLeave = (event: FocusEvent): void => {
    if (staysInside(event.relatedTarget))
      return
    send({ type: 'BLUR' })
  }

  // Escape 请求收起卡片
  const onEscapeKey = (event: KeyboardEvent): void => {
    if (event.key === 'Escape')
      send({ type: 'ESCAPE' })
  }

  // 只在状态真要变时才发事件：想开而已开着、想关而已关着都忽略
  const setOpen = (next: boolean): void => {
    if (next !== open)
      send({ type: next ? 'OPEN' : 'CLOSE' })
  }

  const rendered = prop('parts')
  // 卡片的可及名指 title 部件；作者没放 title 时指回 trigger
  const labelledBy = rendered?.title !== false ? ids.title : ids.trigger
  // 说明部件在场才发 aria-describedby：指向不存在的 id 等于没有说明，还多一条空指
  const describedBy = rendered?.description !== false ? ids.description : undefined

  return {
    open,
    setOpen,
    // 挂卸只管 content 里的内容：positioner 与 content 节点常驻，定位引擎总有节点可量
    isContentMounted: overlayContentMounted(prop, context.get('opened'), open),

    getRootProps: () => normalize.element({
      ...parts.root.attrs,
      'dir': prop('dir'),
      'data-state': stateAttr,
      'data-disabled': dataAttr(disabled),
    }),

    getTriggerProps: () => normalize.button({
      ...parts.trigger.attrs,
      'id': ids.trigger,
      'type': 'button',
      'aria-haspopup': 'dialog',
      'aria-expanded': open ? 'true' : 'false',
      'aria-controls': ids.content,
      'data-state': stateAttr,
      // 只标记，不输出原生 disabled/aria-disabled
      'data-disabled': dataAttr(disabled),
      // 关掉的只是卡片：借用作者的按钮时 data-disabled 不落上去，免得可用的按钮画成禁用的样子
      'data-xh-own': disabled ? 'data-disabled' : undefined,
      'onPointerenter': () => send({ type: 'POINTER.ENTER' }),
      'onPointerleave': () => send({ type: 'POINTER.LEAVE' }),
      'onFocus': () => send({ type: 'FOCUS' }),
      'onBlur': onFocusLeave,
      'onKeydown': onEscapeKey,
    }),

    getPositionerProps: () => normalize.element({
      ...parts.positioner.attrs,
      // 定位层被搬到 portal 落点，继承不到作者子树上的方向；作者没给就不写，交给落点处的继承
      'dir': prop('dir'),
      'data-state': stateAttr,
      'data-placement': placement,
      // 锚点滚出可视区时由引擎置位
      // 锚点被滚出可视区时引擎置 hidden，样式据此收起浮层
      'data-hidden': dataAttr(position?.hidden),
      // 落位才露：皮肤基线把定位层藏着，带这个才显示。展开那几帧坐标还没算出来时就是藏的
      'data-positioned': dataAttr(overlayPositioned(position)),
      'style': {
        ...overlayFixedStyle(position),
        ...overlayAvailableSpaceVars('hover-card', position),
      },
    }),

    /** 可交互面板：非模态 dialog，收起时留在 DOM 只隐藏。 */
    getContentProps: () => normalize.element({
      ...parts.content.attrs,
      // 锚定瞬态浮层的内容面：皮肤按材质家族配方画 frosted 四件套与 1px 顶光
      'data-xh-material': 'frosted',
      'id': ids.content,
      'role': 'dialog',
      'tabindex': -1,
      // 显式 false，不省略：读屏对"没说"与"明确说了不是模态"的处理并不一样
      'aria-modal': 'false',
      'aria-labelledby': labelledBy,
      'aria-describedby': describedBy,
      'data-state': stateAttr,
      // 挂载时就开着的这一段直接呈现，不播进场
      'data-instant': dataAttr(context.get('openedAtMount')),
      'data-placement': placement,
      // 尺寸轴落在 content 上而非 root：root 是可选部件，面板几何也长在 content 上
      'data-size': prop('size'),
      // Presence 保留视觉节点期间，逻辑关闭立即撤出交互与可访问树。
      'inert': !open || undefined,
      'aria-hidden': !open || undefined,
      'hidden': !open || undefined,
      // 指针移入卡片即撤销收起等待
      'onPointerenter': () => send({ type: 'POINTER.ENTER' }),
      'onPointerleave': () => send({ type: 'POINTER.LEAVE' }),
      // focusin/focusout 冒泡，覆盖后代
      'onFocusIn': () => send({ type: 'FOCUS' }),
      'onFocusOut': onFocusLeave,
      'onKeydown': onEscapeKey,
    }),

    getTitleProps: () => normalize.element({ ...parts.title.attrs, id: ids.title }),
    getDescriptionProps: () => normalize.element({ ...parts.description.attrs, id: ids.description }),

    getArrowProps: () => normalize.element({
      ...parts.arrow.attrs,
      'aria-hidden': true,
      'data-placement': placement,
      // 箭头交叉轴上的落点由定位引擎给：上下两侧走行内轴、左右两侧走块轴。
      // 两根轴每帧都写，翻面后另一根不会留着上一帧的值；空串即撤掉声明，皮肤退回居中
      'style': overlayArrowVars('hover-card', arrowAt),
    }),
  }
}
