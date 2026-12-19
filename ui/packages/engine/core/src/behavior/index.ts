/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 交互行为原语：焦点域、消解层、滚动锁、存在性、粘底、按压通道、条目到达、节点出现与溢出收纳。

export { expandIn, GHOST_ATTR, glideBy, glideFrom, INSTANT_ATTR, markGhost, STAGGER_CAP, STAGGER_INDEX_PROPERTY, trackAppearance, trackArrivals, trackDisclosureMotion, trackListMotion, trackReorder, tweenBlockSize, tweenBoxSize } from './arrival'
export type { DisclosureMotion, TrackAppearanceOptions, TrackArrivalsOptions, TrackDisclosureMotionOptions, TrackListMotionOptions, TrackReorderOptions } from './arrival'
export { BREAKPOINT_TIERS, observeBreakpoint } from './breakpoint'
export type { Breakpoint, BreakpointObserver, BreakpointObserverOptions, BreakpointTier } from './breakpoint'
export { caretClientRect } from './caret/caret-rect'
export { cascadeState, cascadeToggle, collapseChecked } from './collection/cascade'
export type { CascadeNodeLike, CascadeState, CascadeStrategy } from './collection/cascade'
export { readDirection } from './collection/direction'
export { anchorItem, declaredItemDisabled, focusItem, indexOfValue, isItemDisabled, ITEM_VALUE_ATTR, itemQuerySelector, itemValue, navigateItems, normalizeItemIndex, queryItems } from './collection/items'
export type { ItemQuery, NavigateOptions } from './collection/items'
export { inlineArrowKeys, navIntentFromKey, stepIndex } from './collection/navigate'
export type { InlineArrowKeys, NavAxis, NavIntent, NavKeyOptions, StepOptions } from './collection/navigate'
export { groupAdjacentRuns } from './collection/runs'
export type { AdjacentRun } from './collection/runs'
export { createTypeahead, matchTypeahead, matchTypeaheadIndex } from './collection/typeahead'
export type { ItemTextFn, Typeahead, TypeaheadMatchOptions, TypeaheadOptions } from './collection/typeahead'
export { createDismissLayer, createEscapeFallback } from './dismissable-layer'
export type { DismissLayerOptions, DismissReason, EscapeFallbackOptions } from './dismissable-layer'
export { isInside, shouldDismiss } from './dismissable-layer/layer-stack'
export type { InsideResult } from './dismissable-layer/layer-stack'
export { isInDisabledFieldset, observeDisabledFieldset } from './fieldset-disabled'
export { createFocusScope } from './focus-scope'
export type { FocusScopeHandle, FocusScopeOptions } from './focus-scope'

export { canTakeFocus } from './focus-scope/can-take-focus'
export { acquireFocusGuards } from './focus-scope/focus-guards'
export { focusFirst, focusSafely, getTabbables, removeLinks } from './focus-scope/tabbable'
export type { FocusOptions } from './focus-scope/tabbable'
export { createFormResetBridge, createServiceFormResetBridge } from './form-reset'
export type { FormResetBridgeOptions } from './form-reset'

export { HOVER_INTENT_CLOSE_DELAY, HOVER_INTENT_OPEN_DELAY, pointInPolygon, safeTriangle, trackHoverIntent } from './hover-intent'
export type { HoverIntentOptions, HoverIntentTracker, HoverPoint, HoverRect } from './hover-intent'
export { fitOverflowCount, measureOverflowLayout, overflowOutsideWindow, trackOverflowLayout } from './overflow'
export type { MeasureOverflowOptions, OverflowAxis, OverflowLayout, OverflowSpan, TrackOverflowOptions } from './overflow'
export { createPressTracker } from './press'
export type { PressHandlers, PressTrackerOptions } from './press'
export { acquireScrollLock } from './scroll-lock'

export type { ScrollLockHandle, ScrollLockOptions } from './scroll-lock'
export { createScrollTracker, createViewportEntry, readViewportRect, resolveScrollBehavior, scrollBlockTo } from './scroll-position'
export type {
  ScrollMetrics,
  ScrollTrackerHandle,
  ScrollTrackerOptions,
  ScrollViewportRect,
  ViewportEntryOptions,
} from './scroll-position'
export { applySelection, clearSelection, EMPTY_SELECTION, rangeBetween, toggleSelectAll } from './selection/select'
export type { SelectionInput, SelectionMode, SelectionOrder, SelectionState } from './selection/types'
export { createStickToBottom, STICK_TO_BOTTOM_THRESHOLD } from './stick-to-bottom'
export type { StickToBottomHandle, StickToBottomOptions, StickToBottomState } from './stick-to-bottom'
export { easing } from '@xihan-ui/motion'
export type { EasingName } from '@xihan-ui/motion'
export { onReducedMotionChange, prefersReducedMotion } from '@xihan-ui/motion'
