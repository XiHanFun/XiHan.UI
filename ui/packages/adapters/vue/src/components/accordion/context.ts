/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { AccordionItemProps } from '@xihan-ui/headless'
import type { AccordionContext } from './use-accordion'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<AccordionContext>('xh-accordion', '[xh] Accordion 部件必须用在 XhAccordionRoot 内')
/** 条目身份下传给 header/trigger/content，用 getter 以跟随 value/disabled 变更。 */
const itemCtx = createStrictContext<() => AccordionItemProps>('xh-accordion-item', '[xh] Accordion 条目部件必须用在 XhAccordionItem 内')

export const provideAccordion = ctx.provide

export const useAccordionContext = ctx.use

export const provideAccordionItem = itemCtx.provide

export const useAccordionItemContext = itemCtx.use
