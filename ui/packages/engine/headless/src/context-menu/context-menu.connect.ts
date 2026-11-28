/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context menu 相关实现。

import type { NavIntent, NormalizeProps, PressHandlers, PropTypes, Service } from '@xihan-ui/core'
import type { ContextMenuAnyItemProps, ContextMenuApi, ContextMenuCheckboxItemProps, ContextMenuItemProps, ContextMenuNodeMeta, ContextMenuRadioItemProps, ContextMenuSchema } from './context-menu.types'
import {
  createPressTracker,
  dataAttr,
  focusItem,
  focusSafely,
  indexOfValue,
  isItemDisabled,
  ITEM_VALUE_ATTR,
  itemValue,
  matchTypeahead,
  navigateItems,
  navIntentFromKey,
  queryItems,
} from '@xihan-ui/core'
import { CONTEXT_MENU_EN_US } from '../locale/en-US'
import { menuChoiceCloses } from '../shared/collection/menu-choice'
import { overlayContentMounted } from '../shared/disclosure/disclosure-mount'
import { overlayArrowVars, overlayAvailableSpaceVars, overlayFixedStyle, overlayPositioned } from '../shared/overlay/overlay'
import { resolveTranslations } from '../shared/translations'
import { contextMenuAnatomy, contextMenuItemQuery, contextMenuItemText } from './context-menu.anatomy'
import { CONTEXT_MENU_DEFAULT_PLACEMENT } from './context-menu.machine'

const parts = contextMenuAnatomy.build()

// 指针亲手点亮过的条目：pointerleave 只收自己点的漆，键盘建立的锚点被指针路过不受影响
const pointerHot = new WeakSet<Element>()

/** 右键那一下的 button 值；它不算「点到别处」。 */
const SECONDARY_BUTTON = 2

export function connectContextMenu<T extends PropTypes>(
  service: Service<ContextMenuSchema>,
  normalize: NormalizeProps<T>,
): ContextMenuApi<T> {
  const { state, prop, send, context, refs, scope } = service
  const translations = resolveTranslations(CONTEXT_MENU_EN_US, prop('translations'))
  const open = state.get() === 'open'
  const pressing = state.get() === 'pressing'
  const ids = scope.ids('context-menu', 'trigger', 'content')
  const stateAttr = open ? 'open' : 'closed'
  // 位置由引擎写进 context，这里只读结果，不量 DOM、不调引擎
  const position = context.get('position')
  // 箭头落点：引擎没算（没要箭头 / 尚未落位）时缺席，皮肤退回居中
  const arrowAt = position?.arrow
  const point = context.get('point')
  const placement = position?.placement ?? prop('placement') ?? CONTEXT_MENU_DEFAULT_PLACEMENT
  // roving tabindex 与方向键起点共用这一个锚点，菜单没有选中态；收起时为 null
  const anchor = context.get('focusedValue') ?? null
  const loop = prop('loop') ?? true
  const dir = prop('dir')
  const typeaheadOn = prop('typeahead') ?? true
  // 整张菜单禁用：触发区不再展开、不拦浏览器自己的右键菜单，条目全部禁用
  const menuDisabled = !!prop('disabled')
  // 触发区里作者内容已有 Tab 位（如可聚焦的画布）：键盘入口归它，菜单键与 Shift+F10 从它冒泡上来
  const innerTabStop = context.get('innerTabStop')

  // collection 推出的条目元信息：显示文本、禁用、语气、标记位与分组都在这里定案，条目部件只报 value
  const collection: ContextMenuNodeMeta[] = (prop('collection') ?? []).map((node) => {
    const kind = node.kind ?? 'item'
    if (kind === 'radio' && !node.group)
      throw new RangeError(`[xh] context-menu radio item ${JSON.stringify(node.value)} 必须声明非空 group`)
    if (node.children?.length && kind !== 'item')
      throw new RangeError(`[xh] context-menu ${kind} item ${JSON.stringify(node.value)} 不能带 children：子菜单的入口只能是普通条目`)
    return {
      value: node.value,
      kind,
      label: node.label ?? node.value,
      disabled: !!node.disabled,
      tone: node.tone ?? null,
      icon: node.icon ?? null,
      description: node.description ?? null,
      shortcut: node.shortcut ?? null,
      keyshortcuts: node.keyshortcuts ?? null,
      group: node.group ?? null,
      groupLabel: node.groupLabel ?? null,
      separatorBefore: !!node.separatorBefore,
      closeOnSelect: menuChoiceCloses(kind, node.closeOnSelect),
      children: node.children?.length ? node.children : null,
      checkboxValue: node.children?.length ? node.checkboxValue ?? null : null,
      radioValue: node.children?.length ? node.radioValue ?? null : null,
    }
  })
  const metaOf = new Map(collection.map(meta => [meta.value, meta]))

  /** 条目禁用：部件上写的优先，没写就回 collection 里查。 */
  const itemDisabled = (item: ContextMenuItemProps): boolean =>
    menuDisabled || (item.disabled ?? metaOf.get(item.value)?.disabled ?? false)

  /**
   * 条目语气：只认 collection 里这一条自己写的那族色，菜单级的 tone 不下发。
   * 没有 collection 时返回 undefined，作者直接写在条目部件上的 data-tone 原样留着
   * （连接层发 undefined 表示「这一条我不给」，不撤作者写过的属性）。
   */
  const itemTone = (item: ContextMenuItemProps): string | undefined =>
    metaOf.get(item.value)?.tone ?? undefined

  /** 条目在数据里写的 aria-keyshortcuts；手写部件时作者直接写在节点上，这里不给。 */
  const itemKeyshortcuts = (item: ContextMenuItemProps): string | undefined =>
    metaOf.get(item.value)?.keyshortcuts ?? undefined

  // 条目的按压通道：真源是机器 context 里「正被按住的那条」，每条条目各自合成一份跟踪器；
  // Space / Enter 与触屏按住投影 data-pressed，指针按住由 :active 表出，家族配方两者同一档。
  // 事件名带 ITEM. 前缀：PRESS.* 已是触发区长按的事件。条目自身的禁用随 ITEM.PRESS.START 带给机器的守卫
  const pressedValue = context.get('pressedValue')
  const press = (item: ContextMenuItemProps): PressHandlers => createPressTracker({
    isPressed: () => context.get('pressedValue') === item.value,
    onChange: down => send(down
      ? { type: 'ITEM.PRESS.START', value: item.value, disabled: itemDisabled(item) }
      : { type: 'ITEM.PRESS.END', value: item.value }),
  })

  const groupLabelId = (group: string): string =>
    scope.partId(contextMenuAnatomy.name, `group-label:${group}`)

  // item / item-text / item-indicator / item-description 共用同一份状态标记，样式层各处一致
  const itemStateAttrs = (item: ContextMenuAnyItemProps): Record<string, string | undefined> => ({
    'data-disabled': dataAttr(itemDisabled(item)),
    // 子部件够不着条目的 :focus 伪类，只能读这个标记
    'data-highlighted': dataAttr(anchor === item.value),
  })

  const checkboxValue = context.get('checkboxValue')
  const radioValue = context.get('radioValue')

  const itemCloseOnSelect = (item: ContextMenuAnyItemProps, kind: 'item' | 'checkbox' | 'radio'): boolean =>
    ('closeOnSelect' in item ? item.closeOnSelect : undefined)
    ?? metaOf.get(item.value)?.closeOnSelect
    ?? menuChoiceCloses(kind, undefined)

  const selectItem = (item: ContextMenuAnyItemProps, kind: 'item' | 'checkbox' | 'radio', group?: string): void => {
    send({ type: 'ITEM.SELECT', value: item.value, kind, group, close: itemCloseOnSelect(item, kind) })
  }

  /** 方向键落点：条目集合只在事件那一刻读，顺序即文档序；起点用锚点，禁用条目自动跳过。 */
  const navigate = (content: HTMLElement, intent: NavIntent): void => {
    const target = navigateItems(queryItems(content, contextMenuItemQuery), anchor, intent, { loop })
    const next = itemValue(target)
    if (next == null)
      return
    focusItem(target)
    send({ type: 'ITEM.FOCUS', value: next })
  }

  /** 连打检索落点：从当前锚点的下一个绕一圈找，禁用条目跳过；未命中保持原状。 */
  const focusMatch = (content: HTMLElement, query: string): void => {
    const items = queryItems(content, contextMenuItemQuery)
    const target = matchTypeahead(items, indexOfValue(items, anchor), query, {
      text: contextMenuItemText,
      skip: isItemDisabled,
    })
    const next = itemValue(target)
    if (next == null)
      return
    focusItem(target)
    send({ type: 'ITEM.FOCUS', value: next })
  }

  /** 确认键：认焦点当下所在的条目，自报禁用的不认；子菜单触发条目（带 aria-haspopup）归子层管。 */
  const activate = (event: KeyboardEvent): void => {
    const item = (event.target as HTMLElement).closest<HTMLElement>(parts.item.selector)
    const next = itemValue(item)
    if (!item || next == null || isItemDisabled(item) || item.hasAttribute('aria-haspopup'))
      return
    event.preventDefault()
    const role = item.getAttribute('role')
    const kind = role === 'menuitemcheckbox' ? 'checkbox' : role === 'menuitemradio' ? 'radio' : 'item'
    send({
      type: 'ITEM.SELECT',
      value: next,
      kind,
      group: kind === 'radio' ? item.closest<HTMLElement>(parts.group.selector)?.getAttribute('data-value') ?? undefined : undefined,
      close: item.getAttribute('data-xh-menu-close-on-select') === 'true',
    })
  }

  const choiceChecked = (item: ContextMenuAnyItemProps, kind: 'item' | 'checkbox' | 'radio', group?: string): boolean => {
    if (kind === 'checkbox')
      return checkboxValue.includes(item.value)
    if (kind === 'radio') {
      if (!group)
        throw new RangeError(`[xh] context-menu radio item ${JSON.stringify(item.value)} 必须声明非空 group`)
      return radioValue[group] === item.value
    }
    return false
  }

  const getChoiceItemProps = (item: ContextMenuAnyItemProps, kind: 'item' | 'checkbox' | 'radio', group?: string): T['element'] => {
    const handlers = press(item)
    const checked = choiceChecked(item, kind, group)
    const closeOnSelect = itemCloseOnSelect(item, kind)
    const choiceState = kind === 'item' ? undefined : checked ? 'checked' : 'unchecked'
    return normalize.element({
      ...parts.item.attrs,
      ...itemStateAttrs(item),
      'data-xh-collection-item': '',
      'data-xh-collection-size': prop('size') ?? 'md',
      'data-xh-collection-context': 'overlay',
      'data-tone': itemTone(item),
      'aria-keyshortcuts': itemKeyshortcuts(item),
      [ITEM_VALUE_ATTR]: item.value,
      'role': kind === 'checkbox' ? 'menuitemcheckbox' : kind === 'radio' ? 'menuitemradio' : 'menuitem',
      'aria-checked': kind === 'item' ? undefined : checked ? 'true' : 'false',
      'aria-disabled': itemDisabled(item) ? 'true' : 'false',
      'data-pressed': dataAttr(pressedValue === item.value),
      'data-state': choiceState,
      'data-xh-menu-close-on-select': closeOnSelect ? 'true' : 'false',
      'tabindex': anchor === item.value ? 0 : -1,
      'onClick': (event: MouseEvent) => {
        if ((event.currentTarget as HTMLElement).hasAttribute('aria-haspopup'))
          return
        if (!itemDisabled(item))
          selectItem(item, kind, group)
      },
      'onFocus': () => send({ type: 'ITEM.FOCUS', value: item.value }),
      'onKeyDown': handlers.onKeyDown,
      'onKeyUp': handlers.onKeyUp,
      'onBlur': handlers.onBlur,
      'onPointerDown': handlers.onPointerDown,
      'onPointerUp': handlers.onPointerUp,
      'onPointerCancel': handlers.onPointerCancel,
      'onPointerenter': (event: PointerEvent) => {
        const el = event.currentTarget as HTMLElement
        if (isItemDisabled(el) || anchor === item.value)
          return
        pointerHot.add(el)
        focusSafely(el)
      },
      'onPointerleave': (event: PointerEvent) => {
        const el = event.currentTarget as HTMLElement
        if (event.pointerType === 'touch' || !pointerHot.delete(el))
          return
        if (el.getAttribute('aria-expanded') === 'true' || el.ownerDocument.activeElement !== el)
          return
        const content = el.ownerDocument.getElementById(ids.content)
        if (!content || content.contains(event.relatedTarget as Node | null))
          return
        content.focus()
      },
    })
  }

  return {
    open,
    disabled: menuDisabled,
    collection,
    // 挂卸只管 content 里的条目：positioner 与 content 节点常驻，定位引擎总有节点可量
    isContentMounted: overlayContentMounted(prop, context.get('opened'), open),
    pressing,
    point,
    focusedValue: anchor,
    checkboxValue,
    radioValue,
    isCheckboxItemChecked: value => checkboxValue.includes(value),
    isRadioItemChecked: (group, value) => radioValue[group] === value,
    setCheckboxValue: next => send({ type: 'CHECKBOX.VALUE.SET', value: next }),
    setRadioValue: next => send({ type: 'RADIO.VALUE.SET', value: next }),
    setOpen: (next) => {
      if (next === open)
        return
      if (!next) {
        send({ type: 'CLOSE' })
        return
      }
      // 命令式展开没有光标坐标：有过锚点就沿用，没有则由定位效应锚到触发区起始角；焦点端给 'none'
      send({ type: 'OPEN', focus: 'none' })
    },
    openAt: (x, y) => send({ type: 'OPEN', x, y, focus: 'none' }),

    getRootProps: () => normalize.element({
      ...parts.root.attrs,
      'data-state': stateAttr,
      // 视觉轴在根与 positioner 上各输出一次，条目与分组标题继承 positioner 声明的私有槽
      'data-tone': prop('tone'),
      'data-size': prop('size'),
    }),

    // 触发区是普通元素不是按钮：aria-expanded 不是全局属性，只对特定 role 有定义，这里不输出
    getTriggerProps: () => normalize.element({
      ...parts.trigger.attrs,
      'id': ids.trigger,
      // 禁用时触发区不再是菜单入口：不报弹出、不占 Tab 位，右键交还浏览器
      'aria-haspopup': menuDisabled ? undefined : 'menu',
      'aria-controls': menuDisabled ? undefined : ids.content,
      'aria-keyshortcuts': menuDisabled ? undefined : 'Shift+F10',
      // 区域里没有别的 Tab 位时由它自己占一个，Shift+F10 与 ContextMenu 键才送得到这里；
      // 作者内容已有 Tab 位就不再另占，按键从那里冒泡上来
      'tabindex': menuDisabled || innerTabStop ? undefined : 0,
      'data-state': stateAttr,
      'data-pressing': dataAttr(pressing),
      'data-disabled': dataAttr(menuDisabled),
      'onContextMenu': (event: MouseEvent) => {
        // 禁用时浏览器自己的右键菜单照常出现
        if (menuDisabled)
          return
        // 浏览器自带的上下文菜单必须让位，否则两张菜单叠在一起。
        // 指针打开不预落锚点：菜单弹出那一刻不能有条目看着像被选中
        event.preventDefault()
        send({ type: 'CONTEXT.MENU', x: event.clientX, y: event.clientY, focus: 'none' })
      },
      'onPointerDown': (event: PointerEvent) => {
        // 浮层若被作者嵌在触发区内部，点条目会一路冒泡到这里；那是层内交互，不该关
        if ((event.target as HTMLElement | null)?.closest(parts.content.selector))
          return
        // 右键那一下不算「点到别处」，紧随其后的 contextmenu 会把菜单挪到新坐标
        if (event.button === SECONDARY_BUTTON)
          return
        if (open) {
          // 触发区被登记为本层分支，消解层不管它，「左键点在区域内也该关」只能在这里收口
          send({ type: 'CLOSE', src: 'interact-outside' })
          return
        }
        // 触摸与触控笔没有右键，改用长按；鼠标不参与，否则按住左键不动也会弹出菜单
        if (event.pointerType === 'mouse')
          return
        send({ type: 'PRESS.START', x: event.clientX, y: event.clientY })
      },
      // 只有计时窗口内才上报移动，否则整块区域挂着一个空转的高频回调
      'onPointerMove': (event: PointerEvent) => {
        if (pressing)
          send({ type: 'PRESS.MOVE', x: event.clientX, y: event.clientY })
      },
      // 抬手与系统打断不看 pressing 标记：它是上一帧的快照，抬手早于重渲就会被漏掉
      'onPointerUp': () => send({ type: 'PRESS.END' }),
      'onPointerCancel': () => send({ type: 'PRESS.END' }),
      'onKeyDown': (event: KeyboardEvent) => {
        // 菜单键与 Shift+F10 是右键的键盘等价物（Windows/Linux 桌面惯例）
        const menuKey = event.key === 'ContextMenu' || (event.key === 'F10' && event.shiftKey)
        if (!menuKey || menuDisabled)
          return
        event.preventDefault()
        // 键盘没有光标坐标，锚点取触发区自身的起始角；这一下读 DOM 发生在事件那一刻，不是连接期
        const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
        send({ type: 'CONTEXT.MENU', x: rect.x, y: rect.y, focus: 'first' })
      },
    }),

    getPositionerProps: () => normalize.element({
      ...parts.positioner.attrs,
      // 定位层被搬到 portal 落点，继承不到作者子树上的方向；作者没给就不写，交给落点处的继承
      'dir': prop('dir'),
      // 视觉轴在浮层这一侧再打一次：positioner 被搬到 portal 落点，继承不到根上的私有槽
      'data-tone': prop('tone'),
      'data-size': prop('size'),
      'data-state': stateAttr,
      'data-placement': placement,
      // 锚点被滚出可视区时引擎会置 hidden，样式据此收起浮层
      // 锚点被滚出可视区时引擎置 hidden，样式据此收起浮层
      'data-hidden': dataAttr(position?.hidden),
      // 落位才露：皮肤基线把定位层藏着，带这个才显示。展开那几帧坐标还没算出来时就是藏的
      'data-positioned': dataAttr(overlayPositioned(position)),
      'style': {
        // 引擎结果没回来之前先用光标坐标顶着；无引擎时它就是最终落位
        ...overlayFixedStyle(position, point),
        // content 继承这个高度上限，超出的条目在菜单内部滚
        ...overlayAvailableSpaceVars('context-menu', position),
      },
    }),

    // 键盘全在 content 上收口；Escape 不在这里收，归消解层管（只有栈顶层响应）。
    getContentProps: () => normalize.element({
      ...parts.content.attrs,
      // 锚定瞬态浮层的内容面：皮肤按材质家族配方画 frosted 四件套与 1px 顶光
      'data-xh-material': 'frosted',
      'id': ids.content,
      'role': 'menu',
      // 名字只能自己给：触发区是作者的一整块内容且不带 role，指过去会把整块区域的文字
      // 算成菜单名（右键一个表格行 = 把整行念一遍）。无锚点时焦点歇在这儿，
      // 读屏此刻只报得出容器的名字与角色
      'aria-label': translations.content,
      // 有锚点时 Tab 位归锚点条目；展开着却没有锚点时由容器兜底，否则整个菜单没有 Tab 停靠点
      'tabindex': open && anchor == null ? 0 : -1,
      'data-state': stateAttr,
      // 挂载时就开着的这一段直接呈现，不播进场
      'data-instant': dataAttr(context.get('openedAtMount')),
      'data-placement': placement,
      // Presence 保留视觉节点期间，逻辑关闭立即撤出交互与可访问树。
      'inert': !open || undefined,
      'aria-hidden': !open || undefined,
      // 收起时留在 DOM 只隐藏，不卸载作者节点
      'hidden': !open || undefined,
      // content 自身拿到焦点＝没有活动条目：锚点清空，Tab 停靠点回容器兜底
      'onFocus': (event: FocusEvent) => {
        if (event.target === event.currentTarget)
          send({ type: 'FOCUS.CLEAR' })
      },
      'onKeyDown': (event: KeyboardEvent) => {
        if (event.defaultPrevented)
          return
        const content = event.currentTarget as HTMLElement
        // 纵向菜单：左右键返回 null，放行给页面滚动
        const intent = navIntentFromKey(event, { axis: 'vertical', dir })
        if (intent) {
          event.preventDefault()
          navigate(content, intent)
          return
        }
        // 不 preventDefault：菜单让开，焦点按 Tab 序列自然离开
        if (event.key === 'Tab') {
          send({ type: 'CLOSE', src: 'tab' })
          return
        }
        // 连打检索只搬焦点。缓冲区空时空格不算字符（push 返回 null），落到下面当确认键；
        // 缓冲区非空时归检索。带 Ctrl/Meta/Alt 的组合不归检索管，否则 Ctrl+F 之类会被吞掉
        const query = typeaheadOn && !event.ctrlKey && !event.metaKey && !event.altKey
          ? refs.get('typeahead').push(event.key)
          : null
        if (query != null) {
          event.preventDefault()
          focusMatch(content, query)
          return
        }
        if (event.key === 'Enter' || event.key === ' ')
          activate(event)
      },
    }),

    // 条目走 Collection Item 的 overlay 语境（锚定浮层）：悬停 / 键盘高亮（data-highlighted）/ 按下面与禁用面
    // （aria-disabled）由家族给；菜单没有持久选中，浮层选中面永不命中。子菜单触发项由子层的 menu 机器
    // 合并同一批标记并按开合报 data-in-path
    getItemProps: (item) => {
      const meta = metaOf.get(item.value)
      const choice = getChoiceItemProps(
        meta?.kind === 'checkbox' ? { ...item, kind: 'checkbox' } : meta?.kind === 'radio' ? { ...item, kind: 'radio', group: meta.group ?? '' } : { ...item, kind: 'item' },
        meta?.kind ?? 'item',
        meta?.kind === 'radio' ? (meta.group ?? '') : undefined,
      )
      return normalize.element({
        'data-xh-collection-item': '',
        'data-xh-collection-context': 'overlay',
        ...choice as Record<string, unknown>,
      })
    },
    getCheckboxItemProps: (item: ContextMenuCheckboxItemProps) => getChoiceItemProps({ ...item, kind: 'checkbox' }, 'checkbox'),
    getRadioItemProps: (item: ContextMenuRadioItemProps) => getChoiceItemProps({ ...item, kind: 'radio' }, 'radio', item.group),

    getItemTextProps: item => normalize.element({
      ...parts['item-text'].attrs,
      ...itemStateAttrs(item),
      'data-xh-collection-slot': 'text',
    }),

    // 对号：只在勾选与单选条目上，落家族的 indicator 列（行尾，按选中态显隐）；行首内容归 item-icon
    getItemIndicatorProps: (item) => {
      const choiceState = item.kind === 'checkbox'
        ? (checkboxValue.includes(item.value) ? 'checked' : 'unchecked')
        : item.kind === 'radio'
          ? (radioValue[item.group] === item.value ? 'checked' : 'unchecked')
          : undefined
      return normalize.element({
        ...parts['item-indicator'].attrs,
        ...itemStateAttrs(item),
        'data-xh-collection-slot': 'indicator',
        'data-state': choiceState,
        'data-xh-menu-choice-indicator': item.kind === 'checkbox' || item.kind === 'radio' ? item.kind : undefined,
        // 标记位是纯装饰，语义由条目自己给出
        'aria-hidden': true,
      })
    },

    getItemDescriptionProps: item => normalize.element({
      ...parts['item-description'].attrs,
      ...itemStateAttrs(item),
      'data-xh-collection-slot': 'description',
    }),

    // 快捷键提示落家族的 shortcut 列（行尾、suffix 之前）。纯装饰：可及名由条目文字承担，
    // 条目文字之前的图标格：装饰态，读屏只念条目文字；勾选与单选的勾在 item-indicator，两格互不相让
    getItemIconProps: item => normalize.element({
      ...parts['item-icon'].attrs,
      ...itemStateAttrs(item),
      'data-xh-collection-slot': 'icon',
      'aria-hidden': true,
    }),

    // 连打检索也只取 item-text，这串按键记号不进检索串
    getItemShortcutProps: item => normalize.element({
      ...parts['item-shortcut'].attrs,
      ...itemStateAttrs(item),
      'data-xh-collection-slot': 'shortcut',
      'aria-hidden': true,
    }),

    // 行尾那一格，排在快捷键之后、选中对号之前。内容由作者给（计数、徽标、次级图标），
    // 家族只管落位，不规定字号与颜色——它承载的是任意节点，不是文字
    getItemSuffixProps: item => normalize.element({
      ...parts['item-suffix'].attrs,
      ...itemStateAttrs(item),
      'data-xh-collection-slot': 'suffix',
    }),

    getSeparatorProps: () => normalize.element({
      ...parts.separator.attrs,
      'data-xh-collection-separator': '',
      'role': 'separator',
      'aria-orientation': 'horizontal',
    }),

    getGroupProps: group => normalize.element({
      ...parts.group.attrs,
      'role': 'group',
      // 分组标题不是条目，只能靠 aria-labelledby 挂上来
      'aria-labelledby': groupLabelId(group.value),
    }),
    getRadioGroupProps: group => normalize.element({
      ...parts.group.attrs,
      'role': 'group',
      'aria-labelledby': groupLabelId(group.value),
      'data-value': group.value,
    }),

    getGroupLabelProps: group => normalize.element({
      ...parts['group-label'].attrs,
      id: groupLabelId(group.value),
    }),

    getArrowProps: () => normalize.element({
      ...parts.arrow.attrs,
      'aria-hidden': true,
      'data-placement': placement,
      // 箭头交叉轴上的落点由定位引擎给：上下两侧走行内轴、左右两侧走块轴。
      // 两根轴每帧都写，翻面后另一根不会留着上一帧的值；空串即撤掉声明，皮肤退回居中
      'style': overlayArrowVars('context-menu', arrowAt),
    }),
  }
}
