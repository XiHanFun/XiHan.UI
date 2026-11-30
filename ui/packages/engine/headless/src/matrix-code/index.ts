/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

export { matrixCodeAnatomy } from './matrix-code.anatomy'
export { aztecEncode } from './matrix-code.aztec'
export type { AztecEncodeOptions, AztecMatrix } from './matrix-code.aztec'
export { checkMatrixCodeValue, connectMatrixCode, MATRIX_CODE_FORMATS, MATRIX_CODE_LEVEL_RANGES, matrixCodeLevelFit, QR_LEVELS } from './matrix-code.connect'
export { DM_SYMBOLS, dmCapacity, dmEncode } from './matrix-code.data-matrix'
export type { DmEncodeOptions, DmMatrix, DmSymbol } from './matrix-code.data-matrix'
export { matrixCodeKeyboard } from './matrix-code.keyboard'
export { matrixCodeMeta } from './matrix-code.meta'
export { pdf417EccCount, pdf417Encode, pdf417Pattern, pdf417RecommendedLevel } from './matrix-code.pdf417'
export type { Pdf417EncodeOptions, Pdf417Level, Pdf417Matrix } from './matrix-code.pdf417'
export { QR_MAX_VERSION, qrAlignmentPositions, qrCapacityBytes, qrEncode } from './matrix-code.qr'
export type { QrEncodeOptions, QrLevel, QrMatrix } from './matrix-code.qr'
export { createReedSolomon } from './matrix-code.reed-solomon'
export type { ReedSolomon } from './matrix-code.reed-solomon'
export type { MatrixCodeApi, MatrixCodeEyeShape, MatrixCodeFormat, MatrixCodeLevel, MatrixCodeLevelFit, MatrixCodeLevelRange, MatrixCodeLogoArea, MatrixCodeLogoDamage, MatrixCodeModuleShape, MatrixCodeProps, MatrixCodeState, MatrixCodeTranslations, MatrixCodeValueIssue, MatrixCodeValueOptions } from './matrix-code.types'
