/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ItemQuery, NormalizeProps, PropTypes, Service } from '@xihan-ui/core'
import type {
  DateFieldApi,
  DateFieldSchema,
  DateFieldSegmentProps,
  DateFieldSegmentState,
  DateSegments,
  DateSegmentType,
} from './date-field.types'
import { dataAttr, focusSafely, hasCommandModifier, navIntentFromKey, queryItems, readDirection, resolveLocale, stepIndex } from '@xihan-ui/core'
import { getLocalTimeZone, PlainDateTime } from '@xihan-ui/core/date'
import { DATE_FIELD_EN_US } from '../locale/en-US'
import { clearTriggerProps } from '../shared/dom/clear-trigger'
import { disabledByFieldset } from '../shared/dom/fieldset-disabled'
import { hiddenInputProps } from '../shared/dom/hidden-input'
import { pressHandlers } from '../shared/press'
import { resolveTranslations } from '../shared/translations'
import { dateFieldAnatomy } from './date-field.anatomy'
import { isMetaSegment } from './date-field.blocks'
import {
  applySegmentDigit,
  compareDateSegments,
  DATE_FIELD_GRANULARITY,
  DATE_SEGMENT_PLACEHOLDER,
  dateSegmentRange,
  dateSegmentText,
  parseBoundary,
  parseIsoSegments,
  resolveSegmentSet,
  segmentMaxDigits,
} from './date-field.machine'

const parts = dateFieldAnatomy.build()

// 段位集合只在事件处理器里查活 DOM，顺序即文档序。
const SEGMENT_QUERY: ItemQuery = { scope: dateFieldAnatomy.name, part: 'segment' }

const DIGIT = /^\d$/

/** 把机器状态投影成日期输入各部件的属性与命令；是否填完、是否越界、各段的区间与文字都在这里算出。 */
export function connectDateField<T extends PropTypes>(
  service: Service<DateFieldSchema>,
  normalize: NormalizeProps<T>,
): DateFieldApi<T> {
  const { context, prop, send, scope } = service
  const translations = resolveTranslations(DATE_FIELD_EN_US, prop('translations'))

  const locale = resolveLocale(prop('locale'), scope)
  const granularity = prop('granularity') ?? DATE_FIELD_GRANULARITY
  const timeZone = prop('timeZone') ?? getLocalTimeZone()
  const disabled = !!prop('disabled')
  // 只因原生 fieldset 而禁用时，里面的原生控件已由浏览器停用，不另写 disabled
  const nativeDisabled = disabled && !disabledByFieldset(prop)
  const readOnly = !!prop('readOnly')
  const invalid = !!prop('invalid')
  const required = !!prop('required')
  const editable = !disabled && !readOnly
  const bounds = { min: parseBoundary(prop('min')), max: parseBoundary(prop('max')) }

  // 段集给了就以它为准，没给退回 granularity 那条老路
  const order = resolveSegmentSet(prop('segments'), locale, granularity, prop('hourCycle'))
  const segments = context.get('segments')
  const typing = context.get('typing')
  const focusedSegment = context.get('focusedSegment')
  const rawValue = context.get('value')
  const value = rawValue === '' ? null : rawValue
  const complete = value != null
  const empty = order.every(type => segments[type] == null)
  // 拿算出来的值回读再比，不直接比段位：段集在场时段位里带着季度/周这些派生块，
  // 而边界只有年月日，逐段比会把「季度 2 对边界的 0」当成越界
  const outOfRange = complete && isOutOfRange(parseIsoSegments(value, 'second'), bounds)
  // 越界与显式 invalid 在读屏那里是同一件事：这份输入现在不合法。
  // 整份控件的不合法态照它发，只标出错的那一段等于把反馈藏在一格里
  const flagged = invalid || outOfRange
  const ids = scope.ids('date-field', 'label', 'control')

  const placeholder = prop('placeholder')
  const placeholderOf = (type: DateSegmentType): string =>
    (typeof placeholder === 'object' ? placeholder[type] : undefined) ?? DATE_SEGMENT_PLACEHOLDER[type]
  // 整条占位：一段都没填、焦点也不在段上时才露出；焦点一进来就换回段位
  const placeholderText = typeof placeholder === 'string' && placeholder !== '' ? placeholder : undefined
  const placeholderShown = placeholderText != null && empty && focusedSegment == null

  const labelOf = (type: DateSegmentType): string => translations[type]
  const clearLabel = translations.clearTrigger
  // 填了哪怕一段就能清；禁用与只读下清空钮收起
  // 清空钮缺省开着；写 false 即收起、标准结构不铺，clear() 一并拦下
  const clearable = prop('clearable') !== false
  const canClear = clearable && editable && !empty
  // 清空按钮的按压通道：键盘 / 触屏按住期间的按压面，指针按住由 :active 表出，皮肤两者同一档
  const press = pressHandlers(service)
  // 形态默认落 outline：不写时 root 如实投影，皮肤不再依赖缺省档
  const variant = prop('variant') ?? 'outline'

  // 算出第 index 段（类型 type）的快照：取值、显示文字、可取区间、是否聚焦等
  const state = (type: DateSegmentType, index: number): DateFieldSegmentState => {
    const raw = segments[type]
    const range = dateSegmentRange(type, segments, { ...bounds, set: order, locale })
    return {
      index,
      type,
      value: raw ?? null,
      text: dateSegmentText(type, raw, {
        typing: typing?.segment === type ? typing.digits : null,
        placeholder: placeholderOf(type),
        locale,
      }),
      placeholder: placeholderOf(type),
      label: labelOf(type),
      empty: raw == null,
      min: range.min,
      max: range.max,
      focused: focusedSegment === type,
    }
  }

  const segmentStates = order.map(state)

  /**
   * 作者的声明 → 这一格是第几段。
   *
   * 按段名声明时，段集里没有这一块就给 -1——与下标越界同一条路：那一格收起，不卸载作者节点。
   */
  const indexOf = (props: DateFieldSegmentProps): number =>
    props.segment != null ? order.indexOf(props.segment) : Math.trunc(props.index ?? -1)

  // 焦点锚点：焦点在组内就是它，否则退回首段；整组只占一个 Tab 位。
  // 锚点落在已不属于当前 granularity 的段上时要回到首段，否则整组一个 Tab 位都不剩
  const anchor = focusedSegment != null && order.includes(focusedSegment) ? focusedSegment : order[0]

  /** 事件那一刻现查同组段位：文档序即段序，不缓存节点数组。 */
  const nodesOf = (from: HTMLElement): HTMLElement[] =>
    queryItems(from.closest<HTMLElement>(parts.root.selector), SEGMENT_QUERY)

  // granularity 之外的段带着 hidden 留在文档里（不卸载作者节点），移动时必须跳过它们
  const isSpare = (el: HTMLElement): boolean => el.hasAttribute('hidden')

  // 聚焦第 index 个段位；下标无效（负数）时什么都不做
  const focusAt = (nodes: HTMLElement[], index: number): void => {
    if (index >= 0)
      focusSafely(nodes[index])
  }

  // 从 el 所在的段位朝 intent 方向移动焦点：两端停住不回绕，跳过收起的段
  const moveFrom = (el: HTMLElement, intent: 'next' | 'prev' | 'first' | 'last'): void => {
    const nodes = nodesOf(el)
    // 两端停住不回绕
    focusAt(nodes, stepIndex(nodes.length, nodes.indexOf(el), intent, {
      loop: false,
      skip: i => isSpare(nodes[i]!),
    }))
  }

  return {
    value,
    valueAsDate: toDate(value, timeZone),
    segments: segmentStates,
    complete,
    empty,
    outOfRange,
    disabled,
    readOnly,
    invalid,
    focusedSegment,
    locale,
    granularity,
    canClear,
    clearable,
    setValue: next => send({ type: 'VALUE.SET', value: next }),
    // 清空值；关掉 clearable 时不生效
    clear: () => {
      if (clearable)
        send({ type: 'VALUE.CLEAR' })
    },

    getRootProps: () => normalize.element({
      ...parts.root.attrs,
      'data-variant': variant,
      'data-tone': prop('tone'),
      'data-size': prop('size'),
      'data-disabled': dataAttr(disabled),
      'data-readonly': dataAttr(readOnly),
      'data-invalid': dataAttr(flagged),
      'data-empty': dataAttr(empty),
      'data-complete': dataAttr(complete),
      'data-out-of-range': dataAttr(outOfRange),
    }),

    getLabelProps: () => normalize.element({
      ...parts.label.attrs,
      'id': ids.label,
      // 段位是 div，不是可被 <label for> 标注的控件，所以不产出 for，点标题落到首段自己接管
      'data-disabled': dataAttr(disabled),
      // 点标题：聚焦第一个没收起的段位；禁用时不响应
      'onClick': (event: MouseEvent) => {
        if (disabled)
          return
        const el = event.currentTarget as HTMLElement
        const nodes = nodesOf(el)
        focusAt(nodes, stepIndex(nodes.length, -1, 'first', { skip: i => isSpare(nodes[i]!) }))
      },
    }),

    // control 是唯一的视觉盒：描边、底色、聚焦环由 Field Chrome 家族画在它身上，
    // 三个状态属性供家族按禁用 / 只读 / 校验切换盒观感；size 缺省 md，variant 与 root 同源
    getControlProps: () => normalize.element({
      ...parts.control.attrs,
      // 字段盒是清空钮显隐的宿主：可悬停的精细指针下，指针落在盒上或盒里有焦点时清空钮才显出
      'data-xh-action-owner': '',
      'id': ids.control,
      // 一排段位在读屏那里是一个整体，靠 group 兜住，名字由 label 提供
      'role': 'group',
      'aria-labelledby': prop('labelled') ? ids.label : undefined,
      'aria-label': prop('ariaLabel'),
      'aria-disabled': disabled ? 'true' : 'false',
      'data-xh-field-chrome': '',
      'data-xh-field-size': prop('size') ?? 'md',
      'data-variant': variant,
      'data-disabled': dataAttr(disabled),
      'data-readonly': dataAttr(readOnly),
      'data-invalid': dataAttr(flagged),
    }),

    // 段位与作者写在段间的分隔符都挂在这一层，它占满盒里剩下的宽度，清空钮因此靠在框内末端
    getSegmentGroupProps: () => normalize.element({
      ...parts['segment-group'].attrs,
      // 整条占位的文字由皮肤以生成内容画出，段位与分隔符在它露出时让位
      'data-placeholder-text': placeholderText,
      'data-placeholder-shown': dataAttr(placeholderShown),
      'data-disabled': dataAttr(disabled),
      'data-readonly': dataAttr(readOnly),
      'data-invalid': dataAttr(flagged),
    }),

    segmentOf: props => segmentStates[indexOf(props)],

    // 一个段位的属性：按下标或段名定位；段集里没有这一段（多余的格）就收起而不卸载
    getSegmentProps: (props) => {
      const index = indexOf(props)
      const type = order[index]
      const item = type ? state(type, index) : null
      // 多余的段位收起而不是卸载。键一个不少地照出、只是取值为空：
      // 漏写键的话适配器撤不掉上一帧写下的那些属性
      const spare = item == null
      return normalize.element({
        ...parts.segment.attrs,
        // 按段名声明而段集里没有这一块时下标是 -1，那个数没有意义，不产出
        'data-index': index >= 0 ? String(index) : undefined,
        'data-segment': item?.type,
        'data-placeholder': dataAttr(!!item?.empty),
        'data-disabled': dataAttr(!spare && disabled),
        'data-readonly': dataAttr(!spare && readOnly),
        'data-invalid': dataAttr(!spare && flagged),
        'data-focus': dataAttr(!!item?.focused),
        'hidden': spare || undefined,
        // role=spinbutton 让读屏念出当前值与区间，三个 aria-value* 必须显式给
        'role': spare ? undefined : 'spinbutton',
        'aria-label': item?.label,
        // 一律转字符串：本仓其余 ARIA 数值都是字符串，数值形态在 WC 侧还要多走一次隐式转换
        'aria-valuemin': item == null ? undefined : String(item.min),
        'aria-valuemax': item == null ? undefined : String(item.max),
        // 未填时不给 valuenow，给 0 会被念成「值是 0」
        'aria-valuenow': item?.value == null ? undefined : String(item.value),
        'aria-valuetext': item?.text,
        'aria-disabled': spare ? undefined : (disabled ? 'true' : 'false'),
        'aria-readonly': spare ? undefined : (readOnly ? 'true' : 'false'),
        'aria-required': spare ? undefined : (required ? 'true' : 'false'),
        'aria-invalid': spare ? undefined : (flagged ? 'true' : 'false'),
        // 禁用时整组退出 Tab 序；其余时候只有锚点占位，组内移动交给方向键
        'tabindex': spare || disabled ? undefined : (anchor === item.type ? 0 : -1),
        'onFocus': spare ? undefined : () => send({ type: 'SEGMENT.FOCUS', segment: item.type }),
        'onBlur': spare
          ? undefined
          : () => {
              // 只在本段当下持有锚点时才清：段间移动时旧段 blur 与新段 focus 的先后会把刚记下的锚点抹掉
              if (context.get('focusedSegment') === item.type)
                send({ type: 'SEGMENT.BLUR' })
            },
        'onKeyDown': spare
          ? undefined
          : (event: KeyboardEvent) => {
              // 禁用，或带命令修饰键的组合键：不接管，交给浏览器
              if (disabled || hasCommandModifier(event))
                return
              const el = event.currentTarget as HTMLElement
              const key = event.key

              // 上下键：步进当前段，只读时不处理
              if (key === 'ArrowUp' || key === 'ArrowDown') {
                if (!editable)
                  return
                // 上下键在页面里默认是滚动，接管了就得拦下
                event.preventDefault()
                send({ type: 'SEGMENT.STEP', segment: item.type, delta: key === 'ArrowUp' ? 1 : -1 })
                return
              }

              // 退格：清空当前段，只读时不处理
              if (key === 'Backspace') {
                if (!editable)
                  return
                // 部分浏览器把退格当"后退一页"，一律拦下
                event.preventDefault()
                send({ type: 'SEGMENT.CLEAR', segment: item.type })
                return
              }

              // 上下午段收 a / p 直接指定，与上下键的翻面并行；它没有数字位，数字键在这儿不作数。
              // 换段与上下键仍归它，所以这一段只吃掉这两类键，其余照常往下走
              if (isMetaSegment(item.type)) {
                const period = key === 'a' || key === 'A' ? 'am' : key === 'p' || key === 'P' ? 'pm' : null
                // 按 a / p 直接指定上午或下午
                if (period) {
                  if (!editable)
                    return
                  event.preventDefault()
                  send({ type: 'SEGMENT.PERIOD', period })
                  return
                }
                // 上下午段没有数字位：数字键在这里不作数
                if (DIGIT.test(key))
                  return
              }

              // 数字键：往当前段连续录入，只读时不处理
              if (DIGIT.test(key)) {
                if (!editable)
                  return
                event.preventDefault()
                // 跳不跳段要在写之前算，写完缓冲就被清了；与机器用的是同一个纯函数与同一份活值
                const live = context.get('segments')
                const buffer = context.get('typing')
                const result = applySegmentDigit(
                  buffer?.segment === item.type ? buffer.digits : '',
                  key,
                  {
                    range: dateSegmentRange(item.type, live, { ...bounds, set: order, locale }),
                    maxDigits: segmentMaxDigits(item.type),
                  },
                )
                send({ type: 'SEGMENT.TYPE', segment: item.type, digit: key })
                // 这一位敲满了当前段：焦点自动跳到下一个段位
                if (result?.complete)
                  moveFrom(el, 'next')
                return
              }

              // 只认水平轴与 Home/End，上下键已在前面接走
              const intent = navIntentFromKey(event, { axis: 'horizontal', dir: readDirection(event.currentTarget as Element) })
              // 不是左右键、Home、End：不接管
              if (!intent)
                return
              event.preventDefault()
              moveFrom(el, intent)
            },
      })
    },

    // 清空钮走 Action Control 的 field-inset ghost 档：字段底是 canvas，透明 → 悬停 100 → 按下 200
    getClearTriggerProps: () => normalize.button({
      ...parts['clear-trigger'].attrs,
      // 键盘用户在段位上按退格即可清值
      ...clearTriggerProps({
        size: prop('size') ?? 'md',
        hasValue: !empty,
        canClear,
        pressed: context.get('pressed'),
        press,
        label: clearLabel,
        // 点清空钮：清值、单独通知 onClear，并把焦点送回第一个没收起的段位
        onClear: (event: MouseEvent) => {
          send({ type: 'VALUE.CLEAR' })
          // 按清空钮这一下单独通知：调用方常要在清空后重新查询，只看值变化分不出是清空还是删光了字
          prop('onClear')?.()
          // pointerdown 已拦掉默认聚焦，键盘 / 程序化激活这一路则要主动把焦点送回首段
          focusSafely(nodesOf(event.currentTarget as HTMLElement).find(node => !isSpare(node)))
        },
      }),
    }),

    getHiddenInputProps: () => normalize.input({
      ...parts['hidden-input'].attrs,
      'data-xh-visually-hidden': '',
      ...hiddenInputProps({
        name: prop('name'),
        value: value ?? '',
        disabled: nativeDisabled,
      }),
    }),
  }
}

/** 填齐的日期是否落在 min/max 之外。逐段比而不是比串：两侧精度不同时字符串比不出先后。 */
function isOutOfRange(
  segments: DateSegments,
  bounds: { min: DateSegments | null, max: DateSegments | null },
): boolean {
  const { min, max } = bounds
  // 早于下界算越界；否则再看是否晚于上界
  if (min && compareDateSegments(segments, min) < 0)
    return true
  return !!max && compareDateSegments(segments, max) > 0
}

/** ISO 串 → 原生 Date。算不出来（空值、串坏了）就是 null，不抛给调用方。 */
function toDate(iso: string | null, timeZone: string): Date | null {
  // 空值：没有对应的日期
  if (!iso)
    return null
  try {
    return PlainDateTime.from(iso).toDate(timeZone)
  }
  catch {
    return null
  }
}
