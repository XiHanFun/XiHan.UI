/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { NormalizeProps, PressHandlers, PropTypes, Service } from '@xihan-ui/core'
import type { BreadcrumbApi, BreadcrumbNodeMeta, BreadcrumbSchema } from './breadcrumb.types'
import { createPressTracker, dataAttr } from '@xihan-ui/core'
import { BREADCRUMB_EN_US } from '../locale/en-US'
import { resolveTranslations } from '../shared/translations'
import { breadcrumbAnatomy } from './breadcrumb.anatomy'
import { breadcrumbCollapsedRange, buildBreadcrumbItems, normalizeBreadcrumbNodes } from './breadcrumb.range'

const parts = breadcrumbAnatomy.build()

// Breadcrumb 的业务状态只有折叠路径是否已展开：其余属性来自 props 与部件自报的声明，机器另外承载按压通道。
// 结构语义靠作者写的标签给（root 是 nav、list 是 ol、item/separator/ellipsis 是 li），这里不补 role。
export function connectBreadcrumb<T extends PropTypes>(
  service: Service<BreadcrumbSchema>,
  normalize: NormalizeProps<T>,
): BreadcrumbApi<T> {
  const { prop, context, send } = service
  const translations = resolveTranslations(BREADCRUMB_EN_US, prop('translations'))
  const label = translations.root
  const ellipsisLabel = translations.ellipsis
  // collection 推出的层级元信息，折叠序列由它派生，两处数学只有一份；展开后不再折
  const collection: BreadcrumbNodeMeta[] = normalizeBreadcrumbNodes(prop('collection') ?? [])
  const expanded = context.get('expanded')
  const maxItems = expanded ? undefined : prop('maxItems')
  const items = buildBreadcrumbItems(collection, maxItems)
  // 按压通道：真源是机器 context 里「正被按住的那一条」（按 value 记），每条链接各自合成一份跟踪器；
  // Space / Enter 与触屏按住投影 data-pressed，指针按住由 :active 表出，家族配方两者同一档。
  // 当前页那条不可点，它的当前页事实随 PRESS.START 带给机器的 canPress 守卫
  const pressedValue = context.get('pressedValue')
  const press = (value: string, current: boolean): PressHandlers => createPressTracker({
    isPressed: () => context.get('pressedValue') === value,
    onChange: down => send(down ? { type: 'PRESS.START', value, current } : { type: 'PRESS.END', value }),
  })

  return {
    collection,
    items,
    expanded,
    expand: () => send({ type: 'EXPAND' }),
    collapsedRange: count => breadcrumbCollapsedRange(count, maxItems),

    getRootProps: () => normalize.element({
      ...parts.root.attrs,
      'aria-label': label,
      // 只有作者显式给了才写
      'dir': prop('dir'),
      'data-tone': prop('tone'),
      'data-size': prop('size'),
    }),

    getListProps: () => normalize.element({
      ...parts.list.attrs,
      // 列表动效按 id 找到它；接上之前的首帧，已有的层级直接呈现、不播进场
      'id': service.scope.partId('breadcrumb', 'list'),
      'data-instant': dataAttr(!context.get('listTracked')),
    }),

    getItemProps: () => normalize.element({
      ...parts.item.attrs,
    }),

    // 链接属性：当前页标 aria-current 并退出 Tab 序列，其余沿用 <a href> 的原生行为；按压通道按 value 记
    getLinkProps: (link) => {
      const current = !!link.current
      const handlers = press(link.value, current)
      return normalize.element({
        ...parts.link.attrs,
        // 非布尔 aria，省略即"不是当前项"
        'aria-current': current ? 'page' : undefined,
        // 布尔 aria，显式写 true/false
        'aria-disabled': current ? 'true' : 'false',
        // 当前页那条退出 Tab 序列；非当前页不写 tabindex，沿用 <a href> 的原生行为
        'tabindex': current ? -1 : undefined,
        'data-current': dataAttr(current),
        // 链接归 Collection Item 导航当前：面、字色、字重、光标与按压时间线由家族按 nav 语境给；
        // 当前页显式投影 terminal——它同时带 aria-disabled='true'，不显式标就会被家族的禁用面吃掉
        'data-xh-collection-item': '',
        'data-xh-collection-size': prop('size') ?? 'md',
        'data-xh-collection-context': 'nav',
        'data-xh-collection-terminal': dataAttr(current),
        // Space / Enter 与触屏按住投影 data-pressed，家族的按下面同时认它与指针 :active；当前页那条不进
        'data-pressed': dataAttr(pressedValue === link.value),
        // 当前页那条拦下点击，避免 href 跳到自己
        'onClick': (event: MouseEvent) => {
          // 当前页：点了也不跳转
          if (current)
            event.preventDefault()
        },
        'onKeyDown': handlers.onKeyDown,
        'onKeyUp': handlers.onKeyUp,
        'onBlur': handlers.onBlur,
        'onPointerDown': handlers.onPointerDown,
        'onPointerUp': handlers.onPointerUp,
        'onPointerCancel': handlers.onPointerCancel,
      })
    },

    // 链接里的图标纯装饰，文字才是可及名
    getLinkIconProps: () => normalize.element({
      ...parts['link-icon'].attrs,
      'aria-hidden': true,
    }),

    // 分隔符纯视觉，不进读屏
    getSeparatorProps: () => normalize.element({
      ...parts.separator.attrs,
      'data-xh-glyph': '',
      'aria-hidden': true,
    }),

    // 折叠位是路径里的一个列表项，里面的触发器是被折叠层级的入口；展开后整项收起
    getEllipsisProps: () => normalize.element({
      ...parts.ellipsis.attrs,
      hidden: expanded || undefined,
    }),

    // 触发器与链接同属一行导航条目：面、字色与按压时间线由家族按 nav 语境给。
    // 按下即展开完整路径，焦点落到第一条展开出来的链接上——触发器之前有几条链接，它就是第几条
    getEllipsisTriggerProps: () => normalize.button({
      ...parts['ellipsis-trigger'].attrs,
      'data-xh-glyph': '',
      'type': 'button',
      'aria-label': ellipsisLabel,
      'data-xh-collection-item': '',
      'data-xh-collection-size': prop('size') ?? 'md',
      'data-xh-collection-context': 'nav',
      // 点触发器展开整条路径：把所在列表与「触发器之前有几条链接」交给机器，展开后按它落焦点
      'onClick': (event: MouseEvent) => {
        const trigger = event.currentTarget as HTMLElement | null
        const list = trigger?.closest<HTMLElement>(parts.list.selector) ?? null
        const links = list ? [...list.querySelectorAll<HTMLElement>(parts.link.selector)] : []
        // 触发器之前的链接数，就是展开后第一条新露出来的链接的下标
        const focusIndex = trigger
          ? links.filter(link => link.compareDocumentPosition(trigger) & trigger.DOCUMENT_POSITION_FOLLOWING).length
          : undefined
        send({ type: 'EXPAND', list, focusIndex })
      },
    }),
  }
}
