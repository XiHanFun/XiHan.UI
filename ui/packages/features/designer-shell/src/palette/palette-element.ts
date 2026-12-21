/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// <xh-designer-palette>：物料面板。按分组列出物料，可按名称与说明搜索、分组可折叠；平铺的组排成方形小卡片的网格，
// 有条目带下级时这一组按树显示。点击、回车、空格或触屏轻点派发 item-activate；按下拖动（触屏长按）经 startDrag 拖向放置目标。

import type { IconRecord } from '@xihan-ui/core'
import type { PropertyValues } from '@xihan-ui/web-components/authoring'
import type { DesignerPaletteTranslations } from '../translations'
import { createCounterIdGenerator } from '@xihan-ui/core'
import { BOOLEAN_CONVERTER, createAuthoredElement, createGeneratedElement, emitEvent, setAttributes, setText, SVG_NS, XhConfigController, XhReactiveElement } from '@xihan-ui/web-components/authoring'
import { startDrag } from '../drag/drag'
import { definePaletteElements } from '../internal/ui-elements'

/** 一个物料。 */
export interface DesignerPaletteItem {
  /** 物料 id，在整个面板内唯一。 */
  readonly id: string
  readonly label: string
  readonly icon?: IconRecord
  /** 名称下方的一行说明。 */
  readonly description?: string
  readonly disabled?: boolean
  /**
   * 只作浏览：照常显示，能用方向键走到、能展开下级，但不派发 item-activate、不能拖出。
   * 只用来分组的上级条目、只供查看的下级写它；用不了的条目写 disabled。
   */
  readonly browseOnly?: boolean
  /** 随 item-activate 与拖动交给设计器的数据。 */
  readonly payload?: unknown
  /**
   * 下级物料。组里有条目带了它时，这一组按树显示：带下级的条目可以展开、收起，展开状态按条目 id 保留，
   * 键盘与读屏按树的约定（上下键在可见的条目间移动，左右键收起、展开）；下级与上级一样可以激活、拖出。
   */
  readonly children?: readonly DesignerPaletteItem[]
}

/** 一组物料。 */
export interface DesignerPaletteGroup {
  readonly id: string
  readonly label: string
  /** 组名不显示、只留给读屏：面板里只有这一组、标题已经说清时用。可折叠时组名是折叠的把手，照常显示。 */
  readonly labelHidden?: boolean
  /** 物料怎么排：cards（缺省）排成卡片，有带下级的条目时改按树显示；list 总是一行一个，名称长、没有图标的（如字段）用它。 */
  readonly layout?: 'cards' | 'list'
  readonly items: readonly DesignerPaletteItem[]
}

/** 从物料面板拖出时交给放置目标的数据。 */
export interface DesignerPaletteDragPayload {
  readonly source: 'palette'
  readonly id: string
  readonly payload: unknown
}

/** 物料面板派发的事件。 */
export interface DesignerPaletteEventMap {
  'item-activate': CustomEvent<{ id: string, payload: unknown }>
}

const DEFAULT_TRANSLATIONS: DesignerPaletteTranslations = {
  title: 'Elements',
  search: 'Search elements',
  noMatches: 'No matching elements',
  empty: 'No elements',
}

const TAG = 'xh-designer-palette'

/** 一组里要显示的条目，以及搜索时要展开的上级。 */
interface Shown {
  readonly items: readonly DesignerPaletteItem[]
  readonly reveal: ReadonlySet<string>
}

/** 名称或说明包含搜索词（不分大小写） */
function matches(item: DesignerPaletteItem, query: string): boolean {
  return item.label.toLocaleLowerCase().includes(query) || (item.description?.toLocaleLowerCase().includes(query) ?? false)
}

/** 按搜索词留下命中的条目（连同它的全部下级）与命中条目的上级；上级记进 reveal 以便展开。 */
function filterItems(items: readonly DesignerPaletteItem[], query: string, reveal: Set<string>): DesignerPaletteItem[] {
  const kept: DesignerPaletteItem[] = []
  // 命中的条目连同全部下级保留；没命中的看下级，有命中的下级就保留它，并把它记进 reveal 以便展开
  for (const item of items) {
    // 自己命中：整棵子树保留
    if (matches(item, query)) {
      kept.push(item)
      continue
    }
    const children = filterItems(item.children ?? [], query, reveal)
    // 有下级命中：保留这个上级，只带命中的下级
    if (children.length > 0) {
      reveal.add(item.id)
      kept.push({ ...item, children })
    }
  }
  return kept
}

/** 写了按行排、或有带下级的条目就用树展示，否则平铺成卡片。 */
function asTree(group: DesignerPaletteGroup): boolean {
  return group.layout === 'list' || group.items.some(item => item.children !== undefined)
}

/** <xh-tree> 的节点数据里用到的几项。 */
interface PaletteTreeNode {
  readonly value: string
  readonly label: string
  readonly disabled?: boolean
  readonly description?: string
  readonly children?: PaletteTreeNode[]
}

/** 按组显示的树：节点数据、受控的选中与展开集合。 */
type PaletteTree = HTMLElement & { collection?: PaletteTreeNode[], selection?: string[], expandedValue?: string[] }

/** 树的节点数据：与标记同源，层级与禁用由它报给读屏。 */
function treeNodes(items: readonly DesignerPaletteItem[]): PaletteTreeNode[] {
  return items.map(item => ({
    value: item.id,
    label: item.label,
    ...(item.disabled === true ? { disabled: true } : {}),
    ...(item.description === undefined ? {} : { description: item.description }),
    ...(item.children === undefined ? {} : { children: treeNodes(item.children) }),
  }))
}

interface Parts {
  readonly header: HTMLElement
  readonly title: HTMLElement
  readonly search: HTMLElement & { value?: string }
  readonly searchInput: HTMLInputElement
  readonly body: HTMLElement
  /** 包着各组的委托提示的容器：悬停或聚焦到卡片时提示「名称 · 说明」。 */
  readonly groups: HTMLElement
  readonly empty: HTMLElement
}

/** 卡片里的说明前面垫的分隔，只进提示的文字（委托提示取 textContent），不显示、不进可及名。 */
const DESCRIPTION_SEPARATOR = ' · '

/** 同一行的判据：两张卡片的顶边相差不到这么多像素。 */
const SAME_ROW = 1

export class XhDesignerPaletteElement extends XhReactiveElement {
  static override properties = {
    groups: { attribute: false },
    searchable: { converter: BOOLEAN_CONVERTER },
    collapsible: { converter: BOOLEAN_CONVERTER },
    readonly: { converter: BOOLEAN_CONVERTER },
    headless: { converter: BOOLEAN_CONVERTER },
    translations: { attribute: false },
  }

  /** 物料分组。 */
  declare groups: readonly DesignerPaletteGroup[] | undefined
  /** 显示搜索框，按名称与说明过滤；命中的条目连同它的上级一起展开显示。 */
  declare searchable?: boolean
  /** 分组可折叠，折叠状态按分组 id 保留；搜索时匹配的分组一律展开。 */
  declare collapsible?: boolean
  /** 只读：物料只能浏览，不派发 item-activate、不能拖出。 */
  declare readonly?: boolean
  /** 放进外框的面板时写上：不画自己的标题，标题由外框的选项卡显示；外框的区已是这块地标，正文不再是地标。 */
  declare headless?: boolean
  /** 元素自己的文案，压在全局配置之上。 */
  declare translations: Partial<DesignerPaletteTranslations> | undefined

  /** 注册面板用到的库内元素。 */
  static defineDependencies(): void {
    definePaletteElements()
  }

  readonly #config = new XhConfigController(this)
  readonly #ids = createCounterIdGenerator('xh-designer-palette')
  #parts: Parts | undefined
  #query = ''
  #collapsed = new Set<string>()
  /** 树里展开着的条目 id；搜索时另按命中的条目展开，不改它。 */
  #expanded = new Set<string>()
  #rendered: readonly unknown[] = []
  #suppressClick = false

  constructor() {
    super()
    this.searchable = false
    this.collapsible = false
    this.readonly = false
    this.headless = false
  }

  /** 刷新：标题与搜索框；按搜索词过滤各组（组里没有命中的整组不显示）；分组、搜索词、可折叠或只读变了才整体重画 */
  protected override update(changed: PropertyValues): void {
    super.update(changed)
    const parts = this.#ensureParts()
    const t = this.#config.translations<DesignerPaletteTranslations>(TAG, DEFAULT_TRANSLATIONS, this.translations)
    setText(parts.title, t.title)
    parts.title.hidden = this.headless === true
    parts.search.hidden = !this.searchable
    parts.header.hidden = this.headless === true && !this.searchable
    // headless 时外框的区已是这块地标，正文不再是
    setAttributes(parts.body, this.headless === true ? { 'role': undefined, 'aria-labelledby': undefined } : { 'role': 'region', 'aria-labelledby': parts.title.id })
    parts.searchInput.setAttribute('aria-label', t.search)
    parts.searchInput.setAttribute('placeholder', t.search)
    const query = this.searchable ? this.#query.trim().toLocaleLowerCase() : ''
    const groups = (this.groups ?? [])
      .map((group) => {
        const reveal = new Set<string>()
        return { group, shown: { items: query === '' ? group.items : filterItems(group.items, query, reveal), reveal } }
      })
      .filter(({ shown }) => shown.items.length > 0)
    setText(parts.empty, query === '' ? t.empty : t.noMatches)
    parts.empty.hidden = groups.length > 0
    const inputs = [this.groups, query, this.collapsible, this.readonly]
    // 输入都没变：不重画
    if (inputs.length === this.#rendered.length && inputs.every((input, index) => input === this.#rendered[index]))
      return
    this.#rendered = inputs
    this.#render(groups, query !== '')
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
    const groups = createAuthoredElement(doc, 'div', { 'data-xh-part': 'trigger' })
    const tip = createAuthoredElement(doc, 'xh-tooltip', { 'data-part': 'item-tip', 'delegate': 'button[data-part="item"]', 'size': 'sm' }, [
      groups,
      createAuthoredElement(doc, 'div', { 'data-xh-part': 'positioner' }, [
        createAuthoredElement(doc, 'div', { 'data-xh-part': 'content' }, [createAuthoredElement(doc, 'div', { 'data-xh-part': 'arrow' })]),
      ]),
    ])
    const body = createGeneratedElement(doc, 'div', { 'data-part': 'body' }, [tip])
    const empty = createGeneratedElement(doc, 'div', { 'data-part': 'empty' })
    body.addEventListener('pointerdown', this.#onPointerDown)
    body.addEventListener('click', this.#onClick)
    body.addEventListener('keydown', this.#onKeyDown)
    this.prepend(header, body, empty)
    this.#parts = { header, title, search, searchInput, body, groups, empty }
    this.#rendered = []
    return this.#parts
  }

  /** 画各分组：带下级的组用树，其余用平铺卡片；可折叠时放进手风琴，否则每组一个带标签的分组；重画前焦点所在的卡片画完还给它 */
  #render(groups: readonly { group: DesignerPaletteGroup, shown: Shown }[], searching: boolean): void {
    const parts = this.#parts!
    const focused = this.#focusedId()
    const doc = this.ownerDocument
    const sections = groups.map(({ group, shown }) => {
      const list = asTree(group)
        ? this.#tree(group, shown, searching)
        : createAuthoredElement(doc, 'div', { 'data-part': 'group-items' }, shown.items.map(item => this.#item(item)))
      // 可折叠：每组是手风琴的一项；否则是带标签的普通分组
      if (this.collapsible) {
        return createAuthoredElement(doc, 'div', { 'data-xh-part': 'item', 'value': group.id }, [
          createAuthoredElement(doc, 'div', { 'data-xh-part': 'header' }, [
            createAuthoredElement(doc, 'button', { 'data-xh-part': 'trigger', 'type': 'button' }, [
              createAuthoredElement(doc, 'span', { 'data-xh-part': 'indicator' }),
              createAuthoredElement(doc, 'span', { 'data-part': 'group-label' }, [group.label]),
            ]),
          ]),
          createAuthoredElement(doc, 'div', { 'data-xh-part': 'content' }, [list]),
        ])
      }
      // 组名藏起来时节点还在，读屏照样念得到
      const label = createAuthoredElement(doc, 'div', { 'data-part': 'group-label', 'id': this.#ids.scopeId(), 'hidden': group.labelHidden === true ? true : undefined }, [group.label])
      return createAuthoredElement(doc, 'div', { 'data-part': 'group', 'role': 'group', 'aria-labelledby': label.id }, [label, list])
    })
    // 一个分组都没有时不建空的手风琴
    if (this.collapsible && sections.length > 0) {
      const accordion: HTMLElement & { value?: string[] } = createAuthoredElement(doc, 'xh-accordion', { 'multiple': true, 'size': 'sm', 'content-role': 'group', 'data-part': 'accordion' }, [
        createAuthoredElement(doc, 'div', { 'data-xh-part': 'root' }, sections),
      ])
      accordion.value = groups.map(({ group }) => group.id).filter(id => searching || !this.#collapsed.has(id))
      accordion.addEventListener('value-change', (event) => {
        event.stopPropagation()
        const open = (event as CustomEvent<{ value: string[] }>).detail.value
        accordion.value = open
        // 搜索时的展开是被迫的，不记用户的折叠
        if (searching)
          return
        // 同步各组的折叠记录：在展开集合里的取消折叠，其余记为折叠
        for (const { group } of groups) {
          if (open.includes(group.id))
            this.#collapsed.delete(group.id)
          else
            this.#collapsed.add(group.id)
        }
      })
      parts.groups.replaceChildren(accordion)
    }
    else {
      parts.groups.replaceChildren(...sections)
    }
    this.#rove(focused, focused !== undefined)
  }

  /** 条目有图标才放图标 */
  #icon(item: DesignerPaletteItem, size: 'sm' | 'md' = 'sm'): HTMLElement[] {
    // 没有图标
    if (!item.icon)
      return []
    const doc = this.ownerDocument
    const svg = doc.createElementNS(SVG_NS, 'svg')
    svg.setAttribute('data-xh-part', 'root')
    const glyph = doc.createElementNS(SVG_NS, 'g')
    glyph.setAttribute('data-xh-part', 'glyph')
    svg.append(glyph)
    const icon: HTMLElement & { icon?: IconRecord } = createAuthoredElement(doc, 'xh-icon', { 'size': size, 'data-part': 'item-icon' }, [svg])
    icon.icon = item.icon
    return [icon]
  }

  /** 条目不派发 item-activate、不能拖出：只读、禁用或只作浏览。 */
  #inert(item: DesignerPaletteItem): boolean {
    return this.readonly === true || item.disabled === true || item.browseOnly === true
  }

  /** 带下级的一组：一棵 <xh-tree>，选中集合受控为空，点选与确认键当作激活；展开集合按条目 id 保留。 */
  #tree(group: DesignerPaletteGroup, shown: Shown, searching: boolean): HTMLElement {
    const doc = this.ownerDocument
    const tree: PaletteTree = createAuthoredElement(doc, 'xh-tree', { 'size': 'sm', 'data-part': 'group-tree' }, [
      createAuthoredElement(doc, 'div', { 'data-xh-part': 'root' }, [
        createAuthoredElement(doc, 'div', { 'data-xh-part': 'tree', 'aria-label': group.label }, shown.items.map(item => this.#node(item))),
      ]),
    ])
    tree.collection = treeNodes(shown.items)
    tree.selection = []
    tree.expandedValue = searching ? [...shown.reveal] : [...this.#expanded]
    tree.addEventListener('selection-change', (event) => {
      event.stopPropagation()
      const id = (event as CustomEvent<{ value: string[] }>).detail.value[0]
      // 刚拖完那一下会带出一次选中：吞掉，不当作激活
      if (this.#suppressClick) {
        this.#suppressClick = false
        return
      }
      const item = id === undefined ? undefined : this.#find(id)
      // 只读、禁用或只作浏览的条目不激活
      if (item && !this.#inert(item))
        emitEvent(this, 'item-activate', { id: item.id, payload: item.payload })
    })
    tree.addEventListener('expanded-value-change', (event) => {
      event.stopPropagation()
      const open = (event as CustomEvent<{ value: string[] }>).detail.value
      tree.expandedValue = open
      // 搜索时的展开是被迫的，不记
      if (searching)
        return
      // 把树里各条目（含下级）的展开状态记进 #expanded
      const walk = (items: readonly DesignerPaletteItem[]): void => {
        for (const item of items) {
          if (open.includes(item.id))
            this.#expanded.add(item.id)
          else
            this.#expanded.delete(item.id)
          walk(item.children ?? [])
        }
      }
      walk(shown.items)
    })
    return tree
  }

  /** 树里的一个条目：没有下级的是 item，有下级的是 branch；行上带 data-id 供拖动认领。 */
  #node(item: DesignerPaletteItem): HTMLElement {
    const doc = this.ownerDocument
    const browse = item.browseOnly === true ? '' : undefined
    // 没有下级的是 item，有下级的是 branch
    if (item.children === undefined) {
      return createAuthoredElement(doc, 'div', { 'data-xh-part': 'item', 'value': item.id, 'data-id': item.id, 'data-browse-only': browse }, [
        ...this.#icon(item),
        createAuthoredElement(doc, 'span', { 'data-xh-part': 'item-text' }, [item.label]),
        ...(item.description === undefined ? [] : [createAuthoredElement(doc, 'span', { 'data-xh-part': 'item-description' }, [item.description])]),
      ])
    }
    return createAuthoredElement(doc, 'div', { 'data-xh-part': 'branch', 'value': item.id }, [
      createAuthoredElement(doc, 'div', { 'data-xh-part': 'branch-control', 'data-id': item.id, 'data-browse-only': browse }, [
        createAuthoredElement(doc, 'span', { 'data-xh-part': 'branch-trigger' }),
        ...this.#icon(item),
        createAuthoredElement(doc, 'span', { 'data-xh-part': 'branch-text' }, [item.label]),
        ...(item.description === undefined ? [] : [createAuthoredElement(doc, 'span', { 'data-xh-part': 'branch-description' }, [item.description])]),
      ]),
      createAuthoredElement(doc, 'div', { 'data-xh-part': 'branch-content' }, item.children.map(child => this.#node(child))),
    ])
  }

  /** 平铺的组里的一张卡片：图标在上、名称在下；说明不显示，由 aria-describedby 念出、由悬停提示显示。 */
  #item(item: DesignerPaletteItem): HTMLElement {
    const doc = this.ownerDocument
    const inert = this.readonly === true || item.disabled === true
    const children: Node[] = [...this.#icon(item, 'md')]
    children.push(createAuthoredElement(doc, 'span', { 'data-part': 'item-label' }, [item.label]))
    let describedBy: string | undefined
    // 有说明：藏在卡片里，由 aria-describedby 念出，悬停时由提示显示
    if (item.description !== undefined) {
      describedBy = this.#ids.scopeId()
      children.push(
        createAuthoredElement(doc, 'span', { 'data-part': 'item-separator', 'hidden': true }, [DESCRIPTION_SEPARATOR]),
        createAuthoredElement(doc, 'span', { 'data-part': 'item-description', 'id': describedBy, 'hidden': true }, [item.description]),
      )
    }
    return createAuthoredElement(doc, 'button', {
      'data-part': 'item',
      'data-id': item.id,
      'type': 'button',
      'tabindex': -1,
      'aria-disabled': inert ? 'true' : undefined,
      'aria-describedby': describedBy,
      'data-browse-only': item.browseOnly === true ? '' : undefined,
    }, children)
  }

  /** 所有看得见的卡片：所在手风琴段折叠着的不算 */
  #items(): HTMLButtonElement[] {
    return Array.from(this.#parts?.body.querySelectorAll<HTMLButtonElement>('button[data-part="item"]') ?? [])
      .filter(item => item.closest('[data-xh-part="content"]')?.getAttribute('data-state') !== 'closed')
  }

  /** 焦点所在卡片的条目 id；焦点不在正文里为 undefined */
  #focusedId(): string | undefined {
    const active = this.ownerDocument.activeElement
    return active instanceof HTMLElement && this.#parts?.body.contains(active) ? active.dataset.id : undefined
  }

  /** 把 Tab 位放到该物料上（找不到时放第一个），focus 为真时同时移入焦点。 */
  // 轮流式 Tab：只有目标卡片（找不到时取第一张）留在 Tab 序里，focus 为真时再把焦点移进去
  #rove(id: string | undefined, focus: boolean): void {
    const items = this.#items()
    const target = items.find(item => item.dataset.id === id) ?? items[0]
    // 逐张卡片重设 Tab 序
    for (const item of this.#parts?.body.querySelectorAll<HTMLButtonElement>('button[data-part="item"]') ?? [])
      item.tabIndex = item === target ? 0 : -1
    // 要求移入焦点才聚焦
    if (focus)
      target?.focus()
  }

  /** 事件落在哪张卡片上；不在本元素里的忽略 */
  #itemOf(event: Event): HTMLButtonElement | undefined {
    const item = (event.target as Element | null)?.closest<HTMLButtonElement>('button[data-part="item"]')
    return item && this.#parts?.body.contains(item) ? item : undefined
  }

  /** 按 id 在各组里（含下级）找条目 */
  #find(id: string): DesignerPaletteItem | undefined {
    // 在一层条目里递归找 id
    const search = (items: readonly DesignerPaletteItem[]): DesignerPaletteItem | undefined => {
      // 在一层条目里找：命中就返回，没命中再往下级找
      for (const item of items) {
        const found = item.id === id ? item : search(item.children ?? [])
        if (found)
          return found
      }
      return undefined
    }
    // 逐组找，找到就返回
    for (const group of this.groups ?? []) {
      const item = search(group.items)
      if (item)
        return item
    }
    return undefined
  }

  /** 按下的条目行：按钮或树里带 data-id 的行；展开箭头不算。 */
  // 事件落在哪个条目行上；展开箭头不算
  #rowOf(event: Event): HTMLElement | undefined {
    const target = event.target as Element | null
    // 点在展开箭头上：不是条目行
    if (target?.closest('[data-scope="tree"][data-part="branch-trigger"]'))
      return undefined
    const row = target?.closest<HTMLElement>('button[data-part="item"], [data-scope="tree"][data-id]')
    return row && this.#parts?.body.contains(row) ? row : undefined
  }

  /** 按下条目：只认主指针的主键，且条目可操作时才开始拖动；拖完后吞掉紧跟的那次点击 */
  readonly #onPointerDown = (event: PointerEvent): void => {
    this.#suppressClick = false
    const element = this.#rowOf(event)
    // 不是条目行、不是主指针或不是主键：不拖
    if (!element || !event.isPrimary || event.button !== 0)
      return
    const item = this.#find(element.dataset.id!)
    // 找不到条目，或条目只读 / 禁用 / 仅浏览：不拖
    if (!item || this.#inert(item))
      return
    startDrag<DesignerPaletteDragPayload>(event, {
      source: element,
      payload: { source: 'palette', id: item.id, payload: item.payload },
      onEnd: ({ dragged }) => {
        this.#suppressClick = dragged
      },
    })
  }

  /** 点击卡片：先把 Tab 位挪到它；刚拖完的那次点击吞掉；否则派发 item-activate */
  readonly #onClick = (event: MouseEvent): void => {
    const element = this.#itemOf(event)
    // 点在卡片之外
    if (!element)
      return
    this.#rove(element.dataset.id, false)
    // 刚拖完的那次点击：吞掉
    if (this.#suppressClick) {
      this.#suppressClick = false
      return
    }
    const item = this.#find(element.dataset.id!)
    // 只读、禁用或仅浏览的条目不激活
    if (item && !this.#inert(item))
      emitEvent(this, 'item-activate', { id: item.id, payload: item.payload })
  }

  /**
   * 上一行或下一行里与这张卡片横向中心最近的那张：行按顶边分，跨组也算；同样近时取排列上离它近的。没有那一行时停在原处。
   */
  #vertical(items: readonly HTMLElement[], index: number, down: boolean): number {
    const current = items[index]!.getBoundingClientRect()
    const middle = current.left + current.width / 2
    const candidates = items
      .map((item, at) => ({ at, rect: item.getBoundingClientRect() }))
      .filter(({ at, rect }) => (down ? at > index && rect.top > current.top - SAME_ROW : at < index && rect.top < current.top + SAME_ROW))
      .filter(({ rect }) => Math.abs(rect.top - current.top) >= SAME_ROW || rect.height === 0)
    // 上一行或下一行没有卡片：停在原处
    if (candidates.length === 0)
      return index
    const rowTop = down ? Math.min(...candidates.map(({ rect }) => rect.top)) : Math.max(...candidates.map(({ rect }) => rect.top))
    const row = candidates.filter(({ rect }) => Math.abs(rect.top - rowTop) < SAME_ROW)
    const distance = ({ rect }: { rect: DOMRect }): number => Math.abs(rect.left + rect.width / 2 - middle)
    return row.reduce((best, item) => {
      const gap = distance(item) - distance(best)
      return gap < 0 || (gap === 0 && Math.abs(item.at - index) < Math.abs(best.at - index)) ? item : best
    }).at
  }

  /** 方向键在卡片间移动：左右按书写方向前后移，上下取相邻行里最近的一张，Home / End 到首尾；其余键放行 */
  readonly #onKeyDown = (event: KeyboardEvent): void => {
    const element = this.#itemOf(event)
    // 焦点不在某张卡片上
    if (!element)
      return
    const items = this.#items()
    const index = items.indexOf(element)
    const rtl = this.ownerDocument.defaultView?.getComputedStyle(this).direction === 'rtl'
    const forward = rtl ? 'ArrowLeft' : 'ArrowRight'
    const backward = rtl ? 'ArrowRight' : 'ArrowLeft'
    let next: number
    // 方向键、Home、End 之外的键不处理
    switch (event.key) {
      case forward:
        next = Math.min(items.length - 1, index + 1)
        break
      case backward:
        next = Math.max(0, index - 1)
        break
      case 'ArrowDown':
        next = this.#vertical(items, index, true)
        break
      case 'ArrowUp':
        next = this.#vertical(items, index, false)
        break
      case 'Home':
        next = 0
        break
      case 'End':
        next = items.length - 1
        break
      default:
        return
    }
    event.preventDefault()
    this.#rove(items[next]?.dataset.id, true)
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'xh-designer-palette': XhDesignerPaletteElement
  }
}
