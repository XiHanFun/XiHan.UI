/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 表格连接层的骨架部件：根、标题、表头与表尾分组、空态与加载占位、加载更多。

import type { PropTypes } from '@xihan-ui/core'
import type { TableConnectContext } from './table.connect.shared'
import type { TableApi } from './table.types'
import { dataAttr } from '@xihan-ui/core'
import { tableAnatomy } from './table.anatomy'

const parts = tableAnatomy.build()

/** 骨架部件的取属性函数。 */
export function tableFrameGetters<T extends PropTypes>(
  ctx: TableConnectContext<T>,
): Pick<TableApi<T>, 'getRootProps' | 'getCaptionProps' | 'getHeaderProps' | 'getFooterProps' | 'getEmptyProps' | 'getLoadingProps' | 'getLoadMoreTriggerProps'> {
  const {
    normalize,
    prop,
    ids,
    columns,
    hierarchical,
    rowCount,
    mode,
    loading,
    isEmpty,
    stickyHeader,
    stickyFooter,
    scrollEdges,
    frozenStyle,
    showEmpty,
    showLoading,
    press,
  } = ctx
  return {
    // root 用 grid 系而不是 role=table：role=table 不接受 aria-selected 这类交互语义。
    // 有可展开的行时报 treegrid：行上的 aria-expanded 只在 treegrid 里成立，
    // 展开出来的详情行也正是这一行的下一层行
    getRootProps: () => normalize.element({
      ...parts.root.attrs,
      'role': hierarchical ? 'treegrid' : 'grid',
      // 只在 caption 在场时引用它；没有 caption 时名字由作者写在根上
      'aria-labelledby': prop('captioned') ? ids.caption : undefined,
      'aria-rowcount': rowCount,
      // 一列都没声明时不报列数
      'aria-colcount': columns.length || undefined,
      // 复选与否必须显式说，省略只是没说
      'aria-multiselectable': mode === 'multiple' ? 'true' : 'false',
      // 加载态的播报归它：两个状态节点自己不带 role，见 getLoadingProps
      'aria-busy': loading ? 'true' : undefined,
      'data-size': prop('size'),
      'data-loading': dataAttr(loading),
      'data-empty': dataAttr(isEmpty),
      'data-fixed': dataAttr(stickyHeader),
      'data-striped': dataAttr(!!prop('striped')),
      'data-variant': prop('variant') ?? 'outline',
      'data-split': dataAttr(!!prop('split')),
      // 横向滚动贴着哪一端：皮肤据此只在确有内容被压住的那一侧画冻结列的边界。
      // 只在有冻结列时才跟踪，没有时恒报两端都贴着
      'data-at-min-horizontal': dataAttr(scrollEdges.atStart),
      'data-at-max-horizontal': dataAttr(scrollEdges.atEnd),
      ...(Object.keys(frozenStyle).length > 0 ? { style: frozenStyle } : {}),
    }),

    getCaptionProps: () => normalize.element({
      ...parts.caption.attrs,
      id: ids.caption,
    }),

    getHeaderProps: () => normalize.element({
      ...parts.header.attrs,
      'role': 'rowgroup',
      // 吸顶只落标记，钉住的实现归皮肤
      'data-fixed': dataAttr(stickyHeader),
    }),

    getFooterProps: () => normalize.element({
      ...parts.footer.attrs,
      'role': 'rowgroup',
      // 吸底只落标记，钉住的实现归皮肤
      'data-fixed': dataAttr(stickyFooter),
    }),

    // 两个状态节点不带 role：grid 系角色的子节点只能是 row 与 rowgroup；
    // 加载态的播报由 root 的 aria-busy 承担。节点常挂，只靠 hidden 显隐。
    getEmptyProps: () => normalize.element({
      ...parts.empty.attrs,
      // 占位态家族配方按它画排版、淡入与 [hidden]（与在途、错误占位同一副）
      'data-xh-placeholder': 'empty',
      'hidden': !showEmpty || undefined,
    }),

    // 只在还没有行时露面：环走加载环配方，随 data-loading 淡入并转；已有行时的重新取数不换成占位，
    // 表体原样留着、照常可操作，只由 root 报 aria-busy
    getLoadingProps: () => normalize.element({
      ...parts.loading.attrs,
      'data-xh-placeholder': 'loading',
      'data-xh-loading-ring': '',
      'data-loading': dataAttr(showLoading),
      'hidden': !showLoading || undefined,
    }),

    // 取下一页的入口：摆在表尾，还有没有下一页归作者判定；这里只焊死取数在途点不动。
    // 它是铺满一行的独立动作条目（load-more trigger）：接 Action Control 的 row 档、ghost 形态，
    // 宽度由容器给、高度随内容、按下只换面不缩放；悬停 / 按下 / 禁用面与粗指针热区由家族给，档位随 size
    getLoadMoreTriggerProps: () => normalize.button({
      ...parts['load-more-trigger'].attrs,
      // Space / Enter 与触屏按住投影 data-pressed；取数在途原生 disabled，机器守卫同步不进
      ...press('load-more', loading),
      'data-xh-action-control': '',
      'data-xh-action-profile': 'row',
      'data-xh-action-variant': 'ghost',
      'data-xh-action-display': 'always',
      'data-xh-action-size': prop('size') ?? 'md',
      'type': 'button',
      'disabled': loading || undefined,
      'data-loading': dataAttr(loading),
    }),
  }
}
