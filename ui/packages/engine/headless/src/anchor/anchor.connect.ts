/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { NormalizeProps, PressHandlers, PropTypes, Service } from '@xihan-ui/core'
import type { AnchorApi, AnchorSchema } from './anchor.types'
import { createPressTracker, dataAttr, ITEM_VALUE_ATTR } from '@xihan-ui/core'
import { ANCHOR_EN_US } from '../locale/en-US'
import { resolveTranslations } from '../shared/translations'
import { anchorAnatomy } from './anchor.anatomy'
import { anchorNodeMetas } from './anchor.machine'

const parts = anchorAnatomy.build()

/** 锚点目录的连接层：产出根、列表、链接与指示条的属性，并把链接点击与按压接到机器。 */
export function connectAnchor<T extends PropTypes>(
  service: Service<AnchorSchema>,
  normalize: NormalizeProps<T>,
): AnchorApi<T> {
  const { context, prop, send } = service
  const value = context.get('value') ?? null
  const indicator = context.get('indicator')
  const indicatorStretch = context.get('indicatorStretch')
  const orientation = prop('orientation') ?? 'vertical'
  const label = resolveTranslations(ANCHOR_EN_US, prop('translations')).root
  const smooth = !!prop('smooth')

  const isActive = (target: string): boolean => target === value
  // 按压通道：真源是机器 context 里「正被按住的那一条」（按 value 记），每条链接各自合成一份跟踪器；
  // Space / Enter 与触屏按住投影 data-pressed，指针按住由 :active 表出，家族配方两者同一档
  const pressedValue = context.get('pressedValue')
  const press = (target: string): PressHandlers => createPressTracker({
    isPressed: () => context.get('pressedValue') === target,
    onChange: down => send(down ? { type: 'PRESS.START', value: target } : { type: 'PRESS.END', value: target }),
  })

  return {
    value,
    collection: anchorNodeMetas(prop('collection')),
    isActive,
    setValue: next => send({ type: 'VALUE.SET', value: next }),

    getRootProps: () => normalize.element({
      ...parts.root.attrs,
      'aria-label': label,
      'data-orientation': orientation,
      'data-tone': prop('tone'),
      'data-size': prop('size'),
      // 只在作者显式给了时才写：写死 ltr 会切断从 RTL 祖先继承来的方向
      'dir': prop('dir'),
    }),

    getListProps: () => normalize.element({
      ...parts.list.attrs,
      'data-orientation': orientation,
    }),

    getItemProps: () => normalize.element({
      ...parts.item.attrs,
    }),

    // 单条链接的属性：激活态、href、点击与按压处理
    getLinkProps: (link) => {
      const active = isActive(link.value)
      const handlers = press(link.value)
      return normalize.element({
        ...parts.link.attrs,
        // 观察器与指示条量测都以此为条目身份
        [ITEM_VALUE_ATTR]: link.value,
        'href': `#${link.value}`,
        // 页内位置用 location 而非 page
        'aria-current': active ? 'location' : undefined,
        'data-current': dataAttr(active),
        // 链接归 Collection Item 导航当前：面、字色、字重与按压时间线由家族按 nav 语境给，
        // 当前节读 data-current；2px 指示条仍是 list 上的滑动 indicator 部件
        'data-xh-collection-item': '',
        'data-xh-collection-size': prop('size') ?? 'md',
        'data-xh-collection-context': 'nav',
        // Space / Enter 与触屏按住投影 data-pressed，家族的按下面同时认它与指针 :active；与激活项互相独立
        'data-pressed': dataAttr(pressedValue === link.value),
        // 点击：作者已拦下、带修饰键或非主键的交回浏览器；开了平滑滚动则由机器接管跳转
        'onClick': (event: MouseEvent) => {
          // 作者自己的处理器已拦下就不抢
          if (event.defaultPrevented)
            return
          // 带修饰键或非主键的点击交回浏览器
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0)
            return
          // 平滑滚动由机器接管，拦下原生跳转
          if (smooth)
            event.preventDefault()
          send({ type: 'LINK.CLICK', value: link.value })
        },
        'onKeyDown': handlers.onKeyDown,
        'onKeyUp': handlers.onKeyUp,
        'onBlur': handlers.onBlur,
        'onPointerDown': handlers.onPointerDown,
        'onPointerUp': handlers.onPointerUp,
        'onPointerCancel': handlers.onPointerCancel,
      })
    },

    getLinkTextProps: () => normalize.element({
      ...parts['link-text'].attrs,
      'data-xh-collection-slot': 'text',
    }),

    // 指示条的量测结果铺成四个私有槽，皮肤按排布取主轴那两支
    getIndicatorProps: () => normalize.element({
      ...parts.indicator.attrs,
      'aria-hidden': true,
      // 首次落位与同一项的重量直接到位：皮肤在它身上撤掉几何过渡，只有换项才滑
      'data-instant': dataAttr(context.get('indicatorInstant')),
      'data-orientation': orientation,
      'data-value': value ?? undefined,
      'hidden': indicator == null || undefined,
      'style': indicator
        ? {
            '--xh-_anchor-indicator-x': `${indicator.inlineStart}px`,
            '--xh-_anchor-indicator-y': `${indicator.blockStart}px`,
            '--xh-_anchor-indicator-w': `${indicator.inlineSize}px`,
            '--xh-_anchor-indicator-h': `${indicator.blockSize}px`,
            // 液态档下两沿走弹簧时被拉长的比例，皮肤据它压扁；标准档恒为 0
            '--xh-_anchor-indicator-stretch': String(indicatorStretch),
          }
        : undefined,
    }),
  }
}
