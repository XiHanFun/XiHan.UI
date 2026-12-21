/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Anchor, Cleanup, Dep, DismissReason, FocusScopeHandle, Layer, LayerRegistry, PositionEnginePort, PositionOptions, PositionResult, RuntimeConfig, Scope } from '@xihan-ui/core'
import type { PresenceHandle } from '@xihan-ui/core/presence'
import { bindLayerVisual, getActiveElementDeep, overlayKit, prefetchOverlayKit, requireOverlayKit, whenOverlayKit } from '@xihan-ui/core'

// 「浮层 + 候选导航」这一族组件的外壳：进入展开态时定位、入层栈、挂消解层与焦点域，
// 退出时逆序拆。各家不同的那几处（锚点怎么解析、焦点落在哪、归还给谁）由调用方交回调进来。
//
// 消解层、焦点域、滚动锁与背景失活住在 core 的浮层按需块里，第一次打开时才加载（见 core 的
// kernel/structure/overlay-kit）。这里一律经 requireOverlayKit() 取，调用前由 createOverlayKitGate
// 确认已经到了：trackPresenceResources 内置这道闸门，自己管租约的机器（dialog、popover、tour……）各建一道。

/** 资源等浮层按需块的闸门。 */
export interface OverlayKitGate {
  /**
   * 按需块已经到了返回 true；还没到返回 false，并在第一次没到时排下 retry，到了调它一次
   * （之后再没到的调用不再重复排）。retry 多半就是调用方自己：到了重走一遍，以那一刻的状态为准。
   */
  ready: (retry: () => void) => boolean
  /** 撤掉还在排的那一次，之后 ready() 不再排。 */
  dispose: Cleanup
}

/**
 * 建一道等浮层按需块的闸门：资源要在展开时同步建立，按需块没到就先不建，到了调 retry 重走一遍，
 * 以那一刻的展开态为准（等的时候已经关掉就什么也不建，不抢焦点）。
 *
 * 建闸门时顺带登记预取：文档上第一次有交互就在后台取，键盘打开前焦点先到、指针点开前先移进来，
 * 真打开时多半已经到了。不给 doc 时登记在页面文档上；没有 document（SSR / 纯逻辑宿主）时不登记。
 */
export function createOverlayKitGate(doc?: Document | null): OverlayKitGate {
  const target = doc ?? (typeof document === 'undefined' ? null : document)
  // 有文档才登记预取（SSR 与纯逻辑宿主没有）
  if (target)
    prefetchOverlayKit(target)
  let waiting: Cleanup | undefined
  let disposed = false
  return {
    // 按需块到了返回 true；没到就登记等待，到了调 retry 重走一遍，并返回 false
    ready(retry) {
      // 按需块已就绪
      if (overlayKit())
        return true
      // 还没卸载：登记等待（只登记一次）
      if (!disposed) {
        waiting ??= whenOverlayKit(() => {
          waiting = undefined
          // 等到的时候已卸载：不重走
          if (!disposed)
            retry()
        })
      }
      return false
    },
    // 卸载：撤掉等待
    dispose() {
      disposed = true
      const stop = waiting
      waiting = undefined
      stop?.()
    },
  }
}

/** 定位效应的入参。 */
export interface OverlayPositionOptions {
  /** 定位引擎。缺省即不定位——纯逻辑测试、无布局环境与 SSR 都走这一档。 */
  engine: PositionEnginePort | null
  /** 等 DOM 落定的排期，取机器的 flush。 */
  flush: (fn: () => void) => void
  /** 本轮的定位锚点：元素或虚拟锚点。返回 null 即这一轮不挂。 */
  getAnchor: () => Anchor | null
  /** 被定位的浮层容器。返回 null 即这一轮不挂。 */
  getFloating: () => HTMLElement | null
  /** 交给引擎的定位参数，每次挂之前现取。 */
  options: () => PositionOptions
  /** 引擎每次回报位置时调用。 */
  onResult: (result: PositionResult) => void
  /**
   * 露出锚点条目（高亮或已选的那一条），传入浮层节点，一般交给 revealInOverlay。
   * 每挂一轮（打开、换了锚点、换了一张菜单）只在第一次落位后调一次：那时列表高度才是最终的；之后滚到哪儿归用户。
   */
  reveal?: (floating: HTMLElement) => void
  /**
   * 挂之前先把上一轮坐标清掉。不给即保留上一轮的坐标。
   * 每次展开都重新定位的浮层要给：引擎量完之前不算落位，皮肤据此藏着；不清的话重开会按上次的位置判「已落位」，
   * 页面滚过就在旧位置闪一帧。
   */
  clear?: () => void
  /**
   * 收下重挂句柄：换锚点的组件把它记进 refs，之后调一次就重挂一轮。
   * 效应拆除时会再调一次并交 null，让调用方把句柄销掉。
   */
  onSchedule?: (schedule: (() => void) | null) => void
}

/**
 * 定位效应的主体：清坐标 → 取引擎 → 等 DOM 落定 → 挂 → 拆。
 *
 * 必须等 DOM 落定再挂：进入展开态这一刻浮层还带着 hidden、尺寸为 0，此时量出的坐标会错位。
 * 同一拍里的多次请求合并成一次；重挂之前先撤旧订阅，否则引擎的自动跟随会两套坐标轮流写。
 */
export function trackOverlayPosition(o: OverlayPositionOptions): Cleanup | undefined {
  o.clear?.()
  const { engine } = o
  // 没有定位引擎：不挂
  if (!engine)
    return undefined

  let stop: (() => void) | undefined
  let queued = false
  let disposed = false

  // 挂定位：先撤旧订阅，再取浮层与锚点节点，两者都在才交给引擎跟随
  const attach = (): void => {
    queued = false
    // 已卸载
    if (disposed)
      return
    stop?.()
    stop = undefined
    const floating = o.getFloating()
    // 浮层节点还没就位
    if (!floating)
      return
    const anchor = o.getAnchor()
    // 锚点还没就位
    if (!anchor)
      return
    // 这一轮还没做的露出；做过就清掉，组件没要时从一开始就没有
    let reveal = o.reveal
    stop = engine.attach(anchor, floating, o.options(), (result) => {
      o.onResult(result)
      const run = reveal
      reveal = undefined
      // 这一轮第一次落位：等宿主把坐标与限高写进 DOM 再露出锚点条目，等的途中收起了就算了
      if (run)
        o.flush(() => !disposed && run(floating))
    })
  }

  // 排一次挂载：同一拍里合并，等宿主提交后再执行
  const schedule = (): void => {
    // 已排过队或已卸载：忽略
    if (queued || disposed)
      return
    queued = true
    o.flush(attach)
  }

  o.onSchedule?.(schedule)
  schedule()

  return () => {
    disposed = true
    o.onSchedule?.(null)
    stop?.()
  }
}

/** 焦点域里各家不同的那几项；容器每次现取，其他策略缺省为非陷阱、不回绕。 */
export interface OverlayFocusScopeSpec {
  /** 焦点域容器，每次求值现取，容器晚一拍就位也能命中。 */
  container: () => HTMLElement | null
  /** 展开时焦点落在哪；返回 null 则焦点域自行重试到 DOM 就位。 */
  initialFocus?: () => HTMLElement | null
  /** 是否把焦点约束在域内，缺省 false。 */
  trapped?: () => boolean
  /** Tab 走到边界是否回绕，缺省 false。 */
  loop?: boolean
  /** 拆除时是否归还焦点，缺省归还。 */
  restoreFocus?: () => boolean
  /** 归还焦点的落点，缺省回落到建域前的焦点持有者。 */
  restoreTarget?: () => HTMLElement | null
  /** 资源保留期间逻辑重开时使用；建立焦点域时给句柄，释放时归还 null。 */
  onReactivate?: (reactivate: (() => void) | null) => void
}

/** 层效应的入参。 */
export interface OverlayLayerOptions {
  /** 运行时配置。缺省即不挂副作用——无 DOM 环境走这一档，机器状态照常转移。 */
  config: RuntimeConfig | null
  /** 注册本层并返回撤销句柄。缺省即不挂副作用。 */
  registerLayer: (() => { layer: Layer, dispose: Cleanup }) | null
  /** 等宿主提交浮层节点后写入 Registry 派生的视觉层级。 */
  flush?: (fn: () => void) => void
  /** 消解层的回报怎么翻成事件。 */
  onDismiss: (reason: DismissReason) => void
  /** 逻辑层是否仍打开；退场期间为 false 时只占栈顶屏蔽下层，不再重复发关闭意图。 */
  active?: () => boolean
  /** 行为层建立时给出实例，清理时归还 null；多层退出可据此保持严格栈序。 */
  onLayer?: (layer: Layer | null) => void
  /** 要焦点域就把各家不同的那几项交进来；不给即不挂，焦点留在组件原处。 */
  focusScope?: OverlayFocusScopeSpec | null
}

type DeferOverlayCleanup = (cleanup: Cleanup) => void
type RunOverlaySetup = <T>(setup: () => T) => T

export interface LayerTransactionVisualOptions {
  /** 本层登记在哪份层栈里：视觉层级从它派生，释放时也向它问开在本层里的层走了没有。 */
  registry: LayerRegistry
  flush: (fn: () => void) => void
}

/** 开在本层里的层：它们还压在上面时本层先不释放，否则它们会比本层晚释放，层栈报 `core.layer.dispose-not-top`。 */
export interface NestedLayerWatch {
  /** 还有开在本层里的层压在上面；谁开在谁里面以层栈登记时记下的为准。 */
  pending: () => boolean
  /** 订阅层栈变化。通知期间不能改栈，retry 排到通知之后的微任务里。 */
  subscribe: (retry: () => void) => Cleanup
}

/** 监视开在这一层里的层：pending 为真说明还有没退栈的，subscribe 在层栈变化时（微任务里）通知重试 */
function watchNestedLayers(registry: LayerRegistry, layer: Layer): NestedLayerWatch {
  return {
    pending: () => (registry.nestedAbove?.(layer).length ?? 0) > 0,
    subscribe: (retry) => {
      const win = registry.ownerDocument.defaultView ?? globalThis
      return registry.subscribe(() => win.queueMicrotask(retry))
    },
  }
}

/**
 * 行为资源的释放函数，可顺带交出三样：
 * - returnFocus「立即归还焦点」：退场期间资源仍保留，关闭那一刻内容已经 inert，焦点要在那时就交回触发器，不能等资源释放；
 * - reactivate「重新激活焦点域」：退场途中又打开，资源原样复用，失活的焦点域要重新接管（trackPresenceResources 在下一帧调它）；
 * - nested：开在本层里的层走了没有，退场播完要释放时先问它（见 createLayerReleaseGate）。
 */
export type OverlayRelease = Cleanup & { returnFocus?: () => void, reactivate?: () => void, nested?: NestedLayerWatch }

/** 退场播完后的释放闸门。 */
export interface LayerReleaseGate {
  /**
   * 现在可以释放返回 true。开在本层里的层还压在上面返回 false，并订阅层栈，之后层栈每变一次调一次 retry；
   * retry 多半就是调用方自己：重走一遍，以那一刻的状态为准。
   */
  ready: (release: OverlayRelease, retry: () => void) => boolean
  /** 撤掉订阅：重开、卸载时调。 */
  cancel: Cleanup
}

/**
 * 建一道释放闸门：浮层退场播完、要释放层与行为资源时，等开在它里面的层先退栈。
 *
 * 一次层外按下可以把提示和它所在的弹出层一并收起，两层的退场各播各的，谁先播完不一定；父层先释放即乱序。
 * 只等开在本层里的层，后来另开、与本层无关的层压在上面时照常从中间释放。等的期间本层已经关闭、内容已经失活，
 * 留在栈里只占栈位；这时重开沿用原资源，与退场中重开一样。卸载不走这道闸门，资源立即释放。
 */
export function createLayerReleaseGate(): LayerReleaseGate {
  let waiting: Cleanup | undefined
  // 撤掉等待
  const cancel = (): void => {
    const stop = waiting
    waiting = undefined
    stop?.()
  }
  return {
    // 释放前问一下：开在本层里的层都退栈了就返回 true；否则登记等待，层栈变化后调 retry 重试
    ready(release, retry) {
      const nested = release.nested
      // 没有嵌套层，或都已退栈：放行
      if (!nested || !nested.pending()) {
        cancel()
        return true
      }
      waiting ??= nested.subscribe(retry)
      return false
    },
    cancel,
  }
}

export interface ModalLayerResourcesOptions {
  config: RuntimeConfig
  /** 当前层；用于保留位于本层之上的嵌套浮层。 */
  layer: Layer
  /** 当前是否采用模态策略，可在展开生命周期内变化。 */
  enabled: () => boolean
  /** 背景失活时保留的当前层节点、分支和嵌套层。 */
  targets: () => Element[]
  /** 等宿主把浮层节点提交到 DOM 后再建立背景失活。 */
  flush: (fn: () => void) => void
  /** 复用外层事务的失败回滚边界。 */
  run: RunOverlaySetup
}

export interface ModalLayerResources {
  /** 按最新 enabled 值取得或释放模态资源；关闭时撤下的背景失活在这里补回。 */
  sync: () => void
  /**
   * 关闭时当场撤下背景失活（aria-hidden 与模态底板），滚动锁留到退场结束；撤下之后执行 then
   * （归还焦点：焦点不该落进还对读屏藏着的背景里，所以总在撤下之后）。之后又重开即补回背景失活；
   * 资源释放时背景失活随之撤下，焦点由焦点域卸载归还。
   */
  reveal: (then?: () => void) => void
  dispose: Cleanup
}

/** 模态底板的标记属性。 */
const DATA_MODAL_UNDERLAY = 'data-xh-modal-underlay'

/**
 * 模态底板：在本层定位层里垫一块铺满视口的透明板，拦下落到背景上的指针。
 *
 * 背景只打 aria-hidden、不再 inert，底下的按钮与链接照样接得到指针。Dialog 一族有遮罩（层的 surfaces），
 * 遮罩本就铺满视口、点在上面即消解，不再另垫；没有遮罩的模态层（模态 Popover，或没放遮罩的对话框）
 * 由底板兜住：点在底板上即层外交互，消解层照常收起，背景上的控件收不到这次点击，悬停也落不到背景上。
 *
 * 底板是定位层的子节点、z-index:-1：画在本层自己的层叠上下文里、压在内容之下，层号天然跟着本层走，
 * 作者改了浮层层号也不会错位。定位层皮肤普遍 pointer-events:none，底板自己写回 auto。消解层只认
 * 内容节点、分支与遮罩，定位层不算本层，点在底板上照旧判为层外。
 */
function mountModalUnderlay(layer: Layer): Cleanup {
  // 有遮罩（遮罩本身铺满视口）：不再垫底板
  if (layer.surfaces().length)
    return () => {}
  const node = layer.node()
  const parent = node?.parentElement
  // 标准结构里定位层是内容节点的同 scope 直属父节点；没有定位层的结构不垫
  if (!node || !parent || !parent.dataset.scope || parent.dataset.scope !== node.dataset.scope)
    return () => {}
  const underlay = parent.ownerDocument.createElement('div')
  underlay.setAttribute(DATA_MODAL_UNDERLAY, '')
  underlay.setAttribute('aria-hidden', 'true')
  underlay.style.position = 'fixed'
  underlay.style.inset = '0'
  underlay.style.zIndex = '-1'
  underlay.style.pointerEvents = 'auto'
  parent.append(underlay)
  return () => underlay.remove()
}

/**
 * 管理一层可动态切换的模态资源：滚动锁与背景失活同进同退，只有关闭那一刻背景先解除失活。
 * 层登记、消解层与焦点域仍由调用方持有，不因 modal 改值而重建。滚动锁与背景失活取自浮层按需块，
 * 只在层事务里建（那时闸门已经放行）。
 *
 * 背景失活由两件事组成，都不碰背景节点的样式：背景打 aria-hidden（hideOutside），对读屏隐藏；
 * 没有遮罩的层在自己下面垫一块透明底板（mountModalUnderlay），拦下落到背景上的指针。键盘由焦点域
 * 收在浮层里。早先打的是 inert，能一并挡住这几样，代价是整棵背景子树（通常是整个应用根）样式重算，
 * 大页面开、关各几十毫秒，只好推迟到首帧之后；现在两件事都与页面大小无关，展开时随宿主提交当场施加，
 * 关闭时当场撤下。
 */
export function createModalLayerResources(o: ModalLayerResourcesOptions): ModalLayerResources {
  let disposed = false
  let release: Cleanup | undefined
  // 当前这一份背景失活：撤下时置空，补回时重建
  let hidden: Cleanup | undefined
  let revealed = false

  const hideBackground = (): void => {
    o.run(() => {
      // 没有要失活的背景节点
      if (!o.targets().length)
        return
      const showOutside = requireOverlayKit().hideOutside(o.targets, o.config)
      let removeUnderlay: Cleanup
      // 垫底板失败：先把已打的背景失活撤回，再抛错
      try {
        removeUnderlay = mountModalUnderlay(o.layer)
      }
      catch (error) {
        showOutside()
        throw error
      }
      hidden = () => {
        const errors: unknown[] = []
        // 撤销时逐个还原（底板与背景失活），一个失败不影响另一个，异常收集起来
        for (const restore of [removeUnderlay, showOutside]) {
          // 逐个撤销，一个失败不影响另一个
          try {
            restore()
          }
          catch (error) {
            errors.push(error)
          }
        }
        // 一个异常原样抛，多个合并成一个抛
        if (errors.length === 1)
          throw errors[0]
        if (errors.length > 1)
          throw new AggregateError(errors, '[xh] 模态背景失活撤销出现多个异常', { cause: errors[0] })
      }
    })
  }

  // 取得模态资源：加滚动锁、登记清理，并等宿主提交后给背景失活
  const acquire = (): void => {
    const lock = o.run(() => requireOverlayKit().acquireScrollLock({ config: o.config }))
    revealed = false
    let alive = true
    // 释放：先撤背景失活再放滚动锁，收集异常统一抛
    const cleanup = (): void => {
      // 已释放过
      if (!alive)
        return
      alive = false
      const errors: unknown[] = []
      // 先撤背景失活
      try {
        const restore = hidden
        hidden = undefined
        restore?.()
      }
      catch (error) {
        errors.push(error)
      }
      // 再放滚动锁
      try {
        lock.dispose()
      }
      catch (error) {
        errors.push(error)
      }
      // 一个异常原样抛
      if (errors.length === 1)
        throw errors[0]
      // 多个异常合并成一个抛出
      if (errors.length > 1)
        throw new AggregateError(errors, '[xh] 模态浮层资源清理出现多个异常', { cause: errors[0] })
    }
    release = cleanup

    // 等宿主把浮层节点提交到 DOM：targets 与定位层这时才在
    o.flush(() => {
      // 已卸载、这份资源已换掉、模态已关闭，或背景失活已撤下 / 已在：不处理
      if (disposed || !alive || release !== cleanup || !o.enabled() || revealed || hidden)
        return
      hideBackground()
    })
  }

  // 按模态是否生效同步资源：生效且还没取得就取得；关上后资源释放前又重开就补回背景失活；不生效就释放
  const sync = (): void => {
    // 已卸载
    if (disposed)
      return
    // 模态生效
    if (o.enabled()) {
      // 还没取得资源：取得
      if (!release) {
        acquire()
      }
      else if (revealed) {
        // 关上之后、资源释放之前又重开：补回背景失活
        revealed = false
        const current = release
        o.flush(() => {
          // 期间没卸载、没换资源、没再次撤下，背景失活还没补回且仍生效：补回
          if (!disposed && release === current && !revealed && !hidden && o.enabled())
            hideBackground()
        })
      }
    }
    else {
      const cleanup = release
      release = undefined
      cleanup?.()
    }
    // 模态资源与视觉 lane 读取同一份 enabled/isModal 事实；适配器无需另写回层对象。
    o.config.layerRegistry.sync(o.layer)
  }

  return {
    sync,
    // 关闭那一刻先解除背景失活（资源仍留到退场播完），然后调 then
    reveal(then) {
      // 已卸载、没有资源，或已解除过：不重复
      if (!disposed && release && !revealed) {
        revealed = true
        const restore = hidden
        hidden = undefined
        restore?.()
      }
      then?.()
    },
    // 卸载：释放资源
    dispose() {
      // 已卸载过
      if (disposed)
        return
      disposed = true
      const cleanup = release
      release = undefined
      cleanup?.()
    },
  }
}

/**
 * 以 layer 登记为第一项资源执行同步初始化。setup 抛错时立即逆序回滚；成功时返回同一份
 * 幂等逆序 cleanup。这样 effect 尚未把 cleanup 交给机器前也不会留下半初始化层。
 * 给了 visual 时 cleanup 带着 nested：退场播完要释放时，调用方据此等开在本层里的层先退栈。
 */
export function setupLayerTransaction(
  registerLayer: () => { layer: Layer, dispose: Cleanup },
  setup: (layer: Layer, defer: DeferOverlayCleanup, run: RunOverlaySetup) => void,
  visual?: LayerTransactionVisualOptions,
): OverlayRelease {
  const registration = registerLayer()
  const cleanups: Cleanup[] = [registration.dispose]
  let accepting = true
  let disposed = false

  // 逆序执行登记的清理，一个抛错不影响其余，异常收集起来统一抛
  const dispose = (): void => {
    // 已释放过
    if (disposed)
      return
    disposed = true
    const errors: unknown[] = []
    // 逆序弹出并执行
    while (cleanups.length) {
      // 一个清理抛错不影响其余
      try {
        cleanups.pop()!()
      }
      catch (error) {
        errors.push(error)
      }
    }
    // 一个异常原样抛，多个合并成一个抛
    if (errors.length === 1)
      throw errors[0]
    if (errors.length > 1)
      throw new AggregateError(errors, '[xh] 浮层资源清理出现多个异常')
  }

  // 登记一条清理；初始化完成之后不再接受
  const defer: DeferOverlayCleanup = (cleanup) => {
    // 初始化已完成：不能再登记
    if (!accepting)
      throw new Error('[xh] 浮层初始化完成后不能再登记 cleanup')
    cleanups.push(cleanup)
  }

  // 初始化失败：回滚已登记的资源再抛原错；回滚也失败就合并抛出
  const rollback = (setupError: unknown): never => {
    try {
      dispose()
    }
    catch (rollbackError) {
      throw new AggregateError([setupError, rollbackError], '[xh] 浮层初始化与回滚同时失败')
    }
    throw setupError
  }

  // 在事务里执行一项初始化任务；抛错立即回滚
  const run: RunOverlaySetup = (task) => {
    // 已释放：不能再初始化
    if (disposed)
      throw new Error('[xh] 浮层资源已释放，不能继续初始化')
    try {
      return task()
    }
    catch (setupError) {
      return rollback(setupError)
    }
  }

  // 给了 visual 就先把层的视觉 lane 绑上
  try {
    if (visual) {
      defer(bindLayerVisual({
        registry: visual.registry,
        layer: registration.layer,
        flush: task => visual.flush(() => {
          // 等宿主提交时事务若已释放就不再执行
          if (!disposed)
            run(task)
        }),
      }))
    }
    setup(registration.layer, defer, run)
    accepting = false
    return visual
      ? Object.assign(dispose, { nested: watchNestedLayers(visual.registry, registration.layer) })
      : dispose
  }
  catch (setupError) {
    accepting = false
    return rollback(setupError)
  }
}

/** Presence 与行为资源共享生命周期时的输入。 */
export interface PresenceResourceOptions {
  /** 视觉 Presence；缺省（SSR/纯逻辑宿主）时逻辑关闭立即释放。 */
  presence: PresenceHandle | null | (() => PresenceHandle | null)
  /** 当前逻辑展开态，也是机器 tracker 的依赖。 */
  open: Dep
  /** 注册机器 tracker。 */
  track: (deps: Dep[], fn: () => void) => void
  /**
   * 获取本轮 Layer、DismissableLayer 与可选 FocusScope 等行为资源。
   * 返回的释放函数带 returnFocus 时，逻辑关闭那一刻即调用它归还焦点；
   * 带 nested 时（setupLayerTransaction、trackOverlayLayer 给的都带），退出完成后等开在本层里的层先退栈再释放。
   */
  acquire: () => OverlayRelease | undefined
  /** 退场尚未完成便重开时调用：焦点域之外还要补回的能力（如背景失活）。焦点域由下面两项排期自己重新激活。 */
  onReopen?: () => void
  /**
   * 等宿主把这一轮提交到 DOM 的排期，取机器的 flush。与 scope 同给时，退场途中重开会在提交之后的下一帧
   * 调资源的 reactivate：那时仍展开、租约也还是同一份才调，期间又关上或换了一份资源就不调。
   */
  flush?: (fn: () => void) => void
  /** 取下一帧的窗口，取机器的 scope。 */
  scope?: { getWin: () => Window }
  /** 退场播完、资源释放之后通知（逻辑仍关着才通知）：Dialog 的 onExitComplete 在这里发。按需块到之前就关了、没取过资源的也在退场播完时通知。 */
  onReleased?: () => void
  /** 退场途中重开时是否丢掉原资源重建：资源建立时依据的策略变了（Dialog 的 role）就要重建。 */
  shouldRebuildOnReopen?: () => boolean
  /** 浮层按需块的预取挂在哪个文档上；缺省挂在页面文档上。 */
  doc?: Document | null
  /** 退出完成后是否可以立即释放；多层菜单用它等待本层重新成为栈顶。 */
  canRelease?: () => boolean
  /** canRelease 为 false 时订阅释放条件变化。 */
  onReleaseReady?: (retry: () => void) => Cleanup
}

/**
 * 让浮层行为资源跟 Presence 的真实退场共享一份租约：
 * - 展开时至多 acquire 一次；
 * - 逻辑关闭但 Presence 仍 rendered 时继续持有；
 * - 退出完成后释放；开在本层里的层还压在上面时等它们先退栈（见 createLayerReleaseGate），卸载时不等；
 * - 中途重开复用原资源，并通知调用方恢复需重新激活的能力。
 *
 * acquire 用到的消解层、焦点域在浮层按需块里：展开时还没到就先不 acquire，到了按那一刻的展开态重走一遍。
 * 有 document 的宿主才有这道闸门；SSR 与纯逻辑宿主的 acquire 本来就不建资源，照旧同步调。
 */
export function trackPresenceResources(o: PresenceResourceOptions): Cleanup {
  let disposed = false
  let release: OverlayRelease | undefined
  let lastOpen = false
  let presence: PresenceHandle | null = null
  let offExit: Cleanup | undefined
  let offReleaseReady: Cleanup | undefined
  const gate = typeof document === 'undefined' ? null : createOverlayKitGate(o.doc)
  const releaseGate = createLayerReleaseGate()
  // 这一轮展开过、但按需块没到所以还没取资源
  let unacquired = false

  // 退场结束后尝试释放资源：仍展开或已卸载则不做；没取到资源就关了的只通知；暂不能释放或开在本层里的层还没退栈就登记等待，之后重试
  const finish = (): void => {
    // 仍展开或已卸载：不释放
    if (disposed || o.open())
      return
    // 没有资源可释放：按需块到之前就关了的照样通知退场完成，其余不做
    if (!release) {
      if (unacquired) {
        unacquired = false
        o.onReleased?.()
      }
      return
    }
    // 调用方说现在不能释放：登记等待就绪后再试
    if (o.canRelease && !o.canRelease()) {
      offReleaseReady ??= o.onReleaseReady?.(finish)
      return
    }
    // 开在本层里的层还没退栈：等它们
    if (!releaseGate.ready(release, finish))
      return
    const stopWaiting = offReleaseReady
    offReleaseReady = undefined
    stopWaiting?.()
    const cleanup = release
    release = undefined
    cleanup()
    // 释放完且期间没有重开：通知已释放
    if (!disposed && !o.open() && !release)
      o.onReleased?.()
  }
  // 取当前的 Presence 句柄；换了就重新订阅它的退场完成
  const syncPresence = (): PresenceHandle | null => {
    const next = typeof o.presence === 'function' ? o.presence() : o.presence
    // 没换：沿用
    if (next === presence)
      return presence
    offExit?.()
    presence = next
    offExit = presence?.onExitComplete(finish)
    return presence
  }
  // 退场中重开：焦点域失活着，等这一轮提交到 DOM 之后的下一帧再让它重新接管
  const scheduleReactivate = (): void => {
    const target = release
    // 没有可重新激活的资源，或缺 flush / scope：不处理
    if (!target?.reactivate || !o.flush || !o.scope)
      return
    const win = o.scope.getWin()
    o.flush(() => win.requestAnimationFrame(() => {
      // 一帧后仍是同一份资源且仍展开：重新激活焦点域
      if (!disposed && release === target && o.open())
        target.reactivate?.()
    }))
  }
  // 按开合同步资源：展开时（必要时等按需块到位）取得或复用资源；收起时归还焦点，Presence 已不渲染则立即走释放流程
  const sync = (): void => {
    // 已卸载
    if (disposed)
      return
    const open = Boolean(o.open())
    const currentPresence = syncPresence()
    let reopening = open && !lastOpen && release !== undefined
    const closing = !open && lastOpen
    lastOpen = open
    // 展开：撤掉等待中的释放，必要时重建资源，取得资源；退场中重开则通知并重新激活焦点域
    if (open) {
      const stopWaiting = offReleaseReady
      offReleaseReady = undefined
      stopWaiting?.()
      releaseGate.cancel()
      // 资源依据的策略在退场途中变了：丢掉原资源，按这一次重新建
      if (reopening && o.shouldRebuildOnReopen?.()) {
        const cleanup = release
        release = undefined
        cleanup?.()
        reopening = false
      }
      currentPresence?.update(true)
      // 按需块还没到：先不取，到了重走一遍
      if (!release && gate && !gate.ready(sync)) {
        unacquired = true
        return
      }
      unacquired = false
      release ??= o.acquire()
      // 退场途中重开：通知调用方恢复需重新激活的能力
      if (reopening) {
        o.onReopen?.()
        scheduleReactivate()
      }
      return
    }
    // 关闭那一刻归还焦点：资源要留到退场播完，焦点不能跟着等
    if (closing)
      release?.returnFocus?.()
    if (!currentPresence || !currentPresence.rendered)
      finish()
  }
  // 卸载时释放资源：调用方暂不允许释放就等就绪再放（这条路径不等层栈）
  const disposeRelease = (): void => {
    const cleanup = release
    release = undefined
    // 没有资源
    if (!cleanup)
      return
    // 可以立即释放，或没提供就绪通知：直接放
    if (!o.canRelease || o.canRelease() || !o.onReleaseReady) {
      cleanup()
      return
    }
    let released = false
    let stop: Cleanup | undefined
    // 就绪后释放，只放一次
    const retry = (): void => {
      // 已经放过，或还不能放：等下次就绪
      if (released || !o.canRelease?.())
        return
      released = true
      stop?.()
      cleanup()
    }
    stop = o.onReleaseReady(retry)
    retry()
  }

  try {
    o.track([o.open], sync)
    sync()
  }
  catch (error) {
    disposed = true
    gate?.dispose()
    offExit?.()
    offReleaseReady?.()
    releaseGate.cancel()
    disposeRelease()
    throw error
  }

  return () => {
    // 已卸载过：不重复
    if (disposed)
      return
    disposed = true
    gate?.dispose()
    offExit?.()
    offReleaseReady?.()
    releaseGate.cancel()
    disposeRelease()
  }
}

/**
 * 层效应的主体：入层栈 → 挂消解层 → 挂焦点域，拆时逆序。
 *
 * 层只在展开期间入栈，常驻会占死栈顶把它下面每一层的 Escape 堵死。
 * 消解层与焦点域绑在同一个效应里，三者生命周期必须一致。
 * 调用前浮层按需块须已经到了：经 trackPresenceResources 调即有闸门，直接调的自己建一道 createOverlayKitGate。
 */
export function trackOverlayLayer(o: OverlayLayerOptions): OverlayRelease | undefined {
  const { config, registerLayer } = o
  // 缺配置或缺登记函数：不挂层
  if (!config || !registerLayer)
    return undefined

  const kit = requireOverlayKit()
  let focusScope: FocusScopeHandle | null = null
  const cleanup = setupLayerTransaction(registerLayer, (layer, defer) => {
    o.onLayer?.(layer)
    defer(() => o.onLayer?.(null))
    const dismiss = kit.createDismissLayer({
      config,
      layer,
      // Escape 消解：这一层不是活动层时拦住
      onEscapeKeyDown: (event) => {
        if (o.active && !o.active())
          event.preventDefault()
      },
      // 层外交互：这一层不是活动层时拦住
      onInteractOutside: (event) => {
        if (o.active && !o.active())
          event.preventDefault()
      },
      // 消解：没有活动层限制，或这一层是活动层，才通知组件收起
      onDismiss: (reason) => {
        if (!o.active || o.active())
          o.onDismiss(reason)
      },
    })
    defer(() => dismiss.dispose())

    const spec = o.focusScope
    // 组件要求焦点域：创建并登记它，卸载时撤销
    if (spec) {
      const focus = kit.createFocusScope({
        config,
        layer,
        flush: o.flush,
        container: spec.container,
        trapped: spec.trapped ?? (() => false),
        loop: spec.loop ?? false,
        initialFocus: spec.initialFocus,
        restoreFocus: spec.restoreFocus,
        restoreTarget: spec.restoreTarget,
      })
      spec.onReactivate?.(focus.reactivate)
      focusScope = focus
      defer(() => {
        spec.onReactivate?.(null)
        // 登记的还是这一份焦点域才清引用
        if (focusScope === focus)
          focusScope = null
        focus.dispose()
      })
    }
  }, { registry: config.layerRegistry, flush: o.flush ?? (task => task()) })
  return Object.assign(() => cleanup(), {
    returnFocus: () => focusScope?.returnFocus(),
    reactivate: () => focusScope?.reactivate(),
    nested: cleanup.nested,
  })
}

/** 取回离场条目丢下的焦点要的几样。 */
export interface ReclaimLostFocusOptions {
  scope: Scope
  flush: (fn: () => void) => void
  /** 浮层此刻是否仍展开；落定前收起的不取回。 */
  open: () => boolean
  /** 机器记着的锚点此刻在 DOM 里的条目；不在窗口里或没有锚点时返回 null。 */
  anchor: () => HTMLElement | null
  /** 锚点条目不在 DOM 里时的落点：列表、树或菜单内容面这类接得住方向键的容器，与没有锚点时展开的落点同一个。 */
  fallback: () => HTMLElement | null
}

/**
 * 持有焦点的条目离场（虚拟滚动滚出窗口、节点重建，或数据换掉）后，浏览器把焦点退回 body，浮层里的键盘随之全部失灵。
 * 等 DOM 落定后取回：锚点条目还在就给它，不在了就给容器本体——键盘事件照旧冒泡到浮层，方向键从机器记着的锚点接着走。
 * 只聚焦、不滚动，用户刚滚到的位置不被拽走。
 */
export function reclaimLostFocus(o: ReclaimLostFocusOptions): void {
  o.flush(() => {
    // 落定前浮层已收起：焦点归还由焦点域管
    if (!o.open())
      return
    // 按整个文档看而不是组件所在的根：组件住在 ShadowRoot 里时，焦点在外面别的控件上，影子根里同样是空的
    const doc = o.scope.getDoc()
    const active = getActiveElementDeep(doc)
    // 焦点有着落（新条目接住了，或用户去了别处）：不抢
    if (active && active !== doc.body)
      return
    const target = o.anchor() ?? o.fallback()
    target?.focus({ preventScroll: true })
  })
}

/** 消解层回报的原因翻成关闭事件的来源：Escape 是 esc，其余（层外按下、层外聚焦）都算层外交互。 */
export function dismissCloseSrc(reason: DismissReason): 'esc' | 'interact-outside' {
  return reason === 'escape-key' ? 'esc' : 'interact-outside'
}

/** 消解层的标准映射：Escape 与层外交互都收起，只在关闭原因上分开。 */
export function overlayCloseOnDismiss(
  send: (event: { type: 'CLOSE', src: 'esc' | 'interact-outside' }) => void,
): (reason: DismissReason) => void {
  return reason => send({ type: 'CLOSE', src: dismissCloseSrc(reason) })
}
