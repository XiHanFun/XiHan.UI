/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Params, Scope, Service } from '@xihan-ui/core'
import type { ColorSliderSchema } from '../color-slider'
import type { ColorSwatchPickerSchema } from '../color-swatch-picker'
import type { ColorHsva } from '../shared/color'
import type { ColorPickerChannel } from './color-picker.color'
import type { ColorPickerPoint } from './color-picker.geometry'
import type { ColorPickerDragTarget, ColorPickerErrorDetails, ColorPickerErrors, ColorPickerPressedKey, ColorPickerSchema } from './color-picker.types'
import { resetDeclaredValue, setup } from '@xihan-ui/core'
import { createPointerSession, resolveSessionDoc } from '@xihan-ui/pointer'
import { COLOR_PICKER_EN_US } from '../locale/en-US'
import { sameArray } from '../shared/collection/array'
import { resolveMaxSelected } from '../shared/collection/max-selected'
import { trackSelectionTagMotion } from '../shared/collection/selection-tags'
import { COLOR_FALLBACK, colorHsvaToRgba, colorParse, colorResolveFormat, colorResolveHsva, colorRgbaToHsva, colorSameColor, colorToString } from '../shared/color'
import { controlledOpenActions, controlledOpenGuards } from '../shared/disclosure/controlled-open'
import { markOpened, openedCell } from '../shared/disclosure/disclosure-mount'
import { clearOpenedAtMount, openAtMount, openedAtMountCell } from '../shared/overlay/opened-at-mount'
import { OVERLAY_OFFSET, OVERLAY_PLACEMENT_LIST, overlayPositionOptions } from '../shared/overlay/overlay'
import { overlayCloseOnDismiss, trackOverlayLayer, trackOverlayPosition, trackPresenceResources } from '../shared/overlay/overlay-shell'
import { resolveTranslations } from '../shared/translations'
import { COLOR_PICKER_TAG_LIST_SELECTOR, colorPickerAnatomy } from './color-picker.anatomy'
import { colorPickerApplyInput, colorPickerWithArea } from './color-picker.color'
import { colorPickerPointRatio } from './color-picker.geometry'

/** 盒（control）的选择器：标签行与触发钮同在盒里。 */
const COLOR_PICKER_CONTROL_SELECTOR = colorPickerAnatomy.build().control.selector

const { createMachine } = setup<ColorPickerSchema>()

/** 未指定 placement 时的落位；定位引擎与 connect 共用这一个缺省。 */
export const COLOR_PICKER_DEFAULT_PLACEMENT = OVERLAY_PLACEMENT_LIST

/** 最近使用色缺省留几个。 */
export const COLOR_PICKER_MAX_RECENT_COLORS = 8

/** 最近使用色上限的归一：没给、负数与非有限数都按缺省；写 0 即不记。 */
export function colorPickerMaxRecent(max: number | undefined): number {
  return max != null && Number.isFinite(max) && max >= 0 ? Math.floor(max) : COLOR_PICKER_MAX_RECENT_COLORS
}

/**
 * 把一个颜色推到最近使用色的最前：同一个颜色（写法不同也算）只留这一份，超出上限的从尾部丢掉。
 * 解析不出的串不记。
 */
export function colorPickerPushRecent(list: readonly string[], value: string, max: number): string[] {
  // 上限为 0 或颜色解析不出：不推新色，只把旧列表截到上限
  if (max <= 0 || !colorParse(value))
    return [...list].slice(0, Math.max(0, max))
  return [value, ...list.filter(item => !colorSameColor(item, value))].slice(0, max)
}

/** 屏幕取色接口的最小形状。DOM 类型库尚未收录它，这里只声明用得着的那一点。 */
interface EyeDropperLike {
  open: (options?: { signal?: AbortSignal }) => Promise<{ sRGBHex: string }>
}

type EyeDropperCtor = new () => EyeDropperLike

/** 取环境提供的屏幕取色接口；环境不支持返回 null。 */
function eyeDropperCtor(scope: Scope): EyeDropperCtor | null {
  // 读窗口可能抛：按不支持处理
  try {
    const ctor = (scope.getWin() as unknown as { EyeDropper?: EyeDropperCtor }).EyeDropper
    return typeof ctor === 'function' ? ctor : null
  }
  catch {
    // 无 document 的纯逻辑环境里 getWin 会抛
    return null
  }
}

/** 宿主环境有没有屏幕取色；取色按钮据此禁用。 */
export function colorPickerHasEyeDropper(scope: Scope): boolean {
  return eyeDropperCtor(scope) != null
}

/** 唤起屏幕取色。用户放弃与接口缺席一律以 promise 拒绝表达。 */
export function colorPickerOpenEyeDropper(scope: Scope, signal?: AbortSignal): Promise<string> {
  const Ctor = eyeDropperCtor(scope)
  // 环境没有屏幕取色接口：直接拒绝
  if (!Ctor)
    return Promise.reject(new Error('[xh] 当前环境不提供 EyeDropper'))
  // 打开取色窗口，成功时取出十六进制色值
  try {
    return Promise.resolve(new Ctor().open(signal ? { signal } : undefined)).then(result => result.sRGBHex)
  }
  catch (error) {
    // 个别实现在非用户手势里会同步抛
    return Promise.reject(error)
  }
}

type MachineParams = Params<ColorPickerSchema>

type ColorPickerErrorSlot = keyof ColorPickerErrors

/** 四类错误槽全空的初始值。 */
function emptyErrors(): ColorPickerErrors {
  return { format: null, input: null, parse: null, eyeDropper: null }
}

/** 判断新旧两个错误是不是同一回事，用来避免重复通知。 */
function sameError(a: ColorPickerErrorDetails | null, b: ColorPickerErrorDetails): boolean {
  // 旧的为空或种类不同：不是同一个
  if (!a || a.type !== b.type)
    return false
  // 格式错误：比格式串
  if (a.type === 'format' && b.type === 'format')
    return a.format === b.format
  // 输入错误：比通道与输入的文字
  if (a.type === 'input' && b.type === 'input')
    return a.channel === b.channel && a.value === b.value
  // 解析错误：比来源与出错的串
  if (a.type === 'parse' && b.type === 'parse')
    return a.source === b.source && a.value === b.value
  return a.type === 'eye-dropper' && b.type === 'eye-dropper' && Object.is(a.cause, b.cause)
}

/** 往某个错误槽写入错误并通知 onColorError；与槽里已有的相同则不动。 */
function setError(params: MachineParams, slot: ColorPickerErrorSlot, error: ColorPickerErrorDetails): void {
  const current = params.context.get('errors')
  // 同一个错误已经记着：不重复通知
  if (sameError(current[slot], error))
    return
  params.context.set('errors', { ...current, [slot]: error })
  params.prop('onColorError')?.(error)
}

/** 清空某个错误槽。 */
function clearError(params: MachineParams, slot: ColorPickerErrorSlot): void {
  const current = params.context.get('errors')
  // 本来就是空的
  if (current[slot] === null)
    return
  params.context.set('errors', { ...current, [slot]: null })
}

/** 清空全部错误槽。 */
function clearAllErrors(params: MachineParams): void {
  const current = params.context.get('errors')
  // 有任一槽非空才写
  if (Object.values(current).some(Boolean))
    params.context.set('errors', emptyErrors())
}

/** 值变了（挂载、重置、受控值改变）后对账：丢草稿与输入错误；值解析不出就记解析错误，解析得出则清掉。 */
function syncValueError(params: MachineParams): void {
  params.context.set('draft', null)
  clearError(params, 'input')
  const value = params.context.get('value')
  // 值解析得出：撤掉解析错误
  if (colorParse(value)) {
    clearError(params, 'parse')
    return
  }
  setError(params, 'parse', { type: 'parse', source: 'external', value })
}

/** 对账 format 属性：不认识的格式记格式错误，认识的清掉。 */
function syncFormatError(params: MachineParams): void {
  const format = params.prop('format') as string | undefined
  // 格式合法：撤掉格式错误
  if (colorResolveFormat(format)) {
    clearError(params, 'format')
    return
  }
  setError(params, 'format', { type: 'format', format: String(format) })
}

/** 屏幕取色是不是被用户放弃（接口以 AbortError 拒绝）。 */
function isEyeDropperCancel(error: unknown): boolean {
  return typeof error === 'object' && error !== null && (error as { name?: unknown }).name === 'AbortError'
}

/** 当前工作色：值串加上锚。灰度处的色相由锚保住，详见 colorResolveHsva。 */
function currentHsva(params: MachineParams): ColorHsva {
  return colorResolveHsva(params.context.get('value'), params.context.get('anchor'))
}

/**
 * 落一个新的工作色。锚与值一起写。
 *
 * 受控时 context.set('value') 只发回调不落内部值，锚与当前值对不上，connect 退回按当前值反解。
 */
function applyHsva(params: MachineParams, next: ColorHsva, fromApi = false): void {
  const { context, prop } = params
  const format = colorResolveFormat(prop('format') as string | undefined)
  // 格式写错不落值：记格式错误后返回，不悄悄改用别的写法
  if (!format) {
    syncFormatError(params)
    return
  }
  const alpha = prop('alpha') ?? false
  const hsva: ColorHsva = alpha ? next : { ...next, a: 1 }
  const value = colorToString(colorHsvaToRgba(hsva), format, alpha)
  context.set('draft', null)
  clearError(params, 'format')
  clearError(params, 'input')
  clearError(params, 'parse')
  // 一轮取色从用户第一次改色算起，记下改之前的值；作者经 api 改值不算用户取色
  if (!fromApi && context.get('sessionValue') == null)
    context.set('sessionValue', context.get('value'))
  // 单选未选时选定一个颜色：先离开未选再写值；值串与起调色相同时值本身没变，照样通知一次
  if (!isMultiple(params) && context.get('blank')) {
    context.set('blank', false)
    // 起调色与要写的值串相同：值本身没变、cell 不会通知，这里补一次通知
    if (context.get('value') === value)
      prop('onValueChange')?.({ value: [value] })
  }
  context.set('anchor', { value, hsva })
  context.set('value', value)
}

/** 一轮取色结束：颜色确实变了就记进最近使用色，然后清掉这一轮。 */
function recordRecent(params: MachineParams): void {
  const { context, prop } = params
  const start = context.get('sessionValue')
  // 这一轮取色没有记过起点：用户没改过色，无需处理
  if (start == null)
    return
  context.set('sessionValue', null)
  const value = context.get('value')
  // 颜色其实没变：不记
  if (colorSameColor(start, value))
    return
  const current = context.get('recentColors')
  const next = colorPickerPushRecent(current, value, colorPickerMaxRecent(prop('maxRecentColors')))
  // 列表确实变了才写
  if (!sameArray(next, current))
    context.set('recentColors', next)
}

/** 把一个外来的串收成工作色；解析不出时保留原值并显式报告来源。 */
function applyValueString(params: MachineParams, raw: string, source: 'external' | 'api' | 'swatch' | 'eye-dropper'): void {
  const rgba = colorParse(raw)
  // 解析不出：保留原值，记解析错误并带上来源
  if (!rgba) {
    setError(params, 'parse', { type: 'parse', source, value: raw })
    return
  }
  applyHsva(params, colorRgbaToHsva(rgba, currentHsva(params).h), source === 'api')
}

/** 取色区的拖动落点 → 工作色。矩形在事件那一刻现量，connect 不得读 DOM。 */
function applyPoint(params: MachineParams, point: ColorPickerPoint): void {
  const { refs, prop } = params
  const el = refs.get('getAreaEl')()
  // 节点还没就位时原地不动
  if (!el)
    return
  const ratio = colorPickerPointRatio(point, el.getBoundingClientRect(), prop('dir'))
  // 纵轴向下是明度变暗，所以取补数
  applyHsva(params, { ...currentHsva(params), s: ratio.x * 100, v: (1 - ratio.y) * 100 })
}

/**
 * 喂给某条内嵌颜色滑块的 props：值串、工作色与状态都受控于取色器，推动经 HSVA.SET 送回来。
 * 工作色整份交过去（而不只是串）：灰度处的色相、全透明处的三个分量串里写不进，滑块推色相时才不会把它们抹掉。
 *
 * 透明度那条在 alpha 关掉时整条不可用，与禁用同一档；只读只是改不动，Tab 位照留。
 */
function colorPickerSliderProps(service: Service<ColorPickerSchema>, channel: ColorPickerChannel): ColorSliderSchema['props'] {
  const { prop, context, send } = service
  const translations = resolveTranslations(COLOR_PICKER_EN_US, prop('translations'))
  const format = colorResolveFormat(prop('format') as string | undefined) ?? 'hex'
  const alpha = prop('alpha') ?? false
  return {
    channel,
    value: context.get('value'),
    hsva: colorResolveHsva(context.get('value'), context.get('anchor')),
    format,
    // 色相那条也要保留透明度，否则推色相会把透明度归 1
    alpha,
    orientation: 'horizontal',
    dir: prop('dir'),
    size: prop('size'),
    disabled: !!prop('disabled') || (channel === 'alpha' && !alpha),
    readOnly: !!prop('readOnly'),
    // 通道名与播报文本：取色器文案桶里的两条，转成滑块那份文案的形状
    translations: {
      label: () => translations.channel(channel),
      valueText: (_, value) => translations.channelValueText(channel, value),
    },
    onValueChange: ({ hsva }) => send({ type: 'HSVA.SET', hsva }),
  }
}

/** 色相那条颜色滑块的 props。 */
export function colorPickerHueSliderProps(service: Service<ColorPickerSchema>): ColorSliderSchema['props'] {
  return colorPickerSliderProps(service, 'hue')
}

/** 透明度那条颜色滑块的 props。 */
export function colorPickerAlphaSliderProps(service: Service<ColorPickerSchema>): ColorSliderSchema['props'] {
  return colorPickerSliderProps(service, 'alpha')
}

/**
 * 喂给内嵌色块选择器的 props：格子取 swatches，选中值就是取色器当前的串（色板按颜色比，写法不同也对得上），
 * 挑一格经 VALUE.SET 送回来。只读与禁用都不改值；色板整组禁用时格子仍可聚焦，与色板单独用时一致。
 */
export function colorPickerSwatchPickerProps(service: Service<ColorPickerSchema>): ColorSwatchPickerSchema['props'] {
  const translations = resolveTranslations(COLOR_PICKER_EN_US, service.prop('translations'))
  return swatchPickerProps(service, service.prop('swatches') ?? [], translations.swatchGroup)
}

/** 最近使用色那台色块选择器的 props：格子取 recentColors，其余与预设色板同一套。 */
export function colorPickerRecentSwatchPickerProps(service: Service<ColorPickerSchema>): ColorSwatchPickerSchema['props'] {
  const translations = resolveTranslations(COLOR_PICKER_EN_US, service.prop('translations'))
  return swatchPickerProps(service, service.context.get('recentColors'), translations.recentSwatchGroup)
}

/** 喂给一台内嵌色块选择器的 props：格子取 swatches，选中值取当前工作色；多选或未选时不标选中，挑一格经 VALUE.SET 送回来。 */
function swatchPickerProps(service: Service<ColorPickerSchema>, swatches: readonly string[], group: string): ColorSwatchPickerSchema['props'] {
  const { prop, context, send } = service
  const translations = resolveTranslations(COLOR_PICKER_EN_US, prop('translations'))
  const multiple = prop('multiple') === true
  return {
    swatches: swatches.map(value => ({ value })),
    // 多选时色板只是切换的入口：选中的那一组在输入行的标签里，色板本身不再标一格；单选未选时也不标
    value: multiple || context.get('blank') ? null : context.get('value'),
    disabled: !!prop('disabled'),
    readOnly: !!prop('readOnly'),
    dir: prop('dir'),
    size: prop('size'),
    translations: {
      group,
      swatch: translations.swatch,
    },
    // 色板挑中一格：先让工作色跟过去，多选再切换它在选中值里的去留
    onValueChange: ({ value }) => {
      // 没有选中值：不处理
      if (value == null)
        return
      // 工作色先跟过去（取色面显示这一格），多选再切换它在选中值里的去留
      send({ type: 'VALUE.SET', value, source: 'swatch' })
      // 多选：色板只是切换入口
      if (multiple)
        send({ type: 'VALUE.TOGGLE', value })
    },
  }
}

/**
 * 宿主给的值归一成数组：裸串是单选的写法；数组里的空串丢掉。
 * 不归一的 undefined 原样留着，那是「非受控」的唯一表达。
 */
export function toColorPickerValues(input: string | readonly string[] | undefined): string[] | undefined {
  // undefined 表示非受控，原样保留
  if (input === undefined)
    return undefined
  // 裸串是单选的写法，空串即没有值
  if (typeof input === 'string')
    return input === '' ? [] : [input]
  return input.filter(value => value !== '')
}

/** 选中值里有没有这个颜色：按颜色比，写法不同（#fff 与 #ffffff）也算同一个。 */
export function colorPickerIncludes(values: readonly string[], color: string): boolean {
  return values.some(value => colorSameColor(value, color))
}

/** 当前是不是多选。 */
function isMultiple(params: Pick<MachineParams, 'prop'>): boolean {
  return params.prop('multiple') === true
}

/** 清空钮此刻铺不铺：单选有值、不是常驻形态、clearable 没写 false（与 connect 的 canClear 同口径，改不改得动另判）。 */
function clearShown(params: Pick<MachineParams, 'prop' | 'context'>): boolean {
  const { prop, context } = params
  return prop('clearable') !== false && !isMultiple(params) && !prop('inline') && !context.get('blank')
}

/** 键盘步进的大小：Shift 大步 10，否则 1。 */
function stepSize(large: boolean): number {
  return large ? 10 : 1
}

// 值走 cell 原生受控（value 给定即受控），不需要影子事件；
// 开合编进 FSM 状态，走守卫对 + CONTROLLED.* 影子事件 + watch。
// 展开态下再分闲置、指针拖动、屏幕取色三段，后两者各挂一份副作用。
export const colorPickerMachine = createMachine({
  name: 'color-picker',
  context: ({ prop, cell }) => ({
    // 首帧标记：挂载时开着、还没收起过
    openedAtMount: openedAtMountCell(cell, openAtMount(prop)),
    // 首帧即展开也算展开过：lazyMount 下面板照常首屏就在
    opened: openedCell(cell, openAtMount(prop)),
    // 工作色：单选时它就是选中值（受控时直读 prop 的首项），多选时是浮层里调着的草稿、不对外通知
    value: cell<string>(() => {
      // 多选时工作色只是浮层里调着的草稿，起调色用兜底色
      if (prop('multiple') === true)
        return { defaultValue: COLOR_FALLBACK }
      const controlled = toColorPickerValues(prop('value'))
      return {
        value: controlled === undefined ? undefined : (controlled[0] ?? COLOR_FALLBACK),
        defaultValue: toColorPickerValues(prop('defaultValue'))?.[0] ?? COLOR_FALLBACK,
        onChange: value => prop('onValueChange')?.({ value: [value] }),
      }
    }),
    // 多选的选中值；单选不用它
    selected: cell<string[]>(() => {
      const multiple = prop('multiple') === true
      return {
        value: multiple ? toColorPickerValues(prop('value')) : undefined,
        defaultValue: toColorPickerValues(prop('defaultValue')) ?? [],
        isEqual: sameArray,
        // 选中值变化时通知宿主；单选不用这份 cell
        onChange: (value) => {
          // 单选的变化走工作色那份 cell 通知，这里只管多选
          if (multiple)
            prop('onValueChange')?.({ value })
        },
      }
    }),
    // 单选的未选：value / defaultValue 给空数组、或按了清空钮；受控时直读 prop，多选恒为 false
    blank: cell<boolean>(() => {
      // 多选没有「未选」标记，恒为 false
      if (prop('multiple') === true)
        return { defaultValue: false }
      const controlled = toColorPickerValues(prop('value'))
      return {
        value: controlled === undefined ? undefined : controlled.length === 0,
        defaultValue: toColorPickerValues(prop('defaultValue'))?.length === 0,
      }
    }),
    tagListTracked: cell<boolean>(() => ({ defaultValue: false })),
    anchor: cell<ColorPickerSchema['context']['anchor']>(() => ({ defaultValue: null })),
    position: cell<ColorPickerSchema['context']['position']>(() => ({ defaultValue: null })),
    draft: cell<ColorPickerSchema['context']['draft']>(() => ({ defaultValue: null })),
    dragTarget: cell<ColorPickerDragTarget | null>(() => ({ defaultValue: null })),
    eyeDropperSupported: cell<boolean>(() => ({ defaultValue: false })),
    errors: cell<ColorPickerErrors>(() => ({ defaultValue: emptyErrors() })),
    recentColors: cell<string[]>(() => ({
      value: prop('recentColors'),
      defaultValue: prop('defaultRecentColors') ?? [],
      isEqual: sameArray,
      onChange: recentColors => prop('onRecentColorsChange')?.({ recentColors }),
    })),
    sessionValue: cell<string | null>(() => ({ defaultValue: null })),
    // 按压通道：清空钮或取色按钮被 Space / Enter 或触屏按住，记的是哪一颗
    pressed: cell<ColorPickerPressedKey | null>(() => ({ defaultValue: null })),
  }),
  refs: () => ({
    config: null,
    registerLayer: null,
    presence: null,
    position: null,
    getAnchorEl: () => null,
    getFloatingEl: () => null,
    getContentEl: () => null,
    getAreaEl: () => null,
    getAreaThumbEl: () => null,
  }),
  // 常驻形态恒为展开态：取色面一直在，拖动与屏幕取色这两段照样挂在展开态下
  initialState: ({ prop }) => ((prop('inline') || openAtMount(prop)) ? 'open' : 'closed'),
  // Layer、消解与焦点资源由顶层 effect 持有，逻辑关闭后等 Presence 真实退场再释放。
  effects: ['trackLayer', 'trackTagListMotion'],
  // 挂载即问一次环境有没有屏幕取色，按钮从首帧起就要正确禁用
  entry: ['syncValueError', 'syncFormatError', 'syncEyeDropperSupport'],
  // 开合受控时用户事件只发意图、不自改状态；宿主写回 open 后由这里派发影子事件无条件回写
  watch: ({ track, prop, action, context }) => {
    track([() => prop('open')], () => action(['syncOpen']))
    track([() => prop('inline')], () => action(['syncInline']))
    track([() => prop('value')], () => action(['syncValueError']))
    track([() => prop('format')], () => action(['syncFormatError']))
    // 按住途中转入禁用 / 只读：按钮随即 disabled、不会再来 keyup，按压面由机器自己收；
    // 清空钮按住途中收起（值清空、改成多选或常驻、clearable 写成 false）同样由这里收
    track(
      [() => prop('disabled'), () => prop('readOnly'), () => prop('clearable'), () => prop('multiple'), () => prop('inline'), context.dep('blank')],
      () => action(['releaseWhenInert']),
    )
  },
  // 改值与开合无关，收起态下 api.setValue 同样要认
  on: {
    'FORM.RESET': { actions: ['resetToDefault'] },
    'VALUE.SET': { guard: 'canInteract', actions: ['setValue'] },
    'SELECTED.SET': { guard: 'canInteract', actions: ['setSelected'] },
    'VALUE.CLEAR': { guard: 'canInteract', actions: ['clearValue'] },
    'VALUE.ADD': { guard: 'canInteract', actions: ['addValue'] },
    'VALUE.REMOVE': { guard: 'canInteract', actions: ['removeValue'] },
    'VALUE.TOGGLE': { guard: 'canInteract', actions: ['toggleValue'] },
    'TAG_LIST.TRACKED': { actions: ['markTagListTracked'] },
    'AREA.SET': { guard: 'canInteract', actions: ['setArea'] },
    'AREA.STEP': { guard: 'canInteract', actions: ['stepArea'] },
    'AREA.TO_EDGE': { guard: 'canInteract', actions: ['areaToEdge'] },
    'HSVA.SET': { guard: 'canInteract', actions: ['setHsva'] },
    // 打字不设守卫：草稿是纯显示状态，落值那一步在 setDraft / commitDraft 内另有守卫
    'INPUT.CHANGE': { actions: ['setDraft'] },
    'INPUT.COMMIT': { actions: ['commitDraft'] },
    'ERROR.CLEAR': { actions: ['clearErrors'] },
    'SESSION.END': { actions: ['recordRecent'] },
    'RECENT.CLEAR': { actions: ['clearRecent'] },
    // 按压通道：两颗按钮按键记。取色按钮是原生 disabled、清空钮收起即 hidden，程序化派发由 canPress 再守一次
    'PRESS.START': { guard: 'canPress', actions: ['startPress'] },
    'PRESS.END': { actions: ['endPress'] },
  },
  states: {
    // closed：浮层收起，只响应展开；常驻形态一开就落到 open
    closed: {
      // 第一次收起即撤首帧标记：之后的每一次打开都是用户操作带来的
      entry: ['clearOpenedAtMount'],
      on: {
        'INLINE.SYNC': { guard: 'isInline', target: 'open' },
        // 受控命中 → 只发意图；非受控 → 落 target 并一并通知
        'OPEN': [
          { guard: 'isOpenControlled', actions: ['invokeOnOpen'] },
          { target: 'open', actions: ['invokeOnOpen'] },
        ],
        // 点触发钮切换：受控时只发展开意图，非受控才转到 open
        'TOGGLE': [
          { guard: 'isOpenControlled', actions: ['invokeOnOpen'] },
          { target: 'open', actions: ['invokeOnOpen'] },
        ],
        'CONTROLLED.OPEN': { target: 'open' },
      },
    },
    // open：浮层展开（或常驻形态），内部分 idle 闲置、dragging 拖取色区、picking 屏幕取色三段
    open: {
      initial: 'idle',
      entry: ['markOpened'],
      // 定位只服务逻辑展开；行为资源由顶层 effect 延后到真实退场释放。
      effects: ['trackPosition'],
      // 收起时丢掉没收下的草稿，再展开时输入框显示当前颜色；取色按钮随浮层一起离场，按压面一并撤下
      // （清空钮在字段盒里、不随浮层离场，不碰）。收起即一轮取色结束：颜色变了就记进最近使用色
      exit: ['clearDraft', 'releaseEyeDropperPress', 'recordRecent'],
      on: {
        // 常驻形态不收起：点外、Esc、触发钮与 setOpen(false) 都不起作用
        'CLOSE': [
          { guard: 'isInline' },
          { guard: 'isOpenControlled', actions: ['invokeOnClose'] },
          { target: 'closed', actions: ['invokeOnClose'] },
        ],
        // 点触发钮切换：常驻形态不收；受控时只发收起意图，非受控才转到 closed
        'TOGGLE': [
          { guard: 'isInline' },
          { guard: 'isOpenControlled', actions: ['invokeOnClose'] },
          { target: 'closed', actions: ['invokeOnClose'] },
        ],
        'CONTROLLED.CLOSE': { target: 'closed' },
        // 常驻形态关掉、open 又没受控为真：收起
        'INLINE.CLOSE': { target: 'closed' },
      },
      states: {
        // idle：展开后的闲置段；按下取色区进拖动，点取色按钮进屏幕取色
        idle: {
          on: {
            // 按下即跳，随后的拖动由 trackPointer 接手
            'DRAG.START': { guard: 'canInteract', target: 'open.dragging', actions: ['startDrag'] },
            'EYE_DROPPER.OPEN': { guard: 'canPick', target: 'open.picking', actions: ['clearEyeDropperError'] },
          },
        },
        // dragging：指针拖着取色区，effect 挂文档级指针会话，移动持续改色，松手回 idle
        dragging: {
          effects: ['trackPointer'],
          on: {
            'DRAG.MOVE': { actions: ['dragMove'] },
            'DRAG.END': { target: 'open.idle', actions: ['endDrag'] },
          },
        },
        // picking：屏幕取色窗口打开中；有结果就落值，放弃或出错都回 idle（出错记错误）
        picking: {
          // 屏幕取色一开，窗口随即失焦、不会再来 keyup：按压面在这里就收，不等跟踪器的 onBlur
          entry: ['releaseEyeDropperPress'],
          effects: ['runEyeDropper'],
          on: {
            'EYE_DROPPER.RESULT': { target: 'open.idle', actions: ['setValueFromEyeDropper'] },
            'EYE_DROPPER.CANCEL': { target: 'open.idle' },
            'EYE_DROPPER.ERROR': { target: 'open.idle', actions: ['setEyeDropperError'] },
          },
        },
      },
    },
  },
  implementations: {
    guards: {
      ...controlledOpenGuards<ColorPickerSchema>(),
      isInline: ({ prop }) => !!prop('inline'),
      canInteract: ({ prop }) => !prop('disabled') && !prop('readOnly'),
      canPick: ({ prop, context }) =>
        !prop('disabled') && !prop('readOnly') && context.get('eyeDropperSupported'),
      // 禁用与只读两颗都按不下；按钮自身的禁用随事件带入；清空钮收起时、环境没有 EyeDropper 时各自不进
      canPress: (params) => {
        const e = params.event.current()
        // 不是按下事件、按钮自己禁用或整体禁用 / 只读：不进按压态
        if (e.type !== 'PRESS.START' || e.disabled || params.prop('disabled') || params.prop('readOnly'))
          return false
        return e.key === 'clear' ? clearShown(params) : params.context.get('eyeDropperSupported')
      },
    },
    actions: {
      ...controlledOpenActions<ColorPickerSchema>({ reason: true }),
      clearOpenedAtMount,
      markOpened,
      markTagListTracked: ({ context }) => context.set('tagListTracked', true),

      /** 多选的整份替换：解析不出的颜色丢掉，同一个颜色只留第一次出现的那一份。 */
      setSelected: (params) => {
        const e = params.event.current()
        // 事件不对或不是多选：不处理
        if (e.type !== 'SELECTED.SET' || !isMultiple(params))
          return
        const next: string[] = []
        // 逐个检查新值
        for (const value of e.value) {
          // 解析得出且按颜色比还没收过的才收
          if (colorParse(value) && !colorPickerIncludes(next, value))
            next.push(value)
        }
        params.context.set('selected', next)
      },

      /** 单选清回未选：工作色留着，下回打开从它接着调；值变化照常通知，送出空数组。 */
      clearValue: (params) => {
        // 多选没有「未选」；单选已经未选也不重复通知
        if (isMultiple(params) || params.context.get('blank'))
          return
        params.context.set('blank', true)
        params.prop('onValueChange')?.({ value: [] })
      },

      /** 把工作色收进选中值：还没选过、没到上限才收；收完工作色留着，接着调就能添下一个。 */
      addValue: (params) => {
        // 只有多选才有「添加」
        if (!isMultiple(params))
          return
        const color = params.context.get('value')
        const current = params.context.get('selected')
        const max = resolveMaxSelected(params.prop('maxSelected'))
        // 工作色解析不出、已选过或已到上限：不收
        if (!colorParse(color) || colorPickerIncludes(current, color) || (max != null && current.length >= max))
          return
        params.context.set('selected', [...current, color])
      },

      /** 摘掉一个选中色（按颜色比）。 */
      removeValue: (params) => {
        const e = params.event.current()
        if (e.type !== 'VALUE.REMOVE')
          return
        params.context.set('selected', params.context.get('selected').filter(value => !colorSameColor(value, e.value)))
      },

      /** 色块点一下切换：选过的点掉，没选过的加进来（满了就加不进）。 */
      toggleValue: (params) => {
        const e = params.event.current()
        // 事件不对或不是多选：不处理
        if (e.type !== 'VALUE.TOGGLE' || !isMultiple(params))
          return
        const current = params.context.get('selected')
        // 已选中：点一下就摘掉
        if (colorPickerIncludes(current, e.value)) {
          params.context.set('selected', current.filter(value => !colorSameColor(value, e.value)))
          return
        }
        const max = resolveMaxSelected(params.prop('maxSelected'))
        // 没选过但已到上限：加不进
        if (max != null && current.length >= max)
          return
        params.context.set('selected', [...current, e.value])
      },
      /** 表单重置：工作色、锚、选中值或「未选」标记回到声明的默认，并清掉草稿、取色起点与全部错误，再对账一遍。 */
      resetToDefault: (params) => {
        // 非受控才重置锚；受控时锚由外部给的值反解
        if (params.prop('value') === undefined)
          params.context.reset('anchor')
        resetDeclaredValue(params, 'value', 'value', 'defaultValue')
        // 多选还原选中值，单选还原「未选」标记
        if (isMultiple(params))
          resetDeclaredValue(params, 'selected', 'value', 'defaultValue')
        else
          resetDeclaredValue(params, 'blank', 'value', 'defaultValue')
        params.context.reset('draft')
        params.context.reset('sessionValue')
        clearAllErrors(params)
        syncValueError(params)
        syncFormatError(params)
      },

      // 只在受控（open 为布尔）时回写；open 变回 undefined = 转非受控，不强制关闭。常驻形态不认 open
      syncOpen: ({ prop, send }) => {
        const open = prop('open')
        // open 为 undefined 是非受控，不回写；常驻形态不认 open
        if (open === undefined || prop('inline'))
          return
        send(open ? { type: 'CONTROLLED.OPEN' } : { type: 'CONTROLLED.CLOSE' })
      },

      // 常驻形态开关：打开即落展开态；关掉时 open 受控为真就留着，否则收起回到浮层形态
      syncInline: ({ prop, send }) => {
        // 常驻形态开启：落到展开态
        if (prop('inline')) {
          send({ type: 'INLINE.SYNC' })
          return
        }
        // 常驻形态关掉后：open 没被受控为真才收起
        if (!prop('open'))
          send({ type: 'INLINE.CLOSE' })
      },

      recordRecent,

      /** 清空最近使用色。 */
      clearRecent: ({ context }) => {
        // 本来就是空的：不写
        if (context.get('recentColors').length > 0)
          context.set('recentColors', [])
      },

      syncValueError,
      syncFormatError,

      /** 记下被按住的是清空钮还是取色按钮。 */
      startPress: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'PRESS.START')
          context.set('pressed', e.key)
      },
      // 只收自己那一下：另一颗的 keyup 不该把正按着的这颗松开
      endPress: ({ context, event }) => {
        const e = event.current()
        // 松开的不是正按着的那一颗：忽略
        if (e.type === 'PRESS.END' && context.get('pressed') === e.key)
          context.set('pressed', null)
      },
      /** 取色按钮的按压面撤下（浮层收起、进入屏幕取色时）。 */
      releaseEyeDropperPress: ({ context }) => {
        // 按着的是取色按钮才撤
        if (context.get('pressed') === 'eye-dropper')
          context.set('pressed', null)
      },
      /** 按着的途中控件变得不可操作：替它松开。 */
      releaseWhenInert: (params) => {
        const pressed = params.context.get('pressed')
        // 没按着任何一颗
        if (pressed == null)
          return
        // 禁用、只读，或按着的清空钮已收起：松开
        if (params.prop('disabled') || params.prop('readOnly') || (pressed === 'clear' && !clearShown(params)))
          params.context.set('pressed', null)
      },

      syncEyeDropperSupport: ({ scope, context }) => {
        context.set('eyeDropperSupported', colorPickerHasEyeDropper(scope))
      },

      /** 把外部、色板或取色按钮给的串收成工作色。 */
      setValue: (params) => {
        const e = params.event.current()
        if (e.type === 'VALUE.SET')
          applyValueString(params, e.value, e.source ?? 'api')
      },

      /** 取色区按比例落点：x 对应饱和度，y 对应明度（向下变暗）。 */
      setArea: (params) => {
        const e = params.event.current()
        if (e.type !== 'AREA.SET')
          return
        applyHsva(params, { ...currentHsva(params), s: e.x * 100, v: (1 - e.y) * 100 })
      },

      /** 键盘步进取色区：沿所选轴加减一步，Shift 为大步。 */
      stepArea: (params) => {
        const e = params.event.current()
        if (e.type !== 'AREA.STEP')
          return
        const hsva = currentHsva(params)
        const size = stepSize(!!e.large)
        const base = e.axis === 'x' ? hsva.s : hsva.v
        applyHsva(params, colorPickerWithArea(hsva, e.axis, base + e.direction * size))
      },

      /** 取色区某条轴直接跳到最小或最大。 */
      areaToEdge: (params) => {
        const e = params.event.current()
        if (e.type !== 'AREA.TO_EDGE')
          return
        applyHsva(params, colorPickerWithArea(currentHsva(params), e.axis, e.edge === 'min' ? 0 : 100))
      },

      // 内嵌滑块推出来的整份工作色直接落下：它已经按取色器交过去的工作色算好，不再从串反解
      setHsva: (params) => {
        const e = params.event.current()
        if (e.type !== 'HSVA.SET')
          return
        applyHsva(params, e.hsva)
      },

      /** 打字：先留下草稿（框里的字不能被规范文本冲掉），能收下就顺手落值。 */
      setDraft: (params) => {
        const e = params.event.current()
        if (e.type !== 'INPUT.CHANGE')
          return
        params.context.set('draft', { channel: e.channel, text: e.value })
        // 禁用或只读：只留草稿，不落值
        if (!params.guard('canInteract'))
          return
        const next = colorPickerApplyInput(currentHsva(params), e.channel, e.value, params.prop('alpha') ?? false)
        // 收不了：记输入错误，草稿留着供继续修改
        if (!next) {
          setError(params, 'input', { type: 'input', channel: e.channel, value: e.value })
          return
        }
        clearError(params, 'input')
        applyHsva(params, next)
      },

      /** 收下（回车或失焦）：收得了就落值，收不了保留草稿与错误供作者修正。 */
      commitDraft: (params) => {
        const e = params.event.current()
        if (e.type !== 'INPUT.COMMIT')
          return
        const draft = params.context.get('draft')
        // 这个框没有草稿，或改不动：不处理
        if (!draft || draft.channel !== e.channel || !params.guard('canInteract'))
          return
        const next = colorPickerApplyInput(currentHsva(params), e.channel, draft.text, params.prop('alpha') ?? false)
        // 收不了：记输入错误，保留草稿供修正
        if (!next) {
          setError(params, 'input', { type: 'input', channel: draft.channel, value: draft.text })
          return
        }
        applyHsva(params, next)
      },

      clearDraft: (params) => {
        params.context.set('draft', null)
        clearError(params, 'input')
      },

      /** 开始拖动：记下拖的是哪个目标并立即落点。 */
      startDrag: (params) => {
        const e = params.event.current()
        if (e.type !== 'DRAG.START')
          return
        params.context.set('dragTarget', e.target)
        applyPoint(params, e.point)
      },

      /** 拖动中随指针移动改色。 */
      dragMove: (params) => {
        const e = params.event.current()
        const target = params.context.get('dragTarget')
        // 不是移动事件，或当前没在拖
        if (e.type !== 'DRAG.MOVE' || !target)
          return
        applyPoint(params, e.point)
      },

      endDrag: ({ context }) => context.set('dragTarget', null),

      /** 屏幕取色拿到颜色：按串落值。 */
      setValueFromEyeDropper: (params) => {
        const e = params.event.current()
        if (e.type === 'EYE_DROPPER.RESULT')
          applyValueString(params, e.value, 'eye-dropper')
      },

      /** 记下屏幕取色出错。 */
      setEyeDropperError: (params) => {
        const e = params.event.current()
        if (e.type === 'EYE_DROPPER.ERROR')
          setError(params, 'eyeDropper', { type: 'eye-dropper', cause: e.cause })
      },

      /** 开始新一轮屏幕取色前，清掉上次的取色错误，以及来自取色的解析错误。 */
      clearEyeDropperError: (params) => {
        clearError(params, 'eyeDropper')
        const parseError = params.context.get('errors').parse
        // 解析错误是取色带来的才清
        if (parseError?.source === 'eye-dropper')
          clearError(params, 'parse')
      },
      clearErrors: (params) => {
        params.context.set('draft', null)
        clearAllErrors(params)
      },
    },
    effects: {
      // 多选的标签行：首帧就在的标签直接呈现，之后新选的播进场、摘掉的在原处播完退场。
      // 锚点是盒里的触发钮，标签行与它同在盒里，从它往上找到盒再往下取
      trackTagListMotion: ({ refs, send, flush }) => trackSelectionTagMotion({
        flush,
        list: () => refs.get('getAnchorEl')()?.closest<HTMLElement>(COLOR_PICKER_CONTROL_SELECTOR)?.querySelector<HTMLElement>(COLOR_PICKER_TAG_LIST_SELECTOR),
        onTracked: () => send({ type: 'TAG_LIST.TRACKED' }),
      }),
      // 定位全程在 effect 里：引擎订阅的返回值即 cleanup，位置结果写进 context 供 connect 读
      trackPosition: ({ refs, prop, context, flush }) => trackOverlayPosition({
        // 常驻形态没有浮层可定位：不交引擎即不定位，上一次的坐标照常清掉
        engine: prop('inline') ? null : refs.get('position'),
        flush,
        clear: () => context.set('position', null),
        getAnchor: () => refs.get('getAnchorEl')(),
        getFloating: () => refs.get('getFloatingEl')(),
        options: () => overlayPositionOptions({
          placement: prop('placement') ?? COLOR_PICKER_DEFAULT_PLACEMENT,
          offset: prop('offset') ?? OVERLAY_OFFSET,
          dir: prop('dir'),
          size: true,
        }),
        onResult: result => context.set('position', result),
      }),

      // Layer、DismissableLayer 与 FocusScope 共用 Presence 生命周期；退场中仍占栈顶但不再响应关闭。
      trackLayer: ({ refs, send, flush, scope, state, track, prop }) => {
        return trackPresenceResources({
          presence: () => refs.get('presence'),
          // 常驻形态不入层栈：不抢焦点、不点外关闭
          open: () => state.matches('open') && !prop('inline'),
          track,
          acquire: () => trackOverlayLayer({
            // 无 DOM 环境不挂副作用，状态机照常转移
            config: refs.get('config'),
            registerLayer: refs.get('registerLayer'),
            flush,
            active: () => state.matches('open'),
            onDismiss: overlayCloseOnDismiss(send),
            focusScope: {
              // 展开即把焦点送进浮层；非模态，Tab 走得出去后由消解层判定是否收起
              container: () => refs.get('getContentEl')(),
              // 落点显式给取色区拇指，不按「第一个可聚焦的控件」现找：行为宿主先建机器后写属性，
              // 建域那一刻拇指还没有 tabindex，现找会先落到原生可聚焦的数值框上；给定落点时没接住就等宿主提交后再试
              initialFocus: () => refs.get('getAreaThumbEl')(),
              restoreFocus: () => true,
              // 归还落点显式给触发器：Safari 指针激活时也不退回 body。
              restoreTarget: () => refs.get('getAnchorEl')(),
            },
          }),
          flush,
          scope,
        })
      },

      // 跟手交给指针会话：监听挂在文档上，挂在取色区上指针一离开就断，系统收走指针也会收尾
      trackPointer: ({ send, refs }) => {
        const session = createPointerSession({
          doc: resolveSessionDoc(refs.get('getAreaEl')()),
          onMove: ({ point }) => send({ type: 'DRAG.MOVE', point }),
          onEnd: () => send({ type: 'DRAG.END' }),
        })
        return () => session.dispose()
      },

      /** 屏幕取色。拆卸时用 disposed 标记挡掉已过期的 promise 回送，并 abort 接口。 */
      runEyeDropper: ({ scope, send }) => {
        let disposed = false
        let controller: AbortController | null = null
        // 取窗口自己的 AbortController，拿不到就不带 signal
        try {
          controller = new (scope.getWin().AbortController)()
        }
        catch {
          controller = null
        }

        colorPickerOpenEyeDropper(scope, controller?.signal).then(
          (value) => {
            // 已拆卸：丢弃迟到的结果
            if (!disposed)
              send({ type: 'EYE_DROPPER.RESULT', value })
          },
          (error) => {
            // 已拆卸：丢弃；用户放弃算取消，其他算出错
            if (!disposed)
              send(isEyeDropperCancel(error) ? { type: 'EYE_DROPPER.CANCEL' } : { type: 'EYE_DROPPER.ERROR', cause: error })
          },
        )

        return () => {
          disposed = true
          controller?.abort()
        }
      },
    },
  },
})
