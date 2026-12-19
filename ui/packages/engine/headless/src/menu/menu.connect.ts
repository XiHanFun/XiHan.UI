/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { NormalizeProps, PressHandlers, PropTypes, Service } from '@xihan-ui/core'
import type { MenuAnyItemProps, MenuApi, MenuCheckboxItemProps, MenuItemProps, MenuNodeMeta, MenuRadioItemProps, MenuSchema } from './menu.types'
import { createPressTracker, dataAttr, focusSafely, inlineArrowKeys, isItemDisabled, ITEM_VALUE_ATTR, navIntentFromKey } from '@xihan-ui/core'
import { createMenuFrame, menuNodeMeta } from '../shared/collection/menu-frame'
import { overlayContentMounted } from '../shared/disclosure/disclosure-mount'
import { disabledByFieldset } from '../shared/dom/fieldset-disabled'
import { createRestedEnter } from '../shared/dom/pointer-rest'
import { overlayArrowVars, overlayAvailableSpaceVars, overlayFixedStyle, overlayPositioned } from '../shared/overlay/overlay'
import { menuAnatomy, menuItemQuery, menuItemText } from './menu.anatomy'
import { menuFallbackPlacement } from './menu.machine'

const parts = menuAnatomy.build()

// 子菜单入口的欠账：同一个节点上还挂着父层条目的那一套，各记各的
const restedEnter = createRestedEnter()

/** 把菜单机器的状态投影成各部件的属性与事件处理器，并给出命令式 API（开合、勾选值与单选值）。 */
export function connectMenu<T extends PropTypes>(
  service: Service<MenuSchema>,
  normalize: NormalizeProps<T>,
): MenuApi<T> {
  const { state, prop, send, context, scope } = service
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
  const dir = prop('dir')
  const menuDisabled = !!prop('disabled')
  // 只因原生 fieldset 而禁用时，里面的原生控件已由浏览器停用，不另写 disabled
  const nativeDisabled = menuDisabled && !disabledByFieldset(prop)

  // collection 推出的条目元信息：显示文本、禁用、逐条语气与分组都在这里定案，条目部件只报 value
  const collection: MenuNodeMeta[] = (prop('collection') ?? []).map(node => menuNodeMeta(node, menuAnatomy.name))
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
    name: menuAnatomy.name,
    parts,
    itemQuery: menuItemQuery,
    itemText: menuItemText,
    metaOf: new Map(collection.map(meta => [meta.value, meta])),
    focusedItem: anchor,
    disabled: menuDisabled,
  })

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

  // 命令式开合：打开时焦点落在首项
  const setOpen = (next: boolean): void => {
    // 已经是目标状态：不发事件
    if (next !== open)
      send(next ? { type: 'OPEN', focus: 'first' } : { type: 'CLOSE' })
  }

  // 普通、勾选、单选三种条目共用的属性：role、选中态、禁用、高亮、按压与各类事件都在这里给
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
      'data-xh-glyph': '',
      'id': ids.trigger,
      'type': 'button',
      // 按钮里只有图标时名字写在这里；没写就不带这个键：触发器常被合并到别家的按钮上（标签页、工具条的「更多」钮），
      // 合并时 undefined 也会把那颗钮自己的名字盖掉
      ...(prop('translations')?.trigger == null ? {} : { 'aria-label': prop('translations')?.trigger }),
      'aria-haspopup': 'menu',
      'aria-expanded': open ? 'true' : 'false',
      'aria-controls': ids.content,
      'disabled': nativeDisabled || undefined,
      'data-state': stateAttr,
      'data-disabled': dataAttr(menuDisabled),
      // 点触发器切换开合，打开后焦点落首项
      'onClick': () => {
        // 整个菜单禁用：点击无效
        if (!menuDisabled)
          send({ type: 'TOGGLE', focus: 'first' })
      },
      // 触发器上的键盘：上下方向键打开并落到首项或末项，Enter 与空格打开并落首项
      'onKeydown': (event: KeyboardEvent) => {
        // 整个菜单禁用：忽略按键
        if (menuDisabled)
          return
        // 纵向轴且不收 Home/End：ArrowDown 从首个条目进、ArrowUp 从末个进
        const intent = navIntentFromKey(event, { axis: 'vertical', home: false })
        // 按的是上下方向键：向上从末项进，向下从首项进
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
        // 只认 content 自己得焦；条目得焦由条目自己上报
        if (event.target === event.currentTarget)
          send({ type: 'FOCUS.CLEAR' })
      },
      'onKeydown': (event: KeyboardEvent) => contentKeyDown(event, {
        // 子菜单：朝触发器方向的横向键收回本层，焦点还给触发条目
        crossKey: (key) => {
          // 根菜单，或按的不是朝触发器方向的横向键：不处理，交回通用键盘处理
          if (!submenu || key.key !== inlineArrowKeys(dir).backward)
            return false
          key.preventDefault()
          send({ type: 'CLOSE' })
          return true
        },
      }),
    }),
    // 条目走 Collection Item 的 overlay 语境（锚定浮层）：悬停 / 键盘高亮（data-highlighted）/ 按下面与禁用面
    // （aria-disabled）由家族给；菜单没有持久选中，浮层选中面永不命中
    getItemProps: (item) => {
      const declared = itemChoice(item)
      const choice = getChoiceItemProps(declared.item, declared.kind, declared.group)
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
        // 点击触发条目：先把焦点落到这一条上，再切换子菜单开合（不预选子层条目）
        'onClick': (event: MouseEvent) => {
          // 条目被禁用：点击无效
          if (itemDisabled(item))
            return
          // 点按先把焦点落在触发条目上：活动项跟随交互，父层随后的焦点归位
          // 指向这里而不是旧锚点，不会把刚开的子层判成焦点外移
          const triggerEl = event.currentTarget as HTMLElement
          triggerEl.focus()
          send({ type: 'TOGGLE', focus: 'none' })
        },
        // 指针划过触发条目：把焦点搬到它上面
        'onPointerenter': (event: PointerEvent) => {
          const el = event.currentTarget as HTMLElement
          // 禁用的条目不抢焦点；键盘把父层滚走、鼠标其实没动的先欠着
          if (!isItemDisabled(el) && !restedEnter.skip(event))
            focusSafely(el)
        },
        // 欠着一次划入、这回鼠标真的动了：补上搬焦点
        'onPointerMove': (event: PointerEvent) => {
          const el = event.currentTarget as HTMLElement
          if (!isItemDisabled(el) && restedEnter.resume(event))
            focusSafely(el)
        },
        // 键盘：先走按压跟踪；前进方向键、Enter、空格展开子菜单并落在首项
        'onKeyDown': (event: KeyboardEvent) => {
          handlers.onKeyDown(event)
          // 已被按压跟踪处理，或条目被禁用：不展开
          if (event.defaultPrevented || itemDisabled(item))
            return
          const expandKey = inlineArrowKeys(prop('dir')).forward
          // 前进方向键（从左到右为右键，从右到左为左键）、Enter、空格都展开子层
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
