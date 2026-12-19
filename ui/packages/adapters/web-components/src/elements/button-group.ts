/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ActionVariant, Size, Tone } from '@xihan-ui/core'
import type { ButtonGroupProps } from '@xihan-ui/headless'
import { buttonGroupAnatomy, buttonGroupMeta, connectButtonGroup, disabledByFieldset } from '@xihan-ui/headless'
import { BOOLEAN_CONVERTER, STRING_CONVERTER } from '../dom/converters'
import { wcNormalize } from '../dom/normalize'
import { XhElement } from '../element-base'

/** 组下发给段的三个视觉轴，与 disabled 走同一条路。 */
type GroupAxis = 'variant' | 'tone' | 'size'
const GROUP_AXES: readonly GroupAxis[] = ['variant', 'tone', 'size']

/**
 * `<xh-button-group>`：Light-DOM 行为宿主，无状态机，把 connectButtonGroup 产出接到 root 角色节点。
 *
 * 组内每一段是作者自己的按钮，不是本组件的角色节点：三个视觉轴写在根上，
 * 并按整组禁用同一条路写到每个未自写该属性的 `<xh-button>` 子节点上（段自己写了的优先）；
 * 段是 `<xh-menu>` 这类包着触发器的宿主时（分体按钮的下拉钮），写到它直接带的触发器 `<xh-button>` 上，
 * 段因此带上同一套形态、语气与尺寸属性，颜色与单独摆放的按钮一致。
 *
 * @customElement xh-button-group
 * @attr {'horizontal'|'vertical'} orientation - 排布，决定相邻两段在哪个轴上合并边缘，默认 horizontal
 * @attr {'solid'|'subtle'|'outline'|'ghost'} variant - 形态，默认 subtle；下发给未自写 variant 的每一段
 * @attr {'brand'|'neutral'|'success'|'warning'|'danger'|'info'} tone - 颜色；下发给未自写 tone 的每一段
 * @attr {'sm'|'md'|'lg'} size - 尺寸，决定各段的高度、内边距与字号；下发给未自写 size 的每一段
 * @attr {boolean} disabled - 整组禁用：组内每一段都写上原生 disabled；段自身声明禁用的仍然禁用
 * @attr {boolean} full-width - 撑满行宽，每段等分剩余空间
 * @attr {boolean} split - 是否自动在相邻按钮之间生成分隔线，默认 true
 * @csspart root - 组容器，承载 role=group 与 data-orientation / data-variant / data-tone / data-size
 */
export class XhButtonGroupElement extends XhElement {
  static override partContract = { anatomy: buttonGroupAnatomy, meta: buttonGroupMeta }

  // 属性缺席翻成 undefined，缺省值由 connect 决定
  static override properties = {
    orientation: { converter: STRING_CONVERTER },
    variant: { converter: STRING_CONVERTER },
    tone: { converter: STRING_CONVERTER },
    size: { converter: STRING_CONVERTER },
    disabled: { converter: BOOLEAN_CONVERTER },
    fullWidth: { converter: BOOLEAN_CONVERTER, attribute: 'full-width' },
    split: { converter: BOOLEAN_CONVERTER },
  }

  declare orientation?: string
  declare variant?: ActionVariant
  declare tone?: Tone
  declare size?: Size
  declare disabled?: boolean
  declare fullWidth?: boolean
  declare split?: boolean

  /**
   * 作者在标记里写的段禁用，按元素记住头一回见到的那一份。
   * 整组禁用期间每一段上都被写了 disabled，第二帧起现读分不清是作者写的还是自己上一帧写的，
   * 解禁时就再也解不开。
   */
  private readonly declaredDisabled = new WeakMap<Element, boolean>()
  /**
   * 作者在段上自写的 variant / tone / size，同样按元素记住头一回见到的那一份：
   * 组值写上去之后现读分不清是作者写的还是自己写的，组换值时就盖不回去。
   */
  private readonly declaredAxes = new WeakMap<Element, Partial<Record<GroupAxis, string | null>>>()
  private observedRoot: HTMLElement | null = null
  private readonly segmentObserver = new MutationObserver((records) => {
    const authoredChange = records.some(record => [...record.addedNodes, ...record.removedNodes]
      .some(node => node instanceof Element && !node.hasAttribute('data-xh-button-group-separator')))
    // 只有作者增删了节点才重新接线：自己生成的分隔线变动不算
    if (authoredChange)
      this.requestUpdate()
  })

  /** 元素移出文档：停掉对分段的观察并放掉根节点引用。 */
  override disconnectedCallback(): void {
    this.segmentObserver.disconnect()
    this.observedRoot = null
    super.disconnectedCallback()
  }

  /** 每次更新：读 property、接根属性、同步分隔线，再把整组禁用与形态落到各段。 */
  protected wire(): void {
    // 读响应式 property，不回读 DOM 特性
    const props = this.configured('button-group', {
      orientation: this.orientation as ButtonGroupProps['orientation'],
      variant: this.variant,
      tone: this.tone,
      size: this.size,
      disabled: this.disabled,
      fullWidth: this.fullWidth,
      split: this.split,
    } satisfies ButtonGroupProps)
    const api = connectButtonGroup(props, wcNormalize)

    const root = this.getPart('root')
    this.observeSegments(root)
    // 有根节点才接属性
    if (root)
      this.spreader.spread(root, api.getRootProps())

    const separators = root ? this.syncAutomaticSeparators(root, api.split) : []
    // 给自动生成的分隔线补上读屏隐藏、方向与禁用标记
    for (const separator of separators) {
      separator.setAttribute('aria-hidden', 'true')
      separator.setAttribute('data-orientation', api.orientation === 'horizontal' ? 'vertical' : 'horizontal')
      separator.toggleAttribute('data-disabled', api.disabled)
    }

    if (root) {
      // 只因落在禁用的原生 fieldset 里而禁用时，段已由浏览器经 fieldset 停用，不另写原生 disabled，撤掉 fieldset 当场恢复
      this.applyGroupDisabled(root, api.disabled && !disabledByFieldset(props), separators)
      this.applyGroupAxes(root, { variant: api.variant, tone: api.tone, size: api.size }, separators)
    }
  }

  /** ButtonGroup 的按钮不是本组件 part，单独观察 root 的直接子节点。 */
  private observeSegments(root: HTMLElement | null): void {
    // 根节点没变：继续观察，不用重建
    if (root === this.observedRoot)
      return
    this.segmentObserver.disconnect()
    this.observedRoot = root
    // 有新根节点：观察它直接子节点的增删
    if (root)
      this.segmentObserver.observe(root, { childList: true })
  }

  /** 默认补齐相邻按钮间的分隔线。 */
  private syncAutomaticSeparators(root: HTMLElement, enabled: boolean): HTMLElement[] {
    const children = [...root.children] as HTMLElement[]
    const generated = children.filter(child => child.hasAttribute('data-xh-button-group-separator'))

    // 没开 split：把已生成的分隔线全部摘掉
    if (!enabled) {
      // 逐个摘掉
      for (const separator of generated)
        separator.remove()
      return []
    }

    const segments = children.filter(child => !child.hasAttribute('data-xh-button-group-separator'))
    const current = generated.length === Math.max(0, segments.length - 1)
      && segments.slice(1).every((segment, index) => segment.previousElementSibling === generated[index])
    // 分隔线数量与位置都对（每两段之间一条）：沿用
    if (current)
      return generated

    // 对不上：全部拆掉重建
    for (const separator of generated)
      separator.remove()
    // 第一段之前不要，其余每段前面插一条
    for (const segment of segments.slice(1)) {
      const separator = root.ownerDocument.createElement('span')
      separator.setAttribute('data-xh-button-group-separator', '')
      segment.before(separator)
    }
    return [...root.querySelectorAll<HTMLElement>(':scope > [data-xh-button-group-separator]')]
  }

  /**
   * 把整组的禁用落到每一段的原生 disabled 上。
   * 只写 data-* 是假禁用：段照样可聚焦、照样派发 click。
   * 分隔线不是段，跳过它。
   */
  private applyGroupDisabled(root: HTMLElement, groupDisabled: boolean, separators: readonly HTMLElement[]): void {
    // 逐个直接子节点处理
    for (const child of root.children) {
      // 分隔线不是段：跳过
      if (separators.includes(child as HTMLElement))
        continue
      // 首次见到这一段：记下作者自己有没有写 disabled，之后以它为底
      if (!this.declaredDisabled.has(child))
        this.declaredDisabled.set(child, child.hasAttribute('disabled'))
      // 整组禁用，或作者本来就给这一段写了 disabled：保持禁用，否则撤掉
      child.toggleAttribute('disabled', groupDisabled || this.declaredDisabled.get(child)!)
    }
  }

  /**
   * 把组的 variant / tone / size 写到每个未自写该属性的 `<xh-button>` 段上。
   * 段是 `<xh-button>` 宿主，属性即它的 props，写上去就经它自己的连接层投影成 data-xh-action-variant
   * 一类稳定属性；作者自写的那一档保留。只认 xh-button：作者放进组里的裸 <button> 不是本库的段。
   * 段是菜单这类宿主时，写到它直接带的触发器 xh-button 上；宿主自己的 tone / size 管的是弹出的内容，不动它。
   */
  private applyGroupAxes(root: HTMLElement, axes: Record<GroupAxis, string | undefined>, separators: readonly HTMLElement[]): void {
    // 逐个直接子节点：分隔线与不承接组形态的段跳过
    for (const child of root.children) {
      const button = separators.includes(child as HTMLElement) ? null : segmentButton(child)
      // 这一段里没有可接的 xh-button：跳过
      if (!button)
        continue
      let declared = this.declaredAxes.get(button)
      // 首次见到这个按钮：建一份「作者自写值」的记录
      if (!declared) {
        declared = {}
        this.declaredAxes.set(button, declared)
      }
      // 对 variant / tone / size 逐个处理
      for (const axis of GROUP_AXES) {
        // 首次记下作者自己写的值（没写为 null），之后保留
        if (!(axis in declared))
          declared[axis] = button.getAttribute(axis)
        const value = declared[axis] ?? axes[axis]
        // 作者没写、组也没给：撤掉属性；否则写成作者的值或组的值
        if (value == null)
          button.removeAttribute(axis)
        else
          button.setAttribute(axis, value)
      }
    }
  }
}

/** 一段里承接组形态的按钮：段本身是 xh-button 就是它，段是包着触发器的宿主时是它直接带的触发器 xh-button。 */
function segmentButton(child: Element): Element | null {
  // 段本身就是 xh-button
  if (child.localName === 'xh-button')
    return child
  return child.querySelector(':scope > xh-button[data-xh-part="trigger"]')
}
