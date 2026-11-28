/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 log 相关实现。

import type { NormalizeProps, PropTypes, Service } from '@xihan-ui/core'
import type { LogApi, LogLevel, LogLineProps, LogProps, LogSchema } from './log.types'
import { dataAttr } from '@xihan-ui/core'
import { LOG_EN_US } from '../locale/en-US'
import { floatingSizeBelow } from '../shared/action-float-size'
import { pressHandlers } from '../shared/press'
import { resolveTranslations } from '../shared/translations'
import { logAnatomy } from './log.anatomy'

const parts = logAnatomy.build()

/**
 * 行高槽位与它的兜底值，兜底须与皮肤里 --xh-log-leading 的兜底逐字一致，
 * 否则按行数算出的视口高度对不上行。
 */
const LINE_HEIGHT = 'var(--xh-log-leading, var(--xh-text-code-leading))'

/**
 * 日志视图的连接层。机器只管粘底与"回到底部"，行数、载入态与文案都是视图属性走第二参。
 * 行的内容由作者渲染，这里只发身份。
 */
export function connectLog<T extends PropTypes>(
  service: Service<LogSchema>,
  props: LogProps,
  normalize: NormalizeProps<T>,
): LogApi<T> {
  const { context, send, scope, prop } = service
  const virtualized = prop('virtualizer') != null
  const levels = props.levels
  const isLevelVisible = (level?: LogLevel): boolean => level === undefined || levels === undefined || levels.includes(level)

  const atBottom = context.get('atBottom')
  const sticking = context.get('sticking')
  const loading = !!props.loading
  // 非正数与小数一律当没给：定高得是整数行
  const rows = props.rows != null && Number.isFinite(props.rows) && props.rows > 0
    ? Math.floor(props.rows)
    : undefined
  const label = resolveTranslations(LOG_EN_US, props.translations)
  // 只按 atBottom 判定，不看粘附意图
  const showScrollToEndTrigger = !atBottom
  // 键盘 / 触屏按住期间的按压面；指针按住由 :active 表出，家族配方两者同一档
  const press = pressHandlers(service)

  return {
    rows,
    loading,
    atBottom,
    sticking,
    showScrollToEndTrigger,
    virtualized,
    isLevelVisible,
    scrollToBottom: () => send({ type: 'SCROLL_TO_BOTTOM' }),

    getRootProps: () => normalize.element({
      ...parts.root.attrs,
      'data-size': props.size,
      'data-loading': dataAttr(loading),
      'data-at-bottom': dataAttr(atBottom),
      'data-sticking': dataAttr(sticking),
    }),

    // role=log 标记这是一块会追加的区域，显式关掉它隐含的 aria-live：一行一句地念，
    // 连成串的输出就成了读屏里的噪声。播报走 live-region，由宿主决定念哪一句、什么时候念。
    // 取行期间置 aria-busy；tabindex=0 让键盘用户能聚焦并用原生按键滚动。
    getViewportProps: () => normalize.element({
      ...parts.viewport.attrs,
      'role': 'log',
      'aria-live': 'off',
      'aria-label': label.log,
      'aria-busy': loading ? 'true' : undefined,
      // 接了虚拟滚动时滚动的是里面那层 Virtualizer 视口，Tab 位与原生按键滚动归它
      'tabindex': virtualized ? undefined : 0,
      'data-xh-virtualized': dataAttr(virtualized),
      // 按行数定高：行高本身是皮肤的槽位，这里只做乘法；rows 缺席时写空串把高度还给皮肤。
      // 写成 style 而非 CSS 自定义属性，WC 侧的属性铺设写不进 --* 变量
      'style': { blockSize: rows ? `calc(${LINE_HEIGHT} * ${rows})` : '' },
    }),

    getContentProps: () => normalize.element({
      ...parts.content.attrs,
    }),

    // 行拿身份、等宽排版与级别；文本、时间戳、标注全由作者写
    getLineProps: (line?: LogLineProps) => normalize.element({
      ...parts.line.attrs,
      'data-level': line?.level,
      // 级别过滤：不在所选级别里的行收起，没写级别的行不受影响
      'hidden': !isLevelVisible(line?.level) || undefined,
    }),

    // 颜色只给名字，皮肤映射到语义令牌；字形各是一个开关
    getSegmentProps: segment => normalize.element({
      ...parts.segment.attrs,
      'data-fg': segment.fg,
      'data-bright': dataAttr(segment.bright),
      'data-bold': dataAttr(segment.bold),
      'data-faint': dataAttr(segment.dim),
      'data-italic': dataAttr(segment.italic),
      'data-underline': dataAttr(segment.underline),
    }),

    // 收起时置 hidden，不卸载节点：按钮反复建删会让它的进场动画每次从头播
    // 回底钮是浮在内容之上的单图标动作：接 Action Control 的 floating 档（circle 正方盒），ghost 形态、
    // 比日志的尺寸低一档、最低 sm（缺省 32px），材质由皮肤按角落浮钮族给 frosted
    getScrollToEndTriggerProps: () => normalize.button({
      ...parts['scroll-to-end-trigger'].attrs,
      'data-xh-glyph': '',
      'type': 'button',
      'data-xh-action-control': '',
      'data-xh-action-profile': 'floating',
      'data-xh-action-variant': 'ghost',
      'data-xh-action-display': 'always',
      'data-xh-action-size': floatingSizeBelow(props.size),
      // 浮在内容之上的导航层部件：data-material="liquid" 下换成液态面，standard 档下这个标记没人读
      'data-xh-liquid': '',
      // frosted 材质面：皮肤按材质家族配方取面，液态档由配方换值
      'data-xh-material': 'frosted',
      'id': scope.partId('log', 'scroll-to-end-trigger'),
      'aria-label': label.scrollToBottom,
      'data-state': showScrollToEndTrigger ? 'visible' : 'hidden',
      // 回底后先播完退场再藏起
      'hidden': (!showScrollToEndTrigger && !context.get('triggerRendered')) || undefined,
      // Space / Enter 与触屏按住投影 data-pressed，家族的按下面同时认它与指针 :active；在底收起时不进
      'data-pressed': dataAttr(context.get('pressed')),
      'onClick': () => send({ type: 'SCROLL_TO_BOTTOM' }),
      'onKeyDown': press.onKeyDown,
      'onKeyUp': press.onKeyUp,
      'onBlur': press.onBlur,
      'onPointerDown': press.onPointerDown,
      'onPointerUp': press.onPointerUp,
      'onPointerCancel': press.onPointerCancel,
    }),

    /** 播报区，aria-atomic 为 true，宿主往里写整句要念的话，比如一段输出的收尾结论。 */
    getLiveRegionProps: () => normalize.element({
      ...parts['live-region'].attrs,
      'data-xh-visually-hidden': '',
      'role': 'status',
      'aria-live': 'polite',
      'aria-atomic': 'true',
    }),
  }
}
