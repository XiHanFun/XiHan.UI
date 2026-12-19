/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Direction, IdGenerator, Placement, PositionEnginePort, Service, Size } from '@xihan-ui/core'
import type {
  CitationActiveSourceChangeDetails,
  CitationOpenChangeDetails,
  CitationPreviewMode,
  CitationPreviewProps,
  CitationSchema,
  CitationSource,
  CitationSourceItemProps,
  CitationSourceOpenDetails,
  CitationTriggerProps,
} from '@xihan-ui/headless'
import { createCounterIdGenerator, createScope } from '@xihan-ui/core'
import { citationAnatomy, citationMachine, citationMeta, connectCitation } from '@xihan-ui/headless'
import { createDeferredPositionEngine } from '@xihan-ui/position'
import { BOOLEAN_CONVERTER, NUMBER_CONVERTER } from '../dom/converters'
import { createDisabledDeclarations } from '../dom/declared-disabled'
import { emitEvent } from '../dom/emit-event'
import { wcNormalize } from '../dom/normalize'
import { MachineController } from '../runtime/machine-controller'
import { OverlayController } from '../runtime/overlay-controller'
import { XhPortalHostElement } from '../runtime/portal-host'

/**
 * `<xh-citation>` —— SourcePart 驱动的行内引用、来源预览与来源列表宿主。
 *
 * @customElement xh-citation
 * @attr {string} active-source-id - 受控的当前来源 id
 * @attr {string} default-active-source-id - 非受控初始来源 id
 * @attr {boolean} open - 受控预览展开态
 * @attr {boolean} default-open - 非受控初始展开态
 * @attr {boolean} disabled - 禁用全部引用入口
 * @attr {boolean} loop - 来源列表方向键是否循环
 * @attr {'ltr'|'rtl'} dir - 文字方向
 * @attr {'sm'|'md'|'lg'} size - 尺寸
 * @attr {'inline'|'hover'} preview-mode - 预览怎样出现：inline（缺省）正文流里的一块面；hover 锚定在引用编号上的悬停卡片，预览写在 positioner 里
 * @attr {number} open-delay - hover 档：指针停在引用上到卡片出现的等待毫秒，默认 700
 * @attr {number} close-delay - hover 档：指针离开到收起的等待毫秒，默认 300
 * @attr {number} skip-delay - hover 档：卡片刚收起的这么久里指向另一处引用直接接替，默认 300
 * @attr {string} placement - hover 档：卡片相对引用编号的朝向，默认 bottom
 * @attr {number} offset - hover 档：卡片与引用编号的间距（px）
 * @fires active-source-change - 当前来源变化
 * @fires open-change - 预览展开态变化；detail 为 `{ open: boolean, reason?: OverlayCloseReason }`，收起时带关闭原因
 * @fires source-open - 用户请求打开原始来源
 * @csspart root - 组件根
 * @csspart text - 含行内引用的正文
 * @csspart trigger - 行内引用按钮；value 写来源 id，一处引多个来源时写成空白分隔的几个
 * @csspart positioner - hover 档的浮层定位壳，坐标由引擎写为内联样式；inline 档按 display: contents 排
 * @csspart preview - 来源预览区域
 * @csspart prev-trigger - 一处多源时换到上一个来源
 * @csspart next-trigger - 一处多源时换到下一个来源
 * @csspart preview-index - 一处多源时的位置，元素写入「2 / 3」
 * @csspart preview-title - 预览标题
 * @csspart list - 来源列表
 * @csspart source - 来源条目
 * @csspart source-link - 来源条目按钮
 */
export class XhCitationElement extends XhPortalHostElement {
  /** 本实例的 Portal 容器；显式解析失败不回退配置默认。 */
  declare portalContainer?: () => Element | null

  static override partContract = { anatomy: citationAnatomy, meta: citationMeta }

  static override properties = {
    previewMode: { attribute: 'preview-mode' },
    openDelay: { converter: NUMBER_CONVERTER, attribute: 'open-delay' },
    closeDelay: { converter: NUMBER_CONVERTER, attribute: 'close-delay' },
    skipDelay: { converter: NUMBER_CONVERTER, attribute: 'skip-delay' },
    placement: {},
    offset: { converter: NUMBER_CONVERTER },
    sources: { attribute: false },
    activeSourceId: { attribute: 'active-source-id' },
    defaultActiveSourceId: { attribute: 'default-active-source-id' },
    open: { converter: BOOLEAN_CONVERTER },
    defaultOpen: { converter: BOOLEAN_CONVERTER, attribute: 'default-open' },
    disabled: { converter: BOOLEAN_CONVERTER },
    loop: { converter: BOOLEAN_CONVERTER },
    direction: { attribute: 'dir' },
    size: {},
    translations: { attribute: false },
  }

  declare sources?: readonly CitationSource[]
  declare activeSourceId?: string | null
  declare defaultActiveSourceId?: string | null
  declare open?: boolean
  declare defaultOpen?: boolean
  declare disabled?: boolean
  declare loop?: boolean
  declare direction?: Direction
  declare size?: Size
  declare previewMode?: CitationPreviewMode
  declare openDelay?: number
  declare closeDelay?: number
  declare skipDelay?: number
  declare placement?: Placement
  declare offset?: number
  declare translations?: CitationSchema['props']['translations']

  private readonly idGen: IdGenerator = createCounterIdGenerator()
  private readonly citationScope = createScope(() => this, this.idGen)
  private readonly positionEngine: PositionEnginePort = createDeferredPositionEngine()
  /**
   * 引用入口的禁用声明：connect 写回的 disabled / aria-disabled 不算作者的声明。整体禁用时每个入口都被写成禁用，
   * 直接回读的话解禁后入口就再也解不开。
   */
  private readonly declaredDisabled = createDisabledDeclarations()
  /** hover 档的卡片搬到 portal 落点；inline 档不搬。 */
  private readonly portal = this.createAnchoredPortalController({
    name: 'Citation',
    config: () => this.overlay.currentConfig,
    source: () => this.getPart('root'),
    root: () => this.getPart('positioner'),
    onChange: () => this.requestUpdate(),
  })

  private readonly onActiveSourceChange = (details: CitationActiveSourceChangeDetails): void => {
    emitEvent(this, 'active-source-change', details)
  }

  private readonly onOpenChange = (details: CitationOpenChangeDetails): void => {
    emitEvent(this, 'open-change', details)
  }

  private readonly onSourceOpen = (details: CitationSourceOpenDetails): void => {
    emitEvent(this, 'source-open', details)
  }

  /** 配置、消隐层与退场闸门：收起从跟着 open 走改成跟着 presence 走，退场动画播完才真收。 */
  private readonly overlay = new OverlayController(this, {
    scope: this.citationScope,
    idGenerator: this.idGen,
    layer: () => ({
      kind: 'popover',
      node: () => this.getPart('positioner'),
      // 行内引用记为本层分支：按在另一处引用上是切换，不是层外交互
      branches: () => this.getParts('trigger'),
      isModal: () => false,
      // 只有 hover 档入栈：卡片悬停就出现，压在别的层上面不代表开在里面，只护着它开在其内容里的层
      opensOnHover: true,
    }),
  })

  private readonly ctrl = new MachineController<CitationSchema>(
    this,
    citationMachine,
    () => this.machineProps(),
    { scope: this.citationScope, onBuilt: svc => this.injectRefs(svc) },
  )

  /** 搬到 portal 落点的节点也算本元素的部件：查部件时要把它们一并找进来。 */
  protected override externalPartRoots(): readonly HTMLElement[] {
    return this.portal.roots
  }

  // onBuilt 在 ctrl 构造期就跑（此刻 this.ctrl 尚未赋值），故 service 由参数传入
  private injectRefs(svc: Service<CitationSchema>): void {
    this.overlay.injectLayer(svc.refs)
    svc.refs.set('position', this.positionEngine)
    svc.refs.set('getFloatingEl', () => this.getPart('positioner'))
  }

  /** 机器的 props：元素上的各项声明并上全局配置里的缺省。 */
  private machineProps(): Partial<CitationSchema['props']> {
    return this.configured('citation', {
      sources: this.sources,
      activeSourceId: this.activeSourceId,
      defaultActiveSourceId: this.defaultActiveSourceId,
      open: this.open,
      defaultOpen: this.defaultOpen ?? false,
      disabled: this.disabled ?? false,
      loop: this.loop,
      dir: this.direction,
      size: this.size,
      previewMode: this.previewMode,
      openDelay: this.openDelay,
      closeDelay: this.closeDelay,
      skipDelay: this.skipDelay,
      placement: this.placement,
      offset: this.offset,
      translations: this.translations,
      onActiveSourceChange: this.onActiveSourceChange,
      onOpenChange: this.onOpenChange,
      onSourceOpen: this.onSourceOpen,
    })
  }

  /** 把机器状态接到作者的节点上：根、文字、定位壳、每处引用、预览及其部件、来源列表与各行部件。 */
  protected wire(): void {
    const api = connectCitation(this.ctrl.service, wcNormalize)
    // 给同名的每个部件节点写同一份属性
    const spread = (name: string, props: Record<string, unknown>): void => {
      // 同名部件可能有多个：逐个写
      for (const element of this.getParts(name))
        this.spreader.spread(element, props)
    }
    spread('root', api.getRootProps())
    spread('text', api.getTextProps())

    // positioner 的 style 是坐标对象，spreader 会逐条写成内联样式
    spread('positioner', api.getPositionerProps())

    // 每处引用逐个接线：来源 id 取自 value 属性，一处引多个来源时用空白分隔
    for (const trigger of this.getParts('trigger')) {
      // value 写来源 id，一处引多个来源时写成空白分隔的几个
      const ids = (trigger.getAttribute('value') ?? '').split(/\s+/).filter(Boolean)
      const item: CitationTriggerProps = {
        ...(ids.length > 1 ? { sourceIds: ids } : { sourceId: ids[0] ?? '' }),
        citationId: trigger.getAttribute('name') ?? undefined,
        anchorIndex: numberAttr(trigger, 'data-anchor-index'),
        disabled: this.declaredDisabled.read(trigger) ?? false,
      }
      this.spreader.spread(trigger, api.getTriggerProps(item))
      this.declaredDisabled.commit(trigger)
    }

    // 每张预览卡片逐个接线，来源取自它自己的 value 属性
    for (const preview of this.getParts('preview')) {
      const item = previewProps(preview)
      this.spreader.spread(preview, api.getPreviewProps(item))
    }

    // 预览里的部件：先找到它所在的预览，按那张预览的来源取属性
    const previewPart = (
      name: string,
      getter: (item: CitationPreviewProps) => Record<string, unknown>,
    ): void => {
      // 同名部件逐个找它所在的预览
      for (const element of this.getParts(name)) {
        const preview = element.closest<HTMLElement>(citationAnatomy.build().preview.selector)
        // 不在任何预览里的游离节点：不接
        if (preview)
          this.spreader.spread(element, getter(previewProps(preview)))
      }
    }
    previewPart('preview-header', item => api.getPreviewHeaderProps(item))
    previewPart('preview-title', item => api.getPreviewTitleProps(item))
    previewPart('preview-meta', item => api.getPreviewMetaProps(item))
    previewPart('quote', item => api.getQuoteProps(item))
    previewPart('preview-link', item => api.getPreviewLinkProps(item))
    previewPart('close-trigger', item => api.getCloseTriggerProps(item))
    previewPart('prev-trigger', item => api.getPrevTriggerProps(item))
    previewPart('next-trigger', item => api.getNextTriggerProps(item))
    previewPart('preview-index', item => api.getPreviewIndexProps(item))
    // 位置是运行期才知道的：元素写进 preview-index 里
    for (const element of this.getParts('preview-index')) {
      const preview = element.closest<HTMLElement>(citationAnatomy.build().preview.selector)
      const at = preview ? api.getPreviewPosition(previewProps(preview)) : null
      const text = at ? `${at.index} / ${at.total}` : ''
      // 文字没变就不写，免得无谓触发观察者
      if (element.textContent !== text)
        element.textContent = text
    }

    spread('list', api.getListProps())
    // 每个来源行逐个接线
    for (const source of this.getParts('source')) {
      const item = sourceItem(source)
      this.spreader.spread(source, api.getSourceProps(item))
    }
    // 来源行里的部件：先找到它所在的来源行，按那一行的来源取属性
    const sourcePart = (
      name: string,
      getter: (item: CitationSourceItemProps) => Record<string, unknown>,
    ): void => {
      // 同名部件逐个找它所在的来源行
      for (const element of this.getParts(name)) {
        const source = element.closest<HTMLElement>(citationAnatomy.build().source.selector)
        // 不在任何来源行里的游离节点：不接
        if (source)
          this.spreader.spread(element, getter(sourceItem(source)))
      }
    }
    sourcePart('source-link', item => api.getSourceLinkProps(item))
    sourcePart('source-index', item => api.getSourceIndexProps(item))
    sourcePart('source-title', item => api.getSourceTitleProps(item))
    sourcePart('source-meta', item => api.getSourceMetaProps(item))

    // hover 档卡片在场（没带 hidden）时才搬到 portal 落点
    const positioner = this.getPart('positioner')
    this.portal.sync(api.previewMode === 'hover' && positioner != null && !positioner.hidden)
  }

  /**
   * 角色节点提前发现一次：default-open 时状态机在 hostConnected 当场进入打开态，
   * 定位副作用要同步取到 positioner 与锚点。
   */
  override connectedCallback(): void {
    this.refreshParts()
    super.connectedCallback()
  }

  /** 断开时先把搬走的节点收回、再走基类清理，最后释放浮层配置。 */
  override disconnectedCallback(): void {
    this.portal.dispose()
    super.disconnectedCallback()
    // 配置在重连时按新的 Document 重建
    this.overlay.dispose()
  }
}

/** 读非负整数属性；没写或不是非负整数返回 undefined。 */
function numberAttr(element: Element, name: string): number | undefined {
  const raw = element.getAttribute(name)
  // 没写这个属性
  if (raw == null)
    return undefined
  const value = Number(raw)
  return Number.isInteger(value) && value >= 0 ? value : undefined
}

/** 预览卡片的 props：来源取 value 属性，锚点取 data-anchor-index。 */
function previewProps(preview: HTMLElement): CitationPreviewProps {
  return {
    sourceId: preview.getAttribute('value') ?? '',
    anchorIndex: numberAttr(preview, 'data-anchor-index'),
  }
}

/** 来源行的 props：来源取 value 属性，禁用取 disabled 属性或 aria-disabled。 */
function sourceItem(source: HTMLElement): CitationSourceItemProps {
  return {
    sourceId: source.getAttribute('value') ?? '',
    disabled: source.hasAttribute('disabled') || source.getAttribute('aria-disabled') === 'true',
  }
}
