/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Disposable } from '@xihan-ui/core'
import type { Ref } from 'vue'
import { isInDisabledFieldset, observeDisabledFieldset } from '@xihan-ui/core'
import { getCurrentInstance, onBeforeUnmount, onMounted, shallowRef } from 'vue'

/**
 * 组件是否落在作者写的禁用原生 `<fieldset>` 里，跟着那个 fieldset 的开关走。
 *
 * 原生 fieldset 只禁得了里面的原生表单控件；组件库的控件把它当一层作用域禁用，与经 Fieldset / 全局配置给的禁用同一条路。
 * Vue 的注入沿组件树走、看不到 DOM 上的 fieldset，只能挂载后从组件的根节点往上判：挂载那一刻判定、之后盯住各层
 * fieldset 的 disabled；改到的是同一帧里排进来的重渲，首次绘制前就已是禁用面。只能在 setup 期调用。
 */
export function useFieldsetDisabled(): Readonly<Ref<boolean>> {
  const fenced = shallowRef(false)
  const instance = getCurrentInstance()
  if (!instance)
    return fenced
  let watch: Disposable | undefined
  onMounted(() => {
    // 组件的根节点；多根组件是片段的起始锚，往上的祖先链一样
    const node = instance.vnode.el as Node | null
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
}
