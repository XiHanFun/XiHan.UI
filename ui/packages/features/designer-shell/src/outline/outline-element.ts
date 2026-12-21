/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// <xh-designer-outline>：页面结构。按树列出模板里的内容，选中、标出、删除与挪动都派发事件，由设计器翻成自己的操作；
// 选中集合受控、照文件管理器多选，展开状态按节点 id 保留，键盘与读屏照 xh-tree 的约定。

import type { IconRecord } from '@xihan-ui/core'
import type { PropertyValues } from '@xihan-ui/web-components/authoring'
import type { DesignerOutlineTranslations } from '../translations'
import { createCounterIdGenerator } from '@xihan-ui/core'
import { BOOLEAN_CONVERTER, createAuthoredElement, createGeneratedElement, emitEvent, setText, SVG_NS, XhConfigController, XhReactiveElement } from '@xihan-ui/web-components/authoring'
import { defineOutlineElements } from '../internal/ui-elements'

/** 页面结构里的一行。 */
export interface DesignerOutlineNode {
  /** 节点 id，在整棵树里唯一。 */
  readonly id: string
  /** 显示的名字，已按语言取好。 */
  readonly label: string
  /** 名字下方的一行副文本，如种类名、数据键。 */
  readonly description?: string
  readonly icon?: IconRecord
  /** 下一层；有数组就是分支（空数组也能放进东西），没有就是叶子。 */
  readonly children?: readonly DesignerOutlineNode[]
  /** 分支第一次出现时展不展开，缺省 true；false 的先收起，之后随用户展开收起，选中它下面的行时照样展开。 */
  readonly expanded?: boolean
  /** 缺省 true。false 的行只作分组：点了只展开收起，不进选中、不派发 node-select。 */
  readonly selectable?: boolean
  /** 缺省 true。false 的行自己不能挪：按住拖不起来，Alt + 方向键也挪不动；仍能当落点。 */
  readonly movable?: boolean
  /** 缺省 true。false 的行没有删除钮，Delete 不删它。 */
  readonly deletable?: boolean
}

/** 一次挪动：把 id 挪到 parent（null 为顶层）下第 index 位，0 起，已按先摘后插修正。 */
export interface DesignerOutlineMove {
  readonly id: string
  readonly parent: string | null
  readonly index: number
}

/** 页面结构派发的事件。 */
export interface DesignerOutlineEventMap {
  /**
   * 用户在树上改了选中，ids 是整份新的选中（可能为空）：点击换成这一行，按住 Ctrl / ⌘ 点击或按 Ctrl / ⌘ + Space 加选与取消，
   * 按住 Shift 点击选一段，一段里夹着的分组行不算。选中集合受控，元素不自己改。
   */
  'node-select': CustomEvent<{ ids: string[] }>
  /** 悬停或焦点所在的行变了；离开整棵树时为 null。 */
  'node-highlight': CustomEvent<{ id: string | null }>
  /** 按了删除钮或 Delete / Backspace。 */
  'node-delete': CustomEvent<{ ids: string[] }>
  /** 拖动或 Alt + 方向键挪了一行，已经过 allowMove 判定。 */
  'node-move': CustomEvent<DesignerOutlineMove>
}

const DEFAULT_TRANSLATIONS: DesignerOutlineTranslations = {
  title: 'Structure',
  help: 'Everything in the template as a tree. Choose an item to select it on the canvas; drag it, or press Alt with an arrow key, to move it.',
  search: 'Search structure',
  noMatches: 'No matching items',
  empty: 'Nothing here yet',
  remove: label => `Delete ${label}`,
}

const TAG = 'xh-designer-outline'

/** 行：叶子是 item，分支的可点那一行是 branch-control；两者都带 data-id。 */
const ROW_SELECTOR = '[data-scope="tree"][data-id]'

/** <xh-tree> 的节点数据里用到的几项。 */
interface OutlineTreeNode {
  readonly value: string
  readonly label: string
  readonly description?: string
  /** false 时这一行拖不起来，仍能当落点。 */
  readonly draggable?: false
  readonly children?: OutlineTreeNode[]
}

/** 树上受控的数据、选中、展开、拖动与落点判定。 */
type OutlineTree = HTMLElement & {
  collection?: OutlineTreeNode[]
  selection?: string[]
  expandedValue?: string[]
  nodeReorderable?: boolean
  allowNodeDrop?: (move: { value: string, parent: string | null, index: number }) => boolean
}

interface Parts {
  readonly header: HTMLElement
  readonly title: HTMLElement
  readonly search: HTMLElement & { value?: string }
  readonly searchInput: HTMLInputElement
  readonly body: HTMLElement
  readonly empty: HTMLElement
}

/** 两组 id 是不是同一批，不计先后。 */
function sameIds(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every(id => b.includes(id))
}

/** 名字或副文本包含搜索词（不分大小写） */
function matches(node: DesignerOutlineNode, query: string): boolean {
  return node.label.toLocaleLowerCase().includes(query) || (node.description?.toLocaleLowerCase().includes(query) ?? false)
}

/** 按搜索词留下命中的节点（连同它的全部下级）与命中节点的上级。 */
function filterNodes(nodes: readonly DesignerOutlineNode[], query: string): DesignerOutlineNode[] {
  const kept: DesignerOutlineNode[] = []
  // 命中的节点连同全部下级保留；没命中的看下级，有命中的下级就保留它（带上级链）
  for (const node of nodes) {
    // 自己命中：整棵子树保留
    if (matches(node, query)) {
      kept.push(node)
      continue
    }
    const children = filterNodes(node.children ?? [], query)
    // 有下级命中：保留这个上级，只带命中的下级
    if (children.length > 0)
      kept.push({ ...node, children })
  }
  return kept
}

/** 转成树组件的数据：movable 为 false 的行不可拖 */
function treeNodes(nodes: readonly DesignerOutlineNode[]): OutlineTreeNode[] {
  return nodes.map(node => ({
    value: node.id,
    label: node.label,
    ...(node.description === undefined ? {} : { description: node.description }),
    ...(node.movable === false ? { draggable: false as const } : {}),
    ...(node.children === undefined ? {} : { children: treeNodes(node.children) }),
  }))
}

/** 全部分支的 id。 */
// 递归收集所有分支（有下级的节点）的 id
function branchIds(nodes: readonly DesignerOutlineNode[], out: string[] = []): string[] {
  for (const node of nodes) {
    // 叶子不算分支
    if (node.children === undefined)
      continue
    out.push(node.id)
    branchIds(node.children, out)
  }
  return out
}

/** 节点 id 到节点与它的上级链。 */
// 建 id 到「节点与上级链」的索引
function indexNodes(nodes: readonly DesignerOutlineNode[], parents: readonly string[] = [], out = new Map<string, { node: DesignerOutlineNode, parents: readonly string[] }>()): Map<string, { node: DesignerOutlineNode, parents: readonly string[] }> {
  // 逐个节点登记；有下级的继续往里建
  for (const node of nodes) {
    out.set(node.id, { node, parents })
    if (node.children !== undefined)
      indexNodes(node.children, [...parents, node.id], out)
  }
  return out
}

export class XhDesignerOutlineElement extends XhReactiveElement {
  static override properties = {
    nodes: { attribute: false },
    selection: { attribute: false },
    allowMove: { attribute: false },
    searchable: { converter: BOOLEAN_CONVERTER },
    readonly: { converter: BOOLEAN_CONVERTER },
    headless: { converter: BOOLEAN_CONVERTER },
    translations: { attribute: false },
  }

  /** 整棵树。 */
  declare nodes: readonly DesignerOutlineNode[] | undefined
  /** 选中的行 id；受控，设计器的选择变了就换上新值。从外面换的（不是照着 node-select 写回的）把新选上的第一行滚进可见区。 */
  declare selection: readonly string[] | undefined
  /** 一次挪动许不许；不给就不能拖。movable 为 false 的行先被拦下，不问它。 */
  declare allowMove: ((move: DesignerOutlineMove) => boolean) | undefined
  /** 显示搜索框，按名字与副文本过滤；命中的行连同上级一起展开显示，过滤时不能拖。 */
  declare searchable?: boolean
  /** 只读：能选、能标出，不能删、不能挪。 */
  declare readonly?: boolean
  /** 放进外框的面板时写上：不画自己的标题，标题由外框的选项卡显示，仍给树命名。 */
  declare headless?: boolean
  /** 元素自己的文案，压在全局配置之上。 */
  declare translations: Partial<DesignerOutlineTranslations> | undefined

  /** 注册页面结构用到的库内元素。 */
  static defineDependencies(): void {
    defineOutlineElements()
  }

  readonly #config = new XhConfigController(this)
  readonly #ids = createCounterIdGenerator('xh-designer-outline')
  #parts: Parts | undefined
  #query = ''
  /** 收起的分支 id；没记的分支缺省展开。 */
  readonly #collapsed = new Set<string>()
  /** 出现过的分支 id：expanded 为 false 的只在第一次出现时收起。 */
  readonly #seen = new Set<string>()
  #index = new Map<string, { node: DesignerOutlineNode, parents: readonly string[] }>()
  #tree: OutlineTree | undefined
  #rendered: readonly unknown[] = []
  /** 最近一次派发的标出；null 为没有。 */
  #highlighted: string | null = null
  /** 指针悬停的行与焦点所在的行；指针离开时退回焦点所在的行。 */
  #hovered: string | null = null
  #focused: string | null = null
  /** 最近一次 node-select 交出的选中；设计器照着写回时不再把行滚进可见区。 */
  #requested: readonly string[] | undefined

  constructor() {
    super()
    this.searchable = false
    this.readonly = false
    this.headless = false
  }

  /** 刷新：标题与搜索框、索引；首次出现的分支按 expanded 决定是否收起；选中变化时展开被选中行的上级，并找出要滚入视野的行；按搜索词过滤；输入变了才整棵重画；同步树的选中、展开与可拖动；最后把新选上的行滚进视野 */
  protected override update(changed: PropertyValues): void {
    super.update(changed)
    const parts = this.#ensureParts()
    const t = this.#translations()
    setText(parts.title, t.title)
    parts.title.hidden = this.headless === true
    parts.search.hidden = !this.searchable
    parts.header.hidden = this.headless === true && !this.searchable
    parts.searchInput.setAttribute('aria-label', t.search)
    parts.searchInput.setAttribute('placeholder', t.search)
    const nodes = this.nodes ?? []
    this.#index = indexNodes(nodes)
    // 只处理第一次出现的分支：声明 expanded 为 false 的这时收起，之后以用户的展开收起为准
    for (const [id, { node }] of this.#index) {
      if (node.children === undefined || this.#seen.has(id))
        continue
      this.#seen.add(id)
      if (node.expanded === false)
        this.#collapsed.add(id)
    }
    const selection = this.#selection()
    let reveal: string | undefined
    // 选中变了：展开被选中行的所有上级，保证看得见
    if (changed.has('selection')) {
      for (const id of selection) {
        for (const parent of this.#index.get(id)?.parents ?? [])
          this.#collapsed.delete(parent)
      }
      const echoed = this.#requested !== undefined && sameIds(this.selection ?? [], this.#requested)
      this.#requested = undefined
      const before = (changed.get('selection') as readonly string[] | undefined) ?? []
      reveal = echoed ? undefined : selection.find(id => !before.includes(id))
    }
    const query = this.searchable ? this.#query.trim().toLocaleLowerCase() : ''
    const shown = query === '' ? nodes : filterNodes(nodes, query)
    setText(parts.empty, query === '' ? t.empty : t.noMatches)
    parts.empty.hidden = shown.length > 0
    // 比的是节点与搜索词，不比过滤结果：过滤每次都得出新数组，拿它比的话搜索时换个选中也会整棵重画
    const inputs = [nodes, query, this.readonly, t.remove]
    // 节点、搜索词、只读状态或文案变了才整棵重画
    if (inputs.length !== this.#rendered.length || inputs.some((input, index) => input !== this.#rendered[index])) {
      this.#rendered = inputs
      this.#render(shown, t)
    }
    const tree = this.#tree
    // 树还没建（没有节点）
    if (tree === undefined)
      return
    tree.selection = selection
    tree.expandedValue = query === '' ? branchIds(shown).filter(id => !this.#collapsed.has(id)) : branchIds(shown)
    // 只有宿主给了 allowMove、非只读、且没在搜索时才能拖
    tree.nodeReorderable = this.allowMove !== undefined && this.readonly !== true && query === ''
    // 外部换的选中：等渲染完把新选上的那一行滚进视野
    if (reveal !== undefined)
      void this.updateComplete.then(() => this.#row(reveal)?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' }))
  }

  /** 取文案：元素自己给的压在全局配置之上 */
  #translations(): DesignerOutlineTranslations {
    return this.#config.translations<DesignerOutlineTranslations>(TAG, DEFAULT_TRANSLATIONS, this.translations)
  }

  /** 受控的选中里还在树上、能选的那些。 */
  #selection(): string[] {
    return (this.selection ?? []).filter(id => this.#index.get(id)?.node.selectable !== false && this.#index.has(id))
  }

  /** 建骨架（标题、搜索框、正文、空状态）并接好事件；还在自己的子树里就复用 */
  #ensureParts(): Parts {
    // 骨架还在：复用
    if (this.#parts?.header.parentElement === this)
      return this.#parts
    const doc = this.ownerDocument
    const title = createAuthoredElement(doc, 'span', { 'data-part': 'title', 'id': this.#ids.scopeId() })
    const searchInput = createAuthoredElement(doc, 'input', { 'data-xh-part': 'input' })
    const search: Parts['search'] = createAuthoredElement(doc, 'xh-text-field', { 'type': 'search', 'clearable': true, 'size': 'sm', 'data-part': 'search' }, [
      createAuthoredElement(doc, 'div', { 'data-xh-part': 'root' }, [
        createAuthoredElement(doc, 'div', { 'data-xh-part': 'control' }, [
          searchInput,
          createAuthoredElement(doc, 'button', { 'data-xh-part': 'clear-trigger', 'type': 'button' }),
        ]),
      ]),
    ])
    search.addEventListener('value-change', (event) => {
      event.stopPropagation()
      const { value } = (event as CustomEvent<{ value: string }>).detail
      search.value = value
      this.#query = value
      this.requestUpdate()
    })
    const header = createGeneratedElement(doc, 'div', { 'data-part': 'header' }, [title, search])
    const body = createGeneratedElement(doc, 'div', { 'data-part': 'body' })
    // 树的宿主不占盒，指针离开整棵树按正文这一层算
    body.addEventListener('pointerover', this.#onPointerOver)
    body.addEventListener('pointerleave', this.#onPointerLeave)
    const empty = createGeneratedElement(doc, 'div', { 'data-part': 'empty' })
    this.prepend(header, body, empty)
    this.#parts = { header, title, search, searchInput, body, empty }
    this.#rendered = []
    return this.#parts
  }

  /** 整棵树重新铺一遍；焦点原在树里的，回到同一 id 的行上。 */
  #render(nodes: readonly DesignerOutlineNode[], t: DesignerOutlineTranslations): void {
    const parts = this.#parts!
    const doc = this.ownerDocument
    const active = doc.activeElement
    const focused = active instanceof HTMLElement && this.#tree?.contains(active) ? active.closest('[role="treeitem"]')?.getAttribute('value') ?? undefined : undefined
    // 没有节点：移除树，只留空状态
    if (nodes.length === 0) {
      this.#tree = undefined
      parts.body.replaceChildren()
      return
    }
    const tree: OutlineTree = createAuthoredElement(doc, 'xh-tree', { 'size': 'sm', 'variant': 'ghost', 'selection-mode': 'extended', 'data-part': 'tree' }, [
      createAuthoredElement(doc, 'div', { 'data-xh-part': 'root' }, [
        createAuthoredElement(doc, 'div', { 'data-xh-part': 'tree', 'aria-labelledby': parts.title.id }, nodes.map(node => this.#node(node, t))),
        createAuthoredElement(doc, 'div', { 'data-xh-part': 'live-region' }),
      ]),
    ])
    tree.collection = treeNodes(nodes)
    tree.allowNodeDrop = (move) => {
      const found = this.#index.get(move.value)
      return found !== undefined && found.node.movable !== false && (this.allowMove?.({ id: move.value, parent: move.parent, index: move.index }) ?? false)
    }
    tree.addEventListener('selection-change', this.#onSelectionChange)
    tree.addEventListener('expanded-value-change', this.#onExpandedChange)
    tree.addEventListener('node-move', this.#onNodeMove)
    tree.addEventListener('focusin', this.#onFocusIn)
    tree.addEventListener('focusout', this.#onFocusOut)
    tree.addEventListener('keydown', this.#onKeyDown)
    this.#tree = tree
    parts.body.replaceChildren(tree)
    // 焦点原本在树里：重画后还给同一 id 的行
    if (focused !== undefined)
      void this.updateComplete.then(() => this.#treeitem(focused)?.focus())
  }

  /** 节点有图标才放图标 */
  #icon(node: DesignerOutlineNode): HTMLElement[] {
    // 没有图标
    if (!node.icon)
      return []
    const doc = this.ownerDocument
    const svg = doc.createElementNS(SVG_NS, 'svg')
    svg.setAttribute('data-xh-part', 'root')
    const glyph = doc.createElementNS(SVG_NS, 'g')
    glyph.setAttribute('data-xh-part', 'glyph')
    svg.append(glyph)
    const icon: HTMLElement & { icon?: IconRecord } = createAuthoredElement(doc, 'xh-icon', { 'size': 'sm', 'data-part': 'node-icon' }, [svg])
    icon.icon = node.icon
    return [icon]
  }

  /** 行尾的删除钮：只接指针，对读屏隐藏、不占 Tab 位，键盘与读屏用 Delete。 */
  #deleteTrigger(node: DesignerOutlineNode, t: DesignerOutlineTranslations): HTMLElement[] {
    // 只读或节点不可删：不放删除钮
    if (this.readonly === true || node.deletable === false)
      return []
    const trigger = createAuthoredElement(this.ownerDocument, 'button', { 'type': 'button', 'data-part': 'delete-trigger', 'tabindex': -1, 'aria-hidden': 'true', 'aria-label': t.remove(node.label) })
    // 按下不夺焦点：这颗钮对读屏隐藏，焦点不该停在它上面
    trigger.addEventListener('mousedown', event => event.preventDefault())
    trigger.addEventListener('click', (event) => {
      event.stopPropagation()
      emitEvent(this, 'node-delete', { ids: [node.id] })
    })
    return [trigger]
  }

  /** 一行：没有下级的是 item，有下级的是 branch；行上带 data-id 供悬停认领。 */
  #node(node: DesignerOutlineNode, t: DesignerOutlineTranslations): HTMLElement {
    const doc = this.ownerDocument
    // 没有下级的是 item，有下级的是 branch
    if (node.children === undefined) {
      return createAuthoredElement(doc, 'div', { 'data-xh-part': 'item', 'value': node.id, 'data-id': node.id }, [
        ...this.#icon(node),
        createAuthoredElement(doc, 'span', { 'data-xh-part': 'item-text' }, [node.label]),
        ...(node.description === undefined ? [] : [createAuthoredElement(doc, 'span', { 'data-xh-part': 'item-description' }, [node.description])]),
        ...this.#deleteTrigger(node, t),
        createAuthoredElement(doc, 'span', { 'data-xh-part': 'item-indicator' }),
      ])
    }
    return createAuthoredElement(doc, 'div', { 'data-xh-part': 'branch', 'value': node.id }, [
      createAuthoredElement(doc, 'div', { 'data-xh-part': 'branch-control', 'data-id': node.id }, [
        createAuthoredElement(doc, 'span', { 'data-xh-part': 'branch-trigger' }),
        ...this.#icon(node),
        createAuthoredElement(doc, 'span', { 'data-xh-part': 'branch-text' }, [node.label]),
        ...(node.description === undefined ? [] : [createAuthoredElement(doc, 'span', { 'data-xh-part': 'branch-description' }, [node.description])]),
        ...this.#deleteTrigger(node, t),
        createAuthoredElement(doc, 'span', { 'data-xh-part': 'item-indicator' }),
      ]),
      createAuthoredElement(doc, 'div', { 'data-xh-part': 'branch-content' }, node.children.map(child => this.#node(child, t))),
    ])
  }

  /** 找某个 id 对应的行 */
  #row(id: string): HTMLElement | null {
    return [...this.#tree?.querySelectorAll<HTMLElement>(ROW_SELECTOR) ?? []].find(row => row.dataset.id === id) ?? null
  }

  /** 找某个 id 对应的树项 */
  #treeitem(id: string): HTMLElement | null {
    return [...this.#tree?.querySelectorAll<HTMLElement>('[role="treeitem"]') ?? []].find(item => item.getAttribute('value') === id) ?? null
  }

  /** 标出这一行；与上次相同时不再派发。 */
  #highlight(id: string | null): void {
    // 与上次相同：不重复派发
    if (id === this.#highlighted)
      return
    this.#highlighted = id
    emitEvent(this, 'node-highlight', { id })
  }

  /** 树要换成的选中：点到只作分组的那一行时只展开收起；一段里夹着的分组行不进选中；与现在的相同时不派发。 */
  readonly #onSelectionChange = (event: Event): void => {
    event.stopPropagation()
    const value = (event as CustomEvent<{ value: string[] }>).detail.value
    const current = this.#selection()
    const added = value.filter(id => !current.includes(id))
    const group = added.length === 1 ? this.#index.get(added[0]!)?.node : undefined
    // 点到的是只作分组、不可选的行：只切换展开收起，不改选中
    if (group?.selectable === false) {
      // 分组有下级才有展开收起
      if (group.children !== undefined) {
        // 已收起就展开，否则收起
        if (this.#collapsed.has(group.id))
          this.#collapsed.delete(group.id)
        else
          this.#collapsed.add(group.id)
        this.requestUpdate()
      }
      return
    }
    const ids = value.filter(id => this.#index.has(id) && this.#index.get(id)!.node.selectable !== false)
    // 换成的选中与现在相同：不派发
    if (sameIds(ids, current))
      return
    this.#requested = ids
    emitEvent(this, 'node-select', { ids })
  }

  /** 树的展开变了：没在搜索时才同步各分支的收起记录（搜索时展开是被迫的，不记） */
  readonly #onExpandedChange = (event: Event): void => {
    event.stopPropagation()
    const open = new Set((event as CustomEvent<{ value: string[] }>).detail.value)
    // 没在搜索时才记用户的展开收起
    if (this.#query.trim() === '' || !this.searchable) {
      // 在展开的集合里的分支取消收起，其余记为收起
      for (const id of branchIds(this.nodes ?? [])) {
        if (open.has(id))
          this.#collapsed.delete(id)
        else
          this.#collapsed.add(id)
      }
    }
    this.requestUpdate()
  }

  /** 拖放完成：转成 node-move 向外派发 */
  readonly #onNodeMove = (event: Event): void => {
    event.stopPropagation()
    const { value, parent, index } = (event as CustomEvent<{ value: string, parent: string | null, index: number }>).detail
    emitEvent(this, 'node-move', { id: value, parent, index })
  }

  /** 指针悬停：记下悬停的行并标出；没悬停在行上就标出焦点所在的行 */
  readonly #onPointerOver = (event: PointerEvent): void => {
    const row = (event.target as Element | null)?.closest<HTMLElement>(ROW_SELECTOR)
    this.#hovered = row?.dataset.id ?? null
    this.#highlight(this.#hovered ?? this.#focused)
  }

  readonly #onPointerLeave = (): void => {
    this.#hovered = null
    this.#highlight(this.#focused)
  }

  readonly #onFocusIn = (event: FocusEvent): void => {
    this.#focused = (event.target as Element | null)?.closest('[role="treeitem"]')?.getAttribute('value') ?? null
    this.#highlight(this.#hovered ?? this.#focused)
  }

  /** 焦点还在树里别处：不处理；离开了树就清掉焦点行，改标出悬停行 */
  readonly #onFocusOut = (event: FocusEvent): void => {
    if (this.#tree?.contains(event.relatedTarget as Node | null))
      return
    this.#focused = null
    this.#highlight(this.#hovered)
  }

  /** 按 Delete 或 Backspace（不带修饰键）删除：只读、焦点在输入框里时不处理；焦点行在选中里就删全部选中，否则只删焦点行；不可删的跳过 */
  readonly #onKeyDown = (event: KeyboardEvent): void => {
    // 不是单按删除键，或只读：不处理
    if ((event.key !== 'Delete' && event.key !== 'Backspace') || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || this.readonly === true)
      return
    const id = (event.target as Element | null)?.closest('[role="treeitem"]')?.getAttribute('value')
    // 没找到焦点行，或事件来自输入框一类：不处理
    if (id == null || (event.target as Element).closest('input, textarea, [contenteditable]'))
      return
    const selection = this.#selection()
    const ids = (selection.includes(id) ? selection : [id]).filter(item => this.#index.get(item)?.node.deletable !== false)
    // 没有可删的行：不处理
    if (ids.length === 0)
      return
    event.preventDefault()
    emitEvent(this, 'node-delete', { ids })
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'xh-designer-outline': XhDesignerOutlineElement
  }
}
