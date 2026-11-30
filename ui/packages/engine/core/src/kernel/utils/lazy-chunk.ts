/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 按需块：第一次真要用时才下载的那部分实现（浮层里的自绘滚动条这类），整页共用一份。

import { onFirstInteraction } from './first-interaction'

export interface LazyChunk<M> {
  /** 加载，可以重复调用：已经到了直接给，正在下就等同一次。失败不缓存，下一次调用重新取。 */
  load: () => Promise<M>
  /** 已经到了就给，还没到给 null。 */
  get: () => M | null
  /** 文档上第一次有交互时在后台取；已经到了是空操作。预取不报错：真要用时还会再取一次，到那时再报。 */
  prefetchOnInteraction: (doc: Document) => void
}

/**
 * @param load 动态导入那一块，写成 `() => import('./x')`，打包器据此拆出单独的块
 * @param onLoaded 第一次加载成功时调一次：宿主据此通知读过它的实例重渲
 */
export function createLazyChunk<M>(load: () => Promise<M>, onLoaded?: (module: M) => void): LazyChunk<M> {
  let loaded: M | null = null
  let loading: Promise<M> | null = null
  const chunk: LazyChunk<M> = {
    load() {
      if (loaded)
        return Promise.resolve(loaded)
      loading ??= load().then(
        (module) => {
          loaded = module
          onLoaded?.(module)
          return module
        },
        (error: unknown) => {
          loading = null
          throw error
        },
      )
      return loading
    },
    get: () => loaded,
    prefetchOnInteraction(doc) {
      if (!loaded)
        onFirstInteraction(doc, () => void chunk.load().catch(() => {}))
    },
  }
  return chunk
}
