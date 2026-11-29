/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 portal 相关实现。

import type { ReactNode } from 'react'
import { connectPortalVisualBridge } from '@xihan-ui/core'
import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { XhFieldBoundary } from '../components/field/boundary'
import { useXhConfig } from '../config/config'

const useIsomorphicLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

/** 浮层挂载的容器；返回 null 即挂载到 body。 */
export type PortalContainer = (() => Element | null) | undefined

/**
 * 落点解析。
 *
 * 默认立即解析。推迟一拍会使 React 把这棵子树拆除重建，状态机刚放入的焦点随之丢失：
 * 浮层展开却没有焦点，键盘用户当场卡住。
 *
 * deferUntilMounted 为真时首帧返回 null、迁移排到挂载后的效应中，使客户端首帧与
 * 服务端标记逐字对齐，代价是上述的拆建。缺省不按「是不是水合来的」自动改走这一档：
 * 水合时首帧就搬实测既无重影也不算失配（React 19 把原位那份静默收掉，不报可恢复错误，
 * 整棵根照旧水合），自动推迟只会白白多拆建一次。
 */
export function usePortalTarget(container: PortalContainer, deferUntilMounted = false): Element | null {
  const config = useXhConfig()
  const resolve = (): Element | null => {
    if (typeof document === 'undefined')
      return null
    return container?.() ?? config.portalContainer?.() ?? document.body
  }
  const [target, setTarget] = useState<Element | null>(() => (deferUntilMounted ? null : resolve()))
  useEffect(() => {
    setTarget(resolve())
    // resolve 每渲染都是新函数，跟着它走会每帧重设一次落点
  }, [container, config])
  return target
}

export interface XhPortalProps {
  container?: PortalContainer
  /** 已有的逻辑来源节点；提供后不生成来源标记。祖先 ref 会等当前提交附着完成后再建桥。 */
  source?: { readonly current: Element | null }
  /**
   * 首帧就地渲染、等挂载后的效应再迁移，用于与服务端标记对齐。默认为假。
   * 开启后内容会被拆建一次，状态机放入的焦点会丢失。
   */
  deferUntilMounted?: boolean
  /**
   * 浮层此刻是否呈现（展开中，或退场动画还没播完）。为假时不建视觉桥：关着的浮层壳里只有藏起来的
   * 内容，而每台桥都要在来源整条祖先链上挂观察、建时读一遍计算样式，页面上几十个关着的提示与下拉
   * 白付这笔账，缓存页一进一出还要各重算一遍。缺省为真：常显、或展开才渲染的落点照旧随挂载建桥。
   */
  present?: boolean
  children?: ReactNode
}

/**
 * 把内容迁移到浮层落点。
 *
 * 服务端一律就地渲染：react-dom/server 不支持 createPortal，而首屏即展开的浮层
 * 必须直出展开态：正文既要能被索引也要能被读屏朗读，渲染为空占位等于丢失这一屏。
 */
export function XhPortal({ container, source, deferUntilMounted, present = true, children }: XhPortalProps): ReactNode {
  const target = usePortalTarget(container, deferUntilMounted)
  return <PortalWithVisualBridge target={target} source={source} present={present}>{children}</PortalWithVisualBridge>
}

function PortalWithVisualBridge({ target, source, present, children }: {
  target: Element | null
  source?: { readonly current: Element | null }
  present: boolean
  children?: ReactNode
}): ReactNode {
  const sourceRef = useRef<HTMLTemplateElement | null>(null)
  const shellRef = useRef<HTMLDivElement | null>(null)
  // 祖先 host ref 在子组件的首轮 layout effect 之后才附着。显式 source 只让这一轮提交完成一次；
  // 下一次同步提交仍为空就按真实缺失报错，不改用 marker/body，也不带着未桥接的壳继续。
  const [sourceCommitProbe, setSourceCommitProbe] = useState(0)
  const bridgeRef = useRef<{
    source: Element
    shell: HTMLElement
    dispose: () => void
  } | null>(null)

  useIsomorphicLayoutEffect(() => {
    const sourceNode = target ? (source?.current ?? sourceRef.current) : null
    const shell = shellRef.current
    if (target && !shell)
      throw new Error('[xh] Portal 视觉环境的来源标记或实例壳未挂载')
    if (target && !sourceNode) {
      if (source && sourceCommitProbe === 0) {
        setSourceCommitProbe(1)
        return
      }
      throw new Error('[xh] Portal 视觉环境的来源标记或实例壳未挂载')
    }
    if (sourceCommitProbe !== 0)
      setSourceCommitProbe(0)
    const current = bridgeRef.current
    if (present && sourceNode && shell && current?.source === sourceNode && current.shell === shell)
      return
    current?.dispose()
    bridgeRef.current = null
    // 关着的浮层不建桥。转为呈现的那次提交里，本效应先于外层定位效应执行（子先于父），
    // 定位引擎第一次量尺寸时壳上已经是来源的环境
    if (!sourceNode || !shell || !present)
      return
    // 逻辑来源当场登记（搬进壳的控件照旧找得到所在位置的配置）；视觉桥住在 core 的浮层按需块里，
    // 已经到了当场建，第一次打开时还没到就等它到了再建。定位引擎同样等这一块到了才第一次量，
    // 壳上的环境照旧先到位
    bridgeRef.current = { source: sourceNode, shell, dispose: connectPortalVisualBridge({ source: sourceNode, shell }) }
  })

  useEffect(() => () => {
    bridgeRef.current?.dispose()
    bridgeRef.current = null
  }, [])

  const shell = (
    <div ref={shellRef} data-xh-portal-shell="" style={{ display: 'contents' }}>
      {/* 浮层内容搬到落点后不再是外层字段的控件：放在里面的输入框不被外层字段命名、描述，也不拿同一个 id。
          与 Web Components 一致：那边的 Portal 把节点物理搬走，字段按 DOM 祖先链找控件，本来就够不着 */}
      <XhFieldBoundary>{children}</XhFieldBoundary>
    </div>
  )

  return (
    <Fragment>
      {source ? null : <template ref={sourceRef} data-xh-portal-source="" />}
      {target ? createPortal(shell, target) : shell}
    </Fragment>
  )
}
