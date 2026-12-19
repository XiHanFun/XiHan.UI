/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Size } from '@xihan-ui/core'
import type {
  BrandId,
  ColorMode,
  Contrast,
  Density,
  Direction,
  Material,
  Transparency,
  VisualEnvironmentController,
  VisualEnvironmentPreference,
  VisualMotion,
} from '@xihan-ui/core/visual-environment'
import type { XhComponentDefaults, XhTranslationOverrides } from '@xihan-ui/headless'
import type { XhConfig, XhConfigScope } from '../config'
import type { PropertyValues } from '../reactive'
import { logicalParentElement } from '@xihan-ui/core'
import { createVisualEnvironmentController } from '@xihan-ui/core/visual-environment'
import { notifyXhConfigChange } from '../config'
import { STRING_CONVERTER } from '../dom/converters'
import { XhReactiveElement } from '../reactive'

/** 视觉环境轴：只写到节点上供 CSS 读，不进元素解析到的配置。 */
const VISUAL_KEYS = new Set(['mode', 'brand', 'density', 'direction', 'contrast', 'motion', 'transparency', 'material'])

// 属性缺席翻成 undefined：这一层「没说」，取值回落外层而不是清空。

/**
 * `<xh-config>`：配置作用域。包裹一棵子树，其中的元素解析 locale / size / translations
 * 时先查最近的这一层，再向外层与全局配置回退。
 *
 * 它不渲染任何内容、不接线任何角色节点：作者编写的子节点原样保留在 Light DOM 中，
 * 该元素只是 DOM 树上的一个标记。皮肤中没有它的规则，布局上它是 display: contents。
 *
 * 与 Vue 适配器的 `provideXhConfig` 是同一件事的两种写法：Vue 侧沿组件树查找，这里沿 DOM 祖先链查找。
 * 逐键合并，本层只覆盖自身写了的项：只修改文案的子树不会把外层的 locale 一并抹除。
 *
 * `translations`、`scrollRoot` 与 `portalContainer` 是对象或函数，只能通过 property 设置；八个视觉轴均可通过属性或 property 设置。
 * 八轴只投影到当前元素；局部 motion 不会修改全局 JS override。
 *
 * @customElement xh-config
 * @attr {string} locale - BCP 47 语言标记，供日期时间类组件使用
 * @attr {'sm'|'md'|'lg'} size - 尺寸档的默认值，作用于子树中每个声明了三档 size 的组件
 * @attr {'light'|'dark'|'system'} mode - 色彩模式
 * @attr {string} brand - 品牌标识
 * @attr {'comfortable'|'compact'} density - 视觉密度
 * @attr {'ltr'|'rtl'} direction - 文字方向；控制器会把解析结果投影到标准 dir 属性
 * @attr {'default'|'more'|'system'} contrast - 对比度偏好
 * @attr {'default'|'reduce'|'system'} motion - 动效偏好；只作用当前 DOM scope
 * @attr {'default'|'reduce'|'system'} transparency - 透明材质偏好
 * @attr {'standard'|'liquid'} material - 材质档；liquid 下浮在内容之上的导航层部件换成液态面
 * @prop {XhTranslationOverrides} translations - 各组件内建文案的覆盖（对象只能通过 property 设置）
 * @prop {XhComponentDefaults} defaults - 组件级缺省 props，按组件名分桶；元素上没写的属性取这里的值（对象只能通过 property 设置）
 * @prop {() => HTMLElement | null} scrollRoot - 实际滚动的元素，交给滚动锁（函数只能通过 property 设置）
 * @prop {() => Element | null} portalContainer - 子树内物理 Portal 的默认目标（函数只能通过 property 设置）
 */
export class XhConfigElement extends XhReactiveElement implements XhConfigScope {
  // 描述符逐个写全，CEM 分析器读不了对象展开。
  static override properties = {
    locale: { converter: STRING_CONVERTER },
    size: { converter: STRING_CONVERTER },
    mode: { converter: STRING_CONVERTER },
    brand: { converter: STRING_CONVERTER },
    density: { converter: STRING_CONVERTER },
    direction: { converter: STRING_CONVERTER },
    contrast: { converter: STRING_CONVERTER },
    motion: { converter: STRING_CONVERTER },
    transparency: { converter: STRING_CONVERTER },
    material: { converter: STRING_CONVERTER },
    // 对象与函数只走 property
    translations: { attribute: false },
    defaults: { attribute: false },
    scrollRoot: { attribute: false },
    portalContainer: { attribute: false },
  }

  declare locale?: string
  declare size?: Size
  declare mode?: ColorMode | 'system'
  declare brand?: BrandId
  declare density?: Density
  declare direction?: Direction
  declare contrast?: Contrast | 'system'
  declare motion?: VisualMotion | 'system'
  declare transparency?: Transparency | 'system'
  declare material?: Material
  declare translations?: XhTranslationOverrides
  declare defaults?: XhComponentDefaults
  declare scrollRoot?: () => HTMLElement | null
  declare portalContainer?: () => Element | null
  private _visualEnvironmentController?: VisualEnvironmentController

  /** 本层的视觉环境控制器，子层据此串成父子链；元素未连接时为空。 */
  get visualEnvironmentController(): VisualEnvironmentController | undefined {
    return this._visualEnvironmentController
  }

  /** 本层声明的配置项；解析器沿祖先链读取，缺席的键交给外层。 */
  get xhConfig(): XhConfig {
    return {
      locale: this.locale,
      size: this.size,
      translations: this.translations,
      defaults: this.defaults,
      scrollRoot: this.scrollRoot,
      portalContainer: this.portalContainer,
    }
  }

  /** 用 Light DOM：作者写的子节点直接作为子树，不建 shadowRoot。 */
  protected override createRenderRoot(): HTMLElement | DocumentFragment {
    return this // Light DOM，不建 shadowRoot
  }

  /** 连接文档：版心不挡布局，建视觉环境控制器并通知子树里已挂载的元素重算配置。 */
  override connectedCallback(): void {
    super.connectedCallback()
    // 布局上让开：作者的子节点该由外层容器直接排布，不该被这一层挡出一个块
    if (!this.style.display)
      this.style.display = 'contents'
    this._visualEnvironmentController = createVisualEnvironmentController({
      root: this,
      parent: this.parentVisualEnvironment(),
      initial: this.visualPreference(),
    })
    // 进出文档改变的是子树里每个元素解析到的那条链，与改属性等价，同样要叫醒它们
    notifyXhConfigChange(this)
  }

  /** 离开文档：销毁视觉环境控制器，并通知子树重算配置。 */
  override disconnectedCallback(): void {
    this._visualEnvironmentController?.dispose()
    this._visualEnvironmentController = undefined
    super.disconnectedCallback()
    notifyXhConfigChange(this)
  }

  /**
   * 视觉轴（主题、密度、动效等）交给视觉环境控制器写到本层节点上、由 CSS 生效，元素解析到的配置里没有它们，
   * 只改视觉轴时不叫醒子树；locale / size / 文案 / 落点这些配置项变了，才让子树里已挂载的元素重算一遍。
   */
  protected override updated(changed: PropertyValues): void {
    const keys = [...changed.keys()].map(String)
    // 视觉轴有变：交给控制器重写到本层节点上
    if (keys.some(key => VISUAL_KEYS.has(key)))
      this._visualEnvironmentController?.setPreference(this.visualPreference())
    // 非视觉配置有变：叫醒子树里已挂载的元素重算
    if (keys.some(key => !VISUAL_KEYS.has(key)))
      notifyXhConfigChange(this)
  }

  /** 汇总元素上的视觉轴属性，交给视觉环境控制器。 */
  private visualPreference(): VisualEnvironmentPreference {
    return {
      mode: this.mode,
      brand: this.brand,
      density: this.density,
      dir: this.direction,
      contrast: this.contrast,
      motion: this.motion,
      transparency: this.transparency,
      material: this.material,
    }
  }

  /** 沿逻辑父链往上找最近的配置作用域，取它的视觉环境控制器；没有则为空。 */
  private parentVisualEnvironment(): VisualEnvironmentController | undefined {
    for (let parent = logicalParentElement(this); parent; parent = logicalParentElement(parent)) {
      // 父链上第一个同样是配置作用域的元素就是外层环境
      if ('xhConfig' in parent && 'visualEnvironmentController' in parent)
        return (parent as XhConfigScope).visualEnvironmentController
    }
    return undefined
  }
}
