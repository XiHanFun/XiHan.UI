/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// LayerRegistry：逻辑层栈，记录栈顶、层序，以及节点的层归属（node/branch/surface）。
import type { Cleanup } from '../types'
import { reportDiagnostic } from '../diagnostics/channel'
import { DIAGNOSTIC_CODES } from '../diagnostics/codes'
import { contains } from '../guards'
import { createPageSharedRegistry } from './page-shared-registry'

export type LayerKind = 'modal' | 'popover' | 'inline'

/** 同一 Document 内由逻辑栈派生的视觉层级。 */
export interface LayerVisual {
  /** 当前逻辑栈中的零基序号；释放下层后会随新快照收紧。 */
  readonly visualIndex: number
  /** kind 与当前模态性共同决定的槽内 lane。 */
  readonly visualLane: number
  /** 可直接写入 CSS z-index 自定义属性的值。 */
  readonly visualLayer: string
}

/** Core 写给皮肤的统一私有视觉层级槽。 */
export const LAYER_VISUAL_PROPERTY = '--xh-_layer'

const VISUAL_STRIDE = 8
const KIND_LANE: Readonly<Record<LayerKind, number>> = Object.freeze({
  inline: 0,
  popover: 2,
  modal: 4,
})

export interface Layer {
  readonly id: string
  readonly kind: LayerKind
  /** 层的根 DOM 节点；用于 contains 判定。 */
  readonly node: () => HTMLElement | null
  /** 逻辑上属于本层、但 DOM 在别处的节点（嵌套 portal）。 */
  readonly branches: () => Element[]
  /** 模态性，生命周期内可变。 */
  readonly isModal: () => boolean
  /** 点击即应关闭本层的表面，如 backdrop。 */
  readonly surfaces: () => Element[]
  /** 应消费视觉层级的宿主节点；缺省由 node、同 scope 父节点与 surfaces 推出。 */
  readonly visuals?: () => Element[]
  /**
   * 本层罩住的页面区域（如限定在一块区域里的引导）：之后在这块区域里新开、又不开在本层内容里的层排在本层之下，
   * Escape 与视觉层级都先归本层。缺省不罩任何区域。
   */
  readonly covers?: () => Element | null
  /**
   * 本层悬停就出现，不经按下打开：它压在别的层上面不代表开在那一层里。挡下一次层外交互时只护着它开在其内容里的层
   * （那一层的根节点装着本层的根节点或某个分支），与它无关的更低的层照常消解。
   * 缺省按 kind 取：内联层为 true；其余的层经按下、聚焦打开，栈序即嵌套，护着下面每一层。
   */
  readonly opensOnHover?: boolean
  /**
   * 本层不收 Escape：Escape 越过它交给下面最近一个收 Escape 的层；栈里只剩这类层时，Escape 照常落到页面的 Escape 兜底。
   * 只管焦点、自己不消解的层（焦点陷阱）登记它，放进对话框里时 Escape 仍然关掉对话框。缺省 false。
   */
  readonly passesEscape?: boolean
}

export interface LayerRegistry {
  /** 该层栈唯一归属的 Document。 */
  readonly ownerDocument: Document
  register: (layer: Omit<Layer, 'id'>) => { layer: Layer, dispose: Cleanup }
  /** 返回冻结快照，索引即层级：按登记先后排，开在另一层内容里的层排在那一层之上。 */
  list: () => readonly Layer[]
  top: () => Layer | undefined
  indexOf: (layer: Layer) => number
  /** 读取当前快照为该层派生的视觉序号、lane 与 CSS 值。 */
  visualOf: (layer: Layer) => LayerVisual
  /** isModal 等动态 getter 改变后显式发布同一快照，让视觉消费者重新读取。 */
  sync: (layer: Layer) => void
  /** 给定 DOM 节点，返回它归属的最高层。 */
  layerOf: (node: Node) => { layer: Layer, via: 'node' | 'branch' | 'surface' } | undefined
  /** 栈中位于给定层之上的各层的全部节点（node + branches + surfaces）。 */
  elementsAbove: (layer: Layer) => Element[]
  /**
   * 栈中位于给定层之上、开在它内容里的层，按登记那一刻记下的嵌套判，返回冻结数组；这几层还在时释放给定层即乱序。
   * 注册表是页面级共享的：页面上先装的那份 core 早于这个方法时，取到的实例没有它，调用方按没有这样的层处理。
   */
  nestedAbove?: (layer: Layer) => readonly Layer[]
  /** 订阅栈变化；回调参数是冻结快照。 */
  subscribe: (fn: (layers: readonly Layer[]) => void) => Cleanup
}

/** 层留在原处的节点：没搬走时的根节点，加上触发器、输入框这类分支。 */
function originsOf(layer: Layer): Element[] {
  const node = layer.node()
  return node ? [node, ...layer.branches()] : layer.branches()
}

/** inner 是不是开在 outer 的内容里：inner 的根节点或某个分支落在 outer 的根节点之内。 */
function opensInside(inner: Layer, outer: Layer): boolean {
  const content = outer.node()
  // outer 的内容还没挂上，无法判定包含关系
  if (!content)
    return false
  return originsOf(inner).some(el => el !== content && contains(content, el))
}

/** layer 开在 outer 罩住的区域里：layer 的根节点或某个分支落在 outer.covers() 之内。 */
function opensUnder(layer: Layer, outer: Layer): boolean {
  const area = outer.covers?.()
  return !!area && originsOf(layer).some(el => contains(area, el))
}

/** 新层在栈里的位置，以及登记这一刻与它有嵌套关系的层。 */
interface Placement {
  readonly index: number
  /** 新层开在它们的内容里，都排在新层之下。 */
  readonly parents: readonly Layer[]
  /** 开在新层内容里的已有层，都排在新层之上。 */
  readonly children: readonly Layer[]
}

/**
 * 新层插在栈里的位置：缺省排在最上面；开在哪几层的内容里就排在它们之上；
 * 已有的层开在新层的内容里时，新层排到其中最低那层之下，不管谁先登记；
 * 新层开在某个已有层罩住的区域里时，同样排到其中最低那层之下，但不低于它开在其里的层。
 */
function placementOf(existing: readonly Layer[], layer: Layer): Placement {
  let floor = 0
  const parents: Layer[] = []
  existing.forEach((other, index) => {
    // 新层开在这一层的内容里：新层必须排在它之上，同时记为它的子层
    if (opensInside(layer, other)) {
      floor = index + 1
      parents.push(other)
    }
  })
  // 已有的、开在新层内容里的层
  const children = existing.filter((other, index) => index >= floor && opensInside(other, layer))
  // 新层开在某个已有层罩住的区域里
  const covering = existing.findIndex((other, index) => index >= floor && opensUnder(layer, other))
  const nested = children.length ? existing.indexOf(children[0]!) : existing.length
  const index = covering === -1 ? nested : Math.min(nested, covering)
  return { index, parents, children }
}

/** 创建某个 Document 的层注册表：维护一条从底到顶的层栈，登记、释放与同步时通知订阅者，并给出每层的视觉层级。 */
export function createLayerRegistry(doc: Document): LayerRegistry {
  type Subscriber = (layers: readonly Layer[]) => void
  type CollectedError = { found: false } | { found: true, error: unknown }

  let layers: readonly Layer[] = Object.freeze([])
  // 每一层开在哪几层的内容里，登记时按当时的 DOM 记下：释放时节点可能已经卸掉、引用已经清空
  const parentsOf = new WeakMap<Layer, Set<Layer>>()
  const subs = new Set<Subscriber>()
  let seq = 0
  let changing = false
  let notifying = false

  const frozenSnapshot = (next: Layer[]): readonly Layer[] => Object.freeze(next)

  // 把 0 个、1 个或多个异常汇总成一个：多个用 AggregateError 包起来
  const collectedError = (errors: unknown[], message: string): CollectedError => {
    // 恰好一个异常：原样交出
    if (errors.length === 1)
      return { found: true, error: errors[0] }
    // 多个异常：合并成一个
    if (errors.length > 1)
      return { found: true, error: new AggregateError(errors, message, { cause: errors[0] }) }
    return { found: false }
  }

  // 依次通知每个订阅者，一个抛错不影响后面的，全部通知完再汇总异常
  const notify = (participants: Subscriber[], snapshot: readonly Layer[], phase: string): CollectedError => {
    const errors: unknown[] = []
    notifying = true
    // 通知期间置位，用来拦截订阅者里的嵌套 register / dispose
    try {
      // 逐个订阅者通知
      for (const fn of participants) {
        // 单个订阅者抛错只记下来
        try {
          fn(snapshot)
        }
        catch (error) {
          errors.push(error)
        }
      }
    }
    finally {
      notifying = false
    }
    return collectedError(errors, `[xh] LayerRegistry ${phase}通知出现多个异常`)
  }

  // 通知期间与状态变更期间都不允许嵌套变更，避免订阅者读到半成品
  const assertCanChange = (): void => {
    // 正在通知订阅者
    if (notifying)
      throw new Error('[xh] LayerRegistry 通知期间禁止嵌套 register/dispose')
    // 正在变更栈
    if (changing)
      throw new Error('[xh] LayerRegistry 状态变更期间禁止嵌套 register/dispose')
  }

  // 在「变更中」标记里执行一次变更，结束后一定撤销标记
  const runChange = <T>(change: () => T): T => {
    assertCanChange()
    changing = true
    // 无论成功失败都撤销标记
    try {
      return change()
    }
    finally {
      changing = false
    }
  }

  // 发布新的层栈并通知订阅者；通知出错就回滚到原栈再通知一次，保证订阅者最终看到一致的状态
  const publishRegistration = (next: readonly Layer[]): void => {
    const previous = layers
    const participants = [...subs]
    layers = next
    const changeResult = notify(participants, next, '注册变更')
    // 通知顺利：发布完成
    if (!changeResult.found)
      return

    layers = previous
    // 有订阅者抛错：栈回到变更前，让订阅者按旧栈补偿
    const rollbackResult = notify(participants, previous, '注册补偿')
    // 补偿通知顺利：只抛出最初的错误
    if (!rollbackResult.found)
      throw changeResult.error
    // 补偿也出错：两个错误一并交出
    throw new AggregateError(
      [changeResult.error, rollbackResult.error],
      '[xh] LayerRegistry 注册通知与补偿通知同时失败',
      { cause: changeResult.error },
    )
  }

  /** 排在 index 之上、登记时记下开在 layer 里的层。 */
  const nestedFrom = (index: number, layer: Layer): Layer[] =>
    layers.slice(index + 1).filter(above => parentsOf.get(above)?.has(layer))

  const register: LayerRegistry['register'] = input => runChange(() => {
    const id = `layer-${++seq}`
    const layer: Layer = Object.freeze({ ...input, id })
    const placement = placementOf(layers, layer)
    const at = placement.index
    publishRegistration(frozenSnapshot([...layers.slice(0, at), layer, ...layers.slice(at)]))
    parentsOf.set(layer, new Set(placement.parents))
    // 原先已登记、开在新层内容里的层：把新层记为它们的父层
    for (const child of placement.children)
      parentsOf.get(child)?.add(layer)

    let disposed = false
    // 释放这一层；重复调用无效
    const dispose: Cleanup = () => {
      // 已经释放过
      if (disposed)
        return
      runChange(() => {
        const idx = layers.indexOf(layer)
        // 栈里找不到这一层
        if (idx === -1)
          throw new Error(`[xh] LayerRegistry 无法释放未登记的层: ${layer.id}`)
        const participants = [...subs]
        let diagnosticResult: CollectedError = { found: false }
        // 只在开在它里面的层还压在上面时报；后来另开、不开在它里面的层压在上面时，从中间释放照常进行
        const nested = nestedFrom(idx, layer)
        // 还有开在它里面的层压在上面：它们会比它晚释放，报一条诊断；诊断出错不拦截释放，先记下来
        if (nested.length) {
          // 诊断本身可能抛错（订阅者异常），不能因此拦住释放
          try {
            reportDiagnostic({
              code: DIAGNOSTIC_CODES.layerDisposeNotTop,
              level: 'error',
              message: `dispose 的层上面还有开在它里面的层，它们会比它晚释放: ${layer.id}`,
              detail: { layerId: layer.id, index: idx, depth: layers.length, nested: nested.map(above => above.id) },
            })
          }
          catch (error) {
            diagnosticResult = { found: true, error }
          }
        }
        // 从栈中摘掉这一层
        layers = frozenSnapshot([
          ...layers.slice(0, idx),
          ...layers.slice(idx + 1),
        ])
        disposed = true
        // 释放后通知订阅者
        const notificationResult = notify(participants, layers, '释放')
        // 非栈顶诊断与释放通知都出错：合并上报
        if (diagnosticResult.found && notificationResult.found) {
          throw new AggregateError(
            [diagnosticResult.error, notificationResult.error],
            '[xh] LayerRegistry 非栈顶诊断与释放通知同时失败',
            { cause: diagnosticResult.error },
          )
        }
        // 只有诊断出错
        if (diagnosticResult.found)
          throw diagnosticResult.error
        // 只有通知出错
        if (notificationResult.found)
          throw notificationResult.error
      })
    }
    return { layer, dispose }
  })

  const indexOf = (layer: Layer): number => layers.indexOf(layer)

  // 视觉层级：由栈位置与层种类、是否模态算出一个 z-index 表达式
  const visualOf: LayerRegistry['visualOf'] = (layer) => {
    const visualIndex = indexOf(layer)
    // 没登记的层没有位置
    if (visualIndex === -1)
      throw new Error(`[xh] LayerRegistry 无法读取未登记层的视觉层级: ${layer.id}`)
    const visualLane = KIND_LANE[layer.kind] + (layer.isModal() ? 1 : 0)
    return Object.freeze({
      visualIndex,
      visualLane,
      // 逻辑序号占高位，kind/modal 只占当前序号内的 lane；后来登记的 modal
      // 因此仍高于更早的 popover，嵌套 popover 也必然高于所属 modal。
      visualLayer: `calc(var(--xh-layer-modal, 1100) + ${visualIndex * VISUAL_STRIDE + visualLane})`,
    })
  }

  const sync: LayerRegistry['sync'] = layer => runChange(() => {
    // 层本身的属性变了（例如动态切换模态）：通知订阅者重新计算
    if (indexOf(layer) === -1)
      throw new Error(`[xh] LayerRegistry 无法同步未登记的层: ${layer.id}`)
    const result = notify([...subs], layers, '动态同步')
    // 通知时有订阅者抛错：交出去
    if (result.found)
      throw result.error
  })

  // 找出某个节点属于哪一层、通过什么关系属于：从栈顶往下查，先中的先返回
  const layerOf: LayerRegistry['layerOf'] = (node) => {
    // 从最上层往下，找到第一个包含它的层
    for (let i = layers.length - 1; i >= 0; i--) {
      const layer = layers[i]!
      // 在层内容节点里
      if (contains(layer.node(), node))
        return { layer, via: 'node' }
      // 在层的附属表面里（如定位层）
      if (layer.surfaces().some(s => contains(s, node)))
        return { layer, via: 'surface' }
      // 在层的分支里（如触发器与它登记的相关节点）
      if (layer.branches().some(b => contains(b, node)))
        return { layer, via: 'branch' }
    }
    return undefined
  }

  // 栈里在这一层之上的所有层的节点、分支与表面；外部点击与失活要避开它们
  const elementsAbove: LayerRegistry['elementsAbove'] = (layer) => {
    const from = layers.indexOf(layer)
    // 没登记的层：没有「之上」
    if (from === -1)
      return []
    const out: Element[] = []
    for (let i = from + 1; i < layers.length; i++) {
      const above = layers[i]!
      const node = above.node()
      // 层的内容节点可能已卸掉
      if (node)
        out.push(node)
      out.push(...above.branches(), ...above.surfaces())
    }
    return out
  }

  const nestedAbove: NonNullable<LayerRegistry['nestedAbove']> = (layer) => {
    const from = layers.indexOf(layer)
    return Object.freeze(from === -1 ? [] : nestedFrom(from, layer))
  }

  const publicRegistry: LayerRegistry = {
    ownerDocument: doc,
    register,
    list: () => layers,
    top: () => layers[layers.length - 1],
    indexOf,
    visualOf,
    sync,
    layerOf,
    elementsAbove,
    nestedAbove,
    subscribe: (fn) => {
      subs.add(fn)
      return () => void subs.delete(fn)
    },
  }
  return Object.freeze(publicRegistry)
}

interface InlineStyleTarget extends Element {
  readonly style: CSSStyleDeclaration
}

interface PreviousLayerStyle {
  readonly value: string
  readonly priority: string
  applied: string
}

export interface LayerVisualBindingOptions {
  registry: LayerRegistry
  layer: Layer
  /** 框架提交调度；不给时同步写入。 */
  flush?: (fn: () => void) => void
}

/** 元素是否带 style 属性（HTML 与 SVG 元素都有，普通 Element 没有）。 */
function hasInlineStyle(element: Element): element is InlineStyleTarget {
  return 'style' in element
}

/**
 * 把 Registry 派生的视觉层级写入本层宿主；栈变化、动态 modal 与节点换代均走同一同步入口。
 */
export function bindLayerVisual(options: LayerVisualBindingOptions): Cleanup {
  const { registry, layer } = options
  const initialNode = layer.node()
  // 节点与注册表必须同属一个文档
  if (initialNode && registry.ownerDocument !== initialNode.ownerDocument)
    throw new Error('[xh] Layer 视觉绑定的 Registry 与节点必须属于同一 Document')

  let active = true
  let queued = false
  const applied = new Map<InlineStyleTarget, PreviousLayerStyle>()

  // 算出要写视觉层级变量的宿主元素
  const targets = (): InlineStyleTarget[] => {
    const explicit = layer.visuals?.()
    const values: Element[] = explicit ? [...explicit] : []
    // 层没有显式给视觉宿主：取内容节点、同作用域的直属父节点（定位层）与附属表面
    if (!explicit) {
      const node = layer.node()
      // 内容节点已卸掉就跳过
      if (node) {
        values.push(node)
        const parent = node.parentElement
        // 父节点与内容节点同属一个组件作用域：它是定位层，也要写
        if (parent && parent.dataset.scope === node.dataset.scope)
          values.push(parent)
      }
      // branches 里通常还含 trigger；trigger 不是视觉层宿主，不能把私有层变量写上去。
      // 标准浮层的 positioner 是 content 的同 scope 直属父节点，特殊结构可显式给 visuals。
      values.push(...layer.surfaces())
    }
    return [...new Set(values)].filter((element): element is InlineStyleTarget => {
      // 宿主必须与注册表同属一个文档
      if (element.ownerDocument !== registry.ownerDocument)
        throw new Error('[xh] Layer 视觉宿主必须属于 Registry 的 Document')
      return hasInlineStyle(element)
    })
  }

  // 撤销写入：把元素上的层级变量恢复到写入之前
  const restore = (element: InlineStyleTarget, previous: PreviousLayerStyle): void => {
    // 值已被别处改过：不覆盖
    if (element.style.getPropertyValue(LAYER_VISUAL_PROPERTY) !== previous.applied)
      return
    // 写入前有值：连同优先级写回；没有就移除
    if (previous.value)
      element.style.setProperty(LAYER_VISUAL_PROPERTY, previous.value, previous.priority)
    else
      element.style.removeProperty(LAYER_VISUAL_PROPERTY)
  }

  // 把当前视觉层级写到宿主上，并还原不再是宿主的元素
  const apply = (): void => {
    queued = false
    // 绑定已解除
    if (!active)
      return
    const visualLayer = registry.visualOf(layer).visualLayer
    const next = new Set(targets())
    for (const element of next) {
      let previous = applied.get(element)
      // 第一次写这个元素：记下它原来的值，释放时能还原
      if (!previous) {
        previous = {
          value: element.style.getPropertyValue(LAYER_VISUAL_PROPERTY),
          priority: element.style.getPropertyPriority(LAYER_VISUAL_PROPERTY),
          applied: visualLayer,
        }
        applied.set(element, previous)
      }
      previous.applied = visualLayer
      element.style.setProperty(LAYER_VISUAL_PROPERTY, visualLayer)
    }
    // 上次写过、这次不再是宿主的元素：还原并忘掉
    for (const [element, previous] of applied) {
      if (next.has(element))
        continue
      applied.delete(element)
      restore(element, previous)
    }
  }

  // 排一次同步；已经排了就不重复
  const schedule = (): void => {
    // 绑定已解除，或本轮已经排过队
    if (!active || queued)
      return
    queued = true
    // 适配器给了刷新通道就挂到它的下一轮，没给就立刻写
    if (options.flush)
      options.flush(apply)
    else
      apply()
  }

  const unsubscribe = registry.subscribe(schedule)
  // 订阅栈变化并同步一次；首次同步失败要撤销已写入的内容再抛出
  try {
    schedule()
  }
  catch (error) {
    active = false
    unsubscribe()
    // 回滚已写入的视觉层级
    for (const [element, previous] of applied)
      restore(element, previous)
    applied.clear()
    throw error
  }
  return () => {
    // 重复调用无效
    if (!active)
      return
    active = false
    unsubscribe()
    // 还原所有写过的宿主
    for (const [element, previous] of applied)
      restore(element, previous)
    applied.clear()
  }
}

const registry = createPageSharedRegistry('layer-registry@1', createLayerRegistry)

/** 取该 document 的共享 LayerRegistry；页面上装了几份 core 也是同一个。 */
export function getLayerRegistry(doc: Document): LayerRegistry {
  return registry.get(doc)
}
