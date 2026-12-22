/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { NormalizeProps, PressHandlers, PropTypes, Service } from '@xihan-ui/core'
import type { ContextMenuAnyItemProps, ContextMenuApi, ContextMenuCheckboxItemProps, ContextMenuItemProps, ContextMenuNodeMeta, ContextMenuRadioItemProps, ContextMenuSchema } from './context-menu.types'
import { createPressTracker, dataAttr, ITEM_VALUE_ATTR } from '@xihan-ui/core'
import { CONTEXT_MENU_EN_US } from '../locale/en-US'
import { createMenuFrame, menuNodeMeta } from '../shared/collection/menu-frame'
import { overlayContentMounted } from '../shared/disclosure/disclosure-mount'
import { overlayArrowVars, overlayAvailableSpaceVars, overlayFixedStyle, overlayPositioned } from '../shared/overlay/overlay'
import { resolveTranslations } from '../shared/translations'
import { contextMenuAnatomy, contextMenuItemQuery, contextMenuItemText } from './context-menu.anatomy'
import { CONTEXT_MENU_DEFAULT_PLACEMENT } from './context-menu.machine'

const parts = contextMenuAnatomy.build()

/** 右键那一下的 button 值；它不算「点到别处」。 */
const SECONDARY_BUTTON = 2

/** 把机器状态投影成上下文菜单的各部件属性与命令；值的真源在机器，这里只读不写。 */
export function connectContextMenu<T extends PropTypes>(
  service: Service<ContextMenuSchema>,
  normalize: NormalizeProps<T>,
): ContextMenuApi<T> {
  const { state, prop, send, context, scope } = service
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
  // 整张菜单禁用：触发区不再展开、不拦浏览器自己的右键菜单，条目全部禁用
  const menuDisabled = !!prop('disabled')
  // 触发区里作者内容已有 Tab 位（如可聚焦的画布）：键盘入口归它，菜单键与 Shift+F10 从它冒泡上来
  const innerTabStop = context.get('innerTabStop')

  // collection 推出的条目元信息：显示文本、禁用、语气、标记位与分组都在这里定案，条目部件只报 value
  const collection: ContextMenuNodeMeta[] = (prop('collection') ?? []).map(node => menuNodeMeta(node, contextMenuAnatomy.name))
  const {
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
    itemPointerEnter,
    itemPointerMove,
    itemPointerLeave,
    contentKeyDown,
  } = createMenuFrame(service, {
    name: contextMenuAnatomy.name,
    parts,
    itemQuery: contextMenuItemQuery,
    itemText: contextMenuItemText,
    metaOf: new Map(collection.map(meta => [meta.value, meta])),
    focusedItem: anchor,
    disabled: menuDisabled,
  })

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

  // item / item-text / item-indicator / item-description 共用同一份状态标记，样式层各处一致
  const itemStateAttrs = (item: ContextMenuAnyItemProps): Record<string, string | undefined> => ({
    'data-disabled': dataAttr(itemDisabled(item)),
    // 子部件够不着条目的 :focus 伪类，只能读这个标记
    'data-highlighted': dataAttr(anchor === item.value),
  })

  // 三种条目共用的属性字典：role 与勾选态随种类变，其余（禁用、高亮、按压、点击、键盘、指针）三种一致
  const getChoiceItemProps = (item: ContextMenuAnyItemProps, kind: 'item' | 'checkbox' | 'radio', group?: string): T['element'] => {
    const handlers = press(item)
    const checked = choiceChecked(item, kind, group)
    const closeOnSelect = itemCloseOnSelect(item, kind)
    // 普通条目没有勾选态；勾选与单选条目按选中与否给 checked / unchecked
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
      'onClick': (event: MouseEvent) => itemClick(event, item, kind, group),
      'onFocus': () => send({ type: 'ITEM.FOCUS', value: item.value }),
      'onKeyDown': handlers.onKeyDown,
      'onKeyUp': handlers.onKeyUp,
      'onBlur': handlers.onBlur,
      'onPointerDown': handlers.onPointerDown,
      'onPointerUp': handlers.onPointerUp,
      'onPointerCancel': handlers.onPointerCancel,
      'onPointerenter': (event: PointerEvent) => itemPointerEnter(event, item),
      'onPointerMove': (event: PointerEvent) => itemPointerMove(event, item),
      'onPointerleave': (event: PointerEvent) => itemPointerLeave(event, ids.content),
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
    // 命令式开合：与当前一致就忽略，收起走 CLOSE，展开走 OPEN
    setOpen: (next) => {
      // 已经是目标状态：忽略
      if (next === open)
        return
      // 收起：由机器统一收口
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
      // 关掉的只是菜单：借用作者的节点时 data-disabled 不落上去，免得可用的控件画成禁用的样子
      'data-xh-own': menuDisabled ? 'data-disabled' : undefined,
      // 右键：用光标坐标打开菜单，并拦下浏览器自己的右键菜单
      'onContextMenu': (event: MouseEvent) => {
        // 禁用时浏览器自己的右键菜单照常出现
        if (menuDisabled)
          return
        // 浏览器自带的上下文菜单必须让位，否则两张菜单叠在一起。
        // 指针打开不预落锚点：菜单弹出那一刻不能有条目看着像被选中
        event.preventDefault()
        send({ type: 'CONTEXT.MENU', x: event.clientX, y: event.clientY, focus: 'none' })
      },
      // 按下：层内冒泡忽略、右键忽略；已展开则关闭；触屏与触控笔开始长按计时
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
        // 只在长按计时窗口内上报移动
        if (pressing)
          send({ type: 'PRESS.MOVE', x: event.clientX, y: event.clientY })
      },
      // 抬手与系统打断不看 pressing 标记：它是上一帧的快照，抬手早于重渲就会被漏掉
      'onPointerUp': () => send({ type: 'PRESS.END' }),
      'onPointerCancel': () => send({ type: 'PRESS.END' }),
      // 键盘入口：菜单键或 Shift+F10 打开菜单，菜单锚在触发区起始角并落焦到首个条目
      'onKeyDown': (event: KeyboardEvent) => {
        // 菜单键与 Shift+F10 是右键的键盘等价物（Windows/Linux 桌面惯例）
        const menuKey = event.key === 'ContextMenu' || (event.key === 'F10' && event.shiftKey)
        // 不是菜单键，或整张菜单已禁用：交还给浏览器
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
        // 只有焦点落在 content 自身（而不是后代条目）才算没有活动条目
        if (event.target === event.currentTarget)
          send({ type: 'FOCUS.CLEAR' })
      },
      'onKeyDown': (event: KeyboardEvent) => contentKeyDown(event),
    }),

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
    getCheckboxItemProps: (item: ContextMenuCheckboxItemProps) => getChoiceItemProps({ ...item, kind: 'checkbox' }, 'checkbox'),
    getRadioItemProps: (item: ContextMenuRadioItemProps) => getChoiceItemProps({ ...item, kind: 'radio' }, 'radio', item.group),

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
      // 标记位是纯装饰，语义由条目自己给出
      'aria-hidden': true,
    }),

    getItemDescriptionProps: item => normalize.element({
      ...parts['item-description'].attrs,
      ...itemStateAttrs(item),
      'data-xh-collection-slot': 'description',
    }),

    // 条目文字之前的图标格：装饰态，读屏只念条目文字；勾选与单选的勾在 item-indicator，两格互不相让
    getItemIconProps: item => normalize.element({
      ...parts['item-icon'].attrs,
      ...itemStateAttrs(item),
      'data-xh-collection-slot': 'icon',
      'aria-hidden': true,
    }),

    // 快捷键提示落家族的 shortcut 列（行尾、suffix 之前）。纯装饰：可及名由条目文字承担，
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
