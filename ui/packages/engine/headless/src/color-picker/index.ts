/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

export { colorPickerAnatomy } from './color-picker.anatomy'
export {
  colorPickerApplyInput,
  colorPickerChannelRange,
  colorPickerChannelValue,
  colorPickerInputText,
  colorPickerToChannel,
  colorPickerToInputChannel,
  colorPickerWithArea,
  colorPickerWithChannel,
} from './color-picker.color'
export type { ColorPickerChannel, ColorPickerInputChannel } from './color-picker.color'
export { connectColorPicker } from './color-picker.connect'
export { colorPickerPercent, colorPickerPointRatio } from './color-picker.geometry'
export type { ColorPickerPoint, ColorPickerRatio, ColorPickerRect } from './color-picker.geometry'
export { colorPickerKeyboard } from './color-picker.keyboard'
export {
  COLOR_PICKER_DEFAULT_PLACEMENT,
  COLOR_PICKER_MAX_RECENT_COLORS,
  colorPickerAlphaSliderProps,
  colorPickerHasEyeDropper,
  colorPickerHueSliderProps,
  colorPickerMachine,
  colorPickerMaxRecent,
  colorPickerOpenEyeDropper,
  colorPickerPushRecent,
  colorPickerRecentSwatchPickerProps,
  colorPickerSwatchPickerProps,
} from './color-picker.machine'
export { colorPickerMeta } from './color-picker.meta'
export { colorPickerStructure } from './color-picker.structure'
export type { ColorPickerStructureOptions } from './color-picker.structure'
export type {
  ColorPickerApi,
  ColorPickerDraft,
  ColorPickerDragTarget,
  ColorPickerErrorDetails,
  ColorPickerErrors,
  ColorPickerEyeDropperErrorDetails,
  ColorPickerFormatErrorDetails,
  ColorPickerHiddenInputProps,
  ColorPickerInputErrorDetails,
  ColorPickerInputProps,
  ColorPickerOpenChangeDetails,
  ColorPickerParseErrorDetails,
  ColorPickerPressedKey,
  ColorPickerRecentColorsChangeDetails,
  ColorPickerRefs,
  ColorPickerSchema,
  ColorPickerServices,
  ColorPickerTagMeta,
  ColorPickerTagProps,
  ColorPickerTranslations,
  ColorPickerValueChangeDetails,
} from './color-picker.types'
