/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 视觉画面：负责画布、上下文、两个绘制通道、点云缓冲与整套生命周期。
//
// 两个通道：流场通道跑效果的片元着色器，粒子通道画 gl.POINTS。
// 粒子有两种来源——程序化（位置由粒子序号在顶点着色器里算出，不占缓冲）
// 与点云（位置来自顶点缓冲，两份点云之间可插值），效果自己声明用哪种。
//
// 片元着色器一律输出预乘 alpha，画布因此可以是半透明的，铺在组件背景上不挡住底下的内容。

import type {
  BackgroundEffect,
  BackgroundQuality,
  BackgroundSurface,
  BackgroundSurfaceOptions,
  EffectContext,
  MorphOptions,
  ParamValue,
  ParamValues,
  PointCloud,
  UniformMap,
} from '../types'
import type { GlProgram } from './program'
import { DIAGNOSTIC_CODES, isSSR, reportDiagnostic } from '@xihan-ui/core'
import { onMotionPreferenceChange, resolveMotionPreference } from '@xihan-ui/motion'
import { resolveEffect } from '../effects/registry'
import { num, resolveParams } from '../params'
import { createRng, lerpArrays, resample, scatterShell } from '../sources/cloud'
import {
  buildCloudVertex,
  buildFragment,
  buildProceduralVertex,
  pointFragment,
  VERT_QUAD,
} from './glsl'
import { createProgram } from './program'
import { joinScheduler } from './scheduler'

interface QualityProfile {
  readonly dpr: number
  readonly particles: number
}

const PROFILES: Record<Exclude<BackgroundQuality, 'auto'>, QualityProfile> = {
  high: { dpr: 2, particles: 1 },
  balanced: { dpr: 1.5, particles: 0.7 },
  eco: { dpr: 1, particles: 0.4 },
}

/** auto 档：按核数与像素比粗判。判错的代价只是画面糙一点或费一点，不值得做真实测帧。 */
function autoProfile(): QualityProfile {
  const cores = typeof navigator === 'undefined' ? 4 : (navigator.hardwareConcurrency ?? 4)
  const dpr = typeof window === 'undefined' ? 1 : (window.devicePixelRatio ?? 1)
  // 核数少：用省电档
  if (cores <= 4)
    return PROFILES.eco
  // 核数多且像素比不高：用高画质档；其余走折中档
  if (cores >= 8 && dpr <= 2)
    return PROFILES.high
  return PROFILES.balanced
}

/** 把质量设置解析成具体档位；auto 按设备粗判。 */
function profileOf(quality: BackgroundQuality): QualityProfile {
  return quality === 'auto' ? autoProfile() : PROFILES[quality]
}

const CLOUD_ATTRIBUTES = ['a_from', 'a_to', 'a_colorFrom', 'a_colorTo', 'a_meta'] as const
const CLOUD_STRIDES = [3, 3, 3, 3, 2] as const

// z-index:-1 是「浮在效果之上」那句承诺的落点：画布是宿主的最后一个子节点，
// 不给层号就按绘制顺序压在常规流内容之上。负层号把它排到内容之前、宿主自身背景之后，
// 再配上宿主的 isolation:isolate，这个负层号也逃不到宿主外面去。
const CANVAS_CSS = 'position:absolute;inset:0;display:block;width:100%;height:100%;pointer-events:none;z-index:-1'

/**
 * 把画布挂到宿主上，并保证宿主是它的定位祖先。返回撤销观察的函数。
 *
 * 宿主已带非 static 定位就直接挂；量到 static 才写一句内联 relative。
 * 宿主还没进文档时两者都判不出来（getComputedStyle 此时什么都算不出），
 * 这时**不挂也不写**：不在文档树里的画布逃不到别的祖先上，宿主的定位也就不必现在定。
 * 宿主进文档拿到盒子的那一刻 ResizeObserver 响一次，届时再定。
 */
function attachCanvas(host: HTMLElement, canvas: HTMLCanvasElement): () => void {
  canvas.style.cssText = CANVAS_CSS
  let attached = false

  // 尝试把画布挂上去：挂上返回 true；宿主还不在文档里（量不出定位）返回 false，等宿主有了盒子再试
  function settle(): boolean {
    // 已经挂过了
    if (attached)
      return true
    const inline = host.style.position
    // 宿主没有内联定位：它可能靠类名定位，需要量一下才知道
    if (inline === '' || inline === 'static') {
      // 宿主不在文档里，量不出结果：先不挂
      if (!host.isConnected)
        return false
      // 空串按 static 处理：算不出定位的环境（如不实现该属性的测试环境）同样需要兜底
      const computed = getComputedStyle(host).position
      // 量出来仍是 static：补一句内联 relative，让画布相对宿主定位
      if (computed === '' || computed === 'static')
        host.style.position = 'relative'
    }
    // 负层号的画布必须关在宿主里，否则它会钻到宿主自己的背景之下、甚至更外层去
    host.style.isolation = 'isolate'
    host.appendChild(canvas)
    attached = true
    return true
  }

  // 一上来就挂成功：不需要观察
  if (settle())
    return (): void => {}

  // 构造器从 host 自己的文档取：跨 iframe 时全局的那个来自另一个 window，
  // 拿它去 observe 别的文档里的节点，回调一次都不会来
  const view = host.ownerDocument?.defaultView

  // 没有 ResizeObserver 就没有第二次机会，退回「先写下兜底定位」
  if (typeof view?.ResizeObserver !== 'function') {
    host.style.position = 'relative'
    host.style.isolation = 'isolate'
    host.appendChild(canvas)
    attached = true
    return (): void => {}
  }

  const observer = new view.ResizeObserver(() => {
    // 宿主有了盒子并挂上画布：观察任务完成
    if (settle())
      observer.disconnect()
  })
  observer.observe(host)
  return (): void => observer.disconnect()
}

/**
 * 建一张视觉画面。
 *
 * target 传容器元素时内部会插一张铺满的画布并设为 pointer-events: none，
 * 所以它永远不会挡住宿主组件自己的交互；指针事件监听在容器上。
 * 容器量出来是 static 时会被写一句内联 position: relative，否则绝对定位的画布会跑到别的祖先上去；
 * 容器自己已有定位（含用类名写的）则一个字都不动。
 */
export function createBackgroundSurface(
  target: HTMLElement,
  options: BackgroundSurfaceOptions,
): BackgroundSurface {
  // 服务端渲染没有 DOM，创建不了画面
  if (isSSR())
    throw new Error('[backgrounds] createBackgroundSurface 需要 DOM，请在客户端调用')

  let effect = resolveEffect(options.effect)
  /**
   * 只记用户显式设过的值。换效果时拿它重算参数，
   * 若改为沿用上一个效果解析后的整份参数，用户没碰过的项会把上一个效果的默认值带过去
   * ——换到 grain 却继承了 mesh 的不透明度 1，噪点浓得完全不像它的默认样子。
   */
  let overrides: Record<string, ParamValue> = { ...options.params }
  let params = resolveParams(effect.params, overrides)
  let quality: BackgroundQuality = options.quality ?? 'auto'
  let profile = profileOf(quality)

  const ownsCanvas = !(target instanceof HTMLCanvasElement)
  const canvas = ownsCanvas ? document.createElement('canvas') : target
  const host = target

  const detachCanvas = ownsCanvas ? attachCanvas(host, canvas) : (): void => {}

  const gl = canvas.getContext('webgl2', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: 'high-performance',
  })

  // 拿不到 WebGL2 上下文：降级成静态背景，接口保持一致但画不出动画
  if (gl === null) {
    reportDiagnostic({
      code: DIAGNOSTIC_CODES.warn,
      level: 'warn',
      message: '[backgrounds] 当前环境不支持 WebGL2，已降级为静态背景',
    })
    return createFallbackSurface(canvas, ownsCanvas, effect, overrides, detachCanvas)
  }

  const context = gl

  let backgroundProgram: GlProgram | null = null
  let particleProgram: GlProgram | null = null
  let proceduralCount = 0

  let vao: WebGLVertexArrayObject | null = null
  let cloudBuffers: WebGLBuffer[] = []
  let cloudCount = 0
  let fromPositions: Float32Array = new Float32Array(0)
  let toPositions: Float32Array = new Float32Array(0)
  let fromColors: Float32Array = new Float32Array(0)
  let toColors: Float32Array = new Float32Array(0)
  let morph = 1
  let morphRate = 0
  /**
   * 上一份、下一份点云在不在（各取 0 或 1）。只有带行进钩子的效果用得上：
   * 空的那一端由它自己演从无到有、从有到无。
   */
  const presence: [number, number] = [1, 1]
  /** 每点相对大小留一份：粒子退场时下一份点云是空的，大小得沿用现有的。 */
  let cloudSizes: Float32Array = new Float32Array(0)
  /** 留着上一份点云：重建着色器程序会让 VAO 里的属性位置失效，必须照原样重传一次。 */
  let lastCloud: PointCloud | null = null

  let width = 0
  let height = 0
  let renderScale = 1
  let time = 0
  let playing = options.autoplay !== false
  let visible = true
  let dirty = true
  let disposed = false
  let contextLost = false

  const pointer: [number, number] = [0.5, 0.5]
  let pointerAmount = 0
  let pointerTarget = 0

  const respectReducedMotion = options.respectReducedMotion !== false
  let reduced = respectReducedMotion && resolveMotionPreference(target) === 'reduce'

  // 按当前效果与画质档重建着色器程序：背景程序与粒子程序各一个，先释放旧的；建完标记需要重绘
  function buildPrograms(): void {
    backgroundProgram?.dispose()
    particleProgram?.dispose()
    backgroundProgram = null
    particleProgram = null
    proceduralCount = 0

    const shared = effect.shared ?? ''

    // 效果带全屏片元着色器：建背景程序
    if (effect.fragment !== undefined)
      backgroundProgram = createProgram(context, VERT_QUAD, buildFragment(shared, effect.fragment), `${effect.name}/bg`)

    const spec = effect.particles
    // 效果带粒子：点云模式与程序化模式用不同的顶点着色器
    if (spec !== undefined) {
      const vertex = spec.mode === 'cloud'
        ? buildCloudVertex(shared, spec.body, spec.travel)
        : buildProceduralVertex(shared, spec.body)
      particleProgram = createProgram(context, vertex, pointFragment(spec.sprite), `${effect.name}/points`)
      // 程序化粒子：数量由效果给出（可随参数而变），再按画质档的粒子比例缩放
      if (spec.mode === 'procedural') {
        const raw = typeof spec.count === 'function' ? spec.count(params) : spec.count
        proceduralCount = Math.max(0, Math.round(raw * profile.particles))
      }
      else if (lastCloud !== null) {
        // 点云粒子：着色器重建后 VAO 里的属性位置失效，把上一份点云立刻（不做形变）原样重传
        cloudCount = 0
        uploadCloud(lastCloud, { duration: 0 })
      }
    }
    dirty = true
  }

  /** 当前效果的点云粒子是不是自己管两份点云之间怎么走。 */
  function cloudTravels(): boolean {
    const spec = effect.particles
    return spec !== undefined && spec.mode === 'cloud' && spec.travel !== undefined
  }

  /** 点云缓冲重建。数量变了就整套重来，重建频率远低于每帧，不值得做增量。 */
  function uploadCloud(next: PointCloud, morphOptions?: MorphOptions): void {
    // 流程：先定出“从哪份形状到哪份形状”，再重建 VAO 与各属性缓冲；morph 从 0 走到 1 完成形变
    lastCloud = next
    const travels = cloudTravels()
    const arriving = next.count > 0
    // 行进效果里正在退场的那份不算在场：新形状从无到有入场，不去接它的位置
    const present = cloudCount > 0 && (!travels || presence[1] === 1)

    // 没有东西要来；现有的粒子也不会自己退场（没有行进钩子，或本来就不在场）：直接清空
    if (!arriving && !(travels && present)) {
      cloudCount = 0
      dirty = true
      return
    }

    // 退场时下一份是空的，粒子数沿用现有的
    const count = arriving ? next.count : cloudCount
    const seed = Math.round(num(params, 'seed'))
    const nextPositions = new Float32Array(count * 3)
    const nextColors = new Float32Array(count * 3)
    // 新点云有粒子才拷贝：只取前 count 个点
    if (arriving) {
      nextPositions.set(next.positions.subarray(0, count * 3))
      nextColors.set(next.colors.subarray(0, count * 3))
    }

    if (travels) {
      // 行进中的粒子各在各的路上，这里算不出它们此刻的位置：一律从它们正去往的那份形状接手
      const heldPositions = present ? resample(toPositions, cloudCount, count, 3) : nextPositions
      const heldColors = present ? resample(toColors, cloudCount, count, 3) : nextColors
      // 空的一端借另一端的位置与颜色，travel 靠 u_presence 分辨哪端是空的
      fromPositions = heldPositions
      fromColors = heldColors
      toPositions = arriving ? nextPositions : heldPositions
      toColors = arriving ? nextColors : heldColors
      presence[0] = present ? 1 : 0
      presence[1] = arriving ? 1 : 0
    }
    else {
      fromPositions = present
        ? resample(lerpArrays(fromPositions, toPositions, smoothstep(morph)), cloudCount, count, 3)
        : scatterShell(count, 1.7, seed + 7)
      fromColors = present
        ? resample(lerpArrays(fromColors, toColors, smoothstep(morph)), cloudCount, count, 3)
        : resample(next.colors, count, count, 3)
      toPositions = nextPositions
      toColors = nextColors
      presence[0] = 1
      presence[1] = 1
    }

    // 新点云带来的每点相对大小留存起来，退场时沿用
    if (arriving) {
      cloudSizes = new Float32Array(count)
      for (let i = 0; i < count; i++)
        cloudSizes[i] = next.sizes?.[i] ?? 1
    }
    const rng = createRng(seed + 13)
    const meta = new Float32Array(count * 2)
    // 每点两个属性：相对大小与一个随机数（着色器用它错开各点的节奏）
    for (let i = 0; i < count; i++) {
      meta[i * 2] = cloudSizes[i] ?? 1
      meta[i * 2 + 1] = rng()
    }

    const duration = morphOptions?.duration ?? (present ? 1.1 : 1.4)
    // 减弱动效下 tick 的时间步恒为 0，形变推不动：与 duration <= 0 一样直接落到新形状
    const instant = duration <= 0 || reduced
    morph = instant ? 1 : 0
    morphRate = instant ? 0 : 1 / duration
    // 一步落定的退场没有过程可演：直接清空
    if (instant && !arriving) {
      cloudCount = 0
      disposeCloudBuffers()
      dirty = true
      return
    }
    cloudCount = count

    disposeCloudBuffers()
    vao = context.createVertexArray()
    context.bindVertexArray(vao)
    const data = [fromPositions, toPositions, fromColors, toColors, meta]
    cloudBuffers = []
    // 五类属性（起止位置、起止颜色、元数据）各建一个缓冲，并绑到程序里对应的属性位置
    for (let i = 0; i < CLOUD_ATTRIBUTES.length; i++) {
      const buffer = context.createBuffer()
      // 创建缓冲失败：跳过这一项
      if (buffer === null)
        continue
      cloudBuffers.push(buffer)
      context.bindBuffer(context.ARRAY_BUFFER, buffer)
      context.bufferData(context.ARRAY_BUFFER, data[i]!, context.STATIC_DRAW)
      const location = particleProgram?.attrib(CLOUD_ATTRIBUTES[i]!) ?? -1
      // 着色器里没有用到这个属性（被优化掉）：不启用
      if (location >= 0) {
        context.enableVertexAttribArray(location)
        context.vertexAttribPointer(location, CLOUD_STRIDES[i]!, context.FLOAT, false, 0, 0)
      }
    }
    context.bindVertexArray(null)
    dirty = true
  }

  // 释放点云的缓冲与 VAO
  function disposeCloudBuffers(): void {
    for (const buffer of cloudBuffers)
      context.deleteBuffer(buffer)
    cloudBuffers = []
    if (vao !== null)
      context.deleteVertexArray(vao)
    vao = null
  }

  // 平滑插值：先慢后快再慢，输入夹进 0~1
  function smoothstep(x: number): number {
    const t = Math.min(1, Math.max(0, x))
    return t * t * (3 - 2 * t)
  }

  // 按画布显示尺寸与像素比（受画质档上限和效果的分辨率缩放约束）调整绘制缓冲；画布没有尺寸（被隐藏）返回 false，本帧不画
  function resize(): boolean {
    const cssWidth = canvas.clientWidth
    const cssHeight = canvas.clientHeight
    // 画布没有尺寸：算不出缓冲大小
    if (cssWidth <= 0 || cssHeight <= 0)
      return false
    const dpr = Math.min(typeof window === 'undefined' ? 1 : (window.devicePixelRatio ?? 1), profile.dpr)
    renderScale = dpr * (effect.scale ?? 1)
    const nextWidth = Math.max(1, Math.round(cssWidth * renderScale))
    const nextHeight = Math.max(1, Math.round(cssHeight * renderScale))
    // 尺寸变了才写画布宽高与视口，并要求重绘
    if (nextWidth !== width || nextHeight !== height) {
      width = nextWidth
      height = nextHeight
      canvas.width = width
      canvas.height = height
      context.viewport(0, 0, width, height)
      dirty = true
    }
    return true
  }

  // 先写通用 uniform（分辨率、时间、指针、像素比），再写效果自己给的
  function uploadUniforms(program: GlProgram, extra: UniformMap): void {
    program.uniform('u_resolution', [width, height])
    program.uniform('u_time', time)
    program.uniform('u_pointer', pointer)
    program.uniform('u_pointerAmt', pointerAmount)
    program.uniform('u_px', renderScale)
    for (const key of Object.keys(extra))
      program.uniform(key, extra[key]!)
  }

  // 一帧的绘制：清屏 → 画背景片元 → 画粒子
  function draw(): void {
    const ctx: EffectContext = { params, width, height, time }
    const extra = effect.uniforms?.(ctx) ?? {}

    context.clearColor(0, 0, 0, 0)
    context.clear(context.COLOR_BUFFER_BIT)

    // 效果带背景层：关混合，画一个铺满画布的三角形
    if (backgroundProgram !== null) {
      context.disable(context.BLEND)
      context.useProgram(backgroundProgram.handle)
      uploadUniforms(backgroundProgram, extra)
      context.drawArrays(context.TRIANGLES, 0, 3)
    }

    const spec = effect.particles
    // 没有粒子程序或效果不带粒子：到此为止
    if (particleProgram === null || spec === undefined)
      return

    const drawCount = spec.mode === 'cloud' ? cloudCount : proceduralCount
    // 当前没有粒子要画
    if (drawCount <= 0)
      return

    context.enable(context.BLEND)
    /* 颜色已预乘 alpha：加性发光用 ONE，常规叠加用 1-src_alpha */
    context.blendFunc(context.ONE, spec.blend === 'normal' ? context.ONE_MINUS_SRC_ALPHA : context.ONE)
    context.useProgram(particleProgram.handle)
    uploadUniforms(particleProgram, extra)
    // 点云模式：传形变进度，绑 VAO 画点；程序化模式的位置由着色器算，不需要缓冲
    if (spec.mode === 'cloud') {
      particleProgram.uniform('u_morph', morph)
      // 带行进钩子的效果还要知道上一份、下一份点云各自在不在场
      if (spec.travel !== undefined)
        particleProgram.uniform('u_presence', presence)
      context.bindVertexArray(vao)
      context.drawArrays(context.POINTS, 0, drawCount)
      context.bindVertexArray(null)
    }
    else {
      context.drawArrays(context.POINTS, 0, drawCount)
    }
    context.disable(context.BLEND)
  }

  /**
   * 浏览器每个页面能同时持有的 WebGL 上下文有上限（各家在 16 上下），超了就把最早的那些丢掉。
   * 不 preventDefault，浏览器根本不会尝试恢复；不重建程序，恢复回来的上下文里什么资源都没有。
   */
  function onContextLost(event: Event): void {
    // 上下文被丢：阻止默认行为让浏览器尝试恢复，标记失效，暂停绘制并发一条警告
    event.preventDefault()
    contextLost = true
    reportDiagnostic({
      code: DIAGNOSTIC_CODES.warn,
      level: 'warn',
      message: `[backgrounds] WebGL 上下文丢失（${effect.name}）。同一页面上的画面过多时最早创建的会被丢弃，用不到的请及时 destroy()`,
    })
  }

  // 上下文恢复：旧资源都已作废，丢弃引用后重建程序（上一份点云会随之重传），下一帧重新量尺寸并重绘
  function onContextRestored(): void {
    contextLost = false
    backgroundProgram = null
    particleProgram = null
    disposeCloudBuffers()
    cloudCount = 0
    buildPrograms()
    width = 0
    height = 0
    dirty = true
  }

  // 每帧由调度器调用：先推进指针影响的渐变，再决定要不要重画，推进时间与形变，最后绘制
  function tick(dt: number): void {
    // 已销毁、上下文丢失、被暂停或滚出视口：不画
    if (disposed || contextLost || !playing || !visible)
      return

    // 指针影响强度向目标值渐近（dt 越大靠得越快），足够接近就直接贴上，并要求重绘
    if (pointerAmount !== pointerTarget) {
      const k = dt > 0 ? Math.min(dt * 5, 1) : 1
      pointerAmount += (pointerTarget - pointerAmount) * k
      // 差距小于阈值：直接落到目标，避免无限逼近
      if (Math.abs(pointerTarget - pointerAmount) < 0.002)
        pointerAmount = pointerTarget
      dirty = true
    }

    const step = reduced ? 0 : dt
    // 时间没有推进（减弱动效或 dt 为 0）、没有待重绘、形变也已完成：画面静止，跳过
    if (step === 0 && !dirty && morph >= 1)
      return
    // 画布没有尺寸（被隐藏）：本帧不画
    if (!resize())
      return

    time += step
    // 点云形变进行中：按速率推进，最多到 1
    if (morph < 1 && morphRate > 0)
      morph = Math.min(1, morph + step * morphRate)
    // 行进效果的退场走完了：粒子都已淡出，不再画
    if (morph >= 1 && cloudCount > 0 && presence[1] === 0 && cloudTravels())
      cloudCount = 0

    draw()
    dirty = false
  }

  // 把指针位置换算成画布内 0~1 的坐标（y 轴朝上），并让影响强度渐近 1
  function onPointerMove(event: PointerEvent): void {
    const rect = canvas.getBoundingClientRect()
    // 画布没有尺寸：算不出比例
    if (rect.width <= 0 || rect.height <= 0)
      return
    pointer[0] = (event.clientX - rect.left) / rect.width
    pointer[1] = 1 - (event.clientY - rect.top) / rect.height
    pointerTarget = 1
    dirty = true
  }

  // 指针离开：影响强度渐近 0
  function onPointerLeave(): void {
    pointerTarget = 0
  }

  buildPrograms()

  canvas.addEventListener('webglcontextlost', onContextLost)
  canvas.addEventListener('webglcontextrestored', onContextRestored)

  // 允许指针交互才监听；pointerdown 与 pointermove 同样处理，方便触屏
  if (options.pointer !== false) {
    host.addEventListener('pointermove', onPointerMove)
    host.addEventListener('pointerdown', onPointerMove)
    host.addEventListener('pointerleave', onPointerLeave)
  }

  let observer: IntersectionObserver | null = null
  // 构造器同样从画布所在文档取，理由与上面那处 ResizeObserver 一致
  const canvasView = canvas.ownerDocument?.defaultView
  // 需要离屏暂停且环境支持：画布离开视口（含 160px 余量）就不再画，回来时重绘
  if (options.pauseOffscreen !== false && typeof canvasView?.IntersectionObserver === 'function') {
    observer = new canvasView.IntersectionObserver((entries) => {
      visible = entries[0]?.isIntersecting ?? true
      dirty = true
    }, { rootMargin: '160px' })
    observer.observe(canvas)
  }

  const stopReducedMotion = respectReducedMotion
    ? onMotionPreferenceChange(() => {
        // 全局偏好变了按宿主重新判断：宿主所在容器的 data-motion 仍然优先
        reduced = resolveMotionPreference(target) === 'reduce'
        // 形变走到一半才切到减弱动效：同样直接收尾，不停在半路
        if (reduced)
          morph = 1
        dirty = true
      })
    : (): void => {}

  const leaveScheduler = joinScheduler({ tick })

  const surface: BackgroundSurface = {
    canvas,
    backend: 'webgl2',
    // 当前使用的效果
    get effect(): BackgroundEffect {
      return effect
    },
    // 是否在播放
    get playing(): boolean {
      return playing
    },
    // 换效果：用户设过的参数按新效果的规格重解析，释放点云缓冲并重建着色器程序，下一帧重新量尺寸
    setEffect(next: BackgroundEffect | string): void {
      const resolved = resolveEffect(next)
      // 与当前相同：不重建
      if (resolved === effect)
        return
      effect = resolved
      // 用户设过的值按新效果的规格重解析：新效果没有的键会被丢掉，同名的留下来
      params = resolveParams(effect.params, overrides)
      disposeCloudBuffers()
      cloudCount = 0
      buildPrograms()
      width = 0
      height = 0
    },
    // 合并用户给的参数并重新解析；程序化粒子的数量依赖参数，需要重算
    setParams(patch: Readonly<Record<string, ParamValue>>): void {
      overrides = { ...overrides, ...patch }
      params = resolveParams(effect.params, overrides)
      const spec = effect.particles
      // 程序化粒子：数量可能随参数而变
      if (spec !== undefined && spec.mode === 'procedural') {
        const raw = typeof spec.count === 'function' ? spec.count(params) : spec.count
        proceduralCount = Math.max(0, Math.round(raw * profile.particles))
      }
      dirty = true
    },
    // 返回当前解析后的参数副本
    getParams(): ParamValues {
      return { ...params }
    },
    // 换画质档：像素比与粒子数都随档位变，所以重建程序与缓冲，下一帧重新量尺寸
    setQuality(next: BackgroundQuality): void {
      quality = next
      profile = profileOf(quality)
      disposeCloudBuffers()
      cloudCount = 0
      buildPrograms()
      width = 0
      height = 0
    },
    // 手动设置指针位置（0~1，y 朝上）；active 为 false 表示影响强度淡出
    setPointer(x: number, y: number, active = true): void {
      pointer[0] = x
      pointer[1] = y
      pointerTarget = active ? 1 : 0
      dirty = true
    },
    // 设置点云（可带形变时长）；效果不是点云模式时警告并忽略
    setCloud(cloud: PointCloud, morphOptions?: MorphOptions): void {
      // 效果不用点云：没有地方放这份数据
      if (effect.particles?.mode !== 'cloud') {
        reportDiagnostic({
          code: DIAGNOSTIC_CODES.warn,
          level: 'warn',
          message: `[backgrounds] 效果 ${effect.name} 不使用点云，setCloud 被忽略`,
        })
        return
      }
      uploadCloud(cloud, morphOptions)
    },
    // 开始或恢复播放
    play(): void {
      playing = true
      dirty = true
    },
    // 暂停：调度器仍在跑，但 tick 会直接跳过
    pause(): void {
      playing = false
    },
    // 作废缓存的尺寸，下一帧重新量
    resize(): void {
      width = 0
      height = 0
      dirty = true
    },
    // 销毁：可重复调用；退出调度、撤掉监听、释放 GL 资源并主动释放上下文，自己建的画布一并移除
    destroy(): void {
      // 已销毁过
      if (disposed)
        return
      disposed = true
      leaveScheduler()
      stopReducedMotion()
      observer?.disconnect()
      canvas.removeEventListener('webglcontextlost', onContextLost)
      canvas.removeEventListener('webglcontextrestored', onContextRestored)
      // 与创建时对应：当时挂了监听才摘
      if (options.pointer !== false) {
        host.removeEventListener('pointermove', onPointerMove)
        host.removeEventListener('pointerdown', onPointerMove)
        host.removeEventListener('pointerleave', onPointerLeave)
      }
      disposeCloudBuffers()
      backgroundProgram?.dispose()
      particleProgram?.dispose()
      context.getExtension('WEBGL_lose_context')?.loseContext()
      detachCanvas()
      // 画布是自己建的才移除；调用方传入的画布交还给调用方
      if (ownsCanvas)
        canvas.remove()
    },
  }

  return surface
}

/** WebGL2 缺席时的降级：画布退化成一层静态渐变，接口保持一致。 */
function createFallbackSurface(
  canvas: HTMLCanvasElement,
  ownsCanvas: boolean,
  initialEffect: BackgroundEffect,
  initialOverrides: Record<string, ParamValue>,
  detachCanvas: () => void,
): BackgroundSurface {
  let effect = initialEffect
  let overrides = initialOverrides
  let params = resolveParams(effect.params, overrides)

  // 把效果的降级样式写到画布背景，没提供就透明
  function paint(): void {
    canvas.style.background = effect.fallback?.(params) ?? 'transparent'
  }
  paint()

  return {
    canvas,
    backend: 'css',
    // 当前使用的效果
    get effect(): BackgroundEffect {
      return effect
    },
    playing: false,
    // 换效果：用户设过的参数按新效果的规格重解析，再重写背景
    setEffect(next: BackgroundEffect | string): void {
      effect = resolveEffect(next)
      params = resolveParams(effect.params, overrides)
      paint()
    },
    // 合并用户给的参数并重新解析，再重写背景
    setParams(patch: Readonly<Record<string, ParamValue>>): void {
      overrides = { ...overrides, ...patch }
      params = resolveParams(effect.params, overrides)
      paint()
    },
    getParams: (): ParamValues => ({ ...params }),
    setQuality: (): void => {},
    setPointer: (): void => {},
    setCloud: (): void => {},
    play: (): void => {},
    pause: (): void => {},
    resize: (): void => {},
    // 摘掉画布；传入的画布保留，只清掉写过的背景
    destroy(): void {
      detachCanvas()
      // 画布是自己建的才移除
      if (ownsCanvas)
        canvas.remove()
      else
        canvas.style.background = ''
    },
  }
}
