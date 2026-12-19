/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ActionFn, ContextFacade, PropFn } from '@xihan-ui/core'
import type {
  FileUploadFile,
  FileUploadPressedKey,
  FileUploadRejectCode,
  FileUploadRejection,
  FileUploadRemoteFile,
  FileUploadSchema,
  FileUploadSnapshot,
  FileUploadValidateContext,
  FileUploadValidationResult,
} from './file-upload.types'
import { resetDeclaredValue, setup, trackListMotion } from '@xihan-ui/core'
import { sameArray } from '../shared/collection/array'
import { waitForTransition } from '../shared/dom/part-presence'
import { fileUploadHiddenInputId, fileUploadListId, fileUploadProgressId } from './file-upload.anatomy'

/**
 * 列表动效认的条目：只认接线之后的部件。条目位可以多于文件（Vue 的下标条目、Web Components 作者写的一池位子），
 * 空出来的位子撤掉部件属性、只剩空壳，不算条目；收下文件后接线才算。
 */
const FILE_UPLOAD_ITEM_SELECTOR = '[data-scope="file-upload"][data-part="item"]'

const { createMachine } = setup<FileUploadSchema>()

/** 默认只收一个：与原生 `<input type="file">` 不写 multiple 时一致。 */
export const FILE_UPLOAD_MAX_FILES = 1

/** accept 归一成小写、去空的 token 列表，整串与数组两种写法在此合流。 */
export function normalizeAccept(accept: string | string[] | undefined): string[] {
  // 没声明 accept：不限制类型
  if (accept == null)
    return []
  const raw = Array.isArray(accept) ? accept : accept.split(',')
  return raw.map(token => token.trim().toLowerCase()).filter(token => token !== '')
}

/** accept 的 DOM 属性形态。不声明即不产出该属性；空串会被某些浏览器当成什么都不收。 */
export function acceptAttr(accept: string | string[] | undefined): string | undefined {
  const tokens = normalizeAccept(accept)
  return tokens.length ? tokens.join(',') : undefined
}

/**
 * 判定文件是否匹配 accept，认三种写法：扩展名（系统给不出 MIME 时只能靠它）、
 * `image/*` 通配、精确 MIME。未声明 accept 即全收。
 */
export function acceptsFile(file: File, accept?: string | string[]): boolean {
  const tokens = normalizeAccept(accept)
  if (!tokens.length)
    return true
  const name = file.name.toLowerCase()
  const type = file.type.toLowerCase()
  return tokens.some((token) => {
    // 星号是全收的显式写法，不走下面的前缀比
    if (token === '*' || token === '*/*')
      return true
    if (token.startsWith('.'))
      return name.endsWith(token)
    // 类型未知（空串）时不认通配，否则所有未知类型都会被放进来
    if (token.endsWith('/*'))
      return type !== '' && type.startsWith(token.slice(0, -1))
    return type !== '' && type === token
  })
}

/** 数量上限归一：没给退回默认 1，非正数与非整数一律按默认处理，Infinity 原样保留（不限）。 */
export function normalizeMaxFiles(max: number | undefined): number {
  if (max == null)
    return FILE_UPLOAD_MAX_FILES
  if (max === Number.POSITIVE_INFINITY)
    return max
  if (!Number.isFinite(max) || max < 1)
    return FILE_UPLOAD_MAX_FILES
  return Math.floor(max)
}

export interface FileValidationOptions {
  accept?: string | string[]
  maxFiles?: number
  maxFileSize?: number
  minFileSize?: number
  /** 列表里已经有几个：数量上限按"已有 + 本批已收下"一起算。 */
  existingCount?: number
  /** 作者的准入判定：类型与大小通过之后逐个调用，返回拒绝码即拒收。 */
  validate?: (file: File, context: FileUploadValidateContext) => string | string[] | null | undefined
  /** 列表里已有的本地文件，原样交给 validate。 */
  acceptedFiles?: readonly File[]
}

/** 作者 validate 的返回值摊成拒绝码列表：空串、null、undefined 与空数组都是放行。 */
function customCodes(result: string | string[] | null | undefined): string[] {
  if (result == null)
    return []
  return (Array.isArray(result) ? result : [result]).filter(code => typeof code === 'string' && code !== '')
}

/** 同时在传的上限归一：没给、非正数、非有限数都按不限。 */
export function normalizeMaxConcurrentUploads(max: number | undefined): number {
  return max != null && Number.isFinite(max) && max >= 1 ? Math.floor(max) : Number.POSITIVE_INFINITY
}

/**
 * 一批文件的准入判定。纯函数，不碰 DOM 也不看机器状态（作者的 validate 由调用方交进来）。
 * 先判类型与大小，都过了再问作者的 validate；数量上限只作用于本来能收下的文件：
 * 类型、大小或作者判定已出局的不占名额、也不再报一次数量超限。
 */
export function validateFiles(
  files: readonly File[],
  options: FileValidationOptions = {},
): FileUploadValidationResult {
  const maxFiles = normalizeMaxFiles(options.maxFiles)
  const maxSize = options.maxFileSize ?? Number.POSITIVE_INFINITY
  const minSize = options.minFileSize ?? 0
  const accepted: File[] = []
  const rejected: FileUploadRejection[] = []
  let taken = Math.max(options.existingCount ?? 0, 0)

  // 逐个判准入：类型、大小、作者的 validate、数量名额依次检查，任何一项不过就记下拒绝原因
  for (const file of files) {
    const reasons: FileUploadRejectCode[] = []
    // 类型、大小上限、大小下限三项各自判断，一个文件可以同时命中多条
    if (!acceptsFile(file, options.accept))
      reasons.push('type')
    if (file.size > maxSize)
      reasons.push('size-too-large')
    if (file.size < minSize)
      reasons.push('size-too-small')
    // 前三项都过了才问作者的 validate
    if (!reasons.length && options.validate)
      reasons.push(...customCodes(options.validate(file, { files, acceptedFiles: options.acceptedFiles ?? [] })))
    // 名额已满：前面都过了的文件才占名额，所以超限只报给本来能收下的
    if (!reasons.length && taken >= maxFiles)
      reasons.push('too-many-files')

    // 有拒绝原因：登记为被拒，不占名额
    if (reasons.length) {
      rejected.push({ file, reasons })
      continue
    }
    accepted.push(file)
    taken++
  }
  return { accepted, rejected }
}

const FILE_SIZE_UNITS = ['B', 'KB', 'MB', 'GB', 'TB', 'PB'] as const

/**
 * 字节数格式化（1024 进制）。不足 1KB 按整字节，往上保留一位小数并抹掉末尾 .0。
 * 非法值与负数一律读成 0。
 */
export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0)
    return '0 B'
  if (bytes < 1024)
    return `${Math.round(bytes)} B`

  let value = bytes
  let unit = 0
  // 每满 1024 进一档，到最大单位为止
  while (unit < FILE_SIZE_UNITS.length - 1 && value >= 1024) {
    value /= 1024
    unit++
  }
  let rounded = Math.round(value * 10) / 10
  // 四舍五入后可能顶到下一档（1023.999… KB → 1024 KB），再进一位
  if (rounded >= 1024 && unit < FILE_SIZE_UNITS.length - 1) {
    rounded = Math.round((value / 1024) * 10) / 10
    unit++
  }
  return `${rounded} ${FILE_SIZE_UNITS[unit]}`
}

/**
 * 按元素比。受控时 cell 每次读都拷成新数组，用 Object.is 会让版本号空转、
 * 并把没变的列表判成变了导致 onFilesChange 重复发。元素本身按引用比。
 */
export function sameFiles(a: readonly File[], b: readonly File[] | undefined): boolean {
  return sameArray(a, b)
}

/**
 * 收一批文件：先过校验，收下的接在 base 后面，被拒的连同原因上报。
 * 两条回调各发各的、都发。一个都没收下时不写 context。
 */
function intake(
  context: ContextFacade<FileUploadSchema>,
  prop: PropFn<FileUploadSchema>,
  incoming: readonly File[],
  base: readonly File[],
): void {
  const { accepted, rejected } = validateFiles(incoming, {
    accept: prop('accept'),
    maxFiles: prop('maxFiles'),
    maxFileSize: prop('maxFileSize'),
    minFileSize: prop('minFileSize'),
    // 名额是全列表共享的：服务器已有附件占掉的名额本批不能再用
    existingCount: base.length + context.get('remoteFiles').length,
    validate: prop('validate'),
    acceptedFiles: base,
  })
  // 有收下的文件：接在 base 之后写回列表，并通知 onFileAccept
  if (accepted.length) {
    context.set('acceptedFiles', [...base, ...accepted])
    prop('onFileAccept')?.({ files: accepted })
  }
  // 有被拒的文件：连同拒绝原因通知 onFileReject
  if (rejected.length)
    prop('onFileReject')?.({ files: rejected })
}

type UploadActionParams = Parameters<ActionFn<FileUploadSchema>>[0]

/** 远程附件列表按元素比，语义同 sameFiles。 */
export function sameRemoteFiles(a: readonly FileUploadRemoteFile[], b: readonly FileUploadRemoteFile[] | undefined): boolean {
  return sameArray(a, b)
}

/**
 * 按压通道里删除钮的 key：本地文件用机器发的内部 id，远程附件用 remote: 前缀加它的 id；
 * connect 与机器（按住途中文件离开列表时松开）都按这一条算。
 */
export function fileUploadPressKey(refs: UploadActionParams['refs'], file: FileUploadFile): FileUploadPressedKey {
  return `item-delete:${file instanceof File ? fileKeyOf(refs, file) : `remote:${file.id}`}`
}

/** 本地文件的内部 id（没发过就发一个）：连接层按它给进度条写 id，机器等淡出时按同一个 id 找回。 */
export function fileUploadFileKey(refs: UploadActionParams['refs'], file: File): string {
  return fileKeyOf(refs, file)
}

/** 取（或发）文件的内部 id：文件对象是身份，同一个 File 恒拿同一个 id。 */
function fileKeyOf(refs: UploadActionParams['refs'], file: File): string {
  const ids = refs.get('fileIds')
  let id = ids.get(file)
  // 这个文件还没有 id：发一个新的并记下
  if (!id) {
    const seq = refs.get('fileSeq')
    seq.n += 1
    id = `file-${seq.n}`
    ids.set(file, id)
  }
  return id
}

/** 把一份补丁并进某个文件的传输快照；还没有快照时从 idle、进度 0 起算。 */
function patchUpload(context: ContextFacade<FileUploadSchema>, id: string, patch: Partial<FileUploadSnapshot>): void {
  const uploads = context.get('uploads')
  const current = uploads[id] ?? { status: 'idle' as const, progress: 0 }
  context.set('uploads', { ...uploads, [id]: { ...current, ...patch } })
}

/**
 * 传完且服务端给了标识的文件转成服务器已有附件：追加进 remoteFiles（已有同 id 的不重复追加），再从 files 移出。
 * remoteFiles 受控时写入只是发出变化意图：记下待转入，等宿主写回含这个 id 的列表时再移出（settleRemotePromotions）。
 */
function promoteToRemote(params: UploadActionParams, file: File, record: FileUploadRemoteFile): void {
  const { context, prop, refs } = params
  const remote = context.get('remoteFiles')
  // 已有同 id 的附件就不重复追加
  if (!remote.some(existing => existing.id === record.id))
    context.set('remoteFiles', [...remote, record])
  // remoteFiles 受控：先记下待转入，等宿主写回含这个 id 的列表后再从本地列表移出
  if (prop('remoteFiles') !== undefined) {
    refs.get('pendingRemote').set(record.id, file)
    return
  }
  // 非受控：直接把这个文件从本地列表移出
  context.set('acceptedFiles', context.get('acceptedFiles').filter(existing => existing !== file))
}

/**
 * 空出来的传输位按列表顺序补给排队的文件：在传的传完、失败或被取消后调用。
 * 只补 queued 的：idle（等作者开传）与 canceled（等作者重开）不自己动。
 */
function pumpQueue(params: UploadActionParams): void {
  const { context, refs } = params
  const uploads = context.get('uploads')
  // 按列表顺序找排队中的文件补开传输；位子仍满时 beginUpload 会让它继续排队
  for (const file of context.get('acceptedFiles')) {
    if (uploads[fileKeyOf(refs, file)]?.status === 'queued')
      beginUpload(params, file)
  }
}

/**
 * 给一个文件开传：置 uploading、调 upload 实现、把进度与成败写回快照。
 * 已在传、已传完、已失败与已取消的这里都不再动——失败与取消要走 UPLOAD.START 显式重开，
 * 否则每次列表变化都会把它们又拉起来。在传的数量到了上限就记 queued 排队，空出位子再补。
 */
function beginUpload(params: UploadActionParams, file: File): void {
  const { context, prop, refs } = params
  const upload = prop('upload')
  // 没配 upload：没有传输可开
  if (!upload)
    return
  const id = fileKeyOf(refs, file)
  const controllers = refs.get('uploadControllers')
  // 这个文件已有传输句柄：正在传
  if (controllers.has(id))
    return
  const status = context.get('uploads')[id]?.status
  // 在传、传完、失败与已取消的不自动重开
  if (status === 'uploading' || status === 'done' || status === 'error' || status === 'canceled')
    return
  // 在传的数量已到并发上限：记为排队，等有空位再补
  if (controllers.size >= normalizeMaxConcurrentUploads(prop('maxConcurrentUploads'))) {
    // 已经在排队的不重复写
    if (status !== 'queued')
      patchUpload(context, id, { status: 'queued', progress: 0 })
    return
  }

  const controller = new AbortController()
  controllers.set(id, controller)
  patchUpload(context, id, { status: 'uploading', progress: 0, url: undefined, error: undefined })

  // 上报进度：传输已被中止就忽略，进度夹在 0 到 100 之间
  const onProgress = (progress: number): void => {
    if (controller.signal.aborted)
      return
    const clamped = Number.isFinite(progress) ? Math.min(100, Math.max(0, progress)) : 0
    patchUpload(context, id, { progress: clamped })
  }

  // 只摘自己这一份：取消后立即重开会给同一个文件换上新的句柄，旧那一趟晚到的收尾不能把它摘掉
  const release = (): void => {
    if (controllers.get(id) === controller)
      controllers.delete(id)
  }
  // 异步调用作者的 upload：成功写 done、通知并补队列；失败写 error 并补队列；传输被中止后晚到的结果一律忽略
  Promise.resolve()
    .then(() => upload({ file, onProgress, signal: controller.signal }))
    .then((result) => {
      release()
      // 传输已被中止（取消或文件被移出）：晚到的结果丢弃
      if (controller.signal.aborted)
        return
      const url = result?.url ?? undefined
      const remoteId = typeof result?.id === 'string' && result.id !== '' ? result.id : undefined
      patchUpload(context, id, { status: 'done', progress: 100, url })
      prop('onUploadComplete')?.(remoteId === undefined ? { file, url } : { file, url, id: remoteId })
      // 服务端给了标识：把这个文件转成服务器已有附件
      if (remoteId !== undefined)
        promoteToRemote(params, file, { id: remoteId, name: file.name, size: file.size, type: file.type || undefined, url })
      pumpQueue(params)
    })
    .catch((error) => {
      release()
      // 传输已被中止：晚到的失败不记
      if (controller.signal.aborted)
        return
      patchUpload(context, id, { status: 'error', error })
      prop('onUploadError')?.({ file, error })
      pumpQueue(params)
    })
}

// 文件列表住在 context 的 cell 里而非 FSM 状态，cell 收口受控与非受控；
// 状态位只表达有东西悬在投放区上方。
export const fileUploadMachine = createMachine({
  name: 'file-upload',
  context: ({ prop, cell }) => ({
    acceptedFiles: cell<File[]>(() => {
      const controlled = prop('files')
      return {
        // 拷一份：宿主那个数组可能被就地 push
        value: controlled ? [...controlled] : undefined,
        defaultValue: prop('defaultFiles') ? [...prop('defaultFiles')!] : [],
        isEqual: sameFiles,
        onChange: files => prop('onFilesChange')?.({ files }),
      }
    }),
    remoteFiles: cell<FileUploadRemoteFile[]>(() => {
      const controlled = prop('remoteFiles')
      return {
        value: controlled ? [...controlled] : undefined,
        defaultValue: prop('defaultRemoteFiles') ? [...prop('defaultRemoteFiles')!] : [],
        isEqual: sameRemoteFiles,
        onChange: files => prop('onRemoteFilesChange')?.({ files }),
      }
    }),
    uploads: cell<Record<string, FileUploadSnapshot>>(() => ({ defaultValue: {} })),
    // 按压通道：被 Space / Enter 或触屏按住的那一个按钮（清空 / 选择 / 逐条删除），按 key 记
    pressed: cell<FileUploadPressedKey | null>(() => ({ defaultValue: null })),
    listTracked: cell<boolean>(() => ({ defaultValue: false })),
    settledProgress: cell<Record<string, true>>(() => ({ defaultValue: {} })),
  }),
  refs: () => ({
    fileIds: new WeakMap<File, string>(),
    fileSeq: { n: 0 },
    uploadControllers: new Map<string, AbortController>(),
    pendingRemote: new Map<string, File>(),
  }),
  initialState: () => 'idle',
  // 监听：列表变了对齐传输；受控的远程附件写回时结清待转入；禁用或按住的删除钮离场时松开按压
  watch: ({ track, prop, context, action }) => {
    // 列表变了要对齐传输：新收下的按 autoUpload 开传，移出的中止并清快照
    track([context.dep('acceptedFiles')], () => action(['syncUploads']))
    // 受控的 remoteFiles 写回了待转入的标识：把对应的文件从 files 移出
    track([context.dep('remoteFiles')], () => action(['settleRemotePromotions']))
    // 按住途中转入禁用，或按住的删除钮随文件一起离开列表（Enter 在 keydown 即删）：不会再来 keyup，按压面由机器自己收
    track([() => prop('disabled'), context.dep('acceptedFiles'), context.dep('remoteFiles')], () => action(['releaseWhenInert']))
  },
  // 传输的生命周期跟机器不跟状态位：拖拽切态不能打断在传的
  effects: ['trackUploads', 'trackListMotion', 'trackProgressExit'],
  // 增删改与打开选择框在任何状态下行为一致，挂根级
  on: {
    'FORM.RESET': { actions: ['resetToDefault'] },
    'FILES.SET': { guard: 'canChange', actions: ['setFiles'] },
    'FILES.ADD': { guard: 'canChange', actions: ['addFiles'] },
    'FILE.DELETE': { guard: 'canChange', actions: ['deleteFile'] },
    'FILES.CLEAR': { guard: 'canChange', actions: ['clearFiles'] },
    'PICKER.OPEN': { guard: 'canChange', actions: ['openFilePicker'] },
    // 开传与取消不改列表：只读照常，禁用才挡
    'UPLOAD.START': { guard: 'canTransfer', actions: ['startUpload'] },
    'UPLOAD.CANCEL': { guard: 'canTransfer', actions: ['cancelUpload'] },
    // 粘贴在两个状态下一样：不改悬停态
    'PASTE': { guard: 'canPaste', actions: ['addFiles'] },
    'REMOTE.DELETE': { guard: 'canChange', actions: ['deleteRemoteFile'] },
    // 按压通道：三种按钮都是原生 disabled，禁用时不派事件；程序化派发由 canChange 再守一次
    'PRESS.START': { guard: 'canChange', actions: ['startPress'] },
    'PRESS.END': { actions: ['endPress'] },
    'LIST.TRACKED': { actions: ['markListTracked'] },
    'PROGRESS.SETTLED': { actions: ['settleProgress'] },
  },
  states: {
    // 静息态：没有东西悬在投放区上。dragover 且允许投放就进拖入态；没经 dragover 直接 drop 也照收，不换态
    idle: {
      on: {
        'DRAG.OVER': { guard: 'canDrop', target: 'dragging' },
        // 未经 dragover 直接投放（合成事件、自动化）同样收下
        'DROP': { guard: 'canDrop', actions: ['addFiles'] },
      },
    },
    // 拖入态：有文件悬在投放区上。离开回静息；放下时无论收不收得下都回静息，悬停态才不会卡住
    dragging: {
      on: {
        // 不声明 dragover：声明成 target 会把状态位每帧重写一遍
        'DRAG.LEAVE': { target: 'idle' },
        // 无论收不收得下都回 idle，否则悬停态永不解除
        'DROP': [
          // 允许投放：回静息并收下文件
          { guard: 'canDrop', target: 'idle', actions: ['addFiles'] },
          // 不允许投放（禁用、只读或关了投放）：只回静息，不收
          { target: 'idle' },
        ],
      },
    },
  },
  implementations: {
    guards: {
      canChange: ({ prop }) => !prop('disabled') && !prop('readOnly'),
      canTransfer: ({ prop }) => !prop('disabled'),
      canDrop: ({ prop }) => !prop('disabled') && !prop('readOnly') && (prop('droppable') ?? true),
      canPaste: ({ prop }) => !prop('disabled') && !prop('readOnly') && (prop('allowPaste') ?? true),
    },
    actions: {
      resetToDefault: (params) => {
        resetDeclaredValue(params, 'acceptedFiles', 'files', 'defaultFiles')
        resetDeclaredValue(params, 'remoteFiles', 'remoteFiles', 'defaultRemoteFiles')
      },

      // 记下被按住的是哪个按钮
      startPress: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'PRESS.START')
          context.set('pressed', e.key)
      },
      // 只收自己那一下：另一个按钮的 keyup 不该把正按着的这个松开
      endPress: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'PRESS.END' && context.get('pressed') === e.key)
          context.set('pressed', null)
      },
      // 转入禁用一律松开；按住的删除钮所属文件不在列表里了（删掉、受控写回、重置）也松开
      releaseWhenInert: ({ context, prop, refs }) => {
        const pressed = context.get('pressed')
        // 没有按着任何按钮
        if (pressed == null)
          return
        if (prop('disabled')) {
          context.set('pressed', null)
          return
        }
        // 按住的不是删除钮：不用核对文件
        if (!pressed.startsWith('item-delete:'))
          return
        const files: FileUploadFile[] = [...context.get('remoteFiles'), ...context.get('acceptedFiles')]
        // 按住的删除钮所属文件已不在列表里：松开
        if (!files.some(file => fileUploadPressKey(refs, file) === pressed))
          context.set('pressed', null)
      },

      // 对齐传输与列表：移出的中止并清快照，在列的按 autoUpload 开传
      syncUploads: (params) => {
        const { context, prop, refs } = params
        const files = context.get('acceptedFiles')
        const present = new Set(files.map(file => fileKeyOf(refs, file)))
        const controllers = refs.get('uploadControllers')
        let freed = false
        // 列表里已经没有的文件：中止它的传输并释放句柄，空出的位子稍后补给排队的
        for (const [id, controller] of controllers) {
          if (!present.has(id)) {
            controller.abort()
            controllers.delete(id)
            freed = true
          }
        }
        const uploads = context.get('uploads')
        const kept: Record<string, FileUploadSnapshot> = {}
        let dropped = false
        for (const [id, snapshot] of Object.entries(uploads)) {
          // 传输快照只留列表里还在的文件
          if (present.has(id))
            kept[id] = snapshot
          else dropped = true
        }
        // 有被丢掉的快照才写回
        if (dropped)
          context.set('uploads', kept)
        const settled = context.get('settledProgress')
        // 已落定的进度条标记同样只留列表里还在的
        if (Object.keys(settled).some(id => !present.has(id)))
          context.set('settledProgress', Object.fromEntries(Object.keys(settled).filter(id => present.has(id)).map(id => [id, true as const])))
        // 自动上传（缺省开）：在列的文件都尝试开传，已在传或传完的 beginUpload 会自行跳过
        if (prop('autoUpload') ?? true) {
          for (const file of files)
            beginUpload(params, file)
        }
        // 删掉在传的文件空出了位子：补给排队的（autoUpload 关闭时经 startUpload 进队的也在这里补）
        if (freed)
          pumpQueue(params)
      },

      // 手动开传，或让失败、取消的文件重新开传
      startUpload: (params) => {
        const { context, event, refs } = params
        const e = event.current()
        if (e.type !== 'UPLOAD.START')
          return
        // 文件不在列表里：忽略
        if (!context.get('acceptedFiles').includes(e.file))
          return
        const id = fileKeyOf(refs, e.file)
        const status = context.get('uploads')[id]?.status
        // 已在传、传完或排着队的不重复开
        if (status === 'uploading' || status === 'done' || status === 'queued')
          return
        // 失败与取消的先归零再开：beginUpload 对这两种不自动重开
        if (status === 'error' || status === 'canceled')
          patchUpload(context, id, { status: 'idle', progress: 0, error: undefined })
        beginUpload(params, e.file)
      },

      // 取消但留下文件：中止在传的（或撤出排队），状态落 canceled 等作者重开；空出的位子补给排队的
      cancelUpload: (params) => {
        const { context, event, prop, refs } = params
        const e = event.current()
        if (e.type !== 'UPLOAD.CANCEL' || !context.get('acceptedFiles').includes(e.file))
          return
        const id = fileKeyOf(refs, e.file)
        const status = context.get('uploads')[id]?.status
        // 只有在传或排队的才能取消
        if (status !== 'uploading' && status !== 'queued')
          return
        const controllers = refs.get('uploadControllers')
        controllers.get(id)?.abort()
        controllers.delete(id)
        patchUpload(context, id, { status: 'canceled', progress: 0 })
        prop('onUploadCancel')?.({ file: e.file })
        pumpQueue(params)
      },

      // 待转入的文件：宿主写回的 remoteFiles 里有它的标识就从 files 移出；文件已经不在 files 里的不再等
      settleRemotePromotions: ({ context, refs }) => {
        const pending = refs.get('pendingRemote')
        // 没有待转入的文件
        if (pending.size === 0)
          return
        const ids = new Set(context.get('remoteFiles').map(file => file.id))
        const files = context.get('acceptedFiles')
        const leaving = new Set<File>()
        // 看每个待转入的文件：宿主写回了它的标识就让它离开本地列表
        for (const [remoteId, file] of pending) {
          // 文件已不在本地列表里：不再等
          if (!files.includes(file)) {
            pending.delete(remoteId)
            continue
          }
          // 宿主写回的 remoteFiles 里已有这个标识：可以从本地列表移出
          if (ids.has(remoteId)) {
            leaving.add(file)
            pending.delete(remoteId)
          }
        }
        // 有要移出的才写回
        if (leaving.size)
          context.set('acceptedFiles', files.filter(file => !leaving.has(file)))
      },

      // 按 id 删掉一个远程附件
      deleteRemoteFile: ({ context, event }) => {
        const e = event.current()
        if (e.type !== 'REMOTE.DELETE')
          return
        context.set('remoteFiles', context.get('remoteFiles').filter(file => file.id !== e.id))
      },

      // 整份替换列表（FILES.SET），走准入校验
      setFiles: ({ context, prop, event }) => {
        const e = event.current()
        if (e.type !== 'FILES.SET')
          return
        // 整份替换，数量从零开始算
        intake(context, prop, e.files, [])
      },
      // 追加文件（选择框、投放与粘贴共用），走准入校验
      addFiles: ({ context, prop, event }) => {
        const e = event.current()
        if (e.type !== 'FILES.ADD' && e.type !== 'DROP' && e.type !== 'PASTE')
          return
        // 只收一个时新文件替换旧的，与原生单文件输入一致
        const base = normalizeMaxFiles(prop('maxFiles')) === 1 ? [] : context.get('acceptedFiles')
        intake(context, prop, e.files, base)
      },
      // 删掉一个本地文件
      deleteFile: ({ context, event }) => {
        const e = event.current()
        if (e.type !== 'FILE.DELETE')
          return
        // 按引用剔除：同名同大小的两个 File 是两个不同的文件
        const next = context.get('acceptedFiles').filter(file => file !== e.file)
        context.set('acceptedFiles', next)
      },
      // 清空是对整个列表说的：本地与远程一起清
      clearFiles: ({ context }) => {
        context.set('acceptedFiles', [])
        context.set('remoteFiles', [])
      },
      // 打开选择框要调 input.click()，属 DOM 操作，connect 是纯函数故落在这里。
      openFilePicker: ({ scope }) => {
        scope.getRootNode().getElementById(fileUploadHiddenInputId(scope))?.click()
      },
      markListTracked: ({ context }) => context.set('listTracked', true),
      // 进度条淡出播完：记为落定，之后才真正藏起
      settleProgress: ({ context, event }) => {
        const e = event.current()
        // 这个文件已不在传输快照里：忽略
        if (e.type !== 'PROGRESS.SETTLED' || !context.get('uploads')[e.id])
          return
        context.set('settledProgress', { ...context.get('settledProgress'), [e.id]: true })
      },
    },
    effects: {
      // 挂载时对齐一遍（defaultFiles / 受控初值也要开传）；停机中止所有在传的
      trackUploads: (params) => {
        params.action(['syncUploads'])
        return () => {
          const controllers = params.refs.get('uploadControllers')
          // 停机：中止所有在传的传输并清空句柄
          for (const controller of controllers.values()) controller.abort()
          controllers.clear()
        }
      },
      /**
       * 文件的到达、离场与换位：首帧就在的直接呈现，新收下的播进场、同一批按到达顺序错开，
       * 删掉的在原处播完退场，其余条目滑到新位置。列表可能晚于机器才挂上（作者按有没有文件条件渲染），
       * 每次文件表变了都在宿主提交之后再找一次；换了一个列表节点就改盯新的，后来才挂上的列表里的条目
       * 都是这一会儿收下的，照常播进场。挂载那一帧就没有列表时首帧无可保护，直接报已接上。
       */
      trackListMotion: ({ scope, context, send, track, flush }) => {
        let disposed = false
        let mounted = false
        let list: Element | null = null
        let stop: (() => void) | undefined
        const attach = (): void => {
          flush(() => {
            queueMicrotask(() => {
              // 已停机：不再接线
              if (disposed)
                return
              const next = scope.getById(fileUploadListId(scope))
              const initial = !mounted
              mounted = true
              // 列表节点换了（首次挂上、重建或消失）：改盯新的节点
              if (next !== list) {
                stop?.()
                stop = undefined
                list = next
                // 有列表才接动效；挂载那一帧就在的条目直接呈现，之后挂上的按进场播
                if (list)
                  stop = trackListMotion(list, { item: FILE_UPLOAD_ITEM_SELECTOR, initial: initial ? 'instant' : 'arrive' })
              }
              // 第一次接上后通知机器，撤掉首帧保护
              if (!context.get('listTracked'))
                send({ type: 'LIST.TRACKED' })
            })
          })
        }
        attach()
        track([context.dep('acceptedFiles'), context.dep('remoteFiles')], attach)
        return () => {
          disposed = true
          stop?.()
        }
      },
      /**
       * 传完那一刻进度条不当场收起：先走满、再淡出，播完才藏起。每个刚传完的文件在宿主提交之后
       * 找到自己那条进度条，等它身上实际起播的淡出播完再报落定；没有可等的过渡（没渲染进度条、
       * 没有 DOM）即刻落定。
       */
      trackProgressExit: ({ scope, context, send, track, flush }) => {
        let disposed = false
        const waiting = new Map<string, () => void>()
        // 找出刚传完、进度条还没落定的文件，等进度条淡出播完再报落定；已离开列表的不再等
        const check = (): void => {
          // 已停机：不再检查
          if (disposed)
            return
          const uploads = context.get('uploads')
          const settled = context.get('settledProgress')
          for (const [id, snapshot] of Object.entries(uploads)) {
            // 没传完、已落定或已在等的跳过
            if (snapshot.status !== 'done' || settled[id] || waiting.has(id))
              continue
            waiting.set(id, () => {})
            flush(() => {
              // 已停机，或这个文件已不再等
              if (disposed || !waiting.has(id))
                return
              const node = scope.getById(fileUploadProgressId(scope, id))
              const cancel = waitForTransition(node, 'opacity', () => {
                waiting.delete(id)
                send({ type: 'PROGRESS.SETTLED', id })
              })
              // 没有可等的过渡时上面已同步落定，不再记
              if (waiting.has(id))
                waiting.set(id, cancel)
            })
          }
          // 离开列表的文件不再等
          for (const [id, cancel] of waiting) {
            if (!uploads[id]) {
              cancel()
              waiting.delete(id)
            }
          }
        }
        check()
        track([context.dep('uploads')], check)
        return () => {
          disposed = true
          // 停机：取消所有等待
          for (const cancel of waiting.values()) cancel()
          waiting.clear()
        }
      },
    },
  },
})
