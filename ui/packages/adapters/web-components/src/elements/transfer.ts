/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Direction, Size, Tone } from '@xihan-ui/core'
import type {
  CollectionVirtualizer,
  TransferFilter,
  TransferItem,
  TransferSchema,
  TransferSelectionChangeDetails,
  TransferSide,
  TransferTranslations,
  TransferValueChangeDetails,
} from '@xihan-ui/headless'
import type { ElementStructure } from '../element-base'
import { ITEM_VALUE_ATTR } from '@xihan-ui/core'
import { connectTransfer, transferAnatomy, transferFocusKey, transferMachine, transferMeta, transferStructure } from '@xihan-ui/headless'
import { BOOLEAN_CONVERTER, NUMBER_CONVERTER, STRING_CONVERTER } from '../dom/converters'
import { emitEvent } from '../dom/emit-event'
import { wcNormalize } from '../dom/normalize'
import { XhElement } from '../element-base'
import { MachineController } from '../runtime/machine-controller'
import { ScrollbarsController } from '../runtime/scrollbars-controller'

const SIDES: readonly TransferSide[] = ['source', 'target']

/**
 * 读条目节点上作者写的原生 disabled，顺手摘掉。
 *
 * 集合条目的禁用一律由 aria-disabled 表达（禁用声明的事实源是 collection，不是标记）：
 * 原生禁用的节点不可聚焦、也收不到 click，「禁用项仍是方向键起点、仍挡得住点击」
 * 这两条在原生 disabled 下根本无从成立。摘掉之后禁用态由 connect 写回的 aria-disabled 承接。
 */
function stripNativeDisabled(el: HTMLElement): void {
  // 作者写了原生 disabled：摘掉，禁用态改由 aria-disabled 承接
  if (el.hasAttribute('disabled'))
    el.removeAttribute('disabled')
}

/**
 * `<xh-transfer>`：Light-DOM 行为宿主：作者写
 * root / source-panel / target-panel / panel-header / panel-title / panel-count / search / list / item / ...
 * 角色节点，元素运行 transfer 状态机并把 connect 产出接上。
 *
 * 条目全集由 `collection` 属性（property）给出，它是标签与禁用的唯一事实源；
 * 两侧面板各挂一份全集，不属于本侧、或被搜索筛掉的条目由元素写上 hidden，
 * 节点不卸载。条目身份取节点上的 `value` 属性，所属侧取它所在的面板。
 *
 * 过滤由本元素完成，不由作者完成：搜索串存放在状态机中，作者最多提供一个 `filter` 谓词。
 *
 * 导航与勾选在事件发生时按 data-scope + data-part 查询 DOM，依赖 connect 回写的 data-value，
 * 因此 wire 必须先于交互运行（基类 updated 已保证）。
 *
 * 不写部件（或只写 root）时元素按标准结构生成：左侧面板、移到右侧、移回左侧（one-way 时不生成）、右侧面板；
 * 每侧依次是头部（标题、计数、全选）、搜索框（searchable 时才有）、本侧当前可见的条目（勾选标记、文字与副文本）、
 * 空态与在途占位。标题、全选、空态与在途的字取 translations（sourceTitle / targetTitle / selectAll / empty / loading）；
 * 分组与条目行尾不在生成的结构里，要用时手写部件。
 *
 * 集合类输入（collection / value / selection / filter）都无法表达为属性，只能通过 property 设置：
 * `el.collection = [...]`、`el.value = ['a']`。
 *
 * @customElement xh-transfer
 * @attr {string} name - 原生表单字段名，目标侧每个值提交一个同名字段
 * @attr {string} form - 原生表单 ID，显式指定时覆盖祖先表单归属
 * @attr {boolean} searchable - 每侧带一个搜索框；关闭时搜索框仍在 DOM 中但带 hidden
 * @attr {number} page-size - 每侧每页几条；给了即分页，两侧各翻各的，当前页以外的条目带 hidden
 * @attr {boolean} disabled - 整个控件禁用：条目为 aria-disabled，按钮与搜索框使用原生 disabled
 * @attr {boolean} read-only - 只读：两侧照常浏览与搜索，但勾选不可修改、也不可移动
 * @attr {boolean} invalid - 校验失败标注
 * @attr {boolean} required - 必填：至少移过去一项。已选一侧的列表报告 aria-required，没有值时表单的空值占位影子带原生 required
 * @attr {boolean} loading - 条目加载中：两侧列表报告 aria-busy，显示在途占位、隐藏空态占位
 * @attr {'brand'|'neutral'|'success'|'warning'|'danger'|'info'} tone - 语气
 * @attr {'sm'|'md'|'lg'} size - 尺寸
 * @attr {boolean} one-way - 只能向右不能向回：向回移动的路径关闭，右侧也不再接受勾选
 * @attr {boolean} loop - 列表内方向键到达末尾回绕，默认 true；写 loop="false" 关闭
 * @attr {'ltr'|'rtl'} dir - 文字方向，决定列表内哪个横向方向键是移向对面，默认 ltr
 * @fires value-change - 落在右侧的值变化；detail 为 `{ value: string[] }`
 * @fires selection-change - 勾选集合变化；detail 为 `{ value: string[] }`
 * @csspart root - 组件根容器（承载 data-disabled / data-one-way）
 * @csspart hidden-input - 宿主自动装配的重复字段出口，无需作者手写
 * @csspart source-panel - 左侧面板容器，其内的角色节点一律归左侧
 * @csspart target-panel - 右侧面板容器，其内的角色节点一律归右侧
 * @csspart panel-header - 面板头部容器（标题、计数、全选格的位置）
 * @csspart panel-title - 面板标题（本侧 list 与搜索框 aria-labelledby 的目标）
 * @csspart panel-count - 计数节点，只带 data-count / data-checked-count，文案由作者写
 * @csspart search - 本侧搜索框，须是原生 input；searchable 关闭时带 hidden
 * @csspart list - role=listbox 容器，键盘在此收口，也是 roving tabindex 的兜底位
 * @csspart empty - 空态占位，须放在面板中作为 list 的兄弟；本侧没有可见条目时由元素显示它
 * @csspart loading - 在途占位，与空态占位同一位置，加载期间显示
 * @csspart group - role=group 分组容器，须自带 value 属性标识身份；条目挂在其中，两侧各挂一份
 * @csspart group-label - 分组标题（本组 aria-labelledby 的目标），须放在 group 中
 * @csspart group-select-all-trigger - 本组的分组全选格，须是原生 button、放在 group 中，组名（group-label）写在它里面；三态落在 data-state 上，不进 Tab 序列、对读屏隐藏（读屏与键盘走 Ctrl+Shift+A）
 * @csspart item - role=option 条目，须自带 value 属性标识身份；禁用写在 collection 中，不写在节点上
 * @csspart item-text - 条目文本
 * @csspart item-description - 条目的第 2 行副文本
 * @csspart item-suffix - 条目行尾的作者内容（计数、徽标）
 * @csspart item-checkbox - 条目勾选标记（aria-hidden）；oneWay 下右侧的一份带 hidden
 * @csspart select-all-trigger - 本侧全选格，须是原生 button；三态经 aria-checked 上报
 * @csspart to-target-trigger - 向右移动的按钮，须是原生 button；可及名由 translations.toTarget 提供
 * @csspart to-source-trigger - 向左移动的按钮，须是原生 button；oneWay 下恒为禁用；可及名由 translations.toSource 提供
 */
export class XhTransferElement extends XhElement {
  static override partContract = { anatomy: transferAnatomy, meta: transferMeta }

  // 放进字段时字段的标题并进两侧列表（role=listbox）的名字，排在面板标题前，说明与错误文案进描述链；走组类接线
  static override fieldTarget = { parts: ['list'], kind: 'group' } as const

  static override structure: ElementStructure<XhTransferElement> = {
    build: host => host.ctrl.service ? transferStructure(connectTransfer(host.ctrl.service, wcNormalize)) : undefined,
  }

  // dir 只占属性名、字段改叫 direction：HTMLElement 原生 dir 是 string 访问器，
  // 同名声明既与基类类型冲突，也会盖掉原生反射。
  // 描述符逐个写全，CEM 分析器读不了对象展开。
  static override properties = {
    collection: { attribute: false },
    virtualizers: { attribute: false },
    value: { attribute: false },
    defaultValue: { attribute: false },
    name: { converter: STRING_CONVERTER },
    form: { converter: STRING_CONVERTER },
    selection: { attribute: false },
    defaultSelection: { attribute: false },
    filter: { attribute: false },
    pageSize: { converter: NUMBER_CONVERTER, attribute: 'page-size' },
    searchable: { converter: BOOLEAN_CONVERTER },
    disabled: { converter: BOOLEAN_CONVERTER },
    readOnly: { converter: BOOLEAN_CONVERTER, attribute: 'read-only' },
    invalid: { converter: BOOLEAN_CONVERTER },
    required: { converter: BOOLEAN_CONVERTER },
    loading: { converter: BOOLEAN_CONVERTER },
    tone: { converter: STRING_CONVERTER },
    size: { converter: STRING_CONVERTER },
    oneWay: { converter: BOOLEAN_CONVERTER, attribute: 'one-way' },
    loop: { converter: BOOLEAN_CONVERTER },
    direction: { converter: STRING_CONVERTER, attribute: 'dir' },
    // 文案是对象，只走 property
    translations: { attribute: false },
  }

  declare collection?: TransferItem[]
  declare virtualizers?: Partial<Record<TransferSide, CollectionVirtualizer>>
  declare value?: string[]
  declare defaultValue?: string[]
  declare name?: string
  declare form?: string
  declare selection?: string[]
  declare defaultSelection?: string[]
  declare filter?: TransferFilter
  declare pageSize?: number
  declare searchable?: boolean
  declare disabled?: boolean
  declare readOnly?: boolean
  declare invalid?: boolean
  declare required?: boolean
  declare loading?: boolean
  declare tone?: Tone
  declare size?: Size
  declare oneWay?: boolean
  declare loop?: boolean
  declare direction?: Direction
  declare translations?: Partial<TransferTranslations>

  private readonly formInputs: HTMLInputElement[] = []

  /** 元素从文档摘下时，先撤掉自己补的隐藏输入，再交给基类收尾。 */
  override disconnectedCallback(): void {
    // 隐藏输入是元素自己建的，不撤会遗留在原位
    for (const input of this.formInputs) {
      this.spreader.release(input)
      input.remove()
    }
    this.formInputs.length = 0
    super.disconnectedCallback()
  }

  private readonly notifyValue = (details: TransferValueChangeDetails): void => {
    emitEvent(this, 'value-change', details)
  }

  private readonly notifySelection = (details: TransferSelectionChangeDetails): void => {
    emitEvent(this, 'selection-change', details)
  }

  // transfer 机器无副作用、无 refs（两侧集合全部从 collection + value + 搜索串推导），
  // 不需要 config / 定位引擎，故 controller 只带 props。
  private readonly ctrl = new MachineController<TransferSchema>(this, transferMachine, () => this.machineProps())

  /** 虚拟化时条目由 Virtualizer 渲染在宿主之外，把这些根登记给基类，一并接线与观察。 */
  protected override externalPartRoots(): readonly HTMLElement[] {
    return [
      ...(this.virtualizers?.source?.getRenderedItemRoots() ?? []),
      ...(this.virtualizers?.target?.getRenderedItemRoots() ?? []),
    ]
  }

  /**
   * 两侧定高小列表各走一路自绘条：虚拟化时每侧改读 Virtualizer viewport，普通形态仍读 list；
   * 多路形态按此刻在场的每个真实滚动层各建一套条子，挂在 root 这个定位盒上；
   * 两条轴都摆——皮肤给的是两轴 overflow: auto。页内宿主走 6px 缺省档，横条的正负按排版方向算
   */
  private readonly bars = new ScrollbarsController(this, {
    shell: () => this.getPart('root'),
    scrollables: () => this.getParts('list').map((list) => {
      const side = list.dataset.side as TransferSide | undefined
      return (side ? this.virtualizers?.[side]?.getViewportElement() : null) ?? list
    }),
    anchor: 'layer',
    axes: ['vertical', 'horizontal'],
    props: () => ({ dir: this.direction }),
  })

  /** 汇总元素上的各属性成机器 props；禁用、只读、校验、必填先经字段 / 表单继承解析。 */
  private machineProps(): Partial<TransferSchema['props']> {
    const control = this.resolveControlState({
      disabled: this.disabled,
      readOnly: this.readOnly,
      invalid: this.invalid,
      required: this.required,
    })
    return {
      ariaLabel: this.hostAriaLabel(),
      collection: this.collection,
      virtualizers: this.virtualizers,
      value: this.value,
      defaultValue: this.defaultValue,
      name: this.name,
      form: this.form,
      selection: this.selection,
      defaultSelection: this.defaultSelection,
      filter: this.filter,
      pageSize: this.pageSize,
      searchable: this.searchable ?? false,
      disabled: control.disabled,
      readOnly: control.readOnly,
      invalid: control.invalid,
      required: control.required,
      loading: this.loading,
      tone: this.tone,
      size: this.size,
      oneWay: this.oneWay ?? false,
      loop: this.loop,
      dir: this.direction,
      translations: this.translations,
      onValueChange: this.notifyValue,
      onSelectionChange: this.notifySelection,
    }
  }

  /**
   * 承载焦点的条目被移出 DOM 时浏览器不派 focusout，焦点锚点会停在一个已消失的值上：
   * 列表容器判自己"焦点在组内"退出 Tab 序列，又没有条目认领得了这个锚点，
   * 这一侧零个 Tab 停靠点，键盘用户再也进不来。这里替 DOM 把焦点离场如实上报。
   */
  protected override onPartsReleased(nodes: readonly HTMLElement[]): void {
    const { context, getStatus, scope, send } = this.ctrl.service
    // 宿主断开时机器已停机，此刻无焦点可言（送事件还会在 dev 下抛）
    if (getStatus() !== 'Started')
      return
    const active = scope.getActiveElement()
    for (const side of SIDES) {
      const focused = context.get(transferFocusKey(side))
      // 这一侧没有焦点锚点：无需上报
      if (focused == null)
        continue
      // 焦点还在这一侧的列表里：虚拟滚动重铺窗口时，同值的新节点已经接住焦点，走的只是旧节点
      const panel = this.getPart(`${side}-panel`)
      if (panel && this.partsIn(panel, 'list').some(list => list.contains(active)))
        continue
      // data-value 只写在 item 上，条目内的文本与勾选标记离场不会误判；
      // 再比一次 data-side，另一侧那份同值节点离场才不会把本侧的锚点清掉
      const gone = nodes.some(el =>
        el.getAttribute(ITEM_VALUE_ATTR) === focused && el.getAttribute('data-side') === side)
      // 离场的正是持有锚点的条目：如实上报本侧列表失焦
      if (gone)
        send({ type: 'LIST.BLUR', side })
    }
  }

  /**
   * 某一侧当前可见的条目（先分侧、再套用本侧的搜索串），顺序恒为 collection 原序。
   * 作者据此自行渲染列表（分组、只渲染可视区一段都经此路径）。状态机尚未建立时返回空数组。
   */
  visibleItems(side: TransferSide): readonly TransferItem[] {
    return this.ctrl.service ? connectTransfer(this.ctrl.service, wcNormalize).visibleItems(side) : []
  }

  /** 某一侧分侧 + 搜索之后的全部条目（不分页）；状态机尚未建立时返回空数组。 */
  filteredItems(side: TransferSide): readonly TransferItem[] {
    return this.ctrl.service ? connectTransfer(this.ctrl.service, wcNormalize).filteredItems(side) : []
  }

  /** 某一侧当前页码（从 1 起）；不分页或状态机尚未建立时为 1。 */
  currentPage(side: TransferSide): number {
    return this.ctrl.service ? connectTransfer(this.ctrl.service, wcNormalize).page(side) : 1
  }

  /** 某一侧共有几页（至少 1 页）。 */
  pageCount(side: TransferSide): number {
    return this.ctrl.service ? connectTransfer(this.ctrl.service, wcNormalize).pageCount(side) : 1
  }

  /** 翻到某一侧的第 page 页（从 1 起，夹回页数之内）。 */
  setPage(side: TransferSide, page: number): void {
    // 状态机尚未建立时不做任何事
    if (this.ctrl.service)
      connectTransfer(this.ctrl.service, wcNormalize).setPage(side, page)
  }

  /** 每次更新把 connect 的属性铺到各角色节点：先管隐藏输入、根与搬运按钮，再逐侧铺面板、搜索、列表、占位、分组与条目。 */
  protected wire(): void {
    const api = connectTransfer(this.ctrl.service, wcNormalize)

    // 原生出口由宿主管理，零值不产生空字符串字段，必填时补一条空值占位（原生 required 才拦得住）；
    // 不带 data-xh-part 以免重复接管。
    const inputCount = api.value.length || (api.required ? 1 : 0)
    // 值减少了：撤掉多出来的隐藏输入
    while (this.formInputs.length > inputCount) {
      const input = this.formInputs.pop()!
      this.spreader.release(input)
      input.remove()
    }
    // 每个值对应一个隐藏输入，缺了就新建；零值且必填时是一个空值占位
    for (let index = 0; index < inputCount; index++) {
      const input = this.formInputs[index] ?? this.ownerDocument.createElement('input')
      this.formInputs[index] = input
      const value = api.value[index]
      this.spreader.spread(input, api.getHiddenInputProps(value === undefined ? undefined : { value }))
      // 还没挂进宿主：补上
      if (input.parentElement !== this)
        this.append(input)
    }

    // 把属性铺到一个角色节点上
    const put = (el: HTMLElement | null, props: Record<string, unknown>): void => {
      // 作者没写这个角色节点：跳过
      if (el)
        this.spreader.spread(el, props)
    }
    put(this.getPart('root'), api.getRootProps())
    put(this.getPart('to-target-trigger'), api.getToTargetTriggerProps())
    put(this.getPart('to-source-trigger'), api.getToSourceTriggerProps())

    // 逐侧铺：面板里的头部、搜索、列表、占位、分组与条目，都按本侧 side 取属性
    for (const side of SIDES) {
      const panel = this.getPart(`${side}-panel`)
      // 作者没写这一侧的面板：整侧跳过
      if (!panel)
        continue
      const props = { side }
      this.spreader.spread(panel, api.getPanelProps(props))
      // 头部、标题、计数、全选按钮在面板里可有零个或多个，各自铺同一份属性
      for (const el of this.partsIn(panel, 'panel-header'))
        this.spreader.spread(el, api.getPanelHeaderProps(props))
      for (const el of this.partsIn(panel, 'panel-title'))
        this.spreader.spread(el, api.getPanelTitleProps(props))
      for (const el of this.partsIn(panel, 'panel-count'))
        this.spreader.spread(el, api.getPanelCountProps(props))
      for (const el of this.partsIn(panel, 'select-all-trigger'))
        this.spreader.spread(el, api.getSelectAllTriggerProps(props))

      // Light DOM 常驻，WC 自管可见性：作者层若给这些 part 声明了 display，
      // 会盖过 UA 的 [hidden]{display:none}，光靠 hidden 属性收不起来。
      // 收不收起的判据一律取 connect 的产出，不在这里重算一遍——重算就会分叉。
      for (const el of this.partsIn(panel, 'search')) {
        const search = api.getSearchProps(props)
        this.spreader.spread(el, search)
        this.setPartHidden(el, search.hidden === true)
      }

      // 列表容器：键盘与焦点处理都在它身上
      for (const el of this.partsIn(panel, 'list'))
        this.spreader.spread(el, api.getListProps(props))

      // 空态占位：本侧没有可见条目且不在取数时才露面（hidden 由 connect 给出）
      for (const el of this.partsIn(panel, 'empty')) {
        const empty = api.getEmptyProps(props)
        this.spreader.spread(el, empty)
        this.setPartHidden(el, empty.hidden === true)
      }

      // 在途占位：只在本侧首次加载（取数中且没有可见条目）时露面
      for (const el of this.partsIn(panel, 'loading')) {
        const pending = api.getLoadingProps(props)
        this.spreader.spread(el, pending)
        this.setPartHidden(el, pending.hidden === true)
      }

      // 分组是多实例 part：身份取自己的 value 属性加上所在面板的 side，组内标题跟着同一份身份
      for (const el of this.partsIn(panel, 'group')) {
        const group = { value: el.getAttribute('value') ?? '', side }
        this.spreader.spread(el, api.getGroupProps(group))
        // 分组内的标题，跟着同一份分组身份
        for (const label of this.partsIn(el, 'group-label'))
          this.spreader.spread(label, api.getGroupLabelProps(group))
        // 分组内的全选按钮，跟着同一份分组身份
        for (const trigger of this.partsIn(el, 'group-select-all-trigger'))
          this.spreader.spread(trigger, api.getGroupSelectAllTriggerProps(group))
      }

      // 条目是多实例 part，逐个打：身份取作者写的 value，归属取它落在哪个面板里
      for (const el of this.partsIn(panel, 'item')) {
        stripNativeDisabled(el)
        const item = { value: el.getAttribute('value') ?? '', side }
        const itemProps = api.getItemProps(item)
        this.spreader.spread(el, itemProps)
        this.setPartHidden(el, itemProps.hidden === true)
        // 条目内的文本与勾选标记跟着同一份声明走，样式层各处状态一致
        for (const text of this.partsIn(el, 'item-text'))
          this.spreader.spread(text, api.getItemTextProps(item))
        for (const description of this.partsIn(el, 'item-description'))
          this.spreader.spread(description, api.getItemDescriptionProps(item))
        for (const suffix of this.partsIn(el, 'item-suffix'))
          this.spreader.spread(suffix, api.getItemSuffixProps(item))
        for (const box of this.partsIn(el, 'item-checkbox')) {
          const boxProps = api.getItemCheckboxProps(item)
          this.spreader.spread(box, boxProps)
          this.setPartHidden(box, boxProps.hidden === true)
        }
      }
    }

    this.bars.wire()
  }
}
