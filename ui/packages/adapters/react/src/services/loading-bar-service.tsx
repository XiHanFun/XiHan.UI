/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 全局命令式顶部进度条：自带一个挂到 body 的宿主树，
// start/finish 在任意模块作用域可调（路由守卫、请求拦截器），不要求调用点在组件树内。
// 组件树内的组合用法仍走 XhLoadingBarRoot。
import type { Tone } from '@xihan-ui/core'
import type { LoadingBarTranslations } from '@xihan-ui/headless'
import type { ReactNode } from 'react'
import type { Root } from 'react-dom/client'
import type { XhConfigSource } from './service-config'
import { ensurePortalRoot } from '@xihan-ui/core'
import { connectLoadingBar, createLoadingBarServiceController, loadingBarMachine } from '@xihan-ui/headless'
import { useSyncExternalStore } from 'react'
import { XhConfigProvider } from '../config/config'
import { reactNormalize } from '../runtime/normalize-props'
import { useMachine } from '../runtime/use-machine'
import { mountServiceHost } from './mount-host'
import { createServiceConfig } from './service-config'

/** 文案可以传常量，也可以传取值函数：运行期跟随切换语言。 */
export type LoadingBarTranslationsSource
  = | Partial<LoadingBarTranslations>
    | (() => Partial<LoadingBarTranslations>)

export interface LoadingBarServiceOptions {
  /** 正常收尾的语气，默认 brand。 */
  tone?: Tone
  /** error() 收尾使用的语气，默认 danger：出错的收尾要与正常收尾区分开。 */
  errorTone?: Tone
  height?: string | number
  trickle?: boolean
  trickleSpeed?: number
  startValue?: number
  fadeDuration?: number
  translations?: LoadingBarTranslationsSource
  /**
   * 提供给进度条子树的全局配置。
   * 本服务自带宿主树，无法接收组件树中的 XhConfigProvider，需要与应用同语言时从这里提供；
   * 传取值函数即可在运行期跟随切换语言，也可以之后用 setConfig 推送。
   */
  config?: XhConfigSource
  /** 宿主容器；未提供时在 body 下新建一个。 */
  target?: HTMLElement
}

export interface LoadingBarService {
  /** 在途计数 +1；从 0 起跳即开始爬升。 */
  start: () => void
  /** 在途计数 -1（夹取到 0，多次调用不会变负）；归零才收尾。 */
  finish: () => void
  /** 强制归零并以 errorTone 收尾。 */
  error: () => void
  /** 无论还剩多少笔在途一律收尾（路由跳转时使用）。 */
  finishAll: () => void
  /** 切换为确定进度：提供值时按值显示，内部爬升停止；再次 start() 回到不确定。 */
  set: (value: number) => void
  /** 更换全局配置源。 */
  setConfig: (next: XhConfigSource) => void
  /** 卸载宿主树并移除容器。 */
  dispose: () => void
}

/** 创建命令式加载条服务：宿主树挂在独立的 React 根上，start / finish / error 等命令经控制器驱动进度。 */
export function createLoadingBarService(options: LoadingBarServiceOptions = {}): LoadingBarService {
  // 服务只能在客户端建；服务端渲染阶段直接报错
  if (typeof document === 'undefined')
    throw new Error('[xh] createLoadingBarService 需要 document；SSR 里请等到客户端再创建')

  const { target, config, tone = 'brand', errorTone = 'danger', translations, ...barProps } = options
  const holder = target ?? document.createElement('div')
  // 没指定 target：自建容器挂到公共 Portal 根下
  if (!target)
    ensurePortalRoot(document).append(holder)

  const configSource = createServiceConfig(config)

  // 宿主树在组件树之外，核心状态变化通过端口推给它重渲。
  let version = 0
  const subs = new Set<() => void>()
  // 状态变化：版本号加一并通知宿主重渲
  const notify = (): void => {
    version += 1
    for (const fn of subs) fn()
  }
  const subscribe = (fn: () => void): (() => void) => {
    subs.add(fn)
    return () => void subs.delete(fn)
  }
  const controller = createLoadingBarServiceController({ tone, errorTone, onStateChange: notify })

  // 宿主组件：订阅版本号重渲，用控制器当前的状态驱动加载条机器
  function Host(): ReactNode {
    useSyncExternalStore(subscribe, () => version, () => version)
    const state = controller.state
    // 直接从 api 渲染那三层，不走部件组件：这棵子树固定且全归服务自己拥有，
    // 经上下文传 api 什么也没换来，却把「跨模块上下文必须对得上」加成了一条本可以没有的前提
    const service = useMachine(loadingBarMachine, () => ({
      ...barProps,
      loading: state.pending > 0,
      tone: state.tone,
      value: state.value,
      translations: typeof translations === 'function' ? translations() : translations,
    }))
    const api = connectLoadingBar(service, reactNormalize)
    return (
      <XhConfigProvider config={configSource.read()}>
        <div {...api.getRootProps()}>
          <div {...api.getTrackProps()}>
            <div {...api.getRangeProps()} />
          </div>
        </div>
      </XhConfigProvider>
    )
  }

  const root: Root | null = mountServiceHost(holder, <Host />, 'loading-bar')
  const mounted = root != null
  // 宿主没挂起来：控制器惰化，之后的命令不再生效
  if (!mounted)
    controller.dispose()
  const stopConfig = configSource.subscribe(notify)

  return {
    start: controller.start,
    finish: controller.finish,
    error: controller.error,
    finishAll: controller.finishAll,
    set: controller.set,
    setConfig: next => configSource.set(next),
    // 销毁：停掉控制器与配置订阅，卸载根
    dispose: () => {
      controller.dispose()
      stopConfig()
      root?.unmount()
      // 自建的容器才由本服务摘除；外部传入的 target 归调用方
      if (!target)
        holder.remove()
    },
  }
}
