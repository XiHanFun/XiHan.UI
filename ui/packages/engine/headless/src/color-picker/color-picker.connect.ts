/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { NormalizeProps, PressHandlers, PropTypes } from '@xihan-ui/core'
import type { ColorPickerInputChannel } from './color-picker.color'
import type {
  ColorPickerApi,
  ColorPickerInputProps,
  ColorPickerPressedKey,
  ColorPickerServices,
} from './color-picker.types'
import { contains, dataAttr, hasCommandModifier, isComposingEvent, mergeProps, VISUALLY_HIDDEN_STYLE } from '@xihan-ui/core'
import { connectColorSlider } from '../color-slider'
import { connectColorSwatchPicker } from '../color-swatch-picker'
import { COLOR_PICKER_EN_US } from '../locale/en-US'
import { resolveMaxSelected } from '../shared/collection/max-selected'
import { connectSelectionTags } from '../shared/collection/selection-tags'
import { colorCss, colorHsvaToRgba, colorHueCss, colorParse, colorResolveFormat, colorResolveHsva } from '../shared/color'
import { overlayContentMounted } from '../shared/disclosure/disclosure-mount'
import { clearTriggerProps } from '../shared/dom/clear-trigger'
import { disabledByFieldset } from '../shared/dom/fieldset-disabled'
import { overlayAvailableSpaceVars, overlayFixedStyle, overlayPositioned } from '../shared/overlay/overlay'
import { keyedPressProps } from '../shared/press'
import { resolveTranslations } from '../shared/translations'
import { colorPickerAnatomy } from './color-picker.anatomy'
import { colorPickerInputText } from './color-picker.color'
import { colorPickerPercent } from './color-picker.geometry'
import { COLOR_PICKER_DEFAULT_PLACEMENT, colorPickerIncludes } from './color-picker.machine'

const parts = colorPickerAnatomy.build()

type Dict = Record<string, unknown>

/**
 * 挂载点同时充当内嵌组件的根节点：内嵌 root 的属性照抄一遍，只把 scope 与部件名换成挂载点自己的，
 * 皮肤两边的状态标记写法一致，root 上挂的事件处理器（色板的键盘与焦点接管）也原样落在挂载点上。
 */
function mountAttrs(root: Dict, mount: Dict): Dict {
  return { ...root, ...mount }
}

/** 把主机器与四台内嵌机器（两条滑块、两组色板）连成取色器 api：算出各部件的属性与状态投影，交互只转成事件送给机器。 */
export function connectColorPicker<T extends PropTypes>(
  services: ColorPickerServices,
  normalize: NormalizeProps<T>,
): ColorPickerApi<T> {
  const { state, prop, send, context, scope } = services.root

  // 展开态是复合状态，state.get() 拿到的是叶子路径（open.idle 之类），一律用 matches 判
  const open = state.matches('open')
  // 取色器自己只管二维取色区那一处拖动，通道滑杆的拖动住在各自那台滑杆里
  const areaDragging = state.matches('open.dragging')
  const picking = state.matches('open.picking')

  // 三件内嵌组件各连一次，它们的部件属性原样交给作者；只有根节点由挂载点顶替
  const hueSlider = connectColorSlider(services.hueSlider, normalize)
  const alphaSlider = connectColorSlider(services.alphaSlider, normalize)
  const swatchPicker = connectColorSwatchPicker(services.swatchPicker, normalize)
  const recentSwatchPicker = connectColorSwatchPicker(services.recentSwatchPicker, normalize)
  const dragging = areaDragging || hueSlider.dragging || alphaSlider.dragging

  const ids = scope.ids('color-picker', 'label', 'trigger', 'content', 'value-text')

  // 工作色：取色区、滑块、数值框与触发钮里的色块读的都是它；单选时它就是选中值
  const value = context.get('value')
  const multiple = prop('multiple') === true
  const selected = context.get('selected')
  // 单选还没选颜色：色块不画颜色、值文字显示占位提示；取色面仍从工作色起调
  const blank = !multiple && context.get('blank')
  /** 对外的选中值：单选是一项、未选时为空，多选按加入先后。 */
  const values = multiple ? selected : blank ? [] : [value]
  const draft = context.get('draft')
  const dragTarget = context.get('dragTarget')
  const eyeDropperSupported = context.get('eyeDropperSupported')
  const errors = context.get('errors')
  // 按压通道：真源在机器 context，跟踪器只把 Space / Enter 与触屏按住翻成事件；指针按住由 :active 表出。
  // 清空钮与取色按钮接这一路，按键记是哪一颗：control / trigger 是撑满字段的内容区，预设色板归 color-swatch-picker 自己的机器
  const pressed = context.get('pressed')
  const press = (key: ColorPickerPressedKey, disabled = false): PressHandlers & { 'data-pressed': '' | undefined } => keyedPressProps({
    pressed: pressed === key,
    isPressed: () => context.get('pressed') === key,
    start: () => send({ type: 'PRESS.START', key, disabled }),
    end: () => send({ type: 'PRESS.END', key }),
  })

  const format = colorResolveFormat(prop('format') as string | undefined) ?? 'hex'
  const alpha = prop('alpha') ?? false
  const disabled = !!prop('disabled')
  // 只因原生 fieldset 而禁用时，里面的原生控件已由浏览器停用，不另写 disabled
  const nativeDisabled = disabled && !disabledByFieldset(prop)
  const readOnly = !!prop('readOnly')
  const invalid = !!prop('invalid')
  const required = !!prop('required')
  const dir = prop('dir') ?? 'ltr'
  const swatches = prop('swatches') ?? []
  const inline = !!prop('inline')
  const recentColors = context.get('recentColors')
  const label = resolveTranslations(COLOR_PICKER_EN_US, prop('translations'))
  // 只读与禁用都不改值；区别在于浮层还开不开得了、控件还聚不聚得上焦
  const interactive = !disabled && !readOnly
  const valueText = blank ? (prop('placeholder') ?? label.placeholder) : value
  // 清空钮：单选有值、改得动时才显示；常驻形态没有盒，不铺它
  // 清空钮缺省开着；写 false 即收起、标准结构不铺
  const clearable = prop('clearable') !== false
  const canClear = clearable && !multiple && !inline && interactive && !blank
  const maxSelected = resolveMaxSelected(prop('maxSelected'))
  // 「添加」：工作色解析得出、还没选过、没到上限
  const addable = multiple && colorParse(value) != null && !colorPickerIncludes(selected, value)
    && (maxSelected == null || selected.length < maxSelected)
  const canAdd = interactive && addable
  // 面板里的原生控件：常驻形态铺在根里，与触发钮一样不算只因原生 fieldset 的那份禁用；
  // 浮层形态 Portal 出去，不在 fieldset 里，照写禁用
  const panelDisabled = inline ? nativeDisabled : disabled
  const panelInteractive = !panelDisabled && !readOnly
  // 横轴（取色区的饱和度）跟着 dir 掉头；上下两键恒是屏幕向上变大，与 dir 无关
  const flipHorizontal = dir === 'rtl'

  // 工作色由值串加锚结算，锚保住灰度处的色相
  const hsva = colorResolveHsva(value, context.get('anchor'))
  const rgba = colorHsvaToRgba(hsva)

  const stateAttr = open ? 'open' : 'closed'
  // 位置由引擎写进 context，这里只读结果，不量 DOM、不调引擎
  const position = context.get('position')
  const placement = position?.placement ?? prop('placement') ?? COLOR_PICKER_DEFAULT_PLACEMENT

  /** 六个角色节点共用同一份状态标记，样式层各处一致。 */
  const stateAttrs = (): Record<string, string | undefined> => ({
    'data-state': stateAttr,
    'data-disabled': dataAttr(disabled),
    'data-readonly': dataAttr(readOnly),
    'data-invalid': dataAttr(invalid),
    'data-required': dataAttr(required),
  })

  /**
   * 透明度关掉时，透明度输入框整条不可用（那条滑块的禁用由喂给它的 props 管）。
   *
   * 只读只是改不动（仍可聚焦）；禁用与通道没开才是不可用（抽 Tab 位、报 aria-disabled）。
   */
  // 分量输入框的原生 disabled：面板里的控件，随面板铺在哪儿定
  const inputInert = (channel: ColorPickerInputChannel): boolean => panelDisabled || (channel === 'a' && !alpha)

  const inputText = (channel: ColorPickerInputChannel): string =>
    draft?.channel === channel ? draft.text : colorPickerInputText(hsva, channel, alpha)

  /** 输入错误由机器持有；commit 后仍保留，直到修正或显式取消。 */
  const inputInvalid = (channel: ColorPickerInputChannel): boolean =>
    errors.input?.channel === channel

  /**
   * 按下之后把焦点转投到对应的拇指上。
   * 只在事件那一刻现查 DOM，渲染期不得查：那里 Vue 读到上一帧、WC 读到本帧。
   */
  const focusThumb = (host: HTMLElement, selector: string): void => {
    host.querySelector<HTMLElement>(selector)?.focus()
  }

  /** 认下的键都要拦住：方向键滚页面、Home/End 跳到文档两端。 */
  const runKey = (event: KeyboardEvent, table: Record<string, (() => void) | undefined>): void => {
    // 带修饰键的组合一律放行；Shift 是本组件自己的大步进，不算修饰组合
    if (hasCommandModifier(event))
      return
    const handler = table[event.key]
    // 这个键不归取色区管：放过，不拦默认行为
    if (!handler)
      return
    event.preventDefault()
    handler()
  }

  // —— 多选：选中的颜色在盒里排成标签，每枚前面一个色点；套的是库里的 tag，与 Select 多选同一套 ——
  const selectionTags = connectSelectionTags({
    entries: multiple ? selected.map(v => ({ key: v, label: v })) : [],
    maxTagCount: prop('maxTagCount'),
    overflowTag: label.overflowTag,
    deleteItem: label.deleteItem,
    variant: prop('variant') ?? 'outline',
    tone: undefined,
    size: prop('size'),
    disabled,
    disabledByFieldset: disabledByFieldset(prop),
    readOnly,
    onDelete: key => send({ type: 'VALUE.REMOVE', value: key }),
  }, normalize)
  const { overflowCount, overflowText } = selectionTags

  return {
    open,
    // 挂卸只管 content 里的面板：positioner 与 content 节点常驻，触发钮的 aria-controls 始终指得到它；常驻形态的面板一向在
    isContentMounted: inline ? () => true : overlayContentMounted(prop, context.get('opened'), open),
    value: values,
    multiple,
    color: value,
    empty: blank,
    valueText,
    canAdd,
    tags: selectionTags.visible.map(tag => ({ value: tag.key, label: tag.label })),
    translations: label,
    overflowCount,
    overflowText,
    rgba,
    hsva,
    format,
    alpha,
    disabled,
    readOnly,
    invalid,
    required,
    dragging,
    picking,
    eyeDropperSupported,
    errors,
    swatches,
    inline,
    clearable,
    recentColors,
    hueSlider,
    alphaSlider,
    swatchPicker,
    recentSwatchPicker,
    inputText,
    // 开合 api：只在与当前状态不同时才派发 OPEN / CLOSE
    setOpen: (next) => {
      // 已经是目标状态：不重复派发
      if (next !== open)
        send({ type: next ? 'OPEN' : 'CLOSE' })
    },
    // 单选给空数组即清回未选，与按清空钮同一条路，只是不发 onClear
    setValue: next => send(multiple
      ? { type: 'SELECTED.SET', value: next }
      : next.length === 0 ? { type: 'VALUE.CLEAR' } : { type: 'VALUE.SET', value: next[0]!, source: 'api' }),
    add: () => send({ type: 'VALUE.ADD' }),
    deselect: v => send({ type: 'VALUE.REMOVE', value: v }),
    clearError: () => send({ type: 'ERROR.CLEAR' }),
    clearRecentColors: () => send({ type: 'RECENT.CLEAR' }),

    getRootProps: () => normalize.element({
      ...parts.root.attrs,
      'data-size': prop('size'),
      'data-inline': dataAttr(inline),
      ...stateAttrs(),
    }),

    getLabelProps: () => normalize.label({
      ...parts.label.attrs,
      ...stateAttrs(),
      // 不写 for：触发器是按钮，名字经 trigger 的 aria-labelledby 挂过去
      id: ids.label,
    }),

    /** 触发按钮的收纳容器，也是描边、底色与聚焦环所在的那一层：接字段外壳家族，与同族字段同一套静息 / 悬停 / 聚焦面。 */
    getControlProps: () => normalize.element({
      ...parts.control.attrs,
      // 字段盒是清空钮显隐的宿主：可悬停的精细指针下，指针落在盒上或盒里有焦点时清空钮才显出
      'data-xh-action-owner': '',
      ...stateAttrs(),
      'data-xh-field-chrome': '',
      'data-xh-field-size': prop('size') ?? 'md',
      // 多选的标签换行排开：盒随行数长高，到上限后在盒内滚动；触发钮收成一颗只显示工作色的小色块
      'data-xh-field-layout': multiple ? 'multi-tag' : undefined,
      'data-variant': prop('variant') ?? 'outline',
    }),

    // 标签行：盒里、触发钮之前，可见标签与 +N 那一枚在里面并排；单选时整体收起
    getTagListProps: () => normalize.element({
      ...parts['tag-list'].attrs,
      'data-xh-tag-list': '',
      // 列表动效接上之前，首帧的标签直接呈现
      'data-instant': dataAttr(!context.get('tagListTracked')),
      'hidden': !multiple || undefined,
      'data-disabled': dataAttr(disabled),
    }),

    // 标签本体就是 tag 的 root（data-scope="tag"），多一个 data-value 记它代表哪个颜色，
    // 颜色本身写进内联私有槽，皮肤在标签前画一个色点
    getTagProps: ({ value: v }) => mergeProps<T['element']>(
      selectionTags.tag(v).getRootProps(),
      normalize.element({
        'data-value': v,
        'style': { '--xh-_color-picker-tag-color': colorParse(v) ? colorCss(colorParse(v)!) : '' },
      }),
    ),

    // 折起来的那些合成一枚：也是 tag 的 root，data-count 记折了几枚；没有折起的就整个收起，不留空位
    getOverflowTagProps: () => ({
      ...selectionTags.overflow.getRootProps() as Record<string, unknown>,
      'data-count': String(overflowCount),
    }) as T['element'],

    // 两种标签的文字都落在 tag 的 label 上
    getTagLabelProps: () => selectionTags.overflow.getLabelProps(),

    // 删除钮就是所在标签那份 tag 的 close-trigger：可及名、禁用与点按都由 tag 给。
    // 不占 Tab 位：键盘入口是触发钮，用退格删掉最后一个；按下不夺焦
    getItemDeleteTriggerProps: ({ value: v }) => mergeProps<T['button']>(
      selectionTags.tag(v).getCloseTriggerProps(),
      normalize.button({
        tabindex: -1,
        // 按下主键时拦掉默认行为，删除钮不夺走焦点
        onPointerDown: (event: PointerEvent) => {
          // 只拦主键
          if (event.button === 0)
            event.preventDefault()
        },
      }),
    ),

    getTriggerProps: () => normalize.button({
      ...parts.trigger.attrs,
      ...stateAttrs(),
      'id': ids.trigger,
      'type': 'button',
      // 浮层是一整组控件，语义上是对话框
      'aria-haspopup': 'dialog',
      'aria-expanded': open ? 'true' : 'false',
      'aria-controls': ids.content,
      // 名字由标题加当前值合成
      'aria-labelledby': prop('labelled')
        ? `${ids.label} ${ids['value-text']}`
        : prop('ariaLabel') ? `${ids.trigger} ${ids['value-text']}` : ids['value-text'],
      'aria-label': prop('ariaLabel'),
      'aria-invalid': invalid ? 'true' : 'false',
      // 单体控件走原生 disabled。只读不禁用：浮层照开，进去只是改不动
      'disabled': nativeDisabled || undefined,
      // 点触发钮切换展开；禁用时不响应
      'onClick': () => {
        // 禁用的控件按不动
        if (!disabled)
          send({ type: 'TOGGLE' })
      },
      // 多选时触发钮是键盘入口：退格摘掉最后一个选中值，与 Select 多选同一手势
      'onKeyDown': (event: KeyboardEvent) => {
        // 多选下退格摘掉最后一个；单选、改不动、带修饰键或没有选中值时放过
        if (!multiple || !interactive || event.key !== 'Backspace' || hasCommandModifier(event) || selected.length === 0)
          return
        event.preventDefault()
        send({ type: 'VALUE.REMOVE', value: selected[selected.length - 1]! })
      },
    }),

    // 清空钮是触发钮的兄弟节点（按钮不能套按钮），点按只清值、不碰开合；
    // 走 Action Control 的 field-inset ghost 档，按 has-value 显隐，与下拉、日期选择器的清空钮同一套
    getClearTriggerProps: () => normalize.button({
      ...parts['clear-trigger'].attrs,
      // 整个控件只占一个 Tab 位（触发钮）：清空钮不进 Tab 序，但仍对读屏可见；清不了就整个收起，不灰留位
      ...clearTriggerProps({
        size: prop('size') ?? 'md',
        hasValue: canClear,
        canClear,
        pressed: pressed === 'clear',
        press: press('clear', !canClear),
        label: label.clearTrigger,
        // 清空：送清空事件、通知宿主，再把焦点还给触发钮
        onClear: (event: MouseEvent) => {
          send({ type: 'VALUE.CLEAR' })
          prop('onClear')?.()
          // 键盘或程序化激活这一路没走 pointerdown，主动把焦点送回触发钮
          const doc = (event.currentTarget as HTMLElement | null)?.ownerDocument
          doc?.getElementById(ids.trigger)?.focus()
        },
      }),
    }),

    // 多选时收起：选中值在标签里念，触发钮只剩一颗显示工作色的色块；单选未选时显示的是占位提示，画淡一档
    getValueTextProps: () => normalize.element({
      ...parts['value-text'].attrs,
      ...stateAttrs(),
      'id': ids['value-text'],
      'hidden': multiple || undefined,
      'data-placeholder': dataAttr(blank),
    }),

    // 触发钮里的当前色块：面、棋盘格与描边由 Swatch 家族画，这里只投影颜色；解析不出的串不画颜色层
    getSwatchProps: () => normalize.element({
      ...parts.swatch.attrs,
      ...stateAttrs(),
      // 纯装饰：颜色已由 value-text 念出
      'aria-hidden': true,
      'data-value': blank ? undefined : value,
      'data-xh-swatch': '',
      'data-xh-swatch-size': prop('size'),
      // 未选时不画颜色层，皮肤画一道斜线表示「无」
      'data-empty': dataAttr(blank),
      'style': { '--xh-_swatch-color': !blank && colorParse(value) ? colorCss(rgba) : '' },
    }),

    getPositionerProps: () => normalize.element({
      ...parts.positioner.attrs,
      // 定位层被搬到 portal 落点，继承不到作者子树上的方向；作者没给就不写，交给落点处的继承
      'dir': prop('dir'),
      // 视觉轴在浮层这一侧再打一次：positioner 被搬到 portal 落点，继承不到根上的私有槽
      'data-size': prop('size'),
      'data-state': stateAttr,
      'data-placement': placement,
      // 锚点被滚出可视区时引擎置 hidden，样式据此收起浮层
      'data-hidden': dataAttr(position?.hidden),
      // 落位才露：皮肤基线把定位层藏着，带这个才显示。展开那几帧坐标还没算出来时就是藏的
      'data-positioned': dataAttr(overlayPositioned(position)),
      'style': {
        ...overlayFixedStyle(position),
        ...overlayAvailableSpaceVars('color-picker', position),
      },
    }),

    getContentProps: () => normalize.element({
      ...parts.content.attrs,
      ...stateAttrs(),
      // 挂载时就开着的这一段直接呈现，不播进场
      'data-instant': dataAttr(context.get('openedAtMount')),
      'id': ids.content,
      // 常驻形态是页面里的一组控件，不是对话框；浮层形态非模态：Tab 走得出去，走出去即由消解层判定是否收起
      'role': inline ? 'group' : 'dialog',
      'aria-modal': inline ? undefined : 'false',
      'aria-labelledby': prop('labelled') ? ids.label : undefined,
      'aria-label': prop('ariaLabel'),
      // 浮层形态的 tabindex 写 -1 不能省：焦点域在无可聚焦子控件时会退回聚焦容器本身；常驻形态没有焦点域
      'tabindex': inline ? undefined : -1,
      'data-placement': inline ? undefined : placement,
      'data-inline': dataAttr(inline),
      // 常驻形态没有收起这一刻：焦点离开取色面即一轮取色结束，颜色变了就记进最近使用色
      'onFocusOut': (event: FocusEvent) => {
        // 常驻形态下焦点移出了取色面：这一轮取色结束
        if (inline && !contains(event.currentTarget as HTMLElement, event.relatedTarget as Node | null))
          send({ type: 'SESSION.END' })
      },
      // Presence 保留视觉节点期间，逻辑关闭立即撤出交互与可访问树。
      'inert': !open || undefined,
      'aria-hidden': !open || undefined,
      // 收起时留在 DOM 只隐藏，不卸载作者节点
      'hidden': !open || undefined,
    }),

    getSaturationAreaProps: () => normalize.element({
      ...parts['saturation-area'].attrs,
      ...stateAttrs(),
      'data-dragging': dataAttr(areaDragging && dragTarget === 'area'),
      // 底色是当前色相的纯色，两层渐变（饱和度、明度）由皮肤盖在上面
      'style': { backgroundColor: colorHueCss(hsva.h), touchAction: 'none' },
      // 按下即跳，随后的拖动由机器的 trackPointer 接手；挂在区域而不是拇指上
      'onPointerDown': (event: PointerEvent) => {
        // 只认主键：右键弹上下文菜单、中键是自动滚动
        if (!interactive || event.button !== 0)
          return
        // 挡掉文本选中与默认聚焦
        event.preventDefault()
        send({ type: 'DRAG.START', target: 'area', point: { clientX: event.clientX, clientY: event.clientY } })
        focusThumb(event.currentTarget as HTMLElement, parts['area-thumb'].selector)
      },
    }),

    getAreaThumbProps: () => normalize.element({
      ...parts['area-thumb'].attrs,
      ...stateAttrs(),
      'role': 'slider',
      // 二维控件只报得出一个 aria-valuenow，取横轴饱和度；另一条轴写进 aria-valuetext
      'aria-valuemin': '0',
      'aria-valuemax': '100',
      'aria-valuenow': String(Math.round(hsva.s)),
      'aria-valuetext': label.areaValueText(Math.round(hsva.s), Math.round(hsva.v)),
      'aria-label': label.area,
      // div 上原生 disabled 不生效，禁用须显式写 aria-disabled 并抽掉 Tab 位；readOnly 不抽
      'aria-disabled': disabled ? 'true' : 'false',
      'tabindex': disabled ? undefined : 0,
      'data-dragging': dataAttr(areaDragging && dragTarget === 'area'),
      // 横轴是饱和度，纵轴是明度（向下变暗，取补数）
      'style': {
        insetInlineStart: colorPickerPercent(hsva.s / 100),
        insetBlockStart: colorPickerPercent(1 - hsva.v / 100),
      },
      // 方向键调饱和度与明度，Shift 大步进，Home / End 跳到横轴两端；改不动时放行给页面
      'onKeyDown': (event: KeyboardEvent) => {
        // 推不动时不吞键，放行给页面滚动
        if (!interactive)
          return
        const large = event.shiftKey
        const stepX = (direction: 1 | -1): void => send({ type: 'AREA.STEP', axis: 'x', direction, large })
        const stepY = (direction: 1 | -1): void => send({ type: 'AREA.STEP', axis: 'y', direction, large })
        runKey(event, {
          ArrowRight: () => stepX(flipHorizontal ? -1 : 1),
          ArrowLeft: () => stepX(flipHorizontal ? 1 : -1),
          ArrowUp: () => stepY(1),
          ArrowDown: () => stepY(-1),
          // 端点取横轴，与 aria-valuenow 报的是同一条轴
          Home: () => send({ type: 'AREA.TO_EDGE', axis: 'x', edge: 'min' }),
          End: () => send({ type: 'AREA.TO_EDGE', axis: 'x', edge: 'max' }),
        })
      },
    }),

    /**
     * 两条滑块的挂载点，同时充当各自的根节点：滑块 root 的属性照抄，只把 scope 与部件名换成挂载点的。
     * 挂载点之下作者摆的是 color-slider 自己的部件（control / track / thumb / label / value-text），属性从
     * hueSlider / alphaSlider 那两份 api 拿。
     */
    getHueSliderProps: () => normalize.element(mountAttrs(hueSlider.getRootProps() as Dict, {
      ...parts['hue-slider'].attrs,
      'data-channel': 'hue',
    })),

    getAlphaSliderProps: () => normalize.element(mountAttrs(alphaSlider.getRootProps() as Dict, {
      ...parts['alpha-slider'].attrs,
      'data-channel': 'alpha',
      // 透明度关掉时整条不可用：与那条滑块自己的禁用标记一致，皮肤据此压暗
      'data-disabled': dataAttr(disabled || !alpha),
    })),

    getChannelInputProps: ({ channel }: ColorPickerInputProps) => {
      const inert = inputInert(channel)
      return normalize.input({
        ...parts['channel-input'].attrs,
        ...stateAttrs(),
        'type': 'text',
        // 十六进制要打字母，数字键盘反而挡路；三个分量与透明度是纯数字
        'inputmode': channel === 'hex' ? undefined : 'numeric',
        'autocomplete': 'off',
        'autocapitalize': 'none',
        // 布尔要写成字符串：WC 侧 spread 见到 false 会把属性整个摘掉，与 Vue 侧对不上
        'spellcheck': 'false',
        'value': inputText(channel),
        'aria-label': label.input(channel),
        'aria-invalid': inputInvalid(channel) ? 'true' : 'false',
        // 单体表单控件走原生 disabled / readonly：只读仍可聚焦、可复制，只是改不动
        'disabled': inert || undefined,
        'readonly': readOnly || undefined,
        'data-channel': channel,
        'data-invalid': dataAttr(inputInvalid(channel)),
        'onInput': (event: Event) => {
          send({ type: 'INPUT.CHANGE', channel, value: (event.target as HTMLInputElement).value })
        },
        // 回车收下输入框里的字；输入法组合期间、带修饰键、按住连发都不处理
        'onKeyDown': (event: KeyboardEvent) => {
          // 回车即收下。不 preventDefault 的话，取色器落在表单里会顺手把表单提交掉
          // 组合期间的按键属于输入法候选框，组件一律不接
          if (isComposingEvent(event))
            return
          if (event.key !== 'Enter' || hasCommandModifier(event))
            return
          event.preventDefault()
          // 按住不放会连发 keydown，这是切换：重复执行会来回翻转
          if (event.repeat)
            return
          send({ type: 'INPUT.COMMIT', channel })
        },
        // 失焦同样收下，否则框里的半截字与实际值长期对不上
        'onBlur': () => send({ type: 'INPUT.COMMIT', channel }),
      })
    },

    getEyeDropperTriggerProps: () => normalize.button({
      ...parts['eye-dropper-trigger'].attrs,
      ...stateAttrs(),
      'type': 'button',
      'aria-label': label.eyeDropperTrigger,
      // 环境没有这个接口时按钮禁用
      'disabled': !panelInteractive || !eyeDropperSupported || undefined,
      'data-disabled': dataAttr(!interactive || !eyeDropperSupported),
      'data-state': picking ? 'picking' : stateAttr,
      // Space / Enter 与触屏按住投影 data-pressed，家族的按下面同时认它与指针 :active；
      // 屏幕取色一开窗口即失焦，机器在 picking 入口就撤下
      ...press('eye-dropper', !interactive || !eyeDropperSupported),
      // 点击唤起屏幕取色；改不动或环境不支持时不响应
      'onClick': () => {
        // 可操作且环境支持才发起
        if (interactive && eyeDropperSupported)
          send({ type: 'EYE_DROPPER.OPEN' })
      },
    }),

    /**
     * 预设色板的挂载点，同时充当色板的根节点：role=radiogroup、名字、roving tabindex 的兜底位与
     * 方向键处理都在它身上。挂载点之下作者摆的是 color-swatch-picker 自己的格子（item / swatch /
     * indicator / hidden-input），属性从 swatchPicker 那份 api 拿。
     */
    getSwatchPickerProps: () => normalize.element(mountAttrs(swatchPicker.getRootProps() as Dict, {
      ...parts['swatch-picker'].attrs,
    })),

    // 最近使用色的挂载点：与预设色板同一套，还没有最近使用色时收起而不是卸载，节点是作者写的
    getRecentSwatchPickerProps: () => normalize.element(mountAttrs(recentSwatchPicker.getRootProps() as Dict, {
      ...parts['recent-swatch-picker'].attrs,
      hidden: recentColors.length === 0 || undefined,
    })),

    // 「添加」：多选时把工作色收进值，浮层不收；单选时整个收起。文字由作者写
    getConfirmTriggerProps: () => normalize.button({
      ...parts['confirm-trigger'].attrs,
      'data-xh-action-control': '',
      'data-xh-action-profile': 'text',
      'data-xh-action-variant': 'solid',
      'data-xh-ink-surface': '',
      'data-xh-action-display': 'always',
      'data-xh-action-size': 'sm',
      'type': 'button',
      'hidden': !multiple || undefined,
      // 已经选过、选满了或改不动时按不下去，原生 disabled 一并退出 Tab 序列
      'disabled': !(panelInteractive && addable) || undefined,
      'data-disabled': dataAttr(!canAdd),
      // 点击「添加」：工作色可添加时收进选中值
      'onClick': () => {
        // 不可添加（已选过、选满了或改不动）：不响应
        if (canAdd)
          send({ type: 'VALUE.ADD' })
      },
    }),

    // 表单影子写成视觉隐藏的文本输入而不是 type=hidden：hidden 不参与约束校验，required 拦不住空值提交
    getHiddenInputProps: input => normalize.input({
      ...parts['hidden-input'].attrs,
      'data-xh-visually-hidden': '',
      // type 先于 value 写入：改 type 会重置输入的值
      'type': 'text',
      // name 缺省即不产出该属性，此时这份输入不参与提交
      'name': prop('name'),
      // 多选时一个选中值一份同名输入；没选时是空串，required 据此拦下
      'value': input ? input.value : (values[0] ?? ''),
      'required': required || undefined,
      // 禁用的控件不该提交出值。只读照常提交
      'disabled': nativeDisabled || undefined,
      // 只读随 prop 走，恒真会让 required 不生效
      'readonly': readOnly || undefined,
      'tabindex': -1,
      'aria-hidden': true,
      'style': VISUALLY_HIDDEN_STYLE,
    }),
  }
}
