/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// @xihan-ui/react/behavior —— 行为原语的 React 包装。
//
// @xihan-ui/core 里的原语都是框架无关的：收一份配置与 DOM 输入，返回一个要自己
// 释放的句柄。React 包装把建立、节点换代与释放对齐到提交生命周期，不改原语语义。
//
// 与主入口分开：自建浮层才用得上这一层，不用的应用不必把它压进主入口的体积。
// 需要层栈仪式的那几个（消解层、焦点域、背景失活）不在这里——
// 它们要按顺序接四五个东西，接错的表现是「点子菜单父层跟着关」这种不报错的怪症，
// 那种场景请直接用库里现成的浮层组件。
import type {
  Breakpoint,
  HoverIntentOptions as CoreHoverIntentOptions,
  RuntimeConfig,
  ScrollMetrics,
  ScrollTrackerOptions,
  StickToBottomOptions,
  StickToBottomState,
  Typeahead,
  TypeaheadOptions,
} from '@xihan-ui/core'
import {
  acquireScrollLock,
  createScrollTracker,
  createStickToBottom,
  createTypeahead,
  observeBreakpoint,
  trackHoverIntent,
} from '@xihan-ui/core'
import { useEffect, useRef, useState } from 'react'
import { useIsomorphicLayoutEffect } from './runtime/layout-effect'

/**
 * 按需加解滚动锁。锁是引用计数的，多处同时加锁不会互相干扰。
 *
 * 锁定哪个元素由 `config.scrollRoot()` 决定；宿主把滚动移入内容容器
 * （body 自身不滚动）时必须在配置中注入，否则锁定的是不滚动的元素。
 */
export function useScrollLock(active: boolean, config: RuntimeConfig): void {
  // 配置每渲染都可能是新对象，锁只跟着开关走：现读那一份，别让它成为解锁重锁的理由
  const latest = useRef(config)
  latest.current = config
  useIsomorphicLayoutEffect(() => {
    // 没开锁：不加锁；开关变回 false 时上一轮的清理会自动解锁
    if (!active)
      return
    const handle = acquireScrollLock({ config: latest.current })
    return () => handle.dispose()
  }, [active])
}

/**
 * 悬停意图：进入触发器停留足够时长才报告展开，离开时按安全三角判断是否正朝浮层移动。
 * 用于自建的悬停浮层，省去斜向划向子菜单时中途关闭这类手写延时。
 */
export interface UseHoverIntentOptions extends Omit<CoreHoverIntentOptions, 'trigger'> {
  /** 当前悬停宿主；节点暂时不渲染时返回 null。 */
  getTriggerEl: () => HTMLElement | null
}

interface HoverIntentBinding {
  trigger: HTMLElement
  ownerDocument: Document
  openDelay: number | undefined
  closeDelay: number | undefined
  buffer: number | undefined
  stop: () => void
}

/** 在触发器上跟踪悬停意图：延时判定该打开还是该关闭，再交给 onOpenIntent / onCloseIntent；卸载时释放。 */
export function useHoverIntent(options: UseHoverIntentOptions): void {
  const latest = useRef(options)
  const binding = useRef<HoverIntentBinding | null>(null)

  const release = (): void => {
    binding.current?.stop()
    binding.current = null
  }

  // 每次已提交渲染后比较真正决定绑定身份的值；回调与 content getter 由 latest 转发，
  // 不会为普通闭包换代取消正在进行的悬停计时。
  useIsomorphicLayoutEffect(() => {
    latest.current = options
    const trigger = options.getTriggerEl()
    // null 表示这一帧没有可绑定节点；后续提交出现节点时会重新建立。
    if (trigger === null) {
      release()
      return
    }
    const previous = binding.current
    const ownerDocument = trigger.ownerDocument
    // 触发器、所在文档与三个时间参数都没变：沿用现有绑定，不打断进行中的悬停计时
    if (previous
      && previous.trigger === trigger
      && previous.ownerDocument === ownerDocument
      && Object.is(previous.openDelay, options.openDelay)
      && Object.is(previous.closeDelay, options.closeDelay)
      && Object.is(previous.buffer, options.buffer)) {
      return
    }

    release()
    const stop = trackHoverIntent({
      trigger,
      getContentEl: () => latest.current.getContentEl(),
      getHoverBranches: () => latest.current.getHoverBranches?.() ?? [],
      openDelay: options.openDelay,
      closeDelay: options.closeDelay,
      buffer: options.buffer,
      onOpenIntent: () => latest.current.onOpenIntent(),
      onCloseIntent: () => latest.current.onCloseIntent(),
    })
    binding.current = {
      trigger,
      ownerDocument,
      openDelay: options.openDelay,
      closeDelay: options.closeDelay,
      buffer: options.buffer,
      stop,
    }
  })

  useIsomorphicLayoutEffect(() => () => release(), [])
}

/** 观察滚动容器的位置与尺寸，值变化时才回调。返回最近一次测得的值。 */
export function useScrollTracker(options: ScrollTrackerOptions): ScrollMetrics | null {
  const [metrics, setMetrics] = useState<ScrollMetrics | null>(null)
  const latest = useRef(options)
  latest.current = options
  useEffect(() => {
    const handle = createScrollTracker({
      ...latest.current,
      onChange: (next) => {
        setMetrics(next)
        latest.current.onChange?.(next)
      },
    })
    return () => handle.dispose()
  }, [])
  return metrics
}

export interface StickToBottom {
  /** 当前贴底状态，随原语的回调更新。 */
  state: StickToBottomState | null
  /** 滚动到底部并恢复粘附，默认 'smooth'，reducedMotion 为真时强制 'instant'。 */
  scrollToBottom: (behavior?: 'smooth' | 'instant') => void
  /** 重新读取 scrollEl / contentEl，节点变化时解绑重绑。 */
  retarget: () => void
}

/**
 * 内容增长时保持粘底，用户向上滚动后即停止跟随。
 *
 * 原语在建立时就绑定一次，而首帧 ref 仍为 null，因此每次提交后重新读取一遍节点：
 * 节点更换后解绑重绑，不重绑等于未挂载。
 */
export function useStickToBottom(options: StickToBottomOptions): StickToBottom {
  const [state, setState] = useState<StickToBottomState | null>(null)
  const latest = useRef(options)
  latest.current = options
  const handle = useRef<ReturnType<typeof createStickToBottom> | null>(null)

  useEffect(() => {
    handle.current = createStickToBottom({
      ...latest.current,
      onChange: (next) => {
        setState(next)
        latest.current.onChange?.(next)
      },
    })
    return () => {
      handle.current?.dispose()
      handle.current = null
    }
  }, [])

  // 不给依赖数组：每次提交后重读节点，换了就重绑
  const nodes = useRef<[Element | null, Element | null]>([null, null])
  useEffect(() => {
    const next: [Element | null, Element | null] = [latest.current.scrollEl(), latest.current.contentEl()]
    // 滚动节点与内容节点都没换：不用重绑
    if (next[0] === nodes.current[0] && next[1] === nodes.current[1])
      return
    nodes.current = next
    handle.current?.retarget()
  })

  return {
    state,
    scrollToBottom: behavior => handle.current?.scrollToBottom(behavior),
    retarget: () => handle.current?.retarget(),
  }
}

/**
 * 当前视口所在的断点档（base / sm / md / lg / xl）。宽度取断点令牌 `--xh-breakpoint-*`，
 * 与皮肤的断点同一份；首次渲染（含服务端渲染）是 'base'，提交后在绘制前读一次实际宽度，跨档时重渲染。
 */
export function useBreakpoint(): Breakpoint {
  const [current, setCurrent] = useState<Breakpoint>('base')
  useIsomorphicLayoutEffect(() => {
    const observer = observeBreakpoint({ onChange: setCurrent })
    setCurrent(observer.current)
    return () => observer.dispose()
  }, [])
  return current
}

/** 连续输入字母跳转到匹配项的缓冲，超时自动清空。 */
export function useTypeahead(options: TypeaheadOptions = {}): Typeahead {
  const [typeahead] = useState(() => createTypeahead(options))
  useEffect(() => () => typeahead.clear(), [typeahead])
  return typeahead
}
