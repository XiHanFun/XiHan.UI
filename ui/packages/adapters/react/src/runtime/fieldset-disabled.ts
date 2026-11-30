/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { RefObject } from 'react'
import { isInDisabledFieldset, observeDisabledFieldset } from '@xihan-ui/core'
import { useState } from 'react'
import { useIsomorphicLayoutEffect } from './layout-effect'

/**
 * 组件是否落在作者写的禁用原生 `<fieldset>` 里，跟着那个 fieldset 的开关走。
 *
 * 原生 fieldset 只禁得了里面的原生表单控件；组件库的控件把它当一层作用域禁用，与经 Fieldset / 全局配置给的禁用同一条路。
 * React 的上下文沿组件树走、看不到 DOM 上的 fieldset，只能提交后从组件交出的节点往上判：判定在布局效应里，
 * 改到的状态在首次绘制前就重渲完。之后盯住各层 fieldset 的 disabled。没交节点时恒为 false。
 */
export function useFieldsetDisabled(host: RefObject<Element | null> | undefined): boolean {
  const [fenced, setFenced] = useState(false)
  useIsomorphicLayoutEffect(() => {
    const node = host?.current
    if (!node)
      return
    setFenced(isInDisabledFieldset(node))
    const watch = observeDisabledFieldset(node, setFenced)
    return () => watch.dispose()
  }, [host])
  return fenced
}
