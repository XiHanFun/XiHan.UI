/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { NavIntent, NormalizeProps, PressHandlers, PropTypes, Service } from '@xihan-ui/core'
import type { CommandApi, CommandGroupMeta, CommandItemProps, CommandNodeMeta, CommandSchema } from './command.types'
import { contains, createPressTracker, dataAttr, hasCommandModifier, isComposingEvent, ITEM_VALUE_ATTR, itemValue, queryItems } from '@xihan-ui/core'
import { COMMAND_EN_US } from '../locale/en-US'
import { pointerAtRest } from '../shared/dom/pointer-rest'
import { resolveTranslations } from '../shared/translations'
import { commandAnatomy, commandItemQuery, commandItemText } from './command.anatomy'
import { flattenCommandGroups, navigateCommandResults, resolveCommandGroups } from './command.filter'
import { hiddenCommandValues } from './command.visibility'

const parts = commandAnatomy.build()

// 指针亲手点亮过的条目：pointerleave 只收自己点的漆，键盘/打字建立的锚点被指针路过不受影响
const pointerHot = new WeakSet<Element>()

/** 命令面板的连接层：读机器当下的状态，把清单过滤成结果分组，造出各部件属性与交互处理函数。 */
export function connectCommand<T extends PropTypes>(
  service: Service<CommandSchema>,
  normalize: NormalizeProps<T>,
): CommandApi<T> {
  const { state, prop, send, context, refs, scope } = service
  const open = state.get() === 'open'
  const ids = scope.ids('command', 'trigger', 'content', 'input', 'list')

  const inputValue = context.get('inputValue')
  const loading = !!prop('loading')
  const loop = prop('loop') ?? true
  const modal = prop('modal') ?? true
  const stateAttr = open ? 'open' : 'closed'
  const translations = resolveTranslations(COMMAND_EN_US, prop('translations'))

  // 清单是过滤与导航的事实源。没给清单时整套过滤让开：条目一个不收，空态也不判——
  // 那种用法下作者自己决定渲染什么，库这一层没有可依据的数据
  const hasCollection = prop('collection') != null

  // 过滤与归组在这里一次算完：清单是数据，条目部件只报 value
  const groups: readonly CommandGroupMeta[] = resolveCommandGroups(
    prop('collection') ?? [],
    prop('groups') ?? [],
    inputValue,
    { filter: prop('filter') ?? true, caseSensitive: !!prop('caseSensitive') },
  )
  const results: readonly CommandNodeMeta[] = flattenCommandGroups(groups)
  const metaOf = new Map(results.map(meta => [meta.value, meta]))

  const visibleGroups = new Set(groups.map(group => group.value))

  // 锚点所指的命令被筛掉时当场作废：留着会让 aria-activedescendant 指向一个不存在的 id
  const raw = context.get('highlightedValue')
  const hiddenValues = new Set(context.get('hiddenValues'))
  const highlighted = raw != null && metaOf.has(raw) && !hiddenValues.has(raw) ? raw : null
  // 没有结果或所有结果都明确隐藏时显示作者空态；未挂载候选不在隐藏镜像中。
  const empty = open && hasCollection && results.every(item => hiddenValues.has(item.value))

  /** 这条命令此刻在不在结果里。收起而不是不渲染：两个适配器因此产出同一棵 DOM。 */
  const itemHidden = (value: string): boolean => hasCollection && !metaOf.has(value)

  /** 条目 id。aria-activedescendant 只认单个 IDREF，值里带空格会把它劈成两截，所以先编码再拼。 */
  const itemId = (value: string): string => scope.partId(commandAnatomy.name, `item:${encodeURIComponent(value)}`)
  const groupLabelId = (group: string): string => scope.partId(commandAnatomy.name, `group-label:${group}`)

  /** 条目禁用：部件上写的优先，没写就回清单里查。 */
  const itemDisabled = (item: CommandItemProps): boolean =>
    item.disabled ?? metaOf.get(item.value)?.disabled ?? false

  /**
   * 条目语气：只认清单里这一条自己写的那族色。
   * 没有 collection 时返回 undefined，作者直接写在部件上的 data-tone 原样留着
   * （连接层发 undefined 表示「这一条我不给」，不撤作者写过的属性）。
   */
  const itemTone = (item: CommandItemProps): string | undefined =>
    metaOf.get(item.value)?.tone ?? undefined

  // item 与 item-text 共用同一份状态标记，样式层各处一致
  const itemStateAttrs = (item: CommandItemProps): Record<string, string | undefined> => ({
    'data-disabled': dataAttr(itemDisabled(item)),
    'data-highlighted': dataAttr(highlighted === item.value),
  })

  /** 把某条命令滚进可视区。焦点不动，长清单里锚点才不会跑出视野。 */
  const scrollIntoView = (value: string): void => {
    const el = queryItems(refs.get('getListEl')(), commandItemQuery).find(item => itemValue(item) === value)
    el?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
  }

  /** collection 保留未挂载候选；事件发生时仅排除已有 DOM 明确隐藏的条目。 */
  const renderedHidden = (): Set<string> => hiddenCommandValues(refs.get('getListEl')())

  /** 方向键仍按数据顺序选取，跳过禁用与作者明确隐藏的候选。 */
  const highlightBy = (intent: NavIntent): void => {
    const hidden = renderedHidden()
    const next = navigateCommandResults(results.filter(item => !hidden.has(item.value)), highlighted, intent, loop)
    // 没有可移的目标（没有可用结果）：不动锚点
    if (!next)
      return
    send({ type: 'ITEM.HIGHLIGHT', value: next.value })
    scrollIntoView(next.value)
  }

  /** 确认键：认锚点所在的那条命令，禁用的不认。 */
  const commitHighlighted = (): void => {
    const meta = highlighted == null ? undefined : metaOf.get(highlighted)
    // 锚点没指向命令、命令禁用或已被作者隐藏：不确认
    if (!meta || meta.disabled || renderedHidden().has(meta.value))
      return
    send({ type: 'ITEM.SELECT', value: meta.value, label: meta.label })
  }

  // 按压通道：真源是机器 context 里「正被按住的那一条」，每条命令合成一份跟踪器投影 data-pressed，
  // 指针按住由 :active 表出，家族配方两者同一档。命令自身的禁用随 PRESS.START 带给机器的 canPress 守卫
  const pressedValue = context.get('pressedValue')
  const press = (item: CommandItemProps): PressHandlers => createPressTracker({
    isPressed: () => context.get('pressedValue') === item.value,
    onChange: down => send(down ? { type: 'PRESS.START', value: item.value, disabled: itemDisabled(item) } : { type: 'PRESS.END', value: item.value }),
  })
  // 焦点恒在检索框，命令自己收不到按键：Enter 在检索框里按住时，由它替锚点命令进按压通道；
  // 松开按 context 里记着的那一条，锚点在按住期间挪走也松得掉
  const pressHighlighted = (): void => {
    const meta = highlighted == null ? undefined : metaOf.get(highlighted)
    // 没有锚点，或锚点命令已在按压中（按键重复）：不重复进入
    if (!meta || context.get('pressedValue') === meta.value)
      return
    send({ type: 'PRESS.START', value: meta.value, disabled: meta.disabled || renderedHidden().has(meta.value) })
  }
  // 松开 Enter 或失焦时调用：按 context 里记着的命令松开，锚点已挪走也松得掉
  const releaseHighlighted = (): void => {
    const value = context.get('pressedValue')
    // 有命令正被按住才松
    if (value != null)
      send({ type: 'PRESS.END', value })
  }

  return {
    open,
    inputValue,
    groups,
    results,
    highlightedValue: highlighted,
    empty,
    loading,
    // 与当前开合一致时不发事件
    setOpen: (next) => {
      if (next !== open)
        send({ type: next ? 'OPEN' : 'CLOSE' })
    },
    setInputValue: next => send({ type: 'INPUT.SET', value: next }),
    // 以编程方式选中一条命令：禁用或已被作者隐藏的不选
    select: (value) => {
      const meta = metaOf.get(value)
      // 命令禁用或已被作者隐藏：不选
      if (meta?.disabled || renderedHidden().has(value))
        return
      send({ type: 'ITEM.SELECT', value, label: meta?.label ?? value })
    },

    getTriggerProps: () => normalize.button({
      ...parts.trigger.attrs,
      'id': ids.trigger,
      'type': 'button',
      'aria-haspopup': 'dialog',
      'aria-expanded': open ? 'true' : 'false',
      'aria-controls': ids.content,
      'data-state': stateAttr,
      'onClick': () => send({ type: 'TOGGLE' }),
    }),

    getBackdropProps: () => normalize.element({
      ...parts.backdrop.attrs,
      // 纯装饰：读屏念的是面板。从第一帧就藏，不等模态层的 hideOutside
      'aria-hidden': true,
      'data-state': stateAttr,
      'data-instant': dataAttr(context.get('openedAtMount')),
      // 形态轴落在 backdrop 上：三档换的都是这一层自己的底色与模糊
      'data-variant': prop('variant'),
      // 非模态不激活遮罩；Vue/React 据此不创建节点，WC 隐藏作者节点。
      'hidden': !modal || undefined,
    }),

    getPositionerProps: () => normalize.element({
      ...parts.positioner.attrs,
      // 定位层被搬到 portal 落点，继承不到作者子树上的方向；作者没给就不写，交给落点处的继承
      'dir': prop('dir'),
      // 尺寸轴在浮层这一侧打：positioner 被搬到落点，继承不到作者子树上的私有槽
      'data-size': prop('size'),
      'data-state': stateAttr,
      // 由皮肤的 inset 直接摆，不问引擎要坐标，没有「还没量完」的窗口：恒已落位
      'data-positioned': '',
    }),

    getContentProps: () => normalize.element({
      ...parts.content.attrs,
      'id': ids.content,
      'role': 'dialog',
      'tabindex': -1,
      // 显式写 false 而非省略：读屏对未声明与声明为非模态处理不同
      'aria-modal': modal ? 'true' : 'false',
      // 面板里没有标题栏，名字只能从文案表给
      'aria-label': translations.title,
      'data-state': stateAttr,
      // 挂载时就开着的这一段直接呈现，不播进场
      'data-instant': dataAttr(context.get('openedAtMount')),
      // 尺寸轴落在 content 上：解剖里没有 root，positioner 非必需，且 content 会被 portal 走
      'data-size': prop('size'),
      // Presence 保留视觉节点期间，逻辑关闭立即撤出交互与可访问树。
      'inert': !open || undefined,
      'aria-hidden': !open || undefined,
      // 收起态自带 hidden：positioner 非必需部件，最小结构下没有别的节点兜底
      'hidden': !open || undefined,
    }),

    getInputProps: () => normalize.input({
      ...parts.input.attrs,
      'id': ids.input,
      'type': 'text',
      // 焦点自始至终在这里：锚点改由 aria-activedescendant 报给读屏
      'role': 'combobox',
      // 关掉浏览器自带的历史补全，它会盖在结果列表上
      'autocomplete': 'off',
      'autocapitalize': 'none',
      'spellcheck': false,
      'placeholder': prop('placeholder'),
      'value': inputValue,
      'aria-label': translations.input,
      // 面板内嵌的检索框：重置与占位前景走字段家族，下划线与高度由皮肤给
      'data-xh-field-input': '',
      'aria-haspopup': 'listbox',
      // 列表恒在面板里，不另开合
      'aria-expanded': 'true',
      'aria-controls': ids.list,
      'aria-autocomplete': 'list',
      // 没有锚点可指时属性整个缺席（aria-activedescendant 没有「假值」写法）
      'aria-activedescendant': highlighted != null ? itemId(highlighted) : undefined,
      'data-state': stateAttr,
      'onInput': (event: Event) => {
        send({ type: 'INPUT.CHANGE', value: (event.target as HTMLInputElement).value })
      },
      // 焦点走了就没有「按住」可言：不会再来 keyup
      'onBlur': releaseHighlighted,
      // 松开 Enter：结束锚点命令的按压投影
      'onKeyUp': (event: KeyboardEvent) => {
        // 只认 Enter
        if (event.key === 'Enter')
          releaseHighlighted()
      },
      // 键盘：↑↓ Home End 在可用结果里移锚点，Enter 执行锚点命令，Escape 交给消解层
      'onKeyDown': (event: KeyboardEvent) => {
        // 组合期间的按键属于输入法候选框，组件一律不接
        if (isComposingEvent(event))
          return
        // 带修饰键的组合归浏览器与读屏
        if (hasCommandModifier(event))
          return
        const key = event.key
        // ↓：移到下一条可用命令
        if (key === 'ArrowDown') {
          event.preventDefault()
          highlightBy('next')
          return
        }
        // ↑：移到上一条可用命令
        if (key === 'ArrowUp') {
          event.preventDefault()
          highlightBy('prev')
          return
        }
        // Home / End：跳到首条 / 末条可用命令
        if (key === 'Home' || key === 'End') {
          event.preventDefault()
          highlightBy(key === 'Home' ? 'first' : 'last')
          return
        }
        // Enter：选中锚点命令；按住连发 keydown 只算一次
        if (key === 'Enter') {
          event.preventDefault()
          // 按住不放会连发 keydown，选中是一次性动作，重复执行会连开好几条命令
          if (event.repeat)
            return
          // 按住期间锚点命令投影 data-pressed；选中即收起时命令随面板藏起，由机器松开
          pressHighlighted()
          commitHighlighted()
        }
        // Escape 由消解层收口，这里不拦：拦了浏览器把输入框回滚成默认值的行为反而要另写
      },
    }),

    getListProps: () => normalize.element({
      ...parts.list.attrs,
      'id': ids.list,
      // 到达追踪接上之前：打开时已有的结果直接呈现
      'data-instant': dataAttr(!context.get('arrivalsTracked')),
      'role': 'listbox',
      // 列表落焦要有名字：面板里没有可引的标题节点，只能从文案表给
      'aria-label': translations.list,
      // 取数在途的播报归列表本体：两个相位占位自己不带这一位
      'aria-busy': loading ? 'true' : undefined,
      // tabindex 写 -1 不能省：可滚动容器会被某些浏览器自动塞进 Tab 序列
      'tabindex': -1,
      'data-state': stateAttr,
    }),

    getGroupProps: group => normalize.element({
      ...parts.group.attrs,
      'role': 'group',
      // 分组标题不是命令，只能靠 aria-labelledby 挂上来
      'aria-labelledby': groupLabelId(group.value),
      // 一条都没剩下的分组整组收起，列表里不留一道只有标题的白
      'hidden': (hasCollection && !visibleGroups.has(group.value)) || undefined,
    }),

    getGroupLabelProps: group => normalize.element({
      ...parts['group-label'].attrs,
      id: groupLabelId(group.value),
    }),

    // 命令走 Collection Item 的 overlay 语境（模态命令面板）：悬停 / 键盘锚点（data-highlighted）/ 按下面与禁用面
    // 由家族给；aria-selected 跟着活动候选走（下面），家族的浮层选中面缺省透明、行尾对号槽本组件不投影，
    // 所以活动候选看上去仍只是中性高亮，不画对号也不留选中底
    getItemProps: (item) => {
      const handlers = press(item)
      return normalize.element({
        ...parts.item.attrs,
        ...itemStateAttrs(item),
        'data-xh-collection-item': '',
        'data-xh-collection-size': prop('size') ?? 'md',
        'data-xh-collection-context': 'overlay',
        // 该条命令自身动作的性质；家族据此换字与悬停 / 按下的面，禁用压过它
        'data-tone': itemTone(item),
        // 导航与选中都以此为条目身份
        [ITEM_VALUE_ATTR]: item.value,
        // aria-activedescendant 要指得到它，所以每条命令都得有个稳定 id
        'id': itemId(item.value),
        'role': 'option',
        // 命令没有持久选值；这里是 APG combobox 的 selection-follows-focus：
        // aria-activedescendant 指到哪一条，哪一条就向读屏报 selected，其余显式为 false。
        'aria-selected': highlighted === item.value ? 'true' : 'false',
        // 集合条目一律 aria-disabled，原生 disabled 不派发 click，点击就走不到守卫里
        'aria-disabled': itemDisabled(item) ? 'true' : 'false',
        // 触屏按住投影 data-pressed，家族的按下面同时认它与指针 :active；
        // 键盘那一路由检索框代发（Enter 按住时锚点命令投影同一个属性），命令自己收不到按键
        'data-pressed': dataAttr(pressedValue === item.value),
        // 不给 tabindex：焦点恒在检索框
        'hidden': itemHidden(item.value) || undefined,
        'onPointerDown': handlers.onPointerDown,
        'onPointerUp': handlers.onPointerUp,
        'onPointerCancel': handlers.onPointerCancel,
        // 点命令：禁用或已被作者隐藏的不响应，否则连同命令文字一起选中
        'onClick': (event: MouseEvent) => {
          if (itemDisabled(item) || renderedHidden().has(item.value))
            return
          send({ type: 'ITEM.SELECT', value: item.value, label: commandItemText(event.currentTarget as HTMLElement) })
        },
        // 指针划过即挪锚点：不同步的话，鼠标停在 A 上、回车却执行了键盘锚点所在的 B
        'onPointerMove': (event: PointerEvent) => {
          // 指针划过一条可用且尚未成为锚点的命令：登记为指针造成的锚点，并移过去；鼠标其实没动（键盘把列表滚走了）的不算
          if (!itemDisabled(item) && !renderedHidden().has(item.value) && highlighted !== item.value && !pointerAtRest(event)) {
            pointerHot.add(event.currentTarget as Element)
            send({ type: 'ITEM.HIGHLIGHT', value: item.value })
          }
        },
        // 指针离开整张列表才收锚点，条目之间的缝不算：那时 relatedTarget 是 list 本身。
        // 触摸 tap 序列里的 leave 不作数；打字建立的锚点被指针路过不受影响
        'onPointerLeave': (event: PointerEvent) => {
          const el = event.currentTarget as HTMLElement
          // 触屏序列，或这一条的锚点不是指针造成的：不收
          if (event.pointerType === 'touch' || !pointerHot.delete(el))
            return
          // 锚点已不在这一条：不收
          if (highlighted !== item.value)
            return
          // 指针只是挪到列表内别处（条目之间的缝）：保留锚点
          if (contains(el.closest<HTMLElement>(parts.list.selector), event.relatedTarget as Node | null))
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

    // 快捷键提示贴行尾，与说明同档同色；纯装饰，检索串只取 item-text
    getItemShortcutProps: item => normalize.element({
      ...parts['item-shortcut'].attrs,
      ...itemStateAttrs(item),
      'data-xh-collection-slot': 'shortcut',
      'aria-hidden': true,
    }),

    getEmptyProps: () => normalize.element({
      ...parts.empty.attrs,
      // 占位态家族配方按它画排版、淡入与 [hidden]（与在途、错误占位同一副）
      'data-xh-placeholder': 'empty',
      // 空态节点必须待在 role=listbox 之外（列表里只允许 option 与 group），放 content 里当 list 的兄弟；
      // role=status 自带 polite 活区
      'role': 'status',
      'data-state': stateAttr,
      // 取数在途时让位给在途占位，两者不同屏
      'hidden': !empty || loading || undefined,
    }),

    // 在途占位只接管首次加载：清单里已有看得见的命令时列表原样留着、只报 aria-busy，
    // 占位让位。没给清单时库这一层判不出有没有候选，在途即露面
    getLoadingProps: () => normalize.element({
      ...parts.loading.attrs,
      'data-xh-placeholder': 'loading',
      'role': 'status',
      'data-state': stateAttr,
      // 首次加载的那枚环由加载环配方画，随 data-loading 淡入淡出
      'data-xh-loading-ring': '',
      'data-loading': dataAttr(loading),
      'hidden': !(open && loading) || (hasCollection && !empty) || undefined,
    }),

    getFooterProps: () => normalize.element({
      ...parts.footer.attrs,
      'data-state': stateAttr,
    }),
  }
}
