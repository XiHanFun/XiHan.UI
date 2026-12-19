/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { App } from 'vue'
import { DIAGNOSTIC_CODES, reportDiagnostic } from '@xihan-ui/core'

/**
 * 挂载命令式服务的宿主应用，挂载失败也不影响调用方。
 *
 * 这几个服务是从路由守卫、请求拦截器等位置懒建的：这些位置抛异常，
 * 后果不是提示未弹出而是整次导航失败、整站白屏，而报错指向的是浮层部件，
 * 与真正的原因相距甚远。一条轻提示、一根进度条都不应有这种权力。
 *
 * 挂载失败时发一条诊断并返回 false，由调用方整体惰化：状态一律不再改动。
 * 半挂载的树仍订阅着响应式状态，继续写它只会让残留的树反复重渲，
 * 每次都输出一串「slot invoked outside of the render function」，淹没控制台。
 */
export function mountServiceHost(app: App, holder: HTMLElement, service: string): boolean {
  // 挂载宿主；出错时发诊断并返回 false，不向调用方抛
  try {
    app.mount(holder)
    return true
  }
  catch (error) {
    reportDiagnostic({
      code: DIAGNOSTIC_CODES.warn,
      level: 'warn',
      message:
        `[xh] ${service} 的宿主没挂起来，这个服务本次退化成空操作。`
        + '常见原因是同一份组件模块被加载成了两份（链到工作区的库重建产物后，'
        + 'dev server 的模块图会新旧混杂），清掉 node_modules/.vite 再重启即可。',
      detail: { service, error },
    })
    // 不调 app.unmount()：mount 抛出时 Vue 并没把 isMounted 置真，
    // 这时卸载只会再吐一条「Cannot unmount an app that is not mounted」
    holder.remove()
    return false
  }
}
