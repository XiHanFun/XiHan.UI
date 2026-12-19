/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ComponentInternalInstance, Ref } from 'vue'

// 组件实例 → 它落没落在作者写的禁用原生 <fieldset> 里。
//
// 由声明了 disabled 的组件在 setup 里调 useFieldsetDisabled 登记，useMachine 建的机器（连同同一个组件里借来跑的子机器）
// 从这里取，交给 headless 的配置合并。登记表单放一处、不碰 DOM：没有 disabled 的组件不必带上 fieldset 的判定与观察器。
const fences = new WeakMap<ComponentInternalInstance, Readonly<Ref<boolean>>>()

/** 登记这个组件实例的 fieldset 判定；同一个实例登记过就沿用那一份。 */
export function registerFieldsetFence(instance: ComponentInternalInstance, create: () => Readonly<Ref<boolean>>): Readonly<Ref<boolean>> {
  let fence = fences.get(instance)
  // 这个实例还没登记：现建一份并记下
  if (!fence) {
    fence = create()
    fences.set(instance, fence)
  }
  return fence
}

/** 这个组件实例登记过的 fieldset 判定；没登记（组件不吃 fieldset 禁用）时为 undefined。 */
export function fieldsetFenceOf(instance: ComponentInternalInstance | null): Readonly<Ref<boolean>> | undefined {
  return instance ? fences.get(instance) : undefined
}
