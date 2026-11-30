/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { MachineSchema, PropTypes, Size } from '@xihan-ui/core'

/** 被拒绝的原因。 */
export type FileRejectReason
  /** 与 accept 声明的类型 / 扩展名都不匹配。 */
  = | 'type'
  /** 超过 maxFileSize。 */
    | 'size-too-large'
  /** 小于 minFileSize。 */
    | 'size-too-small'
  /** 其余校验都通过，但超过 maxFiles。 */
    | 'too-many-files'

/**
 * 拒绝码：内建的四种原因之外，validate 返回的作者自定义码（如 'duplicate'、'image-too-small'）原样并入。
 */
export type FileUploadRejectCode = FileRejectReason | (string & {})

export interface FileUploadRejection {
  file: File
  /** 可能同时命中多条；作者 validate 返回的自定义码排在内建原因之后。 */
  reasons: FileUploadRejectCode[]
}

/** 服务器上已有的附件：没有本地字节，只有元信息与访问地址。 */
export interface FileUploadRemoteFile {
  /** 稳定标识（通常是服务端主键），删除与去重都以它为准。 */
  id: string
  name: string
  /** 字节数；未提供时不显示大小。 */
  size?: number
  /** MIME 类型。 */
  type?: string
  url?: string
}

/** 列表条目：本地文件或服务器已有附件。 */
export type FileUploadFile = File | FileUploadRemoteFile

/**
 * idle：还没开传（autoUpload 关闭时等作者开传）；queued：排队等空位（在传的数量到了 maxConcurrentUploads）；
 * uploading：在传；done：传完；error：失败；canceled：被 cancelUpload 中止、文件留在列表里，等作者重新开传。
 */
export type FileUploadStatus = 'canceled' | 'done' | 'error' | 'idle' | 'queued' | 'uploading'

/** 单个文件的传输快照。远程附件恒为 done。 */
export interface FileUploadSnapshot {
  status: FileUploadStatus
  /** 0–100。 */
  progress: number
  /** 传输完成后服务端返回的地址（upload 返回值带回）。 */
  url?: string
  /** status 为 error 时的失败原因。 */
  error?: unknown
}

/** upload 实现收到的一次传输任务。 */
export interface FileUploadRequest {
  file: File
  /** 汇报进度（0–100），进度条据此更新。 */
  onProgress: (progress: number) => void
  /** 文件被删除、被 cancelUpload 取消或组件卸载时中止；实现应把它传递给底层请求。 */
  signal: AbortSignal
}

export interface FileUploadResult {
  /** 传输完成后的访问地址，记入该文件的传输快照。 */
  url?: string
  /**
   * 服务端给这个文件的稳定标识。给了即把它转成服务器已有附件：以 `{ id, name, size, type, url }` 追加进 remoteFiles
   * （name、size、type 取自原文件，已有同 id 的不重复追加），再从 files 移出；先发 onRemoteFilesChange，再发 onFilesChange。
   * remoteFiles 受控时只发 onRemoteFilesChange，宿主写回含这个 id 的列表之后才从 files 移出，在此之前它留在 files 里、状态为 done。
   * 不给时行为不变：文件留在 files 里。
   */
  id?: string
}

export interface FileUploadCompleteDetails {
  file: File
  url?: string
  /** upload 返回的标识；给了即表示这个文件随后转入 remoteFiles。 */
  id?: string
}

export interface FileUploadErrorDetails {
  file: File
  error: unknown
}

export interface FileUploadCancelDetails {
  file: File
}

/** validate 收到的上下文：这一批里的全部文件与列表里已有的本地文件，查重之类的判定用得上。 */
export interface FileUploadValidateContext {
  /** 本次一起到来的这一批（选择、投放或粘贴）。 */
  files: readonly File[]
  /** 列表里已有的本地文件（整份替换时为空）。 */
  acceptedFiles: readonly File[]
}

/**
 * 接了按压通道的部件，按 key 记住正被按住的那一个：清空钮、选择钮各一，
 * 逐条删除钮按文件标识（本地文件是机器发的内部 id，远程附件是 remote: 前缀加它的 id）。
 */
export type FileUploadPressedKey = 'clear' | 'trigger' | `item-delete:${string}`

export interface FileUploadRemoteFilesChangeDetails {
  /** 变化之后的完整列表，不是增量。 */
  files: FileUploadRemoteFile[]
}

export interface FileUploadValidationResult {
  accepted: File[]
  rejected: FileUploadRejection[]
}

export interface FileUploadFilesChangeDetails {
  /** 变化之后的完整列表，不是增量。 */
  files: File[]
}

export interface FileUploadFileAcceptDetails {
  /** 本次接受的文件，不含原先已在列表中的。 */
  files: File[]
}

export interface FileUploadFileRejectDetails {
  files: FileUploadRejection[]
}

export interface FileUploadTranslations {
  /** 单条删除按钮的可及名；只写「删除」时读屏无法区分删除的是哪一条。 */
  deleteItem: (file: FileUploadFile) => string
  /** 清空按钮的可及名。 */
  clearTrigger: string
  /** 标准结构里投放区的说明文字，也是它名字的一部分。 */
  dropzone: string
}

/**
 * 条目的声明：该行显示的是哪个文件，由作者在部件上声明。
 * connect 因此是 (context/prop, 本条目声明) 的纯函数，不反查 DOM：
 * Vue 侧 connect 在 render 期求值（本帧 DOM 尚不存在），WC 侧在 updated 后求值（DOM 已就位），
 * 连接期读取 DOM 会使两个适配器的首帧快照分叉。
 */
export interface FileUploadItemProps {
  file: FileUploadFile
}

export interface FileUploadSchema extends MachineSchema {
  props: {
    /**
     * 作者渲染了 label 部件时置真，由适配器统计而不是判断标题文字是否有值。
     * 为假时可聚焦部件不把 label 的 id 写进 aria-labelledby：指向未渲染的 id 是无效引用，作者写在控件上的 aria-label 也会被它压住。
     */
    labelled?: boolean
    /**
     * 不显示出来的名字，写成 aria-label 落在与字段标签同一个部件上。
     * 放进字段（字段接线）或渲染了 label 部件时名字以它们为准，aria-labelledby 盖过它。
     */
    ariaLabel?: string
    /**
     * 允许的类型，写法与原生 input 的 accept 一致：
     * 接受 'image/*' 这类通配、'.png' 这类扩展名、'application/pdf' 这类精确 MIME，
     * 逗号分隔的整串或数组两种形态均可（属性只能表达整串，数组需通过 property）。
     */
    accept?: string | string[]
    /** 最多保留的文件数，默认 1。提供 Infinity 即不限。 */
    maxFiles?: number
    /** 单个文件的字节上限，默认不限。 */
    maxFileSize?: number
    /** 单个文件的字节下限，默认 0（拦截 0 字节的空文件可设为 1）。 */
    minFileSize?: number
    /** 尺寸档：选择文件钮与列表行的字号随档换，清空钮与逐条删除钮不随档，缺省 md。 */
    size?: Size
    disabled?: boolean
    /** 校验失败标注；只作用于样式与 data-invalid，不阻断接收文件。 */
    invalid?: boolean
    /**
     * 只读：列表改不动——选择、拖放、粘贴、删除与清空都不收，已经开始的传输照常进行。
     * 投放区与三种按钮仍可聚焦，报 aria-disabled="true"。
     */
    readOnly?: boolean
    /**
     * 必填：根与标题写 data-required（标题据此画星号）；列表为空时文件输入带原生 required，拦下空表单的提交。
     * 有文件时不带：选完文件输入就被清空，恒带 required 会把已经选了文件的表单也拦下。
     */
    required?: boolean
    /** 表单字段名；提供后隐藏输入才参与提交。 */
    name?: string
    /** 已选文件。提供即受控：cell 直读 prop，写入只发 onFilesChange 不落内部值。 */
    files?: File[]
    defaultFiles?: File[]
    /** 是否接受拖拽投放，默认 true。关闭后投放区不再拦截默认行为，也不再输出 data-dragging。 */
    droppable?: boolean
    /**
     * 是否接受粘贴，默认 true：焦点在组件里（投放区、选择钮、删除钮）时 Ctrl / Cmd+V 收下剪贴板里的文件，
     * 与选择、投放走同一道校验。剪贴板里没有文件时不拦截，文字照常粘贴到别处。
     */
    allowPaste?: boolean
    /**
     * 作者自己的准入判定，在类型与大小校验通过之后、数量上限之前逐个调用：返回拒绝码（一个或一组）即拒收，
     * 拒收的文件连同返回的码一起进 onFileReject，不占数量名额；返回 null / undefined / 空数组即放行。
     * 只接受同步判定；要读图片尺寸之类的异步检查放进 upload，失败时抛错走 onUploadError。
     */
    validate?: (file: File, context: FileUploadValidateContext) => string | string[] | null | undefined
    /**
     * 同时在传的文件数上限，默认不限。到了上限的文件报 queued 排队，前面的传完、失败或被取消后按列表顺序补上。
     */
    maxConcurrentUploads?: number
    /** 选择目录而不是文件（隐藏输入带 webkitdirectory）。 */
    directory?: boolean
    /** 移动端直接调用摄像头 / 麦克风采集。 */
    capture?: 'user' | 'environment'
    /**
     * 附件链接（item-link）的打开方式，写到链接的 target 上；缺省在当前页打开。
     * 写 _blank 时链接同时带 rel="noopener noreferrer"。
     */
    linkTarget?: string
    /**
     * 服务器已有附件（编辑表单回显）。提供即受控：cell 直读 prop，删改只发
     * onRemoteFilesChange 不落内部值。条目计入 maxFiles 总量，与本地文件一起渲染。
     */
    remoteFiles?: FileUploadRemoteFile[]
    defaultRemoteFiles?: FileUploadRemoteFile[]
    /**
     * 每个文件的传输实现。提供后组件才是上传器：接受的文件按 autoUpload 自动开始传输，
     * 进度、成败与返回地址都记入该文件的传输快照。未提供时保持纯选择器。
     */
    upload?: (request: FileUploadRequest) => Promise<FileUploadResult | undefined | void> | FileUploadResult | undefined | void
    /** 接受后即自动开始传输，默认 true；关闭后由 api.startUpload 逐个开始。 */
    autoUpload?: boolean
    translations?: Partial<FileUploadTranslations>
    /** 列表变化意图回调；受控时是唯一出口，非受控时随内部写入一并通知。 */
    onFilesChange?: (details: FileUploadFilesChangeDetails) => void
    /** 用户按清空钮（clear-trigger）清掉了值；先发值变化，再发它。程序化的 clear() 不发。 */
    onClear?: () => void
    /** 本次接受了哪些文件。受控与否都发出：宿主据此发起上传。 */
    onFileAccept?: (details: FileUploadFileAcceptDetails) => void
    /** 本次拒绝了哪些文件及各自的原因。 */
    onFileReject?: (details: FileUploadFileRejectDetails) => void
    /** 远程附件列表变化意图回调；受控时是唯一出口，非受控时随内部写入一并通知。 */
    onRemoteFilesChange?: (details: FileUploadRemoteFilesChangeDetails) => void
    /** 单个文件传输完成（upload 的 Promise 兑现）。 */
    onUploadComplete?: (details: FileUploadCompleteDetails) => void
    /** 单个文件传输失败（upload 的 Promise 拒绝）；中止不视为失败，不发出。 */
    onUploadError?: (details: FileUploadErrorDetails) => void
    /** 单个文件的传输被 cancelUpload 取消（文件留在列表里）；删除文件时的中止不发出。 */
    onUploadCancel?: (details: FileUploadCancelDetails) => void
  }
  context: {
    /** 已接受的文件。受控（files 提供）时 cell 直读 prop。 */
    acceptedFiles: File[]
    /** 服务器已有附件。受控（remoteFiles 提供）时 cell 直读 prop。 */
    remoteFiles: FileUploadRemoteFile[]
    /** 各本地文件的传输快照，键是文件的内部 id。 */
    uploads: Record<string, FileUploadSnapshot>
    /**
     * 按压通道：Space / Enter 或触屏手指按下到松开之间正被按住的那一个按钮，该部件投影 data-pressed；
     * 没有按住时为 null。抬起、失焦、指针取消，或按住的删除钮随文件一起离开列表时即撤下。
     */
    pressed: FileUploadPressedKey | null
    /** 列表动效接上之前（含服务端渲染）为 false：这一帧里的条目属于首帧，不播进场。 */
    listTracked: boolean
    /**
     * 传完之后进度条已走满并淡出的文件，键同 uploads：进度条在这之后才藏起。
     * 传完那一刻进度条先走满、再淡出，播完之前留在行里。
     */
    settledProgress: Record<string, true>
  }
  computed: Record<string, never>
  refs: {
    /** File → 内部 id。文件对象是身份，WeakMap 不保留已删除的文件。 */
    fileIds: WeakMap<File, string>
    /** 内部 id 流水号。放在 refs 而不是模块变量：同页两个组件各自分配。 */
    fileSeq: { n: number }
    /** 传输中的中止句柄，键同 uploads。 */
    uploadControllers: Map<string, AbortController>
    /** remoteFiles 受控时等宿主写回的转入：远程标识 → 还留在 files 里的那个文件。 */
    pendingRemote: Map<string, File>
  }
  /** dragging = 有内容正悬停在投放区上方，样式据此绘制高亮边框。 */
  state: 'idle' | 'dragging'
  event:
    /** 整份替换（外部 setFiles 经过它），同样经过校验。 */
    | { type: 'FILES.SET', files: File[] }
    /** 追加（选择框返回、拖拽投放都经过它）。 */
    | { type: 'FILES.ADD', files: File[] }
    | { type: 'FILE.DELETE', file: File }
    | { type: 'FILES.CLEAR' }
    /** 打开系统文件选择框；DOM 操作在 action 中完成。 */
    | { type: 'PICKER.OPEN' }
    | { type: 'DRAG.OVER' }
    | { type: 'DRAG.LEAVE' }
    | { type: 'DROP', files: File[] }
    /** 粘贴进来的文件：焦点在组件里时从剪贴板取出。 */
    | { type: 'PASTE', files: File[] }
    /** 中止这个文件的传输，文件留在列表里，状态落 canceled。 */
    | { type: 'UPLOAD.CANCEL', file: File }
    /** 手动开始传输（autoUpload 关闭时）或失败后重试。 */
    | { type: 'UPLOAD.START', file: File }
    | { type: 'REMOTE.DELETE', id: string }
    | { type: 'FORM.RESET' }
    /** 按压通道（shared/press）：某个按钮被 Space / Enter 或触屏按住，key 说的是哪一个。 */
    | { type: 'PRESS.START', key: FileUploadPressedKey }
    /** 按住的按钮抬起、失焦或指针取消；只收自己那一下。 */
    | { type: 'PRESS.END', key: FileUploadPressedKey }
    /** 列表动效已接上文件列表。 */
    | { type: 'LIST.TRACKED' }
    /** 某个文件传完后，进度条走满并淡出播完。 */
    | { type: 'PROGRESS.SETTLED', id: string }
  tag: never
  guard: 'canChange' | 'canTransfer' | 'canDrop' | 'canPaste'
  action: 'setFiles' | 'addFiles' | 'deleteFile' | 'clearFiles' | 'openFilePicker' | 'resetToDefault' | 'syncUploads' | 'startUpload' | 'cancelUpload' | 'deleteRemoteFile' | 'settleRemotePromotions' | 'startPress' | 'endPress' | 'releaseWhenInert' | 'markListTracked' | 'settleProgress'
  effect: 'trackUploads' | 'trackListMotion' | 'trackProgressExit'
}

export interface FileUploadApi<T extends PropTypes = PropTypes> {
  acceptedFiles: File[]
  /** 服务器已有附件。 */
  remoteFiles: FileUploadRemoteFile[]
  /** 渲染顺序的完整列表：远程在前、本地在后。 */
  allFiles: FileUploadFile[]
  /** 有内容正悬停在投放区上方。 */
  dragging: boolean
  disabled: boolean
  invalid: boolean
  readOnly: boolean
  required: boolean
  /** 没有任何文件。清空按钮据此写 data-empty，空列表据此显示占位。 */
  empty: boolean
  /** 生效的数量上限（已按默认值与非法值归一）。 */
  maxFiles: number
  /** 合上作者覆盖后的文案。 */
  translations: FileUploadTranslations
  /**
   * 文件在列表里的稳定标识：本地文件取机器发的内部 id，远程附件取 `remote:<id>`。
   * 同名同大小的两份本地文件标识不同；列表增删时据此认出哪一行还是那一行。
   */
  fileKey: (file: FileUploadFile) => string
  /**
   * 文件可打开的地址：远程附件的 url 经安全判定（只放行 http、https、mailto、tel 与相对地址）后的结果；
   * 本地文件、没有 url 或地址不安全时为 undefined，此时标准结构只铺纯文字的文件名。
   */
  fileHref: (file: FileUploadFile) => string | undefined
  /** 字节数格式化为可读形式，供作者渲染 item-size-text；远程附件未报大小时为空串。 */
  getFileSizeText: (file: FileUploadFile) => string
  /**
   * 该条目的传输快照：远程附件恒为 done；本地文件未配置 upload 时为 null，
   * 已配置而尚未开始传输时为 idle。
   */
  uploadOf: (file: FileUploadFile) => FileUploadSnapshot | null
  /** 手动开始传输（autoUpload 关闭时）、失败或取消后重试；不在列表中或传输中的文件调用无效。 */
  startUpload: (file: File) => void
  /** 取消这个文件的传输（在传或排队中），文件留在列表里、状态落 canceled；删除用 deleteFile。 */
  cancelUpload: (file: File) => void
  setFiles: (files: File[]) => void
  addFiles: (files: File[]) => void
  /** 本地文件按引用移除（传输中会中止），远程附件按 id 移除。 */
  deleteFile: (file: FileUploadFile) => void
  /** 清空整份列表（本地与远程一起）。 */
  clear: () => void
  openFilePicker: () => void
  getRootProps: () => T['element']
  getLabelProps: () => T['label']
  getDropzoneProps: () => T['element']
  getTriggerProps: () => T['button']
  getHiddenInputProps: () => T['input']
  getListProps: () => T['element']
  getItemProps: (props: FileUploadItemProps) => T['element']
  getItemNameProps: (props: FileUploadItemProps) => T['element']
  /**
   * 附件链接：落在文件名里、指向 fileHref 的 <a>。地址不安全时不写 href；target 取 linkTarget，_blank 时带
   * rel="noopener noreferrer"。只读时照常可聚焦、可打开；禁用时退出 Tab 序列、报 aria-disabled，点了不跳转。
   */
  getItemLinkProps: (props: FileUploadItemProps) => T['element']
  getItemSizeTextProps: (props: FileUploadItemProps) => T['element']
  getItemPreviewProps: (props: FileUploadItemProps) => T['element']
  /** 该条目的传输进度条，纯装饰；进度比例写在私有槽上供皮肤计算宽度。 */
  getItemProgressProps: (props: FileUploadItemProps) => T['element']
  getItemDeleteTriggerProps: (props: FileUploadItemProps) => T['button']
  getClearTriggerProps: () => T['button']
}
