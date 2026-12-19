/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import { createNormalizer, normalizeEventKey } from '@xihan-ui/core'

// Vue 内建的布尔属性表里没有 inert，true 会被写成 inert="true"，而 WC 侧走 toggleAttribute
// 得到的是空串。属性在场即生效，两种写法行为一致，但两个适配器的 DOM 必须逐字一样。
const BOOLEAN_ATTRS = new Set(['inert'])

// 事件名归一为 on + 首字母大写 + 其余小写（onKeyDown → onKeydown），与 WC 适配器对齐；其余属性原样透传
export const vueNormalize = createNormalizer((props) => {
  const out: Record<string, unknown> = {}
  // 逐个键：事件名归一，inert 这类布尔属性为 true 时写成空串
  for (const key of Object.keys(props)) {
    const value = props[key]
    out[normalizeEventKey(key)] = BOOLEAN_ATTRS.has(key) && value === true ? '' : value
  }
  return out
})
