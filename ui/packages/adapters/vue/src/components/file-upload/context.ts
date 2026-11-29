/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { FileUploadItemProps } from '@xihan-ui/headless'
import type { ComputedRef } from 'vue'
import type { FileUploadContext } from './use-file-upload'
import { createStrictContext } from '../../runtime/strict-context'

/** 条目声明的文件，供 item-name / item-size-text / 删除按钮等子部件复用同一份声明。 */
export interface FileUploadItemContext {
  item: ComputedRef<FileUploadItemProps>
}

const ctx = createStrictContext<FileUploadContext>('xh-file-upload', '[xh] FileUpload 部件必须用在 XhFileUploadRoot 内')
const itemCtx = createStrictContext<FileUploadItemContext>('xh-file-upload-item', '[xh] FileUpload 条目子部件必须用在 XhFileUploadItem 内')

export const provideFileUpload = ctx.provide

export const useFileUploadContext = ctx.use

export const provideFileUploadItem = itemCtx.provide

export const useFileUploadItemContext = itemCtx.use
