/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import { createAnatomy } from '@xihan-ui/core'

// data-part 直接用 kebab-case，与 CSS 选择器一致。
export const popoverAnatomy = createAnatomy('popover', [
  'trigger',
  'positioner',
  'content',
  'title',
  'description',
  'close-trigger',
  'arrow',
])
