/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ComponentMeta } from '../spec/types'

// root 承载活区语义与可及名字；label 是可选的可见文案节点；container / content / mask 只在遮罩形态下出现。
export const spinnerMeta: ComponentMeta = {
  component: 'spinner',
  requiredParts: ['root'],
}
