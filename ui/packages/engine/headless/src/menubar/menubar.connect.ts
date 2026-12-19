/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { NavIntent, NormalizeProps, Orientation, PressHandlers, PropTypes, Service } from '@xihan-ui/core'
import type { MenubarAnyItemProps, MenubarApi, MenubarCheckboxItemProps, MenubarNode, MenubarNodeMeta, MenubarRadioItemProps, MenubarSchema, MenubarTriggerProps } from './menubar.types'
import {
  contains,
  createPressTracker,
  dataAttr,
  focusItem,
  isItemDisabled,
  ITEM_VALUE_ATTR,
  itemValue,
  navigateItems,
  navIntentFromKey,
  queryItems,
} from '@xihan-ui/core'
import { MENUBAR_EN_US } from '../locale/en-US'
import { menuChoiceCloses } from '../shared/collection/menu-choice'
import { createMenuFrame, menuNodeKind } from '../shared/collection/menu-frame'
import { overlayArrowVars, overlayAvailableSpaceVars, overlayFixedStyle, overlayPositioned } from '../shared/overlay/overlay'
import { resolveTranslations } from '../shared/translations'
import {
  menubarAnatomy,
  menubarItemQuery,
  menubarItemText,
  menubarTriggerQuery,
} from './menubar.anatomy'
import { MENUBAR_DEFAULT_PLACEMENT } from './menubar.machine'

const parts = menubarAnatomy.build()

/** 把菜单栏机器的状态投影成各部件的属性与事件处理器，并给出命令式 API（开合、勾选值与单选值）。 */
export function connectMenubar<T extends PropTypes>(
  service: Service<MenubarSchema>,
  normalize: NormalizeProps<T>,
): MenubarApi<T> {
  const { context, prop, send, refs, scope } = service
  const translations = resolveTranslations(MENUBAR_EN_US, prop('translations'))
  // cell 初值可能是 undefined，这里归一成 null；有无菜单展开一律看它
  const value = context.get('value') ?? null
  const open = value != null
  const position = context.get('position')
  const placements = context.get('placements')
  const switching = context.get('switching')
  const openedAtMount = context.get('openedAtMount')
  const handoffValue = context.get('handoffValue')
  const placement = position?.placement ?? prop('placement') ?? MENUBAR_DEFAULT_PLACEMENT
  const focusedValue = context.get('focusedValue') ?? null
  const focusedItem = context.get('focusedItem') ?? null
  const orientation = prop('orientation') ?? 'horizontal'
  const dir = prop('dir')
  const menubarDisabled = !!prop('disabled')

  /** 交叉轴：主轴用于 trigger 之间移动，交叉轴用于进入菜单。 */
  const crossAxis: Orientation = orientation === 'horizontal' ? 'vertical' : 'horizontal'

  // collection 推出的节点元信息：显示文本与禁用都在这里定案，部件只报 value。
  // 入口恒为普通条目，条目的语义照菜单族同一套规则归一并校验
  const toMeta = (node: MenubarNode, item: boolean): MenubarNodeMeta => {
    const kind = item ? menuNodeKind(node, menubarAnatomy.name) : 'item'
    return {
      value: node.value,
      kind,
      label: node.label ?? node.value,
      icon: node.icon ?? null,
      description: node.description ?? null,
      shortcut: node.shortcut ?? null,
      keyshortcuts: node.keyshortcuts ?? null,
      disabled: !!node.disabled,
      tone: node.tone ?? null,
      group: node.group ?? null,
      groupLabel: node.groupLabel ?? null,
      separatorBefore: !!node.separatorBefore,
      closeOnSelect: menuChoiceCloses(kind, node.closeOnSelect),
      items: (node.items ?? []).map(child => toMeta(child, true)),
      children: item && node.children?.length ? node.children : null,
      checkboxValue: item && node.children?.length ? node.checkboxValue ?? null : null,
      radioValue: item && node.children?.length ? node.radioValue ?? null : null,
    }
  }
  const collection: MenubarNodeMeta[] = (prop('collection') ?? []).map(node => toMeta(node, false))
  // 入口按 value 索引
  const menuMetaOf = new Map(collection.map(meta => [meta.value, meta]))
  // 条目跨菜单摊平成一张表，条目部件只报自己那一个 value；重名的以先出现的为准
  const itemMetaOf = new Map<string, MenubarNodeMeta>()
  // 各菜单的条目依次并入摊平表
  for (const item of collection.flatMap(meta => meta.items)) {
    // 同名条目已经收录：保留先出现的
    if (!itemMetaOf.has(item.value))
      itemMetaOf.set(item.value, item)
  }

  /** 入口禁用：部件上写的优先，没写就回 collection 里查。 */
  const triggerDisabled = (item: MenubarTriggerProps): boolean =>
    item.disabled ?? menuMetaOf.get(item.value)?.disabled ?? false

  // 条目的禁用、语气与选择都只回查条目那张表：入口不接语气——nav 语境表达的是位置不是动作。
  // 条目的禁用不并入整条菜单栏的禁用，只看条目自己的声明与 collection
  const {
    loop,
    checkboxValue,
    radioValue,
    itemDisabled,
    itemTone,
    itemKeyshortcuts,
    itemCloseOnSelect,
    choiceChecked,
    itemChoice,
    indicatorState,
    groupLabelId,
    itemClick,
    contentKeyDown,
  } = createMenuFrame(service, {
    name: menubarAnatomy.name,
    parts,
    itemQuery: menubarItemQuery,
    itemText: menubarItemText,
    metaOf: itemMetaOf,
    focusedItem,
  })

  // 按压通道：真源是机器 context 里「正被按住的那颗」（trigger / item 按 value 记），每颗各自合成一份跟踪器；
  // Space / Enter 与触屏按住投影 data-pressed，指针按住由 :active 表出，家族配方两者同一档。
  // 部件自身的禁用只有 connect 知道（部件声明或 collection），随 PRESS.START 带给机器的 canPress 守卫
  const pressedPart = context.get('pressedPart')
  const pressedValue = context.get('pressedValue')
  const isPressed = (part: 'trigger' | 'item', value: string): boolean => pressedPart === part && pressedValue === value
  const press = (part: 'trigger' | 'item', value: string, disabled: boolean): PressHandlers => createPressTracker({
    isPressed: () => context.get('pressedPart') === part && context.get('pressedValue') === value,
    onChange: down => send(down ? { type: 'PRESS.START', part, value, disabled } : { type: 'PRESS.END', part, value }),
  })

  const triggerId = (target: string): string => scope.partId(menubarAnatomy.name, `trigger:${target}`)
  const contentId = (target: string): string => scope.partId(menubarAnatomy.name, `content:${target}`)
  const stateAttr = (isOpen: boolean): 'open' | 'closed' => (isOpen ? 'open' : 'closed')

  // item / item-text / item-indicator / item-description 共用同一份状态标记
  const itemStateAttrs = (item: MenubarAnyItemProps): Record<string, string | undefined> => ({
    'data-disabled': dataAttr(itemDisabled(item)),
    // 子部件够不着条目自身的 :focus 伪类，只能读这个标记
    'data-highlighted': dataAttr(focusedItem === item.value),
  })

  /**
   * 顺着 aria-controls 往下找：条目开出来的子菜单也被搬去了浮层落点，
   * 它既不是 root 的后代、也不是本菜单栏那一张浮层的后代。子菜单还能再套子菜单，
   * 所以逐层展开找，深度设上限免得作者把 aria-controls 写成环。
   */
  const withinControlled = (scope: ParentNode | null, node: Node | null, depth: number): boolean => {
    // 没有可查的范围或节点，或层数超限（防 aria-controls 写成环）：认为不在里面
    if (!scope || !node || depth > 4)
      return false
    const doc = (scope as Element).ownerDocument ?? (scope as Document)
    // 范围里每个带 aria-controls 的元素，看它控制的面板
    for (const owner of scope.querySelectorAll('[aria-controls]')) {
      const panel = doc.getElementById(owner.getAttribute('aria-controls') ?? '')
      // aria-controls 指向的面板不存在：跳过
      if (!panel)
        continue
      // 节点就在这块面板里，或在面板里更深一层控制的子面板里
      if (contains(panel, node) || withinControlled(panel, node, depth + 1))
        return true
    }
    return false
  }

  /**
   * 节点算不算还在这套菜单栏里：在 root、当前展开的浮层，或它们经 aria-controls 引出的子菜单里都算。
   * 浮层搬去了 portal 落点、不再是 root 的后代，光问 root 会把「焦点走进菜单」当成离场。
   */
  const withinMenubar = (root: HTMLElement | null, node: Node | null): boolean => {
    // 就在 root 或当前浮层里：直接算在内
    if (contains(root, node) || contains(refs.get('getFloatingEl')(), node))
      return true
    // 焦点走进子菜单不算离场，否则一进去整条菜单栏就收起
    const floating = refs.get('getFloatingEl')()
    return withinControlled(root, node, 0) || withinControlled(floating, node, 0)
  }

  /**
   * 焦点从 owns 认下的节点离开：落点还在这套菜单栏里（trigger 之间、走进浮层、走进子菜单）就不算离场，
   * 否则整条收起。relatedTarget 为 null 按 DOM 语义就是「去了看不见的地方」——落到 body、进了 iframe、
   * 窗口失活（Alt+Tab）——一律算离场，不做区分。
   *
   * 一次离场只由一个部件上报：浮层被搬去了落点，条目的 focusout 走 DOM 树到不了 root，由所在那张 content
   * 自己接；root 只接自己子树里、且不在任何一张 content 里的节点。判据只看 event.target 在 DOM 里的归属，
   * 不依赖事件走的是哪条传播路径——React 的合成 focusout 会沿组件树穿过 Portal 把浮层里的离场也送到 root，
   * 按这条判据 root 认不下它，同一次离场不会报两回（受控宿主只该收到一条 value-change）。
   */
  const leaveIfOutside = (event: FocusEvent, owns: (target: Element) => boolean): void => {
    const target = event.target as Element | null
    // 事件目标不是本部件负责的那一类节点：交给别的部件上报
    if (!target || !owns(target))
      return
    // 落点还在菜单栏里（trigger 之间、浮层、子菜单）：不算离场
    if (withinMenubar(refs.get('getRootEl')(), event.relatedTarget as Node | null))
      return
    send({ type: 'MENUBAR.BLUR' })
  }

  /** 在 trigger 之间走一步并聚焦落点，禁用项跳过但仍可作起点。 */
  const focusTrigger = (from: string | null, intent: NavIntent): void => {
    const target = navigateItems(queryItems(refs.get('getRootEl')(), menubarTriggerQuery), from, intent, { loop })
    const next = itemValue(target)
    // 没找到可停留的入口：不动
    if (next == null)
      return
    focusItem(target)
    // 显式再发一遍，不依赖 focus 事件是否派上
    send({ type: 'TRIGGER.FOCUS', value: next })
  }

  /** 把焦点从 trigger 送进已经展开的那张菜单。 */
  const focusEdgeItem = (intent: 'first' | 'last'): void => {
    const target = navigateItems(queryItems(refs.get('getContentEl')(), menubarItemQuery), null, intent)
    const next = itemValue(target)
    // 菜单里没有可停留的条目：不动
    if (next == null)
      return
    focusItem(target)
    send({ type: 'ITEM.FOCUS', value: next })
  }

  // 菜单栏浮层里普通、勾选、单选三种条目共用的属性：role、选中态、禁用、高亮、按压与各类事件都在这里给
  const getChoiceItemProps = (item: MenubarAnyItemProps, kind: 'item' | 'checkbox' | 'radio', group?: string): T['element'] => {
    const handlers = press('item', item.value, itemDisabled(item))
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
      'data-pressed': dataAttr(isPressed('item', item.value)),
      'data-state': choiceState,
      'data-xh-menu-close-on-select': closeOnSelect ? 'true' : 'false',
      'tabindex': focusedItem === item.value ? 0 : -1,
      'onClick': (event: MouseEvent) => itemClick(event, item, kind, group),
      'onFocus': () => send({ type: 'ITEM.FOCUS', value: item.value }),
      'onKeyDown': handlers.onKeyDown,
      'onKeyUp': handlers.onKeyUp,
      'onBlur': handlers.onBlur,
      'onPointerDown': handlers.onPointerDown,
      'onPointerUp': handlers.onPointerUp,
      'onPointerCancel': handlers.onPointerCancel,
    })
  }

  return {
    value,
    collection,
    open,
    focusedValue,
    focusedItem,
    orientation,
    disabled: menubarDisabled,
    checkboxValue,
    radioValue,
    isCheckboxItemChecked: itemValue => checkboxValue.includes(itemValue),
    isRadioItemChecked: (group, itemValue) => radioValue[group] === itemValue,
    setCheckboxValue: next => send({ type: 'CHECKBOX.VALUE.SET', value: next }),
    setRadioValue: next => send({ type: 'RADIO.VALUE.SET', value: next }),
    isOpen: target => target === value,
    setValue: next => send({ type: 'VALUE.SET', value: next }),

    /** 根为 role=menubar，只管 Tab 位兜底与焦点离场。 */
    getRootProps: () => normalize.element({
      ...parts.root.attrs,
      'role': 'menubar',
      // menubar 的名字不从内容来：不给这一句，读屏念到的就是一个没有名字的菜单栏
      'aria-label': translations.root,
      'aria-orientation': orientation,
      'aria-disabled': menubarDisabled ? 'true' : 'false',
      'data-orientation': orientation,
      'data-state': stateAttr(open),
      'data-tone': prop('tone'),
      'data-size': prop('size'),
      'data-disabled': dataAttr(menubarDisabled),
      // 仅作者显式给出时才写，避免切断从祖先继承的方向
      'dir': prop('dir'),
      // roving tabindex：判据只能用 focusedValue，展开项可能是程序化设的或指向已删的 trigger，那时没有 trigger 认领 tabindex=0
      'tabindex': focusedValue == null ? 0 : -1,
      // 根节点得焦：把焦点转交给某个入口
      'onFocus': (event: FocusEvent) => {
        const root = event.currentTarget as HTMLElement
        // 只接管从菜单栏外进来的焦点
        if (withinMenubar(root, event.relatedTarget as Node | null))
          return
        const triggers = queryItems(root, menubarTriggerQuery)
        // 优先落到展开项或 roving 锚点的 trigger，取不到则退回首个可停留 trigger
        const target = triggers.find(el => itemValue(el) === (focusedValue ?? value) && !isItemDisabled(el))
          ?? navigateItems(triggers, null, 'first', { loop })
        focusItem(target)
      },
      // 焦点在菜单栏内部换落点不算离场，走进浮层也算内部。浮层留在原地没搬走时条目的 focusout 也冒泡到这里，
      // 那一程归它自己那张 content 上报，root 不重复认领
      'onFocusOut': (event: FocusEvent) => {
        const root = event.currentTarget as HTMLElement
        leaveIfOutside(event, target => contains(root, target) && !target.closest(parts.content.selector))
      },
    }),

    /** 键盘处理挂在 trigger 上，而非 root。 */
    getTriggerProps: (item) => {
      const isOpen = item.value === value
      const disabled = menubarDisabled || triggerDisabled(item)
      const handlers = press('trigger', item.value, triggerDisabled(item))
      return normalize.button({
        ...parts.trigger.attrs,
        // 导航与配对的身份标记
        [ITEM_VALUE_ATTR]: item.value,
        'id': triggerId(item.value),
        'type': 'button',
        'role': 'menuitem',
        'aria-haspopup': 'menu',
        'aria-expanded': isOpen ? 'true' : 'false',
        'aria-controls': contentId(item.value),
        // 用 aria-disabled 而非原生 disabled，禁用项仍可聚焦、仍留在方向键行程里
        'aria-disabled': disabled ? 'true' : 'false',
        'data-state': stateAttr(isOpen),
        'data-disabled': dataAttr(disabled),
        // 入口归 Collection Item 展开路径 / 打开中：面、字色、光标与按压时间线由家族按 nav 语境给；
        // 展开着的那一张投影 data-in-path（与菜单的子菜单入口同法），家族按它给与 hover 同档的中性面。
        // data-state open / closed 仍保留给箭头与 positioner
        'data-xh-collection-item': '',
        'data-xh-collection-size': prop('size') ?? 'md',
        'data-xh-collection-context': 'nav',
        'data-in-path': dataAttr(isOpen),
        // Space / Enter 与触屏按住投影 data-pressed，家族的按下面同时认它与指针 :active；与开合互不影响
        'data-pressed': dataAttr(isPressed('trigger', item.value)),
        // roving tabindex：整条菜单栏只有锚点 trigger 留在 Tab 序列内
        'tabindex': focusedValue === item.value ? 0 : -1,
        /** 已有菜单展开时掠过即切换，并把焦点搬到被掠过的 trigger 上。 */
        'onPointerEnter': (event: PointerEvent) => {
          // 入口禁用，或此刻没有菜单展开：掠过不换菜单
          if (disabled || !open)
            return
          focusItem(event.currentTarget as HTMLElement)
          send({ type: 'TRIGGER.POINTER', value: item.value })
        },
        // 禁用项被聚焦也记锚点作为方向键起点，禁用声明一并带上
        'onFocus': () => send({ type: 'TRIGGER.FOCUS', value: item.value, disabled }),
        // 点击入口：切换它的菜单开合
        'onClick': () => {
          // 入口禁用：点击无效
          if (!disabled)
            send({ type: 'TRIGGER.TOGGLE', value: item.value })
        },
        'onKeyUp': handlers.onKeyUp,
        'onBlur': handlers.onBlur,
        'onPointerDown': handlers.onPointerDown,
        'onPointerUp': handlers.onPointerUp,
        'onPointerCancel': handlers.onPointerCancel,
        // 入口上的键盘：主轴方向键与 Home/End 在入口之间移动，交叉轴方向键展开菜单，Enter 与空格切换开合
        'onKeyDown': (event: KeyboardEvent) => {
          handlers.onKeyDown(event)
          // 整条菜单栏禁用：不响应导航与开合
          if (menubarDisabled)
            return
          // 主轴：在 trigger 之间移动，Home/End 跳首尾项
          const move = navIntentFromKey(event, { axis: orientation, dir })
          // 是主轴方向键或 Home/End：焦点移到相邻（或首尾）入口，展开项随之切换
          if (move) {
            event.preventDefault()
            focusTrigger(item.value, move)
            return
          }
          // 入口自己被禁用：不能展开
          if (triggerDisabled(item))
            return
          // 交叉轴：展开本项并落到菜单首/末项；已展开则直接把焦点送进去
          const cross = navIntentFromKey(event, { axis: crossAxis, dir, home: false })
          // 是交叉轴方向键：展开本项并把焦点落到菜单首项或末项
          if (cross) {
            event.preventDefault()
            const edge = cross === 'prev' ? 'last' : 'first'
            // 本项已展开：直接把焦点送进菜单；否则发展开事件，落点随事件带上
            if (isOpen)
              focusEdgeItem(edge)
            else
              send({ type: 'TRIGGER.OPEN', value: item.value, focus: edge })
            return
          }
          // 吞掉 Enter/Space，避免按钮默认行为再合成一次 click
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            // 按住不放会连发 keydown，这是切换：重复执行会来回翻转
            if (event.repeat)
              return
            send({ type: 'TRIGGER.TOGGLE', value: item.value })
          }
        },
      })
    },

    // 每张菜单各有一个定位层，开合与落位都只看它自己的那份状态
    getPositionerProps: (item) => {
      const isOpen = item.value === value
      // 坐标取本菜单名下的那份，不取共享份：换菜单时共享份立刻归新菜单所有，
      // 正在收起的那张若从共享份取会当场归零，退场动画就在视口左上角播
      const placed = placements[item.value]
      return normalize.element({
        ...parts.positioner.attrs,
        // 定位层被搬到 portal 落点，继承不到作者子树上的方向；作者没给就不写，交给落点处的继承
        'dir': prop('dir'),
        [ITEM_VALUE_ATTR]: item.value,
        // 浮层不在 root 之内，语气与尺寸这两轴得在这里再打一遍
        'data-tone': prop('tone'),
        'data-size': prop('size'),
        'data-state': stateAttr(isOpen),
        'data-placement': isOpen ? placement : undefined,
        // 锚点被滚出可视区时引擎置 hidden
        'data-hidden': dataAttr(placed?.hidden),
        // 落位才露：按本菜单名下那份判。收起中的留着账，退场可见；展开前清过账，先藏
        'data-positioned': dataAttr(overlayPositioned(placed)),
        'style': {
          ...overlayFixedStyle(placed),
          // content 继承这个高度上限，超出的条目在菜单内部滚
          ...overlayAvailableSpaceVars('menubar', isOpen ? placed : undefined),
        },
      })
    },

    /** 菜单内的键盘在 content 上靠冒泡统一处理，Escape 由消解层负责。 */
    getContentProps: (item) => {
      const isOpen = item.value === value
      // 交接：新菜单落位前上一张保持显示——否则两张之间有一到几帧空档，快速掠过成频闪
      const holding = !isOpen && switching && item.value === handoffValue
      return normalize.element({
        ...parts.content.attrs,
        // 锚定瞬态浮层的内容面：皮肤按材质家族配方画 frosted 四件套与 1px 顶光
        'data-xh-material': 'frosted',
        [ITEM_VALUE_ATTR]: item.value,
        'id': contentId(item.value),
        // 换张进行中两侧都带上：新开的不播进场、收起的不播退场，瞬时换张。
        // 挂载时就展开着的那张属于首帧，同样直接呈现；首次展开与末次收起不带，动画照常
        'data-instant': dataAttr(switching || (isOpen && openedAtMount)),
        'role': 'menu',
        'aria-labelledby': triggerId(item.value),
        // Tab 位归锚点条目，展开却无锚点时由容器兜底
        'tabindex': isOpen && focusedItem == null ? 0 : -1,
        'data-state': stateAttr(isOpen),
        'data-placement': isOpen ? placement : undefined,
        // 交接或 Presence 退场保留视觉节点时，非活动菜单立即撤出交互与可访问树。
        'inert': !isOpen || undefined,
        'aria-hidden': !isOpen || undefined,
        // 收起时留在 DOM 只隐藏；交接中的那张先不藏，等新菜单落位同帧换掉
        'hidden': (!isOpen && !holding) || undefined,
        // 浮层搬去了落点，条目的 focusout 走 DOM 树到不了 root：焦点从这张菜单离开整条菜单栏，由它替 root 判。
        // 只认自己子树里的节点：子菜单的浮层另有落点，它的离场归子层的 menu 机器
        'onFocusOut': (event: FocusEvent) => {
          const content = event.currentTarget as HTMLElement
          leaveIfOutside(event, target => contains(content, target))
        },
        'onKeyDown': (event: KeyboardEvent) => contentKeyDown(event, {
          // 左右键把焦点移到相邻 trigger，展开项随之切换
          crossKey: (key) => {
            const across = navIntentFromKey(key, { axis: 'horizontal', dir, home: false })
            // 不是横向方向键：不处理，交回通用键盘处理
            if (!across)
              return false
            key.preventDefault()
            focusTrigger(item.value, across)
            return true
          },
        }),
      })
    },

    // 条目走 Collection Item 的 overlay 语境（锚定浮层）：悬停 / 键盘高亮（data-highlighted）/ 按下面与禁用面
    // （aria-disabled）由家族给；菜单没有持久选中，浮层选中面永不命中。子菜单触发项由子层的 menu 机器
    // 合并同一批标记并按开合报 data-in-path
    getItemProps: (item) => {
      const declared = itemChoice(item)
      const choice = getChoiceItemProps(declared.item, declared.kind, declared.group)
      return normalize.element({
        'data-xh-collection-item': '',
        'data-xh-collection-context': 'overlay',
        ...choice as Record<string, unknown>,
      })
    },
    getCheckboxItemProps: (item: MenubarCheckboxItemProps) => getChoiceItemProps({ ...item, kind: 'checkbox' }, 'checkbox'),
    getRadioItemProps: (item: MenubarRadioItemProps) => getChoiceItemProps({ ...item, kind: 'radio' }, 'radio', item.group),

    getItemTextProps: item => normalize.element({
      ...parts['item-text'].attrs,
      ...itemStateAttrs(item),
      'data-xh-collection-slot': 'text',
    }),

    // 对号：只在勾选与单选条目上，落家族的 indicator 列（行尾，按选中态显隐）；行首内容归 item-icon
    getItemIndicatorProps: item => normalize.element({
      ...parts['item-indicator'].attrs,
      ...itemStateAttrs(item),
      'data-xh-collection-slot': 'indicator',
      'data-state': indicatorState(item),
      'data-xh-menu-choice-indicator': item.kind === 'checkbox' || item.kind === 'radio' ? item.kind : undefined,
      // 标记位是纯装饰
      'aria-hidden': true,
    }),

    getItemDescriptionProps: item => normalize.element({
      ...parts['item-description'].attrs,
      ...itemStateAttrs(item),
      'data-xh-collection-slot': 'description',
    }),

    // 条目文字之前的图标格：装饰态，读屏只念条目文字；
    // 勾选与单选的勾在 item-indicator，两格互不相让
    getItemIconProps: item => normalize.element({
      ...parts['item-icon'].attrs,
      ...itemStateAttrs(item),
      'data-xh-collection-slot': 'icon',
      'aria-hidden': true,
    }),

    // 快捷键提示落家族的 shortcut 列（行尾、suffix 之前）。纯装饰：读屏念到的是命令本身，连打检索也只取 item-text，按键记号不进检索串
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
      // 分隔线恒横跨菜单
      'aria-orientation': 'horizontal',
    }),

    getGroupProps: group => normalize.element({
      ...parts.group.attrs,
      'role': 'group',
      // 分组标题靠 aria-labelledby 关联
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

    // 箭头指向那张菜单自己的锚点：落点取本菜单名下那份坐标，不取共享份
    getArrowProps: (menu) => {
      const arrowAt = placements[menu.value]?.arrow
      return normalize.element({
        ...parts.arrow.attrs,
        'aria-hidden': true,
        'data-placement': placement,
        // 箭头交叉轴上的落点由定位引擎给：上下两侧走行内轴、左右两侧走块轴。
        // 两根轴每帧都写，翻面后另一根不会留着上一帧的值；空串即撤掉声明，皮肤退回居中
        'style': overlayArrowVars('menubar', arrowAt),
      })
    },
  }
}
