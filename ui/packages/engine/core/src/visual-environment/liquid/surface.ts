/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 液态面：data-material="liquid" 下浮在内容之上的导航层部件，由组件把自己的部件挂进来。
//
// 皮肤给出完整可用的静态液态面（色调随主题、不透明度取可读下限）。挂进来的部件多三样东西：
//
//   下层判定  滚动、缩放、挂载时读部件下面压着什么，写 data-xh-ink（黑墨 / 白墨域，即浅 / 深色调）
//             与 data-xh-liquid-clarity（均匀下层换通透档）
//   光源方向  细指针移动时把指向指针的单位向量写进 --xh-_liquid-light-x / -y，1px 亮边随之转到朝指针的一侧；
//             减弱动效与粗指针下不跟随，光源留在皮肤缺省的左上方
//   边缘折射  Chromium 内核下把部件的 backdrop-filter 换成一段 SVG 位移滤镜
//   按下形变  按住时面朝手指鼓出、沿指向拉长、另一个方向压扁，拖离时越拉越长（有上限），
//             松手由弹簧带回；写成 --xh-_liquid-deform，组件皮肤拿它当 transform。减弱动效下不形变
//
// 同一文档里的部件共用一套监听与按帧调度；材质轴不是 liquid 时部件留在原样，写过的东西随时撤回，
// 滚动、指针与尺寸监听也不挂（只留一个盯材质轴的观察者）。
// 撤出最后一个部件时整套监听拆掉，滤镜库一并移除。

import type { SpringValue } from '@xihan-ui/motion'
import type { LiquidTone } from './reading'
import { createSpringValue, resolveMotionPreference } from '@xihan-ui/motion'
import { ensureLens, lensLibrary, MAX_REFRACT_HEIGHT, MAX_REFRACT_WIDTH, parseBackdrop, supportsRefraction } from './lens'
import { deformTransform, pullOf } from './press'
import { lightDirection, readBackdrop, relativeLuminance, sampleAt, samplePoints } from './reading'

/** 同一视口里最多这么多个部件同时折射，超出的只取样不折射。 */
const MAX_REFRACTING = 3

interface Tracked {
  tone: LiquidTone | null
}

interface Coordinator {
  add: (el: HTMLElement) => void
  remove: (el: HTMLElement) => void
}

const coordinators = new WeakMap<Document, Coordinator>()

/** 下层会在原地变样的时刻：媒体加载完、CSS 过渡与动画播完。 */
const SETTLE_EVENTS = ['load', 'transitionend', 'animationend'] as const

/** 元素所在的材质轴：最近一层 data-material 声明为 liquid 才算液态档。 */
export function isLiquidMaterial(el: Element): boolean {
  return el.closest('[data-material]')?.getAttribute('data-material') === 'liquid'
}

/** 撤回写过的一切：部件回到皮肤给的静态形态。 */
function release(el: HTMLElement): void {
  el.removeAttribute('data-xh-ink')
  el.removeAttribute('data-xh-liquid-clarity')
  el.style.removeProperty('backdrop-filter')
  el.style.removeProperty('--xh-_liquid-light-x')
  el.style.removeProperty('--xh-_liquid-light-y')
  el.style.removeProperty('--xh-_liquid-deform')
}

/** 正被按住的那一个液态部件：拉扯向量两个分量各一支弹簧，跟手时直接落位，松手时弹回。 */
interface Press {
  el: HTMLElement
  pointerId: number
  center: { x: number, y: number }
  radius: number
  squash: number
  x: SpringValue
  y: SpringValue
}

/** 建一个文档级的液态面协调器：登记部件、按帧合并读写、按需挂监听，没有部件时拆干净并通知 onEmpty。 */
function createCoordinator(doc: Document, win: Window, onEmpty: () => void): Coordinator {
  const members = new Set<HTMLElement>()
  const active = new Map<HTMLElement, Tracked>()
  const canRefract = supportsRefraction(win.navigator)
  const canSample = typeof doc.elementsFromPoint === 'function'

  // 读颜色用的 1×1 画布上下文：undefined 是还没建，null 是建不出来
  let context: CanvasRenderingContext2D | null | undefined
  // 任意 CSS 颜色 → 相对亮度：借画布解析，半透明（alpha < 0.5）的底不算数，返回 null 让调用方继续往祖先找
  const luminanceOf = (color: string): number | null => {
    // 画布第一次用时才建，建不出来就一直是 null
    if (context === undefined) {
      const canvas = doc.createElement('canvas')
      canvas.width = canvas.height = 1
      context = canvas.getContext('2d', { willReadFrequently: true })
    }
    // 没有画布：读不出颜色
    if (!context)
      return null
    context.clearRect(0, 0, 1, 1)
    context.fillStyle = 'rgb(0 0 0 / 0)'
    context.fillStyle = color
    context.fillRect(0, 0, 1, 1)
    const [r, g, b, a] = context.getImageData(0, 0, 1, 1).data
    // 半透明的底色不算下层，交给祖先去找
    if (a! < 128)
      return null
    return relativeLuminance(r! / 255, g! / 255, b! / 255)
  }

  // 这个元素是不是在某个液态部件里面（取样时要绕开部件自己）。
  const exclude = (el: Element): boolean => {
    for (const liquid of active.keys()) {
      if (liquid.contains(el))
        return true
    }
    return false
  }

  const visible = (rect: DOMRect): boolean =>
    rect.width > 0 && rect.height > 0 && rect.bottom > 0 && rect.right > 0 && rect.top < win.innerHeight && rect.left < win.innerWidth

  // 部件变尺寸时重新取样、重算折射；回调里的 schedule 是函数声明，这时已可调用
  const resizer = typeof ResizeObserver === 'function' ? new ResizeObserver(() => schedule({ refract: true, probe: true })) : null

  /** 按材质轴重新分组：轴改成 liquid 的部件开始跟踪，改走的撤回。 */
  // 逐个成员：是否在文档里、材质轴是否为 liquid，决定开始跟踪还是撤回
  function sync(): void {
    for (const el of members) {
      // 已经被摘出文档的成员先不管
      if (!el.isConnected)
        continue
      const liquid = isLiquidMaterial(el)
      // 材质轴变成 liquid 且还没跟踪：开始跟踪并观察尺寸
      if (liquid && !active.has(el)) {
        active.set(el, { tone: null })
        resizer?.observe(el)
      }
      // 材质轴改走且正在跟踪：停止跟踪并撤回写过的一切
      else if (!liquid && active.has(el)) {
        active.delete(el)
        resizer?.unobserve(el)
        release(el)
      }
    }
    // 滚动、指针与尺寸那组文档级监听只在真有液态成员时挂：材质轴是 standard 的页面上，
    // 成员只是登记在册，每个滚动帧、每次指针移动都不该为它们排帧
    listen(active.size > 0)
  }

  // 重新判定每个液态部件下面的色调与通透档，写成 data-xh-ink 与 data-xh-liquid-clarity。
  function probe(): void {
    // 没有液态成员时不取样，连下面那次全文档的 [inert] 查询也省掉
    if (!canSample || active.size === 0)
      return
    // 页面里有 inert 内容（作者自己打的）：它们照样画在下面，命中栈里却没有它们
    const obscured = doc.querySelector('[inert]') !== null
    // 逐个跟踪中的部件：取六个采样点，得出色调与通透档
    for (const [el, state] of active) {
      const rect = el.getBoundingClientRect()
      // 部件不在视口里：不取样
      if (!visible(rect))
        continue
      const samples = samplePoints(rect).map(([x, y]) => sampleAt(doc, x, y, exclude, luminanceOf, obscured))
      const reading = readBackdrop(samples, state.tone)
      // 没读出结论：保持原样
      if (!reading)
        continue
      state.tone = reading.tone
      // 浅色调是黑墨域，深色调是白墨域：墨色域同时是主题边界，按主题取值的液态通道随之落到那一种色调
      const ink = reading.tone === 'light' ? 'dark' : 'light'
      // 只在变化时才写属性
      if (el.getAttribute('data-xh-ink') !== ink)
        el.setAttribute('data-xh-ink', ink)
      // 下层均匀时标记通透档，否则撤掉
      if (reading.clear)
        el.setAttribute('data-xh-liquid-clarity', 'clear')
      else
        el.removeAttribute('data-xh-liquid-clarity')
    }
  }

  // 在支持折射的内核里，把各部件的 backdrop-filter 换成各自规格的 SVG 位移滤镜。
  function refract(): void {
    // 内核不支持折射：什么都不做
    if (!canRefract)
      return
    let refracting = 0
    // 逐个跟踪中的部件
    for (const el of active.keys()) {
      // 先按静态形态读：行内的折射滤镜会遮住皮肤给的模糊与饱和
      el.style.removeProperty('backdrop-filter')
      const rect = el.getBoundingClientRect()
      const style = win.getComputedStyle(el)
      const backdrop = parseBackdrop(style.backdropFilter)
      const fits = rect.width <= MAX_REFRACT_WIDTH && rect.height <= MAX_REFRACT_HEIGHT
      // 没有静态模糊、尺寸超过折射上限、不在视口里或同时折射的已满：保持静态形态
      if (!backdrop || !fits || !visible(rect) || refracting >= MAX_REFRACTING)
        continue
      // 圆角半径取计算值，但不超过半宽半高
      const radius = Math.min(Number.parseFloat(style.borderTopLeftRadius) || 0, rect.width / 2, rect.height / 2)
      // 折射带宽度取令牌值，但不超过短边的 45%
      const bezel = Math.min(Number.parseFloat(style.getPropertyValue('--xh-material-liquid-bezel')) || 0, Math.min(rect.width, rect.height) * 0.45)
      // 带宽为 0：不折射
      if (bezel <= 0)
        continue
      const id = ensureLens(lensLibrary(doc), { width: rect.width, height: rect.height, radius, bezel, ...backdrop })
      // 位移图生成不了：保持静态形态
      if (!id)
        continue
      el.style.setProperty('backdrop-filter', `url(#${id})`)
      refracting++
    }
  }

  let pointer: { x: number, y: number } | null = null

  // 按指针位置给每个部件写光源方向，让亮边朝向指针；指针不在文档里、或减弱动效、或指针正落在中心时撤掉。
  function light(): void {
    // 逐个跟踪中的部件
    for (const el of active.keys()) {
      const direction = pointer && resolveMotionPreference(el) !== 'reduce'
        ? lightDirection(el.getBoundingClientRect(), pointer.x, pointer.y)
        : null
      // 有方向就写，没有就撤
      if (direction) {
        el.style.setProperty('--xh-_liquid-light-x', String(direction[0]))
        el.style.setProperty('--xh-_liquid-light-y', String(direction[1]))
      }
      else {
        el.style.removeProperty('--xh-_liquid-light-x')
        el.style.removeProperty('--xh-_liquid-light-y')
      }
    }
  }

  // 读写都按帧合并：滚动与指针事件一帧里来几次，只量一次、写一次
  let frame = 0
  const pending = { sync: false, probe: false, refract: false, light: false }
  // 合并工作：把本帧要做的几类工作记下，下一帧一次性执行。
  function schedule(work: Partial<typeof pending>): void {
    // 把请求的类别标记为待做
    for (const [key, on] of Object.entries(work) as Array<[keyof typeof pending, boolean]>) {
      if (on)
        pending[key] = true
    }
    // 这一帧已经排过了：只记下，等它统一执行
    if (frame)
      return
    frame = win.requestAnimationFrame(() => {
      frame = 0
      // 取出并清空待做清单，再按依赖顺序执行：先同步成员，再折射，再取样，最后写光源
      const run = { ...pending }
      pending.sync = pending.probe = pending.refract = pending.light = false
      // 同步成员之后所有的都要重做
      if (run.sync)
        sync()
      if (run.sync || run.refract)
        refract()
      if (run.sync || run.probe)
        probe()
      if (run.sync || run.light)
        light()
    })
  }

  // 材质轴可以写在任意祖先上，也可以随时改：盯住文档里所有 data-material 的变化。
  // 同一个观察者顺带盯 data-animating：状态机驱动的平移（轮播翻页、看图惯性）落定时撤掉它，
  // 下层这时才停在新位置上，重读一次
  const axis = typeof MutationObserver === 'function'
    ? new MutationObserver((records) => {
        const material = records.some(record => record.attributeName === 'data-material')
        schedule(material ? { sync: true } : { probe: true })
      })
    : null

  let press: Press | null = null

  // 把当前的拉扯量写成形变变换。
  const writeDeform = (current: Press): void => {
    // 弹回途中部件被撤出或材质轴改走：不再写，形变随 release 一起撤掉
    if (!active.has(current.el)) {
      current.el.style.removeProperty('--xh-_liquid-deform')
      return
    }
    const transform = deformTransform({ x: current.x.value, y: current.y.value }, current.radius, current.squash)
    // 有形变就写，量太小则撤掉
    if (transform)
      current.el.style.setProperty('--xh-_liquid-deform', transform)
    else current.el.style.removeProperty('--xh-_liquid-deform')
  }

  // 指针移动时更新拉扯向量，只响应正在按住的那个指针。
  const follow = (event: PointerEvent): void => {
    // 没有正在按住的部件，或是别的指针：忽略
    if (!press || event.pointerId !== press.pointerId)
      return
    const pull = pullOf(event.clientX - press.center.x, event.clientY - press.center.y, press.radius)
    press.x.set(pull.x)
    press.y.set(pull.y)
  }

  /** 松手或被系统收走：两支弹簧带回原形，停稳后撤掉行内形变。 */
  const letGo = (): void => {
    const current = press
    // 没有正在按住的部件
    if (!current)
      return
    press = null
    // 弹簧带着拉扯量回到 0；没停稳（被打断），或同一部件已有新的按压时不撤，其余情况停稳后撤掉行内形变
    void Promise.all([current.x.to(0), current.y.to(0)]).then((results) => {
      if (results.every(result => result === 'rest') && press?.el !== current.el)
        current.el.style.removeProperty('--xh-_liquid-deform')
    })
  }

  // 按下：找到被按住的液态部件，记下中心、半径与压扁下限，起两支弹簧开始跟手。
  const onPointerDown = (event: PointerEvent): void => {
    // 只响应主键，且目标必须是节点
    if (event.button !== 0 || !(event.target instanceof Node))
      return
    const target = event.target
    let el: HTMLElement | undefined
    // 部件可能嵌套：后找到的（更靠内的）覆盖前面的
    for (const member of active.keys()) {
      if (member.contains(target))
        el = member
    }
    // 减弱动效下不形变：形变是位移
    // 不在任何液态部件里，或用户要求减弱动效：不形变
    if (!el || resolveMotionPreference(el) === 'reduce')
      return
    // 先放掉上一次还没回弹完的按压
    letGo()
    const rect = el.getBoundingClientRect()
    const squash = Number.parseFloat(win.getComputedStyle(el).getPropertyValue('--xh-motion-scale-squash'))
    const current = {
      el,
      pointerId: event.pointerId,
      center: { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 },
      radius: Math.min(rect.width, rect.height) / 2,
      squash: Number.isFinite(squash) ? squash : 1,
    } as Press
    const onUpdate = (): void => writeDeform(current)
    current.x = createSpringValue({ spring: 'toggle', value: 0, target: el, onUpdate })
    current.y = createSpringValue({ spring: 'toggle', value: 0, target: el, onUpdate })
    press = current
    follow(event)
  }
  // 松手或被系统取消：只处理正在按住的那个指针。
  const onPointerEnd = (event: PointerEvent): void => {
    if (press && event.pointerId === press.pointerId)
      letGo()
  }

  const onScroll = (): void => schedule({ probe: true })
  // 下层不滚动也会变：图片、视频加载完，CSS 过渡与动画驱动的翻页、进出场播完，都重读一次
  const onSettle = (): void => schedule({ probe: true })
  const onResize = (): void => schedule({ probe: true, refract: true })
  // 指针移动：先更新按压的拉扯，再记录细指针（鼠标、笔）的位置作为光源。
  const onPointerMove = (event: PointerEvent): void => {
    follow(event)
    // 手指（触屏）没有悬停光源：不记
    if (event.pointerType !== 'mouse' && event.pointerType !== 'pen')
      return
    pointer = { x: event.clientX, y: event.clientY }
    schedule({ light: true })
  }
  const onPointerLeave = (): void => {
    pointer = null
    schedule({ light: true })
  }

  let listening = false
  /** 挂上或摘掉滚动、指针与尺寸监听；由 sync 按有没有液态成员决定。 */
  function listen(on: boolean): void {
    // 状态没变：什么都不做
    if (on === listening)
      return
    listening = on
    // 摘掉监听
    if (!on) {
      doc.removeEventListener('scroll', onScroll, { capture: true })
      for (const type of SETTLE_EVENTS)
        doc.removeEventListener(type, onSettle, { capture: true })
      win.removeEventListener('resize', onResize)
      doc.removeEventListener('pointermove', onPointerMove)
      doc.removeEventListener('pointerdown', onPointerDown, { capture: true })
      doc.removeEventListener('pointerup', onPointerEnd, { capture: true })
      doc.removeEventListener('pointercancel', onPointerEnd, { capture: true })
      doc.documentElement.removeEventListener('pointerleave', onPointerLeave)
      return
    }
    doc.addEventListener('scroll', onScroll, { capture: true, passive: true })
    // 挂上监听：滚动、媒体加载与动画结束、缩放、指针移动、按下、抬起、取消、离开文档
    for (const type of SETTLE_EVENTS)
      doc.addEventListener(type, onSettle, { capture: true, passive: true })
    win.addEventListener('resize', onResize, { passive: true })
    doc.addEventListener('pointermove', onPointerMove, { passive: true })
    doc.addEventListener('pointerdown', onPointerDown, { capture: true, passive: true })
    doc.addEventListener('pointerup', onPointerEnd, { capture: true, passive: true })
    doc.addEventListener('pointercancel', onPointerEnd, { capture: true, passive: true })
    doc.documentElement.addEventListener('pointerleave', onPointerLeave)
  }

  /** 第一个成员登记时只盯材质轴：哪个成员（或它的祖先）改成 liquid，sync 再挂其余监听。 */
  function start(): void {
    axis?.observe(doc.documentElement, { subtree: true, attributes: true, attributeFilter: ['data-material', 'data-animating'] })
  }

  // 拆掉协调器：取消待做的帧、断开所有观察者与监听、停掉弹簧，并移除文档里的滤镜库。
  function stop(): void {
    // 取消已排的下一帧
    if (frame)
      win.cancelAnimationFrame(frame)
    frame = 0
    axis?.disconnect()
    resizer?.disconnect()
    listen(false)
    press?.x.stop()
    press?.y.stop()
    press = null
    doc.querySelector('svg[data-xh-liquid-lenses]')?.remove()
  }

  return {
    // 登记一个成员，并排一次同步
    add(el) {
      // 第一个成员登记时才开始观察材质轴
      if (members.size === 0)
        start()
      members.add(el)
      schedule({ sync: true })
    },
    // 摘掉一个成员：撤回写在它身上的一切；最后一个走了就整体拆掉
    remove(el) {
      // 不在册的成员：什么都不做
      if (!members.delete(el))
        return
      // 正在跟踪的：停止跟踪并撤回写过的一切
      if (active.delete(el)) {
        resizer?.unobserve(el)
        release(el)
      }
      // 最后一个成员走了：整体拆掉并通知上层摘掉这个协调器
      if (members.size === 0) {
        stop()
        onEmpty()
      }
      else {
        // 撤走的可能是最后一个液态成员：重新分组，没有液态成员了就摘掉文档级监听
        schedule({ sync: true })
      }
    },
  }
}

/**
 * 把一个液态部件挂进所在文档的液态面协调器，返回撤出函数。
 * 部件在材质轴为 liquid 时才生效；撤出时写过的属性、行内样式一并撤回。
 */
export function trackLiquidSurface(el: HTMLElement): () => void {
  const doc = el.ownerDocument
  const win = doc.defaultView
  // 部件没有所在的窗口：没有可做的，返回空的撤出函数
  if (!win)
    return () => {}
  let coordinator = coordinators.get(doc)
  // 这个文档还没有协调器：新建并登记，没有成员时它会自行摘掉
  if (!coordinator) {
    coordinator = createCoordinator(doc, win, () => coordinators.delete(doc))
    coordinators.set(doc, coordinator)
  }
  const target = coordinator
  target.add(el)
  let done = false
  return () => {
    // 撤出函数只生效一次
    if (done)
      return
    done = true
    target.remove(el)
  }
}
