/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 导出 dialog 模块的公共接口。

export { createDialogServiceController } from './dialog-service.controller'
export { dialogServiceBadgeTone, dialogServiceCommands, dialogServiceConfirmSpec, dialogServiceTranslations } from './dialog-service.controller'
export type { DialogServiceActionError, DialogServiceAlertInput, DialogServiceBadge, DialogServiceCommands, DialogServiceConfirmInput, DialogServiceConfirmSpec, DialogServiceController, DialogServiceControllerOptions, DialogServiceControllerSpec, DialogServiceControllerState, DialogServiceRequest, DialogServiceTextDefaults } from './dialog-service.controller'
export { dialogAnatomy } from './dialog.anatomy'
export { connectDialog } from './dialog.connect'
export { dialogKeyboard } from './dialog.keyboard'
export { dialogMachine } from './dialog.machine'
export { dialogMeta } from './dialog.meta'
export { dialogStructure } from './dialog.structure'
export type { DialogStructureActions, DialogStructureOptions } from './dialog.structure'
export type { DialogActionIntents, DialogApi, DialogBounds, DialogConfirmErrorDetails, DialogGesture, DialogGestureSession, DialogOffset, DialogOpenChangeDetails, DialogPoint, DialogPressedPart, DialogRefs, DialogSchema, DialogTranslations } from './dialog.types'
