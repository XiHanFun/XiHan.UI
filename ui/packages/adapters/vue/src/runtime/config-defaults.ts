/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { XhConfig } from '../config/config'
import { fillXhConfigDefaults } from '@xihan-ui/headless'
import { useXhConfig } from '../config/config'
import { useFieldsetDisabled } from './fieldset-disabled'

/**
 * 把全局配置合入一份状态机 props：组件级缺省、locale 与 size 在实例未提供时回落全局，
 * translations 按组件名分桶、仍经 withXhConfig。全部未填时原样返回。
 */
export function applyXhConfigDefaults<T extends object>(machine: string, props: T, config: XhConfig, isSet?: (key: string) => boolean): T {
  return fillXhConfigDefaults(machine, props, config, isSet)
}

/**
 * 取当前作用域的配置读取器；只能在 setup 期调用。
 * 组件落在作者写的禁用原生 fieldset 里时，读到的配置多一层作用域禁用。
 */
export function useXhConfigDefaults(): () => XhConfig {
  const config = useXhConfig()
  const fenced = useFieldsetDisabled()
  return () => (fenced.value ? { ...config.value, disabled: true } : config.value)
}
