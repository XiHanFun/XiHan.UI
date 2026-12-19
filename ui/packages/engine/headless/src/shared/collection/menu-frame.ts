/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 菜单族（Menu / ContextMenu / Menubar）连接层的共同骨架：条目元信息的归一与回查、选择与勾选判定、
// 方向键与连打检索的落点、确认键与 content 上的键盘分派、指针掠过条目时的焦点搬运。
// 它只算值、只给动作，不产出任何 DOM 属性——属性字典由三个组件各自的 connect 写，
// 门禁按「哪份 connect 发了哪些属性」逐组件对账，属性得写在组件自己那份文件里。

import type { AnatomyPart, Direction, ItemQuery, MachineSchema, NavIntent, Service, Typeahead } from '@xihan-ui/core'
import type { MenuNode, MenuNodeMeta } from '../../menu/menu.types'
import type { MenuCheckboxItemProps, MenuChoiceKind, MenuRadioItemProps, MenuRadioValue } from './menu-choice'
import { focusItem, focusSafely, hasCommandModifier, indexOfValue, isItemDisabled, itemValue, matchTypeahead, navigateItems, navIntentFromKey, queryItems } from '@xihan-ui/core'
import { createRestedEnter } from '../dom/pointer-rest'
import { menuChoiceCloses } from './menu-choice'

// 指针亲手点亮过的条目：pointerleave 只收自己点的漆，键盘建立的锚点被指针路过不受影响
const pointerHot = new WeakSet<Element>()

// 鼠标没动时跳过的进入，等鼠标在条目里真的动了再补
const restedEnter = createRestedEnter()

/** 三个菜单组件的机器都备着的那几样：骨架只读这些，只发三家同形的事件。 */
export interface MenuFrameSchema extends MachineSchema {
  props: {
    loop?: boolean
    dir?: Direction
    typeahead?: boolean
  }
  context: {
    checkboxValue: string[]
    radioValue: MenuRadioValue
  }
  refs: {
    typeahead: Typeahead
  }
}

/** 条目部件的声明：值必须给，禁用可逐条覆盖。三个组件的条目声明都是这一形。 */
export interface MenuFrameItem {
  value: string
  disabled?: boolean
}

/** 适配器写入条目上下文的已判别声明；kind 不作为各部件自己的公开 prop。 */
export type MenuFrameAnyItem
  = | (MenuFrameItem & { kind?: 'item' })
    | (MenuCheckboxItemProps & { kind: 'checkbox' })
    | (MenuRadioItemProps & { kind: 'radio' })

/** 骨架回查条目元信息时用到的那几样；三个组件的条目元信息都带着。 */
export type MenuFrameItemMeta = Pick<MenuNodeMeta, 'kind' | 'disabled' | 'tone' | 'keyshortcuts' | 'group' | 'closeOnSelect'>

/** 按 collection 补成已判别声明的条目：getItemProps 据此按勾选、单选或普通条目铺。 */
export interface MenuFrameChoice {
  item: MenuFrameAnyItem
  kind: MenuChoiceKind
  group: string | undefined
}

export interface MenuFrameOptions {
  /** 组件的解剖名：分组标题的 id 由它派生，报错文案也用它。 */
  name: string
  /** 解剖的 item 与 group 部件：确认键从焦点处往上找条目与所在的单选组。 */
  parts: Readonly<Record<'item' | 'group', AnatomyPart>>
  /** 条目集合的查询：方向键与连打检索都在事件那一刻按它现查。 */
  itemQuery: ItemQuery
  /** 条目用于连打检索的文本。 */
  itemText: (el: HTMLElement) => string
  /** collection 推出的条目元信息，按 value 索引；没有 collection 时为空表。 */
  metaOf: ReadonlyMap<string, MenuFrameItemMeta>
  /** roving tabindex 与方向键起点共用的条目锚点；收起时为 null。 */
  focusedItem: string | null
  /** 整张禁用：条目一律算禁用。不给时只看条目自己的声明与 collection。 */
  disabled?: boolean
}

export interface MenuContentKeyOptions {
  /**
   * 纵向导航之前先交给组件的横向键：子菜单朝触发器方向收回本层、菜单栏换到相邻入口。
   * 返回 true 表示这个键已接走，其余分派不再进行。
   */
  crossKey?: (event: KeyboardEvent) => boolean
}

/** 骨架对外露出的那一面：算好的值与动作，三个组件的 connect 据此写属性。 */
export interface MenuFrame {
  /** 方向键到达末尾是否回绕。 */
  loop: boolean
  checkboxValue: readonly string[]
  radioValue: Readonly<MenuRadioValue>
  /** 条目禁用：整张禁用一票通过，否则部件上写的优先，没写就回 collection 里查。 */
  itemDisabled: (item: MenuFrameItem) => boolean
  /**
   * 条目语气：只认 collection 里这一条自己写的那族色，整张的 tone 不下发。
   * 没有 collection 时返回 undefined，作者直接写在条目部件上的 data-tone 原样留着
   * （连接层发 undefined 表示「这一条我不给」，不撤作者写过的属性）。
   */
  itemTone: (item: MenuFrameItem) => string | undefined
  /** 条目在数据里写的 aria-keyshortcuts；手写部件时作者直接写在节点上，这里不给。 */
  itemKeyshortcuts: (item: MenuFrameItem) => string | undefined
  /** 激活后收不收：部件上写的优先，没写就回 collection 里查，都没写按条目语义取缺省。 */
  itemCloseOnSelect: (item: MenuFrameAnyItem, kind: MenuChoiceKind) => boolean
  /** 勾选与单选条目此刻是否选中；普通条目恒为 false。单选条目缺 group 即抛错。 */
  choiceChecked: (item: MenuFrameAnyItem, kind: MenuChoiceKind, group?: string) => boolean
  /** 按 collection 把条目部件补成已判别的声明：数据里写成勾选或单选的按那一种铺，其余是普通条目。 */
  itemChoice: (item: MenuFrameItem) => MenuFrameChoice
  /** 对号位的选中态：只在勾选与单选条目上有值。 */
  indicatorState: (item: MenuFrameAnyItem) => 'checked' | 'unchecked' | undefined
  /** 分组标题的 id：分组标题不是条目，group 只能靠 aria-labelledby 挂上它。 */
  groupLabelId: (group: string) => string
  /** 条目的点击：子菜单触发条目（带 aria-haspopup）归子层管，禁用的不选。 */
  itemClick: (event: MouseEvent, item: MenuFrameAnyItem, kind: MenuChoiceKind, group?: string) => void
  /** 指针移入条目：焦点搬过去并记下这是指针点的漆；禁用的、已是锚点的与鼠标其实没动的不动。 */
  itemPointerEnter: (event: PointerEvent, item: MenuFrameItem) => void
  /** 指针在条目里移动：移入那次因鼠标没动被跳过的，这时补上。 */
  itemPointerMove: (event: PointerEvent, item: MenuFrameItem) => void
  /**
   * 指针离开自己点亮的那一条、且移出了这张菜单的 content：焦点退回 content，锚点随之清空。
   * 触屏、键盘建立的锚点与子层开着的触发条目不动。
   */
  itemPointerLeave: (event: PointerEvent, contentId: string) => void
  /** content 上的键盘分派：纵向键搬焦点、Tab 收起、连打检索、确认键选中；Escape 归消解层。 */
  contentKeyDown: (event: KeyboardEvent, options?: MenuContentKeyOptions) => void
}

/**
 * 条目语义的归一与校验：普通命令缺省为 item；单选条目必须声明 group，子菜单的入口只能是普通条目。
 * name 是组件的解剖名，只进报错文案。
 */
export function menuNodeKind(node: Pick<MenuNode, 'value' | 'kind' | 'group' | 'children'>, name: string): MenuChoiceKind {
  const kind = node.kind ?? 'item'
  // 单选条目没写 group：报错
  if (kind === 'radio' && !node.group)
    throw new RangeError(`[xh] ${name} radio item ${JSON.stringify(node.value)} 必须声明非空 group`)
  // 带子菜单的条目只能是普通条目
  if (node.children?.length && kind !== 'item')
    throw new RangeError(`[xh] ${name} ${kind} item ${JSON.stringify(node.value)} 不能带 children：子菜单的入口只能是普通条目`)
  return kind
}

/** collection 推出的条目元信息：显示文本、禁用、语气、标记位与分组都在这里定案，条目部件只报 value。 */
export function menuNodeMeta(node: MenuNode, name: string): MenuNodeMeta {
  const kind = menuNodeKind(node, name)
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
}

/**
 * 菜单族（Menu、ContextMenu、Menubar）共用的连接层骨架：每次渲染调用一次。
 * 算出条目的禁用 / 勾选 / 语气等展示事实，并提供条目点击、指针移入移出与内容区键盘的统一处理，
 * 返回 MenuFrame。
 */
export function createMenuFrame<S extends MenuFrameSchema>(service: Service<S>, options: MenuFrameOptions): MenuFrame {
  const { context, prop, send, refs, scope } = service
  const { name, parts, itemQuery, itemText, metaOf, focusedItem } = options
  const menuDisabled = !!options.disabled
  const loop = prop('loop') ?? true
  const dir = prop('dir')
  const typeaheadOn = prop('typeahead') ?? true
  const checkboxValue = context.get('checkboxValue')
  const radioValue = context.get('radioValue')

  const itemDisabled = (item: MenuFrameItem): boolean =>
    menuDisabled || (item.disabled ?? metaOf.get(item.value)?.disabled ?? false)

  const itemCloseOnSelect = (item: MenuFrameAnyItem, kind: MenuChoiceKind): boolean =>
    ('closeOnSelect' in item ? item.closeOnSelect : undefined)
    ?? metaOf.get(item.value)?.closeOnSelect
    ?? menuChoiceCloses(kind, undefined)

  const selectItem = (item: MenuFrameAnyItem, kind: MenuChoiceKind, group?: string): void => {
    send({ type: 'ITEM.SELECT', value: item.value, kind, group, close: itemCloseOnSelect(item, kind) } as S['event'])
  }

  /** 方向键落点：条目集合只在事件那一刻读，顺序即文档序；起点用锚点，禁用条目自动跳过。 */
  const navigate = (content: HTMLElement, intent: NavIntent): void => {
    const target = navigateItems(queryItems(content, itemQuery), focusedItem, intent, { loop })
    const next = itemValue(target)
    // 没有可去的条目（全部禁用或原地不动）：保持原状
    if (next == null)
      return
    focusItem(target)
    send({ type: 'ITEM.FOCUS', value: next } as S['event'])
  }

  /** 连打检索落点：从当前锚点的下一个绕一圈找，禁用条目跳过；未命中保持原状。 */
  const focusMatch = (content: HTMLElement, query: string): void => {
    const items = queryItems(content, itemQuery)
    const target = matchTypeahead(items, indexOfValue(items, focusedItem), query, {
      text: itemText,
      skip: isItemDisabled,
    })
    const next = itemValue(target)
    // 没有命中的条目：保持原状
    if (next == null)
      return
    focusItem(target)
    send({ type: 'ITEM.FOCUS', value: next } as S['event'])
  }

  /** 确认键：认焦点当下所在的条目，自报禁用的不认；带 aria-haspopup 的是子菜单入口，它自己管展开，父层不把它当可选中的条目。 */
  const activate = (event: KeyboardEvent): void => {
    const item = (event.target as HTMLElement).closest<HTMLElement>(parts.item.selector)
    const next = itemValue(item)
    // 焦点不在条目上、条目没有值或已禁用、或是子菜单入口（它自己管展开）：不当作选中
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
    } as S['event'])
  }

  /** 焦点跟到指针所在的条目，并记为指针带来的 */
  const followPointer = (event: PointerEvent, item: MenuFrameItem): void => {
    const el = event.currentTarget as HTMLElement
    // 禁用，或已经是焦点锚点：不处理
    if (isItemDisabled(el) || focusedItem === item.value)
      return
    pointerHot.add(el)
    focusSafely(el)
  }

  return {
    loop,
    checkboxValue,
    radioValue,
    itemDisabled,
    itemTone: item => metaOf.get(item.value)?.tone ?? undefined,
    itemKeyshortcuts: item => metaOf.get(item.value)?.keyshortcuts ?? undefined,
    itemCloseOnSelect,

    // 条目是否处于勾选态：复选看 checkboxValue，单选看所属组的值，普通条目恒为 false
    choiceChecked: (item, kind, group) => {
      // 复选条目：看复选值里有没有它
      if (kind === 'checkbox')
        return checkboxValue.includes(item.value)
      if (kind === 'radio') {
        // 单选条目没写 group：报错
        if (!group)
          throw new RangeError(`[xh] ${name} radio item ${JSON.stringify(item.value)} 必须声明非空 group`)
        return radioValue[group] === item.value
      }
      return false
    },

    itemChoice: (item) => {
      const meta = metaOf.get(item.value)
      return {
        item: meta?.kind === 'checkbox' ? { ...item, kind: 'checkbox' } : meta?.kind === 'radio' ? { ...item, kind: 'radio', group: meta.group ?? '' } : { ...item, kind: 'item' },
        kind: meta?.kind ?? 'item',
        group: meta?.kind === 'radio' ? (meta.group ?? '') : undefined,
      }
    },

    indicatorState: item => item.kind === 'checkbox'
      ? (checkboxValue.includes(item.value) ? 'checked' : 'unchecked')
      : item.kind === 'radio'
        ? (radioValue[item.group] === item.value ? 'checked' : 'unchecked')
        : undefined,

    groupLabelId: group => scope.partId(name, `group-label:${group}`),

    // 条目点击：子菜单入口（带 aria-haspopup）自己管展开，不选中；其余条目可用才选中
    itemClick: (event, item, kind, group) => {
      // 子菜单入口：它自己管展开，不选中
      if ((event.currentTarget as HTMLElement).hasAttribute('aria-haspopup'))
        return
      // 可用才选中
      if (!itemDisabled(item))
        selectItem(item, kind, group)
    },

    // 指针移入条目：把焦点跟到这一条；键盘把菜单滚走、鼠标其实没动的先欠着，焦点留在键盘那一条
    itemPointerEnter: (event, item) => {
      if (!restedEnter.skip(event))
        followPointer(event, item)
    },

    // 指针在条目里移动：欠着一次移入才补，其余不处理
    itemPointerMove: (event, item) => {
      if (restedEnter.resume(event))
        followPointer(event, item)
    },

    // 指针移出条目：焦点是指针带来的、子菜单没展开、也没移进内容区别处时，把焦点收回内容区本身
    itemPointerLeave: (event, contentId) => {
      const el = event.currentTarget as HTMLElement
      // 触屏，或这一条的焦点不是指针带来的：不处理
      if (event.pointerType === 'touch' || !pointerHot.delete(el))
        return
      // 子菜单展开着，或焦点已不在这一条上：不处理
      if (el.getAttribute('aria-expanded') === 'true' || el.ownerDocument.activeElement !== el)
        return
      const content = el.ownerDocument.getElementById(contentId)
      // 找不到内容区，或指针移进了内容区里的别处（那里会自己接焦点）：不处理
      if (!content || content.contains(event.relatedTarget as Node | null))
        return
      content.focus()
    },

    // 内容区键盘：先放过子层已处理的键，再依次尝试跨层键、纵向导航、Tab 收起、连打检索、Enter / 空格确认
    contentKeyDown: (event, keyOptions) => {
      // 子菜单已经处理掉的键不再由本层接管：子层的收回键与 Escape 都会冒泡上来
      if (event.defaultPrevented)
        return
      const content = event.currentTarget as HTMLElement
      // 调用方的跨层键（如展开 / 收回子菜单）已接走
      if (keyOptions?.crossKey?.(event))
        return
      // 条目导航恒走纵轴，Home/End 跳本张菜单的首/末个可用条目；左右键返回 null，没被上面接走就放行给页面
      const intent = navIntentFromKey(event, { axis: 'vertical', dir })
      // 命中纵向导航键：移动焦点
      if (intent) {
        event.preventDefault()
        navigate(content, intent)
        return
      }
      // 不 preventDefault：菜单让开，焦点按 Tab 序列自然离开
      if (event.key === 'Tab') {
        send({ type: 'CLOSE', src: 'tab' } as S['event'])
        return
      }
      // 连打检索只搬焦点。缓冲区空时空格不算字符（push 返回 null），落到下面当确认键；
      // 缓冲区非空时归检索。带 Ctrl/Meta/Alt 的组合不归检索管，否则 Ctrl+F 之类会被吞掉
      const query = typeaheadOn && !hasCommandModifier(event)
        ? refs.get('typeahead').push(event.key)
        : null
      // 连打检索命中：把焦点搬到匹配的条目
      if (query != null) {
        event.preventDefault()
        focusMatch(content, query)
        return
      }
      // 确认键：选中当前焦点所在的条目
      if (event.key === 'Enter' || event.key === ' ')
        activate(event)
    },
  }
}
