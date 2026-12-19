/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ItemQuery, NavIntent, NormalizeProps, PropTypes, Service } from '@xihan-ui/core'
import type { TimeFieldApi, TimeFieldSchema, TimeSegmentType } from './time-field.types'
import { dataAttr, focusSafely, hasCommandModifier, ITEM_VALUE_ATTR, navigateItems, navIntentFromKey, queryItems, readDirection } from '@xihan-ui/core'
import { TIME_FIELD_EN_US } from '../locale/en-US'
import { clearTriggerProps } from '../shared/dom/clear-trigger'
import { disabledByFieldset } from '../shared/dom/fieldset-disabled'
import { hiddenInputProps } from '../shared/dom/hidden-input'
import { pressHandlers } from '../shared/press'
import { TIME_FIELD_GRANULARITY } from '../shared/time/time-value'
import { resolveTranslations } from '../shared/translations'
import { timeFieldAnatomy } from './time-field.anatomy'
import {
  appendSegmentDigit,
  isTimeOutOfRange,
  resolveHourCycle,
  resolveTimeDraft,
  segmentNumber,
  segmentRange,
  timeSegments,
  timeSegmentText,
} from './time-field.machine'

const parts = timeFieldAnatomy.build()

// 段集合只在事件处理器里查活 DOM：那一刻两个适配器看到的是同一份文档，顺序即文档序。
const SEGMENT_QUERY: ItemQuery = { scope: timeFieldAnatomy.name, part: 'segment' }

/** 把状态机投影成时间输入的 API 与各部件属性：派生值状态、可显示的段、能否清空与越界标记，并接上段间移动、加减、数字直输与清空。 */
export function connectTimeField<T extends PropTypes>(
  service: Service<TimeFieldSchema>,
  normalize: NormalizeProps<T>,
): TimeFieldApi<T> {
  const { context, prop, send, scope } = service
  // 段的读屏名字缺省取 en-US 语言包，不走 Intl.DisplayNames：
  // 后者依赖运行环境的默认 locale 与 ICU 数据完整度，同一份代码会产出不同 DOM。要本地化就经 translations 交进来。
  const translations = resolveTranslations(TIME_FIELD_EN_US, prop('translations'))
  const ids = scope.ids('time-field', 'label', 'control')

  const locale = prop('locale')
  const hourCycle = resolveHourCycle(prop('hourCycle'), locale)
  const granularity = prop('granularity') ?? TIME_FIELD_GRANULARITY
  const placeholder = prop('placeholder')
  const disabled = !!prop('disabled')
  // 只因原生 fieldset 而禁用时，里面的原生控件已由浏览器停用，不另写 disabled
  const nativeDisabled = disabled && !disabledByFieldset(prop)
  const readOnly = !!prop('readOnly')
  const invalid = !!prop('invalid')
  const required = !!prop('required')
  // 只读与禁用在"能不能改"上是一回事，在"能不能聚焦"上不是；后者见 tabindex
  const editable = !disabled && !readOnly

  const value = context.get('value')
  const draft = resolveTimeDraft(value, context.get('draft'))
  const segments = timeSegments(granularity, hourCycle)
  const empty = value === ''
  // 清空按钮只在有东西可清、且改得动的时候显形
  // 清空钮缺省开着；写 false 即收起，clear() 一并拦下
  const clearable = prop('clearable') !== false
  const canClear = clearable && editable && !empty
  // 清空按钮的按压通道：键盘 / 触屏按住期间的按压面，指针按住由 :active 表出，皮肤两者同一档
  const press = pressHandlers(service)
  const outOfRange = isTimeOutOfRange(value, prop('min'), prop('max'))
  // 越界与显式 invalid 在读屏那里是同一件事：这份输入现在不合法
  const flagged = invalid || outOfRange
  // 形态默认落 outline：不写时 root 如实投影，皮肤不再依赖缺省档
  const variant = prop('variant') ?? 'outline'

  const focusedSegment = context.get('focusedSegment')
  /**
   * roving tabindex 的唯一锚点：焦点在组内跟焦点走，否则落在第一段。
   * 判据先过一遍这一段此刻还在不在：granularity 或 hourCycle 变小时它可能已被收起。
   */
  const anchor: TimeSegmentType = focusedSegment != null && segments.includes(focusedSegment)
    ? focusedSegment
    : segments[0]!

  const textOf = (segment: TimeSegmentType): string =>
    timeSegmentText(draft, segment, { hourCycle, locale, placeholder })

  /** 事件那一刻现查同组段：收起的段（被 granularity/hourCycle 关掉的那些）不参与移动。 */
  const liveSegments = (from: HTMLElement): HTMLElement[] =>
    queryItems(from.closest<HTMLElement>(parts.root.selector), SEGMENT_QUERY)
      .filter(el => !el.hasAttribute('hidden'))

  /**
   * 段间移动，不回绕也不跳过任何一段。
   * 禁用是整份控件的事，那时键盘早在处理器开头就被挡下了。
   */
  const moveFocus = (from: HTMLElement, current: TimeSegmentType, intent: NavIntent): void => {
    const next = navigateItems(liveSegments(from), current, intent, { loop: false, focusDisabled: true })
    focusSafely(next)
  }

  /** 把焦点送到第一段：从组件内任一节点往上找到 root，再往下取第一个未收起的段。 */
  const focusFirstSegment = (from: HTMLElement): void => {
    const root = from.closest<HTMLElement>(parts.root.selector)
    focusSafely(queryItems(root, SEGMENT_QUERY).find(el => !el.hasAttribute('hidden')))
  }

  return {
    value,
    empty,
    outOfRange,
    disabled,
    readOnly,
    invalid,
    canClear,
    clearable,
    hourCycle,
    granularity,
    segments,
    focusedSegment,
    getSegmentText: ({ segment }) => textOf(segment),
    setValue: next => send({ type: 'VALUE.SET', value: next }),
    // 清空整个值；关了 clearable 时不生效
    clear: () => {
      // 关了 clearable：clear() 不生效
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
      'data-out-of-range': dataAttr(outOfRange),
    }),

    getLabelProps: () => normalize.label({
      ...parts.label.attrs,
      'id': ids.label,
      'data-disabled': dataAttr(disabled),
      // 段是 span 而非原生控件，<label for> 无处可写，点标题聚焦第一段只能在这里接管
      'onClick': (event: MouseEvent) => {
        // 禁用时点标题不聚焦
        if (disabled)
          return
        focusFirstSegment(event.currentTarget as HTMLElement)
      },
    }),

    // control 是唯一的视觉盒：描边、底色、聚焦环由 Field Chrome 家族画在它身上，
    // 三个状态属性供家族按禁用 / 只读 / 校验切换盒观感；size 缺省 md，variant 与 root 同源
    getControlProps: () => normalize.element({
      ...parts.control.attrs,
      // 字段盒是清空钮显隐的宿主：可悬停的精细指针下，指针落在盒上或盒里有焦点时清空钮才显出
      'data-xh-action-owner': '',
      'id': ids.control,
      // 几段合起来才是一个控件，靠 group 兜住，名字由 label 提供
      'role': 'group',
      'aria-labelledby': prop('labelled') ? ids.label : undefined,
      'aria-label': prop('ariaLabel'),
      // group 只支持全局属性，只读与必填不在其列，那两位由各段自己报
      'aria-disabled': disabled ? 'true' : 'false',
      'aria-invalid': flagged ? 'true' : 'false',
      'data-xh-field-chrome': '',
      'data-xh-field-size': prop('size') ?? 'md',
      'data-variant': variant,
      'data-disabled': dataAttr(disabled),
      'data-readonly': dataAttr(readOnly),
      'data-invalid': dataAttr(flagged),
      'data-empty': dataAttr(empty),
    }),

    // 段位与作者写在段间的分隔符都挂在这一层，它占满盒里剩下的宽度，清空钮因此靠在框内末端
    getSegmentGroupProps: () => normalize.element({
      ...parts['segment-group'].attrs,
      'data-disabled': dataAttr(disabled),
      'data-readonly': dataAttr(readOnly),
      'data-invalid': dataAttr(flagged),
    }),

    // 单段的属性：身份、读屏数值范围与文字、禁用 / 只读 / 校验状态、Tab 锚点，以及焦点与键盘处理
    getSegmentProps: ({ segment }) => {
      // 这一段此刻参不参与显示；不参与的收起而不是卸载，granularity 改回去时要原地复现
      const active = segments.includes(segment)
      const range = segmentRange(segment, hourCycle)
      const num = segmentNumber(draft, segment, hourCycle)
      return normalize.element({
        ...parts.segment.attrs,
        // 每一段都是一个可加减的数，用 spinbutton
        'role': 'spinbutton',
        // 导航与聚焦都以此为段的身份（事件那一刻现查 DOM 时按它定位）
        [ITEM_VALUE_ATTR]: segment,
        'aria-label': translations[segment],
        'aria-valuemin': range.min,
        'aria-valuemax': range.max,
        // 空段没有当前值，此时不写 aria-valuenow，写 0 会被念成零点
        'aria-valuenow': num ?? undefined,
        // 读屏念出的与眼睛看到的是同一串，空段念的是占位符
        'aria-valuetext': textOf(segment),
        'aria-disabled': disabled ? 'true' : 'false',
        'aria-readonly': readOnly ? 'true' : 'false',
        'aria-required': required ? 'true' : 'false',
        'aria-invalid': flagged ? 'true' : 'false',
        'data-placeholder': dataAttr(num == null),
        'data-focus': dataAttr(focusedSegment === segment),
        'data-disabled': dataAttr(disabled),
        'data-readonly': dataAttr(readOnly),
        'data-invalid': dataAttr(flagged),
        'hidden': !active || undefined,
        // 整组只占一个 Tab 位，段之间靠左右键走；禁用时连 -1 都不给，整份控件退出 Tab 序列
        'tabindex': disabled || !active ? undefined : (anchor === segment ? 0 : -1),
        'onFocus': () => send({ type: 'SEGMENT.FOCUS', segment }),
        // 失焦：只在本段仍是焦点锚点时才清掉锚点
        'onBlur': () => {
          // 判据是本段当下正持有焦点锚点：段间移动时旧段的 blur 先于新段的 focus 派发，
          // 无条件清会把刚记下的锚点抹掉
          if (context.get('focusedSegment') === segment)
            send({ type: 'SEGMENT.BLUR' })
        },
        // 段上的键盘：左右与 Home / End 换段，上下加减，退格 / Delete 清空本段，上下午段收 a / p，数字直输（填满自动跳下一段）
        'onKeyDown': (event: KeyboardEvent) => {
          // 禁用，或带命令修饰键（如 Ctrl / Meta 组合）：不接这次按键
          if (disabled || hasCommandModifier(event))
            return
          const el = event.currentTarget as HTMLElement
          const key = event.key

          // 段间移动只认水平轴与 Home/End，上下键归加减
          const intent = navIntentFromKey(event, { axis: 'horizontal', dir: readDirection(event.currentTarget as Element) })
          if (intent) {
            // 左右键在可聚焦元素上可能滚动页面，必须拦下
            event.preventDefault()
            moveFocus(el, segment, intent)
            return
          }

          if (key === 'ArrowUp' || key === 'ArrowDown') {
            // 改不动的时候不拦，上下键还要留给页面滚动
            if (!editable)
              return
            event.preventDefault()
            send({ type: 'SEGMENT.STEP', segment, delta: key === 'ArrowUp' ? 1 : -1 })
            return
          }

          // 退格 / Delete：清空本段，只读时不动
          if (key === 'Backspace' || key === 'Delete') {
            // 只读时不动
            if (!editable)
              return
            event.preventDefault()
            send({ type: 'SEGMENT.CLEAR', segment })
            return
          }

          if (segment === 'dayPeriod') {
            // 上下午段收 a/p 直接指定，与上下键的翻面并行
            const period = key === 'a' || key === 'A' ? 'am' : key === 'p' || key === 'P' ? 'pm' : null
            // 不是 a / p，或当前不可编辑：不处理
            if (!period || !editable)
              return
            event.preventDefault()
            send({ type: 'SEGMENT.PERIOD', period })
            return
          }

          // 数字键：写入本段，只读时不动
          if (key.length === 1 && key >= '0' && key <= '9') {
            // 只读时不动
            if (!editable)
              return
            event.preventDefault()
            // 这一段还吃不吃得下第二位，与机器里跑的是同一个纯函数、同一份入参
            const result = appendSegmentDigit(
              context.get('typeBuffer'),
              key,
              segmentRange(segment, hourCycle),
            )
            send({ type: 'SEGMENT.DIGIT', segment, digit: key })
            // 填满即跳下一段
            if (result.done)
              moveFocus(el, segment, 'next')
          }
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
        label: translations.clearTrigger,
        // 清空钮点击：清值并通知 onClear，再把焦点送回第一段
        onClear: (event: MouseEvent) => {
          send({ type: 'VALUE.CLEAR' })
          // 按清空钮这一下单独通知：调用方常要在清空后重新查询，只看值变化分不出是清空还是删光了字
          prop('onClear')?.()
          // pointerdown 已拦掉默认聚焦，键盘/程序化激活这一路则要主动把焦点送回第一段
          focusFirstSegment(event.currentTarget as HTMLElement)
        },
      }),
    }),

    getHiddenInputProps: () => normalize.input({
      ...parts['hidden-input'].attrs,
      'data-xh-visually-hidden': '',
      ...hiddenInputProps({
        name: prop('name'),
        value,
        disabled: nativeDisabled,
      }),
    }),
  }
}
