/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { NormalizeProps, PropTypes, Service } from '@xihan-ui/core'
import type { TooltipApi, TooltipSchema } from './tooltip.types'
import { dataAttr } from '@xihan-ui/core'
import { formatHotkeyLabel, HOTKEY_TEXT_EN_US } from '@xihan-ui/core/hotkey'
import { TOOLTIP_EN_US } from '../locale/en-US'
import { overlayContentMounted } from '../shared/disclosure/disclosure-mount'
import { overlayArrowVars, overlayFixedStyle, overlayPositioned } from '../shared/overlay/overlay'
import { resolveTranslations } from '../shared/translations'
import { tooltipAnatomy } from './tooltip.anatomy'
import { readTooltipAnchor } from './tooltip.delegate'
import { TOOLTIP_DEFAULT_PLACEMENT } from './tooltip.machine'

const parts = tooltipAnatomy.build()

/** 把提示机器的状态投影成 api：先算开合、等待、委托与定位等派生值，再产出各部件属性；委托模式下 trigger 是装锚点的容器，监听冒泡事件。 */
export function connectTooltip<T extends PropTypes>(
  service: Service<TooltipSchema>,
  normalize: NormalizeProps<T>,
): TooltipApi<T> {
  const { state, context, prop, send, scope, refs } = service
  // visible 的两个子态下浮层都可见（closing 是收起前的等待态）
  const open = state.matches('visible')
  // 展开等待期：浮层还没入栈，Escape 由 trigger 就地撤销
  const pending = state.matches('opening')
  const disabled = !!prop('disabled')
  const followCursor = !!prop('followCursor')
  const ids = scope.ids('tooltip', 'trigger', 'content', 'text')
  // 委托模式：空串与没写一样，不进委托
  const delegate = prop('delegate') || undefined
  const anchor = delegate ? context.get('anchor') : null
  const translations = resolveTranslations(TOOLTIP_EN_US, prop('translations'))
  const shortcut = anchor?.keys
    ? formatHotkeyLabel(anchor.keys, anchor.platform, { keyName: HOTKEY_TEXT_EN_US.keyName, keyLabel: translations.keyLabel })
    : null
  // 事件落点所在的锚点；容器是绑着监听器的那个 trigger
  const anchorAt = (event: Event): ReturnType<typeof readTooltipAnchor> =>
    readTooltipAnchor(event.currentTarget as Element, event.target, delegate!, prop('platform'))
  // 委托模式下指针或焦点挪到了容器外：relatedTarget 不在容器里（或没有）
  const leftContainer = (event: PointerEvent | FocusEvent): boolean => {
    const next = event.relatedTarget as Node | null
    return !next || !(event.currentTarget as Element).contains(next)
  }
  const stateAttr = open ? 'open' : 'closed'
  // 定位结果由 trackPosition 效应写进 context，这里只读结果，不查 DOM、不调引擎
  const position = context.get('position')
  const placement = position?.placement ?? prop('placement') ?? TOOLTIP_DEFAULT_PLACEMENT
  // 箭头落点：引擎没算（尚未落位）时缺席，皮肤退回居中
  const arrowAt = position?.arrow

  // 命令式开合：已是目标状态就不发事件
  const setOpen = (next: boolean): void => {
    if (next !== open)
      send({ type: next ? 'OPEN' : 'CLOSE' })
  }

  return {
    open,
    setOpen,
    delegated: delegate !== undefined,
    text: anchor?.text ?? '',
    shortcut,
    // 挂卸只管 content 里的内容：positioner 与 content 节点常驻，定位引擎总有节点可量
    isContentMounted: overlayContentMounted(prop, context.get('opened'), open),
    getTriggerProps: () => delegate !== undefined
      ? normalize.element({
          ...parts.trigger.attrs,
          'id': ids.trigger,
          'data-state': stateAttr,
          'data-disabled': dataAttr(disabled),
          // 关掉的只是提示：借用作者的节点时 data-disabled 不落上去
          'data-xh-own': disabled ? 'data-disabled' : undefined,
          // 容器不是按钮，皮肤据此让它不占盒子、不接按钮的样子
          'data-delegate': '',
          // 进出锚点用冒泡的 over / out：指针在锚点里面的子节点之间挪动不算换锚点
          'onPointerover': (event: PointerEvent) => {
            const next = anchorAt(event)
            // 还在同一个锚点上（只是在它的子节点间挪动）：不算换锚点
            if ((next?.el ?? null) === refs.get('hovered'))
              return
            refs.set('hovered', next?.el ?? null)
            refs.set('pressed', null)
            send(next ? { type: 'POINTER.ENTER', anchor: next } : { type: 'POINTER.LEAVE' })
          },
          // 指针移出：真的离开了容器才收尾
          'onPointerout': (event: PointerEvent) => {
            if (!leftContainer(event))
              return
            refs.set('hovered', null)
            refs.set('pressed', null)
            send({ type: 'POINTER.LEAVE' })
          },
          // 按下即让位给真正的操作；随按下而来的聚焦不再把提示打开
          'onPointerdown': () => {
            refs.set('pressed', refs.get('hovered'))
            send({ type: 'POINTER.DOWN' })
          },
          // 焦点落到锚点上：打开提示或换锚点；随按下而来的聚焦不算
          'onFocusin': (event: FocusEvent) => {
            const next = anchorAt(event)
            // 这个锚点刚被按下：聚焦是按下带来的，不打开提示
            if (next && next.el === refs.get('pressed'))
              return
            send(next ? { type: 'FOCUS', anchor: next } : { type: 'BLUR' })
          },
          // 焦点离开：真的离开了容器才算失焦
          'onFocusout': (event: FocusEvent) => {
            if (leftContainer(event))
              send({ type: 'BLUR' })
          },
          // 任何按键都说明用户在用键盘，之后的聚焦按键盘聚焦处理
          'onKeydown': (event: KeyboardEvent) => {
            // 动了键盘，之后的聚焦都算键盘聚焦
            refs.set('pressed', null)
            // 展开等待期：Escape 撤销等待；已展开的由层栈仲裁
            if (event.key === 'Escape' && pending)
              send({ type: 'ESCAPE' })
          },
        })
      : normalize.button({
          ...parts.trigger.attrs,
          'id': ids.trigger,
          'type': 'button',
          // tooltip 是描述不是名字，故用 describedby 而非 labelledby；收起时不指向隐藏节点
          'aria-describedby': open ? ids.content : undefined,
          'data-state': stateAttr,
          // 只标记不输出原生 disabled/aria-disabled：关掉的是提示，被包裹的控件仍可用
          'data-disabled': dataAttr(disabled),
          // 借用作者的按钮时 data-disabled 不落上去，免得可用的按钮画成禁用的样子
          'data-xh-own': disabled ? 'data-disabled' : undefined,
          // 跟随鼠标时把落点与指针类型一并带上：触屏没有悬停落点，机器据此锚回 trigger
          'onPointerenter': (event: PointerEvent) => send(followCursor
            ? { type: 'POINTER.ENTER', point: { x: event.clientX, y: event.clientY }, pointerType: event.pointerType }
            : { type: 'POINTER.ENTER' }),
          // 只有跟随鼠标才听移动：其余时候提示锚在 trigger 上，指针在上面怎么挪都与它无关
          'onPointermove': followCursor
            ? (event: PointerEvent) => send({ type: 'POINTER.MOVE', point: { x: event.clientX, y: event.clientY }, pointerType: event.pointerType })
            : undefined,
          // 指针移开，这一次按下到此为止
          'onPointerleave': () => {
            refs.set('pressed', null)
            send({ type: 'POINTER.LEAVE' })
          },
          // 按下即让位给真正的操作；随按下而来的聚焦不再把提示打开
          'onPointerdown': (event: PointerEvent) => {
            refs.set('pressed', event.currentTarget as Element)
            send({ type: 'POINTER.DOWN' })
          },
          // 聚焦：被按下带来的聚焦不开提示
          'onFocus': () => {
            if (refs.get('pressed'))
              return
            send({ type: 'FOCUS' })
          },
          'onBlur': () => send({ type: 'BLUR' }),
          // 键盘事件：清掉按下标记，等待期内 Escape 撤销展开
          'onKeydown': (event: KeyboardEvent) => {
            // 动了键盘，之后的聚焦都算键盘聚焦
            refs.set('pressed', null)
            // 浮层可见时 Escape 归消解层按层栈仲裁；这里只管等待展开期那一段
            if (event.key === 'Escape' && pending)
              send({ type: 'ESCAPE' })
          },
        }),
    getPositionerProps: () => normalize.element({
      ...parts.positioner.attrs,
      // 定位层被搬到 portal 落点，继承不到作者子树上的方向；作者没给就不写，交给落点处的继承
      'dir': prop('dir'),
      // 落定后的朝向（可能被引擎翻转），供动画方向使用
      'data-placement': placement,
      // 锚点被滚出可视区时置位，样式据此隐藏浮层
      // 锚点被滚出可视区时引擎置 hidden，样式据此收起浮层
      'data-hidden': dataAttr(position?.hidden),
      // 落位才露：皮肤基线把定位层藏着，带这个才显示。展开那几帧坐标还没算出来时就是藏的
      'data-positioned': dataAttr(overlayPositioned(position)),
      'data-state': stateAttr,
      // 跟随鼠标的提示压在指针旁边：皮肤据此让它不接指针，免得挡住 trigger 上的移动
      'data-follow-cursor': dataAttr(followCursor),
      'style': {
        ...overlayFixedStyle(position),
        // 皮肤给 SSR 首帧兜了一条 inset-inline-start，RTL 下它落在 right 上；
        // 行内把 right 让开，行内轴才只由 left 一侧约束，浮层不会被拉宽
        right: 'auto',
      },
    }),
    // content 节点常挂 + hidden 显隐；里面的内容卸不卸由 isContentMounted 定。
    // content 自身不可聚焦，但必须可悬停：指针移入浮层要能撤销收起等待。
    getContentProps: () => normalize.element({
      ...parts.content.attrs,
      'id': ids.content,
      'role': 'tooltip',
      'data-state': stateAttr,
      // 热窗口内打开即接替上一个提示：不播进场，一个个跟上而不是一个个滑入；
      // 挂载时就开着的这一段属于首帧，同样直接呈现
      'data-instant': dataAttr(open && (context.get('instant') || context.get('openedAtMount'))),
      // tooltip 没有 root 部件，视觉轴落在浮层树最外层的 content 上，箭头继承它声明的私有槽
      'data-tone': prop('tone'),
      'data-size': prop('size'),
      // 写了 tone 是一块语气实底面：面内的作者内容（快捷键、链接、分隔）成为墨色域，取这块面的墨色；
      // 没写 tone 是普通浮层面，不是彩色面
      'data-xh-ink-surface': dataAttr(!!prop('tone')),
      // Presence 保留视觉节点期间，逻辑关闭立即撤出交互与可访问树。
      'inert': !open || undefined,
      'aria-hidden': !open || undefined,
      'hidden': !open || undefined,
      'onPointerenter': () => send({ type: 'POINTER.ENTER' }),
      'onPointerleave': () => send({ type: 'POINTER.LEAVE' }),
    }),
    getArrowProps: () => normalize.element({
      ...parts.arrow.attrs,
      'aria-hidden': true,
      // 箭头自报朝向，皮肤据此贴边，不必再从祖先 positioner 上找
      'data-placement': placement,
      // 箭头交叉轴上的落点由定位引擎给：上下两侧走行内轴、左右两侧走块轴。
      // 两根轴每帧都写，翻面后另一根不会留着上一帧的值；空串即撤掉声明，皮肤退回居中
      'style': overlayArrowVars('tooltip', arrowAt),
    }),
    // 锚点的 aria-describedby 只在文字与名字不同时引用这里（由机器的效应挂上）
    getTextProps: () => normalize.element({
      ...parts.text.attrs,
      id: ids.text,
    }),
    // 快捷键只是看的：锚点自己的 aria-keyshortcuts 已经报给读屏
    getShortcutProps: () => normalize.element({
      ...parts.shortcut.attrs,
      'aria-hidden': true,
    }),
  }
}
