/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 表格连接层的选择把手：表头的全选把手与行首的勾选把手。

import type { PropTypes } from '@xihan-ui/core'
import type { TableConnectContext } from './table.connect.shared'
import type { TableApi } from './table.types'
import { dataAttr } from '@xihan-ui/core'
import { tableAnatomy } from './table.anatomy'

const parts = tableAnatomy.build()

/** 选择把手的取属性函数。 */
export function tableSelectionGetters<T extends PropTypes>(
  ctx: TableConnectContext<T>,
): Pick<TableApi<T>, 'getSelectAllTriggerProps' | 'getRowSelectTriggerProps'> {
  const {
    normalize,
    prop,
    send,
    label,
    mode,
    selectionState,
    canSelectAll,
    isSelected,
    isIndeterminate,
    isRowDisabled,
    rowState,
    focusOwnerRow,
    press,
    isCommitKey,
  } = ctx
  return {
    // 全选把手是三态的唯一载体；它不属于 roving 行组，自己占一个 Tab 位。
    // 名字无条件发：这一格默认没有内容，行内那颗把手又退出了可及树，
    // 缺了它读屏在整张表里找不到任何能操作选择的东西
    getSelectAllTriggerProps: () => {
      const pressing = press('select-all', !canSelectAll)
      return normalize.element({
        ...parts['select-all-trigger'].attrs,
        // Space / Enter 与触屏按住投影 data-pressed，家族的按下面同时认它与指针 :active；没有全选基数时不进
        ...pressing,
        'role': 'checkbox',
        // 定尺方框：接 Action Control icon 档、outline 形态，面与按压由家族给，边长由皮肤钉在指示符档
        'data-xh-action-control': '',
        'data-xh-action-profile': 'icon',
        'data-xh-action-variant': 'outline',
        'data-xh-action-display': 'always',
        'data-xh-action-size': prop('size') ?? 'md',
        'aria-label': label.selectAll,
        'aria-checked': selectionState === 'checked' ? 'true' : selectionState === 'indeterminate' ? 'mixed' : 'false',
        // 角色节点是普通元素而非原生控件，禁用后仍要能被聚焦
        'aria-disabled': canSelectAll ? 'false' : 'true',
        'tabindex': 0,
        'data-state': selectionState,
        // 方框里的勾与半选杠由勾选标记配方画，常驻、按状态淡变
        'data-xh-check-mark': selectionState,
        'data-xh-check-mark-profile': 'box',
        'data-disabled': dataAttr(!canSelectAll),
        // 点击切换全选
        'onClick': () => {
          // 没有全选基数：忽略
          if (canSelectAll)
            send({ type: 'SELECTION.ALL_TOGGLE' })
        },
        // 先记按压态，再把 Enter / Space 当作一次点击
        'onKeyDown': (event: KeyboardEvent) => {
          pressing.onKeyDown(event)
          // 不是确认键，或没有全选基数：不处理
          if (!isCommitKey(event) || !canSelectAll)
            return
          // 作者写成 <button> 时按键会被再合成一次 click，拦下默认行为，否则同一次按键切两回
          event.preventDefault()
          // 按住不放会连发 keydown，这是切换：重复执行会来回翻转
          if (event.repeat)
            return
          send({ type: 'SELECTION.ALL_TOGGLE' })
        },
      })
    },

    // 行内的两个把手退出可及树、不占 Tab 位：行自己已报 aria-selected 与 aria-expanded，
    // 每行多一个 Tab 位会让行级 roving 失效；键盘那一路由 Space 与左右方向键承担
    getRowSelectTriggerProps: row => normalize.element({
      ...parts['row-select-trigger'].attrs,
      ...rowState(row.value),
      'data-indeterminate': dataAttr(isIndeterminate(row.value)),
      // 把手不占 Tab 位，按压面主要为触屏而设；选择关停或行禁用时不进
      ...press(`row-select:${row.value}`, mode === 'none' || isRowDisabled(row.value)),
      // 定尺方框：接 Action Control icon 档、outline 形态，面与按压由家族给，边长由皮肤钉在指示符档
      'data-xh-action-control': '',
      'data-xh-action-profile': 'icon',
      'data-xh-action-variant': 'outline',
      'data-xh-action-display': 'always',
      'data-xh-action-size': prop('size') ?? 'md',
      // 方框里的勾由勾选标记配方画，常驻、按行的选中淡变（行的 data-state 另有展开的含义）
      // 级联下部分子行勾中的父行画半选横杠，与全选把手同一枚
      'data-xh-check-mark': isSelected(row.value) ? 'checked' : isIndeterminate(row.value) ? 'indeterminate' : 'unchecked',
      'data-xh-check-mark-profile': 'box',
      'aria-hidden': true,
      'tabindex': -1,
      // 点击选中或取消本行，按住 Shift 为连选；先把焦点交回所在行
      'onClick': (event: MouseEvent) => {
        // 选择关停或行已禁用：忽略
        if (mode === 'none' || isRowDisabled(row.value))
          return
        // tabindex=-1 的节点是点得到焦点的：不显式接管，焦点会停在这个 aria-hidden 的把手上
        focusOwnerRow(event.currentTarget as HTMLElement)
        send({ type: 'ROW.SELECT', value: row.value, extend: event.shiftKey })
      },
    }),
  }
}
