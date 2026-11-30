/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { KeyboardTable } from '../spec/types'

const APG = 'https://www.w3.org/WAI/ARIA/apg/'

// 纯展示，不可聚焦，无键盘交互。
export const avatarKeyboard: KeyboardTable = {
  component: 'avatar',
  source: APG,
  rows: [],
}
