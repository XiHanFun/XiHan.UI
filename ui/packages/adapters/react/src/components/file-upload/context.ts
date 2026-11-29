/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 context 相关实现。

import type { FileUploadItemProps } from '@xihan-ui/headless'
import type { FileUploadContext } from './use-file-upload'
import { createStrictContext } from '../../runtime/strict-context'

const ctx = createStrictContext<FileUploadContext>('[xh] FileUpload 部件必须用在 XhFileUploadRoot 内')
/** 条目声明的文件，供 item-name / item-size-text / 删除按钮等子部件复用同一份声明。 */
const itemCtx = createStrictContext<FileUploadItemProps>('[xh] FileUpload 条目子部件必须用在 XhFileUploadItem 内')

export const FileUploadProvider = ctx.context
export const FileUploadItemProvider = itemCtx.context

export const useFileUploadContext = ctx.use

export const useFileUploadItemContext = itemCtx.use
