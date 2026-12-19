/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ReactNode } from 'react'
import type { Root } from 'react-dom/client'
import { DIAGNOSTIC_CODES, reportDiagnostic } from '@xihan-ui/core'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'

/**
 * 挂载命令式服务的宿主树，挂载失败也不影响调用方。
 *
 * 这几个服务是从路由守卫、请求拦截器等位置懒建的：这些位置抛异常，
 * 后果不是提示未弹出而是整次导航失败、整站白屏，而报错指向的是浮层部件，
 * 与真正的原因相距甚远。一条轻提示、一根进度条都不应有这种权力。
 *
 * 挂载失败时发一条诊断并返回 null，由调用方整体惰化：状态一律不再改动。
 */
export function mountServiceHost(holder: HTMLElement, node: ReactNode, service: string): Root | null {
  let root: Root | null = null
  // 同步挂载宿主；任何一步出错都发诊断并返回 null，不向调用方抛
  try {
    root = createRoot(holder)
    // 同步提交这一帧：createRoot().render() 是排队的，而服务建好之后紧接着就可能收到命令
    // （拦截器里 createNotificationService() 下一行就 notify.info(…)）。宿主没渲出来时队列句柄还是空的，
    // 那条提示会被当成「宿主没挂起来」静默丢掉
    flushSync(() => root!.render(node))
    return root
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
    holder.remove()
    return null
  }
}
