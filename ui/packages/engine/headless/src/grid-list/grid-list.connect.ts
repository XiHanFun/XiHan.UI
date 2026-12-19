/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { NormalizeProps, PressHandlers, PropTypes, Service } from '@xihan-ui/core'
import type { GridListApi, GridListNodeMeta, GridListRowProps, GridListSchema } from './grid-list.types'
import { createPressTracker, dataAttr, isComposingEvent, ITEM_VALUE_ATTR, queryItems } from '@xihan-ui/core'
import { GRID_LIST_EN_US } from '../locale/en-US'
import { createGridCollection, readGridKey } from '../shared/collection/grid-collection'
import { isEditableTarget } from '../shared/dom/editable-target'
import { disabledByFieldset } from '../shared/dom/fieldset-disabled'
import { fromInlineControl } from '../shared/dom/interactive-target'
import { resolveTranslations } from '../shared/translations'
import { gridListAnatomy, gridListRowQuery, gridListRowText } from './grid-list.anatomy'

const parts = gridListAnatomy.build()

/** 把机器状态与行元数据投成各部件的属性与交互处理，每次渲染重新调用。 */
export function connectGridList<T extends PropTypes>(
  service: Service<GridListSchema>,
  normalize: NormalizeProps<T>,
): GridListApi<T> {
  const { context, prop, refs, scope, send } = service
  const translations = resolveTranslations(GRID_LIST_EN_US, prop('translations'))
  const value = context.get('value')
  const focusedValue = context.get('focusedValue')
  const selectionMode = prop('selectionMode') ?? 'single'
  const disabled = !!prop('disabled')
  // 只因原生 fieldset 而禁用时，里面的原生控件已由浏览器停用，不另写 disabled
  const nativeDisabled = disabled && !disabledByFieldset(prop)
  const readOnly = !!prop('readOnly')
  const invalid = !!prop('invalid')
  const loading = !!prop('loading')
  const editable = !disabled && !readOnly && !loading
  const selectable = selectionMode !== 'none'
  // 点行归行主操作（看详情），选中只由行首方框与空格键改变
  const actionOnClick = selectable && !!prop('actionOnClick')
  const counted = prop('collection') != null
  const ids = scope.ids('grid-list', 'label', 'root')
  const anchor = focusedValue ?? value[0] ?? null

  const collection: GridListNodeMeta[] = (prop('collection') ?? []).map(node => ({
    value: node.value,
    label: node.label ?? node.value,
    description: node.description ?? null,
    disabled: !!node.disabled,
    tone: node.tone ?? null,
  }))
  const metaOf = new Map(collection.map(item => [item.value, item]))
  const isSelected = (rowValue: string): boolean => value.includes(rowValue)
  const isDisabled = (row: GridListRowProps): boolean =>
    disabled || (row.disabled ?? metaOf.get(row.value)?.disabled ?? false)
  const nativeIsDisabled = (row: GridListRowProps): boolean =>
    nativeDisabled || (row.disabled ?? metaOf.get(row.value)?.disabled ?? false)
  // 行与行内部件的选中走布尔 data-selected（与 Table、Tree、TagGroup 的行一致），data-state 留给删掉的行退场；
  // 只有行首的勾选标记按勾选框的写法走 data-state=checked
  const stateAttrs = (row: GridListRowProps): Record<string, string | undefined> => ({
    'data-selected': dataAttr(isSelected(row.value)),
    'data-disabled': dataAttr(isDisabled(row)),
    'data-highlighted': dataAttr(focusedValue === row.value),
  })

  // 全选与范围选的全序：给了数据按数据序（禁用行占着位置但不被收进去），手写的行按当下可见的行
  const grid = createGridCollection({
    items: root => queryItems(root, gridListRowQuery).filter(row => row.closest('[hidden]') == null),
    text: gridListRowText,
    anchor,
    loop: prop('loop') ?? true,
    isSelected,
    onFocus: next => send({ type: 'ROW.FOCUS', value: next }),
    order: collection.length
      ? { items: collection.map(item => item.value), isDisabled: item => !!metaOf.get(item)?.disabled }
      : null,
  })

  /** 选中某行：整体改不了值、不可选或该行禁用时不动；多选是切换，单选是选中。 */
  const commitSelection = (rowValue: string): void => {
    // 整体不可编辑、不可选，或这一行自己禁用：不选
    if (!editable || !selectable || metaOf.get(rowValue)?.disabled)
      return
    send(selectionMode === 'multiple'
      ? { type: 'ROW.TOGGLE', value: rowValue }
      : { type: 'ROW.SELECT', value: rowValue })
  }

  /** Shift 扩选：从锚点到这一行那一段并进扩选开始前的选中集，只在多选下生效。 */
  const extendTo = (root: HTMLElement, rowValue: string): void => {
    // 不可编辑，或不是多选：扩选无效
    if (!editable || selectionMode !== 'multiple')
      return
    const order = grid.order(root)
    send({ type: 'ROW.EXTEND', value: rowValue, items: [...order.items], disabled: order.items.filter(item => order.isDisabled?.(item)) })
  }

  const pressedValue = context.get('pressedValue')
  const press = (row: GridListRowProps): PressHandlers => createPressTracker({
    isPressed: () => context.get('pressedValue') === row.value,
    onChange: down => send(down
      ? { type: 'PRESS.START', value: row.value, disabled: isDisabled(row) }
      : { type: 'PRESS.END', value: row.value }),
  })

  return {
    value,
    collection,
    selectionMode,
    focusedValue,
    disabled,
    readOnly,
    invalid,
    loading,
    isSelected,
    setValue: next => send({ type: 'VALUE.SET', value: next }),
    select: rowValue => send({ type: 'ROW.SELECT', value: rowValue }),
    toggle: rowValue => send({ type: 'ROW.TOGGLE', value: rowValue }),
    action: rowValue => send({ type: 'ROW.ACTION', value: rowValue }),

    getRootProps: () => normalize.element({
      ...parts.root.attrs,
      // 列表动效按 id 找到根：盯住它里面行的到达、离场与换位
      'id': ids.root,
      'role': 'grid',
      'aria-label': translations.root,
      'aria-labelledby': prop('labelled') ? ids.label : undefined,
      'aria-multiselectable': selectionMode === 'multiple' ? 'true' : undefined,
      'aria-disabled': disabled ? 'true' : 'false',
      'aria-readonly': readOnly ? 'true' : 'false',
      'aria-invalid': invalid ? 'true' : 'false',
      'aria-busy': loading ? 'true' : undefined,
      // 列表动效接上之前的首帧：已有的行直接呈现，不播进场
      'data-instant': dataAttr(!context.get('listTracked')),
      'tabindex': !counted || collection.length > 0 ? (focusedValue == null ? 0 : -1) : undefined,
      'data-variant': prop('variant') ?? 'outline',
      'data-tone': prop('tone'),
      'data-size': prop('size'),
      'data-disabled': dataAttr(disabled),
      'data-readonly': dataAttr(readOnly),
      'data-invalid': dataAttr(invalid),
      'data-loading': dataAttr(loading),
      // 键盘：整体禁用、输入法组合中、落在可编辑控件上都放行；其余按按键种类分流
      'onKeyDown': (event: KeyboardEvent) => {
        // 键盘：Ctrl + A 全选，方向键 / Home / End 移动焦点（Shift 同时扩选），Enter 触发行主操作，Space 选中，其余字符连打检索
        // 输入法组合中的按键归候选框；落在可编辑控件上的按键归那个控件——行外的也算
        // （空态、加载态里作者放的输入框同在 grid 之内），不放行的话打字会被连打检索吃掉，
        // 确认候选的那一下 Enter 会触发焦点行的主操作
        if (disabled || isComposingEvent(event) || isEditableTarget(event.target))
          return
        const root = event.currentTarget as HTMLElement
        const row = (event.target as HTMLElement).closest<HTMLElement>(parts.row.selector)
        // 行内按钮的 Enter / Space 交给按钮自己
        if (fromInlineControl(event.target, row))
          return
        const key = readGridKey(event, {
          axis: 'vertical',
          dir: prop('dir') ?? 'ltr',
          typeahead: (prop('typeahead') ?? true) ? refs.get('typeahead') : null,
        })
        const rowValue = row?.getAttribute(ITEM_VALUE_ATTR) ?? focusedValue
        // 按按键种类分流：全选、移动焦点、确认、连打检索、空格；不认识的键放行
        switch (key?.kind) {
          case 'select-all': {
            // 只有多选才有全选
            if (selectionMode !== 'multiple')
              return
            event.preventDefault()
            // 长按不重复全选；不可编辑时只拦下浏览器默认行为
            if (!event.repeat && editable)
              send({ type: 'VALUE.SET', value: grid.selectAll(root, value) })
            return
          }
          case 'navigate': {
            event.preventDefault()
            const next = grid.focusBy(root, key.intent)
            // Shift + 方向键 / Home / End：焦点照常移动，锚点到新焦点行那一段并进选中
            if (next != null && key.extend)
              extendTo(root, next)
            return
          }
          case 'enter': {
            // 没有焦点行：没有可触发的行
            if (rowValue == null)
              return
            event.preventDefault()
            // 长按的确认键不重复触发
            if (event.repeat)
              return
            // 确认键恒为行主操作，选择归 Space。不按「有没有 onAction」分叉：Vue 与 Web Components 的适配器
            // 恒把派发事件的处理器交给机器，只有 React 按需传，按它判三端会各走各的
            send({ type: 'ROW.ACTION', value: rowValue })
            return
          }
          case 'typeahead': {
            event.preventDefault()
            grid.focusMatch(root, key.query)
            return
          }
          case 'space': {
            // 没有焦点行：没有可选的行
            if (rowValue == null)
              return
            event.preventDefault()
            // 长按的空格不重复选中
            if (event.repeat)
              return
            // Shift + Space：锚点到焦点行那一段并进选中（只在多选下；单选照常选中这一行）
            if (key.extend && selectionMode === 'multiple')
              extendTo(root, rowValue)
            else
              commitSelection(rowValue)
          }
        }
      },
      'onFocus': (event: FocusEvent) => grid.enter(event),
      // 焦点移出网格
      'onFocusOut': (event: FocusEvent) => {
        // 焦点完全离开网格才通知机器清掉焦点行
        if (grid.leaves(event))
          send({ type: 'GRID.BLUR' })
      },
    }),

    getLabelProps: () => normalize.element({
      ...parts.label.attrs,
      'id': ids.label,
      'data-disabled': dataAttr(disabled),
    }),

    // 一行：role=row，带状态与按压反馈，只有锚点行在 Tab 序里
    getRowProps: (row) => {
      const handlers = press(row)
      const off = isDisabled(row)
      return normalize.element({
        ...parts.row.attrs,
        ...stateAttrs(row),
        'data-xh-collection-item': '',
        'data-xh-collection-context': 'page',
        'data-xh-collection-size': prop('size') ?? 'md',
        'data-tone': metaOf.get(row.value)?.tone ?? undefined,
        [ITEM_VALUE_ATTR]: row.value,
        'role': 'row',
        'aria-selected': selectable ? (isSelected(row.value) ? 'true' : 'false') : undefined,
        'aria-disabled': off ? 'true' : 'false',
        'tabindex': anchor === row.value ? 0 : -1,
        'data-pressed': dataAttr(pressedValue === row.value),
        // 点行：选中、扩选或触发行主操作
        'onClick': (event: MouseEvent) => {
          // 行禁用，或点在行内的按钮、输入等控件上：不当作点行
          if (off || fromInlineControl(event.target, event.currentTarget as HTMLElement))
            return
          // Shift + 点击：锚点到这一行那一段并进选中（只在多选下）；actionOnClick 下照样是选择手势
          const root = event.shiftKey && selectionMode === 'multiple'
            ? (event.currentTarget as HTMLElement).closest<HTMLElement>(parts.root.selector)
            : null
          if (root) {
            extendTo(root, row.value)
            return
          }
          // 不选择，或点行归行主操作（看详情）：选中改由行首方框与空格键
          if (selectionMode === 'none' || actionOnClick) {
            send({ type: 'ROW.ACTION', value: row.value })
            return
          }
          commitSelection(row.value)
        },
        // 行自己获得焦点：记为焦点行
        'onFocus': (event: FocusEvent) => {
          if (event.target === event.currentTarget)
            send({ type: 'ROW.FOCUS', value: row.value })
        },
        // 行自己上的按键参与按压反馈
        'onKeyDown': (event: KeyboardEvent) => {
          if (event.target === event.currentTarget)
            handlers.onKeyDown(event)
        },
        'onKeyUp': handlers.onKeyUp,
        'onBlur': handlers.onBlur,
        'onPointerDown': handlers.onPointerDown,
        'onPointerUp': handlers.onPointerUp,
        'onPointerCancel': handlers.onPointerCancel,
      })
    },

    // 行首方框里的勾归勾选标记配方：与 Checkbox、Transfer、Table 同一副标记语言
    getRowSelectionIndicatorProps: row => normalize.element({
      ...parts['row-selection-indicator'].attrs,
      ...stateAttrs(row),
      'data-selected': undefined,
      'data-state': isSelected(row.value) ? 'checked' : 'unchecked',
      'data-xh-check-mark': isSelected(row.value) ? 'checked' : 'unchecked',
      'data-xh-check-mark-profile': 'box',
      'data-xh-collection-slot': 'prefix',
      'aria-hidden': true,
      'hidden': !selectable || undefined,
      // actionOnClick 下点行是行主操作，点方框才选中：方框自己接点击、不冒泡成行的点击。
      // 方框对读屏隐藏、不可聚焦，按下时焦点照旧落在所在的行上；键盘那一路是空格
      'onClick': actionOnClick && selectable
        ? (event: MouseEvent) => {
            event.stopPropagation()
            // 行禁用或只读：方框点击无效
            if (isDisabled(row) || readOnly)
              return
            const root = event.shiftKey && selectionMode === 'multiple'
              ? (event.currentTarget as HTMLElement).closest<HTMLElement>(parts.root.selector)
              : null
            // Shift 点击在多选下按范围扩选，否则按普通选中
            if (root)
              extendTo(root, row.value)
            else
              commitSelection(row.value)
          }
        : undefined,
    }),
    getRowContentProps: row => normalize.element({
      ...parts['row-content'].attrs,
      ...stateAttrs(row),
      role: 'gridcell',
    }),
    getRowTextProps: row => normalize.element({
      ...parts['row-text'].attrs,
      ...stateAttrs(row),
      'data-xh-collection-slot': 'text',
    }),
    getRowDescriptionProps: row => normalize.element({
      ...parts['row-description'].attrs,
      ...stateAttrs(row),
      'data-xh-collection-slot': 'description',
    }),
    getRowActionsProps: row => normalize.element({
      ...parts['row-actions'].attrs,
      ...stateAttrs(row),
      role: 'gridcell',
    }),
    getRowActionProps: row => normalize.button({
      ...parts['row-action'].attrs,
      ...stateAttrs(row),
      'type': 'button',
      'disabled': nativeIsDisabled(row) || undefined,
      'data-xh-action-control': '',
      'data-xh-action-profile': 'text',
      'data-xh-action-variant': 'ghost',
      'data-xh-action-display': 'always',
      'data-xh-action-size': 'xs',
    }),
    getEmptyProps: () => normalize.element({
      ...parts.empty.attrs,
      // 占位态家族配方按它画排版、淡入与 [hidden]（与在途、错误占位同一副）
      'data-xh-placeholder': 'empty',
      'hidden': counted ? (loading || collection.length > 0) || undefined : loading || undefined,
    }),
    // 还没有行、正在取：环走加载环配方，随 data-loading 淡入并转。已有行时重新取数不换成占位，
    // 由 root 的 data-loading 让行保留上一帧淡下
    getLoadingProps: () => {
      const shown = counted ? loading && collection.length === 0 : loading
      return normalize.element({
        ...parts.loading.attrs,
        'data-xh-placeholder': 'loading',
        'data-xh-loading-ring': '',
        'data-loading': dataAttr(shown),
        'hidden': !shown || undefined,
      })
    },
  }
}
