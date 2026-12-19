/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 全局命令式顶部进度条：自带一个挂到浮层落点的 `<xh-loading-bar>`，
// start/finish 在任意模块作用域可调（路由守卫、请求拦截器），不要求调用点在文档树的某一处。
// 页面结构里的组合用法仍直接写 `<xh-loading-bar>`。
import type { LoadingBarServiceControllerState } from '@xihan-ui/headless'
import type { XhLoadingBarElement } from '../elements/loading-bar'
import type { LoadingBarService, LoadingBarServiceOptions } from './types'
import { createLoadingBarServiceController } from '@xihan-ui/headless'
import { createServiceHolder, partNode, reportServiceFailure } from './host'
import { defineFeedbackElements } from './register'

/** 创建命令式加载条服务：用 xh-loading-bar 元素搭出加载条，start / finish / error 等命令经控制器驱动进度。 */
export function createLoadingBarService(options: LoadingBarServiceOptions = {}): LoadingBarService {
  if (typeof document === 'undefined')
    throw new Error('[xh] createLoadingBarService 需要 document；SSR 里请等到客户端再创建')

  defineFeedbackElements()

  const { target, tone = 'brand', errorTone = 'danger', translations, ...barProps } = options
  const { holder, release } = createServiceHolder(target)

  const bar = document.createElement('xh-loading-bar') as XhLoadingBarElement
  const root = partNode('div', 'root')
  const track = partNode('div', 'track')
  const range = partNode('div', 'range')
  track.appendChild(range)
  root.appendChild(track)
  bar.appendChild(root)

  bar.height = barProps.height
  bar.trickle = barProps.trickle
  bar.trickleSpeed = barProps.trickleSpeed
  bar.startValue = barProps.startValue
  bar.fadeDuration = barProps.fadeDuration
  bar.translations = translations

  let mounted = true
  // 把加载条元素挂进容器；失败发诊断并标记为未挂上，同时释放自建容器
  try {
    holder.appendChild(bar)
  }
  catch (error) {
    mounted = reportServiceFailure('loading-bar', error)
    release()
  }

  // 把控制器状态写到元素上：语气、进度值与是否加载中
  const apply = (state: LoadingBarServiceControllerState): void => {
    bar.tone = state.tone
    bar.value = state.value
    bar.loading = state.pending > 0
  }
  const controller = createLoadingBarServiceController({ tone, errorTone, onStateChange: apply })
  // 没挂上：控制器惰化，之后的命令不再生效
  if (!mounted)
    controller.dispose()

  return {
    start: controller.start,
    finish: controller.finish,
    error: controller.error,
    finishAll: controller.finishAll,
    set: controller.set,
    // 销毁：停掉控制器，移除元素，释放自建容器
    dispose: () => {
      controller.dispose()
      bar.remove()
      release()
    },
  }
}
