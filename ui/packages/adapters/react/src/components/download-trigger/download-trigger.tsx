/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ActionVariant, Size, Tone } from '@xihan-ui/core'
import type { DownloadTriggerApi, DownloadTriggerData, DownloadTriggerSchema, DownloadTriggerTranslations } from '@xihan-ui/headless'
import type { ReactNode } from 'react'
import type { SlotChildren } from '../../runtime/slot-content'
import { withXhConfig } from '../../config/config'
import { mergeReactProps } from '../../runtime/merge-props'
import { renderSlot } from '../../runtime/slot-content'
import { machineHostRef } from '../../runtime/use-machine'
import { useDownloadTrigger } from './use-download-trigger'

type DownloadTriggerProps = DownloadTriggerSchema['props']

/** 函数式 children 的载荷：下载状态与禁用、本次会写出的文件名，以及执行一次下载的句柄。 */
export interface DownloadTriggerSlotProps extends Pick<
  DownloadTriggerApi,
  'status' | 'preparing' | 'disabled' | 'fileName' | 'download'
> {}

export interface XhDownloadTriggerProps {
  /** 文本与 Blob 是值形态，函数形态在点击时才调用。 */
  data?: DownloadTriggerData
  fileName?: string
  mimeType?: string
  disabled?: boolean
  variant?: ActionVariant
  tone?: Tone
  size?: Size
  translations?: Partial<DownloadTriggerTranslations>
  onDownloadComplete?: DownloadTriggerProps['onDownloadComplete']
  onDownloadError?: DownloadTriggerProps['onDownloadError']
  children?: SlotChildren<DownloadTriggerSlotProps>
}

/**
 * 触发一次浏览器下载的按钮。
 *
 * 函数式 children 可得到 `{ status, preparing, disabled, fileName, download }`，
 * 取数在途时可以据 `preparing` 替换按钮上的文字。
 */
export function XhDownloadTrigger({ children, ...props }: XhDownloadTriggerProps): ReactNode {
  // disabled 写成自有键：作者没写时，字段集压下来的作用域禁用也要落得进来
  const ctx = useDownloadTrigger(withXhConfig('download-trigger', { ...props, disabled: props.disabled }) as DownloadTriggerProps)
  // 用原生 button，激活交给平台
  return (
    <button {...mergeReactProps(ctx.api.getRootProps(), { ref: machineHostRef(ctx.service) })}>
      {renderSlot(children, {
        status: ctx.api.status,
        preparing: ctx.api.preparing,
        disabled: ctx.api.disabled,
        fileName: ctx.api.fileName,
        download: ctx.api.download,
      })}
    </button>
  )
}

XhDownloadTrigger.xhEvents = ['download-complete', 'download-error'] as const
