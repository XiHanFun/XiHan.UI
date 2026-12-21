/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 命令的排列与呈现：按 commandLayout 或缺省排列分组，铺成 <xh-toolbar> 的按钮与 <xh-context-menu> 的条目，
// 点击或选中时执行对应命令；弹层命令与菜单命令在工具栏上点开锚在按钮上的弹层与菜单。内置命令与扩展命令同一条路。

import type { IconRecord } from '@xihan-ui/core'
import type { KbdPlatform, KbdResolvedPlatform } from '@xihan-ui/core/hotkey'
import type { DesignerCommand, DesignerCommandMenuEntry, DesignerCommandPanel, DesignerCommandPlacement } from '@xihan-ui/designer-kit'
import type { XhMenuElement, XhPopoverElement } from '@xihan-ui/web-components/define'
import { DIAGNOSTIC_WARN, isDev, isItemDisabled, reportDiagnostic } from '@xihan-ui/core'
import { ariaKeyshortcut, detectKbdPlatform, resolveKbdPlatform } from '@xihan-ui/core/hotkey'
import { commandShortcuts, commandVisible, formatShortcut, isCommandMenuSeparator } from '@xihan-ui/designer-kit'
import { createAuthoredElement, setAttributes, setText } from '@xihan-ui/web-components/authoring'
import { defineCommandElements } from '../internal/ui-elements'

/** 各位置的命令排列：位置 → 若干组命令 id。写了某个位置就只显示列出的命令。 */
export type DesignerCommandLayout = Readonly<Partial<Record<DesignerCommandPlacement, readonly (readonly string[])[]>>>

/** 命令表：命令 id → 命令，内置在前、扩展按登记顺序在后。 */
export type DesignerCommandTable<Ctx> = ReadonlyMap<string, DesignerCommand<Ctx>>

/**
 * 排出某个位置的命令分组。layout 写了这个位置就用它；否则用 defaults（各款内置的缺省排列），
 * 再把 placement 含这个位置、又不在缺省排列里的命令按登记顺序追加成一组。空组去掉。
 * 排列里出现命令表里没有的 id 时抛 TypeError：写错的 id 不会静默消失。
 */
export function arrangeCommands<Ctx>(
  placement: DesignerCommandPlacement,
  commands: DesignerCommandTable<Ctx>,
  defaults: readonly (readonly string[])[],
  layout?: DesignerCommandLayout,
): string[][] {
  const custom = layout?.[placement]
  const groups = (custom ?? defaults).map(group => [...group])
  // 排列里引用了没登记的命令：直接报错，不静默丢掉
  for (const id of groups.flat()) {
    if (!commands.has(id))
      throw new TypeError(`[xh] 命令排列 ${placement} 里的 ${id} 不是登记过的命令`)
  }
  // 宿主没自己写排列时，再把 placement 声明了这个位置的命令追加成一组
  if (custom === undefined) {
    const listed = new Set(groups.flat())
    groups.push([...commands.values()].filter(command => command.placement?.includes(placement) && !listed.has(command.id)).map(command => command.id))
  }
  return groups.filter(group => group.length > 0)
}

/** 命令的文字。 */
export function commandLabel<Ctx>(command: DesignerCommand<Ctx>, context: Ctx): string {
  return typeof command.label === 'function' ? command.label(context) : command.label
}

/** 命令的短文字：只显示图标时没有图标的按钮上的字，没给 shortLabel 时就是 label。 */
export function commandShortLabel<Ctx>(command: DesignerCommand<Ctx>, context: Ctx): string {
  const short = typeof command.shortLabel === 'function' ? command.shortLabel(context) : command.shortLabel
  return short ?? commandLabel(command, context)
}

/** 命令此刻能否执行。 */
export function commandEnabled<Ctx>(command: DesignerCommand<Ctx>, context: Ctx): boolean {
  return command.enabled?.(context) ?? true
}

/** 执行一条命令：命令存在、有 run、此刻存在且可用才执行，返回是否执行了。没给 run 的弹层命令与菜单命令由命令工具栏打开。 */
export function runCommand<Ctx>(commands: DesignerCommandTable<Ctx>, id: string, context: Ctx): boolean {
  const command = commands.get(id)
  if (!command?.run || !commandVisible(command, context) || !commandEnabled(command, context))
    return false
  command.run(context)
  return true
}

/**
 * 工具栏按钮的显示方式：只显示图标、只显示文字、图标加文字。
 * 没有图标的命令在 icon 档照样显示文字，写短文字（shortLabel，没给就是 label）。
 */
export type CommandToolbarDisplay = 'icon' | 'text' | 'both'

/** 命令工具栏的排列方向。 */
export type CommandToolbarOrientation = 'horizontal' | 'vertical'

/** 命令工具栏的选项。 */
export interface CommandToolbarOptions {
  /** 按钮的显示方式，缺省 icon。 */
  readonly display?: CommandToolbarDisplay
  /** 排列方向，缺省 horizontal。竖排时提示与弹层在按钮的行首一侧弹出，放不下的按高度收进「更多」。 */
  readonly orientation?: CommandToolbarOrientation
  /** 快捷键按哪个平台写进 aria-keyshortcuts、在提示里显示成什么样子：auto（缺省）建工具栏时测一次。 */
  readonly platform?: KbdPlatform
  /**
   * 放不下的按钮：menu（缺省）收进行尾自己的「更多」菜单；external 由调用方列在别处（如面板的「更多」菜单），
   * 自己的「更多」钮不占位、看不见，只留作弹层与菜单的锚点。收起的条目变了时外壳派发冒泡的 overflow-change。
   */
  readonly overflow?: 'menu' | 'external'
}

/**
 * 命令工具栏：一条 <xh-toolbar>，按分组铺按钮，放不下的收进行尾的「更多」菜单，收起的条目带着命令的图标；
 * 命令的语气写成按钮的 data-tone，快捷键按平台写成按钮的 aria-keyshortcuts。
 * 整条工具栏由一个委托模式的 <xh-tooltip> 包着：悬停或键盘聚焦到按钮时显示命令的文字与快捷键。
 * 弹层命令点开一个锚在按钮上的 <xh-popover>，菜单命令点开一个锚在按钮上的 <xh-menu>；命令收在「更多」里时锚在「更多」钮上，
 * 开着的时候命令被收进「更多」或又放回工具栏，弹层与菜单跟着换锚点。
 */
export interface CommandToolbar<Ctx> {
  /** 工具栏的外壳：包着 <xh-toolbar> 的那个 <xh-tooltip>，由调用方放进页面；布局上不占盒子。 */
  readonly element: HTMLElement
  /** 外壳里那条 <xh-toolbar>。 */
  readonly toolbar: HTMLElement
  /** 换上这组分组与此刻的状态：分组变了才重铺按钮，文字、图标、快捷键、可用与选中状态每次都刷新，开着的弹层与菜单一并刷新。 */
  readonly update: (groups: readonly (readonly string[])[], commands: DesignerCommandTable<Ctx>, context: Ctx, label: string) => void
  /** 此刻的显示方式。 */
  readonly display: () => CommandToolbarDisplay
  /** 换显示方式：不重铺按钮，工具栏按换过之后的宽度重新收放「更多」里的条目。 */
  readonly setDisplay: (display: CommandToolbarDisplay) => void
  /**
   * 打开一条弹层命令或菜单命令，给快捷键用：锚在它的按钮上，按钮收在「更多」里时锚在「更多」上。
   * 已经开着就不动。命令不在工具栏上、不是这两类命令、或此刻不可用时返回 false。
   */
  readonly open: (id: string) => boolean
  /** 关掉开着的弹层或菜单。 */
  readonly close: () => void
  /** 开着的那条弹层命令或菜单命令的 id；都没开时为 undefined。 */
  readonly opened: () => string | undefined
  /** 此刻收在「更多」里的命令，按工具栏上的先后。 */
  readonly overflowed: () => readonly { readonly id: string, readonly label: string, readonly disabled: boolean }[]
  /** 照点它的按钮那样执行一条命令：弹层与菜单命令开合，其余直接执行；不可用时什么都不做。 */
  readonly activate: (id: string) => void
}

/** 命令的全部快捷键写成 aria-keyshortcuts：shortcut 在前（委托提示只显示第一条），第二快捷键依次在后；一条都写不出时为 undefined。 */
export function commandKeyshortcuts(command: Pick<DesignerCommand<never>, 'shortcut' | 'alternateShortcuts'>, platform: KbdPlatform): string | undefined {
  const value = commandShortcuts(command).map(keys => ariaKeyshortcut(keys, platform)).filter(Boolean).join(' ')
  return value === '' ? undefined : value
}

/** 工具栏按钮的选择器：委托提示认它作锚点，点击也按它找命令。 */
const ITEM_SELECTOR = 'button[data-xh-part=\'item\']'

/** 委托提示认哪些按钮：只显示图标、或只显示短文字时每个按钮都给提示；全名看得见时只给带快捷键的按钮。 */
function tooltipAnchors(display: CommandToolbarDisplay): string {
  return display === 'icon' ? ITEM_SELECTOR : `${ITEM_SELECTOR}[aria-keyshortcuts]`
}

/** 工具栏上一个命令按钮：图标与文字两段都铺着，显示哪段由外壳上的 data-display 决定。 */
interface CommandButton {
  readonly item: HTMLButtonElement
  readonly icon: HTMLElement & { icon?: IconRecord }
  readonly label: HTMLElement
  /** 最近一次刷新时命令的文字、短文字与有没有图标：显示方式换了按它重写看得见的那段。 */
  texts: { readonly label: string, readonly short: string, readonly icon: boolean }
}

/** 建一颗命令按钮：图标 + 文字，value 存命令 id，点击时据此找到命令 */
function createCommandButton(doc: Document, id: string): CommandButton {
  const icon = createAuthoredElement(doc, 'xh-icon', { 'data-scope': 'designer-commands', 'data-part': 'icon' }) as CommandButton['icon']
  const label = createAuthoredElement(doc, 'span', { 'data-scope': 'designer-commands', 'data-part': 'label' })
  const item = createAuthoredElement(doc, 'button', { 'data-xh-part': 'item', 'type': 'button', 'value': id }, [icon, label])
  return { item, icon, label, texts: { label: '', short: '', icon: false } }
}

/**
 * 按显示方式写按钮上看得见的文字：只显示图标而这颗按钮没有图标时是短文字，其余是全名。
 * 只显示图标、这颗按钮又有图标时标上 data-icon-only，工具条按方钮画。
 */
function paintText(button: CommandButton, display: CommandToolbarDisplay): void {
  const short = display === 'icon' && !button.texts.icon
  setText(button.label, short ? button.texts.short : button.texts.label)
  setAttributes(button.item, { 'data-icon-only': display === 'icon' && button.texts.icon })
}

/** 开发期核对短文字在不在名字里（不分大小写）：不在就报一条告警，一条命令只报一次。 */
function checkShortLabel(id: string, label: string, short: string, warned: Set<string>): void {
  // 这条命令已经报过，或短文字确实包含在名字里：不报
  if (warned.has(id) || label.toLowerCase().includes(short.toLowerCase()))
    return
  warned.add(id)
  reportDiagnostic({
    code: DIAGNOSTIC_WARN,
    level: 'warn',
    scope: 'designer-commands',
    message: `命令 ${id} 的 shortLabel 不在 label 里：按钮上看得见的字要包含在按钮的名字里，把短文字写进 label`,
    detail: { id, label, shortLabel: short },
  })
}

/** 两张图标表是否一样：同样的命令、同一份图标记录。 */
function sameIcons(a: Readonly<Record<string, IconRecord>> | undefined, b: Readonly<Record<string, IconRecord>>): boolean {
  const keys = Object.keys(b)
  return a !== undefined && Object.keys(a).length === keys.length && keys.every(key => a[key] === b[key])
}

/** 快捷键落定按哪个平台写：auto 与不给都当场测一次。 */
export function resolvePlatform(platform: KbdPlatform | undefined): KbdResolvedPlatform {
  return platform === undefined || platform === 'auto' ? detectKbdPlatform() : resolveKbdPlatform(platform)
}

/** <xh-menu> 的一个条目。 */
export type MenuNode = NonNullable<XhMenuElement['collection']>[number]

/** 菜单命令的一项在 <xh-menu> 里的值：条目与命令各占一个前缀，彼此不撞。 */
export const MENU_ITEM_PREFIX = 'item:'
export const MENU_COMMAND_PREFIX = 'command:'

/** 菜单命令现算出的一份 <xh-menu> 数据。 */
export interface CommandMenuData {
  readonly collection: MenuNode[]
  readonly checkboxValue: string[]
  readonly radioValue: Record<string, string>
}

/**
 * 把菜单命令的各项换成 <xh-menu> 的数据：分隔线落到下一项的 separatorBefore 上，打头与收尾的分隔线不画；
 * 写成命令 id 的项按那条命令的文字、图标、可用与语气铺，开关式命令（有 checked）是复选条目，勾照它此刻的状态；
 * 可勾选的条目按 group 分复选与单选。
 * 条目的值是 prefix 加 item:<条目值> 或 command:<命令 id>。
 */
export function commandMenuData<Ctx>(entries: readonly DesignerCommandMenuEntry[], commands: DesignerCommandTable<Ctx>, context: Ctx, prefix = ''): CommandMenuData {
  const collection: MenuNode[] = []
  const checkboxValue: string[] = []
  const radioValue: Record<string, string> = {}
  let separate = false
  // 遍历菜单项：分隔线只记「下一项前要画线」的标记（菜单开头不画），字符串项是命令 id，对象项自带条目数据
  for (const entry of entries) {
    if (isCommandMenuSeparator(entry)) {
      separate = collection.length > 0
      continue
    }
    const base = separate ? { separatorBefore: true } : {}
    separate = false
    if (typeof entry === 'string') {
      const command = commands.get(entry)
      // 命令 id 没登记：直接报错
      if (!command)
        throw new TypeError(`[xh] 菜单命令里的 ${entry} 不是登记过的命令`)
      // 此刻不可见的命令不进菜单
      if (!commandVisible(command, context))
        continue
      const value = `${prefix}${MENU_COMMAND_PREFIX}${entry}`
      collection.push({
        ...base,
        value,
        label: commandLabel(command, context),
        disabled: !commandEnabled(command, context),
        ...(command.icon ? { icon: command.icon } : {}),
        ...(command.tone ? { tone: command.tone } : {}),
        ...(command.checked ? { kind: 'checkbox' as const } : {}),
      })
      // 开关式命令此刻是勾选状态，就记进复选的勾选值
      if (command.checked?.(context))
        checkboxValue.push(value)
      continue
    }
    const value = `${prefix}${MENU_ITEM_PREFIX}${entry.value}`
    const node: MenuNode = {
      ...base,
      value,
      label: entry.label,
      ...(entry.disabled ? { disabled: true } : {}),
      ...(entry.icon ? { icon: entry.icon } : {}),
      ...(entry.tone ? { tone: entry.tone } : {}),
    }
    // 带 group 的勾选条目是单选：同组互斥、选中即收起，并记下该组当前选中的那一项
    if (entry.checked !== undefined && entry.group !== undefined) {
      collection.push({ ...node, kind: 'radio', group: entry.group, closeOnSelect: true })
      if (entry.checked)
        radioValue[entry.group] = value
    }
    else if (entry.checked !== undefined) {
      // 没有 group 的勾选条目是复选，菜单不收起
      collection.push({ ...node, kind: 'checkbox' })
      if (entry.checked)
        checkboxValue.push(value)
    }
    else {
      // 普通条目
      collection.push(node)
    }
  }
  return { collection, checkboxValue, radioValue }
}

/** 分组里去掉此刻不存在（visible 返回 false）的命令，空组也去掉；没登记的 id 原样留着，由用到的地方报错。 */
export function visibleGroups<Ctx>(groups: readonly (readonly string[])[], commands: DesignerCommandTable<Ctx>, context: Ctx): string[][] {
  return groups
    .map(group => group.filter((id) => {
      const command = commands.get(id)
      return command === undefined || commandVisible(command, context)
    }))
    .filter(group => group.length > 0)
}

/** 弹层与菜单在按钮的哪一侧：横排在下方，竖排在行首一侧（从左往右写时是左边）。 */
function popupSide(orientation: CommandToolbarOrientation, rtl: boolean): 'bottom' | 'left' | 'right' {
  // 横排：弹层在按钮下方；竖排：在行首一侧（从右往左写时在右边）
  if (orientation === 'horizontal')
    return 'bottom'
  return rtl ? 'right' : 'left'
}

type PopoverHost = XhPopoverElement
type MenuHost = XhMenuElement
type OverlayPlacement = NonNullable<XhPopoverElement['placement']>

/** 开着的弹层或菜单。 */
type OpenPopup<Ctx>
  = | { readonly kind: 'panel', readonly id: string, readonly instance: DesignerCommandPanel<Ctx>, readonly observer: MutationObserver | undefined }
    | { readonly kind: 'menu', readonly id: string, readonly observer: MutationObserver | undefined }

/** 建一条命令工具栏；点击按钮执行对应命令，用的是最近一次 update 交来的命令表与上下文。 */
export function createCommandToolbar<Ctx>(doc: Document, options: CommandToolbarOptions = {}): CommandToolbar<Ctx> {
  defineCommandElements()
  const platform = resolvePlatform(options.platform)
  const orientation = options.orientation ?? 'horizontal'
  let display: CommandToolbarDisplay = options.display ?? 'icon'
  const root = createAuthoredElement(doc, 'div', { 'data-xh-part': 'root' })
  const toolbar = createAuthoredElement(doc, 'xh-toolbar', {
    size: 'sm',
    orientation: orientation === 'vertical' ? 'vertical' : undefined,
  }, [root]) as HTMLElement & { itemIcons?: Readonly<Record<string, IconRecord>> }
  const trigger = createAuthoredElement(doc, 'div', { 'data-xh-part': 'trigger' }, [toolbar])
  const external = options.overflow === 'external'
  const element = createAuthoredElement(doc, 'xh-tooltip', {
    'data-scope': 'designer-commands',
    'data-display': display,
    'data-orientation': orientation,
    'data-overflow': external ? 'external' : undefined,
    'delegate': tooltipAnchors(display),
    platform,
  }, [
    trigger,
    createAuthoredElement(doc, 'div', { 'data-xh-part': 'positioner' }, [
      createAuthoredElement(doc, 'div', { 'data-xh-part': 'content' }, [createAuthoredElement(doc, 'div', { 'data-xh-part': 'arrow' })]),
    ]),
  ])
  const items = new Map<string, CommandButton>()
  /** 已经报过短文字不在名字里的命令。 */
  const warnedShort = new Set<string>()
  let overflowTrigger: HTMLButtonElement | undefined
  let layoutKey: string | undefined
  let current: { commands: DesignerCommandTable<Ctx>, context: Ctx } | undefined
  let popover: { readonly host: PopoverHost, readonly content: HTMLElement } | undefined
  let menu: MenuHost | undefined
  let popup: OpenPopup<Ctx> | undefined

  /** 按钮收在「更多」里时锚在「更多」上。 */
  const anchorOf = (button: HTMLButtonElement): HTMLElement => (button.hidden && overflowTrigger ? overflowTrigger : button)
  const rtl = (): boolean => doc.defaultView?.getComputedStyle(trigger).direction === 'rtl'
  const side = (): 'bottom' | 'left' | 'right' => popupSide(orientation, rtl())

  /** 按钮被收进「更多」或放回来时，开着的弹层与菜单跟着换锚点。 */
  const watchAnchor = (button: HTMLButtonElement, host: PopoverHost | MenuHost): MutationObserver | undefined => {
    const Observer = doc.defaultView?.MutationObserver
    // 环境没有 MutationObserver：不跟随锚点变化
    if (!Observer)
      return undefined
    const observer = new Observer(() => {
      host.anchor = anchorOf(button)
    })
    observer.observe(button, { attributes: true, attributeFilter: ['hidden'] })
    return observer
  }

  // 弹层宿主懒建：第一次开面板时才建，之后复用
  const ensurePopover = (): { readonly host: PopoverHost, readonly content: HTMLElement } => {
    if (popover)
      return popover
    const content = createAuthoredElement(doc, 'div', { 'data-xh-part': 'content' })
    const host = createAuthoredElement(doc, 'xh-popover', {}, [createAuthoredElement(doc, 'div', { 'data-xh-part': 'positioner' }, [content])]) as PopoverHost
    host.anchor = null
    host.open = false
    host.addEventListener('open-change', (event) => {
      // 弹层自己收起（点外面、Esc 等）时，同步关掉本地记录的打开状态
      if (!(event as CustomEvent<{ open: boolean }>).detail.open)
        close()
    })
    trigger.append(host)
    popover = { host, content }
    return popover
  }

  /** 按此刻的命令表与上下文刷新菜单的条目、勾选与名字。 */
  const paintMenu = (host: MenuHost, command: DesignerCommand<Ctx>, commands: DesignerCommandTable<Ctx>, context: Ctx): void => {
    const data = commandMenuData(command.menu?.(context) ?? [], commands, context)
    host.collection = data.collection
    host.checkboxValue = data.checkboxValue
    host.radioValue = data.radioValue
    host.translations = { content: commandLabel(command, context) }
  }

  // 菜单宿主懒建：第一次开菜单命令时才建，之后复用
  const ensureMenu = (): MenuHost => {
    if (menu)
      return menu
    const host = createAuthoredElement(doc, 'xh-menu') as MenuHost
    host.anchor = null
    host.open = false
    host.addEventListener('open-change', (event) => {
      // 菜单自己收起时，同步关掉本地记录的打开状态
      if (!(event as CustomEvent<{ open: boolean }>).detail.open)
        close()
    })
    // 菜单里选了某一项：命令项执行那条命令，条目项交给当前菜单命令的 select；菜单仍开着（复选）就按新状态重铺
    const choose = (value: string): void => {
      const command = popup?.kind === 'menu' && current ? current.commands.get(popup.id) : undefined
      // 当前开着的不是菜单命令，或命令已不在、还没有上下文：忽略
      if (!command || !current)
        return
      // 值带命令前缀的是菜单里嵌的命令，带条目前缀的是菜单命令自己的条目
      if (value.startsWith(MENU_COMMAND_PREFIX))
        runCommand(current.commands, value.slice(MENU_COMMAND_PREFIX.length), current.context)
      else if (value.startsWith(MENU_ITEM_PREFIX))
        command.select?.(value.slice(MENU_ITEM_PREFIX.length), current.context)
      // 菜单还开着（复选条目）时按此刻的状态重铺：选中改的状态不一定让设计器重新刷新命令栏
      if (popup?.kind === 'menu' && host.open && current)
        paintMenu(host, command, current.commands, current.context)
    }
    // 普通条目、命令与单选条目（选中即收起）派发 item-select
    host.addEventListener('item-select', event => choose((event as CustomEvent<{ value: string }>).detail.value))
    // 复选条目选中后菜单不收起，只派发 checkbox-value-change：与此刻的勾选比出点的是哪一条
    host.addEventListener('checkbox-value-change', (event) => {
      const next = new Set((event as CustomEvent<{ value: string[] }>).detail.value)
      const before = new Set(host.checkboxValue ?? [])
      // 新旧勾选比出变化的那几项，逐个当作选中处理
      for (const value of [...next].filter(item => !before.has(item)).concat([...before].filter(item => !next.has(item))))
        choose(value)
    })
    trigger.append(host)
    menu = host
    return menu
  }

  // 关掉当前弹层或菜单：停止盯锚点；面板类还要销毁实例并移出 DOM，菜单类只需收起
  function close(): void {
    const open = popup
    // 没有开着的弹层
    if (!open)
      return
    popup = undefined
    open.observer?.disconnect()
    // 面板命令：收起宿主、销毁面板实例
    if (open.kind === 'panel' && popover) {
      popover.host.open = false
      open.instance.destroy?.()
      open.instance.element.remove()
    }
    else if (open.kind === 'menu' && menu) {
      menu.open = false
    }
  }

  // 打开某条命令的面板或菜单，返回是否处于打开：已经开着同一条直接返回 true；按钮或命令不存在、命令没有面板也没有菜单、此刻不可用时返回 false；会先关掉别的再开
  function open(id: string): boolean {
    // 这一条已经开着
    if (popup?.id === id)
      return true
    const button = items.get(id)
    const command = current?.commands.get(id)
    // 按钮或命令不存在、命令既不是面板也不是菜单，或此刻不可用
    if (!button || !command || !current || (command.panel === undefined && command.menu === undefined) || !commandEnabled(command, current.context))
      return false
    close()
    const { commands, context } = current
    const placement: OverlayPlacement = `${side()}-start`
    // 面板命令：造面板实例放进共享弹层，锚在按钮上；菜单命令：铺好条目后锚在按钮上
    if (command.panel) {
      const { host, content } = ensurePopover()
      const instance = command.panel(context)
      content.replaceChildren(instance.element)
      content.setAttribute('aria-label', commandLabel(command, context))
      host.placement = placement
      host.anchor = anchorOf(button.item)
      popup = { kind: 'panel', id, instance, observer: watchAnchor(button.item, host) }
      host.open = true
    }
    else {
      const host = ensureMenu()
      paintMenu(host, command, commands, context)
      host.placement = placement
      host.anchor = anchorOf(button.item)
      popup = { kind: 'menu', id, observer: watchAnchor(button.item, host) }
      host.open = true
    }
    return true
  }

  /** 点一颗按钮：弹层与菜单命令开合，其余直接执行。 */
  // 按钮不存在、被禁用，或还没收到过 update：忽略点击
  const activate = (id: string): void => {
    const item = items.get(id)?.item
    if (!item || isItemDisabled(item) || !current)
      return
    const command = current.commands.get(id)
    // 弹层或菜单命令：点开着的那条是收起，点另一条是换过去；其余命令直接执行
    if (command?.panel !== undefined || command?.menu !== undefined) {
      // 点开着的那一条是收起，点别的弹层或菜单命令是换过去
      if (popup?.id === id)
        close()
      else
        open(id)
      return
    }
    runCommand(current.commands, id, current.context)
  }
  // 点击统一在根上接，找到点中的命令按钮再激活
  root.addEventListener('click', (event) => {
    const item = (event.target as Element | null)?.closest<HTMLButtonElement>(ITEM_SELECTOR)
    if (item)
      activate(item.value)
  })
  // 被收进「更多」的命令（对应按钮被隐藏的）
  const overflowed = (): { id: string, label: string, disabled: boolean }[] =>
    [...items].filter(([, button]) => button.item.hidden).map(([id, button]) => ({ id, label: button.item.getAttribute('aria-label') ?? id, disabled: isItemDisabled(button.item) }))
  // 溢出列表放在外部时：按钮的 hidden 变了，收起的集合变了才派发 overflow-change，好让调用方重排自己的列表
  if (external) {
    // 收起的条目变了就告诉调用方，好让它重排自己列出这些条目的地方
    let key = ''
    const Observer = doc.defaultView?.MutationObserver
    // 环境支持 MutationObserver 才监听
    if (Observer) {
      new Observer(() => {
        const next = overflowed().map(item => item.id).join(' ')
        // 收起的集合没变，不重复通知
        if (next === key)
          return
        key = next
        element.dispatchEvent(new CustomEvent('overflow-change', { bubbles: true }))
      }).observe(root, { subtree: true, attributes: true, attributeFilter: ['hidden'] })
    }
  }
  return {
    element,
    toolbar,
    display: () => display,
    // 切换显示方式（图标 / 文字等）：改属性并让每颗按钮按新方式重绘文字
    setDisplay(next) {
      // 没变化不重做
      if (next === display)
        return
      display = next
      setAttributes(element, { 'data-display': next, 'delegate': tooltipAnchors(next) })
      for (const button of items.values())
        paintText(button, next)
    },
    open,
    close,
    opened: () => popup?.id,
    overflowed,
    activate,
    // 每次设计器状态变化时调用：记下最新命令表与上下文；排列变了才重建按钮；再刷新名字、各按钮状态与图标；最后处理开着的弹层
    update(all, commands, context, label) {
      current = { commands, context }
      const groups = visibleGroups(all, commands, context)
      const key = JSON.stringify(groups)
      // 排列没变就复用现有按钮，保住焦点与弹层锚点；变了才重建
      if (key !== layoutKey) {
        layoutKey = key
        // 按钮要重铺：开着的弹层或菜单锚着的那颗按钮会被换掉，先关掉
        close()
        items.clear()
        const children: HTMLElement[] = []
        groups.forEach((group, index) => {
          // 组与组之间插一条分隔
          if (index > 0)
            children.push(createAuthoredElement(doc, 'div', { 'data-xh-part': 'separator' }))
          children.push(createAuthoredElement(doc, 'div', { 'data-xh-part': 'group' }, group.map((id) => {
            const button = createCommandButton(doc, id)
            items.set(id, button)
            return button.item
          })))
        })
        overflowTrigger = createAuthoredElement(doc, 'button', { 'data-xh-part': 'overflow-trigger', 'type': 'button' })
        children.push(overflowTrigger)
        root.replaceChildren(...children)
      }
      // 名字变了才写
      if (root.getAttribute('aria-label') !== label)
        root.setAttribute('aria-label', label)
      // 竖排时提示在行首一侧弹出，不盖住下一颗按钮
      if (orientation === 'vertical') {
        const placement = side()
        // 竖排时提示往行首一侧弹，不盖住下一颗按钮
        if (element.getAttribute('placement') !== placement)
          element.setAttribute('placement', placement)
      }
      const icons: Record<string, IconRecord> = {}
      // 逐颗按钮按命令此刻的状态刷新：文字、名字、快捷键、勾选、可用、图标
      for (const [id, button] of items) {
        const command = commands.get(id)!
        const text = commandLabel(command, context)
        const short = commandShortLabel(command, context)
        // 只在开发期核对 shortLabel 有没有包含在名字里
        if (command.shortLabel !== undefined && isDev())
          checkShortLabel(id, text, short, warnedShort)
        button.texts = { label: text, short, icon: command.icon !== undefined }
        paintText(button, display)
        // 名字写在按钮上：只显示图标时文字收起，名字照样在
        setAttributes(button.item, {
          'aria-label': text,
          'aria-keyshortcuts': commandKeyshortcuts(command, platform),
          'aria-pressed': command.checked ? String(command.checked(context)) : undefined,
          'data-tone': command.tone,
          'data-icon': command.icon !== undefined,
        })
        const disabled = !commandEnabled(command, context)
        // 禁用写 aria-disabled，不写原生 disabled：命令执行后自己变得不可用时（撤到底的撤销），焦点还留在按钮上，
        // 键盘接着走、快捷键照样传到设计器；原生 disabled 会让浏览器把焦点丢到 body。状态变了才写
        if (isItemDisabled(button.item) !== disabled)
          button.item.setAttribute('aria-disabled', String(disabled))
        // 图标变了才写
        if (button.icon.icon !== command.icon)
          button.icon.icon = command.icon
        // 记下带图标的命令，一并交给工具栏登记
        if (command.icon)
          icons[id] = command.icon
      }
      // 图标集合变了才更新
      if (!sameIcons(toolbar.itemIcons, icons))
        toolbar.itemIcons = icons
      // 开着的弹层或菜单：命令不在了或此刻不可用就关掉，否则按新状态刷新
      if (popup) {
        const command = commands.get(popup.id)
        const button = items.get(popup.id)
        // 命令没了、按钮没了或此刻不可用：关掉弹层
        if (!command || !button || !commandEnabled(command, context)) {
          close()
        }
        // 面板仍然有效：刷新它的名字，并让面板实例按新上下文更新
        else if (popup.kind === 'panel') {
          popover?.content.setAttribute('aria-label', commandLabel(command, context))
          popup.instance.update?.(context)
        }
        // 菜单仍然有效：按新状态重铺条目
        else if (menu) {
          paintMenu(menu, command, commands, context)
        }
      }
    },
  }
}

/**
 * 把分组铺成 <xh-context-menu> content 里的条目：组与组之间一条分隔线，条目的 value 是命令 id，
 * 此刻不可用的写 aria-disabled，命令的语气写 data-tone，带图标的在文字前铺图标，
 * 带快捷键的在行尾写快捷键提示、并写进 aria-keyshortcuts（platform 由调用方测出，缺省按非 macOS 写）。
 * 选中条目时用 runCommand 执行。
 */
export function renderCommandMenu<Ctx>(
  content: HTMLElement,
  groups: readonly (readonly string[])[],
  commands: DesignerCommandTable<Ctx>,
  context: Ctx,
  options: { readonly platform?: 'mac' | 'other' } = {},
): void {
  defineCommandElements()
  const doc = content.ownerDocument
  const platform = options.platform ?? 'other'
  const children: HTMLElement[] = []
  visibleGroups(groups, commands, context).forEach((group, index) => {
    // 组与组之间插一条分隔线
    if (index > 0)
      children.push(createAuthoredElement(doc, 'div', { 'data-xh-part': 'separator' }))
    // 遍历组内命令：每个必须是登记过、且有 run 的命令
    for (const id of group) {
      const command = commands.get(id)
      // 没登记的命令 id：报错
      if (!command)
        throw new TypeError(`[xh] 菜单里的 ${id} 不是登记过的命令`)
      // 弹层或菜单命令没有 run，菜单里放不了
      if (!command.run)
        throw new TypeError(`[xh] 菜单里的 ${id} 是没有 run 的弹层或菜单命令，只能放在工具栏上`)
      const parts: HTMLElement[] = []
      // 有图标就在文字前放图标
      if (command.icon !== undefined) {
        const glyph = createAuthoredElement(doc, 'xh-icon') as HTMLElement & { icon?: IconRecord }
        glyph.icon = command.icon
        parts.push(createAuthoredElement(doc, 'span', { 'data-xh-part': 'item-icon' }, [glyph]))
      }
      parts.push(createAuthoredElement(doc, 'span', { 'data-xh-part': 'item-text' }, [commandLabel(command, context)]))
      // 有快捷键就在行尾放快捷键提示
      if (command.shortcut !== undefined)
        parts.push(createAuthoredElement(doc, 'span', { 'data-xh-part': 'item-shortcut' }, [formatShortcut(command.shortcut, platform)]))
      children.push(createAuthoredElement(doc, 'div', {
        'data-xh-part': 'item',
        'value': id,
        'aria-disabled': commandEnabled(command, context) ? undefined : 'true',
        'aria-keyshortcuts': commandKeyshortcuts(command, platform),
        'data-tone': command.tone,
      }, parts))
    }
  })
  content.replaceChildren(...children)
}
