/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { EffectParams } from '@xihan-ui/core'
import type { LayoutBreakpoint, LayoutSchema } from './layout.types'

interface Binding {
  readonly tier: LayoutBreakpoint
  readonly width: string
  readonly query: MediaQueryList
  readonly dispose: () => void
  matched: boolean | undefined
}

/** 单错保持身份，多错按主异常、清理异常的顺序报告。 */
function throwErrors(errors: unknown[]): void {
  // 只有一个错误：原样抛出，保留它的身份
  if (errors.length === 1)
    throw errors[0]
  // 有多个错误：合并成一个，主异常放在 cause 里
  if (errors.length > 1)
    throw new AggregateError(errors, '[xh] Layout 断点同步与清理失败', { cause: errors[0] })
}

/** 根 effect 独占媒体查询；属性换代与事件通知复用同一同步入口。 */
export function trackSiderBreakpoint({ prop, context, send, scope, track }: EffectParams<LayoutSchema>): () => void {
  // binding：当前持有的媒体查询；disposed：已清理；syncing：正在同步（防重入）；
  // pending：同步期间又有新变化，需要再跑一轮；presentation：上一轮见到的呈现形态
  let binding: Binding | null = null
  let disposed = false
  let syncing = false
  let pending = false
  let presentation: LayoutSchema['props']['siderPresentation']

  /** 摘掉当前媒体查询的监听并丢掉引用。 */
  const release = (): void => {
    const previous = binding
    binding = null
    previous?.dispose()
  }

  /** 按某一档断点的宽度建一个 min-width 媒体查询并开始监听。 */
  function acquire(tier: LayoutBreakpoint, width: string): Binding {
    const win = scope.getWin()
    // 环境没有 matchMedia（不是浏览器窗口）：无法判断宽度，直接报错
    if (typeof win.matchMedia !== 'function')
      throw new Error('[xh] Layout 断点需要所属 Window.matchMedia')
    const query = win.matchMedia(`(min-width: ${width})`)
    let active = true
    const candidate: Binding = {
      tier,
      width,
      query,
      matched: undefined,
      // 释放这条监听
      dispose() {
        // 已释放过：不重复摘
        if (!active)
          return
        active = false
        query.removeEventListener('change', notify)
      },
    }
    // 查询结果变化时触发：只在绑定仍是当前绑定、断点档没换时才重新同步
    function notify(): void {
      // 已被换掉、已清理或断点档已变：这次通知过期，忽略
      if (active && !disposed && binding === candidate && prop('siderBreakpoint') === tier)
        sync()
    }
    // 先持有 remover，覆盖宿主先添加监听再抛错的情况。
    try {
      query.addEventListener('change', notify)
    }
    catch (error) {
      const errors = [error]
      // 登记监听中途抛错：先清理，再把原错误与清理错误一起抛出
      try {
        candidate.dispose()
      }
      catch (cleanupError) {
        errors.push(cleanupError)
      }
      throwErrors(errors)
    }
    return candidate
  }

  /** 把媒体查询与状态对齐：取断点宽度、复用或重建查询、写窄屏标记、通知变化并在覆盖档下自动展开收起。 */
  function reconcile(): void {
    const tier = prop('siderBreakpoint')
    const nextPresentation = prop('siderPresentation')
    const isCurrent = (): boolean => !disposed
      && prop('siderBreakpoint') === tier
      && prop('siderPresentation') === nextPresentation
    // 没写断点：不再随宽度变化，释放查询并视为宽屏
    if (tier === undefined) {
      release()
      // 释放过程中业务回调改了属性或已清理：本轮作废，没清理就排下一轮重来
      if (!isCurrent()) {
        pending = !disposed
        return
      }
      presentation = nextPresentation
      context.set('siderNarrow', false)
      return
    }

    const width = scope.getComputedStyle(scope.getDoc().documentElement)
      .getPropertyValue(`--xh-breakpoint-${tier}`)
      .trim()
    // 皮肤里没有这一档的宽度令牌：配置有误，直接报错
    if (!width)
      throw new Error(`[xh] Layout 缺少断点令牌 --xh-breakpoint-${tier}`)
    // 读令牌期间属性变了或已清理：本轮作废，没清理就排下一轮
    if (!isCurrent()) {
      pending = !disposed
      return
    }
    // 首次、档位变了或该档宽度变了：重建媒体查询
    if (!binding || binding.tier !== tier || binding.width !== width) {
      const next = acquire(tier, width)
      // 建好时已被清理：不留监听，立即释放新建的
      if (disposed) {
        next.dispose()
        return
      }
      const previous = binding
      binding = next
      previous?.dispose()
    }
    // 建查询期间属性变了或已清理：本轮作废，没清理就排下一轮
    if (!isCurrent()) {
      pending = !disposed
      return
    }
    const current = binding
    // binding 此时必已建立，仅用于类型收窄
    if (!current)
      return
    const matched = current.query.matches
    // 读匹配结果期间属性变了或已清理：本轮作废，没清理就排下一轮
    if (!isCurrent()) {
      pending = !disposed
      return
    }
    const changed = current.matched !== matched
    const enteredSheet = presentation !== 'sheet' && nextPresentation === 'sheet'
    current.matched = matched
    presentation = nextPresentation
    // 跨过断点是环境引起的变化：宽度档与覆盖档的开合都直接落位
    if (changed)
      context.set('siderInstant', true)
    context.set('siderNarrow', !matched)
    // 写窄屏标记期间属性变了或已清理：本轮作废，没清理就排下一轮
    if (!isCurrent()) {
      pending = !disposed
      return
    }
    // 宽度档真的变了（首次建立不算变化之外的通知）才通知业务
    if (changed)
      prop('onSiderBreakpointChange')?.({ matched })
    // 通知回调里属性变了或已清理：本轮作废，没清理就排下一轮
    if (!isCurrent()) {
      pending = !disposed
      return
    }
    // 覆盖档下跨过断点或刚切成覆盖档：宽屏展开、窄屏收起，来源标为断点
    if (nextPresentation === 'sheet' && (changed || enteredSheet))
      send(matched ? { type: 'SIDER.EXPAND', source: 'breakpoint' } : { type: 'SIDER.COLLAPSE', source: 'breakpoint' })
  }

  /** 同步入口：合并重入，同步期间再来的变化只记待办，由最外层循环补跑。 */
  function sync(): void {
    // 已清理：不再同步
    if (disposed)
      return
    pending = true
    // 正在同步：只记下待办，交给外层循环
    if (syncing)
      return
    syncing = true
    // 循环到没有待办为止；任一轮抛错则释放查询，等下一次有效属性更新重建
    try {
      // disposed 可由业务回调同步清理置位。
      // eslint-disable-next-line no-unmodified-loop-condition
      while (pending && !disposed) {
        pending = false
        reconcile()
      }
    }
    catch (error) {
      pending = false
      const errors = [error]
      // 无效的新配置不能继续驱动旧查询；失败后由下一次有效属性更新重新建立。
      try {
        release()
      }
      catch (cleanupError) {
        errors.push(cleanupError)
      }
      throwErrors(errors)
    }
    finally {
      syncing = false
    }
  }

  /** 清理：标记已销毁、取消待办并释放查询；可重复调用。 */
  const dispose = (): void => {
    // 已清理过：不重复处理
    if (disposed)
      return
    disposed = true
    pending = false
    release()
  }
  // 先登记属性跟踪、再同步一次；任一步失败都要回收
  try {
    track([() => prop('siderBreakpoint'), () => prop('siderPresentation')], sync)
    sync()
  }
  catch (error) {
    const errors = [error]
    // 回收时再抛错：与原错误合并后一起抛出
    try {
      dispose()
    }
    catch (cleanupError) {
      errors.push(cleanupError)
    }
    throwErrors(errors)
  }
  return dispose
}
