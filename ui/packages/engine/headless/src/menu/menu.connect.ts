/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 menu 相关实现。

import type { NavIntent, NormalizeProps, PressHandlers, PropTypes, Service } from '@xihan-ui/core'
import type { MenuAnyItemProps, MenuApi, MenuCheckboxItemProps, MenuItemProps, MenuNodeMeta, MenuRadioItemProps, MenuSchema } from './menu.types'
import { createPressTracker, dataAttr, focusItem, focusSafely, indexOfValue, isItemDisabled, ITEM_VALUE_ATTR, itemValue, matchTypeahead, navigateItems, navIntentFromKey, queryItems } from '@xihan-ui/core'
import { menuChoiceCloses } from '../shared/collection/menu-choice'
import { overlayContentMounted } from '../shared/disclosure/disclosure-mount'
import { overlayArrowVars, overlayAvailableSpaceVars, overlayFixedStyle, overlayPositioned } from '../shared/overlay/overlay'
import { menuAnatomy, menuItemQuery, menuItemText } from './menu.anatomy'
import { menuFallbackPlacement } from './menu.machine'

const parts = menuAnatomy.build()

// 指针亲手点亮过的条目：pointerleave 只收自己点的漆，键盘建立的锚点被指针路过不受影响
const pointerHot = new WeakSet<Element>()

export function connectMenu<T extends PropTypes>(
  service: Service<MenuSchema>,
  normalize: NormalizeProps<T>,
): MenuApi<T> {
  const { state, prop, send, context, refs, scope } = service
  const open = state.get() === 'open'
  const ids = scope.ids('menu', 'trigger', 'content')
  const stateAttr = open ? 'open' : 'closed'
  const position = context.get('position')
  // 箭头落点：引擎没算（没要箭头 / 尚未落位）时缺席，皮肤退回居中
  const arrowAt = position?.arrow
  const submenu = !!prop('submenu')
  const placement = position?.placement ?? prop('placement') ?? menuFallbackPlacement(submenu, prop('dir'))
  // roving tabindex 与方向键起点共用的锚点；收起态与指针展开后均为 null
  const anchor = context.get('focusedValue') ?? null
  const loop = prop('loop') ?? true
  const dir = prop('dir')
  const typeaheadOn = prop('typeahead') ?? true
  const menuDisabled = !!prop('disabled')

  // collection 推出的条目元信息：显示文本、禁用、逐条语气与分组都在这里定案，条目部件只报 value
  const collection: MenuNodeMeta[] = (prop('collection') ?? []).map((node) => {
    const kind = node.kind ?? 'item'
    if (kind === 'radio' && !node.group)
      throw new RangeError(`[xh] menu radio item ${JSON.stringify(node.value)} 必须声明非空 group`)
    if (node.children?.length && kind !== 'item')
      throw new RangeError(`[xh] menu ${kind} item ${JSON.stringify(node.value)} 不能带 children：子菜单的入口只能是普通条目`)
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

  /** 条目禁用：整张菜单禁用一票通过，否则部件上写的优先，没写就回 collection 里查。 */
  const itemDisabled = (item: MenuItemProps): boolean =>
    menuDisabled || (item.disabled ?? metaOf.get(item.value)?.disabled ?? false)

  /**
   * 条目语气：只认 collection 里这一条自己写的那族色，菜单级的 tone 不下发。
   * 没有 collection 时返回 undefined，作者直接写在条目部件上的 data-tone 原样留着
   * （连接层发 undefined 表示「这一条我不给」，不撤作者写过的属性）。
   */
  const itemTone = (item: MenuItemProps): string | undefined =>
    metaOf.get(item.value)?.tone ?? undefined

  /** 条目在数据里写的 aria-keyshortcuts；手写部件时作者直接写在节点上，这里不给。 */
  const itemKeyshortcuts = (item: MenuItemProps): string | undefined =>
    metaOf.get(item.value)?.keyshortcuts ?? undefined

  // 按压通道：真源是机器 context 里「正被按住的那条」，每条条目各自合成一份跟踪器；
  // Space / Enter 与触屏按住投影 data-pressed，指针按住由 :active 表出，家族配方两者同一档。
  // 条目自身的禁用只有 connect 知道（部件声明或 collection），随 PRESS.START 带给机器的 canPress 守卫
  const pressedValue = context.get('pressedValue')
  const press = (item: MenuItemProps): PressHandlers => createPressTracker({
    isPressed: () => context.get('pressedValue') === item.value,
    onChange: down => send(down
      ? { type: 'PRESS.START', value: item.value, disabled: itemDisabled(item) }
      : { type: 'PRESS.END', value: item.value }),
  })

  // item / item-text / item-indicator / item-description 共用同一份状态标记，样式层各处一致
  const itemStateAttrs = (item: MenuAnyItemProps): Record<string, string | undefined> => ({
    'data-disabled': dataAttr(itemDisabled(item)),
    // 子部件够不着条目的 :focus 伪类，只能读这个标记
    'data-highlighted': dataAttr(anchor === item.value),
  })

  const groupLabelId = (group: string): string =>
    scope.partId(menuAnatomy.name, `group-label:${group}`)

  const setOpen = (next: boolean): void => {
    if (next !== open)
      send(next ? { type: 'OPEN', focus: 'first' } : { type: 'CLOSE' })
  }

  const checkboxValue = context.get('checkboxValue')
  const radioValue = context.get('radioValue')

  const itemCloseOnSelect = (item: MenuAnyItemProps, kind: 'item' | 'checkbox' | 'radio'): boolean =>
    ('closeOnSelect' in item ? item.closeOnSelect : undefined)
    ?? metaOf.get(item.value)?.closeOnSelect
    ?? menuChoiceCloses(kind, undefined)

  const selectItem = (item: MenuAnyItemProps, kind: 'item' | 'checkbox' | 'radio', group?: string): void => {
    send({ type: 'ITEM.SELECT', value: item.value, kind, group, close: itemCloseOnSelect(item, kind) })
  }

  /** 方向键落点：现查条目集合，以锚点为起点，禁用条目跳过。 */
  const navigate = (content: HTMLElement, intent: NavIntent): void => {
    const target = navigateItems(queryItems(content, menuItemQuery), anchor, intent, { loop })
    const next = itemValue(target)
    if (next == null)
      return
    focusItem(target)
    send({ type: 'ITEM.FOCUS', value: next })
  }

  /** 连打检索落点：从当前锚点的下一个绕一圈找，禁用条目跳过；未命中保持原状。 */
  const focusMatch = (content: HTMLElement, query: string): void => {
    const items = queryItems(content, menuItemQuery)
    const target = matchTypeahead(items, indexOfValue(items, anchor), query, {
      text: menuItemText,
      skip: isItemDisabled,
    })
    const next = itemValue(target)
    if (next == null)
      return
    focusItem(target)
    send({ type: 'ITEM.FOCUS', value: next })
  }

  /** 确认键：选中焦点所在的非禁用条目；子菜单触发条目（带 aria-haspopup）归子层管。 */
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

  const choiceChecked = (item: MenuAnyItemProps, kind: 'item' | 'checkbox' | 'radio', group?: string): boolean => {
    if (kind === 'checkbox')
      return checkboxValue.includes(item.value)
    if (kind === 'radio') {
      if (!group)
        throw new RangeError(`[xh] menu radio item ${JSON.stringify(item.value)} 必须声明非空 group`)
      return radioValue[group] === item.value
    }
    return false
  }

  const getChoiceItemProps = (item: MenuAnyItemProps, kind: 'item' | 'checkbox' | 'radio', group?: string): T['element'] => {
    const handlers = press(item)
    const checked = choiceChecked(item, kind, group)
    const closeOnSelect = itemCloseOnSelect(item, kind)
    const choiceState = kind === 'item' ? undefined : checked ? 'checked' : 'unchecked'
    return normalize.element({
      ...parts.item.attrs,
      'data-xh-collection-item': '',
      'data-xh-collection-size': prop('size') ?? 'md',
      'data-xh-collection-context': 'overlay',
      'data-tone': itemTone(item),
      'aria-keyshortcuts': itemKeyshortcuts(item),
      [ITEM_VALUE_ATTR]: item.value,
      'role': kind === 'checkbox' ? 'menuitemcheckbox' : kind === 'radio' ? 'menuitemradio' : 'menuitem',
      'aria-checked': kind === 'item' ? undefined : checked ? 'true' : 'false',
      'aria-disabled': itemDisabled(item) ? 'true' : 'false',
      'data-disabled': dataAttr(itemDisabled(item)),
      'data-highlighted': dataAttr(anchor === item.value),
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
    // 挂卸只管 content 里的条目：positioner 与 content 节点常驻，aria-controls 始终指得到它，定位引擎也总有节点可量
    isContentMounted: overlayContentMounted(prop, context.get('opened'), open),
    focusedValue: anchor,
    checkboxValue,
    radioValue,
    isCheckboxItemChecked: value => checkboxValue.includes(value),
    isRadioItemChecked: (group, value) => radioValue[group] === value,
    setCheckboxValue: next => send({ type: 'CHECKBOX.VALUE.SET', value: next }),
    setRadioValue: next => send({ type: 'RADIO.VALUE.SET', value: next }),
    setOpen,
    getTriggerProps: () => normalize.button({
      ...parts.trigger.attrs,
      'id': ids.trigger,
      'type': 'button',
      // 按钮里只有图标时名字写在这里；没写就不带这个键：触发器常被合并到别家的按钮上（标签页、工具条的「更多」钮），
      // 合并时 undefined 也会把那颗钮自己的名字盖掉
      ...(prop('translations')?.trigger == null ? {} : { 'aria-label': prop('translations')?.trigger }),
      'aria-haspopup': 'menu',
      'aria-expanded': open ? 'true' : 'false',
      'aria-controls': ids.content,
      'disabled': menuDisabled || undefined,
      'data-state': stateAttr,
      'data-disabled': dataAttr(menuDisabled),
      'onClick': () => {
        if (!menuDisabled)
          send({ type: 'TOGGLE', focus: 'first' })
      },
      'onKeydown': (event: KeyboardEvent) => {
        if (menuDisabled)
          return
        // 纵向轴且不收 Home/End：ArrowDown 从首个条目进、ArrowUp 从末个进
        const intent = navIntentFromKey(event, { axis: 'vertical', home: false })
        if (intent) {
          event.preventDefault()
          send({ type: 'OPEN', focus: intent === 'prev' ? 'last' : 'first' })
          return
        }
        // 吞掉 Enter/Space，避免按钮默认行为再合成一次 click
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          send({ type: 'OPEN', focus: 'first' })
        }
      },
    }),
    getPositionerProps: () => normalize.element({
      ...parts.positioner.attrs,
      // 定位层被搬到 portal 落点，继承不到作者子树上的方向；作者没给就不写，交给落点处的继承
      'dir': prop('dir'),
      'data-state': stateAttr,
      'data-placement': placement,
      // 锚点滚出可视区时由引擎置位
      // 锚点被滚出可视区时引擎置 hidden，样式据此收起浮层
      'data-hidden': dataAttr(position?.hidden),
      // 落位才露：皮肤基线把定位层藏着，带这个才显示。展开那几帧坐标还没算出来时就是藏的
      'data-positioned': dataAttr(overlayPositioned(position)),
      'style': {
        ...overlayFixedStyle(position),
        // content 继承这个高度上限，超出的条目在菜单内部滚
        ...overlayAvailableSpaceVars('menu', position),
      },
    }),
    // 键盘在 content 上靠冒泡统一处理，Escape 由消解层负责
    getContentProps: () => normalize.element({
      ...parts.content.attrs,
      // 锚定瞬态浮层的内容面：皮肤按材质家族配方画 frosted 四件套与 1px 顶光
      'data-xh-material': 'frosted',
      'id': ids.content,
      'role': 'menu',
      // 作者给了名字就用它，没给仍由触发器代为命名；锚在外部元素上时没有触发器可指
      'aria-label': prop('translations')?.content,
      'aria-labelledby': prop('translations')?.content == null && prop('anchor') === undefined ? ids.trigger : undefined,
      // Tab 位归锚点条目，展开却无锚点时由容器兜底
      'tabindex': open && anchor == null ? 0 : -1,
      'data-state': stateAttr,
      // 挂载时就开着的这一段直接呈现，不播进场
      'data-instant': dataAttr(context.get('openedAtMount')),
      'data-placement': placement,
      // 菜单没有 root 部件，视觉轴落在浮层树最外层的 content 上，条目继承私有槽
      'data-tone': prop('tone'),
      'data-size': prop('size'),
      // 只按可用高度封顶：菜单栏的子菜单与写了 fitAvailableHeight 的菜单
      'data-fit-available-height': dataAttr(prop('fitAvailableHeight')),
      // Presence 保留视觉节点期间，逻辑关闭立即撤出交互与可访问树。
      'inert': !open || undefined,
      'aria-hidden': !open || undefined,
      // 收起时留在 DOM 只隐藏
      'hidden': !open || undefined,
      // content 自身拿到焦点＝没有活动条目：锚点清空，Tab 停靠点回容器兜底
      'onFocus': (event: FocusEvent) => {
        if (event.target === event.currentTarget)
          send({ type: 'FOCUS.CLEAR' })
      },
      'onKeydown': (event: KeyboardEvent) => {
        if (event.defaultPrevented)
          return
        // 子菜单：朝触发器方向的横向键收回本层，焦点还给触发条目
        if (submenu && event.key === (dir === 'rtl' ? 'ArrowRight' : 'ArrowLeft')) {
          event.preventDefault()
          send({ type: 'CLOSE' })
          return
        }
        // 纵向菜单：左右键返回 null，放行给页面
        const intent = navIntentFromKey(event, { axis: 'vertical', dir })
        if (intent) {
          event.preventDefault()
          navigate(event.currentTarget as HTMLElement, intent)
          return
        }
        // 不拦默认行为，焦点按 Tab 序列自然离开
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
          focusMatch(event.currentTarget as HTMLElement, query)
          return
        }
        if (event.key === 'Enter' || event.key === ' ')
          activate(event)
      },
    }),
    // 条目走 Collection Item 的 overlay 语境（锚定浮层）：悬停 / 键盘高亮（data-highlighted）/ 按下面与禁用面
    // （aria-disabled）由家族给；菜单没有持久选中，浮层选中面永不命中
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
    getCheckboxItemProps: (item: MenuCheckboxItemProps) => getChoiceItemProps(item, 'checkbox'),
    getRadioItemProps: (item: MenuRadioItemProps) => getChoiceItemProps(item, 'radio', item.group),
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

    // 读屏念到的是命令本身；连打检索也只取 item-text，这串按键记号不进检索串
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

    // 双重身份：value 是它在父菜单里的条目身份（父层导航与高亮照常认），
    // 其余属性都是本子菜单的触发器。父层的选中经 aria-haspopup 嗅探跳过它。
    getSubmenuTriggerProps: (item) => {
      // 触发条目的按压记在本子菜单的机器里（value 是它在父菜单里的身份），与父层条目互不干扰
      const handlers = press(item)
      return normalize.element({
        ...parts.item.attrs,
        'data-xh-collection-item': '',
        'data-xh-collection-size': prop('size') ?? 'md',
        'data-xh-collection-context': 'overlay',
        [ITEM_VALUE_ATTR]: item.value,
        'role': 'menuitem',
        'aria-haspopup': 'menu',
        'aria-expanded': open ? 'true' : 'false',
        'aria-controls': ids.content,
        'aria-disabled': itemDisabled(item) ? 'true' : 'false',
        'data-disabled': dataAttr(itemDisabled(item)),
        'data-state': stateAttr,
        // 子层开着时这一条是打开路径：家族按 data-in-path 给与 hover 同档的中性面；data-state 留给箭头
        'data-in-path': dataAttr(open),
        'data-pressed': dataAttr(pressedValue === item.value),
        'onClick': (event: MouseEvent) => {
          if (itemDisabled(item))
            return
          // 点按先把焦点落在触发条目上：活动项跟随交互，父层随后的焦点归位
          // 指向这里而不是旧锚点，不会把刚开的子层判成焦点外移
          const triggerEl = event.currentTarget as HTMLElement
          triggerEl.focus()
          send({ type: 'TOGGLE', focus: 'none' })
        },
        'onPointerenter': (event: PointerEvent) => {
          const el = event.currentTarget as HTMLElement
          if (!isItemDisabled(el))
            focusSafely(el)
        },
        'onKeyDown': (event: KeyboardEvent) => {
          handlers.onKeyDown(event)
          if (event.defaultPrevented || itemDisabled(item))
            return
          const expandKey = prop('dir') === 'rtl' ? 'ArrowLeft' : 'ArrowRight'
          if (event.key === expandKey || event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            send({ type: 'OPEN', focus: 'first' })
          }
        },
        'onKeyUp': handlers.onKeyUp,
        'onBlur': handlers.onBlur,
        'onPointerDown': handlers.onPointerDown,
        'onPointerUp': handlers.onPointerUp,
        'onPointerCancel': handlers.onPointerCancel,
      })
    },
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
      'style': overlayArrowVars('menu', arrowAt),
    }),
  }
}
