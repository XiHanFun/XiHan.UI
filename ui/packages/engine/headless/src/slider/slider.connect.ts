/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ItemQuery, NormalizeProps, PropTypes, Service } from '@xihan-ui/core'
import type { SliderApi, SliderMarkMeta, SliderSchema, SliderThumbState } from './slider.types'
import { dataAttr, focusItem, hasCommandModifier, queryItems } from '@xihan-ui/core'
import { disabledByFieldset } from '../shared/dom/fieldset-disabled'
import { hiddenInputProps } from '../shared/dom/hidden-input'
import { cssPercent } from '../shared/number'
import { sliderAnatomy } from './slider.anatomy'
import { closestThumb, displayPercent, normalizeMarkValues, rangeExtent, thumbBounds, valueToPercent } from './slider.geometry'
import { SLIDER_MAX, SLIDER_MIN, SLIDER_STEP } from './slider.machine'

const parts = sliderAnatomy.build()

// 拇指集合只在事件那一刻查活 DOM，不缓存节点数组，顺序即文档序。
const THUMB_QUERY: ItemQuery = { scope: sliderAnatomy.name, part: 'thumb' }

/** 连接滑块机器与 DOM：按当前状态算出各部件的属性、事件处理与对外 api。 */
export function connectSlider<T extends PropTypes>(
  service: Service<SliderSchema>,
  normalize: NormalizeProps<T>,
): SliderApi<T> {
  const { context, prop, send, scope, state } = service

  const values = context.get('value')
  const activeIndex = context.get('activeIndex')
  const dragging = state.matches('dragging')

  const min = prop('min') ?? SLIDER_MIN
  const max = prop('max') ?? SLIDER_MAX
  const step = prop('step') ?? SLIDER_STEP
  const orientation = prop('orientation') ?? 'horizontal'
  const dir = prop('dir') ?? 'ltr'
  const disabled = !!prop('disabled')
  // 只因原生 fieldset 而禁用时，里面的原生控件已由浏览器停用，不另写 disabled
  const nativeDisabled = disabled && !disabledByFieldset(prop)
  const readOnly = !!prop('readOnly')
  const invalid = !!prop('invalid')
  const required = !!prop('required')
  const editable = !disabled && !readOnly
  const vertical = orientation === 'vertical'
  const inverted = !!prop('inverted')
  const trackFill = prop('trackFill') !== false
  const dragMode = context.get('dragMode')
  // 方向键跟随屏幕方向：只有水平轨道看 dir（几何换算里竖直轨道已把 dir 短路），反向时再对调一次
  const flipHorizontal = !vertical && (dir === 'rtl') !== inverted
  const flipVertical = vertical && inverted
  // 整段拖动只在多拇指、且不只认刻度落点时成立
  const draggableRange = !!prop('draggableRange') && values.length > 1 && !prop('snapToMarks')

  const ids = scope.ids('slider', 'label')
  const bounds = { min, max, step, minStepsBetweenThumbs: prop('minStepsBetweenThumbs') }

  const thumbs: SliderThumbState[] = values.map((value, index) => {
    const own = thumbBounds(values, index, bounds)
    return { index, value, percent: valueToPercent(value, min, max), min: own.min, max: own.max }
  })
  const range = rangeExtent(values, { min, max })
  // 反向时区间从末端量起：显示起点是另一端，长度不变
  const rangeStart = inverted ? 1 - range.end : range.start

  /**
   * 把作者报来的下标收成一个真实存在的位置：下标是作者在部件上的声明，可能越界或是小数，
   * 不收会让 values[index] 变成 undefined 并写出 aria-valuenow="NaN"。
   * value 为空数组时退化到 0。
   */
  const clampIndex = (index: number): number => {
    const whole = Math.trunc(index) || 0
    return values.length === 0 ? 0 : Math.min(Math.max(whole, 0), values.length - 1)
  }

  const thumbAt = (index: number): SliderThumbState =>
    thumbs[clampIndex(index)] ?? { index: 0, value: min, percent: 0, min, max }

  // 五个角色节点共用同一份状态标记，样式层各处一致
  const stateAttrs = (): Record<string, string | undefined> => ({
    'data-orientation': orientation,
    'data-disabled': dataAttr(disabled),
    'data-readonly': dataAttr(readOnly),
    'data-invalid': dataAttr(invalid),
    'data-dragging': dataAttr(dragging),
    // 按住之后挪动过：拇指与区间跟手、不带过渡
    'data-following': dataAttr(dragging && context.get('following')),
  })

  /** 一个拇指的值文本：有格式化函数就用它，没有就念数字本身。 */
  const valueTextOf = (index: number): string => {
    const thumb = thumbAt(index)
    return prop('getValueText')?.({ value: thumb.value, index: thumb.index }) ?? String(thumb.value)
  }

  const stepBy = (index: number, direction: 1 | -1, large = false): void => {
    send({ type: 'THUMB.STEP', index, direction, large })
  }

  /**
   * 已选区间与拇指的定位走逻辑属性：水平用 inline 轴，竖直用 block 轴且从 block-end 起算。
   * 两条轴的键每帧都写全（用不上的写空串清掉）：WC 侧 Object.assign 到 style 上不会撤掉旧键，
   * 换 orientation 时两轴会同时被钉死。
   */
  const axisStyle = (start: number, size?: number): Record<string, string> => vertical
    ? { insetInlineStart: '', inlineSize: '', insetBlockEnd: cssPercent(start), blockSize: size == null ? '' : cssPercent(size) }
    : { insetBlockEnd: '', blockSize: '', insetInlineStart: cssPercent(start), inlineSize: size == null ? '' : cssPercent(size) }

  // 刻度：夹进区间、升序去重；active 供分段上色（单滑块＝小于等于当前值，多滑块＝落在区间里）
  const markDefs = prop('marks') ?? []
  const sortedValues = [...values].sort((a, b) => a - b)
  // 关掉填充时没有已选区间可言，刻度一律不上色
  const markActive = (v: number): boolean => trackFill && (values.length === 1
    ? v <= (values[0] ?? min)
    : v >= (sortedValues[0] ?? min) && v <= (sortedValues[sortedValues.length - 1] ?? min))
  const marks: SliderMarkMeta[] = normalizeMarkValues(markDefs, min, max).map(v => ({
    value: v,
    label: markDefs.find(mark => mark.value === v)?.label,
    percent: valueToPercent(v, min, max),
    active: markActive(v),
  }))

  /** 点刻度文案：最近的滑块跳到这一档。 */
  const jumpToMark = (v: number): void => {
    send({ type: 'THUMB.SET', index: closestThumb(values, v), value: v })
  }

  return {
    value: values,
    range,
    thumbs,
    marks,
    dragging,
    disabled,
    readOnly,
    valueText: index => valueTextOf(clampIndex(index)),
    setValue: next => send({ type: 'VALUE.SET', value: next }),
    setThumbValue: (index, next) => send({ type: 'THUMB.SET', index: clampIndex(index), value: next }),

    // 视觉三轴只落在 root：语气与尺寸都靠自定义属性向下继承，子部件不必各写一份
    getRootProps: () => normalize.element({
      ...parts.root.attrs,
      ...stateAttrs(),
      'data-required': dataAttr(required),
      'data-tone': prop('tone'),
      'data-size': prop('size'),
    }),

    getLabelProps: () => normalize.label({
      ...parts.label.attrs,
      ...stateAttrs(),
      'data-required': dataAttr(required),
      // 不写 for：拇指是 div、不是可被 label 关联的表单控件，写了浏览器也不认。
      // 名字经拇指上的 aria-labelledby 反向挂过去。
      'id': ids.label,
    }),

    getControlProps: () => normalize.element({
      ...parts.control.attrs,
      ...stateAttrs(),
      // 触摸拖动要接管手势：不关掉浏览器滚动/缩放，指针事件会被系统收走（pointercancel）
      style: { touchAction: 'none' },
      // 按下即跳：点轨道任意位置最近的拇指跟过来，拖动由 trackPointer 效应接手。
      // 挂在 control 而不是 track 上，拇指常浮出轨道、只挂 track 抓不住它。
      onPointerDown: (event: PointerEvent) => {
        // 只认主键：右键会顺带弹出上下文菜单，中键是自动滚动
        if (!editable || event.button !== 0)
          return
        // 挡掉文本选中与默认聚焦，否则焦点落在 control 上、松手后方向键没人接
        event.preventDefault()
        // 按在拇指上只推那一个；其余落点由机器判定是跳最近的拇指还是整段平移
        const onThumb = (event.target as Element | null)?.closest?.(parts.thumb.selector) != null
        send({ type: 'DRAG.START', point: { clientX: event.clientX, clientY: event.clientY }, onThumb })
        // 抓住哪个拇指由机器写入 activeIndex，这里现查活 DOM 把焦点转投过去
        const control = event.currentTarget as HTMLElement
        focusItem(queryItems(control, THUMB_QUERY)[context.get('activeIndex')] ?? null)
      },
    }),

    getTrackProps: () => normalize.element({
      ...parts.track.attrs,
      ...stateAttrs(),
    }),

    getRangeProps: () => normalize.element({
      ...parts.range.attrs,
      ...stateAttrs(),
      // 关掉填充时不画已选区间：收起而不是透明，免得还占着命中与读屏
      'hidden': !trackFill || undefined,
      // 两端拇指之间可以整段拖动，皮肤据此给出「抓得住」的光标
      'data-draggable': dataAttr(draggableRange),
      'style': axisStyle(rangeStart, range.end - range.start),
    }),

    getThumbProps: (index) => {
      const thumb = thumbAt(index)
      return normalize.element({
        ...parts.thumb.attrs,
        ...stateAttrs(),
        'role': 'slider',
        // 区间取这个拇指自己能走到的范围：被邻居挡住的那段读屏也走不到
        'aria-valuemin': String(thumb.min),
        'aria-valuemax': String(thumb.max),
        'aria-valuenow': String(thumb.value),
        // 没给格式化函数就不写：缺席时读屏念 aria-valuenow
        'aria-valuetext': prop('getValueText')?.({ value: thumb.value, index: thumb.index }),
        'aria-orientation': orientation,
        'aria-labelledby': prop('labelled') ? ids.label : undefined,
        'aria-label': prop('ariaLabel'),
        // div 上原生 disabled 不生效，用 aria-disabled 并抽掉 Tab 位；readOnly 不抽 Tab 位
        'aria-disabled': disabled ? 'true' : 'false',
        'tabindex': disabled ? undefined : 0,
        'data-index': String(thumb.index),
        // 只有正被推动的那个拇指算 dragging：多拇指时全打上标记，样式层就分不出手在哪一个上；
        // 整段拖动时每个拇指都在动，一起打上
        'data-dragging': dataAttr(dragging && (dragMode === 'range' || thumb.index === activeIndex)),
        'style': axisStyle(displayPercent(thumb.percent, inverted)),
        'onFocus': () => send({ type: 'THUMB.FOCUS', index: thumb.index }),
        // 键盘：方向键与翻页键逐步推动，Home / End 推到端点
        'onKeyDown': (event: KeyboardEvent) => {
          // 推不动时不吞键，带修饰键的组合一律放行
          if (!editable || hasCommandModifier(event))
            return
          const run: Record<string, (() => void) | undefined> = {
            // 上下两键按屏幕方向：竖直轨道 max 在上，反向时 max 在下；水平轨道恒是"向上朝 max"
            ArrowUp: () => stepBy(thumb.index, flipVertical ? -1 : 1),
            ArrowDown: () => stepBy(thumb.index, flipVertical ? 1 : -1),
            ArrowRight: () => stepBy(thumb.index, flipHorizontal ? -1 : 1),
            ArrowLeft: () => stepBy(thumb.index, flipHorizontal ? 1 : -1),
            PageUp: () => stepBy(thumb.index, 1, true),
            PageDown: () => stepBy(thumb.index, -1, true),
            // 多拇指时端点取的是自己被邻居允许的上下界（机器里由 setThumbValue 夹）
            Home: () => send({ type: 'THUMB.TO_MIN', index: thumb.index }),
            End: () => send({ type: 'THUMB.TO_MAX', index: thumb.index }),
          }
          const handler = run[event.key]
          // 不是认识的键：放行
          if (!handler)
            return
          // 认下的键都得拦住，否则方向键滚页面、Home/End 跳到文档两端
          event.preventDefault()
          handler()
        },
      })
    },

    // 值气泡：挂在拇指里，显示这一个拇指的当前值。
    // aria-hidden：同一个值拇指已用 aria-valuetext / aria-valuenow 报过，念第二遍是重复
    getValueTextProps: (index) => {
      const thumb = thumbAt(index)
      return normalize.element({
        ...parts['value-text'].attrs,
        ...stateAttrs(),
        'aria-hidden': true,
        'data-index': String(thumb.index),
        // 只有正被推动的那个拇指算 dragging，皮肤据此决定气泡露不露面；整段拖动时两端的气泡一起露
        'data-dragging': dataAttr(dragging && (dragMode === 'range' || thumb.index === activeIndex)),
      })
    },

    getTickGroupProps: () => normalize.element({
      ...parts['tick-group'].attrs,
      ...stateAttrs(),
    }),

    getTickProps: ({ value: v }) => normalize.element({
      ...parts.tick.attrs,
      'aria-hidden': true,
      'data-passed': dataAttr(markActive(v)),
      'style': axisStyle(displayPercent(valueToPercent(v, min, max), inverted)),
    }),

    getTickLabelProps: ({ value: v }) => normalize.element({
      ...parts['tick-label'].attrs,
      'data-passed': dataAttr(markActive(v)),
      'style': axisStyle(displayPercent(valueToPercent(v, min, max), inverted)),
      // 点文案把最近的滑块跳到这一档；禁用/只读由机器守卫拦
      'onClick': () => jumpToMark(v),
    }),

    // 表单出口：值靠这份原生输入随表单提交；多拇指时逐个同名 append。
    getHiddenInputProps: (index) => {
      const thumb = thumbAt(index)
      return normalize.input({
        ...parts['hidden-input'].attrs,
        'data-index': String(thumb.index),
        ...hiddenInputProps({
          name: prop('name'),
          value: String(thumb.value),
          // 与原生 input[type=range][disabled] 一致：禁用时不提交值
          disabled: nativeDisabled,
        }),
      })
    },
  }
}
