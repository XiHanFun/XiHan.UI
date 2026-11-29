/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 可选部件的在场登记：label 这类部件渲出来就登记，根按登记数决定要不要把别的部件接到它上面（aria-labelledby 等）。

import type { Ref } from 'vue'
import { onUnmounted } from 'vue'

/**
 * 在部件的 setup 里调用：当场加一、卸载时减一。
 *
 * 在 setup 里同步登记而不是等挂载：部件排在被命名的那个节点之前时，首帧与服务端直出就带上名字。
 */
export function usePartRegistration(count: Ref<number>): void {
  count.value++
  onUnmounted(() => {
    count.value--
  })
}
