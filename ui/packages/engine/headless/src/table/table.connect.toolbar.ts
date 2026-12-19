/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 表格连接层的工具条与列设置区：工具条、列设置区与逐列的显隐把手。

import type { PropTypes } from '@xihan-ui/core'
import type { TableConnectContext } from './table.connect.shared'
import type { TableApi } from './table.types'
import { dataAttr, ITEM_VALUE_ATTR } from '@xihan-ui/core'
import { tableAnatomy } from './table.anatomy'

const parts = tableAnatomy.build()

/** 工具条与列设置区的取属性函数。 */
export function tableToolbarGetters<T extends PropTypes>(
  ctx: TableConnectContext<T>,
): Pick<TableApi<T>, 'getToolbarProps' | 'getColumnListProps' | 'getColumnVisibilityTriggerProps'> {
  const { normalize, prop, send, label, settingDefs, hiddenColumns, canToggleColumn, press, isCommitKey } = ctx
  return {
    // 工具条摆在 root 之外（root 是 grid 系角色，子节点只能是 row 与 rowgroup）。
    // 不给 role：这条带要不要 role=toolbar 连同那套方向键 roving 归作者，要就往里放一个 Toolbar；
    // 名字无条件发，否则它对读屏只是页面上一堆散落的钮
    getToolbarProps: () => normalize.element({
      ...parts.toolbar.attrs,
      'aria-label': label.toolbar,
      'data-size': prop('size'),
    }),

    // 列设置区：一列一行，渲什么照 columnSettings 走。
    // 给 role=group 而不是 list：行里放的是把手不是文本条目，读屏该念的是这一组控件的名字
    getColumnListProps: () => normalize.element({
      ...parts['column-list'].attrs,
      'role': 'group',
      'aria-label': label.columnList,
      'data-size': prop('size'),
    }),

    // 列显隐勾选框：勾着表示这一列显示；只剩最后一列显示时不可再藏
    getColumnVisibilityTriggerProps: (column) => {
      const def = settingDefs.get(column.value)
      const hidden = hiddenColumns.has(column.value)
      const toggleable = canToggleColumn(column.value)
      const pressing = press(`column-visibility:${column.value}`, !toggleable)
      return normalize.element({
        ...parts['column-visibility-trigger'].attrs,
        // Space / Enter 与触屏按住投影 data-pressed，家族的按下面同时认它与指针 :active
        ...pressing,
        [ITEM_VALUE_ATTR]: column.value,
        // 显式给角色：作者常写成 <span>，读屏听不出这是个能勾的东西
        'role': 'checkbox',
        // 定尺方框：接 Action Control icon 档、outline 形态，面与按压由家族给，边长由皮肤钉在指示符档
        'data-xh-action-control': '',
        'data-xh-action-profile': 'icon',
        'data-xh-action-variant': 'outline',
        'data-xh-action-display': 'always',
        'data-xh-action-size': prop('size') ?? 'md',
        // 勾着＝这一列显示着。名字里说的也是「显示某列」，两者同向
        'aria-checked': hidden ? 'false' : 'true',
        'aria-label': label.columnVisibility(def?.label ?? column.value),
        // 角色节点是普通元素而非原生控件，禁用后仍要能被聚焦
        'aria-disabled': toggleable ? 'false' : 'true',
        // 设置区不是 roving 集合：一列一个 Tab 位，Tab 一路走下去即可逐列开关
        'tabindex': 0,
        'data-state': hidden ? 'unchecked' : 'checked',
        // 方框里的勾由勾选标记配方画，常驻、按状态淡变
        'data-xh-check-mark': hidden ? 'unchecked' : 'checked',
        'data-xh-check-mark-profile': 'box',
        'data-disabled': dataAttr(!toggleable),
        // 点击切换这一列的显隐
        'onClick': () => {
          // 这一列不可切换：忽略
          if (toggleable)
            send({ type: 'COLUMN_PREF.PATCH', columnId: column.value, hidden: !hidden })
        },
        // 先记按压态，再把 Enter / Space 当作一次点击
        'onKeyDown': (event: KeyboardEvent) => {
          pressing.onKeyDown(event)
          // 不是确认键，或这一列不可切换：不处理
          if (!isCommitKey(event) || !toggleable)
            return
          // 作者写成 <button> 时按键会被再合成一次 click，拦下默认行为，否则同一次按键切两回
          event.preventDefault()
          // 按住不放会连发 keydown，这是切换：重复执行会来回翻转
          if (event.repeat)
            return
          send({ type: 'COLUMN_PREF.PATCH', columnId: column.value, hidden: !hidden })
        },
      })
    },
  }
}
