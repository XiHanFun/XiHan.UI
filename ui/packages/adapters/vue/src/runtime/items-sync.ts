/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 候选集合的合并上报：同一拍里进出的候选各自调一次，只给机器送一个 ITEMS.SYNC。组合框与提及共用。

import { nextTick } from 'vue'

/** 收 ITEMS.SYNC 的机器在这里的最小形状。 */
export interface ItemsSyncService {
  getStatus: () => string
  send: (event: { type: 'ITEMS.SYNC' }) => void
}

/** 返回候选进出时调用的上报函数：合并到下一拍统一上报，同时等 DOM 落定，机器已启动才送。 */
export function createItemsSync(service: ItemsSyncService): () => void {
  let scheduled = false
  return () => {
    // 本拍已排好上报：同一批候选进出合并成一次
    if (scheduled)
      return
    scheduled = true
    void nextTick(() => {
      scheduled = false
      // 机器已启动才送；还没启动或已停机就丢弃
      if (service.getStatus() === 'Started')
        service.send({ type: 'ITEMS.SYNC' })
    })
  }
}
