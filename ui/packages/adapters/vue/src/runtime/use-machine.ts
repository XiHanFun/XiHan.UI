/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { MachineConfig, MachineSchema, Scope, Service } from '@xihan-ui/core'
import type { MaybeRefOrGetter } from 'vue'
import type { VueRuntimeOptions } from './create-vue-runtime'
import { createService } from '@xihan-ui/core'
import { startRuntimeHost } from '@xihan-ui/core/metadata'
import { bindFormModel, formModelOf } from '@xihan-ui/headless'
import { computed, getCurrentInstance, toValue } from 'vue'
import { version as VUE_VERSION } from '../../package.json'
import { useOptionalFormField } from '../components/form/field-context'
import { attachFormReset } from './attach-form-reset'
import { applyXhConfigDefaults, useXhConfigDefaults } from './config-defaults'
import { createVueRuntime } from './create-vue-runtime'
import { fieldsetFenceOf } from './fieldset-fence'
import { usePropIsSet } from './prop-is-set'

// 锁步版本检查只跑一次：第一个组件建机器时借路启动，之后的组件全走这个开关。
// 生产构建里 isDev() 为 false，跳过。
let devChecksStarted = false

/** 锁步版本检查与宿主登记，整个进程只做一次。 */
function ensureDevChecks(): void {
  // 已经跑过：不重复
  if (devChecksStarted)
    return
  devChecksStarted = true
  // 首个组件建机器时登记宿主、核对锁步版本并打一次启动横幅（整页一次，生产静默）
  startRuntimeHost('vue', VUE_VERSION, { banner: true })
}

export interface UseMachineOptions {
  /** 机器何时 start，见 VueRuntimeOptions.start；组件只用缺省的 'mounted'。 */
  start?: VueRuntimeOptions['start']
  /**
   * 放进表单字段组时接不接字段的值，缺省接（只对登记了值通道的机器有效）。
   * 组件内部借来跑的子机器传 false：颜色选择器里的滑块、日期选择器里的日期输入、分页里的每页条数下拉，
   * 它们与外层组件同在一个字段组下，接了就会把外层字段的值当成自己的。
   */
  formField?: boolean
}

/** 在 setup 期建一台状态机服务：props 并入全局配置、禁用围栏与表单字段值，并接上表单重置；启停跟着组件的挂载与卸载走。 */
export function useMachine<T extends MachineSchema>(
  machine: MachineConfig<T>,
  userProps: MaybeRefOrGetter<Partial<T['props']>> = {} as never,
  scope?: Scope,
  options: UseMachineOptions = {},
): Service<T> {
  ensureDevChecks()
  // 全局配置在这一处并进来：所有跑机器的组件都从这里取 props，不必逐个接线。
  // 与 WC 侧 MachineController 里那一处对位，两个适配器的生效面因此一致
  const config = useXhConfigDefaults()
  const isSet = usePropIsSet()
  // 组件落在禁用的原生 fieldset 里：声明了 disabled 的组件在 setup 里登记，这里按值取，登记先后不论。
  // 同一个组件里借来跑的子机器一并认它；它们的 disabled 从外层机器现读，已经禁了就不记来源，部件铺进 Portal 也照写原生 disabled
  const instance = getCurrentInstance()
  const fenced = (): boolean => fieldsetFenceOf(instance)?.value === true
  // service 的 props() 调用极频繁：连接层每读一个 prop 就走一遍。放进 computed 里，
  // 响应式依赖没动时复用同一份展开结果（machine 的身份缓存跟着命中），
  // 依赖一动就产出新对象，身份缓存照旧失效。组件的 props、attrs、注入的上下文与全局配置
  // 都是响应式的，缓存的失效面与组件自己的重渲一致。
  // 放进表单字段组、自己又没给值的录入控件按字段名读写表单的值，也在这一处并进来；
  // 字段边界与浮层的 Portal 会断开字段组，组合节点里的实例与浮层里的控件因此不会接到外面的字段
  const formModel = options.formField === false ? undefined : formModelOf(machine.name)
  const field = formModel ? useOptionalFormField() : null
  const props = computed(() => bindFormModel(applyXhConfigDefaults(machine.name, { ...toValue(userProps) }, config(), isSet, fenced()), formModel, field?.model))
  const service = createService(machine, {
    props: () => props.value as never,
    runtime: createVueRuntime({ start: options.start }),
    scope,
  })
  attachFormReset(service)
  return service
}
