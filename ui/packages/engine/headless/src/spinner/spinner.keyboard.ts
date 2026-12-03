/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { KeyboardTable } from '../spec/types'

// 不可聚焦、不接任何键，出处指向活区的实践章节。
const SPEC = 'https://www.w3.org/TR/wai-aria-1.2/#aria-live'

export const spinnerKeyboard: KeyboardTable = {
  component: 'spinner',
  source: SPEC,
  rows: [],
}
