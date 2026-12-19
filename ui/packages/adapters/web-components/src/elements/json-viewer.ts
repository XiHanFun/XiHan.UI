/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ControlVariant, Direction, Size } from '@xihan-ui/core'
import type { HighlightSegment, JsonViewerApi, JsonViewerCopyErrorDetails, JsonViewerExpandedValueChangeDetails, JsonViewerNode, JsonViewerSchema, JsonViewerTool, JsonViewerToolTrigger, JsonViewerTranslations, JsonViewerViewChangeDetails, JsonViewerWrapChangeDetails } from '@xihan-ui/headless'
import { connectJsonViewer, groupJsonViewerNodesByParent, jsonViewerAnatomy, jsonViewerMachine, jsonViewerMeta } from '@xihan-ui/headless'
import { BOOLEAN_CONVERTER, NUMBER_CONVERTER, STRING_CONVERTER } from '../dom/converters'
import { emitEvent } from '../dom/emit-event'
import { wcNormalize } from '../dom/normalize'
import { XhElement } from '../element-base'
import { MachineController } from '../runtime/machine-controller'

// 属性缺席翻成 undefined，缺省值由 connect 决定；Lit 自带转换器会把缺席落成 null/false，表达不了「未指定」。
// 属性里写的是一段 JSON 文本；解析不了就当作一个字符串值展示，而不是整个视图空掉
const JSON_CONVERTER = {
  // 属性里的 JSON 文本转成值
  fromAttribute: (v: string | null): unknown => {
    // 属性缺席：未指定
    if (v == null)
      return undefined
    // 能解析就用解析结果，解析不了就当字符串值展示
    try {
      return JSON.parse(v)
    }
    catch {
      return v
    }
  },
}

/**
 * tools 属性：在场即全部工具（空串或 true），写 false 即关闭，
 * 其余按空白或逗号切成工具名列表（未知的名字由连接层抛错）。
 */
const TOOLS_CONVERTER = {
  // 属性文本转 tools 设置
  fromAttribute: (v: string | null): boolean | JsonViewerTool[] | undefined => {
    // 属性缺席：未指定
    if (v == null)
      return undefined
    const raw = v.trim()
    // 在场（空串或 true）：全部工具
    if (raw === '' || raw === 'true')
      return true
    // 写 false：不要工具条
    if (raw === 'false')
      return false
    return raw.split(/[\s,]+/).filter(Boolean) as JsonViewerTool[]
  },
}

/** 一行的全部节点。分支与叶子的形状不同，形状变了就整行重建。 */
interface JsonRow {
  shape: string
  host: HTMLElement
  itemKey?: HTMLElement
  itemValue?: HTMLElement
  control?: HTMLElement
  trigger?: HTMLElement
  indicator?: HTMLElement
  text?: HTMLElement
  preview?: HTMLElement
  summary?: HTMLElement
  content?: HTMLElement
}

/** 顺序已经对上的节点一个都不碰：移动一个节点等于把它摘下来再插回去，焦点会跟着掉。 */
function reconcile(container: HTMLElement, wanted: readonly HTMLElement[]): void {
  let cursor = container.firstChild
  // 游标跟着期望次序走：对上的跳过，对不上的把期望节点插到游标前
  for (const el of wanted) {
    // 已在原位：不动
    if (cursor === el) {
      cursor = el.nextSibling
      continue
    }
    container.insertBefore(el, cursor)
  }
  // 期望列表之外多出来的节点：全部摘掉
  while (cursor) {
    const next = cursor.nextSibling
    container.removeChild(cursor)
    cursor = next
  }
}

/** 文字变了才写。 */
function setText(el: HTMLElement, text: string): void {
  // 文字没变：不碰 DOM
  if (el.textContent !== text)
    el.textContent = text
}

/** 每个文字节点上一次铺的片段，片段没变就不重铺。 */
const painted = new WeakMap<HTMLElement, string>()

/**
 * 按片段铺文字：命中搜索词的那一段包进 mark 部件。片段与上一次一样就一个节点都不碰；
 * 一段都没命中时退回纯文本，与没有搜索时的结构一致。
 */
function setSegments(
  el: HTMLElement,
  segments: readonly HighlightSegment[],
  mark: (node: HTMLElement) => void,
): void {
  // 一段都没命中：退回纯文本
  if (!segments.some(segment => segment.matched)) {
    painted.delete(el)
    // 上次铺过 mark 的话先清空子节点
    if (el.children.length)
      el.textContent = ''
    setText(el, segments.map(segment => segment.text).join(''))
    return
  }
  const signature = segments.map(segment => `${segment.matched ? 1 : 0}:${segment.text}`).join('|')
  // 片段与上次一样：一个节点都不碰
  if (painted.get(el) === signature)
    return
  el.textContent = ''
  // 命中的包进 mark，其余当纯文本追加
  for (const segment of segments) {
    // 没命中：纯文本
    if (!segment.matched) {
      el.append(segment.text)
      continue
    }
    const node = el.ownerDocument.createElement('mark')
    node.textContent = segment.text
    mark(node)
    el.append(node)
  }
  painted.set(el, signature)
}

/**
 * `<xh-json-viewer>`：Light-DOM 行为宿主：作者只写一个 root 角色节点，
 * 元素运行 json-viewer 状态机，把 value 展平成的每一行铺进 root。
 *
 * 行按数据计算得出，作者无法编写也不必编写：树容器与每一行由本元素创建，
 * root 的内容整份由本元素接管（写在其中的内容会被替换）。
 *
 * 收起的分支整棵子层不进入 DOM：一份大 JSON 全部铺开会拖慢页面。
 *
 * 属性中的 value 是一段 JSON 文本（无法解析时按一个字符串值展示）；
 * 直接传入对象通过 property 设置（`el.value = { … }`）。
 * expandedValue / defaultExpandedValue / translations 没有对应属性，只能通过 property 设置。
 *
 * @customElement xh-json-viewer
 * @attr {string} value - 要展示的值，写为一段 JSON 文本；对象与数组通过 property 设置
 * @attr {number} default-expanded-depth - 初始展开到第几层，默认 1（只展开根行）
 * @attr {number} max-string-length - 字符串值超过该字符数即截断
 * @attr {number} max-items - 同一层最多展开该数量的成员，其余收为一行占位
 * @attr {boolean} sort-keys - 对象键按字典序排列
 * @attr {string} search - 搜索词：键名与值里含有它的行即命中，命中行的祖先自动展开，命中片段铺成 mark 部件
 * @attr {boolean} loop - 上下键到达首尾回绕，默认关闭
 * @attr {'ltr'|'rtl'} dir - 文字方向，只对调左右方向键的展开 / 收起语义；未提供时从 DOM 读取
 * @attr {'sm'|'md'|'lg'} size - 尺寸
 * @attr {'outline'|'subtle'|'ghost'} variant - 外框形态：outline 带描边与底色，subtle 淡底无描边，ghost 只保留内容；默认 outline
 * @attr {'tree'|'text'} view - 展示形态；提供即受控，原文开关只派发 view-change
 * @attr {'tree'|'text'} default-view - 非受控的初始形态，默认 tree
 * @attr {string} source - 值的原文：提供时原文档与复制钮取它，只重排缩进、字面量一字不改
 * @attr {boolean} wrap - 原文档是否自动换行；提供即受控，换行开关只派发 wrap-change
 * @attr {boolean} default-wrap - 非受控的初始换行，默认不换行
 * @attr {string} tools - 内建工具条：在场即全部工具；写成以空白或逗号分隔的 expand / wrap / copy / view 只铺列出的几项；写 false 关闭
 * @fires expanded-value-change - 展开集合变化；detail 为 `{ value: string[] }`
 * @fires view-change - 原文开关切换了展示形态；detail 为 `{ view: 'tree' | 'text' }`
 * @fires wrap-change - 换行开关切换了原文档的换行；detail 为 `{ wrap: boolean }`
 * @fires copy-error - 复制钮写入剪贴板失败；detail 为 `{ error: unknown, value: string }`
 * @csspart root - 组件根容器，由作者编写；承载 data-size 与 data-variant
 * @csspart tree - role=tree 的树容器（键盘在此收口，焦点在树外时它兜底占 Tab 位）
 * @csspart text - 原文档：一整块可框选的 pre，view="text" 时代替树容器
 * @csspart token - 原文档里有类别的一段（键名、标量、标点），带 data-kind
 * @csspart item - 标量行，role=treeitem，带 data-value-type
 * @csspart item-key - 标量行的键名
 * @csspart item-value - 标量行的值
 * @csspart branch - 对象 / 数组行，role=treeitem，带 aria-expanded 与 data-state
 * @csspart branch-control - 分支行本身（点击切换展开态）
 * @csspart branch-trigger - 展开箭头（aria-hidden，不占 Tab 位）
 * @csspart branch-indicator - 箭头字形，随 data-state 转向
 * @csspart branch-text - 分支的键名
 * @csspart preview - 收起摘要（如 `{…} 3`），对读屏隐藏
 * @csspart branch-summary - 分支的可及名字（键名或根行称呼，收起时带成员数），视觉隐藏
 * @csspart branch-content - role=group 的子层容器，只在展开时存在
 * @csspart empty - 无法展开任何一行时的占位，铺设 translations.empty 的文案；有行可展开时带 hidden
 * @csspart mark - 键名与值里命中搜索词的那一段
 * @csspart toolbar - 内建工具条，role=group，root 的第一个孩子；只在 tools 打开时存在
 * @csspart expand-trigger - 展开 / 收起全部的切换钮，只在树档出现；data-state 为 open 时已全部展开（再按收起）
 * @csspart wrap-trigger - 自动换行开关（aria-pressed），只在原文档出现
 * @csspart copy-trigger - 复制原文的钮，成功后带 data-copied
 * @csspart view-trigger - 树 / 原文切换钮，名字与字形取要切去的那一档，带 data-view
 * @csspart status - 复制成功的播报区，视觉隐藏
 */
export class XhJsonViewerElement extends XhElement {
  static override partContract = { anatomy: jsonViewerAnatomy, meta: jsonViewerMeta }

  // dir 占属性名、字段改叫 direction：HTMLElement 原生 dir 是 string 访问器，
  // 同名声明既与基类类型冲突，也会盖掉原生反射。
  // 描述符逐个写全，CEM 分析器读不了对象展开。
  static override properties = {
    value: { converter: JSON_CONVERTER },
    expandedValue: { attribute: false },
    defaultExpandedValue: { attribute: false },
    defaultExpandedDepth: { converter: NUMBER_CONVERTER, attribute: 'default-expanded-depth' },
    maxStringLength: { converter: NUMBER_CONVERTER, attribute: 'max-string-length' },
    maxItems: { converter: NUMBER_CONVERTER, attribute: 'max-items' },
    sortKeys: { converter: BOOLEAN_CONVERTER, attribute: 'sort-keys' },
    search: { converter: STRING_CONVERTER },
    view: { attribute: 'view' },
    defaultView: { converter: STRING_CONVERTER, attribute: 'default-view' },
    source: { converter: STRING_CONVERTER },
    wrap: { converter: BOOLEAN_CONVERTER },
    defaultWrap: { converter: BOOLEAN_CONVERTER, attribute: 'default-wrap' },
    tools: { converter: TOOLS_CONVERTER },
    variant: { converter: STRING_CONVERTER },
    loop: { converter: BOOLEAN_CONVERTER },
    direction: { converter: STRING_CONVERTER, attribute: 'dir' },
    size: { converter: STRING_CONVERTER },
    translations: { attribute: false },
  }

  declare value?: unknown
  declare expandedValue?: string[]
  declare defaultExpandedValue?: string[]
  declare defaultExpandedDepth?: number
  declare maxStringLength?: number
  declare maxItems?: number
  declare sortKeys?: boolean
  declare search?: string
  declare view?: 'tree' | 'text'
  declare defaultView?: 'tree' | 'text'
  declare source?: string
  declare wrap?: boolean
  declare defaultWrap?: boolean
  declare tools?: boolean | JsonViewerTool[]
  declare variant?: ControlVariant
  declare loop?: boolean
  declare direction?: Direction
  declare size?: Size
  declare translations?: Partial<JsonViewerTranslations>

  private readonly notify = (details: JsonViewerExpandedValueChangeDetails): void => {
    emitEvent(this, 'expanded-value-change', details)
  }

  private readonly notifyView = (details: JsonViewerViewChangeDetails): void => {
    emitEvent(this, 'view-change', details)
  }

  private readonly notifyWrap = (details: JsonViewerWrapChangeDetails): void => {
    emitEvent(this, 'wrap-change', details)
  }

  private readonly notifyCopyError = (details: JsonViewerCopyErrorDetails): void => {
    emitEvent(this, 'copy-error', details)
  }

  // json-viewer 机器不需要 config/layer/refs，controller 只带 props。
  private readonly ctrl = new MachineController<JsonViewerSchema>(this, jsonViewerMachine, () => this.machineProps())

  /** 把元素上的属性收成机器的 props，变更事件回送给作者。 */
  private machineProps(): Partial<JsonViewerSchema['props']> {
    return {
      value: this.value,
      expandedValue: this.expandedValue,
      defaultExpandedValue: this.defaultExpandedValue,
      defaultExpandedDepth: this.defaultExpandedDepth,
      maxStringLength: this.maxStringLength,
      maxItems: this.maxItems,
      // 布尔一律原样透传：属性不在即 undefined，把缺省交回 connect
      sortKeys: this.sortKeys,
      search: this.search,
      view: this.view,
      defaultView: this.defaultView,
      source: this.source,
      wrap: this.wrap,
      defaultWrap: this.defaultWrap,
      tools: this.tools,
      variant: this.variant,
      loop: this.loop,
      dir: this.direction,
      size: this.size,
      translations: this.translations,
      onExpandedValueChange: this.notify,
      onViewChange: this.notifyView,
      onWrapChange: this.notifyWrap,
      onCopyError: this.notifyCopyError,
    }
  }

  /** 树容器与每一行都归本元素建，按路径留着复用。 */
  private treeEl: HTMLElement | undefined
  private textEl: HTMLElement | undefined
  /** 空态那一格，两档共用一个；有行可摊时由 connect 给它打 hidden。 */
  private emptyEl: HTMLElement | undefined
  /** 内建工具条与其中各颗钮、播报区，按部件名留着复用。 */
  private toolbarEl: HTMLElement | undefined
  private readonly toolEls = new Map<JsonViewerToolTrigger | 'status', HTMLElement>()
  private readonly rows = new Map<string, JsonRow>()

  /**
   * root 被移出本宿主时，铺在其中的行也一并离场。浏览器此时不派发 focusout，
   * 状态机会一直认为焦点仍在树内，行重新铺回时高亮仍挂在该行上。
   * 这里替 DOM 把焦点离场如实上报（锚点保留，重新铺回时仍落回该行）。
   */
  protected override onPartsReleased(nodes: readonly HTMLElement[]): void {
    const { context, getStatus, send } = this.ctrl.service
    // 宿主断开时机器已停机，此刻无焦点可言（送事件还会在 dev 下抛）
    if (getStatus() !== 'Started')
      return
    if (!context.get('focusWithin'))
      return
    const tree = this.treeEl
    // 失焦的是承载树的节点（树被移出了 root）：上报焦点离场
    if (tree && nodes.some(el => el === tree || el.contains(tree)))
      send({ type: 'VIEWER.BLUR' })
  }

  /** 按行的形态建节点：分支行是控制行加子层容器，标量行是键名加值。 */
  private makeRow(node: JsonViewerNode, shape: string): JsonRow {
    const doc = this.ownerDocument
    // 分支行
    if (node.branch) {
      const host = doc.createElement('div')
      const control = doc.createElement('div')
      const trigger = doc.createElement('span')
      const indicator = doc.createElement('span')
      const preview = doc.createElement('span')
      const summary = doc.createElement('span')
      trigger.appendChild(indicator)
      control.appendChild(trigger)
      let text: HTMLElement | undefined
      // 没有键名的行（根行）不建键名部件，免得多出一个空盒子
      if (node.key != null) {
        text = doc.createElement('span')
        control.appendChild(text)
      }
      control.appendChild(preview)
      // 分支的可及名字：视觉隐藏，读屏从这一行的内容里取到它
      control.appendChild(summary)
      host.appendChild(control)
      return { shape, host, control, trigger, indicator, text, preview, summary, content: doc.createElement('div') }
    }
    const host = doc.createElement('div')
    let itemKey: HTMLElement | undefined
    // 有键名才建键名节点
    if (node.key != null) {
      itemKey = doc.createElement('span')
      host.appendChild(itemKey)
    }
    const itemValue = doc.createElement('span')
    host.appendChild(itemValue)
    return { shape, host, itemKey, itemValue }
  }

  /** 把一层节点铺进 container：复用缓存的行，形态变了才重建，铺完把 DOM 次序对齐到期望次序。 */
  private paint(
    container: HTMLElement,
    nodes: readonly JsonViewerNode[],
    children: Map<string | null, JsonViewerNode[]>,
    api: JsonViewerApi,
    alive: Set<string>,
  ): void {
    const wanted: HTMLElement[] = []
    const mark = (el: HTMLElement): void => this.spreader.spread(el, api.getMarkProps())
    // 进子层或回父层就搬焦点，否则展开 / 收起这一行
    for (const node of nodes) {
      alive.add(node.value)
      const shape = `${node.branch}|${node.key != null}`
      let row = this.rows.get(node.value)
      // 没有缓存行，或形态（分支 / 标量、有无键名）变了：重建
      if (!row || row.shape !== shape) {
        row = this.makeRow(node, shape)
        this.rows.set(node.value, row)
      }
      const ref = { value: node.value }
      // 分支行：铺控制行与摘要
      if (node.branch) {
        this.spreader.spread(row.host, api.getBranchProps(ref))
        this.spreader.spread(row.control!, api.getBranchControlProps(ref))
        this.spreader.spread(row.trigger!, api.getBranchTriggerProps(ref))
        this.spreader.spread(row.indicator!, api.getBranchIndicatorProps(ref))
        // 有键名才铺键名
        if (row.text) {
          this.spreader.spread(row.text, api.getBranchTextProps(ref))
          setSegments(row.text, api.keySegments(node), mark)
        }
        this.spreader.spread(row.preview!, api.getPreviewProps(ref))
        setText(row.preview!, api.previewText(node))
        this.spreader.spread(row.summary!, api.getBranchSummaryProps(ref))
        setText(row.summary!, api.branchSummary(node))
        // 展开：铺子层并递归；收起：摘掉子层
        if (api.isExpanded(node.value)) {
          this.spreader.spread(row.content!, api.getBranchContentProps(ref))
          // 已经挂着就别再 appendChild：那是一次真的移除再插入，焦点若在子层里会掉回 body
          if (row.content!.parentNode !== row.host)
            row.host.appendChild(row.content!)
          this.paint(row.content!, children.get(node.value) ?? [], children, api, alive)
        }
        else {
          row.content!.remove()
        }
      }
      else {
        this.spreader.spread(row.host, api.getItemProps(ref))
        // 标量行：有键名才铺键名
        if (row.itemKey) {
          this.spreader.spread(row.itemKey, api.getItemKeyProps(ref))
          setSegments(row.itemKey, api.keySegments(node), mark)
        }
        this.spreader.spread(row.itemValue!, api.getItemValueProps(ref))
        setSegments(row.itemValue!, api.valueSegments(node), mark)
      }
      wanted.push(row.host)
    }
    reconcile(container, wanted)
  }

  /** 命中搜索词的行路径，按树序排列；没有搜索或状态机尚未建立时为空。 */
  get searchMatches(): readonly string[] {
    return this.api()?.searchMatches ?? []
  }

  /** 在命中之间逐个走时停在哪一行；没有时为 null。 */
  get activeMatch(): string | null {
    return this.api()?.activeMatch ?? null
  }

  /** 停到下一条命中（走到末尾回到第一条），并把它滚进视野。 */
  nextMatch(): void {
    this.api()?.nextMatch()
  }

  /** 停到上一条命中（走到开头回到最后一条），并把它滚进视野。 */
  prevMatch(): void {
    this.api()?.prevMatch()
  }

  /** 状态机建立之后才有连接层可取；元素尚未连接时为 null。 */
  private api(): JsonViewerApi | null {
    return this.ctrl.service ? connectJsonViewer(this.ctrl.service, wcNormalize) : null
  }

  /** 接线：铺根、空态与工具条，再按 view 铺原文档或树的行。 */
  protected wire(): void {
    const root = this.getPart('root')
    // 根节点还没挂上：不接线
    if (!root)
      return

    const api = connectJsonViewer(this.ctrl.service, wcNormalize)
    this.spreader.spread(root, api.getRootProps())

    this.paintEmpty(root, api)
    this.paintToolbar(root, api)

    // 原文档不铺行：root 里换成一个 pre，整块可框选可复制
    if (api.view === 'text') {
      const pre = this.textEl ?? (this.textEl = this.ownerDocument.createElement('pre'))
      this.adopt(root, pre, this.treeEl)
      this.spreader.spread(pre, api.getTextProps())
      this.paintText(pre, api)
      // 换回树档时缓存的行要重铺，这里先清空
      this.rows.clear()
      return
    }

    const tree = this.treeEl ?? (this.treeEl = this.ownerDocument.createElement('div'))
    this.adopt(root, tree, this.textEl)
    this.spreader.spread(tree, api.getTreeProps())

    const children = groupJsonViewerNodesByParent(api.visibleNodes)
    const alive = new Set<string>()
    this.paint(tree, children.get(null) ?? [], children, api, alive)
    // 收起或换了数据之后不再出现的行，缓存里也不留
    for (const key of this.rows.keys()) {
      // 不再出现的行从缓存里清掉
      if (!alive.has(key))
        this.rows.delete(key)
    }
  }

  /**
   * 空态那一格：铺 translations 里的兜底文案，挂在 root 的末尾、与两档滚动层同级。
   * 有行可摊时 connect 给它打 hidden，它不占位置。
   */
  private paintEmpty(root: HTMLElement, api: JsonViewerApi): void {
    const empty = this.emptyEl ?? (this.emptyEl = this.ownerDocument.createElement('div'))
    // 空态节点不在根里：挂到末尾
    if (empty.parentNode !== root)
      root.appendChild(empty)
    this.spreader.spread(empty, api.getEmptyProps())
    setText(empty, api.emptyText)
  }

  /**
   * 原文按段铺：有类别的段包进 token 部件着色，空白与解析不了的原文是纯文本。
   * 原文没变就一个节点都不碰：框选着的文字不会因为一次无关的重绘（按住工具钮、复制回执）被冲掉。
   */
  private paintText(pre: HTMLElement, api: JsonViewerApi): void {
    // 原文没变：不动
    if (painted.get(pre) === api.text)
      return
    pre.textContent = ''
    // 有类别的段包进 token 部件着色，其余当纯文本
    for (const segment of api.textSegments) {
      if (!segment.kind) {
        pre.append(segment.text)
        continue
      }
      const token = this.ownerDocument.createElement('span')
      token.textContent = segment.text
      this.spreader.spread(token, api.getTokenProps({ kind: segment.kind }))
      pre.append(token)
    }
    painted.set(pre, api.text)
  }

  /**
   * 内建工具条：root 的第一个孩子，钮按 tools 铺、按条上的排列摆。钮里不写内容，字形由皮肤按部件画；
   * 播报区跟着复制钮常驻，成功那一刻才有文字。关掉 tools 时整条摘掉。
   */
  private paintToolbar(root: HTMLElement, api: JsonViewerApi): void {
    // 没有启用任何工具：摘掉整条工具条
    if (!api.tools.length) {
      this.toolbarEl?.remove()
      return
    }
    const doc = this.ownerDocument
    const bar = this.toolbarEl ?? (this.toolbarEl = doc.createElement('div'))
    this.spreader.spread(bar, api.getToolbarProps())
    const wanted: HTMLElement[] = []
    // 取（或新建）一个工具节点，铺好属性并记入期望列表
    const place = (part: JsonViewerToolTrigger | 'status', tag: 'button' | 'span', props: unknown): HTMLElement => {
      let el = this.toolEls.get(part)
      // 首次出现才新建并缓存
      if (!el) {
        el = doc.createElement(tag)
        this.toolEls.set(part, el)
      }
      this.spreader.spread(el, props as Record<string, unknown>)
      wanted.push(el)
      return el
    }
    // 按固定次序放：展开、换行、复制（带播报区）、视图切换
    if (api.tools.includes('expand'))
      place('expand-trigger', 'button', api.getExpandTriggerProps())
    if (api.tools.includes('wrap'))
      place('wrap-trigger', 'button', api.getWrapTriggerProps())
    if (api.tools.includes('copy')) {
      place('copy-trigger', 'button', api.getCopyTriggerProps())
      setText(place('status', 'span', api.getStatusProps()), api.announcement)
    }
    if (api.tools.includes('view'))
      place('view-trigger', 'button', api.getViewTriggerProps())
    reconcile(bar, wanted)
    // 工具条不是根的第一个孩子：挪到最前
    if (root.firstChild !== bar)
      root.insertBefore(bar, root.firstChild)
  }

  /**
   * root 中只保留该档的容器（排在工具条之后）：移除另一档，作者写在其中的内容也一并清除。
   * 已经就位的节点一律不动：移动一个节点等于把它移除再插回，焦点在树内会回落到 body。
   */
  private adopt(root: HTMLElement, keep: HTMLElement, drop: HTMLElement | undefined): void {
    drop?.remove()
    // children 是活集合，边删边走会跳项；:scope > * 取的是静态列表
    for (const child of root.querySelectorAll(':scope > *')) {
      // 保留本档容器、空态与工具条，其余（含作者写进来的）移除
      if (child !== keep && child !== this.emptyEl && child !== this.toolbarEl)
        child.remove()
    }
    const toolbar = this.toolbarEl?.parentNode === root ? this.toolbarEl : null
    const slot = toolbar ? toolbar.nextSibling : root.firstChild
    // 不在期望位置才插入，免得无谓移动节点
    if (slot !== keep)
      root.insertBefore(keep, slot)
  }
}
