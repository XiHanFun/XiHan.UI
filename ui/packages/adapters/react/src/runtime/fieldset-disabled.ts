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
 * 声明了 disabled 的组件经 useMachine 的 fieldset 选项交这个 hook（没有状态机的组件自己调）：原生 fieldset 只禁得了里面的
 * 原生表单控件，组件库的控件据此整套按禁用处理；交给 headless 的配置合并时记下禁用只因 fieldset，里面的原生控件由浏览器停用。
 * React 的上下文沿组件树走、看不到 DOM 上的 fieldset，只能提交后从组件交出的节点往上判：判定在布局效应里，
 * 改到的状态在首次绘制前就重渲完。之后盯住各层 fieldset 的 disabled。没交节点时恒为 false。
 */
export function useFieldsetDisabled(host: RefObject<Element | null> | undefined): boolean {
  const [fenced, setFenced] = useState(false)
  useIsomorphicLayoutEffect(() => {
    const node = host?.current
    // 没交节点（或节点还没挂上）：不判定，保持不禁用
    if (!node)
      return
    setFenced(isInDisabledFieldset(node))
    const watch = observeDisabledFieldset(node, setFenced)
    return () => watch.dispose()
  }, [host])
  return fenced
}
