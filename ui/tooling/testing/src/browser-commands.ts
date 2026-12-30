/// <reference types="@vitest/browser-playwright" />
// 浏览器态 vitest 的自定义命令：三个适配器的 vitest.browser.config 共用，实现在 Node 侧跑，
// 用例侧经 `commands.<名字>()` 触发。类型增广随实现走，各适配器的 tests/browser 引本模块即可。
import type { BrowserCommand } from 'vitest/node'
import { IMAGE_SOURCE_ORIGIN } from './suites/shared/image-source'

/** 已经挂过路由的页面：setup 逐文件跑，同一页面只装一次，免得每个文件都往上叠一层。 */
const held = new WeakSet<object>()

/**
 * 把套件图源域名下的请求一直挂着：既不放行也不失败。
 *
 * 一致性套件按 jsdom 的口径写：`<img>` 的 load / error 只由步骤派发。真实浏览器会自己去取
 * `example.test`，解析失败即派 error——CI 上负缓存后几毫秒就到，而 React 夹具的 setProps
 * 要让出宏任务，error 便抢在轮询之前把 loading 推成 error，「src 换人」用例随机判红。
 * 请求在 Playwright 的拦截层挂住后不占真实连接，页面卸载时随之丢弃。
 */
const holdImageSources: BrowserCommand<[]> = async ({ page }) => {
  if (held.has(page))
    return
  held.add(page)
  await page.route(`${IMAGE_SOURCE_ORIGIN}/**`, () => {})
}

/**
 * 模拟系统明暗偏好（prefers-color-scheme），null 撤掉模拟、回到浏览器缺省。
 * 纯 CSS 的系统档（data-theme='system'）只认这一个媒体特性，用例借它切系统明暗。
 */
const emulateColorScheme: BrowserCommand<[scheme: 'light' | 'dark' | null]> = async ({ page }, scheme) => {
  await page.emulateMedia({ colorScheme: scheme })
}

/**
 * 模拟系统的「减少动态效果」（prefers-reduced-motion），null 撤掉模拟、回到浏览器缺省。
 * 令牌的减弱档与 JS 侧的偏好探测都认这一个媒体特性，用例借它切系统设置。
 */
const emulateReducedMotion: BrowserCommand<[preference: 'reduce' | 'no-preference' | null]> = async ({ page }, preference) => {
  await page.emulateMedia({ reducedMotion: preference })
}

/** 交给 `test.browser.commands`。 */
export const browserCommands = { holdImageSources, emulateColorScheme, emulateReducedMotion }

declare module 'vitest/internal/browser' {
  interface BrowserCommands {
    /** 见 {@link browserCommands} 里的同名实现。 */
    holdImageSources: () => Promise<void>
    /** 见 {@link browserCommands} 里的同名实现。 */
    emulateColorScheme: (scheme: 'light' | 'dark' | null) => Promise<void>
    /** 见 {@link browserCommands} 里的同名实现。 */
    emulateReducedMotion: (preference: 'reduce' | 'no-preference' | null) => Promise<void>
  }
}
