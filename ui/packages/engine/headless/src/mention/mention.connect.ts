/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { NavIntent, NormalizeProps, PressHandlers, PropTypes, Service } from '@xihan-ui/core'
import type { MentionApi, MentionInputEl, MentionInputProps, MentionItemProps, MentionNodeMeta, MentionSchema } from './mention.types'
import { contains, createPressTracker, dataAttr, hasCommandModifier, isComposingEvent, isItemDisabled, ITEM_VALUE_ATTR, itemValue, navigateItems, queryItems } from '@xihan-ui/core'
import { MENTION_EN_US } from '../locale/en-US'
import { disabledByFieldset } from '../shared/dom/fieldset-disabled'
import { pointerAtRest } from '../shared/dom/pointer-rest'
import { overlayAvailableSpaceVars, overlayFixedStyle, overlayPositioned } from '../shared/overlay/overlay'
import { resolveTranslations } from '../shared/translations'
import { mentionAnatomy, mentionItemQuery, mentionItemText } from './mention.anatomy'
import { MENTION_DEFAULT_PLACEMENT } from './mention.machine'
import { remapMentionRanges } from './mention.trigger'

const parts = mentionAnatomy.build()

/** 只有这些键单纯挪光标；正文与它们无关，重算触发才有意义。 */
const CARET_KEYS = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'])

/**
 * 输入宿主是不是多行。
 *
 * textarea 的允许角色只有它自带的 textbox，写 role="combobox" 是文档一致性违规；
 * 而 aria-expanded 不在 textbox 的支持属性里。所以多行宿主上 type / role / aria-expanded
 * 三条一并缺席，「有候选浮层」改由 aria-haspopup、aria-controls、aria-autocomplete
 * 与 aria-activedescendant 表达——这四条 textbox 都支持。
 */
function isMultilineHost(input: MentionInputProps): boolean {
  return (input.as ?? 'input') === 'textarea'
}

/** 取光标位置；拿不到就当在末尾。 */
function caretOf(el: MentionInputEl): number {
  return el.selectionStart ?? el.value.length
}

/** 把机器状态投影成提及的 api：开合、触发信息、候选与正文，以及根、标题、输入框、浮层、候选各部件的属性与事件。每次渲染重新调用，自身不存状态。 */
export function connectMention<T extends PropTypes>(
  service: Service<MentionSchema>,
  normalize: NormalizeProps<T>,
): MentionApi<T> {
  const { state, prop, send, context, refs, scope } = service
  const open = state.get() === 'open'
  const ids = scope.ids('mention', 'content', 'label', 'input')

  const value = context.get('value')
  const trigger = context.get('trigger')
  // 插入过的提及：位置按当前正文对齐（受控写回那一拍机器的挪位还没跑，这里先挪一次）
  const mentions = remapMentionRanges(context.get('mentions'), context.get('mentionsSource'), value)
  // 高亮不承载焦点，只经 aria-activedescendant 上报；收起时为 null
  const highlighted = context.get('highlightedValue') ?? null
  const itemCount = context.get('itemCount')
  const disabled = !!prop('disabled')
  // 只因原生 fieldset 而禁用时，里面的原生控件已由浏览器停用，不另写 disabled
  const nativeDisabled = disabled && !disabledByFieldset(prop)
  const loading = !!prop('loading')
  const readOnly = !!prop('readOnly')
  const required = !!prop('required')
  const invalid = !!prop('invalid')
  const loop = prop('loop') ?? true
  const translations = resolveTranslations(MENTION_EN_US, prop('translations'))
  const inputLabel = translations.input
  const ariaLabel = prop('ariaLabel')
  const placeholder = prop('placeholder')
  const stateAttr = open ? 'open' : 'closed'
  // 位置由引擎写进 context，这里只读结果，不量 DOM、不调引擎
  const position = context.get('position')
  const placement = position?.placement ?? prop('placement') ?? MENTION_DEFAULT_PLACEMENT

  // collection 推出的候选元信息：显示文本与禁用都在这里定案，条目部件只报 value
  const nodes = prop('collection')
  const collection: MentionNodeMeta[] = (nodes ?? []).map(node => ({
    value: node.value,
    label: node.label ?? node.value,
    disabled: !!node.disabled,
    tone: node.tone ?? null,
    description: node.description ?? null,
  }))
  const metaOf = new Map(collection.map(meta => [meta.value, meta]))
  // itemCount 尚未结算时不抢跑空态；结算后按真实可见 DOM 判断，手写 hidden 项也不会冒充候选。
  const empty = open && itemCount === 0

  // 形态默认落 outline：不写时 root 与 positioner 如实投影同一常量，皮肤不再依赖缺省档
  const variant = prop('variant') ?? 'outline'

  const isHighlighted = (v: string): boolean => highlighted === v

  /** 条目 id。aria-activedescendant 只认单个 IDREF，值里带空格会把它劈成两截，所以先编码再拼。 */
  const itemId = (v: string): string => scope.partId(mentionAnatomy.name, `item:${encodeURIComponent(v)}`)

  /** 候选禁用：部件上写的优先，没写就回 collection 里查。 */
  const itemDisabled = (item: MentionItemProps): boolean =>
    item.disabled ?? metaOf.get(item.value)?.disabled ?? false

  /**
   * 候选语气：只认 collection 里这一条自己写的那族色，根上的 tone 不下发。
   * 没有 collection 时返回 undefined，作者直接写在部件上的 data-tone 原样留着
   * （连接层发 undefined 表示「这一条我不给」，不撤作者写过的属性）。
   */
  const itemTone = (item: MentionItemProps): string | undefined =>
    metaOf.get(item.value)?.tone ?? undefined

  const itemStateAttrs = (item: MentionItemProps): Record<string, string | undefined> => ({
    'data-highlighted': dataAttr(isHighlighted(item.value)),
    'data-disabled': dataAttr(itemDisabled(item)),
  })

  // 按压通道：真源是机器 context 里「正被按住的那一条」，每条候选合成一份跟踪器投影 data-pressed，
  // 指针按住由 :active 表出，家族配方两者同一档。焦点恒在输入框、Enter 在同一次 keydown 里插入并收起，
  // 键盘那一路没有可见的按住帧，候选只接触屏三件；候选自身的禁用随 PRESS.START 带给机器的 canPress 守卫
  const pressedValue = context.get('pressedValue')
  const press = (item: MentionItemProps): PressHandlers => createPressTracker({
    isPressed: () => context.get('pressedValue') === item.value,
    onChange: down => send(down ? { type: 'PRESS.START', value: item.value, disabled: itemDisabled(item) } : { type: 'PRESS.END', value: item.value }),
  })

  /**
   * 候选集合只在事件那一刻读，顺序即文档序。
   * 渲染期不得调用：那里 Vue 读到上一帧、WC 读到本帧。
   */
  const items = (): HTMLElement[] =>
    queryItems(refs.get('getContentEl')(), mentionItemQuery).filter(item => !item.hidden)

  /** 移高亮。焦点不动，但列表要跟着滚，否则长列表里高亮会跑出可视区。 */
  const highlightBy = (intent: NavIntent): void => {
    const el = navigateItems(items(), highlighted, intent, { loop })
    const next = itemValue(el)
    // 没有可移动到的候选（列表为空或全被禁用）：高亮不动
    if (next == null)
      return
    send({ type: 'ITEM.HIGHLIGHT', value: next })
    el?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
  }

  /** 确认键：认高亮所在的候选，自报禁用的不认。返回是否真提交了。 */
  const commitHighlighted = (): boolean => {
    // 没有高亮：没有可提交的候选
    if (highlighted == null)
      return false
    const el = items().find(item => itemValue(item) === highlighted)
    // 高亮的节点不在可见列表里，或自己报了禁用：不提交
    if (!el || isItemDisabled(el))
      return false
    // 文本在事件这一刻取好带给机器，插入后条目立刻会被过滤掉
    send({ type: 'ITEM.SELECT', value: highlighted, label: mentionItemText(el) })
    return true
  }

  /** 上报光标位置，机器据此重算触发。 */
  const syncCaret = (el: MentionInputEl): void => {
    send({ type: 'CARET.SYNC', value: el.value, caret: caretOf(el) })
  }

  return {
    open,
    collection,
    empty,
    emptyText: translations.empty,
    loadingText: translations.loading,
    value,
    query: trigger?.query ?? null,
    activePrefix: trigger?.prefix ?? null,
    highlightedValue: highlighted,
    mentions,
    disabled,
    isHighlighted,
    setValue: next => send({ type: 'VALUE.SET', value: next }),
    close: () => send({ type: 'CLOSE' }),

    // 三个视觉轴打在根与 positioner 上：输入框与候选各从就近的那一处继承私有槽，其余子部件不重复标注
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
    }),

    // 标题指向真正的输入框：指到外层包裹会丢掉名字与聚焦
    getLabelProps: () => normalize.label({
      ...parts.label.attrs,
      'id': ids.label,
      'for': ids.input,
      'data-disabled': dataAttr(disabled),
    }),

    /**
     * 可及名字与占位文字都只在给了才输出。
     * 输出一条空的 aria-label / placeholder 会把作者写在 input 部件上的那份抹掉——
     * WC 侧的属性铺设按「值为 undefined 即删属性」办事。
     */
    getInputProps: (input = {}) => normalize.input({
      ...parts.input.attrs,
      'id': ids.input,
      'name': prop('name'),
      // 给了 translations.input 就走 aria-label；没给才指向 label 部件——
      // 两条同时写时 aria-labelledby 优先，会把作者那句盖掉
      ...(inputLabel === undefined
        ? { 'aria-labelledby': prop('labelled') ? ids.label : undefined, ...(ariaLabel === undefined ? {} : { 'aria-label': ariaLabel }) }
        : { 'aria-label': inputLabel }),
      ...(placeholder === undefined ? {} : { placeholder }),
      // textarea 没有 type 属性，也不写组合框角色：它的允许角色只有 textbox，组合框语义改由下面几条属性表达
      'type': isMultilineHost(input) ? undefined : 'text',
      'role': isMultilineHost(input) ? undefined : 'combobox',
      // 关掉浏览器自带的历史补全，它会盖在候选列表上
      'autocomplete': 'off',
      'value': value,
      'disabled': nativeDisabled || undefined,
      'readonly': readOnly || undefined,
      // 输入框本身就是表单出口，原生 required 随表单校验；读屏经 aria-required 得知
      'required': required || undefined,
      // 显式 true/false：省略是没说，显式 false 是明确说了不是
      'aria-invalid': invalid ? 'true' : 'false',
      'aria-required': required ? 'true' : 'false',
      'aria-haspopup': 'listbox',
      // aria-expanded 不在 textbox 的支持属性里，多行宿主上整条缺席
      'aria-expanded': isMultilineHost(input) ? undefined : (open ? 'true' : 'false'),
      'aria-controls': ids.content,
      'aria-autocomplete': 'list',
      // 收起态没有高亮可指，属性整个缺席（aria-activedescendant 没有"假值"写法）
      'aria-activedescendant': open && highlighted != null ? itemId(highlighted) : undefined,
      // 输入框自身就是唯一的视觉盒：描边、底色、聚焦环由 Field Chrome 家族画在它身上，
      // 不投影 data-xh-field-input（那会让家族把它当盒内分段重置掉边框）；size 缺省 md，variant 与 root 同源
      'data-xh-field-chrome': '',
      'data-xh-field-size': prop('size') ?? 'md',
      // 多行宿主换家族的多行布局：随行数长高，不钉单行控件高
      'data-xh-field-layout': isMultilineHost(input) ? 'textarea' : 'single-line',
      'data-variant': variant,
      'data-state': stateAttr,
      'data-disabled': dataAttr(disabled),
      'data-readonly': dataAttr(readOnly),
      'data-invalid': dataAttr(invalid),
      'onInput': (event: Event) => {
        const el = event.target as MentionInputEl
        send({ type: 'INPUT.CHANGE', value: el.value, caret: caretOf(el) })
      },
      // 点进正文别处即换了一个光标位置，触发要跟着重算
      'onClick': (event: MouseEvent) => {
        syncCaret(event.currentTarget as MentionInputEl)
      },
      /**
       * 只认纯移动光标的按键。
       * 回车这类在 keydown 里已经办完事的按键不能进来：那一刻正文刚换过、框里还是旧文，
       * 照它重算会把刚插完提及的位置又认成一次触发。
       */
      'onKeyUp': (event: KeyboardEvent) => {
        // 只有纯移动光标的按键才重新上报位置
        if (CARET_KEYS.has(event.key))
          syncCaret(event.currentTarget as MentionInputEl)
      },
      // 输入框失焦：焦点还在组件内部（点了候选）不算离场，否则收起浮层
      'onBlur': (event: FocusEvent) => {
        const el = event.currentTarget as HTMLElement
        const root = el.closest<HTMLElement>(parts.root.selector)
        // 焦点还在组件内部（点了候选之类）不算离场
        if (root && contains(root, event.relatedTarget as Node | null))
          return
        send({ type: 'CLOSE', src: 'interact-outside' })
      },
      // 键盘分三段：先处理整条删除提及（与开合无关）；浮层没开就不再接管；展开时方向键移高亮，Enter 提交高亮或收起，Escape 交给消解层，Tab 收起并放行焦点
      'onKeyDown': (event: KeyboardEvent) => {
        // 插入的提及是一个整体：光标紧贴它时 Backspace（在它之后）/ Delete（在它之前）整条删掉，不逐字退格。
        // 与开合无关；有选区、组合输入、带修饰键（删一个词那类）时照常交给浏览器
        if ((event.key === 'Backspace' || event.key === 'Delete') && !disabled && !readOnly
          && !isComposingEvent(event) && !hasCommandModifier(event)) {
          const el = event.currentTarget as MentionInputEl
          const caret = el.selectionStart
          // 框里的字与机器记的正文不一致（受控写回还没落到框上）时位置对不上，不接管
          if (caret != null && caret === el.selectionEnd && el.value === value) {
            const hit = mentions.find(m => (event.key === 'Backspace' ? m.end : m.start) === caret)
            // 光标紧贴一条提及：整条删掉，不逐字退格
            if (hit) {
              event.preventDefault()
              send({ type: 'MENTION.DELETE', start: hit.start })
              return
            }
          }
        }
        // 收起态其余按键一条都不接管：这是一个正文输入框，抢键就等于抢走了打字
        if (disabled || !open)
          return
        // 组合期间的按键属于输入法候选框，组件一律不接
        if (isComposingEvent(event))
          return
        // 带修饰键的组合归浏览器与读屏
        if (hasCommandModifier(event))
          return
        const key = event.key

        // 上下方向键移动高亮，并拦掉默认的移光标 / 滚页面
        if (key === 'ArrowDown') {
          event.preventDefault()
          highlightBy('next')
          return
        }
        if (key === 'ArrowUp') {
          event.preventDefault()
          highlightBy('prev')
          return
        }
        if (key === 'Enter') {
          if (commitHighlighted()) {
            // 提交了候选就吞掉这次回车，它不再往下走到表单
            event.preventDefault()
            return
          }
          // 没有可提交的候选：不拦按键，只把浮层收起来；这一发照常留给表单做隐式提交
          send({ type: 'CLOSE', src: 'close-trigger' })
          return
        }
        if (key === 'Escape') {
          // 收起由消解层收口；这里只拦掉 Escape 继续上冒去关掉外面的对话框
          event.preventDefault()
          return
        }
        if (key === 'Tab') {
          // 不拦：焦点要按 Tab 序列自然离开，浮层让开即可
          send({ type: 'CLOSE', src: 'tab' })
        }
        // Home / End 一概不拦：正文里它们是把光标跳到首尾，抢走就没法打字了。
        // 光标随之挪动，keyup 会把新位置报回来，触发跟着重算
      },
    }),

    getPositionerProps: () => normalize.element({
      ...parts.positioner.attrs,
      // 定位层被搬到 portal 落点，继承不到作者子树上的方向；作者没给就不写，交给落点处的继承
      'dir': prop('dir'),
      // 视觉轴在浮层这一侧再打一次：positioner 被搬到 portal 落点，继承不到根上的私有槽
      'data-variant': variant,
      'data-tone': prop('tone'),
      'data-size': prop('size'),
      // 只读同样在这一侧再打一次：候选被搬到 portal 落点，根上那份够不着它们
      'data-readonly': dataAttr(readOnly),
      'data-state': stateAttr,
      'data-placement': placement,
      // 锚点被滚出可视区时引擎置 hidden，样式据此收起浮层
      'data-hidden': dataAttr(position?.hidden),
      // 落位才露：皮肤基线把定位层藏着，带这个才显示。展开那几帧坐标还没算出来时就是藏的
      'data-positioned': dataAttr(overlayPositioned(position)),
      'style': {
        ...overlayFixedStyle(position),
        // content 继承这个高度上限，超出的条目在浮层内部滚
        ...overlayAvailableSpaceVars('mention', position),
      },
    }),

    getContentProps: () => normalize.element({
      ...parts.content.attrs,
      // 锚定瞬态浮层的内容面：皮肤按材质家族配方画 frosted 四件套与 1px 顶光
      'data-xh-material': 'frosted',
      'id': ids.content,
      'role': 'listbox',
      // role=listbox 必须有可及名字，而这里没有可指的标题部件，只能自带一句
      'aria-label': translations.content,
      // 取数在途的播报归候选面板：两个相位占位自己不带这一位
      'aria-busy': loading ? 'true' : undefined,
      // tabindex 写 -1 不能省：可滚动容器会被某些浏览器自动塞进 Tab 序列
      'tabindex': -1,
      'data-state': stateAttr,
      'data-placement': placement,
      // Presence 保留视觉节点期间，逻辑关闭立即撤出交互与可访问树。
      'inert': !open || undefined,
      'aria-hidden': !open || undefined,
      // 收起时留在 DOM 只隐藏，不卸载作者节点
      'hidden': !open || undefined,
      'onPointerDown': (event: PointerEvent) => {
        // 不拦的话按下候选会让输入框失焦、浮层随即收起；在冒泡途中拦同样有效
        event.preventDefault()
      },
    }),

    // 空态节点必须待在 role=listbox 之外（列表里只允许 option），放 positioner 里当 content 的兄弟；
    // role=status 自带 polite 活区
    getEmptyProps: () => normalize.element({
      ...parts.empty.attrs,
      // 占位态家族配方按它画排版、淡入与 [hidden]（与在途、错误占位同一副）
      'data-xh-placeholder': 'empty',
      'role': 'status',
      'data-state': stateAttr,
      // 取数在途时让位给在途占位，两者不同屏
      'hidden': !empty || loading || undefined,
    }),

    // 在途占位：与空态占位同一个位置、同一副观感，两者不同屏。
    // 唤起了才顶上来：没唤起时整块候选浮层都不在场
    getLoadingProps: () => normalize.element({
      ...parts.loading.attrs,
      'data-xh-placeholder': 'loading',
      // 首次加载的那枚环由加载环配方画，随 data-loading 淡入淡出
      'data-xh-loading-ring': '',
      'data-loading': dataAttr(loading),
      'role': 'status',
      'data-state': stateAttr,
      // 已有可见候选时列表原样留着，只由 aria-busy 报刷新；零候选才显示状态文字。
      'hidden': !(open && loading && itemCount === 0) || undefined,
    }),

    // 候选行走 Collection Item 的 overlay 语境：悬停 / 高亮 100、按下 200 由家族给，
    // 提及即选即执行，没有持久选中，aria-selected 只标当前高亮那一条
    getItemProps: (item) => {
      const handlers = press(item)
      return normalize.element({
        ...parts.item.attrs,
        ...itemStateAttrs(item),
        'data-xh-collection-item': '',
        'data-xh-collection-size': prop('size') ?? 'md',
        'data-xh-collection-context': 'overlay',
        // 该条自身的性质；家族据此换字与悬停 / 按下的面，禁用与选中压过它
        'data-tone': itemTone(item),
        // 导航与提交都以此为候选身份
        [ITEM_VALUE_ATTR]: item.value,
        // aria-activedescendant 要指得到它，所以每个候选都得有个稳定 id
        'id': itemId(item.value),
        'role': 'option',
        // 提及没有"选中过的候选"这回事：列表里被标为 selected 的恒是当前高亮那一条
        'aria-selected': isHighlighted(item.value) ? 'true' : 'false',
        // 集合条目一律 aria-disabled，原生 disabled 不派发 click，点击就走不到守卫里
        'aria-disabled': itemDisabled(item) ? 'true' : 'false',
        // 触屏按住投影 data-pressed，家族的按下面同时认它与指针 :active
        'data-pressed': dataAttr(pressedValue === item.value),
        // 不给 tabindex：焦点恒在输入框
        'onPointerDown': handlers.onPointerDown,
        'onPointerUp': handlers.onPointerUp,
        'onPointerCancel': handlers.onPointerCancel,
        // 点击候选：整个控件或这条候选被禁用、节点被隐藏时不理；否则带着候选文字提交
        'onClick': (event: MouseEvent) => {
          const el = event.currentTarget as HTMLElement
          if (disabled || itemDisabled(item) || el.hidden)
            return
          send({ type: 'ITEM.SELECT', value: item.value, label: mentionItemText(el) })
        },
        // 指针划过即高亮：不同步的话，鼠标停在 A 上、回车却插进了键盘高亮的 B
        'onPointerMove': (event: PointerEvent) => {
          // 节点可见、候选可用且还不是高亮：把高亮同步到指针下这一条；鼠标其实没动（键盘把列表滚走了）的不算
          if (!(event.currentTarget as HTMLElement).hidden && !disabled && !itemDisabled(item) && highlighted !== item.value && !pointerAtRest(event))
            send({ type: 'ITEM.HIGHLIGHT', value: item.value })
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
  }
}
