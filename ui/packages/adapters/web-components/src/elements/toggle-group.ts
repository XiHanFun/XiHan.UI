/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ActionVariant, Direction, Orientation, Size, Tone } from '@xihan-ui/core'
import type { resolveFormControlState, SelectionValueKey, ToggleGroupItemProps, ToggleGroupNode, ToggleGroupSchema, ToggleGroupValue, ToggleGroupValueChangeDetails } from '@xihan-ui/headless'
import type { ElementStructure } from '../element-base'
import { ITEM_VALUE_ATTR } from '@xihan-ui/core'
import { connectToggleGroup, toggleGroupAnatomy, toggleGroupMachine, toggleGroupMeta, toggleGroupStructure } from '@xihan-ui/headless'
import { BOOLEAN_CONVERTER, STRING_CONVERTER } from '../dom/converters'
import { createDisabledDeclarations } from '../dom/declared-disabled'
import { emitEvent } from '../dom/emit-event'
import { wcNormalize } from '../dom/normalize'
import { XhElement } from '../element-base'
import { MachineController } from '../runtime/machine-controller'

/**
 * `<xh-toggle-group>`：Light-DOM 行为宿主：作者写 root 与若干 item 角色节点，
 * 元素运行 toggle-group 状态机并把 connect 产出接上。条目须是原生 `<button>`
 * （Enter / Space 的激活由平台负责），身份取写在条目上的 value 属性，禁用由条目声明 aria-disabled。
 *
 * 单选（默认）与多选是两套 ARIA：单选 root=radiogroup、条目 role=radio + aria-checked；
 * 多选 root=group、条目保持原生按钮 + aria-pressed。
 *
 * 受控值的多选形态只能通过 property 设置（`el.value = ['a','b']`）：HTML 属性只能承载一个字符串。
 *
 * 不写部件（或只写 root）时元素按标准结构生成：collection 的每一条一个按钮，末尾一份表单影子；
 * 条目的内容可以由宿主直接子节点 `slot="item:<值>"` 接管。
 *
 * V 是选中值的类型，缺省 string：经 property 交进数字、对象都行，`querySelector<XhToggleGroupElement<number>>('xh-toggle-group')`
 * 拿到的元素上 value 与 collection 都是 V；写在标记里的条目 value 永远是字符串。
 *
 * @customElement xh-toggle-group
 * @attr {string} value - 受控选中值（属性形式只能表达单值）；未提供该属性即非受控
 * @attr {string} default-value - 非受控的初始选中值
 * @attr {boolean} multiple - 允许多项同时选中，默认关闭
 * @attr {boolean} disabled - 整组禁用
 * @attr {boolean} read-only - 只读：条目仍可聚焦、方向键照常走，不能改选中
 * @attr {boolean} invalid - 校验失败标注：单选组写 aria-invalid，多选只写 data-invalid
 * @attr {boolean} required - 必填：单选组写 aria-required，表单影子写原生 required
 * @attr {boolean} allow-empty - 允许清空值，默认 true；写 allow-empty="false" 时最后一个选中项不可移除
 * @attr {'solid'|'subtle'|'outline'|'ghost'} variant - 形态，决定段的底色与描边使用方式
 * @attr {'brand'|'neutral'|'success'|'warning'|'danger'|'info'} tone - 颜色
 * @attr {'sm'|'md'|'lg'} size - 尺寸
 * @attr {boolean} full-width - 撑满行宽，每段等分剩余空间
 * @attr {boolean} split - 是否自动在相邻条目之间生成分隔线，默认 true
 * @attr {string} name - 表单字段名；提供后隐藏输入才带 name 并参与提交
 * @attr {'horizontal'|'vertical'} orientation - 视觉排布，默认 horizontal；四个方向键恒响应，与它无关
 * @attr {'ltr'|'rtl'} dir - 文字方向，只改写左右方向键语义，默认 ltr
 * @attr {boolean} loop - 方向键到达末尾回绕，默认开启
 * @attr {boolean} roving-focus - roving tabindex，默认开启；关闭后每个条目各占一个 Tab 位
 * @attr {string} value-key - 对象值按哪个字段取键（同一个选项每次都是新对象时给它）；取值函数经 property `valueKey` 给，不给按对象身份认
 * @fires value-change - 选中值变化；detail 为 `{ value: 值 | 值[] | null }`（形态随 multiple 决定），值是 value / collection 里交进来的原值（字符串、数字或对象）
 * @csspart root - role=radiogroup / group 的容器（承载键盘收口与 Tab 兜底位）
 * @csspart item - 开关按钮，须是原生 `<button>` 并自带 value 属性标识身份
 * @csspart hidden-input - 表单出口，可选；须是原生 `<input>`
 */
export class XhToggleGroupElement<V = string> extends XhElement {
  static override partContract = { anatomy: toggleGroupAnatomy, meta: toggleGroupMeta }

  static override fieldTarget = { parts: ['root'], kind: 'group' } as const

  static override structure: ElementStructure<XhToggleGroupElement> = {
    build: host => host.ctrl.service
      ? toggleGroupStructure(connectToggleGroup(host.ctrl.service, wcNormalize), { slotted: (name, key) => host.slotted(name, key) })
      : undefined,
  }

  // dir 占属性名、字段改叫 direction：HTMLElement 原生 dir 是 string 访问器，
  // 同名声明既与基类类型冲突，也会盖掉原生反射。别名保留原生行为，
  // 同时让 dir 进 observedAttributes——运行期改 dir 才会重跑 wire 换掉按键处理器。
  // 描述符逐个写全，CEM 分析器读不了对象展开。
  static override properties = {
    // 数组只走 property，属性表达不了；给了它条目的文本与禁用即以数据为准
    collection: { attribute: false },
    valueKey: { converter: STRING_CONVERTER, attribute: 'value-key' },
    value: { converter: STRING_CONVERTER },
    defaultValue: { converter: STRING_CONVERTER, attribute: 'default-value' },
    multiple: { converter: BOOLEAN_CONVERTER },
    disabled: { converter: BOOLEAN_CONVERTER },
    readOnly: { converter: BOOLEAN_CONVERTER, attribute: 'read-only' },
    invalid: { converter: BOOLEAN_CONVERTER },
    required: { converter: BOOLEAN_CONVERTER },
    allowEmpty: { converter: BOOLEAN_CONVERTER, attribute: 'allow-empty' },
    variant: { converter: STRING_CONVERTER },
    tone: { converter: STRING_CONVERTER },
    size: { converter: STRING_CONVERTER },
    fullWidth: { converter: BOOLEAN_CONVERTER, attribute: 'full-width' },
    split: { converter: BOOLEAN_CONVERTER },
    name: { converter: STRING_CONVERTER },
    orientation: { converter: STRING_CONVERTER },
    direction: { converter: STRING_CONVERTER, attribute: 'dir' },
    loop: { converter: BOOLEAN_CONVERTER },
    rovingFocus: { converter: BOOLEAN_CONVERTER, attribute: 'roving-focus' },
  }

  // 属性只喂得进字符串，property 还能直接喂数组（多选受控走这一路）
  declare collection?: ToggleGroupNode<V>[]
  declare valueKey?: SelectionValueKey<V>
  declare value?: ToggleGroupValue<V>
  declare defaultValue?: ToggleGroupValue<V>
  declare multiple?: boolean
  declare disabled?: boolean
  declare readOnly?: boolean
  declare invalid?: boolean
  declare required?: boolean
  declare allowEmpty?: boolean
  declare variant?: ActionVariant
  declare tone?: Tone
  declare size?: Size
  declare fullWidth?: boolean
  declare split?: boolean
  declare name?: string
  declare orientation?: Orientation
  declare direction?: Direction
  declare loop?: boolean
  declare rovingFocus?: boolean

  /** 条目的禁用声明：connect 每帧把 aria-disabled 写回条目，回读时跳过这些写回值，只认作者写的。 */
  private readonly declaredDisabled = createDisabledDeclarations()

  private readonly notify = (details: ToggleGroupValueChangeDetails<unknown>): void => {
    emitEvent(this, 'value-change', details)
  }

  // toggle-group 机器无副作用：不需要 config/layer/refs，controller 只带 props。
  private readonly ctrl = new MachineController<ToggleGroupSchema>(this, toggleGroupMachine, () => this.machineProps())

  /** 取禁用、只读、必填、校验四项的最终状态。 */
  private controlState(): ReturnType<typeof resolveFormControlState> {
    return this.resolveControlState({
      disabled: this.disabled,
      readOnly: this.readOnly,
      required: this.required,
      invalid: this.invalid,
    })
  }

  /** 把元素上的属性与回调折成机器的 props；布尔原样透传，缺省交回 connect。 */
  private machineProps(): Partial<ToggleGroupSchema['props']> {
    const control = this.controlState()
    // 值类型只给作者看：交给机器时擦回去，值边界在机器里把它们编成键
    const valueTyped = {
      collection: this.collection,
      valueKey: this.valueKey,
      value: this.value,
      defaultValue: this.defaultValue,
      onValueChange: this.notify,
    } as Pick<ToggleGroupSchema['props'], 'collection' | 'valueKey' | 'value' | 'defaultValue' | 'onValueChange'>
    return {
      ariaLabel: this.hostAriaLabel(),
      ...valueTyped,
      // 布尔一律原样透传：属性不在即 undefined，把缺省交回 connect
      // （multiple / disabled 默认关，allowEmpty / loop / rovingFocus 默认开）
      multiple: this.multiple,
      disabled: control.disabled,
      readOnly: control.readOnly,
      invalid: control.invalid,
      required: control.required,
      allowEmpty: this.allowEmpty,
      variant: this.variant,
      tone: this.tone,
      size: this.size,
      fullWidth: this.fullWidth,
      split: this.split,
      name: this.name,
      orientation: this.orientation,
      dir: this.direction,
      loop: this.loop,
      rovingFocus: this.rovingFocus,
    }
  }

  /**
   * 承载焦点的条目被移出 DOM 时浏览器不派 focusout，焦点锚点会停在一个已消失的值上：
   * 容器判自己"焦点在组内"退出 Tab 序列，又没有条目认领得了这个锚点，
   * 整组零个 Tab 停靠点，键盘用户再也进不来。这里替 DOM 把焦点离场如实上报。
   */
  protected override onPartsReleased(nodes: readonly HTMLElement[]): void {
    const { context, getStatus, send } = this.ctrl.service
    // 宿主断开时机器已停机，此刻无焦点可言（送事件还会在 dev 下抛）
    if (getStatus() !== 'Started')
      return
    const focusedValue = context.get('focusedValue')
    // 当前没有焦点锚点：无需上报
    if (focusedValue == null)
      return
    // 只有走的正是持有焦点的那个条目才报，否则删任一无关条目都会清掉方向键起点
    if (nodes.some(el => el.getAttribute(ITEM_VALUE_ATTR) === focusedValue))
      send({ type: 'GROUP.BLUR' })
  }

  /** 读作者写在条目节点上的 value 与禁用声明；给了 collection 时没写的禁用留空，交给数据决定。 */
  private itemProps(el: HTMLElement): ToggleGroupItemProps {
    const value = el.getAttribute('value') ?? ''
    // 给了 collection 时，作者没写的禁用为 undefined，交给数据定夺
    const declared = this.declaredDisabled.read(el)
    return { value, disabled: this.collection ? declared : declared ?? false }
  }

  /** 把 connect 产出的属性与事件打到作者的各部件上，再补齐分隔线与影子输入。 */
  protected wire(): void {
    const api = connectToggleGroup(this.ctrl.service, wcNormalize)

    const root = this.getPart('root')
    // 作者写了 root 才有地方可打
    if (root)
      this.spreader.spread(root, api.getRootProps())

    // 条目是多实例 part，逐个打：身份取作者写的 value，禁用取作者在条目上的声明。
    // 打上去的 data-scope/data-part/data-value 正是键盘导航在事件那一刻查 DOM 的依据，
    // 所以 wire 必须先于事件跑过——updated() 已保证。
    for (const el of this.getParts('item')) {
      this.spreader.spread(el, api.getItemProps(this.itemProps(el)))
      this.declaredDisabled.commit(el)
    }

    const separators = root ? this.syncAutomaticSeparators(root, api.split) : []
    // 自动补出的分隔线：标上读屏隐藏、与组相反的方向，以及禁用状态
    for (const separator of separators) {
      separator.setAttribute('aria-hidden', 'true')
      separator.setAttribute('data-orientation', api.orientation === 'horizontal' ? 'vertical' : 'horizontal')
      separator.toggleAttribute('data-disabled', api.disabled)
    }

    const hiddenInput = this.getPart('hidden-input')
    // 作者写了影子输入才打上属性
    if (hiddenInput)
      this.spreader.spread(hiddenInput, api.getHiddenInputProps())
  }

  /** 默认补齐相邻条目间的分隔线，隐藏输入不参与。 */
  private syncAutomaticSeparators(root: HTMLElement, enabled: boolean): HTMLElement[] {
    const children = [...root.children] as HTMLElement[]
    const generated = children.filter(child => child.hasAttribute('data-xh-toggle-group-separator'))
    // split 关了：把之前补出的分隔线全部摘掉
    if (!enabled) {
      for (const separator of generated)
        separator.remove()
      return []
    }

    const items = children.filter(child => child.matches(`[data-scope='toggle-group'][data-part='item']`))
    const current = generated.length === Math.max(0, items.length - 1)
      && items.slice(1).every((item, index) => item.previousElementSibling === generated[index])
    // 分隔线已恰好夹在每两个相邻条目之间：不动
    if (current)
      return generated

    // 数量或位置对不上：摘掉旧的，在第二个起的每个条目前面重新补一条
    for (const separator of generated)
      separator.remove()
    for (const item of items.slice(1)) {
      const separator = root.ownerDocument.createElement('span')
      separator.setAttribute('data-xh-toggle-group-separator', '')
      item.before(separator)
    }
    return [...root.querySelectorAll<HTMLElement>(':scope > [data-xh-toggle-group-separator]')]
  }
}
