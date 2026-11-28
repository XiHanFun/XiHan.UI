/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 tour 相关实现。

import type { NormalizeProps, PressHandlers, PropTypes, Service } from '@xihan-ui/core'
import type { TourApi, TourBoundaryRect, TourPressedPart, TourSchema, TourSpotlightRect } from './tour.types'
import { createPressTracker, dataAttr } from '@xihan-ui/core'
import { TOUR_EN_US } from '../locale/en-US'
import { overlayArrowVars, overlayAvailableSpaceVars, overlayPositioned } from '../shared/overlay/overlay'
import { resolveTranslations } from '../shared/translations'
import { tourAnatomy } from './tour.anatomy'
import { clampTourStep, currentTourStep, isTourLastStep, TOUR_DEFAULT_PLACEMENT, TOUR_MIN_SIDE_SPACE, tourStepCount } from './tour.machine'

const parts = tourAnatomy.build()

/**
 * 铺满限定区域的内联几何；没有区域时四条边与尺寸都写空串，交回皮肤（整个视口）。
 * 键的集合每帧一致，WC 侧 Object.assign 才不会留下上一帧的残值。
 */
function boundedBox(boundary: TourBoundaryRect | null): Record<string, string> {
  return boundary
    ? { left: `${boundary.x}px`, top: `${boundary.y}px`, right: 'auto', bottom: 'auto', inlineSize: `${boundary.width}px`, blockSize: `${boundary.height}px` }
    : { left: '', top: '', right: '', bottom: '', inlineSize: '', blockSize: '' }
}

/** 把高亮框（连同它的暗幕与描边）裁在限定区域里：区域四条边相对高亮框四条边的距离，可以是负的。 */
function spotlightClip(spotlight: TourSpotlightRect, boundary: TourBoundaryRect): string {
  const top = boundary.y - spotlight.y
  const right = spotlight.x + spotlight.width - (boundary.x + boundary.width)
  const bottom = spotlight.y + spotlight.height - (boundary.y + boundary.height)
  const left = boundary.x - spotlight.x
  return `inset(${top}px ${right}px ${bottom}px ${left}px)`
}

/**
 * 焦点落在这些控件上时 content 不接管 Enter/Space：平台已把这两个键翻成对它们的激活，
 * 这里再走一遍等于一次按键推进两步。
 */
const INTERACTIVE = 'button, a[href], input, select, textarea, [role="button"], [contenteditable="true"]'

export function connectTour<T extends PropTypes>(
  service: Service<TourSchema>,
  normalize: NormalizeProps<T>,
): TourApi<T> {
  const { state, prop, send, context, scope } = service

  const open = state.get() === 'open'
  const steps = prop('steps')
  const count = tourStepCount(steps)
  // 显示用的步序一律夹过：清单改短后内部值会停在一个已不存在的步上
  const value = clampTourStep(context.get('value'), count)
  const currentStep = currentTourStep(steps, value)
  const firstStep = value <= 0
  const lastStep = isTourLastStep(value, count)
  const showBackdrop = prop('showBackdrop') ?? true
  // 锚定与否看这一步自己的声明，不看量出来的框（量是推迟到宿主提交之后的）；
  // 声明了目标却等满时长也没等到，该步按居中呈现
  const anchored = !!currentStep?.target && !context.get('missingTarget')

  const ids = scope.ids('tour', 'content', 'title', 'description')
  const rendered = prop('parts')
  const stateAttr = open ? 'open' : 'closed'
  const stepAttr = String(value)

  // 位置与高亮框都由效应写进 context，这里只读结果，不量 DOM、不调引擎
  const position = context.get('position')
  // 箭头落点：引擎没算（没要箭头 / 尚未落位）时缺席，皮肤退回居中
  const arrowAt = position?.arrow
  const spotlight = context.get('spotlight')
  const boundary = context.get('boundary')
  const stepping = context.get('stepping')
  const placement = position?.placement ?? currentStep?.placement ?? prop('placement') ?? TOUR_DEFAULT_PLACEMENT

  const translations = resolveTranslations(TOUR_EN_US, prop('translations'))
  const closeLabel = translations.close
  const progress = translations.progress
  // 空清单时序号写 0，避免念出第 1 步共 0 步
  const progressText = count > 0 ? progress(value + 1, count) : progress(0, 0)

  const setOpen = (next: boolean): void => {
    if (next !== open)
      send({ type: next ? 'OPEN' : 'CLOSE' })
  }

  // 按压通道：四颗按钮各自合成一份跟踪器，真源是机器 context 里「正被按住的那颗」；
  // Space / Enter 与触屏按住投影 data-pressed，指针按住由 :active 表出，皮肤两者同一档
  const pressed = context.get('pressed')
  const press = (part: TourPressedPart): PressHandlers & { 'data-pressed': '' | undefined } => {
    const handlers = createPressTracker({
      isPressed: () => context.get('pressed') === part,
      onChange: down => send({ type: down ? 'PRESS.START' : 'PRESS.END', part }),
    })
    return {
      'data-pressed': dataAttr(pressed === part),
      'onKeyDown': handlers.onKeyDown,
      'onKeyUp': handlers.onKeyUp,
      'onBlur': handlers.onBlur,
      'onPointerDown': handlers.onPointerDown,
      'onPointerUp': handlers.onPointerUp,
      'onPointerCancel': handlers.onPointerCancel,
    }
  }

  return {
    open,
    value,
    count,
    currentStep,
    firstStep,
    lastStep,
    anchored,
    progressText,
    setOpen,
    setValue: next => send({ type: 'VALUE.SET', value: next }),
    goToNextStep: () => send({ type: 'STEP.NEXT' }),
    goToPrevStep: () => send({ type: 'STEP.PREV' }),
    skip: () => send({ type: 'SKIP' }),
    remeasure: () => send({ type: 'GEOMETRY.SYNC' }),

    getRootProps: () => normalize.element({
      ...parts.root.attrs,
      'data-state': stateAttr,
      'data-step': stepAttr,
      // 一步都没声明时浮层里什么都没有，打个标记供作者排查
      'data-empty': dataAttr(count === 0),
    }),

    // 遮罩纯装饰，读屏不念它；点它关不关由 closeOnInteractOutside 说了算。限定在区域里时只盖那块区域
    getBackdropProps: () => normalize.element({
      ...parts.backdrop.attrs,
      'aria-hidden': true,
      'data-state': stateAttr,
      'data-instant': dataAttr(context.get('openedAtMount')),
      'data-position': anchored ? 'anchored' : 'center',
      'hidden': !open || !showBackdrop || undefined,
      'style': boundedBox(boundary),
    }),

    /**
     * 挖洞的高亮框：位置与尺寸是量出来的，只能走内联 style。
     * 量不到时写 0 而不是不写：键的集合每帧一致，WC 侧 Object.assign 才不会留下上一步的残值。
     */
    getSpotlightProps: () => normalize.element({
      ...parts.spotlight.attrs,
      // 换步落定要等它身上的过渡播完，机器按 id 现取
      'id': scope.partId('tour', 'spotlight'),
      'aria-hidden': true,
      'data-state': stateAttr,
      'data-instant': dataAttr(context.get('openedAtMount')),
      // 换步那一段：与气泡同一段时长、同一条曲线一起滑过去；滚动与缩放时不挂，跟手
      'data-animating': dataAttr(stepping),
      'data-dimmed': dataAttr(showBackdrop),
      // 收起态与居中步都不画；锚定步在量到框之前也不露面，否则先按 0 几何画出来、再一路滑到目标上
      'hidden': !open || !anchored || !spotlight || undefined,
      'style': {
        'position': 'fixed',
        'left': `${spotlight?.x ?? 0}px`,
        'top': `${spotlight?.y ?? 0}px`,
        'inlineSize': `${spotlight?.width ?? 0}px`,
        'blockSize': `${spotlight?.height ?? 0}px`,
        '--xh-_tour-spotlight-radius': spotlight?.borderRadius ?? '',
        // 限定在区域里时暗幕与描边都裁在区域里：裁剪框按区域相对高亮框自身的四条边写
        'clipPath': spotlight && boundary ? spotlightClip(spotlight, boundary) : '',
      },
    }),

    getPositionerProps: () => normalize.element({
      ...parts.positioner.attrs,
      // 定位层被搬到 portal 落点，继承不到作者子树上的方向；作者没给就不写，交给落点处的继承
      'dir': prop('dir'),
      'data-state': stateAttr,
      // 锚定步等引擎量完才算落位；居中步由皮肤铺满视口摆中间，恒已落位
      'data-positioned': dataAttr(anchored ? overlayPositioned(position) : true),
      // 居中步交给样式表摆，锚定步的坐标由引擎写内联
      'data-position': anchored ? 'anchored' : 'center',
      'data-placement': placement,
      // 换步那一段：与聚光框同一段时长、同一条曲线一起滑过去；滚动与缩放时不挂，跟手
      'data-animating': dataAttr(stepping),
      'hidden': !open || undefined,
      'style': {
        // 居中步显式写空串把上一步留下的内联坐标撤掉，不写键的话 WC 侧会留着旧值；限定在区域里的居中步铺满那块区域
        ...(anchored ? { ...boundedBox(null), left: `${position?.x ?? 0}px`, top: `${position?.y ?? 0}px` } : boundedBox(boundary)),
        position: 'fixed',
        // 居中步没有引擎结果，同样发空串把上一步的高度撤掉。限高的下限与引擎改为盖住目标的门槛同一个数：
        // 不到它的那一侧引擎已经不贴了，回报的是整个可用区域
        ...overlayAvailableSpaceVars('tour', anchored ? position : undefined, TOUR_MIN_SIDE_SPACE),
      },
    }),

    getContentProps: () => normalize.element({
      ...parts.content.attrs,
      'id': ids.content,
      'role': 'dialog',
      'tabindex': -1,
      // 引导期间页面其余部分不该被误触，与焦点陷阱一致；限定在区域里时区域外照常可用，不标模态
      'aria-modal': boundary == null ? 'true' : undefined,
      // 只引用作者渲染了的标题与说明：省略 parts 按都在场
      'aria-labelledby': rendered?.title !== false ? ids.title : undefined,
      'aria-describedby': rendered?.description !== false ? ids.description : undefined,
      'data-state': stateAttr,
      // 挂载时就开着的这一段直接呈现，不播进场
      'data-instant': dataAttr(context.get('openedAtMount')),
      'data-step': stepAttr,
      'data-placement': placement,
      // 逻辑收起时先退出交互与可访问树；Presence 仅延后视觉节点与行为资源的释放。
      'inert': !open || undefined,
      'aria-hidden': !open || undefined,
      // 收起时留在 DOM 只隐藏，不卸载作者节点
      'hidden': !open || undefined,
      'onKeydown': (event: KeyboardEvent) => {
        if (!open)
          return
        // 方向键一概不接管，浮层里可能有可滚动的长文与作者自己的控件
        const target = event.target as HTMLElement | null
        if (target?.closest(INTERACTIVE))
          return
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          send({ type: 'STEP.NEXT' })
        }
      },
    }),

    getTitleProps: () => normalize.element({ ...parts.title.attrs, id: ids.title }),
    getDescriptionProps: () => normalize.element({ ...parts.description.attrs, id: ids.description }),

    /**
     * 第 m 步共 n 步。挂 aria-live：换步时对话框不会重新打开、焦点也不移动，不播报就没人知道走到哪了。
     */
    getProgressTextProps: () => normalize.element({
      ...parts['progress-text'].attrs,
      'aria-live': 'polite',
      'data-step': stepAttr,
    }),

    /** 圆点组：同一句进度的视觉版，读屏只念 progress-text 那一份。 */
    getProgressIndicatorProps: () => normalize.element({
      ...parts['progress-indicator'].attrs,
      'aria-hidden': true,
      'data-step': stepAttr,
      'data-count': String(count),
    }),

    /** 一步一个圆点：走过的带 data-complete，当前那颗带 data-current。 */
    getProgressDotProps: (dot) => {
      const index = Number.isFinite(dot.index) ? Math.trunc(dot.index) : -1
      return normalize.element({
        ...parts['progress-dot'].attrs,
        'data-index': String(index),
        'data-current': dataAttr(index === value),
        'data-complete': dataAttr(index >= 0 && index < value),
      })
    },

    // 上一步/下一步/跳过/关闭都是单体控件，禁用一律用原生 disabled；
    // 家族配方按 data-disabled 铺禁用面，两者同步投影
    getPrevTriggerProps: () => normalize.button({
      ...parts['prev-trigger'].attrs,
      'type': 'button',
      'disabled': firstStep || undefined,
      'data-disabled': dataAttr(firstStep),
      'data-state': stateAttr,
      // 末行的文字按钮：盒型、sm 档几何、四态面、0.97 按压并换底与粗指针命中区由家族配方按 text 档给出；
      // 回退是次要动作，中性描边（只有 Button 缺省品牌实心）
      'data-xh-action-control': '',
      'data-xh-action-profile': 'text',
      'data-xh-action-display': 'always',
      'data-xh-action-size': 'sm',
      'data-xh-action-variant': 'outline',
      ...press('prev-trigger'),
      'onClick': () => send({ type: 'STEP.PREV' }),
    }),

    getNextTriggerProps: () => normalize.button({
      ...parts['next-trigger'].attrs,
      'type': 'button',
      // 末步这颗按钮的语义是完成，作者据此换文案
      'data-last': dataAttr(lastStep),
      // 两句都不给就整条不输出：这颗按钮通常带可见文字，发一句会把它盖掉
      'aria-label': lastStep ? translations.finish : translations.next,
      'data-state': stateAttr,
      // 整条引导的主线动作：与 Popconfirm 的确认钮同列，显式 solid 品牌实心
      'data-xh-action-control': '',
      'data-xh-action-profile': 'text',
      'data-xh-action-display': 'always',
      'data-xh-action-size': 'sm',
      'data-xh-action-variant': 'solid',
      'data-xh-ink-surface': '',
      ...press('next-trigger'),
      'onClick': () => send({ type: 'STEP.NEXT' }),
    }),

    getSkipTriggerProps: () => normalize.button({
      ...parts['skip-trigger'].attrs,
      'type': 'button',
      'data-state': stateAttr,
      // 放弃引导的第三出口：无壳 ghost，白面上走画布承载阶梯（hover 100 → pressed 200）
      'data-xh-action-control': '',
      'data-xh-action-profile': 'text',
      'data-xh-action-display': 'always',
      'data-xh-action-size': 'sm',
      'data-xh-action-variant': 'ghost',
      ...press('skip-trigger'),
      'onClick': () => send({ type: 'SKIP', src: 'close-trigger' }),
    }),

    // 关闭按钮通常只有一个叉，名字只能从 translations 给，所以这一句总会发出去；
    // 上一步/跳过都带可见文案，不写 aria-label
    getCloseTriggerProps: () => normalize.button({
      ...parts['close-trigger'].attrs,
      'data-xh-glyph': '',
      'type': 'button',
      'aria-label': closeLabel,
      // 气泡角落的叉：icon 档 sm、ghost 面，白面上走画布承载阶梯（hover 100 → pressed 200）
      'data-xh-action-control': '',
      'data-xh-action-profile': 'icon',
      'data-xh-action-display': 'always',
      'data-xh-action-size': 'sm',
      'data-xh-action-variant': 'ghost',
      ...press('close-trigger'),
      'onClick': () => send({ type: 'CLOSE', src: 'close-trigger' }),
    }),

    getArrowProps: () => normalize.element({
      ...parts.arrow.attrs,
      'aria-hidden': true,
      'data-placement': placement,
      // 居中步没有锚点，不出箭头
      'hidden': !open || !anchored || undefined,
      // 箭头交叉轴上的落点由定位引擎给：上下两侧走行内轴、左右两侧走块轴。
      // 两根轴每帧都写，翻面后另一根不会留着上一帧的值；空串即撤掉声明，皮肤退回居中
      'style': overlayArrowVars('tour', arrowAt),
    }),
  }
}
