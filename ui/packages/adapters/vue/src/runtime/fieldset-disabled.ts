/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Disposable } from '@xihan-ui/core'
import type { Ref } from 'vue'
import { isInDisabledFieldset, observeDisabledFieldset } from '@xihan-ui/core'
import { getCurrentInstance, onBeforeUnmount, onMounted, shallowRef } from 'vue'
import { registerFieldsetFence } from './fieldset-fence'

/**
 * 组件是否落在作者写的禁用原生 `<fieldset>` 里，跟着那个 fieldset 的开关走。只能在 setup 期调用。
 *
 * 声明了 disabled 的组件各自调一次：原生 fieldset 只禁得了里面的原生表单控件，组件库的控件把它当一层禁用，
 * 状态机经 useMachine 拿到它（交给 headless 的配置合并，记下禁用只因 fieldset），没有状态机的组件自己读返回值。
 * Vue 的注入沿组件树走、看不到 DOM 上的 fieldset，只能挂载后从组件的根节点往上判：挂载那一刻判定、之后盯住各层
 * fieldset 的 disabled；改到的是同一帧里排进来的重渲，首次绘制前就已是禁用面。
 */
export function useFieldsetDisabled(): Readonly<Ref<boolean>> {
  const instance = getCurrentInstance()
  // 组件之外调用：没有节点可判，恒为 false
  if (!instance)
    return shallowRef(false)
  return registerFieldsetFence(instance, () => {
    const fenced = shallowRef(false)
    let watch: Disposable | undefined
    onMounted(() => {
      // 组件的根节点；多根组件是片段的起始锚，往上的祖先链一样
      const node = instance.vnode.el as Node | null
      // 根节点还没渲出：不判定
      if (!node)
        return
      fenced.value = isInDisabledFieldset(node)
      watch = observeDisabledFieldset(node, (disabled) => {
        fenced.value = disabled
      })
    })
    onBeforeUnmount(() => {
      watch?.dispose()
      watch = undefined
    })
    return fenced
  })
}
