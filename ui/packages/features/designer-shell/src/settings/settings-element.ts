/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// <xh-designer-settings>：设计器的设置对话框。库内 xh-dialog 里放竖排的 xh-tabs，左边一个分区一页，右边逐条列出条目：
// 内建编辑方式用 createPropertyField 铺，别的种类交给 editors 里按种类登记的编辑器。改一条就写进 settings 并派发
// settings-change；宿主隐藏的条目不显示，锁定的只读、说明换成「由所在系统管理」。内建「基础」「工具栏」两页；给了
// frame 另有「布局」页，面板表改的是外框的布局；给了 toolbar 的命令表，「工具栏」页多一张按钮表。

import type { JsonValue } from '@xihan-ui/core/json'
import type { PropertyEditor, PropertyEditorContext, PropertyEditorInstance } from '@xihan-ui/designer-kit/properties'
import type { PropertyValues } from '@xihan-ui/web-components/authoring'
import type { PropertyField } from '../properties/field'
import type { FieldRow } from '../properties/field-row'
import type { DesignerSettingsTranslations } from '../translations'
import type { DesignerShortcutsSource } from './display-model'
import type { DesignerAboutSettings, DesignerHelpSettings, DesignerSettingItem, DesignerSettings, DesignerSettingsPolicy, DesignerSettingsSection } from './model'
import type { DesignerSettingsFrame } from './panel-layout'
import type { DesignerToolbarSettingsSource } from './toolbar-layout'
import { createCounterIdGenerator } from '@xihan-ui/core'
import { BUILTIN_CONTROL_KINDS, isPropertyEnabled } from '@xihan-ui/designer-kit/properties'
import { BOOLEAN_CONVERTER, createAuthoredElement, createGeneratedElement, emitEvent, setText, XhConfigController, XhReactiveElement } from '@xihan-ui/web-components/authoring'
import { defineSettingsElements } from '../internal/ui-elements'
import { createPropertyField } from '../properties/field'
import { createFieldRow, placeAsGroup, refreshFieldRow } from '../properties/field-row'
import { createDisplayContent } from './display'
import { isDesignerDisplayControl } from './display-model'
import { designerLanguageSettings } from './language'
import { DESIGNER_LAYOUT_SETTINGS, DESIGNER_TOOLBAR_SETTINGS, designerAboutSettings, designerGeneralSettings, designerHelpSettings, designerLayoutSettings, designerShortcutSettings, designerToolbarSettings, PANEL_LAYOUT_CONTROL, resolveSettings, settingKey, settingPolicy, settingValue, sortSettingsSections, TOOLBAR_LAYOUT_CONTROL } from './model'
import { createPanelLayoutEditor } from './panel-layout'
import { createToolbarLayoutEditor } from './toolbar-layout'

/** 设置对话框派发的事件。 */
export interface DesignerSettingsEventMap {
  /** 改了一条设置：settings 是改过之后的整份值，元素已经换成它。 */
  'settings-change': CustomEvent<{ key: string, value: JsonValue | undefined, settings: DesignerSettings }>
  /** 对话框要打开或关上（Esc、点遮罩、点关闭钮）：元素已经换成这个状态。 */
  'open-change': CustomEvent<{ open: boolean }>
  /** 点了只显示条目里跑命令的钮（帮助页的开始引导、打开文档）：对话框开着时等它收起、焦点回到打开它的元素再派发，由设计器跑这条命令。 */
  'settings-command': CustomEvent<{ command: string }>
}

/** 设置条目的自定义编辑器：被编辑的对象是整份设置。 */
export type DesignerSettingEditor = PropertyEditor<DesignerSettingItem, DesignerSettings>

const DEFAULT_TRANSLATIONS: DesignerSettingsTranslations = {
  title: 'Settings',
  sections: 'Settings sections',
  locked: 'Managed by the host application',
  general: 'General',
  theme: 'Theme',
  themeHint: 'Applies to this designer only, not the rest of the page.',
  themeFollow: 'Follow page',
  themeSystem: 'Follow system',
  themeLight: 'Light',
  themeDark: 'Dark',
  brand: 'Accent color',
  brandHint: 'The color of buttons, selection and highlights in this designer.',
  brandFollow: 'Follow page',
  brandBlue: 'Blue',
  brandCyan: 'Cyan',
  brandTeal: 'Teal',
  brandGreen: 'Green',
  brandOrange: 'Orange',
  brandRed: 'Red',
  brandPink: 'Pink',
  brandPurple: 'Purple',
  brandIndigo: 'Indigo',
  toolbarDisplay: 'Button style',
  toolbarDisplayHint: 'How the buttons on the toolbar are shown.',
  toolbarDisplayIcon: 'Icons',
  toolbarDisplayText: 'Text',
  toolbarDisplayBoth: 'Icons and text',
  statusBar: 'Status bar',
  statusBarHint: 'Show the status bar at the bottom of the designer.',
  autoSave: 'Auto-save',
  autoSaveHint: 'When on, unsaved changes are kept as a draft in this browser about a second after you stop editing; open the same template again to restore it.',
  developer: 'Developer mode',
  developerHint: 'When off, JSON and Blob debug viewers are hidden.',
  debugPagination: 'Pagination debug log',
  debugPaginationHint: 'When on, logs page splitting and reflow to the browser console. Use it only while troubleshooting.',
  debugRender: 'Render debug log',
  debugRenderHint: 'When on, logs how long each rendering step takes to the browser console, for performance tuning.',
  language: 'Language',
  languageHint: 'Applies to this designer only, not the rest of the page. Follow system picks the closest match to your browser’s language preferences.',
  languageDisplay: 'Display language',
  languageFollow: 'Follow page',
  languageSystem: 'Follow system',
  layout: 'Layout',
  layoutPanels: 'Panels',
  layoutPanelsHint: 'Panels in the same area share one row of tabs. You can also change these from the More menu beside the tabs, or by dragging a tab.',
  layoutColumns: { panel: 'Panel', visible: 'Visible', dock: 'Position', order: 'Order', minimized: 'Collapsed' },
  layoutDocks: { left: 'Left side', right: 'Right side', bottom: 'Bottom', floating: 'Floating', overlay: 'On the canvas' },
  layoutVisible: label => `Show ${label}`,
  layoutDock: label => `Position of ${label}`,
  layoutMoveUp: label => `Move ${label} earlier`,
  layoutMoveDown: label => `Move ${label} later`,
  layoutMinimized: label => `Collapse ${label}`,
  layoutReset: 'Reset layout',
  toolbar: 'Toolbar',
  toolbarVisible: 'Show toolbar',
  toolbarVisibleHint: 'Commands stay available from shortcuts and menus.',
  toolbarLayout: 'Buttons',
  toolbarLayoutHint: 'Choose which buttons to show; drag to reorder and regroup.',
  toolbarGroups: 'Toolbar groups',
  toolbarGroup: index => `Group ${index}`,
  toolbarGroupToggle: index => `Show all buttons in group ${index}`,
  toolbarCommands: index => `Buttons in group ${index}`,
  toolbarCommandToggle: label => `Show ${label}`,
  toolbarMove: label => `Move ${label}`,
  toolbarLayoutReset: 'Reset to default',
  help: 'Help',
  helpGuide: 'Guide',
  shortcuts: 'Keyboard shortcuts',
  shortcutsCommon: 'General',
  shortcutsEdit: 'Editing',
  shortcutsDesigner: 'This designer',
  shortcutsExtensions: 'Extensions',
  keyNudge: 'Nudge the selection',
  keyNudgeLarge: 'Nudge further',
  keyPan: 'Hold Space to pan the canvas',
  keyMenubar: 'Move focus to the menu bar and back',
  keySelectionToolbar: 'Focus the selection toolbar',
  keyCancel: 'Cancel the current action',
  about: 'About',
  aboutProduct: 'Product',
  aboutVersion: 'Version',
  aboutUi: 'XiHan.UI',
  aboutLicense: 'License',
}

const TAG = 'xh-designer-settings'
/** 设置对话框生成的结构都带这个 data-scope，样式只认它。 */
const SCOPE = 'designer-settings'
const STRING_CONVERTER = { fromAttribute: (value: string | null) => value ?? undefined }

interface Parts {
  readonly dialog: HTMLElement & { open?: boolean }
  readonly title: HTMLElement
  readonly tabs: HTMLElement & { value?: string }
  readonly list: HTMLElement
  readonly root: HTMLElement
}

/** 对话框里的一条：内建编辑方式是一行字段，自定义种类是一组控件的一行。 */
interface Row {
  readonly element: HTMLElement
  readonly update: (state: RowState) => void
  readonly destroy?: () => void
}

interface RowState {
  readonly value: JsonValue | undefined
  readonly label: string
  readonly hint: string | undefined
  readonly readonly: boolean
}

/** 一页：tab 触发钮与内容区。 */
interface Page {
  readonly trigger: HTMLElement
  readonly content: HTMLElement
}

export class XhDesignerSettingsElement extends XhReactiveElement {
  static override properties = {
    sections: { attribute: false },
    general: { attribute: false },
    frame: { attribute: false },
    toolbar: { attribute: false },
    help: { attribute: false },
    shortcuts: { attribute: false },
    about: { attribute: false },
    settings: { attribute: false },
    policy: { attribute: false },
    editors: { attribute: false },
    open: { converter: BOOLEAN_CONVERTER },
    section: { converter: STRING_CONVERTER },
    translations: { attribute: false },
  }

  /** 各款与扩展的设置分区，按 order 排；没有可显示条目的分区不出现。 */
  declare sections: readonly DesignerSettingsSection[] | undefined
  /** false 不要内建的「基础」这一页；文案随对话框的语言。 */
  declare general: false | undefined
  /** 设计器的外框：给了且有面板时多一页内建的「布局」，面板表直接改外框的布局。 */
  declare frame: DesignerSettingsFrame | undefined
  /** 「工具栏」页：给了缺省排列与命令信息（toolbarSettingsSource 现算）时多一张按钮表；不给只有显示方式与显示工具栏两条；false 不要这一页。 */
  declare toolbar: DesignerToolbarSettingsSource | false | undefined
  /** 「帮助」页：几段操作说明与几颗跑命令的钮；给了且有内容才有这一页。 */
  declare help: DesignerHelpSettings | undefined
  /** 「快捷键」页：shortcutSettingsSource 现算的快捷键表；给了才有这一页。 */
  declare shortcuts: DesignerShortcutsSource | undefined
  /** 「关于」页：产品、版本、许可证与扩展给的几行；给了才有这一页。 */
  declare about: DesignerAboutSettings | undefined
  /** 设置的值，键是「分区 id.条目 id」；没写的键取条目的缺省值。 */
  declare settings: DesignerSettings | undefined
  /** 宿主的管控：键是条目键或分区 id，hidden 不显示，locked 只读。 */
  declare policy: DesignerSettingsPolicy | undefined
  /** 内建编辑方式之外的条目按 control.kind 用这里的编辑器。 */
  declare editors: Readonly<Record<string, DesignerSettingEditor>> | undefined
  /** 对话框打开。 */
  declare open?: boolean
  /** 当前显示的分区 id；不写或不在可显示的分区里时显示第一个。 */
  declare section: string | undefined
  /** 元素自己的文案，压在全局配置之上。 */
  declare translations: Partial<DesignerSettingsTranslations> | undefined

  /** 注册设置对话框用到的库内元素。 */
  static defineDependencies(): void {
    defineSettingsElements()
  }

  readonly #config = new XhConfigController(this)
  readonly #ids = createCounterIdGenerator('xh-designer-settings')
  #parts: Parts | undefined
  readonly #pages = new Map<string, Page>()
  readonly #rows = new Map<string, Row>()
  #pagesKey = ''
  /** 等对话框收起、焦点回到打开它的元素之后要派发的命令。 */
  #pendingCommand: string | undefined
  #translationsNow: DesignerSettingsTranslations = DEFAULT_TRANSLATIONS

  constructor() {
    super()
    this.open = false
  }

  /** 打开对话框，给了分区 id 就显示那一页。 */
  show(section?: string): void {
    this.#pendingCommand = undefined
    // 指定了分区就切到那一页
    if (section !== undefined)
      this.section = section
    this.open = true
  }

  /** 帮助页等的钮：对话框开着时先收起，等它退场、焦点回到打开它的元素再派发 settings-command；关着时当场派发。 */
  #runCommand(command: string): void {
    // 对话框关着：当场派发；开着：先记下命令、收起对话框，等它退场完成再派发
    if (this.open !== true) {
      emitEvent(this, 'settings-command', { command })
      return
    }
    this.#pendingCommand = command
    this.open = false
  }

  /** 断开：丢掉待派发的命令，销毁各行的编辑器。 */
  override disconnectedCallback(): void {
    super.disconnectedCallback()
    this.#pendingCommand = undefined
    // 行里的自定义编辑器要自己释放资源
    for (const row of this.#rows.values())
      row.destroy?.()
  }

  /** 渲染：更新标题与页签，按宿主策略与当前设置刷新每个条目，最后让对话框的开合对齐 open。 */
  protected override update(changed: PropertyValues): void {
    super.update(changed)
    const parts = this.#ensureParts()
    const t = this.#config.translations<DesignerSettingsTranslations>(TAG, DEFAULT_TRANSLATIONS, this.translations)
    this.#translationsNow = t
    setText(parts.title, t.title)
    parts.list.setAttribute('aria-label', t.sections)
    const sections = this.#visibleSections(t)
    this.#syncPages(parts, sections)
    const resolved = resolveSettings(sections, this.settings)
    const active = sections.some(section => section.id === this.section) ? this.section! : sections[0]?.id
    // 当前页与页签里的不同才切
    if (active !== undefined && parts.tabs.value !== active)
      parts.tabs.value = active
    // 逐个条目刷新：被宿主隐藏的跳过，其余刷新值、标题、说明与只读（宿主锁定或条件不满足时只读）
    for (const section of sections) {
      for (const item of section.items) {
        const key = settingKey(section, item)
        const policy = settingPolicy(this.policy, section, item)
        // 被宿主隐藏：不刷新
        if (policy === 'hidden')
          continue
        const description = item.meta?.description
        this.#rows.get(key)?.update({
          value: settingValue(this.settings, section, item),
          label: item.label ?? key,
          hint: policy === 'locked' ? t.locked : typeof description === 'string' ? description : undefined,
          readonly: policy === 'locked' || !isPropertyEnabled(item, resolved),
        })
      }
    }
    // 对话框的开合与 open 对齐
    if (parts.dialog.open !== (this.open === true))
      parts.dialog.open = this.open === true
  }

  /** 「基础」「语言」「布局」「工具栏」与各分区排好序、去掉被隐藏的条目后还有条目的分区。 */
  #visibleSections(t: DesignerSettingsTranslations): DesignerSettingsSection[] {
    const own = this.general === false ? [] : [designerGeneralSettings(t)]
    own.push(designerLanguageSettings(t))
    // 布局页：外框有面板才出
    if ((this.frame?.panelEntries().length ?? 0) > 0)
      own.push(designerLayoutSettings(t))
    // 工具栏页：没关闭就出，给了 toolbar 对象时再带按钮表
    if (this.toolbar !== false)
      own.push(designerToolbarSettings(t, { layout: this.toolbar !== undefined }))
    // 帮助页：配置了才出
    if (this.help)
      own.push(designerHelpSettings(t, this.help))
    // 快捷键页：配置了才出
    if (this.shortcuts)
      own.push(designerShortcutSettings(t, this.shortcuts))
    // 关于页：配置了才出
    if (this.about)
      own.push(designerAboutSettings(t, this.about))
    return sortSettingsSections([...own, ...this.sections ?? []])
      .map(section => ({ ...section, items: section.items.filter(item => settingPolicy(this.policy, section, item) !== 'hidden') }))
      .filter(section => section.items.length > 0)
  }

  /** 内部结构已建好且还挂在本元素下就复用，否则建出对话框与竖排页签，并装好事件。 */
  #ensureParts(): Parts {
    if (this.#parts?.dialog.parentElement === this)
      return this.#parts
    const doc = this.ownerDocument
    const title = createAuthoredElement(doc, 'h2', { 'data-xh-part': 'title' })
    const close = createAuthoredElement(doc, 'button', { 'data-xh-part': 'close-trigger', 'type': 'button' })
    const list = createAuthoredElement(doc, 'div', { 'data-xh-part': 'list' })
    const root = createAuthoredElement(doc, 'div', { 'data-xh-part': 'root' }, [list])
    const tabs: Parts['tabs'] = createAuthoredElement(doc, 'xh-tabs', { orientation: 'vertical', size: 'sm' }, [root])
    const dialog: Parts['dialog'] = createGeneratedElement(doc, 'xh-dialog', { size: 'lg' }, [
      createAuthoredElement(doc, 'div', { 'data-xh-part': 'backdrop' }),
      createAuthoredElement(doc, 'div', { 'data-xh-part': 'positioner' }, [
        createAuthoredElement(doc, 'div', { 'data-xh-part': 'content' }, [
          createAuthoredElement(doc, 'div', { 'data-xh-part': 'header' }, [title, close]),
          createAuthoredElement(doc, 'div', { 'data-xh-part': 'body' }, [
            createAuthoredElement(doc, 'div', { 'data-scope': SCOPE, 'data-part': 'pages' }, [tabs]),
          ]),
        ]),
      ]),
    ])
    dialog.addEventListener('exit-complete', (event) => {
      const command = this.#pendingCommand
      // 只处理自己这个对话框的退场；有待派发的命令就在退场完成后派发
      if (event.target !== dialog || command === undefined)
        return
      this.#pendingCommand = undefined
      emitEvent(this, 'settings-command', { command })
    })
    // 页里的控件也派发这两个事件并冒泡上来，只认对话框与分区页自己的
    dialog.addEventListener('open-change', (event) => {
      if (event.target !== dialog)
        return
      event.stopPropagation()
      const { open } = (event as CustomEvent<{ open: boolean }>).detail
      // 与当前状态一致：不重复派发
      if (open === (this.open === true))
        return
      this.open = open
      emitEvent(this, 'open-change', { open })
    })
    tabs.addEventListener('value-change', (event) => {
      // 页里别处冒上来的 value-change 不是页签切换：忽略
      if (event.target !== tabs)
        return
      event.stopPropagation()
      const { value } = (event as CustomEvent<{ value: string }>).detail
      tabs.value = value
      this.section = value
    })
    this.append(dialog)
    this.#parts = { dialog, title, tabs, list, root }
    return this.#parts
  }

  /** 分区或条目变了就重铺页与条目；只换值时只刷新。 */
  #syncPages(parts: Parts, sections: readonly DesignerSettingsSection[]): void {
    const key = JSON.stringify(sections.map(section => [section.id, section.label, section.items.map(item => [settingKey(section, item), item.control, item.required === true])]))
    // 分区与条目的结构没变：只刷新页签标题，不重铺
    if (key === this.#pagesKey) {
      for (const section of sections) {
        const page = this.#pages.get(section.id)
        // 这一页还在
        if (page)
          setText(page.trigger, section.label)
      }
      return
    }
    this.#pagesKey = key
    // 结构变了：销毁旧行，整体重建
    for (const row of this.#rows.values())
      row.destroy?.()
    this.#rows.clear()
    this.#pages.clear()
    const doc = this.ownerDocument
    const triggers: HTMLElement[] = []
    const contents: HTMLElement[] = []
    // 每个分区建一个页签触发器与一页内容
    for (const section of sections) {
      const trigger = createAuthoredElement(doc, 'button', { 'data-xh-part': 'trigger', 'type': 'button', 'value': section.id }, [section.label])
      const rows = section.items.map(item => this.#createRow(section, item))
      const content = createAuthoredElement(doc, 'div', { 'data-xh-part': 'content', 'value': section.id }, [
        createAuthoredElement(doc, 'div', { 'data-scope': SCOPE, 'data-part': 'items' }, rows.map(row => row.element)),
      ])
      triggers.push(trigger)
      contents.push(content)
      this.#pages.set(section.id, { trigger, content })
    }
    parts.list.replaceChildren(...triggers, createAuthoredElement(doc, 'div', { 'data-xh-part': 'indicator' }))
    parts.root.replaceChildren(parts.list, ...contents)
  }

  /** 按条目的控件种类选行：只显示的、布局表、工具栏表、内建控件，其余走自定义编辑器。 */
  #createRow(section: DesignerSettingsSection, item: DesignerSettingItem): Row {
    const key = settingKey(section, item)
    const write = (value: JsonValue | undefined): void => this.#write(key, value)
    const label = item.label ?? key
    const row = isDesignerDisplayControl(item.control)
      ? this.#displayRow(key, item)
      : section.id === DESIGNER_LAYOUT_SETTINGS && item.control.kind === PANEL_LAYOUT_CONTROL
        ? this.#panelLayoutRow(key, item)
        : section.id === DESIGNER_TOOLBAR_SETTINGS && item.control.kind === TOOLBAR_LAYOUT_CONTROL
          ? this.#toolbarLayoutRow(key, item, write)
          : (BUILTIN_CONTROL_KINDS as readonly string[]).includes(item.control.kind)
              ? this.#builtinRow(key, item, label, write)
              : this.#customRow(key, item, write)
    this.#rows.set(key, row)
    return row
  }

  /** 内建控件：用属性字段，值写回设置，没有封口这一步。 */
  #builtinRow(key: string, item: DesignerSettingItem, label: string, write: (value: JsonValue | undefined) => void): Row {
    const field: PropertyField = createPropertyField({
      ownerDocument: this.ownerDocument,
      control: item.control as Parameters<typeof createPropertyField>[0]['control'],
      label,
      required: item.required,
      setValue: write,
      commit: () => {},
    }, { value: undefined })
    field.element.setAttribute('data-setting', key)
    return { element: field.element, update: state => field.update(state) }
  }

  /** 自定义种类：用 editors 里登记的编辑器，按一组控件排；没登记时只显示值的 JSON。 */
  #customRow(key: string, item: DesignerSettingItem, write: (value: JsonValue | undefined) => void): Row {
    const doc = this.ownerDocument
    const row: FieldRow = createFieldRow(doc, this.#ids, { 'data-setting': key })
    const editor = this.editors?.[item.control.kind]
    let readonly = false
    let value: JsonValue | undefined
    const context = (): PropertyEditorContext<DesignerSettingItem, DesignerSettings> => ({
      value,
      descriptor: item,
      target: this.settings ?? {},
      readonly,
      // 只读时不写入
      setValue: (next) => {
        if (!readonly)
          write(next)
      },
      commit: () => {},
      issues: [],
    })
    const instance: PropertyEditorInstance<DesignerSettingItem, DesignerSettings> | undefined = editor?.(context())
    const body = instance?.element ?? createAuthoredElement(doc, 'span', { 'data-scope': SCOPE, 'data-part': 'unsupported' })
    placeAsGroup(row, body)
    return {
      element: row.element,
      // 记下最新值与只读，刷新行，并让编辑器更新；没登记编辑器时只显示值的 JSON
      update: (state) => {
        value = state.value
        readonly = state.readonly
        refreshFieldRow(row, { label: state.label, hint: state.hint, required: item.required === true, readonly })
        // 登记了编辑器：交给它更新
        if (instance)
          instance.update?.(context())
        else
          setText(body, state.value === undefined ? '' : JSON.stringify(state.value))
      },
      destroy: instance?.destroy,
    }
  }

  /** 「布局」页的面板表：按一组控件排，改动经外框的方法，不在这里写设置。 */
  #panelLayoutRow(key: string, item: DesignerSettingItem): Row {
    const row: FieldRow = createFieldRow(this.ownerDocument, this.#ids, { 'data-setting': key })
    const editor = createPanelLayoutEditor(this.ownerDocument, () => this.frame)
    placeAsGroup(row, editor.element)
    return {
      element: row.element,
      // 刷新行，并把文字方向与文案传给面板表
      update: (state) => {
        refreshFieldRow(row, { label: state.label, hint: state.hint, required: item.required === true, readonly: state.readonly })
        const rtl = this.ownerDocument.defaultView?.getComputedStyle(this).direction === 'rtl'
        editor.update({ translations: this.#translationsNow, readonly: state.readonly, rtl })
      },
    }
  }

  /** 只显示、不存值的条目：给了标签就在上面写一行，钮点了派发 settings-command；宿主锁定时钮不可用。 */
  #displayRow(key: string, item: DesignerSettingItem): Row {
    const doc = this.ownerDocument
    const content = createDisplayContent(doc, item.control as Parameters<typeof createDisplayContent>[1], command => this.#runCommand(command))
    const label = createAuthoredElement(doc, 'div', { 'data-scope': SCOPE, 'data-part': 'display-label' })
    const element = createAuthoredElement(doc, 'div', { 'data-scope': SCOPE, 'data-part': 'display', 'data-setting': key }, [label, content])
    return {
      element,
      // 标签只在给了时显示；钮类内容随宿主锁定禁用
      update: (state) => {
        setText(label, item.label === undefined ? '' : state.label)
        label.hidden = item.label === undefined
        // 只有「钮」类内容受锁定影响
        if (content.getAttribute('data-part') === 'action')
          (content as HTMLElement & { disabled?: boolean }).disabled = state.readonly
      },
    }
  }

  /** 「工具栏」页的按钮表：按一组控件排，改动写成 toolbar.layout 的整份值。 */
  #toolbarLayoutRow(key: string, item: DesignerSettingItem, write: (value: JsonValue | undefined) => void): Row {
    const row: FieldRow = createFieldRow(this.ownerDocument, this.#ids, { 'data-setting': key })
    const editor = createToolbarLayoutEditor(this.ownerDocument, value => write(value as JsonValue | undefined))
    placeAsGroup(row, editor.element)
    return {
      element: row.element,
      update: (state) => {
        refreshFieldRow(row, { label: state.label, hint: state.hint, required: item.required === true, readonly: state.readonly })
        editor.update({ value: state.value, source: this.toolbar === false ? undefined : this.toolbar, translations: this.#translationsNow, readonly: state.readonly })
      },
    }
  }

  /** 写一条设置：undefined 即删掉这个键（回到缺省值）。 */
  #write(key: string, value: JsonValue | undefined): void {
    const rest = Object.entries(this.settings ?? {}).filter(([name]) => name !== key)
    const next: DesignerSettings = Object.fromEntries(value === undefined ? rest : [...rest, [key, value]])
    this.settings = next
    emitEvent(this, 'settings-change', { key, value, settings: next })
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'xh-designer-settings': XhDesignerSettingsElement
  }
}
