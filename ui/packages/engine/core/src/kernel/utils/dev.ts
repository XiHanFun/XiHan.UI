/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// dev 构建标志：读 import.meta.env.DEV，读不到即视为 false。

/** 是否开发构建；读不到构建环境变量就当作否。 */
export function isDev(): boolean {
  // 非 Vite 环境读不到 import.meta.env，当作生产
  try {
    return (import.meta as unknown as { env?: { DEV?: boolean } }).env?.DEV === true
  }
  catch {
    return false
  }
}
