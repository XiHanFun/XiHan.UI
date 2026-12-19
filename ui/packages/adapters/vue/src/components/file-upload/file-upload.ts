/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Size } from '@xihan-ui/core'
import type { FileUploadApi, FileUploadFile, FileUploadItemProps, FileUploadRemoteFile, FileUploadSchema, FileUploadTranslations } from '@xihan-ui/headless'
import type { PropType, SlotsType, VNode } from 'vue'
import type { PayloadOf } from '../../runtime/payload'
import type { PropsOf } from '../../runtime/props-of'
import { fileUploadStructure } from '@xihan-ui/headless'
import { computed, defineComponent, h } from 'vue'
import { withXhConfig } from '../../config/config'
import { mergeIntoChild } from '../../runtime/as-child'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { mergePartProps } from '../../runtime/merge-props'
import { usePartRegistration } from '../../runtime/part-presence'
import { renderStructure } from '../../runtime/structure'
import { withHandlers } from '../../runtime/with-handlers'
import { useFieldGroupWiring, useFieldLabelWiring } from '../field/use-field-control'
import { useFormControlProps } from '../form/use-form-control'
import { provideFileUpload, provideFileUploadItem, useFileUploadContext, useFileUploadItemContext } from './context'
import { useFileUpload } from './use-file-upload'

type FileUploadProps = FileUploadSchema['props']

/** 默认插槽的载荷：文件清单与传输快照、投放区与数量状态，以及增删清空、开始上传、拉起选择器等命令。 */
export type FileUploadRootSlotProps = Pick<
  FileUploadApi,
  | 'acceptedFiles'
  | 'remoteFiles'
  | 'allFiles'
  | 'uploadOf'
  | 'startUpload'
  | 'cancelUpload'
  | 'dragging'
  | 'empty'
  | 'disabled'
  | 'maxFiles'
  | 'getFileSizeText'
  | 'setFiles'
  | 'addFiles'
  | 'deleteFile'
  | 'clear'
  | 'openFilePicker'
>

export const XhFileUploadRoot = defineComponent({
  name: 'XhFileUploadRoot',
  // 有 connect 与机器兜底的 prop：普通类型省略 default，Boolean 显式保留 undefined
  props: {
    /** 不显示出来的名字，写成 aria-label 落在与字段标签同一个部件上；放进字段或渲染了 label 部件时以它们为准。 */
    ariaLabel: { type: String },
    // 缺席值 undefined 表示非受控
    files: { type: Array as PropType<File[]> },
    defaultFiles: { type: Array as PropType<File[]> },
    remoteFiles: { type: Array as PropType<FileUploadRemoteFile[]> },
    defaultRemoteFiles: { type: Array as PropType<FileUploadRemoteFile[]> },
    upload: { type: Function as PropType<FileUploadProps['upload']> },
    autoUpload: { type: Boolean, default: undefined },
    accept: { type: [String, Array] as PropType<string | string[]> },
    maxFiles: { type: Number },
    maxFileSize: { type: Number },
    minFileSize: { type: Number },
    disabled: { type: Boolean, default: undefined },
    invalid: { type: Boolean, default: undefined },
    readOnly: { type: Boolean, default: undefined },
    /** 尺寸档：选择文件钮与列表行的字号随档换，清空钮与逐条删除钮不随档，缺省 md。 */
    size: { type: String as PropType<Size> },
    required: { type: Boolean, default: undefined },
    name: { type: String },
    droppable: { type: Boolean, default: undefined },
    allowPaste: { type: Boolean, default: undefined },
    validate: { type: Function as PropType<FileUploadProps['validate']> },
    maxConcurrentUploads: { type: Number },
    directory: Boolean,
    capture: { type: String as PropType<'user' | 'environment'> },
    /** 附件链接的打开方式（target），缺省在当前页打开；写 _blank 时同时带 rel="noopener noreferrer"。 */
    linkTarget: { type: String },
    translations: { type: Object as PropType<Partial<FileUploadTranslations>> },
    /** 标题文字。不写默认插槽时铺 label 部件；需要放置其他内容时改用 label 插槽。 */
    label: { type: String },
    /** 不写默认插槽时列表之后带清空整份列表的按钮；写了默认插槽时放 clear-trigger 部件即可清空。 */
    clearable: Boolean,
  },
  // files-change 携带 { files }，update:files 携带裸数组；file-accept / file-reject 逐个文件报告
  emits: {
    'clear': () => true,
    'files-change': (_details: PayloadOf<FileUploadProps, 'onFilesChange'>) => true,
    'update:files': (_files: PayloadOf<FileUploadProps, 'onFilesChange'>['files']) => true,
    'file-accept': (_details: PayloadOf<FileUploadProps, 'onFileAccept'>) => true,
    'file-reject': (_details: PayloadOf<FileUploadProps, 'onFileReject'>) => true,
    'remote-files-change': (_details: PayloadOf<FileUploadProps, 'onRemoteFilesChange'>) => true,
    'update:remoteFiles': (_files: PayloadOf<FileUploadProps, 'onRemoteFilesChange'>['files']) => true,
    'upload-complete': (_details: PayloadOf<FileUploadProps, 'onUploadComplete'>) => true,
    'upload-error': (_details: PayloadOf<FileUploadProps, 'onUploadError'>) => true,
    'upload-cancel': (_details: PayloadOf<FileUploadProps, 'onUploadCancel'>) => true,
  },
  slots: Object as SlotsType<{
    default?: (props: FileUploadRootSlotProps) => VNode[]
    label?: () => VNode[]
    /** 不写默认插槽时投放区里的内容；未写时取 translations.dropzone。 */
    dropzone?: () => VNode[]
  }>,
  // 先把各事件接成 emit（受控的列表同时发 update:xxx 供 v-model 用），再建状态机并下发上下文，最后渲染根：写了默认插槽就交出状态与命令，否则铺默认结构
  setup(props, { slots, emit }) {
    // files-change 带详情，update:files 带裸数组
    const onFilesChange: FileUploadProps['onFilesChange'] = (details) => {
      emit('files-change', details)
      emit('update:files', details.files)
    }
    const onFileAccept: FileUploadProps['onFileAccept'] = details => emit('file-accept', details)
    const onFileReject: FileUploadProps['onFileReject'] = details => emit('file-reject', details)
    // 远程附件列表的变化同理，同时发 remote-files-change 与 update:remoteFiles
    const onRemoteFilesChange: FileUploadProps['onRemoteFilesChange'] = (details) => {
      emit('remote-files-change', details)
      emit('update:remoteFiles', details.files)
    }
    const onUploadComplete: FileUploadProps['onUploadComplete'] = details => emit('upload-complete', details)
    const onUploadError: FileUploadProps['onUploadError'] = details => emit('upload-error', details)
    const onUploadCancel: FileUploadProps['onUploadCancel'] = details => emit('upload-cancel', details)
    // 跟随外层原生 fieldset 的禁用状态
    useFieldsetDisabled()
    // 并入表单状态与全局配置缺省，clear 事件在这里接成 emit
    const ctx = useFileUpload(withHandlers(withXhConfig('file-upload', useFormControlProps(props)), { onClear: () => emit('clear') }) as FileUploadProps, { onFilesChange, onFileAccept, onFileReject, onRemoteFilesChange, onUploadComplete, onUploadError, onUploadCancel })
    provideFileUpload(ctx)
    // 写了默认插槽：把状态与命令交给作者；没写：铺默认结构
    return () => h('div', ctx.api.value.getRootProps(), !slots.default
      ? renderDefaultStructure(ctx.api.value, { label: props.label, clearable: props.clearable }, { label: slots.label, dropzone: slots.dropzone })
      : slots.default({
          acceptedFiles: ctx.api.value.acceptedFiles,
          remoteFiles: ctx.api.value.remoteFiles,
          allFiles: ctx.api.value.allFiles,
          uploadOf: ctx.api.value.uploadOf,
          startUpload: ctx.api.value.startUpload,
          cancelUpload: ctx.api.value.cancelUpload,
          dragging: ctx.api.value.dragging,
          empty: ctx.api.value.empty,
          disabled: ctx.api.value.disabled,
          maxFiles: ctx.api.value.maxFiles,
          getFileSizeText: ctx.api.value.getFileSizeText,
          setFiles: ctx.api.value.setFiles,
          addFiles: ctx.api.value.addFiles,
          deleteFile: ctx.api.value.deleteFile,
          clear: ctx.api.value.clear,
          openFilePicker: ctx.api.value.openFilePicker,
        }))
  },
})

export const XhFileUploadLabel = defineComponent({
  name: 'XhFileUploadLabel',
  // 标题部件：渲染成原生 label，并登记在场
  setup(_, { slots }) {
    const ctx = useFileUploadContext()
    // 渲出来就登记，在 setup 里同步做：排在输入之前时首帧与服务端直出就带上名字
    usePartRegistration(ctx.labelCount)
    // 用原生 label，getLabelProps 的 for 指向隐藏输入
    return () => h('label', ctx.api.value.getLabelProps(), slots.default?.())
  },
})

export const XhFileUploadDropzone = defineComponent({
  name: 'XhFileUploadDropzone',
  // 投放区部件：接上字段的名字链，并带上拖入、点击与键盘打开选择框的接线
  setup(_, { slots }) {
    // 放进字段时字段的标签并进名字链、说明与错误文案进描述链；投放区是按钮，只取描述链，aria-invalid 由组件自己投影
    const fieldWiring = useFieldGroupWiring()
    const fieldLabel = useFieldLabelWiring()
    const ctx = useFileUploadContext()
    return () => h('div', fieldLabel.value({ ...fieldWiring.value, ...ctx.api.value.getDropzoneProps() }), slots.default?.())
  },
})

export const XhFileUploadTrigger = defineComponent({
  name: 'XhFileUploadTrigger',
  // 直通属性自己合：Vue 默认把作者的处理器排在部件的后面，这里改成作者先跑
  inheritAttrs: false,
  props: {
    /** 借用作者的子节点作为触发器，不再渲染自己的包裹元素；子节点须恰好一个。 */
    asChild: Boolean,
  },
  // 选择文件按钮：点击打开系统文件框；asChild 时借用作者的子节点
  setup(props, { slots, attrs }) {
    const ctx = useFileUploadContext()
    return () => {
      const part = mergePartProps(ctx.api.value.getTriggerProps(), attrs)
      const children = slots.default?.()
      // asChild：把触发器属性合到作者的节点上，不再自己渲染包裹元素
      if (props.asChild) {
        const merged = mergeIntoChild(children, part, 'file-upload')
        // 合并成功就用作者的节点；子节点不满足条件时退回自己渲染的按钮
        if (merged)
          return merged
      }
      return h('button', part, children)
    }
  },
})

export const XhFileUploadHiddenInput = defineComponent({
  name: 'XhFileUploadHiddenInput',
  // 隐藏的原生 file 输入：系统文件框与表单提交的载体
  setup() {
    // 隐藏输入也并进字段的标签：原生表单控件没有名字会被判为未标注
    const fieldLabel = useFieldLabelWiring()
    const ctx = useFileUploadContext()
    return () => h('input', fieldLabel.value(ctx.api.value.getHiddenInputProps()))
  },
})

export const XhFileUploadList = defineComponent({
  name: 'XhFileUploadList',
  // 文件列表容器
  setup(_, { slots }) {
    const ctx = useFileUploadContext()
    return () => h('div', ctx.api.value.getListProps(), slots.default?.())
  },
})

export const XhFileUploadItem = defineComponent({
  name: 'XhFileUploadItem',
  props: {
    /** 该行显示哪个文件（本地或远程附件）。 */
    file: { type: Object as PropType<FileUploadFile> },
    /** 改用下标从 allFiles（远程在前、本地在后）中取文件，兼收字符串以支持模板中写 index="0"。 */
    index: { type: [Number, String] as PropType<number | string> },
  },
  // 列表中的一行：file 与 index 二选一指定文件，并给子部件提供条目上下文
  setup(props, { slots }) {
    const ctx = useFileUploadContext()
    const file = computed<FileUploadFile | undefined>(() => {
      // 直接给了 file 就用它
      if (props.file)
        return props.file
      // 没给 file 也没给 index：没有对应的文件
      if (props.index == null)
        return undefined
      // 按 index 从 allFiles（远程附件在前、本地在后）取，越界时得到 undefined
      return ctx.api.value.allFiles[Math.trunc(Number(props.index))]
    })
    // 条目上下文，子部件从中取文件
    const item = computed<FileUploadItemProps>(() => ({ file: file.value as FileUploadFile }))
    provideFileUploadItem({ item })
    return () => {
      // 下标指向的文件不存在时只渲染空壳，不打组件属性也不渲染子部件
      if (!file.value)
        return h('div')
      return h('div', ctx.api.value.getItemProps(item.value), slots.default?.())
    }
  },
})

export const XhFileUploadItemName = defineComponent({
  name: 'XhFileUploadItemName',
  // 条目的文件名部件
  setup(_, { slots }) {
    const ctx = useFileUploadContext()
    const { item } = useFileUploadItemContext()
    // 有插槽用插槽，否则显示文件名
    return () => h(
      'span',
      ctx.api.value.getItemNameProps(item.value),
      slots.default?.() ?? item.value.file.name,
    )
  },
})

/** 附件链接：指向文件的安全地址，未提供内容时显示文件名。 */
export const XhFileUploadItemLink = defineComponent({
  name: 'XhFileUploadItemLink',
  // 条目的附件链接部件
  setup(_, { slots }) {
    const ctx = useFileUploadContext()
    const { item } = useFileUploadItemContext()
    return () => h('a', ctx.api.value.getItemLinkProps(item.value), slots.default?.() ?? item.value.file.name)
  },
})

export const XhFileUploadItemSizeText = defineComponent({
  name: 'XhFileUploadItemSizeText',
  // 条目的大小文字部件
  setup(_, { slots }) {
    const ctx = useFileUploadContext()
    const { item } = useFileUploadItemContext()
    // 有插槽用插槽，否则显示格式化后的文件大小
    return () => h(
      'span',
      ctx.api.value.getItemSizeTextProps(item.value),
      slots.default?.() ?? ctx.api.value.getFileSizeText(item.value.file),
    )
  },
})

export const XhFileUploadItemPreview = defineComponent({
  name: 'XhFileUploadItemPreview',
  // 条目的缩略图部件，装饰用
  setup(_, { slots }) {
    const ctx = useFileUploadContext()
    const { item } = useFileUploadItemContext()
    return () => h('div', ctx.api.value.getItemPreviewProps(item.value), slots.default?.())
  },
})

export const XhFileUploadItemProgress = defineComponent({
  name: 'XhFileUploadItemProgress',
  // 条目的传输进度条部件
  setup(_, { slots }) {
    const ctx = useFileUploadContext()
    const { item } = useFileUploadItemContext()
    return () => h('div', ctx.api.value.getItemProgressProps(item.value), slots.default?.())
  },
})

export const XhFileUploadItemDeleteTrigger = defineComponent({
  name: 'XhFileUploadItemDeleteTrigger',
  // 条目的删除按钮：点击删除这一条文件
  setup(_, { slots }) {
    const ctx = useFileUploadContext()
    const { item } = useFileUploadItemContext()
    return () => h(
      'button',
      ctx.api.value.getItemDeleteTriggerProps(item.value),
      slots.default?.(),
    )
  },
})

export const XhFileUploadClearTrigger = defineComponent({
  name: 'XhFileUploadClearTrigger',
  // 清空按钮：点击清空整份列表
  setup(_, { slots }) {
    const ctx = useFileUploadContext()
    return () => h('button', ctx.api.value.getClearTriggerProps(), slots.default?.())
  },
})

/** 标准结构里各部件对应的组件。 */
const FILE_UPLOAD_PARTS = {
  'label': XhFileUploadLabel,
  'dropzone': XhFileUploadDropzone,
  'hidden-input': XhFileUploadHiddenInput,
  'list': XhFileUploadList,
  'item': XhFileUploadItem,
  'item-preview': XhFileUploadItemPreview,
  'item-name': XhFileUploadItemName,
  'item-link': XhFileUploadItemLink,
  'item-size-text': XhFileUploadItemSizeText,
  'item-progress': XhFileUploadItemProgress,
  'item-delete-trigger': XhFileUploadItemDeleteTrigger,
  'clear-trigger': XhFileUploadClearTrigger,
}

interface FileUploadStructureSlots {
  label?: () => VNode[]
  dropzone?: () => VNode[]
}

/**
 * 未写默认插槽时铺开的整套结构，作者只提供数据：照 headless 的 fileUploadStructure 渲，
 * 与 Web Components 不写部件时元素生成的节点出自同一份。标题与投放区的内容由对应插槽接管。
 */
function renderDefaultStructure(api: FileUploadApi, options: { label?: string, clearable: boolean }, authored: FileUploadStructureSlots): VNode[] {
  const nodes = fileUploadStructure(api, { ...options, slotted: name => authored[name as keyof FileUploadStructureSlots] != null })
  return renderStructure(nodes, FILE_UPLOAD_PARTS, (node) => {
    // 结构里的具名插槽位：标题与投放区换成作者给的插槽内容，其余位置不另填
    switch (node.slot?.name) {
      case 'label':
        return authored.label?.()
      case 'dropzone':
        return authored.dropzone?.()
      default:
        return undefined
    }
  })
}

// 各组件接受的 props，与 React 同名
export type XhFileUploadClearTriggerProps = PropsOf<typeof XhFileUploadClearTrigger>
export type XhFileUploadDropzoneProps = PropsOf<typeof XhFileUploadDropzone>
export type XhFileUploadHiddenInputProps = PropsOf<typeof XhFileUploadHiddenInput>
export type XhFileUploadItemProps = PropsOf<typeof XhFileUploadItem>
export type XhFileUploadItemDeleteTriggerProps = PropsOf<typeof XhFileUploadItemDeleteTrigger>
export type XhFileUploadItemLinkProps = PropsOf<typeof XhFileUploadItemLink>
export type XhFileUploadItemNameProps = PropsOf<typeof XhFileUploadItemName>
export type XhFileUploadItemPreviewProps = PropsOf<typeof XhFileUploadItemPreview>
export type XhFileUploadItemProgressProps = PropsOf<typeof XhFileUploadItemProgress>
export type XhFileUploadItemSizeTextProps = PropsOf<typeof XhFileUploadItemSizeText>
export type XhFileUploadLabelProps = PropsOf<typeof XhFileUploadLabel>
export type XhFileUploadListProps = PropsOf<typeof XhFileUploadList>
export type XhFileUploadRootProps = PropsOf<typeof XhFileUploadRoot>
export type XhFileUploadTriggerProps = PropsOf<typeof XhFileUploadTrigger>
