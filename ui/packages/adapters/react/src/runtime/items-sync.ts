/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 候选集合的合并上报：同一次提交里进出的候选各自调一次，只给机器送一个 ITEMS.SYNC。组合框与提及共用。

import { useCallback, useRef } from 'react'

/** 收 ITEMS.SYNC 的机器在这里的最小形状。 */
export interface ItemsSyncService {
  getStatus: () => string
  send: (event: { type: 'ITEMS.SYNC' }) => void
}

/** 返回候选进出时调用的上报函数：合并到下一个微任务统一上报，机器已启动才送。引用随机器换。 */
export function useItemsSync(service: ItemsSyncService): () => void {
  const scheduled = useRef(false)
  return useCallback(() => {
    // 本轮已排好上报：同一批候选进出合并成一次
    if (scheduled.current)
      return
    scheduled.current = true
    queueMicrotask(() => {
      scheduled.current = false
      // 机器已启动才送；还没启动或已停机就丢弃
      if (service.getStatus() === 'Started')
        service.send({ type: 'ITEMS.SYNC' })
    })
  }, [service])
}
