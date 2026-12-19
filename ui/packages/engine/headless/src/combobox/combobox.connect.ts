/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { NormalizeProps, PropTypes, Service } from '@xihan-ui/core'
import type { ComboboxApi, ComboboxInputEl, ComboboxInputProps, ComboboxItemProps, ComboboxSchema } from './combobox.types'
import { contains, dataAttr, hasCommandModifier, isComposingEvent, isItemDisabled, ITEM_VALUE_ATTR, itemValue, mergeProps, VISUALLY_HIDDEN_STYLE } from '@xihan-ui/core'
import { COMBOBOX_EN_US } from '../locale/en-US'
import { createListPickerFrame } from '../shared/collection/list-picker-frame'
import { connectSelectionTags } from '../shared/collection/selection-tags'
import { decodeMetas, decodeValues, keyedGetters, valueCodecOf } from '../shared/collection/value-codec'
import { virtualCollectionAria } from '../shared/collection/virtual-collection'
import { clearTriggerProps } from '../shared/dom/clear-trigger'
import { disabledByFieldset } from '../shared/dom/fieldset-disabled'
import { hiddenInputProps } from '../shared/dom/hidden-input'
import { pointerAtRest } from '../shared/dom/pointer-rest'
import { overlayAnchorWidthVar, overlayAvailableSpaceVars, overlayFixedStyle, overlayPositioned } from '../shared/overlay/overlay'
import { resolveTranslations } from '../shared/translations'
import { comboboxAnatomy, comboboxItemQuery, comboboxItemText } from './combobox.anatomy'
import { comboboxFilterQuery, filterComboboxNodes } from './combobox.filter'
import { COMBOBOX_DEFAULT_PLACEMENT } from './combobox.machine'

const parts = comboboxAnatomy.build()

// 指针亲手点亮过的条目：pointerleave 只收自己点的漆，键盘/打字建立的高亮被指针路过不受影响
const pointerHot = new WeakSet<Element>()

/**
 * 输入宿主是不是多行。
 *
 * textarea 的允许角色只有它自带的 textbox，写 role="combobox" 是文档一致性违规；
 * 而 aria-expanded 不在 textbox 的支持属性里。所以多行宿主上 type / role / aria-expanded
 * 三条一并缺席，「有候选浮层」改由 aria-haspopup、aria-controls、aria-autocomplete
 * 与 aria-activedescendant 表达——这四条 textbox 都支持。
 */
function isMultilineHost(input: ComboboxInputProps): boolean {
  return (input.as ?? 'input') === 'textarea'
}

/**
 * 值边界之外的那一层：作者的值在这里解回原值、收进来的值编成键，里面的 connectComboboxKeys 只认键。
 * V 是作者那一侧的值类型，由根组件按 value / collection 推断后交下来。
 */
export function connectCombobox<T extends PropTypes, V = string>(
  service: Service<ComboboxSchema>,
  normalize: NormalizeProps<T>,
): ComboboxApi<T, V> {
  const api = connectComboboxKeys(service, normalize)
  const codec = valueCodecOf(service.scope)
  return {
    ...api,
    collection: decodeMetas(codec, api.collection),
    value: decodeValues(codec, api.value),
    tags: decodeMetas(codec, api.tags),
    highlightedValue: api.highlightedValue == null ? null : codec.value(api.highlightedValue),
    isSelected: value => api.isSelected(codec.key(value)),
    setValue: next => api.setValue(next.map(codec.key)),
    deselect: value => api.deselect(codec.key(value)),
    // 收值的 getter 按名单换成先编码的版本
    ...keyedGetters(codec, api, ['getTagProps', 'getItemDeleteTriggerProps', 'getItemProps', 'getItemPrefixProps', 'getItemTextProps', 'getItemDescriptionProps', 'getItemSuffixProps', 'getItemIndicatorProps']),
  } as ComboboxApi<T, V>
}

/** 键层的组合框 api：读机器当下的状态与候选，造出各部件属性与交互处理函数；值在这里都是键，解回原值由外层 connectCombobox 做。 */
function connectComboboxKeys<T extends PropTypes>(
  service: Service<ComboboxSchema>,
  normalize: NormalizeProps<T>,
): ComboboxApi<T> {
  const { prop, send, context, refs, scope } = service
  const translations = resolveTranslations(COMBOBOX_EN_US, prop('translations'))
  const ids = scope.ids('combobox', 'label', 'input', 'content')

  const inputValue = context.get('inputValue')

  // 候选按值查文字与禁用用全集（已选项常常不在当下候选里）；api.collection、位置与条数用筛过的那份，与机器经同一个函数算
  const nodes = prop('collection')
  const visible = nodes ? filterComboboxNodes(nodes, comboboxFilterQuery(inputValue, context.get('filterQuery')), prop('filter')) : []

  /** 移高亮。焦点不动，但列表要跟着滚，否则长列表里高亮会跑出可视区。 */
  const highlightEl = (el: HTMLElement | null): void => {
    const next = itemValue(el)
    // 元素不是候选（取不到值标记）：不移高亮
    if (next == null)
      return
    send({ type: 'ITEM.HIGHLIGHT', value: next })
    el?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
  }

  const frame = createListPickerFrame(service, {
    component: 'Combobox',
    scopeName: comboboxAnatomy.name,
    itemQuery: comboboxItemQuery,
    defaultPlacement: COMBOBOX_DEFAULT_PLACEMENT,
    visible,
    highlightEl,
    revealIndex: (virtualizer, index) => virtualizer.scrollToIndex(index, { align: 'auto' }),
  })
  const { open, stateAttr, placement, position, multiple, value, disabled, readOnly, variant, loading, invalid } = frame
  // 只因原生 fieldset 而禁用时，里面的原生控件已由浏览器停用，不另写 disabled
  const nativeDisabled = disabled && !disabledByFieldset(prop)
  const { collection, metaOf, indexOf, virtualizer, maxSelected, blockedByLimit, itemDisabled, itemTone } = frame
  const { pressedPart, pressedValue, press, highlightedItem, highlightBy, groupLabelId } = frame
  // 高亮不承载焦点，只经 aria-activedescendant 上报；收起时为 null
  const { highlighted } = frame
  // 只读与禁用都不改值也不展开；两者的区别只在输入框可不可聚焦、文字能不能选
  const { interactive } = frame

  // 给了 collection 就当场按数据算，首帧即准；选中项已被宿主筛出候选时退回机器算好的那一份
  const onlySelected = value.length === 1 ? value[0] : undefined
  const valueText = nodes && onlySelected != null
    ? metaOf.get(onlySelected)?.label ?? context.get('valueText')
    : context.get('valueText')
  const itemCount = context.get('itemCount')
  const required = !!prop('required')
  const inputBehavior = prop('inputBehavior') ?? 'none'
  // itemCount 为 null 表示还没结算过，此时不判空，否则空态会闪一下
  const empty = open && itemCount === 0
  const canClear = interactive && (inputValue !== '' || value.length > 0)

  const isSelected = (v: string): boolean => value.includes(v)

  // 多选的已选项在盒里、输入框之前排成标签：套的是库里的 tag，截断与 +N 的做法与 Select 同一套。
  // 文字先按当前候选取，已被宿主筛出候选的退回机器记下的那份，都没有就用值本身。
  // 删除钮摘值后把焦点送回输入框：按下时已拦掉夺焦，这一步兜住程序化点击
  const valueLabels = context.get('valueLabels')
  const selectionTags = connectSelectionTags({
    entries: multiple ? value.map(v => ({ key: v, label: metaOf.get(v)?.label ?? valueLabels[v] ?? v })) : [],
    maxTagCount: prop('maxTagCount'),
    overflowTag: translations.overflowTag,
    deleteItem: translations.deleteItem,
    variant,
    tone: prop('tone'),
    size: prop('size'),
    disabled,
    disabledByFieldset: disabledByFieldset(prop),
    readOnly,
    onDelete: (v) => {
      frame.deselect(v)
      refs.get('getInputEl')()?.focus()
    },
  }, normalize)
  const tags = selectionTags.visible.map(tag => ({ value: tag.key, key: tag.key, label: tag.label }))
  const { overflowCount, overflowText } = selectionTags

  /** 条目 id。aria-activedescendant 只认单个 IDREF，值里带空格会把它劈成两截，所以先编码再拼。 */
  const itemId = (v: string): string => scope.partId(comboboxAnatomy.name, `item:${encodeURIComponent(v)}`)

  // item / item-text / item-indicator 共用同一份状态标记，样式层各处一致
  const itemStateAttrs = (item: ComboboxItemProps): Record<string, string | undefined> => ({
    'data-state': isSelected(item.value) ? 'checked' : 'unchecked',
    'data-disabled': dataAttr(itemDisabled(item)),
    // 高亮与选中互相独立：可以高亮着一个未选中的候选
    'data-highlighted': dataAttr(highlighted === item.value),
  })

  // 焦点恒在输入框，候选自己收不到按键：Enter 在输入框里按住时，由输入框替高亮候选进按压通道；
  // 松开按 context 里记着的那一条，高亮在按住期间挪走也松得掉
  const pressHighlighted = (): void => {
    // 没有高亮，或高亮候选已在按压中（按键重复）：不重复进入
    if (highlighted == null || context.get('pressedPart') === 'item')
      return
    // 虚拟列表下候选未必在 DOM 里：禁用与选满限制按数据判
    if (virtualizer) {
      send({ type: 'PRESS.START', part: 'item', value: highlighted, disabled: (metaOf.get(highlighted)?.disabled ?? true) || blockedByLimit(highlighted) })
      return
    }
    const el = highlightedItem()
    send({ type: 'PRESS.START', part: 'item', value: highlighted, disabled: !el || isItemDisabled(el) })
  }
  // 松开 Enter 或失焦时调用：按 context 里记着的候选松开，高亮已挪走也松得掉
  const releaseHighlighted = (): void => {
    const value = context.get('pressedValue')
    // 按着的是候选才松；按钮上的按压归按钮自己松
    if (context.get('pressedPart') === 'item' && value != null)
      send({ type: 'PRESS.END', part: 'item', value })
  }

  /** 确认键：认高亮所在的候选，自报禁用的不认。返回是否真提交了。 */
  const commitHighlighted = (): boolean => {
    // 没有高亮可确认
    if (highlighted == null)
      return false
    // 虚拟列表：候选未必在 DOM 里，直接按数据确认；禁用或选满限制拦下的不认
    if (virtualizer) {
      const meta = metaOf.get(highlighted)
      // 条目元信息查不到、自己禁用或被选满限制拦下：不提交
      if (!meta || meta.disabled || blockedByLimit(highlighted))
        return false
      send({ type: 'ITEM.SELECT', value: highlighted, label: meta.label })
      return true
    }
    const el = highlightedItem()
    // 高亮候选已不在 DOM 里或自己禁用：不提交
    if (!el || isItemDisabled(el))
      return false
    // 文本在事件这一刻取好带给机器，选中后条目可能立刻被过滤掉
    send({ type: 'ITEM.SELECT', value: highlighted, label: comboboxItemText(el) })
    return true
  }

  /** 焦点恒在输入框：按钮上的交互结束后要把它送回去。 */
  const focusInput = (): void => refs.get('getInputEl')()?.focus()

  /** 按钮上的指针按下一律拦掉：不拦，浏览器会把焦点从输入框挪走，aria-activedescendant 就断了。 */
  const keepFocus = (event: PointerEvent): void => {
    // 只拦主键（左键、触屏）的按下
    if (event.button === 0)
      event.preventDefault()
  }

  return {
    open,
    translations,
    collection,
    // 挂卸只管 content 里的候选：positioner、content 与两个占位常驻，aria-controls 始终指得到它
    isContentMounted: frame.isContentMounted,
    value,
    valueKeys: value,
    inputValue,
    valueText,
    highlightedValue: highlighted,
    multiple,
    disabled,
    readOnly,
    invalid,
    required,
    empty,
    canClear,
    tags,
    overflowCount,
    maxSelected,
    overflowText,
    isSelected,
    setOpen: frame.setOpen,
    setValue: next => send({ type: 'VALUE.SET', value: next }),
    setInputValue: next => send({ type: 'INPUT.SET', value: next }),
    clear: frame.clear,
    deselect: frame.deselect,

    // 三个视觉轴打在根与 positioner 上：输入行与候选各从就近的那一处继承私有槽，其余子部件不重复标注
    getRootProps: () => normalize.element({
      ...parts.root.attrs,
      'data-state': stateAttr,
      'data-variant': variant,
      'data-tone': prop('tone'),
      'data-size': prop('size'),
      'data-disabled': dataAttr(disabled),
      'data-readonly': dataAttr(readOnly),
      'data-invalid': dataAttr(invalid),
      'data-loading': dataAttr(loading),
      'data-required': dataAttr(required),
    }),

    getLabelProps: () => normalize.label({
      ...parts.label.attrs,
      'id': ids.label,
      // for 须指向真正的 input，指到外层包裹会丢掉名字与聚焦
      'for': ids.input,
      'data-disabled': dataAttr(disabled),
      'data-required': dataAttr(required),
    }),

    // 定位锚点取整个输入行，浮层因此与输入框对齐。
    // control 是唯一的视觉盒：描边、底色、聚焦环由 Field Chrome 家族画在它身上，
    // 三个状态属性供家族按禁用 / 只读 / 校验切换盒观感；size 缺省 md，variant 与 root 同源
    getControlProps: () => normalize.element({
      ...parts.control.attrs,
      // 字段盒是清空钮显隐的宿主：可悬停的精细指针下，指针落在盒上或盒里有焦点时清空钮才显出
      'data-xh-action-owner': '',
      'data-xh-field-chrome': '',
      'data-xh-field-size': prop('size') ?? 'md',
      'data-variant': variant,
      'data-state': stateAttr,
      'data-disabled': dataAttr(disabled),
      'data-readonly': dataAttr(readOnly),
      'data-invalid': dataAttr(invalid),
    }),

    // 标签行：盒里、输入框之前；单选的选中项文字在输入框里，行不露面；多选无选中时同样收起。
    // 行怎么排、标签怎么进出归标签行家族配方
    getTagListProps: () => normalize.element({
      ...parts['tag-list'].attrs,
      'data-xh-tag-list': '',
      // 列表动效接上之前，首帧的标签直接呈现
      'data-instant': dataAttr(!context.get('tagListTracked')),
      'hidden': !multiple || value.length === 0 || undefined,
      'data-disabled': dataAttr(disabled),
    }),

    // 标签本体就是 tag 的 root（data-scope="tag"），只多一个 data-value 记它代表哪个选中值
    getTagProps: ({ value: v }) => ({
      ...selectionTags.tag(v).getRootProps() as Record<string, unknown>,
      'data-value': v,
    }) as T['element'],

    // 折起来的那些合成一枚：也是 tag 的 root，data-count 记折了几枚；没有折起的就整个收起，不留空位
    getOverflowTagProps: () => ({
      ...selectionTags.overflow.getRootProps() as Record<string, unknown>,
      'data-count': String(overflowCount),
    }) as T['element'],

    // 两种标签的文字都落在 tag 的 label 上，截断规则挂在那一层
    getTagLabelProps: () => selectionTags.overflow.getLabelProps(),

    // 删除钮就是所在标签那份 tag 的 close-trigger：可及名、禁用与点按都由 tag 给。
    // 不占 Tab 位：整个组合框只占输入框一个停靠点，键盘用退格删掉最后一个；按下不夺焦，焦点留在输入框
    getItemDeleteTriggerProps: ({ value: v }) => mergeProps<T['button']>(
      selectionTags.tag(v).getCloseTriggerProps(),
      normalize.button({
        tabindex: -1,
        onPointerDown: keepFocus,
      }),
    ),

    getInputProps: (input = {}) => normalize.input({
      ...parts.input.attrs,
      'id': ids.input,
      // textarea 没有 type 属性
      'type': isMultilineHost(input) ? undefined : 'text',
      // 焦点自始至终在这里：列表展开也不交出去，高亮改由 aria-activedescendant 报给读屏。
      // textarea 不写这个角色：它的允许角色只有 textbox，组合框语义改由下面几条属性表达
      'role': isMultilineHost(input) ? undefined : 'combobox',
      // 关掉浏览器自带的历史补全，它会盖在候选列表上
      'autocomplete': 'off',
      'autocapitalize': 'none',
      'placeholder': prop('placeholder'),
      'value': inputValue,
      'disabled': nativeDisabled || undefined,
      'readonly': readOnly || undefined,
      // 作者把 label 换成非 <label> 元素时 for 会失效，这条兜住名字
      'aria-labelledby': prop('labelled') ? ids.label : undefined,
      'aria-label': prop('ariaLabel'),
      'aria-haspopup': 'listbox',
      // aria-expanded 不在 textbox 的支持属性里，多行宿主上整条缺席
      'aria-expanded': isMultilineHost(input) ? undefined : (open ? 'true' : 'false'),
      'aria-controls': ids.content,
      // list = 候选以列表形式给出；both = 还额外做了内联补全
      'aria-autocomplete': inputBehavior === 'autocomplete' ? 'both' : 'list',
      // 收起态没有高亮可指，属性整个缺席（aria-activedescendant 没有"假值"写法）
      'aria-activedescendant': open && highlighted != null ? itemId(highlighted) : undefined,
      'aria-invalid': invalid ? 'true' : 'false',
      'aria-required': required ? 'true' : 'false',
      // 盒内的原生输入：家族按这一条重置它的边框 / 底 / 内距，并按布局值排单行或多行
      // （皮肤只认 data-*、不认标签名，多行宿主靠布局值认出来）
      'data-xh-field-input': '',
      'data-xh-field-layout': isMultilineHost(input) ? 'textarea' : 'single-line',
      'data-state': stateAttr,
      'data-disabled': dataAttr(disabled),
      'data-readonly': dataAttr(readOnly),
      'data-invalid': dataAttr(invalid),
      'onInput': (event: Event) => {
        const el = event.target as ComboboxInputEl
        // 删字标记必须在这里判：机器里 setInputValue 已落下新值，那时比不出方向
        send({ type: 'INPUT.CHANGE', value: el.value, deleting: el.value.length < inputValue.length })
      },
      // 点输入框：配置了 openOnClick 且可操作时展开，高亮落在选中项上
      'onClick': () => {
        if (interactive && !open && (prop('openOnClick') ?? false))
          send({ type: 'OPEN', focus: 'selected' })
      },
      // 失焦：先松开按住的候选，焦点真的离开整个组件才通知机器收起
      'onBlur': (event: FocusEvent) => {
        // 焦点走了就没有「按住」可言：不会再来 keyup
        releaseHighlighted()
        const input = event.currentTarget as HTMLElement
        const root = input.closest<HTMLElement>(parts.root.selector)
        // 焦点还在组件内部（点了触发按钮之类）不算离场
        if (root && contains(root, event.relatedTarget as Node | null))
          return
        send({ type: 'INPUT.BLUR' })
      },
      // 键盘：Alt+↓ / Alt+↑ 展开收起，↑↓ Home End 移高亮，Enter 确认，Tab 收起并放行，Escape 交消解层，多选下退格删最后一项
      'onKeyDown': (event: KeyboardEvent) => {
        // 禁用或只读：键盘一律不接
        if (!interactive)
          return
        // 组合期间的按键属于输入法候选框，组件一律不接
        if (isComposingEvent(event))
          return
        const key = event.key

        // 带修饰键的组合归浏览器与读屏，只截 APG 指派给组合框的两条 Alt 组合
        if (hasCommandModifier(event)) {
          // 只处理 Alt 加方向键；Ctrl / Meta 参与的组合放行给浏览器
          if (!event.altKey || event.ctrlKey || event.metaKey)
            return
          // Alt+↓：收起态展开，不预选高亮
          if (key === 'ArrowDown' && !open) {
            event.preventDefault()
            send({ type: 'OPEN', focus: 'none' })
            return
          }
          // Alt+↑：展开态收起
          if (key === 'ArrowUp' && open) {
            event.preventDefault()
            send({ type: 'CLOSE', src: 'close-trigger' })
          }
          return
        }

        // ↓：展开态高亮移到下一条，收起态展开并停在第一条
        if (key === 'ArrowDown') {
          event.preventDefault()
          if (open)
            highlightBy('next')
          else
            send({ type: 'OPEN', focus: 'first' })
          return
        }
        // ↑：展开态高亮移到上一条，收起态展开并停在最后一条
        if (key === 'ArrowUp') {
          event.preventDefault()
          if (open)
            highlightBy('prev')
          else
            send({ type: 'OPEN', focus: 'last' })
          return
        }
        // 收起态的 Home/End 是光标跳行首行尾，不能吞
        if (open && (key === 'Home' || key === 'End')) {
          event.preventDefault()
          highlightBy(key === 'Home' ? 'first' : 'last')
          return
        }
        if (key === 'Enter') {
          // 收起态放行，Enter 在表单里是提交
          if (!open)
            return
          event.preventDefault()
          // 按住不放会连发 keydown，这是切换：重复执行会来回翻转
          if (event.repeat)
            return
          // 按住期间高亮候选投影 data-pressed；单选选中即收起，候选随浮层藏起时由机器松开
          pressHighlighted()
          // 有高亮候选就确认它，被禁用或选满限制拦下的不认，落到下面的分支
          if (commitHighlighted())
            return
          // 没有高亮：允许自定义值就把输入串收成值，否则只收起
          send(prop('allowCustomValue') ? { type: 'VALUE.COMMIT' } : { type: 'CLOSE', src: 'close-trigger' })
          return
        }
        if (key === 'Tab') {
          // 不拦：焦点要按 Tab 序列自然离开，列表让开即可
          if (open)
            send({ type: 'CLOSE', src: 'tab' })
          return
        }
        if (key === 'Escape') {
          // 收起态放行给浏览器
          if (!open)
            return
          // 收起由消解层收口；这里只拦掉浏览器把输入框回滚成默认值的行为
          event.preventDefault()
          return
        }
        if (key === 'Backspace') {
          // 多选且输入串已空时，退格改删最后一个已选项
          if (!multiple || inputValue !== '' || value.length === 0)
            return
          event.preventDefault()
          send({ type: 'VALUE.SET', value: value.slice(0, -1) })
        }
      },
      // 松开 Enter：结束高亮候选的按压投影
      'onKeyUp': (event: KeyboardEvent) => {
        if (event.key === 'Enter')
          releaseHighlighted()
      },
    }),

    // 展开钮走 Action Control 的 field-inset ghost 档：字段底是 canvas，透明 → 悬停 100 → 按下 200；
    // 常驻在场，有值时由皮肤按「清空钮在场」收起
    getTriggerProps: () => {
      const handlers = press('trigger')
      return normalize.button({
        ...parts.trigger.attrs,
        'data-xh-glyph': '',
        'data-xh-action-control': '',
        'data-xh-action-profile': 'field-inset',
        'data-xh-action-variant': 'ghost',
        'data-xh-action-display': 'always',
        'data-xh-action-size': prop('size') ?? 'md',
        // Space / Enter 与触屏按住投影 data-pressed，家族的按下面同时认它与指针 :active
        'data-pressed': dataAttr(pressedPart === 'trigger'),
        'type': 'button',
        // 整个组合框只占一个 Tab 位（输入框），按钮退出 Tab 序列
        'tabindex': -1,
        // 单体控件用原生 disabled（与候选条目的 aria-disabled 相反）
        // 原生 disabled 不算只因原生 fieldset 的那份禁用
        'disabled': (nativeDisabled || readOnly) || undefined,
        // 钮里只有一枚箭头，名字只能从这里给；展开与否由输入框的 aria-expanded 说，名字不跟着变
        'aria-label': translations.trigger,
        'aria-controls': ids.content,
        'data-state': stateAttr,
        'data-disabled': dataAttr(!interactive),
        // 按下不夺焦，触屏按下仍要进按压通道
        'onPointerDown': (event: PointerEvent) => {
          keepFocus(event)
          handlers.onPointerDown(event)
        },
        'onPointerUp': handlers.onPointerUp,
        'onPointerCancel': handlers.onPointerCancel,
        'onKeyDown': handlers.onKeyDown,
        'onKeyUp': handlers.onKeyUp,
        'onBlur': handlers.onBlur,
        // 点展开钮：可操作时切换开合，落点停在选中项上
        'onClick': () => {
          if (!interactive)
            return
          send({ type: 'TOGGLE', focus: 'selected' })
          // pointerdown 已拦掉默认聚焦，键盘激活这一路则要主动把焦点送回输入框
          focusInput()
        },
      })
    },

    // 清空钮同走 field-inset ghost 档，按 has-value 显隐
    getClearTriggerProps: () => {
      const handlers = press('clear-trigger')
      return normalize.button({
        ...parts['clear-trigger'].attrs,
        // 键盘用户走退格与 Escape；按下不夺焦，焦点留在输入框，aria-activedescendant 才不断
        ...clearTriggerProps({
          size: prop('size') ?? 'md',
          hasValue: canClear,
          canClear,
          pressed: pressedPart === 'clear-trigger',
          press: handlers,
          label: translations.clearTrigger,
          // 点清空钮：清空值与输入串，单独通知 onClear，并把焦点还给输入框
          onClear: () => {
            send({ type: 'VALUE.CLEAR' })
            // 按清空钮这一下单独通知：调用方常要在清空后重新查询，只看值变化分不出是清空还是删光了字
            prop('onClear')?.()
            refs.get('getInputEl')()?.focus()
          },
        }),
      })
    },

    getPositionerProps: () => normalize.element({
      ...parts.positioner.attrs,
      // 定位层被搬到 portal 落点，继承不到作者子树上的方向；作者没给就不写，交给落点处的继承
      'dir': prop('dir'),
      // 视觉轴在浮层这一侧再打一次：positioner 被搬到 portal 落点，继承不到根上的私有槽
      'data-variant': variant,
      'data-tone': prop('tone'),
      'data-size': prop('size'),
      'data-state': stateAttr,
      'data-placement': placement,
      // 锚点被滚出可视区时引擎置 hidden，样式据此收起浮层
      'data-hidden': dataAttr(position?.hidden),
      // 落位才露：皮肤基线把定位层藏着，带这个才显示。展开那几帧坐标还没算出来时就是藏的
      'data-positioned': dataAttr(overlayPositioned(position)),
      'style': {
        ...overlayFixedStyle(position),
        // content 继承这个高度上限，超出的条目在浮层内部滚
        ...overlayAvailableSpaceVars('combobox', position),
        // content 继承这个宽度下界，浮层至少与输入框同宽
        ...overlayAnchorWidthVar('combobox', position?.anchorWidth),
      },
    }),

    getContentProps: () => normalize.element({
      ...parts.content.attrs,
      // 锚定瞬态浮层的内容面：皮肤按材质家族配方画 frosted 四件套与 1px 顶光
      'data-xh-material': 'frosted',
      'id': ids.content,
      'role': 'listbox',
      'aria-labelledby': prop('labelled') ? ids.label : undefined,
      'aria-label': prop('ariaLabel'),
      // 单选也显式写 'false'，不省略
      'aria-multiselectable': multiple ? 'true' : 'false',
      // 取数在途的播报归列表本体：两个相位占位自己不带这一位
      'aria-busy': loading ? 'true' : undefined,
      // tabindex 写 -1 不能省：可滚动容器会被某些浏览器自动塞进 Tab 序列
      'tabindex': -1,
      'data-state': stateAttr,
      // 挂载时就开着的这一段直接呈现，不播进场
      'data-instant': dataAttr(context.get('openedAtMount')),
      'data-placement': placement,
      // Presence 保留视觉节点期间，逻辑关闭立即撤出交互与可访问树。
      'inert': !open || undefined,
      'aria-hidden': !open || undefined,
      // 收起时留在 DOM 只隐藏，不卸载作者节点
      'hidden': !open || undefined,
      'onPointerDown': (event: PointerEvent) => {
        // 不拦的话按下候选会让输入框失焦、列表随即收起；在冒泡途中拦同样有效
        event.preventDefault()
      },
    }),

    getGroupProps: group => normalize.element({
      ...parts.group.attrs,
      'role': 'group',
      // 分组标题不是候选，只能靠 aria-labelledby 挂上来
      'aria-labelledby': groupLabelId(group.value),
    }),

    getGroupLabelProps: group => normalize.element({
      ...parts['group-label'].attrs,
      id: groupLabelId(group.value),
    }),

    // 候选行走 Collection Item 的 overlay 语境：悬停 / 高亮 100、按下 200 由家族给，
    // 选中只留行尾对号（透明底、正文常规字重）
    getItemProps: (item) => {
      const handlers = press('item', item.value, itemDisabled(item))
      return normalize.element({
        ...parts.item.attrs,
        ...itemStateAttrs(item),
        'data-xh-collection-item': '',
        'data-xh-collection-size': prop('size') ?? 'md',
        'data-xh-collection-context': 'overlay',
        // 该条自身的性质；家族据此换字与悬停 / 按下的面，禁用与选中压过它
        'data-tone': itemTone(item),
        // 导航与选中都以此为候选身份
        [ITEM_VALUE_ATTR]: item.value,
        ...virtualCollectionAria(indexOf.get(item.value), collection.length),
        // aria-activedescendant 要指得到它，所以每个候选都得有个稳定 id
        'id': itemId(item.value),
        'role': 'option',
        // listbox 的选中语义是 aria-selected；未选中也显式写 'false'
        'aria-selected': isSelected(item.value) ? 'true' : 'false',
        // 集合条目一律 aria-disabled，原生 disabled 不派发 click，点击就走不到守卫里
        'aria-disabled': itemDisabled(item) ? 'true' : 'false',
        // 触屏按住投影 data-pressed，家族的按下面同时认它与指针 :active；
        // 键盘那一路由输入框代发（Enter 按住时高亮候选投影同一个属性），候选自己收不到按键
        'data-pressed': dataAttr(pressedPart === 'item' && pressedValue === item.value),
        // 不给 tabindex：焦点恒在输入框
        'onPointerDown': handlers.onPointerDown,
        'onPointerUp': handlers.onPointerUp,
        'onPointerCancel': handlers.onPointerCancel,
        // 点候选：不可操作或候选禁用时不响应，否则选中，并把候选文字在这一刻带给机器
        'onClick': (event: MouseEvent) => {
          // 候选常挂在文档里（只是随 content 一起 hidden），程序化点击照样送得到，守卫必须写在这儿
          if (!interactive || itemDisabled(item))
            return
          send({ type: 'ITEM.SELECT', value: item.value, label: comboboxItemText(event.currentTarget as HTMLElement) })
        },
        // 指针划过即高亮：不同步的话，鼠标停在 A 上、回车却提交了键盘高亮的 B
        'onPointerMove': (event: PointerEvent) => {
          // 指针划过一个可操作、尚未高亮的候选：登记为指针造成的高亮，并移过去；鼠标其实没动（键盘把列表滚走了）的不算
          if (interactive && !itemDisabled(item) && highlighted !== item.value && !pointerAtRest(event)) {
            pointerHot.add(event.currentTarget as Element)
            send({ type: 'ITEM.HIGHLIGHT', value: item.value })
          }
        },
        // 指针离开候选浮层：收掉高亮，hover 不留漆。
        // 判据是「还在不在 content 里」——条目之间有间距时，指针落在缝上，relatedTarget 是 content 本身。
        // 触摸 tap 序列里的 leave 不作数；打字建立的高亮被指针路过不受影响
        'onPointerLeave': (event: PointerEvent) => {
          const el = event.currentTarget as HTMLElement
          // 触屏序列，或这一条的高亮不是指针造成的：不收
          if (event.pointerType === 'touch' || !pointerHot.delete(el))
            return
          // 控件已不可操作，或高亮已不在这一条：不收
          if (!interactive || highlighted !== item.value)
            return
          // 指针只是挪到列表内别处（条目之间的缝或别的候选）：保留高亮
          if (contains(el.closest<HTMLElement>(parts.content.selector), event.relatedTarget as Node | null))
            return
          send({ type: 'HIGHLIGHT.CLEAR' })
        },
      })
    },

    // 行首那一格：内容由作者给（图标、色块、头像）。纯装饰，可及名由条目文字承担
    getItemPrefixProps: item => normalize.element({
      ...parts['item-prefix'].attrs,
      ...itemStateAttrs(item),
      'data-xh-collection-slot': 'prefix',
      'aria-hidden': true,
    }),

    // 行尾那一格：内容同样由作者给（计数、徽标）。家族只管落位，不规定字号与颜色
    getItemSuffixProps: item => normalize.element({
      ...parts['item-suffix'].attrs,
      ...itemStateAttrs(item),
      'data-xh-collection-slot': 'suffix',
    }),

    getItemTextProps: item => normalize.element({
      ...parts['item-text'].attrs,
      ...itemStateAttrs(item),
      'data-xh-collection-slot': 'text',
    }),

    // 条目的第 2 行：跨 text 槽、走 muted 档，不跟语气
    getItemDescriptionProps: item => normalize.element({
      ...parts['item-description'].attrs,
      ...itemStateAttrs(item),
      'data-xh-collection-slot': 'description',
    }),

    // 对号落在家族网格的 indicator 列，显隐由家族按 item 的 aria-selected / data-state=checked 给
    getItemIndicatorProps: item => normalize.element({
      ...parts['item-indicator'].attrs,
      'data-xh-glyph': '',
      ...itemStateAttrs(item),
      'data-xh-collection-slot': 'indicator',
      'aria-hidden': true,
    }),

    getEmptyProps: () => normalize.element({
      ...parts.empty.attrs,
      // 占位态家族配方按它画排版、淡入与 [hidden]（与在途、错误占位同一副）
      'data-xh-placeholder': 'empty',
      // 空态节点必须待在 role=listbox 之外（列表里只允许 option 与 group），放 positioner 里当 content 的兄弟；
      // role=status 自带 polite 活区
      'role': 'status',
      'data-state': stateAttr,
      // 取数在途时让位给在途占位，两者不同屏
      'hidden': !empty || loading || undefined,
    }),

    // 在途占位：与空态占位同一个位置、同一副观感，两者不同屏。
    // 展开着才顶上来：收起时整块浮层都不在场
    getLoadingProps: () => normalize.element({
      ...parts.loading.attrs,
      'data-xh-placeholder': 'loading',
      // 首次加载的那枚环由加载环配方画，随 data-loading 淡入淡出
      'data-xh-loading-ring': '',
      'data-loading': dataAttr(loading),
      'role': 'status',
      'data-state': stateAttr,
      // 已有候选时列表原样留着，只由 aria-busy 报后台刷新；零候选才用状态文字占据表面。
      // itemCount 尚未结算时不抢跑，避免首帧把真实候选盖住。
      'hidden': !(open && loading && itemCount === 0) || undefined,
    }),

    getHiddenInputProps: input => input
      ? normalize.input({
          ...parts['hidden-input'].attrs,
          ...hiddenInputProps({
            name: prop('name'),
            // 每个选中值对应一个同名原生控件，值内的逗号保持原样。
            value: input.value,
            disabled: nativeDisabled,
            form: prop('form'),
          }),
        })
      // 空值占位：hidden 不参与约束校验，写成视觉隐藏的文本输入，required 才拦得住
      : normalize.input({
          'type': 'text',
          ...parts['hidden-input'].attrs,
          'name': prop('name'),
          'form': prop('form'),
          'value': '',
          'required': required || undefined,
          'disabled': nativeDisabled || undefined,
          'tabindex': -1,
          'aria-hidden': true,
          'style': VISUALLY_HIDDEN_STYLE,
        }),
  }
}
