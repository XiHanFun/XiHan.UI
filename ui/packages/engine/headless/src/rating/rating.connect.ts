/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Direction, ItemQuery, NormalizeProps, PressHandlers, PropTypes, Service } from '@xihan-ui/core'
import type { RatingApi, RatingItemProps, RatingItemState, RatingSchema } from './rating.types'
import { contains, createPressTracker, dataAttr, focusItem, hasCommandModifier, ITEM_VALUE_ATTR, itemValue, queryItems, VISUALLY_HIDDEN_STYLE } from '@xihan-ui/core'
import { RATING_EN_US } from '../locale/en-US'
import { disabledByFieldset } from '../shared/dom/fieldset-disabled'
import { resolveTranslations } from '../shared/translations'
import { ratingAnatomy } from './rating.anatomy'
import { clampRating, ratingMax } from './rating.machine'

const parts = ratingAnatomy.build()

// 条目查询描述符，事件处理器据此查活 DOM
const ITEM_QUERY: ItemQuery = { scope: ratingAnatomy.name, part: 'item' }

/** 键盘意图：走一档、取下界、取上界。 */
export type RatingKeyIntent
  = | { kind: 'step', direction: 1 | -1 }
    | { kind: 'min' }
    | { kind: 'max' }

/** 只需要读按键与修饰键，形状放宽以便直接传 KeyboardEvent。 */
export interface RatingKeyEventLike {
  key: string
  ctrlKey?: boolean
  metaKey?: boolean
  altKey?: boolean
  shiftKey?: boolean
}

/**
 * 按键 → 意图，返回 null 表示该键不归评分管。
 *
 * 上/右加一档、下/左减一档，dir 只对调左右。带修饰键的组合一律不接。
 * 不能换成集合导航的 navIntentFromKey：那套把 ArrowUp 翻成"上一项"，落到评分上就是按上键分数变低。
 */
export function ratingIntentFromKey(e: RatingKeyEventLike, dir?: Direction): RatingKeyIntent | null {
  // 带命令键或 Shift 的组合不归评分管
  if (hasCommandModifier(e) || e.shiftKey)
    return null
  const rtl = dir === 'rtl'
  // 上 / 右加一档，下 / 左减一档（rtl 下左右对调）；Home 到最低档，End 到最高档
  switch (e.key) {
    case 'ArrowUp':
      return { kind: 'step', direction: 1 }
    case 'ArrowDown':
      return { kind: 'step', direction: -1 }
    case 'ArrowRight':
      return { kind: 'step', direction: rtl ? -1 : 1 }
    case 'ArrowLeft':
      return { kind: 'step', direction: rtl ? 1 : -1 }
    case 'Home':
      return { kind: 'min' }
    case 'End':
      return { kind: 'max' }
    default:
      return null
  }
}

/**
 * 指针落在这颗星的哪半边：左半边（rtl 下是右半边）算半颗。
 *
 * 宽度量不到时按整颗。
 */
export function ratingValueAtPointer(
  index: number,
  offsetX: number,
  width: number,
  allowHalf?: boolean,
  dir?: Direction,
): number {
  // 不允许半档、宽度量不到或偏移量无效：按整颗算
  if (!allowHalf || !(width > 0) || !Number.isFinite(offsetX))
    return index
  const ratio = dir === 'rtl' ? 1 - offsetX / width : offsetX / width
  return ratio <= 0.5 ? index - 0.5 : index
}

/** 把评分机器的状态投影成各部件的属性与交互：评分带、星、分值文本与表单影子。 */
export function connectRating<T extends PropTypes>(
  service: Service<RatingSchema>,
  normalize: NormalizeProps<T>,
): RatingApi<T> {
  const { context, prop, send, scope } = service
  const count = ratingMax(prop('count'))
  const allowHalf = !!prop('allowHalf')
  const disabled = !!prop('disabled')
  // 只因原生 fieldset 而禁用时，里面的原生控件已由浏览器停用，不另写 disabled
  const nativeDisabled = disabled && !disabledByFieldset(prop)
  const readOnly = !!prop('readOnly')
  const required = !!prop('required')
  const invalid = !!prop('invalid')
  const dir = prop('dir') ?? 'ltr'
  // 能否改值；能否聚焦另见 tabindex
  const interactive = !disabled && !readOnly

  // 按压通道：真源是机器 context 里「正被按住的那颗星」（按序号记），每颗各自合成一份跟踪器；
  // 触屏按住投影 data-pressed，指针按住由 :active 表出，皮肤两者同一档（icon ghost 档的换底与缩放由家族给）。
  // 星是 role=radio 的 span，Space / Enter 在它上面什么都不做（评分靠方向键走档），键盘那一路不交给跟踪器：
  // 什么都不发生的按键不该有按下的回执。悬停预览与按压互相独立，松开不清预览
  const pressedValue = context.get('pressedValue')
  const press = (item: RatingItemProps): PressHandlers => createPressTracker({
    isPressed: () => context.get('pressedValue') === item.value,
    onChange: down => send(down ? { type: 'PRESS.START', value: item.value } : { type: 'PRESS.END', value: item.value }),
  })
  const ids = scope.ids('rating', 'label')

  const value = clampRating(context.get('value'), count, allowHalf)
  // 不可交互时不认预览
  const hoveredValue = interactive ? (context.get('hoveredValue') ?? null) : null
  const focusedValue = context.get('focusedValue') ?? null
  const highlightedValue = hoveredValue ?? value
  const empty = value <= 0

  const items = Array.from({ length: count }, (_, i) => i + 1)

  // 星星那一格里只有符号，交给内容会随高亮在两个符号之间来回变，所以星里没有作者内容时发一条名字，
  // 取 translations.item（作者给的或语言包里的），都没给时取英文缺省。
  // 作者往星里放了自己的内容（文字或带名字的节点）就不发：写死一句会把那句盖掉，读屏念到的就不是屏幕上的东西
  const itemLabel = resolveTranslations(RATING_EN_US, prop('translations')).item

  // roving tabindex 锚点：优先焦点值，否则当前值；都没有时由 control 兜底进 Tab 序列
  const anchor = focusedValue ?? (value > 0 ? Math.min(Math.ceil(value), count) : null)

  /** 承载某个值的那颗星：半档挂在它右边那颗上（2.5 挂第 3 颗）。 */
  const starOf = (v: number): number => (v > 0 ? Math.min(Math.ceil(v), count) : 1)

  const getItemState = (item: RatingItemProps): RatingItemState => {
    // 这颗星正好是预览值的落点（含半档）
    const atEdge = highlightedValue > 0 && Math.ceil(highlightedValue) === item.value
    return {
      value: item.value,
      // aria-checked 只认真实值，不认悬停预览
      checked: value > 0 && Math.ceil(value) === item.value,
      // 半档那颗星不满足 value <= highlightedValue，靠 atEdge 补上
      highlighted: highlightedValue > 0 && (item.value <= highlightedValue || atEdge),
      half: allowHalf && atEdge && !Number.isInteger(highlightedValue),
    }
  }

  /** 现查条目，按值找到那颗星并聚焦；找不到就不动。 */
  const focusStar = (container: HTMLElement, star: number): void => {
    const found = queryItems(container, ITEM_QUERY).find(el => itemValue(el) === String(star))
    focusItem(found ?? null)
  }

  /** 指针事件落在这颗星的哪一档，宽度与 offsetX 在事件那一刻现量。 */
  const pointerValue = (index: number, e: MouseEvent): number => {
    const el = e.currentTarget as HTMLElement | null
    return ratingValueAtPointer(index, e.offsetX, el?.clientWidth ?? 0, allowHalf, dir)
  }

  return {
    value,
    hoveredValue,
    highlightedValue,
    valueText: String(highlightedValue),
    count,
    empty,
    disabled,
    readOnly,
    invalid,
    items,
    getItemState,
    setValue: next => send({ type: 'VALUE.SET', value: next }),

    getRootProps: () => normalize.element({
      ...parts.root.attrs,
      'data-tone': prop('tone'),
      'data-size': prop('size'),
      'data-disabled': dataAttr(disabled),
      'data-readonly': dataAttr(readOnly),
      'data-invalid': dataAttr(invalid),
      'data-empty': dataAttr(empty),
    }),

    getLabelProps: () => normalize.element({
      ...parts.label.attrs,
      'id': ids.label,
      'data-disabled': dataAttr(disabled),
    }),

    // 分值文本：写在 root 里、control 的兄弟（role=radiogroup 的子节点该是星星本身）。
    // aria-hidden：同一个分值整条带子已由每颗星的可及名报过，念第二遍是重复
    getValueTextProps: () => normalize.element({
      ...parts['value-text'].attrs,
      'aria-hidden': true,
      'data-disabled': dataAttr(disabled),
      'data-readonly': dataAttr(readOnly),
      'data-invalid': dataAttr(invalid),
      // 一颗星没点亮：作者据此换一句「暂无评分」
      'data-empty': dataAttr(highlightedValue === 0),
    }),

    getControlProps: () => normalize.element({
      ...parts.control.attrs,
      'role': 'radiogroup',
      'aria-labelledby': prop('labelled') ? ids.label : undefined,
      'aria-label': prop('ariaLabel'),
      'aria-orientation': 'horizontal',
      // 四个 aria 布尔显式写 true/false：省略是"没说"，显式 false 是"明确说了不是"
      'aria-disabled': disabled ? 'true' : 'false',
      'aria-readonly': readOnly ? 'true' : 'false',
      'aria-required': required ? 'true' : 'false',
      'aria-invalid': invalid ? 'true' : 'false',
      'data-disabled': dataAttr(disabled),
      'data-readonly': dataAttr(readOnly),
      'data-invalid': dataAttr(invalid),
      // 禁用时整条带子退出 Tab 序列；否则焦点在带外时容器兜底进 Tab 序列。
      // 判据只能用 focusedValue：anchor 可能指向一个已被删掉的条目，那时没有条目认领 tabindex=0
      'tabindex': disabled ? undefined : (focusedValue == null ? 0 : -1),
      // focus 不冒泡，只在容器自己被聚焦时跑
      'onFocus': (e: FocusEvent) => {
        // 禁用：不接管焦点
        if (disabled)
          return
        const container = e.currentTarget as HTMLElement
        // 只接管从带外进来的焦点
        if (contains(container, e.relatedTarget as Node | null))
          return
        focusStar(container, anchor ?? 1)
      },
      // 焦点离开整条评分带才上报失焦；带内换星不算
      'onFocusOut': (e: FocusEvent) => {
        const container = e.currentTarget as HTMLElement
        // 焦点仍在带内
        if (contains(container, e.relatedTarget as Node | null))
          return
        send({ type: 'CONTROL.BLUR' })
      },
      // 指针离开与指针被系统抢走都要收起预览
      'onPointerLeave': () => send({ type: 'HOVER.CLEAR' }),
      'onPointerCancel': () => send({ type: 'HOVER.CLEAR' }),
      // 键盘：方向键走一档，Home / End 到两端，再让焦点跟着新值
      'onKeyDown': (e: KeyboardEvent) => {
        // 只读或禁用：不响应
        if (!interactive)
          return
        const intent = ratingIntentFromKey(e, dir)
        // 非评分键不拦截
        if (!intent)
          return
        e.preventDefault()
        // 按意图分派：走一档、到最低档或到最高档
        if (intent.kind === 'step')
          send({ type: 'VALUE.STEP', direction: intent.direction })
        else if (intent.kind === 'min')
          send({ type: 'VALUE.TO_MIN' })
        else
          send({ type: 'VALUE.TO_MAX' })
        // 焦点跟着新值走；受控且宿主未写回时读到旧值，焦点原地不动
        const next = clampRating(context.get('value'), count, allowHalf)
        focusStar(e.currentTarget as HTMLElement, starOf(next))
      },
    }),

    // 一颗星：role=radio，带评分与预览的状态标记，指针点选与悬停预览，触屏按住投影按压面
    getItemProps: (item) => {
      const s = getItemState(item)
      const handlers = press(item)
      return normalize.element({
        ...parts.item.attrs,
        'role': 'radio',
        'aria-label': item.authored ? undefined : itemLabel(item.value, count),
        'aria-posinset': item.value,
        'aria-setsize': count,
        'aria-checked': s.checked ? 'true' : 'false',
        // 用 aria-disabled 而非原生 disabled，保持可聚焦
        'aria-disabled': disabled ? 'true' : 'false',
        // 星是定尺的独立动作控件（「星」）：接 Action Control icon 档、ghost 形态（静息透明），
        // 按下 / 禁用面、0.97 缩放与换底、焦点环由家族配方给，皮肤只把使用者槽映射到桥接槽；
        // 盒固定 24px（xs 档），字形随 size 由皮肤另给
        'data-xh-action-control': '',
        'data-xh-action-profile': 'icon',
        'data-xh-action-variant': 'ghost',
        'data-xh-action-display': 'always',
        'data-xh-action-size': 'xs',
        // 导航与聚焦都以此为条目身份
        [ITEM_VALUE_ATTR]: String(item.value),
        'data-state': s.checked ? 'checked' : 'unchecked',
        'data-highlighted': dataAttr(s.highlighted),
        'data-half': dataAttr(s.half),
        'data-disabled': dataAttr(disabled),
        'data-readonly': dataAttr(readOnly),
        'data-invalid': dataAttr(invalid),
        // 锚点条目独占 Tab 位；整体禁用时节点彻底不可聚焦
        'tabindex': disabled ? undefined : (anchor === item.value ? 0 : -1),
        // 触屏按住投影 data-pressed，皮肤的按下面同时认它与指针 :active；与评分、预览互相独立
        'data-pressed': dataAttr(pressedValue === item.value),
        'onPointerDown': handlers.onPointerDown,
        'onPointerUp': handlers.onPointerUp,
        'onPointerCancel': handlers.onPointerCancel,
        // 点选这颗星（带半档时按落点半边算）
        'onClick': (e: MouseEvent) => {
          // 只读或禁用：不响应
          if (!interactive)
            return
          send({ type: 'ITEM.SELECT', value: pointerValue(item.value, e) })
        },
        // 只读时也记焦点，方向键据此起步
        'onFocus': () => send({ type: 'ITEM.FOCUS', index: item.value }),
        // 悬停预览：指针移到哪颗星的哪半边就预览到哪
        'onPointerMove': (e: PointerEvent) => {
          // 只读或禁用：不预览
          if (!interactive)
            return
          send({ type: 'ITEM.HOVER', value: pointerValue(item.value, e) })
        },
      })
    },

    // 表单出口：评分随这份原生输入提交，对键盘与读屏不可见
    getHiddenInputProps: () => normalize.input({
      ...parts['hidden-input'].attrs,
      'type': 'text',
      // 缺省时不产出该属性，输入不参与提交
      'name': prop('name'),
      // 还没评时提交空串而不是 "0"，让 required 能拦住提交
      'value': empty ? '' : String(value),
      'required': required || undefined,
      // 原生 disabled，禁用时不提交值
      'disabled': nativeDisabled || undefined,
      // 只读随 prop 走，恒真会让 required 不生效
      'readonly': readOnly || undefined,
      'tabindex': -1,
      'aria-hidden': true,
      'data-disabled': dataAttr(disabled),
      'style': VISUALLY_HIDDEN_STYLE,
    }),
  }
}
