/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ItemQuery, NormalizeProps, PressHandlers, PropTypes, Service } from '@xihan-ui/core'
import type { AccordionApi, AccordionItemProps, AccordionNodeMeta, AccordionSchema } from './accordion.types'
import { createPressTracker, dataAttr, focusItem, ITEM_VALUE_ATTR, navigateItems, navIntentFromKey, queryItems } from '@xihan-ui/core'
import { disclosureContentMounted } from '../shared/disclosure/disclosure-mount'
import { accordionAnatomy } from './accordion.anatomy'

const parts = accordionAnatomy.build()

// 导航集合：本手风琴 root 下的 trigger
const TRIGGER_QUERY: ItemQuery = { scope: accordionAnatomy.name, part: 'trigger' }

/** 手风琴的连接层：把机器状态与 collection 元信息翻成各部件的属性与事件，含展开、禁用、按压与方向键导航。 */
export function connectAccordion<T extends PropTypes>(
  service: Service<AccordionSchema>,
  normalize: NormalizeProps<T>,
): AccordionApi<T> {
  const { context, prop, send, scope } = service
  const value = context.get('value')
  const orientation = prop('orientation') ?? 'vertical'
  const dir = prop('dir')

  // collection 推出的条目元信息：标题文本、正文与禁用都在这里定案，条目部件只报 value
  const collection: AccordionNodeMeta[] = (prop('collection') ?? []).map(node => ({
    value: node.value,
    label: node.label ?? node.value,
    content: node.content,
    disabled: !!node.disabled,
  }))
  const metaOf = new Map(collection.map(meta => [meta.value, meta]))

  const groupDisabled = !!prop('disabled')

  /** 条目禁用：整组禁用一票通过，否则部件上写的优先，没写就回 collection 里查。 */
  const itemDisabled = (item: AccordionItemProps): boolean =>
    groupDisabled || (item.disabled ?? metaOf.get(item.value)?.disabled ?? false)

  // 按压通道：每个 trigger 各自合成一份跟踪器，真源是机器 context 里「正被按住的那个」的 value；
  // Space / Enter 与触屏按住投影 data-pressed，指针按住由 :active 表出，皮肤两者同一档（disclosure-trigger 只换面）。
  // 条目自身的禁用只有 connect 知道，随 PRESS.START 带给机器的守卫
  const pressedValue = context.get('pressedValue')
  const press = (item: AccordionItemProps): PressHandlers => createPressTracker({
    isPressed: () => context.get('pressedValue') === item.value,
    onChange: down => send(down
      ? { type: 'PRESS.START', value: item.value, disabled: itemDisabled(item) }
      : { type: 'PRESS.END', value: item.value }),
  })

  const isOpen = (target: string): boolean => value.includes(target)
  // 挂载后没开合过的条目：首帧就在的展开 / 收起直接呈现。moved 由 watch 记，React 里它排在提交之后，
  // 翻面的这一次提交还没记上；只认 moved 的话第一次开合仍带 data-instant，动画与退场都被跳过，
  // 所以此刻开合已经和首帧不同的也算动过
  const moved = context.get('moved')
  const initial = context.get('initial')
  const instant = (item: AccordionItemProps): '' | undefined =>
    dataAttr(!moved.includes(item.value) && initial.includes(item.value) === isOpen(item.value))
  const stateAttr = (item: AccordionItemProps): 'open' | 'closed' => (isOpen(item.value) ? 'open' : 'closed')
  const triggerId = (target: string): string => scope.partId(accordionAnatomy.name, `trigger:${target}`)
  const contentId = (target: string): string => scope.partId(accordionAnatomy.name, `content:${target}`)

  const setValue = (next: string[]): void => {
    send({ type: 'VALUE.SET', value: next })
  }

  // 方向键在 trigger 之间移动焦点，不改展开集合
  const onTriggerKeydown = (item: AccordionItemProps) => (event: KeyboardEvent): void => {
    const intent = navIntentFromKey(event, { axis: orientation, dir })
    // 返回 null 表示该键不归导航管，此时绝不 preventDefault
    if (!intent)
      return
    event.preventDefault()
    const root = (event.currentTarget as HTMLElement).closest<HTMLElement>(parts.root.selector)
    focusItem(navigateItems(queryItems(root, TRIGGER_QUERY), item.value, intent, { loop: !!prop('loop') }))
  }

  return {
    value,
    collection,
    setValue,
    isOpen,
    getRootProps: () => normalize.element({
      ...parts.root.attrs,
      'data-orientation': orientation,
      'data-variant': prop('variant') ?? 'ghost',
      'data-tone': prop('tone'),
      'data-size': prop('size'),
      'data-disabled': dataAttr(groupDisabled),
    }),
    getItemProps: item => normalize.element({
      ...parts.item.attrs,
      'data-state': stateAttr(item),
      'data-disabled': dataAttr(itemDisabled(item)),
    }),
    // 条目之间的那条细线，纯视觉
    getItemSeparatorProps: () => normalize.element({
      ...parts['item-separator'].attrs,
      'aria-hidden': true,
    }),
    getHeaderProps: item => normalize.element({
      ...parts.header.attrs,
      'role': 'heading',
      'aria-level': 3,
      'data-state': stateAttr(item),
      'data-disabled': dataAttr(itemDisabled(item)),
    }),
    // 标题栏是铺满一行的 disclosure trigger：接 Action Control 的 disclosure-trigger 档，ghost 形态、
    // 按下只换面不缩放；承载面的阶梯由根按 variant 经 host 槽下发；档位随 size 走
    getTriggerProps: (item) => {
      const handlers = press(item)
      return normalize.button({
        ...parts.trigger.attrs,
        [ITEM_VALUE_ATTR]: item.value,
        'id': triggerId(item.value),
        'type': 'button',
        'data-xh-action-control': '',
        'data-xh-action-profile': 'disclosure-trigger',
        'data-xh-action-variant': 'ghost',
        'data-xh-action-display': 'always',
        'data-xh-action-size': prop('size') ?? 'md',
        'aria-controls': contentId(item.value),
        'aria-expanded': isOpen(item.value) ? 'true' : 'false',
        // 用 aria-disabled，禁用条目仍可聚焦
        'aria-disabled': itemDisabled(item) ? 'true' : 'false',
        'data-state': stateAttr(item),
        'data-disabled': dataAttr(itemDisabled(item)),
        // Space / Enter 与触屏按住投影 data-pressed，家族的按下面同时认它与指针 :active；与展开态互相独立
        'data-pressed': dataAttr(pressedValue === item.value),
        // 不输出 tabindex：手风琴不做 roving tabindex，每个 trigger 都是独立的 Tab 停靠点
        'onClick': () => {
          // 禁用条目只是 aria-disabled、仍可聚焦，所以点击要自己拦
          if (!itemDisabled(item))
            send({ type: 'ITEM.TOGGLE', value: item.value })
        },
        // 同一个 keydown 先过跟踪器再走方向键导航：三端把 onKeyDown / onKeydown 归一成同一个监听，
        // 两个键并存会互相覆盖，只能合成一个处理器
        'onKeyDown': (event: KeyboardEvent) => {
          handlers.onKeyDown(event)
          onTriggerKeydown(item)(event)
        },
        'onKeyUp': handlers.onKeyUp,
        'onBlur': handlers.onBlur,
        'onPointerDown': handlers.onPointerDown,
        'onPointerUp': handlers.onPointerUp,
        'onPointerCancel': handlers.onPointerCancel,
      })
    },
    getContentProps: item => normalize.element({
      ...parts.content.attrs,
      'id': contentId(item.value),
      'role': prop('contentRole') ?? 'region',
      'aria-labelledby': triggerId(item.value),
      'data-state': stateAttr(item),
      'data-instant': instant(item),
      'hidden': !isOpen(item.value) || undefined,
      // 收起动画播完之前 content 还在渲染，此时 hidden 已被皮肤的 display 盖掉，
      // 靠 inert 把这一段窗口里的内容挡在读屏与 Tab 序之外
      'inert': !isOpen(item.value) || undefined,
    }),
    getIndicatorProps: item => normalize.element({
      ...parts.indicator.attrs,
      'data-xh-glyph': '',
      'aria-hidden': true,
      'data-state': stateAttr(item),
      'data-instant': instant(item),
      'data-disabled': dataAttr(itemDisabled(item)),
    }),
    isContentMounted: (item, present) => disclosureContentMounted({
      lazyMount: !!prop('lazyMount'),
      unmountOnExit: !!prop('unmountOnExit'),
      opened: context.get('opened').includes(item.value),
      present,
    }),
  }
}
