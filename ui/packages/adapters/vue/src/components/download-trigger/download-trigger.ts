/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ActionVariant, Size, Tone } from '@xihan-ui/core'
import type { DownloadTriggerApi, DownloadTriggerData, DownloadTriggerSchema, DownloadTriggerTranslations } from '@xihan-ui/headless'
import type { PropType, SlotsType, VNode } from 'vue'
import type { PayloadOf } from '../../runtime/payload'
import type { PropsOf } from '../../runtime/props-of'
import { defineComponent, h } from 'vue'
import { withXhConfig } from '../../config/config'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { useDownloadTrigger } from './use-download-trigger'

type DownloadTriggerProps = DownloadTriggerSchema['props']

/** 默认插槽的载荷：下载状态与禁用、本次会写出的文件名，以及执行一次下载的句柄。 */
export type DownloadTriggerSlotProps = Pick<
  DownloadTriggerApi,
  'status' | 'preparing' | 'disabled' | 'fileName' | 'download'
>

/**
 * 触发一次浏览器下载的按钮。
 *
 * 默认插槽可得到 `{ status, preparing, disabled, fileName, download }`，
 * 取数在途时可以据 `preparing` 替换按钮上的文字。
 */
export const XhDownloadTrigger = defineComponent({
  name: 'XhDownloadTrigger',
  // 缺省值由机器与 connect 给出；普通类型省略 default，Boolean 显式保留 undefined
  props: {
    // 文本与 Blob 是值形态，函数形态点了才调用
    data: { type: [String, Function, Object] as PropType<DownloadTriggerData> },
    fileName: { type: String },
    mimeType: { type: String },
    disabled: { type: Boolean, default: undefined },
    variant: { type: String as PropType<ActionVariant> },
    tone: { type: String as PropType<Tone> },
    size: { type: String as PropType<Size> },
    translations: { type: Object as PropType<Partial<DownloadTriggerTranslations>> },
  },
  // download-complete 携带 { fileName }；download-error 携带 { error, fileName }
  emits: {
    'download-complete': (_details: PayloadOf<DownloadTriggerProps, 'onDownloadComplete'>) => true,
    'download-error': (_details: PayloadOf<DownloadTriggerProps, 'onDownloadError'>) => true,
  },
  slots: Object as SlotsType<{
    default?: (props: DownloadTriggerSlotProps) => VNode[]
  }>,
  // 禁用态跟随外层 fieldset；建机器后渲染原生按钮，状态与 download 经默认插槽交出
  setup(props, { slots, emit }) {
    useFieldsetDisabled()
    const ctx = useDownloadTrigger(withXhConfig('download-trigger', props) as DownloadTriggerProps, {
      onDownloadComplete: details => emit('download-complete', details),
      onDownloadError: details => emit('download-error', details),
    })
    // 用原生 button，激活交给平台
    return () => h('button', ctx.api.value.getRootProps(), slots.default?.({
      status: ctx.api.value.status,
      preparing: ctx.api.value.preparing,
      disabled: ctx.api.value.disabled,
      fileName: ctx.api.value.fileName,
      download: ctx.api.value.download,
    }))
  },
})

// 各组件接受的 props，与 React 同名
export type XhDownloadTriggerProps = PropsOf<typeof XhDownloadTrigger>
