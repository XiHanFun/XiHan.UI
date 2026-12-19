/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ItemQuery, NormalizeProps, PressHandlers, PropTypes, Service } from '@xihan-ui/core'
import type { ToggleGroupApi, ToggleGroupItemProps, ToggleGroupNodeMeta, ToggleGroupSchema } from './toggle-group.types'
import { contains, createPressTracker, dataAttr, focusItem, isItemDisabled, ITEM_VALUE_ATTR, itemValue, navigateItems, navIntentFromKey, queryItems, VISUALLY_HIDDEN_STYLE } from '@xihan-ui/core'
import { decodeMetas, decodeValues, encodeSelection, keyedGetters, valueCodecOf } from '../shared/collection/value-codec'
import { disabledByFieldset } from '../shared/dom/fieldset-disabled'
import { toggleGroupAnatomy } from './toggle-group.anatomy'

const parts = toggleGroupAnatomy.build()

// 条目集合只在事件处理器里查活 DOM，顺序即文档序；归属过滤保证嵌套的两组开关互不吞并。
const ITEM_QUERY: ItemQuery = { scope: toggleGroupAnatomy.name, part: 'item' }

/**
 * 值边界之外的那一层：作者的值在这里解回原值、收进来的值编成键，里面的 connectToggleGroupKeys 只认键。
 * V 是作者那一侧的值类型，由根组件按 value / collection 推断后交下来。
 */
export function connectToggleGroup<T extends PropTypes, V = string>(
  service: Service<ToggleGroupSchema>,
  normalize: NormalizeProps<T>,
): ToggleGroupApi<T, V> {
  const api = connectToggleGroupKeys(service, normalize)
  const codec = valueCodecOf(service.scope)
  return {
    ...api,
    collection: decodeMetas(codec, api.collection, service.prop('collection')),
    value: decodeValues(codec, api.value),
    focusedValue: api.focusedValue == null ? null : codec.value(api.focusedValue),
    isSelected: value => api.isSelected(codec.key(value)),
    setValue: next => api.setValue(encodeSelection(codec, next) ?? null),
    // 收值的 getter 换成先编码的版本
    ...keyedGetters(codec, api, ['getItemProps']),
  } as ToggleGroupApi<T, V>
}

/** 把成组切换的状态翻成 api：选中集合、roving 焦点锚点、按压通道、各部件的属性，以及方向键导航。 */
function connectToggleGroupKeys<T extends PropTypes>(
  service: Service<ToggleGroupSchema>,
  normalize: NormalizeProps<T>,
): ToggleGroupApi<T> {
  const { context, prop, send } = service
  const value = context.get('value')

  // collection 推出的条目元信息：显示文本与禁用都在这里定案，条目部件只报 value
  const collection: ToggleGroupNodeMeta[] = (prop('collection') ?? []).map(node => ({
    value: node.value,
    key: node.value,
    label: node.label ?? node.value,
    disabled: !!node.disabled,
  }))
  const metaOf = new Map(collection.map(meta => [meta.value, meta]))

  const focusedValue = context.get('focusedValue') ?? null
  const multiple = !!prop('multiple')
  const groupDisabled = !!prop('disabled')
  // 只因原生 fieldset 而禁用时，里面的原生控件已由浏览器停用，不另写 disabled
  const nativeGroupDisabled = groupDisabled && !disabledByFieldset(prop)
  const readOnly = !!prop('readOnly')
  const invalid = !!prop('invalid')
  const required = !!prop('required')
  const orientation = prop('orientation') ?? 'horizontal'
  const dir = prop('dir') ?? 'ltr'
  const loop = prop('loop') ?? true
  const rovingFocus = prop('rovingFocus') ?? true
  const split = prop('split') ?? true

  const isSelected = (target: string): boolean => value.includes(target)
  // 组禁用向下传导到每个条目；条目也能单独禁用：部件上写的优先，没写就回 collection 里查
  const isDisabled = (item: ToggleGroupItemProps): boolean =>
    groupDisabled || (item.disabled ?? metaOf.get(item.value)?.disabled ?? false)

  // roving tabindex 的唯一锚点：焦点在组内跟焦点走，否则跟第一个选中值走。
  const anchor = focusedValue ?? value[0] ?? null

  // 按压通道：真源是机器 context 里「正被按住的那一个」（按 value 记），每个条目各自合成一份跟踪器；
  // Space / Enter 与触屏按住投影 data-pressed，指针按住由 :active 表出，家族配方两者同一档。
  // 开关态（aria-pressed / aria-checked）与按压互相独立；条目自身的禁用只有 connect 知道，随 PRESS.START
  // 带给机器的守卫
  const pressedValue = context.get('pressedValue')
  const press = (item: ToggleGroupItemProps): PressHandlers => createPressTracker({
    isPressed: () => context.get('pressedValue') === item.value,
    onChange: down => send(down
      ? { type: 'PRESS.START', value: item.value, disabled: isDisabled(item) || readOnly }
      : { type: 'PRESS.END', value: item.value }),
  })

  /** 条目的 Tab 停靠位。关掉 roving 后每个条目都自成一个停靠点。 */
  const itemTabIndex = (item: ToggleGroupItemProps): number => {
    // 关掉 roving：每个条目各占一个 Tab 位
    if (!rovingFocus)
      return 0
    return anchor === item.value ? 0 : -1
  }

  /**
   * 容器的 Tab 停靠位。
   * 判据是 focusedValue == null 而不是 anchor == null：anchor 可能指向已删掉或不在选项里的条目，
   * 那时无人认领 tabindex=0。焦点已在组内时容器让位，Tab 才能正常离开本组。
   * 关掉 roving 时条目自己全在 Tab 序列里，容器不再占位。
   * 整组禁用时同样不占位：方向键一概不响应，留着就是个什么都不通的 Tab 停靠点。
   */
  const rootTabIndex = (): number | undefined => {
    // 整组禁用：容器不占 Tab 位
    if (groupDisabled)
      return undefined
    // 关掉 roving：条目自己都在 Tab 序列里，容器只能被程序聚焦
    if (!rovingFocus)
      return -1
    return focusedValue == null ? 0 : -1
  }

  /** 方向键落点：起点用锚点（作者声明的值），终点用事件那一刻的活 DOM 算。 */
  const navigate = (container: HTMLElement, event: KeyboardEvent): void => {
    // axis 'both'：四个方向键都搬焦点，orientation 只描述视觉排布。
    // dir 只对调左右键，上下键在 rtl 下语义不变
    const intent = navIntentFromKey(event, { axis: 'both', dir })
    // 返回 null 表示该键不归导航管，此时绝不 preventDefault（页面滚动与读屏要用）
    if (!intent)
      return
    event.preventDefault()
    const target = navigateItems(queryItems(container, ITEM_QUERY), anchor, intent, { loop })
    const next = itemValue(target)
    // 算不出落点（没有可停的条目）：不动
    if (next == null)
      return
    // 方向键只搬焦点、不改选中，切换要靠确认键
    focusItem(target)
    send({ type: 'ITEM.FOCUS', value: next })
  }

  return {
    value,
    collection,
    focusedValue,
    multiple,
    disabled: groupDisabled,
    readOnly,
    invalid,
    required,
    orientation,
    split,
    isSelected,
    setValue: next => send({ type: 'VALUE.SET', value: next }),

    getRootProps: () => normalize.element({
      ...parts.root.attrs,
      // 单选借 radiogroup 语义，多选用中性的 group 容器。
      // 两套语义不混用：radiogroup 配 aria-checked、group 配 aria-pressed。
      'role': multiple ? 'group' : 'radiogroup',
      'aria-label': prop('ariaLabel'),
      // aria-orientation 只有 radiogroup 收，role=group 给了是无效 ARIA；
      // 排布信息一律走 data-orientation
      'aria-orientation': multiple ? undefined : orientation,
      // radiogroup 收这三条；role=group 不收，多选只走 data-*，错误文案由字段的描述链带到
      'aria-readonly': multiple ? undefined : (readOnly ? 'true' : 'false'),
      'aria-invalid': multiple ? undefined : (invalid ? 'true' : 'false'),
      'aria-required': multiple ? undefined : (required ? 'true' : 'false'),
      'data-variant': prop('variant'),
      'data-tone': prop('tone'),
      'data-size': prop('size'),
      'data-orientation': orientation,
      'data-full-width': dataAttr(!!prop('fullWidth')),
      'data-disabled': dataAttr(groupDisabled),
      'data-readonly': dataAttr(readOnly),
      'data-invalid': dataAttr(invalid),
      'data-required': dataAttr(required),
      'tabindex': rootTabIndex(),
      // 键盘全在容器上收口：条目只管声明自己，一次冒泡一个处理器
      'onKeyDown': (event: KeyboardEvent) => {
        // 整组禁用，或没开 roving：方向键不管
        if (groupDisabled || !rovingFocus)
          return
        navigate(event.currentTarget as HTMLElement, event)
      },
      // 容器自己得焦：把焦点转投给锚点条目
      'onFocus': (event: FocusEvent) => {
        if (!rovingFocus)
          return
        const container = event.currentTarget as HTMLElement
        // 只接管从组外进来的焦点：组内 Shift+Tab 往外退时转投会把人困在组里
        if (contains(container, event.relatedTarget as Node | null))
          return
        const items = queryItems(container, ITEM_QUERY)
        // 转投给锚点条目；锚点悬空或已禁用时退回首个可停留条目。
        // 落点条目自己的 onFocus 会把锚点接过去
        const target = items.find(el => itemValue(el) === anchor && !isItemDisabled(el))
          ?? navigateItems(items, null, 'first', { loop })
        focusItem(target)
      },
      // 焦点离开：真的出了组才上报整组失焦
      'onFocusOut': (event: FocusEvent) => {
        const container = event.currentTarget as HTMLElement
        if (contains(container, event.relatedTarget as Node | null))
          return
        send({ type: 'GROUP.BLUR' })
      },
    }),

    // 一个条目：单选是 radio，多选是带 aria-pressed 的按钮；选中、禁用与按压状态各自投影
    getItemProps: (item) => {
      const selected = isSelected(item.value)
      const disabled = isDisabled(item)
      const handlers = press(item)
      return normalize.button({
        ...parts.item.attrs,
        // 导航与选中都以此为条目身份
        [ITEM_VALUE_ATTR]: item.value,
        // 原生按钮的 Enter/Space 激活由平台负责；少了 type，按钮落在 form 里会变成 submit
        'type': 'button',
        // 单选用 radio + aria-checked，多选保留原生按钮 role + aria-pressed，两者只出现一个
        'role': multiple ? undefined : 'radio',
        'aria-checked': multiple ? undefined : (selected ? 'true' : 'false'),
        'aria-pressed': multiple ? (selected ? 'true' : 'false') : undefined,
        // 集合条目一律 aria-disabled，不用原生 disabled：原生 disabled 不可聚焦、不派 click，
        // 禁用条目就当不成方向键的起点
        'aria-disabled': disabled ? 'true' : 'false',
        'tabindex': itemTabIndex(item),
        'data-state': selected ? 'on' : 'off',
        'data-disabled': dataAttr(disabled),
        'data-readonly': dataAttr(readOnly),
        'data-invalid': dataAttr(invalid),
        // 段是 Action Control 的 text 档定尺按钮：盒型、三档几何与四态面由家族配方给；
        // variant 未提供时按皮肤缺省档（subtle）投影，皮肤按 data-variant 改写桥接槽
        'data-xh-action-control': '',
        'data-xh-action-profile': 'text',
        'data-xh-action-display': 'always',
        'data-xh-action-size': prop('size') ?? 'md',
        'data-xh-action-variant': prop('variant') ?? 'subtle',
        // Space / Enter 与触屏按住投影 data-pressed，家族的按下面同时认它与指针 :active；与开关态互相独立
        'data-pressed': dataAttr(pressedValue === item.value),
        // 点击：禁用的条目不切换
        'onClick': () => {
          if (!disabled)
            send({ type: 'ITEM.TOGGLE', value: item.value })
        },
        // 焦点是事实不是许可：禁用条目被点到也记锚点，方向键才知道从哪儿起步
        'onFocus': () => send({ type: 'ITEM.FOCUS', value: item.value }),
        'onKeyDown': handlers.onKeyDown,
        'onKeyUp': handlers.onKeyUp,
        'onBlur': handlers.onBlur,
        'onPointerDown': handlers.onPointerDown,
        'onPointerUp': handlers.onPointerUp,
        'onPointerCancel': handlers.onPointerCancel,
      })
    },

    // 表单出口：整组只有一份，提交的就是当前选中值。写成视觉隐藏的文本输入而不是 type=hidden：
    // hidden 不参与约束校验，required 拦不住空值提交
    getHiddenInputProps: () => normalize.input({
      ...parts['hidden-input'].attrs,
      'data-xh-visually-hidden': '',
      // type 须先于 value 写入：改 type 会重置输入的值
      'type': 'text',
      // 未给 name 时不产出该属性，这份输入便不参与提交
      'name': prop('name'),
      // 多选把整组值并成一串：一份输入只提交得出一个值；没选时是空串，required 据此拦下
      'value': value.join(','),
      'required': required || undefined,
      // 禁用的控件不该提交出值
      'disabled': nativeGroupDisabled || undefined,
      // 只读随 prop 走，恒真会让 required 不生效
      'readonly': readOnly || undefined,
      'tabindex': -1,
      'aria-hidden': true,
      'style': VISUALLY_HIDDEN_STYLE,
    }),
  }
}
