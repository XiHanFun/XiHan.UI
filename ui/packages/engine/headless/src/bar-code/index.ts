/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

export { barCodeAnatomy } from './bar-code.anatomy'
export { BAR_CODE_FORMATS, checkBarCodeValue, connectBarCode } from './bar-code.connect'
export { BAR_FNC1_CHAR, barEncode, gs1CheckDigit, upceExpand } from './bar-code.encode'
export type { BarCodeValueIssue, BarEncodeOptions, BarSymbol, BarText } from './bar-code.encode'
export { barCodeKeyboard } from './bar-code.keyboard'
export { barCodeMeta } from './bar-code.meta'
export type { BarCodeApi, BarCodeFormat, BarCodeProps, BarCodeState, BarCodeTextRun, BarCodeTranslations } from './bar-code.types'
