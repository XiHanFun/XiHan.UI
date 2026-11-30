/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

export { anchorAnatomy, anchorItemQuery } from './anchor.anatomy'
export { connectAnchor } from './anchor.connect'
export { anchorKeyboard } from './anchor.keyboard'
export { ANCHOR_DEFAULT_BOUNDS, ANCHOR_DEFAULT_OFFSET, anchorMachine, resolveActiveAnchor } from './anchor.machine'
export { anchorMeta } from './anchor.meta'
export { anchorStructure } from './anchor.structure'
export type {
  AnchorApi,
  AnchorIndicatorRect,
  AnchorLinkProps,
  AnchorNode,
  AnchorNodeMeta,
  AnchorRefs,
  AnchorSchema,
  AnchorTargetOffset,
  AnchorTranslations,
  AnchorValueChangeDetails,
} from './anchor.types'
