/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 图标的连接钩子：没有状态机，也不派生部件 id。

import type { IconApi, IconProps } from '@xihan-ui/headless'
import { connectIcon } from '@xihan-ui/headless'
import { reactNormalize } from '../../runtime/normalize-props'

export interface IconContext {
  api: IconApi
}

// 每次渲染按当时的 props 重算属性
export function useIcon(props: IconProps): IconContext {
  return { api: connectIcon(props, reactNormalize) }
}
