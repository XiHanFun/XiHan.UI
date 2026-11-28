/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 field array 相关实现。

import type { NormalizeProps, PressHandlers, PropTypes, Service } from '@xihan-ui/core'
import type { SortableSchema } from '../sortable/sortable.types'
import type { FieldArrayApi, FieldArrayColumn, FieldArrayItem, FieldArrayItemProps, FieldArrayPressedKey, FieldArraySchema } from './field-array.types'
import { contains, createPressTracker, dataAttr, ITEM_VALUE_ATTR, normalizeProps } from '@xihan-ui/core'
import { formArrayItemPath } from '../form'
import { FIELD_ARRAY_EN_US } from '../locale/en-US'
import { resolveTranslations } from '../shared/translations'
import { connectSortable } from '../sortable/sortable.connect'
import { fieldArrayAnatomy, fieldArrayTriggerId } from './field-array.anatomy'
import { atRowMax, atRowMin, fieldArrayValue, rowBound, sameRows } from './field-array.machine'

/** 没写宽度的列取的轨道：分剩余宽度，内容再宽也不撑破表格。 */
const FLEX_TRACK = 'minmax(0, 1fr)'

const parts = fieldArrayAnatomy.build()

/** 号还没对上这一帧的兜底 key，与机器发的 `row-<流水号>` 形状不同，不会撞上。 */
function fallbackKey(index: number): string {
  return `row@${index}`
}

/**
 * 连接字段数组。drag 是适配器为拖动换序建的 sortable 机器（props 取 fieldArrayDragProps）：给了它，
 * 行带上拖动中的位移与状态，拖动把手接上指针；不给时拖动把手只是一颗收起的空把手。
 */
export function connectFieldArray<T extends PropTypes>(
  service: Service<FieldArraySchema>,
  normalize: NormalizeProps<T>,
  drag?: Service<SortableSchema>,
): FieldArrayApi<T> {
  const { context, prop, refs, scope, send } = service
  // 拖动换序的那一份：原样取 sortable 的属性，下面挑出行与把手要的几样并进字段数组自己的部件
  const sortable = drag ? connectSortable(drag, normalizeProps) : undefined

  const value = fieldArrayValue(service)
  // 增删换序刚写了值、号还搁在 pending 里时（value-change 正是这一刻派发），直接用它算好的号：
  // 处理函数里读到的 items 与随后落定的一致，作者能当场按行 key 补上这一行的内容
  const pending = refs.get('pending')
  const keys = pending && sameRows(pending.value, value) ? pending.keys : context.get('keys')
  const count = value.length
  const disabled = !!prop('disabled')
  const readOnly = !!prop('readOnly')
  const invalid = !!prop('invalid')
  const name = prop('name')
  const reorderable = !!prop('reorderable')
  const stickyActions = prop('stickyActions') !== false
  const min = rowBound(prop('minItems'))
  const max = rowBound(prop('maxItems'))
  const atMin = atRowMin(count, min)
  const atMax = atRowMax(count, max)
  const empty = count === 0
  // 只读与禁用一样按不动行数，只是不置灰
  const editable = !disabled && !readOnly
  const canAdd = editable && !atMax
  const layout = prop('layout') === 'table' ? 'table' : 'list'
  const table = layout === 'table'
  const columns = prop('columns') ?? []
  // 轨道：行头一条、每列一条、把手一条；表头与各行共用，行头与把手按内容取宽。
  // 给了 minWidth 的列写成 minmax(下限, 列宽)，不写列宽时上限是 1fr
  const length = (value: string | number): string => typeof value === 'number' ? `${value}px` : value
  const columnTrack = (column: FieldArrayColumn): string => column.minWidth === undefined
    ? (column.width === undefined ? FLEX_TRACK : length(column.width))
    : `minmax(${length(column.minWidth)}, ${column.width === undefined ? '1fr' : length(column.width)})`
  const columnTracks = columns.map(columnTrack).join(' ')
  const scrollEdges = context.get('scrollEdges')
  // 列 id 到第几条轨道：第 1 条给行头，列从第 2 条起
  const columnLine = (id: string): string | undefined => {
    const at = columns.findIndex(column => column.id === id)
    return at < 0 ? undefined : String(at + 2)
  }

  // 三个行内把手都只装得下一个图形，行号只能由名字带出来；
  // 新增把手装的是一句话，名字取它自己的内容，这里不覆盖
  const label = resolveTranslations(FIELD_ARRAY_EN_US, prop('translations'))

  // 作者声明的下标可能指到列表外（行数刚变、声明还没跟上），一律按"这一行不在"处理
  const inRange = (index: number): boolean => Number.isInteger(index) && index >= 0 && index < count
  const canRemove = (index: number): boolean => editable && !atMin && inRange(index)
  const canMoveUp = (index: number): boolean => editable && reorderable && inRange(index) && index > 0
  const canMoveDown = (index: number): boolean => editable && reorderable && inRange(index) && index + 1 < count
  const canDrag = (index: number): boolean => editable && reorderable && inRange(index)
  // 行内把手按行序号记按压：行换位后号跟着行走，按 index 记会在换序那一下认错把手
  const rowKey = (index: number): string => keys[index] ?? fallbackKey(index)

  // 按压通道：四类把手各自合成一份跟踪器，真源是机器 context 里「正被按住的那一个」；
  // Space / Enter 与触屏按住投影 data-pressed，指针按住由 :active 表出，家族配方两者同一档。
  // 把手用 aria-disabled 而非原生 disabled，按不动的那一下随 PRESS.START 带给守卫
  const pressed = context.get('pressed')
  const press = (key: FieldArrayPressedKey, pressDisabled: boolean): PressHandlers & { 'data-pressed': '' | undefined } => {
    const handlers = createPressTracker({
      isPressed: () => context.get('pressed') === key,
      onChange: down => send(down ? { type: 'PRESS.START', key, disabled: pressDisabled } : { type: 'PRESS.END', key }),
    })
    return {
      'data-pressed': dataAttr(pressed === key),
      'onKeyDown': handlers.onKeyDown,
      'onKeyUp': handlers.onKeyUp,
      'onBlur': handlers.onBlur,
      'onPointerDown': handlers.onPointerDown,
      'onPointerUp': handlers.onPointerUp,
      'onPointerCancel': handlers.onPointerCancel,
    }
  }

  /**
   * 本节点当下是不是正持有焦点。
   * 删完、挪完这个把手要么消失要么换位，据此决定要不要把焦点接回去；
   * 程序化调 api.remove / api.move 时没有把手参与，一律不动焦点。
   */
  const holdsFocus = (el: HTMLElement): boolean => {
    const active = scope.getActiveElement()
    return !!active && contains(el, active)
  }

  const items: FieldArrayItem[] = value.map((row, index) => ({
    index,
    key: keys[index] ?? fallbackKey(index),
    value: row,
    // 行里的控件靠它参与提交：显式数组路径保留每一段的类型，绝不拼 `name[index]` 字符串。
    name: name === undefined ? undefined : formArrayItemPath(name, index),
    first: index === 0,
    last: index + 1 === count,
    canRemove: canRemove(index),
    canMoveUp: canMoveUp(index),
    canMoveDown: canMoveDown(index),
    canDrag: canDrag(index),
  }))

  // 行下标落到行内每个部件上，皮肤与测试据此认出这是第几行
  const itemAttrs = (item: FieldArrayItemProps): Record<string, string | undefined> => ({
    'data-index': String(item.index),
    'data-layout': layout,
    'data-disabled': dataAttr(disabled),
    'data-readonly': dataAttr(readOnly),
    'data-invalid': dataAttr(invalid),
    // 行数到没到上下限：行自己也拿得到，不必回头去问根
    'data-at-min': dataAttr(atMin),
    'data-at-max': dataAttr(atMax),
  })

  // 两颗换序把手只差方向；家族标记由各自的 getter 写在自己身上（门禁按 getter 切片判家族归属）
  const moveTriggerProps = (item: FieldArrayItemProps, step: -1 | 1, attrs: Record<string, unknown>): T['button'] => {
    const part = step < 0 ? 'move-up-trigger' : 'move-down-trigger'
    const enabled = step < 0 ? canMoveUp(item.index) : canMoveDown(item.index)
    const text = step < 0 ? label.moveUpTrigger : label.moveDownTrigger
    return normalize.button({
      ...parts[part].attrs,
      ...itemAttrs(item),
      ...attrs,
      'type': 'button',
      // 挪完由机器按这个 id 把焦点接到新位置上同方向的把手
      'id': fieldArrayTriggerId(scope, part, item.index),
      // 把手里通常只有一个箭头，不给名字读屏念不出这是在挪第几行
      'aria-label': text(item.index + 1, count),
      // 不换序时整对把手收起：留一对永远按不动的按钮只会占位
      'hidden': reorderable ? undefined : true,
      // 一律 aria-disabled 不用原生 disabled：原生 disabled 不派 click，禁用守卫就走不到
      'aria-disabled': enabled ? 'false' : 'true',
      'data-disabled': dataAttr(!enabled),
      'onClick': (event: MouseEvent) => {
        if (!enabled)
          return
        send({
          type: 'ITEM.MOVE',
          from: item.index,
          to: item.index + step,
          restoreFocus: holdsFocus(event.currentTarget as HTMLElement),
        })
      },
    })
  }

  return {
    value,
    items,
    count,
    empty,
    disabled,
    readOnly,
    invalid,
    reorderable,
    stickyActions,
    dragging: !!sortable?.dragging,
    layout,
    columns,
    atMin,
    atMax,
    canAdd,
    translations: label,
    setValue: next => send({ type: 'VALUE.SET', value: next }),
    add: () => send({ type: 'ITEM.ADD' }),
    insert: (index, item) => send({ type: 'ITEM.ADD', index, item: item === undefined ? undefined : { value: item } }),
    remove: index => send({ type: 'ITEM.REMOVE', index }),
    move: (from, to) => send({ type: 'ITEM.MOVE', from, to }),
    moveUp: index => send({ type: 'ITEM.MOVE', from: index, to: index - 1 }),
    moveDown: index => send({ type: 'ITEM.MOVE', from: index, to: index + 1 }),

    // 根上不写 role：这一堆行是不是一个表单分组、叫什么名字，由作者按放进去的内容自己声明
    getRootProps: () => normalize.element({
      ...parts.root.attrs,
      'data-disabled': dataAttr(disabled),
      'data-readonly': dataAttr(readOnly),
      'data-invalid': dataAttr(invalid),
      'data-empty': dataAttr(empty),
      'data-at-min': dataAttr(atMin),
      'data-at-max': dataAttr(atMax),
      'data-reorderable': dataAttr(reorderable),
      // 正有一行被拖着：皮肤据此关掉选中、让其余各行的让位走过渡
      'data-dragging': dataAttr(!!sortable?.dragging),
      'data-layout': layout,
      // 列表动效接上之前的这一帧（含服务端渲染）里的行都属于首帧，不播进场
      'data-instant': dataAttr(!context.get('listTracked')),
    }),

    // 表格本体：根在两种排布下都不带角色，表格排布只是多出这一层；新增把手留在根里、排在它之后
    getTableProps: () => normalize.element({
      ...parts.table.attrs,
      'role': table ? 'table' : undefined,
      // 列表排布下表格本体没有角色，不带名字
      'aria-label': table ? prop('ariaLabel') : undefined,
      // 表头算第 1 行
      'aria-rowcount': table ? count + 1 : undefined,
      'data-layout': layout,
      // 没给列时不写，皮肤按一条弹性轨道兜底
      'style': { '--xh-_field-array-cols': table ? columnTracks : '' },
      // 表格本体是横向滚动容器：报它离两端的远近，钉在两侧的行头与把手据此画分隔线
      'data-at-min-horizontal': dataAttr(table && scrollEdges.atStart),
      'data-at-max-horizontal': dataAttr(table && scrollEdges.atEnd),
      // 横向放不下时进 Tab 序列：一行都没有、行里没有能聚焦的控件时，键盘也能停在上面用方向键滚动
      'tabindex': table && !(scrollEdges.atStart && scrollEdges.atEnd) ? 0 : undefined,
    }),

    getHeaderProps: () => normalize.element({
      ...parts.header.attrs,
      'role': table ? 'row' : undefined,
      'aria-rowindex': table ? 1 : undefined,
      'data-layout': layout,
      // 表头里把手那条轨道由表头自己占住，跟着把手钉不钉
      'data-frozen-actions': dataAttr(table && stickyActions),
      'hidden': !table || undefined,
    }),

    getColumnHeaderProps: column => normalize.element({
      ...parts['column-header'].attrs,
      'role': table ? 'columnheader' : undefined,
      'data-value': column.value,
      'data-layout': layout,
      'style': { gridColumn: (table && columnLine(column.value)) || '' },
      'hidden': !table || undefined,
    }),

    getItemProps: (item) => {
      // 拖动换序：行 key 写成 sortable 认的项标识，拖动中的位移、层级与状态照它给的写；整行不是拖动源，只有把手是
      const dragged = sortable?.getItemProps({ id: rowKey(item.index), disabled: !canDrag(item.index) })
      return normalize.element({
        ...parts.item.attrs,
        ...itemAttrs(item),
        'role': table ? 'row' : undefined,
        // 表头算第 1 行，数据行从第 2 行起
        'aria-rowindex': table ? item.index + 2 : undefined,
        'data-first': dataAttr(item.index === 0),
        'data-last': dataAttr(item.index + 1 === count),
        ...(dragged
          ? {
              [ITEM_VALUE_ATTR]: dragged[ITEM_VALUE_ATTR],
              'data-dragging': dragged['data-dragging'],
              'data-animating': dragged['data-animating'],
              'style': dragged.style,
            }
          : {}),
      })
    },

    // 行前的行号或名目。纯标注：与行里的控件不建 for 关联，那一层的名字归作者；表格排布下是这一行的行头
    getItemLabelProps: item => normalize.element({
      ...parts['item-label'].attrs,
      ...itemAttrs(item),
      role: table ? 'rowheader' : undefined,
    }),

    getItemCellProps: cell => normalize.element({
      ...parts['item-cell'].attrs,
      ...itemAttrs(cell),
      'role': table ? 'cell' : undefined,
      'data-value': cell.value,
      'style': { gridColumn: (table && columnLine(cell.value)) || '' },
    }),

    getItemContentProps: item => normalize.element({
      ...parts['item-content'].attrs,
      ...itemAttrs(item),
    }),

    // 表格排布下把手这一格落在最后一条轨道上，缺省钉在末端侧
    getItemActionProps: item => normalize.element({
      ...parts['item-action'].attrs,
      ...itemAttrs(item),
      'role': table ? 'cell' : undefined,
      // 与表格的冻结列同一个属性：钉在末端侧写 end
      'data-frozen': table && stickyActions ? 'end' : undefined,
      'style': { gridColumn: table ? '-2 / -1' : '' },
    }),

    getAddTriggerProps: () => normalize.button({
      ...parts['add-trigger'].attrs,
      // 新增把手是一颗带文案的离散动作钮：text 档、中性描边（虚线由皮肤给），高一个控件
      'data-xh-action-control': '',
      'data-xh-action-profile': 'text',
      'data-xh-action-variant': 'outline',
      'data-xh-action-display': 'always',
      'data-xh-action-size': 'md',
      'type': 'button',
      // 整份删空后焦点交回这里，机器按这个 id 找它
      'id': fieldArrayTriggerId(scope, 'add-trigger'),
      // 到上限用 aria-disabled 而不是原生 disabled：原生 disabled 不派 click，
      // 禁用守卫就走不到；而且禁用元素持不住焦点，连按几下加到顶时键盘用户会当场丢焦点
      'aria-disabled': canAdd ? 'false' : 'true',
      'data-disabled': dataAttr(!canAdd),
      // Space / Enter 与触屏按住投影 data-pressed，家族的按下面同时认它与指针 :active
      ...press('add', !canAdd),
      'onClick': () => {
        if (canAdd)
          send({ type: 'ITEM.ADD' })
      },
    }),

    // 行内三颗把手是只有字形的离散动作钮：盒、悬停 / 按下与 0.97 按压、粗指针热区、禁用面由 Action Control
    // 家族按这几位给。icon 档 xs 是 24px 正方盒——行级把手贴着一个控件高的行，取行内动作钮那一档；
    // ghost 档静息透明，白底承载 hover 100 → pressed 200
    getItemDeleteTriggerProps: item => normalize.button({
      ...parts['item-delete-trigger'].attrs,
      'data-xh-glyph': '',
      ...itemAttrs(item),
      'data-xh-action-control': '',
      'data-xh-action-profile': 'icon',
      'data-xh-action-variant': 'ghost',
      'data-xh-action-display': 'always',
      'data-xh-action-size': 'xs',
      'type': 'button',
      // 删完由机器按这个 id 把焦点接到接位的那一行上
      'id': fieldArrayTriggerId(scope, 'item-delete-trigger', item.index),
      // 把手里通常只有一个叉，不给名字读屏念不出删的是第几行
      'aria-label': label.deleteItem(item.index + 1, count),
      // 同新增把手：到下限用 aria-disabled，原生 disabled 不派 click
      'aria-disabled': canRemove(item.index) ? 'false' : 'true',
      'data-disabled': dataAttr(!canRemove(item.index)),
      // Enter 在 keydown 即删掉这一行，把手随行离场后由机器松开
      ...press(`item-delete:${rowKey(item.index)}`, !canRemove(item.index)),
      'onClick': (event: MouseEvent) => {
        if (!canRemove(item.index))
          return
        send({
          type: 'ITEM.REMOVE',
          index: item.index,
          restoreFocus: holdsFocus(event.currentTarget as HTMLElement),
        })
      },
    }),

    // 拖动把手只接指针：按下起拖、走够距离才拖起来；键盘与读屏用上移、下移，它不占 Tab 位、对读屏隐藏。
    // 按下即 preventDefault（sortable 给的处理），把手不会抢走焦点
    getItemDragTriggerProps: (item) => {
      const enabled = canDrag(item.index)
      const grip = sortable?.getItemDragTriggerProps({ id: rowKey(item.index), disabled: !enabled })
      return normalize.button({
        ...parts['item-drag-trigger'].attrs,
        ...itemAttrs(item),
        'data-xh-action-control': '',
        'data-xh-action-profile': 'icon',
        'data-xh-action-variant': 'ghost',
        'data-xh-action-display': 'always',
        'data-xh-action-size': 'xs',
        'type': 'button',
        'tabindex': -1,
        'aria-hidden': true,
        'hidden': reorderable ? undefined : true,
        'data-disabled': dataAttr(!enabled || !grip),
        ...(grip
          ? {
              'data-dragging': grip['data-dragging'],
              'data-pressed': grip['data-pressed'],
              'style': grip.style,
              'onPointerDown': grip.onPointerDown,
              'onPointerUp': grip.onPointerUp,
              'onPointerCancel': grip.onPointerCancel,
            }
          : {}),
      })
    },

    // 两颗换序把手的按压也各自记：Enter 在 keydown 即换位，把手随行挪走后由机器松开
    getMoveUpTriggerProps: item => moveTriggerProps(item, -1, {
      'data-xh-action-control': '',
      'data-xh-action-profile': 'icon',
      'data-xh-action-variant': 'ghost',
      'data-xh-action-display': 'always',
      'data-xh-action-size': 'xs',
      'data-xh-glyph': '',
      ...press(`move-up:${rowKey(item.index)}`, !canMoveUp(item.index)),
    }),
    getMoveDownTriggerProps: item => moveTriggerProps(item, 1, {
      'data-xh-action-control': '',
      'data-xh-action-profile': 'icon',
      'data-xh-action-variant': 'ghost',
      'data-xh-action-display': 'always',
      'data-xh-action-size': 'xs',
      'data-xh-glyph': '',
      ...press(`move-down:${rowKey(item.index)}`, !canMoveDown(item.index)),
    }),
  }
}
