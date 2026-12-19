/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 表格连接层的展开与树：行首的展开把手与展开出来的详情行。

import type { PropTypes } from '@xihan-ui/core'
import type { TableConnectContext } from './table.connect.shared'
import type { TableApi } from './table.types'
import { dataAttr } from '@xihan-ui/core'
import { tableAnatomy } from './table.anatomy'

const parts = tableAnatomy.build()

/** 展开把手与详情行的取属性函数。 */
export function tableExpandGetters<T extends PropTypes>(
  ctx: TableConnectContext<T>,
): Pick<TableApi<T>, 'getExpandTriggerProps' | 'getExpandedRowProps'> {
  const {
    normalize,
    prop,
    send,
    hierarchical,
    metaIndex,
    detailRowIndex,
    metaOf,
    isRowDisabled,
    rowState,
    detailId,
    draggingRow,
    focusOwnerRow,
    press,
  } = ctx
  return {
    getExpandTriggerProps: row => normalize.element({
      ...parts['expand-trigger'].attrs,
      'data-xh-glyph': '',
      ...rowState(row.value),
      // 把手不占 Tab 位，按压面主要为触屏而设；不可展开或行禁用时不进
      ...press(`expand:${row.value}`, !metaOf(row.value)?.expandable || isRowDisabled(row.value)),
      // 定尺图标钮：接 Action Control icon 档、ghost 形态，面与按压由家族给，边长由皮肤钉在指示符档
      'data-xh-action-control': '',
      'data-xh-action-profile': 'icon',
      'data-xh-action-variant': 'ghost',
      'data-xh-action-display': 'always',
      'data-xh-action-size': prop('size') ?? 'md',
      'aria-hidden': true,
      'tabindex': -1,
      // 点击切换展开，并把焦点交回所在行
      'onClick': (event: MouseEvent) => {
        // 行不可展开或已禁用：忽略点击
        if (!metaOf(row.value)?.expandable || isRowDisabled(row.value))
          return
        focusOwnerRow(event.currentTarget as HTMLElement)
        send({ type: 'ROW.EXPAND_TOGGLE', value: row.value })
      },
    }),

    getExpandedRowProps: (row) => {
      const meta = metaOf(row.value)
      return normalize.element({
        ...parts['expanded-row'].attrs,
        'id': detailId(row.value),
        'role': 'row',
        // 详情行占一个真实行号：展开一行会把它后面所有行整体后移一位
        'aria-rowindex': detailRowIndex.get(row.value),
        // 详情行是所属数据行的下一层，且那一层只有它自己
        'aria-level': hierarchical ? (metaIndex.get(row.value)?.level ?? 1) + 1 : undefined,
        'aria-posinset': hierarchical ? 1 : undefined,
        'aria-setsize': hierarchical ? 1 : undefined,
        // 收起只翻这一位，不卸载作者节点，详情里的输入框与滚动位置得留着
        'data-state': meta?.expanded ? 'open' : 'closed',
        // 详情行跟着所属数据行一起标：落点判定把两者算作一整块
        'data-dragging': dataAttr(draggingRow === row.value),
      })
    },
  }
}
