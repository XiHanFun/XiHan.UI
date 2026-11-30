/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 结构原语：解剖、属性归一、作用域、诊断通道与端口类型契约。

// 版本号:适配器做运行期锁步检查用(全部库包同版本是硬承诺,混装会静默失效)
export { version as VERSION } from '../../package.json'
// 组件解剖
export type { Anatomy, AnatomyPart } from './anatomy'

export { createAnatomy } from './anatomy'

// 属性归一化
export { dataAttr, dataState } from './attrs'

// 能力：无障碍
export type { AnnounceOptions } from './capability/a11y/announcer'
export { announce } from './capability/a11y/announcer'
export type { LabellingInput, LabellingResult } from './capability/a11y/aria-labelling'
export { resolveLabelling } from './capability/a11y/aria-labelling'
export type { HideOutsideOptions } from './capability/a11y/hide-outside'
export { hideOutside } from './capability/a11y/hide-outside'
export { VISUALLY_HIDDEN_STYLE } from './capability/a11y/visually-hidden'
// 能力：输入法
export type { ComposingLike } from './capability/ime'
export { isComposingEvent } from './capability/ime'
// 能力：命令修饰键
export type { ModifierLike } from './capability/modifier'
export { hasCommandModifier } from './capability/modifier'
// 能力：尺寸观察
export type { ResizeObserverHost } from './capability/resize-observer'
export { createResizeObserver } from './capability/resize-observer'
export type { ComposeEventHandlerOptions, PossibleRef } from './compose'
export { callAll, chainCancelable, composeEventHandlers, composeRefs, eventNameOf, isDict, isEventHandlerKey, normalizeEventKey, unlessPrevented } from './compose'
// 常量
export * from './constants'
// 诊断通道
export {
  getDiagnostics,
  onDiagnostic,
  reportDiagnostic,
  resetDiagnostics,
  setDiagnosticsConsoleOutput,
  setDiagnosticsDedupe,
  setDiagnosticsLevel,
} from './diagnostics/channel'
export type { DiagnosticCode } from './diagnostics/codes'
export { DIAGNOSTIC_CODES, DIAGNOSTIC_WARN } from './diagnostics/codes'
// (与 ./skin-check 同理,见 .size-limit.json 里 core 与 vue 各入口的棘轮)
export type {
  DiagnosticHandler,
  DiagnosticLevel,
  DiagnosticRecord,
  Diagnostics,
  DiagnosticThreshold,
} from './diagnostics/types'
// 锁步版本检查与框架元数据同在 ./metadata 子路径,主入口只留结构原语与 VERSION
// 守卫与探测
export { contains, isDocument, isElement, isFunction, isHTMLElement, isShadowRoot, isSSR, isWindow } from './guards'

// 环境抽象
export type { IdGenerator } from './id-generator'
export { createCounterIdGenerator, createFixedIdGenerator } from './id-generator'
// 能力：Intl 格式化器复用
export { cachedDateTimeFormat, cachedNumberFormat, cachedRelativeTimeFormat } from './intl-cache'
// locale 解析链
export { hostLocale, resolveLocale, XH_FALLBACK_LOCALE } from './locale'
export { mergeProps, withoutUndefined } from './merge-props'
// 框架元数据在 ./metadata 子路径:与 Framework 的独立 Metadata 包同理,主入口只留
// 结构原语与 VERSION(见 .size-limit.json 里 core 主入口的棘轮)
export type { NormalizeProps, PropTypes } from './normalize-props'
export { createNormalizer, normalizeProps } from './normalize-props'
export type { RuntimeConfig } from './runtime-config'
export { createRuntimeConfig } from './runtime-config'

export type { Scope } from './scope'
export { createScope, getActiveElementDeep } from './scope'
// 结构：层栈
export type { Layer, LayerKind, LayerRegistry, LayerVisual, LayerVisualBindingOptions } from './structure/layer-registry'
export { bindLayerVisual, createLayerRegistry, getLayerRegistry, LAYER_VISUAL_PROPERTY } from './structure/layer-registry'

// 结构：浮层按需块
export type { OverlayKit } from './structure/overlay-kit-loader'
export { loadOverlayKit, overlayKit, prefetchOverlayKit, requireOverlayKit, whenOverlayKit } from './structure/overlay-kit-loader'

export type { PerDocumentRegistry } from './structure/per-document-registry'
export { createPerDocumentRegistry } from './structure/per-document-registry'
export { connectPortalVisualBridge } from './structure/portal-bridge-connect'
// 结构：portal 落点
export type { PortalLease, PortalLeaseOptions } from './structure/portal-lease'
export { createPortalLease } from './structure/portal-lease'
export { ensurePortalRoot } from './structure/portal-root'
export { logicallyContains, logicalParentElement } from './structure/portal-source'
export type { PortalVisualBridge, PortalVisualBridgeOptions } from './structure/portal-visual-bridge'
export { createPortalVisualBridge } from './structure/portal-visual-bridge'
// 结构：窗口叠放序
export type { WindowStack } from './structure/window-stack'
export { getWindowStack } from './structure/window-stack'
// 类型与生命周期
export type { ActionVariant, ButtonVariant, Cleanup, ControlVariant, Dict, Direction, Disposable, FocusableElement, MaybeBooleanish, Orientation, OverlayBackdropVariant, OverlayCloseReason, Size, Tone } from './types'
export { toCleanup } from './types'

// 端口类型
export type { ExpressionCheck, ExpressionCompletion, ExpressionCompletionKind, ExpressionCompletionQuery, ExpressionCompletionSource, ExpressionInputIssue } from './types/expression-input'
export type { CodeToken, CodeTokenKind, HighlighterPort } from './types/highlighter'
export type { IconNode, IconRecord, IconTag } from './types/icon'
export type {
  Align,
  Anchor,
  Placement,
  PositionArrow,
  PositionArrowOptions,
  PositionEnginePort,
  PositionOptions,
  PositionOverlapOptions,
  PositionRect,
  PositionResult,
  PositionStrategy,
  Side,
  VirtualAnchor,
} from './types/position'
export type { VirtualItem, VirtualizerOptions, VirtualizerPort } from './types/virtualizer'

export { isDev } from './utils/dev'
export { onFirstInteraction } from './utils/first-interaction'
// 工具
export { invariant, warn } from './utils/invariant'
export { createLazyChunk } from './utils/lazy-chunk'
export type { LazyChunk } from './utils/lazy-chunk'
