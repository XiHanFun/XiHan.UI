/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { NormalizeProps, PressHandlers, PropTypes, Service } from '@xihan-ui/core'
import type { FloatingPanelApi, FloatingPanelPressedPart, FloatingPanelSchema } from './floating-panel.types'
import { dataAttr, focusSafely, hasCommandModifier } from '@xihan-ui/core'
import { FLOATING_PANEL_EN_US } from '../locale/en-US'
import { keyedPressProps } from '../shared/press'
import { resolveTranslations } from '../shared/translations'
import { floatingPanelAnatomy } from './floating-panel.anatomy'
import {
  fitFloatingPanelToViewport,
  FLOATING_PANEL_DEFAULT_POSITION,
  FLOATING_PANEL_LARGE_STEP,
  FLOATING_PANEL_MIN_SIZE,
  FLOATING_PANEL_STEP,
  floatingPanelRectStyle,
  floatingPanelViewportFrom,
} from './floating-panel.geometry'

const parts = floatingPanelAnatomy.build()

/** 四个方向键对应的屏幕位移方向；不在表里的键不归本组件管。 */
const ARROW_DELTA: Record<string, { dx: number, dy: number } | undefined> = {
  ArrowDown: { dx: 0, dy: 1 },
  ArrowLeft: { dx: -1, dy: 0 },
  ArrowRight: { dx: 1, dy: 0 },
  ArrowUp: { dx: 0, dy: -1 },
}

/** 把面板机器的状态投影成对外 API：状态读数、命令，以及各角色节点的属性与事件。 */
export function connectFloatingPanel<T extends PropTypes>(
  service: Service<FloatingPanelSchema>,
  normalize: NormalizeProps<T>,
): FloatingPanelApi<T> {
  const { context, prop, send, scope, state } = service

  const open = state.matches('open')
  const dragging = state.matches('open.dragging')
  const resizing = state.matches('open.resizing')
  const windowState = context.get('windowState')
  const position = context.get('position')
  const dimensions = context.get('dimensions')

  const disabled = !!prop('disabled')
  // 与机器里那两条守卫同一份判据：按钮的可用状态必须与事件到底认不认一致
  const canDrag = !disabled && (prop('draggable') ?? true) && windowState !== 'maximized'
  const canResize = !disabled && (prop('resizable') ?? true) && windowState === 'default'

  const ids = scope.ids('floating-panel', 'content', 'title')
  const rendered = prop('parts')

  // 按压通道：三种按钮各自合成一份跟踪器，真源是机器 context 里「正被按住的那颗」；
  // Space / Enter 与触屏按住投影 data-pressed，指针按住由 :active 表出，皮肤两者同一档
  const pressed = context.get('pressed')
  const press = (part: FloatingPanelPressedPart): PressHandlers & { 'data-pressed': '' | undefined } => keyedPressProps({
    pressed: pressed === part,
    isPressed: () => context.get('pressed') === part,
    start: () => send({ type: 'PRESS.START', part }),
    end: () => send({ type: 'PRESS.END', part }),
  })
  const stateAttr = open ? 'open' : 'closed'

  const label = resolveTranslations(FLOATING_PANEL_EN_US, prop('translations'))

  // 改尺把手报值用的上下限，与机器夹取用的是同一份缺省
  const minSize = prop('minSize') ?? FLOATING_PANEL_MIN_SIZE
  const maxSize = prop('maxSize')
  // Enter / Space 把面板送回这个落点。
  // 内建落点按当前尺寸与视口夹一次：面板被拖出视口后靠这一键收回来，收回去的落点自己不能又在屏外
  const homePosition = prop('defaultPosition')
    ?? fitFloatingPanelToViewport(
      FLOATING_PANEL_DEFAULT_POSITION,
      dimensions,
      floatingPanelViewportFrom(scope),
    ).position

  // 整块面板的状态标记，几个角色节点共用一份，样式层各处一致
  const panelAttrs = (): Record<string, string | undefined> => ({
    'data-state': stateAttr,
    'data-window-state': windowState,
    'data-disabled': dataAttr(disabled),
    'data-dragging': dataAttr(dragging),
    'data-resizing': dataAttr(resizing),
  })

  /** 开或关面板：已经处于目标状态就不发事件。 */
  const setOpen = (next: boolean): void => {
    // 目标与当前一致：不用动
    if (next !== open)
      send({ type: next ? 'OPEN' : 'CLOSE' })
  }

  return {
    open,
    windowState,
    position,
    dimensions,
    dragging,
    resizing,
    disabled,
    canDrag,
    canResize,
    setOpen,
    setPosition: next => send({ type: 'POSITION.SET', position: next }),
    setDimensions: next => send({ type: 'DIMENSIONS.SET', dimensions: next }),
    setWindowState: next => send({ type: 'WINDOW_STATE.SET', windowState: next }),

    getRootProps: () => normalize.element({
      ...parts.root.attrs,
      ...panelAttrs(),
    }),

    getTriggerProps: () => normalize.button({
      ...parts.trigger.attrs,
      'type': 'button',
      'aria-haspopup': 'dialog',
      'aria-expanded': open ? 'true' : 'false',
      'aria-controls': ids.content,
      'data-state': stateAttr,
      // 页面上的独立文字按钮：盒型、四态面、0.97 按压与粗指针命中区由家族配方按 text 档给出；
      // 缺省 outline 描边（只有 Button 缺省品牌实心）
      'data-xh-action-control': '',
      'data-xh-action-profile': 'text',
      'data-xh-action-display': 'always',
      'data-xh-action-size': 'md',
      'data-xh-action-variant': 'outline',
      ...press('trigger'),
      'onClick': () => send({ type: 'TOGGLE' }),
    }),

    getPositionerProps: () => normalize.element({
      ...parts.positioner.attrs,
      'data-state': stateAttr,
      // 挂载时就开着的这一段直接呈现，不播进场
      'data-instant': dataAttr(context.get('openedAtMount')),
      'data-window-state': windowState,
      // 进出最大化的那一段几何补间正在播：皮肤只在这一档挂位置与尺寸的过渡，拖动与改尺寸照旧跟手
      'data-animating': dataAttr(context.get('windowAnimating')),
      // 坐标由自己的拖拽状态每帧写死，不问引擎、没有「还没量完」的窗口：恒已落位
      'data-positioned': '',
      // 落位与尺寸每帧写死，皮肤不要再碰这四个属性。
      // 层号按窗口叠放序写进 --xh-_layer：最上面的面板在抽屉层上，往下每一扇减一
      'style': {
        ...floatingPanelRectStyle(windowState, position, dimensions),
        '--xh-_layer': `calc(var(--xh-layer-drawer, 1100) - ${context.get('windowDepth')})`,
      },
      // 在面板上按下、焦点进到面板里，都把它提到最上面
      'onPointerDown': () => send({ type: 'WINDOW.RAISE' }),
      'onFocusIn': () => send({ type: 'WINDOW.RAISE' }),
      // 收起态自带 hidden：面板整棵子树都在 positioner 底下，收住它就够
      'hidden': !open || undefined,
    }),

    getContentProps: () => normalize.element({
      ...parts.content.attrs,
      // 锚定瞬态浮层的内容面：皮肤按材质家族配方画 frosted 四件套与 1px 顶光
      'data-xh-material': 'frosted',
      ...panelAttrs(),
      'id': ids.content,
      'role': 'dialog',
      // 显式写 false 而非省略：浮动面板不挡住页面，读屏对未声明与声明为非模态处理不同
      'aria-modal': 'false',
      // 只引用作者渲染了的标题：省略 parts 按在场
      'aria-labelledby': rendered?.title !== false ? ids.title : undefined,
      'tabindex': -1,
      // Esc 只在焦点落在面板里时管用：面板不是模态的，页面别处的 Esc 不归它
      'onKeyDown': (event: KeyboardEvent) => {
        // 只认没按修饰键的 Esc，别的按键放行
        if (event.key !== 'Escape' || hasCommandModifier(event))
          return
        event.preventDefault()
        send({ type: 'CLOSE', src: 'esc' })
      },
    }),

    getHeaderProps: () => normalize.element({
      ...parts.header.attrs,
      'data-window-state': windowState,
      'data-dragging': dataAttr(dragging),
    }),

    getTitleProps: () => normalize.element({
      ...parts.title.attrs,
      id: ids.title,
    }),

    getDragTriggerProps: () => normalize.button({
      ...parts['drag-trigger'].attrs,
      'type': 'button',
      'aria-label': label.dragTrigger,
      // 用 aria-disabled 表达"现在推不动"（激活键仍归它，见下面的 onKeyDown）：
      // 原生 disabled 会把它整个逐出 Tab 序列，键盘用户连"这里能搬"都读不到
      'aria-disabled': canDrag ? 'false' : 'true',
      'data-disabled': dataAttr(!canDrag),
      'data-dragging': dataAttr(dragging),
      // 触摸拖动要接管手势：不关掉浏览器滚动/缩放，指针事件会被系统收走（pointercancel）
      'style': { touchAction: 'none' },
      // 在把手上按下：开始一场拖动
      'onPointerDown': (event: PointerEvent) => {
        // 只认主键：右键会顺带弹出上下文菜单，中键是自动滚动
        // 面板当前拖不动（禁用、关掉拖动或已最大化），或按的不是主键：不开始
        if (!canDrag || event.button !== 0)
          return
        // 挡掉文本选中与默认聚焦
        event.preventDefault()
        send({ type: 'DRAG.START', point: { clientX: event.clientX, clientY: event.clientY } })
        // 上一句挡掉了浏览器自带的聚焦，这里补回来：手拖完之后方向键要接着能推
        focusSafely(event.currentTarget as HTMLElement)
      },
      // 把手聚焦时的键盘：Enter / Space 送回初始落点，方向键推动面板
      'onKeyDown': (event: KeyboardEvent) => {
        // 当前拖不动，或按着修饰键（留给浏览器与系统快捷键）：不处理
        if (!canDrag || hasCommandModifier(event))
          return
        // 按钮的激活键：把面板送回初始落点。面板被拖出视口后这是不靠鼠标的那条回收路，
        // 也让这个按钮对 Enter / Space 有回应
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          send({ type: 'POSITION.SET', position: { ...homePosition } })
          return
        }
        const delta = ARROW_DELTA[event.key]
        // 不在表里的键既不搬面板也不 preventDefault，原样放行
        if (!delta)
          return
        event.preventDefault()
        const step = event.shiftKey ? FLOATING_PANEL_LARGE_STEP : FLOATING_PANEL_STEP
        send({ type: 'POSITION.NUDGE', dx: delta.dx * step, dy: delta.dy * step })
      },
    }),

    // 改尺寸把手：horizontal / vertical 表示这条边能推哪根轴，角上的把手两根轴都能推
    getResizeTriggerProps: (item) => {
      const horizontal = item.edge.includes('e') || item.edge.includes('w')
      const vertical = item.edge.includes('n') || item.edge.includes('s')
      // 报的那根轴与 aria-orientation 对应：竖着的分隔条推的是宽度（horizontal 为真的那一批），
      // 横着的推高度。角上的把手两根轴都推，报宽度这一根，另一根由 aria-valuetext 一并念出来
      const valueMax = horizontal ? maxSize?.width : maxSize?.height
      return normalize.element({
        ...parts['resize-trigger'].attrs,
        // 把手是一条能被方向键推来推去的分隔条，不是按钮：按钮的激活键在这里没有语义
        'role': 'separator',
        'aria-orientation': horizontal ? 'vertical' : 'horizontal',
        'aria-label': label.resizeTrigger(item.edge),
        'aria-valuenow': String(Math.round(horizontal ? dimensions.width : dimensions.height)),
        'aria-valuemin': String(Math.round(horizontal ? minSize.width : minSize.height)),
        // 不给 maxSize 即不封顶，这一条随之缺席
        'aria-valuemax': valueMax != null && Number.isFinite(valueMax) ? String(Math.round(valueMax)) : undefined,
        // 上限缺席时读屏会拿 0–100 去归一一个像素数，这条人话把播报接管过来
        'aria-valuetext': label.resizeValueText(dimensions),
        'aria-controls': ids.content,
        'aria-disabled': canResize ? 'false' : 'true',
        // 推不动时仍留在 Tab 序列里：抽掉 Tab 位，键盘用户连"这里本来能改尺寸"都读不到
        'tabindex': 0,
        // 守的是哪条边：皮肤按它把八个把手摆到八个方位
        'data-edge': item.edge,
        'data-disabled': dataAttr(!canResize),
        'data-resizing': dataAttr(resizing),
        'style': { touchAction: 'none' },
        // 在把手上按下：开始改尺寸
        'onPointerDown': (event: PointerEvent) => {
          // 当前改不了尺寸（禁用、关掉改尺寸或不在常规形态），或按的不是主键：不开始
          if (!canResize || event.button !== 0)
            return
          // 挡掉文本选中与默认聚焦
          event.preventDefault()
          send({
            type: 'RESIZE.START',
            edge: item.edge,
            point: { clientX: event.clientX, clientY: event.clientY },
          })
          // 上一句挡掉了浏览器自带的聚焦，这里补回来
          focusSafely(event.currentTarget as HTMLElement)
        },
        // 把手聚焦时的方向键：沿这条边能推的轴改尺寸
        'onKeyDown': (event: KeyboardEvent) => {
          // 当前改不了尺寸，或按着修饰键：不处理
          if (!canResize || hasCommandModifier(event))
            return
          const delta = ARROW_DELTA[event.key]
          // 不是方向键：放行
          if (!delta)
            return
          // 这条边推不动的那根轴上不拦键：上下把手吃掉左右键，页面就再也滚不动了
          if ((delta.dx !== 0 && !horizontal) || (delta.dy !== 0 && !vertical))
            return
          event.preventDefault()
          const step = event.shiftKey ? FLOATING_PANEL_LARGE_STEP : FLOATING_PANEL_STEP
          send({ type: 'DIMENSIONS.NUDGE', edge: item.edge, dx: delta.dx * step, dy: delta.dy * step })
        },
      })
    },

    getWindowStateTriggerProps: (item) => {
      const active = windowState === item.windowState
      return normalize.button({
        ...parts['window-state-trigger'].attrs,
        'data-xh-glyph': '',
        'type': 'button',
        'aria-label': label.windowStateTrigger(item.windowState),
        // 按下即处于该形态，读屏据此念"已按下"
        'aria-pressed': active ? 'true' : 'false',
        'aria-disabled': disabled ? 'true' : 'false',
        // 按下它切到哪个形态。与面板身上那个 data-window-state 是两回事，故另取一个名字：
        // 同名的话皮肤写 [data-window-state='minimized'] 会把"收拢按钮"与"已收拢的面板"一起选中
        'data-target-window-state': item.windowState,
        'data-state': active ? 'on' : 'off',
        'data-disabled': dataAttr(disabled),
        // 标题栏上的单图标钮：icon 档 sm、ghost 面，按下即处于该形态的 on 态由皮肤按无滑块开关取品牌淡底
        'data-xh-action-control': '',
        'data-xh-action-profile': 'icon',
        'data-xh-action-display': 'always',
        'data-xh-action-size': 'sm',
        'data-xh-action-variant': 'ghost',
        ...press(`window-state:${item.windowState}`),
        // 点形态按钮：切到它代表的形态
        'onClick': () => {
          // 禁用时形态按钮不响应
          if (disabled)
            return
          // 再按一次回到常规形态：收拢着的面板按"收拢"应当展开，不然那一下没有出口
          send({ type: 'WINDOW_STATE.SET', windowState: active ? 'default' : item.windowState })
        },
      })
    },

    getCloseTriggerProps: () => normalize.button({
      ...parts['close-trigger'].attrs,
      'data-xh-glyph': '',
      'type': 'button',
      'aria-label': label.close,
      // 标题栏角落的叉：icon 档 sm、ghost 面，与形态钮同一副几何
      'data-xh-action-control': '',
      'data-xh-action-profile': 'icon',
      'data-xh-action-display': 'always',
      'data-xh-action-size': 'sm',
      'data-xh-action-variant': 'ghost',
      ...press('close-trigger'),
      'onClick': () => send({ type: 'CLOSE', src: 'close-trigger' }),
    }),

    getBodyProps: () => normalize.element({
      ...parts.body.attrs,
      'data-window-state': windowState,
      // 收拢时正文连同它的可聚焦元素一起退出：只把高度压到 0 的话读屏与 Tab 照样进得去
      'hidden': windowState === 'minimized' || undefined,
    }),
  }
}
