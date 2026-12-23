/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Service } from '@xihan-ui/core'
import type { TabsApi, TabsSchema } from '@xihan-ui/headless'
import type { RefObject } from 'react'
import { connectTabs, tabsMachine } from '@xihan-ui/headless'
import { useRef, useState } from 'react'
import { useIsomorphicLayoutEffect } from '../../runtime/layout-effect'
import { reactNormalize } from '../../runtime/normalize-props'
import { usePartPresence } from '../../runtime/part-presence'
import { useReactScope } from '../../runtime/react-id'
import { useMachine } from '../../runtime/use-machine'

export interface TabsContext {
  api: TabsApi
  /** 状态机实例，供部件上报 DOM 侧的事实（如条目卸载带走了焦点）。 */
  service: Service<TabsSchema>
  /** list 节点：标签集合的查询容器，同时是指示条测量的参照系。 */
  listRef: RefObject<HTMLElement | null>
  /** 直接放在 root 里的「更多」钮与新增钮挂载时登记、卸载时注销；root 据此换成网格。 */
  registerTrailing: () => () => void
}

/**
 * 在「更多」钮与新增钮里调用，返回要挂到钮上的 ref：直接放在 root 里的才登记，包在作者自己的盒子里的由那个盒子排版。
 * 只在挂载时判一次：换到别的父节点下必然重新挂载。
 */
export function useTrailingTrigger({ registerTrailing }: TabsContext): RefObject<HTMLButtonElement | null> {
  const el = useRef<HTMLButtonElement | null>(null)
  useIsomorphicLayoutEffect(() => {
    // 父节点就是标签页的 root：登记，卸载时撤销
    if (el.current?.parentElement?.matches('[data-scope="tabs"][data-part="root"]'))
      return registerTrailing()
  }, [registerTrailing])
  return el
}

/** 创建标签页状态机，并返回 connect 接口、服务与标签带节点引用。 */
export function useTabs(props: TabsSchema['props']): TabsContext {
  const scope = useReactScope()
  const listRef = useRef<HTMLElement | null>(null)
  const { present, register: registerTrailing } = usePartPresence()
  const [mounted, setMounted] = useState(false)
  useIsomorphicLayoutEffect(() => setMounted(true), [])
  // 有钮登记了就是放了；还没挂载时数不到（首帧与服务端直出），不报，交给连接层推断
  const trailing = present || (mounted ? false : undefined)

  const service = useMachine(tabsMachine, () => ({ ...props, trailing }), {
    scope,
    // 指示条量测在机器的挂载效应里跑，DOM 侧的取值口要赶在那之前交出去
    onCreate: (svc: Service<TabsSchema>) => {
      svc.refs.set('getListEl', () => listRef.current)
    },
  })

  return { api: connectTabs(service, reactNormalize), service, listRef, registerTrailing }
}
