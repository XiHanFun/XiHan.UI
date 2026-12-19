/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { NormalizeProps, PressHandlers, PropTypes, Service } from '@xihan-ui/core'
import type { FileUploadApi, FileUploadFile, FileUploadPressedKey, FileUploadSchema, FileUploadSnapshot } from './file-upload.types'
import { contains, dataAttr, isHTMLElement, VISUALLY_HIDDEN_STYLE } from '@xihan-ui/core'
import { toSafeLinkHref } from '@xihan-ui/core/url'
import { FILE_UPLOAD_EN_US } from '../locale/en-US'
import { disabledByFieldset } from '../shared/dom/fieldset-disabled'
import { keyedPressProps } from '../shared/press'
import { resolveTranslations } from '../shared/translations'
import { fileUploadAnatomy, fileUploadHiddenInputId, fileUploadListId, fileUploadProgressId } from './file-upload.anatomy'
import { acceptAttr, fileUploadFileKey, fileUploadPressKey, formatFileSize, normalizeMaxFiles } from './file-upload.machine'

const parts = fileUploadAnatomy.build()

/** 投放区内自带行为的节点。隐藏输入的 click 会冒上来，不拦下会闭成死循环。 */
const INTERACTIVE_SELECTOR = [
  parts.trigger.selector,
  parts['item-delete-trigger'].selector,
  parts['clear-trigger'].selector,
  parts['hidden-input'].selector,
].join(',')

/** 取 DataTransfer 里的文件，类数组摊成真数组。 */
function filesFromTransfer(transfer: DataTransfer | null): File[] {
  return transfer ? Array.from(transfer.files ?? []) : []
}

/** 把文件上传的状态机投影成 api：根、标题、投放区、选择钮、隐藏输入、列表与条目各部件的属性与处理器，以及命令式方法。 */
export function connectFileUpload<T extends PropTypes>(
  service: Service<FileUploadSchema>,
  normalize: NormalizeProps<T>,
): FileUploadApi<T> {
  const { state, context, prop, send, scope } = service
  const acceptedFiles = context.get('acceptedFiles')
  const remoteFiles = context.get('remoteFiles')
  const uploads = context.get('uploads')
  const hasUploader = !!prop('upload')
  /** 远程附件没有本地字节，靠 id 立身份。 */
  const isRemote = (file: FileUploadFile): file is Exclude<FileUploadFile, File> => !(file instanceof File)
  const dragging = state.get() === 'dragging'
  const disabled = !!prop('disabled')
  // 只因原生 fieldset 而禁用时，里面的原生控件已由浏览器停用，不另写 disabled
  const nativeDisabled = disabled && !disabledByFieldset(prop)
  const invalid = !!prop('invalid')
  const readOnly = !!prop('readOnly')
  const required = !!prop('required')
  // 只读与禁用一样改不动列表，只是不置灰、不退出 Tab 序列
  const editable = !disabled && !readOnly
  const droppable = prop('droppable') ?? true
  const canDrop = droppable && editable
  const canPaste = (prop('allowPaste') ?? true) && editable
  const maxFiles = normalizeMaxFiles(prop('maxFiles'))
  const empty = acceptedFiles.length === 0 && remoteFiles.length === 0
  const ids = scope.ids('file-upload', 'label', 'dropzone')
  const hiddenInputId = fileUploadHiddenInputId(scope)

  // 按压通道：三种按钮各自合成一份跟踪器，真源是机器 context 里「正被按住的那一个」；
  // Space / Enter 与触屏按住投影 data-pressed，指针按住由 :active 表出，皮肤两者同一档。
  // 投放区是作者的整块内容，按下回执由拖入态给出，不进这一路
  const pressed = context.get('pressed')
  const press = (key: FileUploadPressedKey): PressHandlers & { 'data-pressed': '' | undefined } => keyedPressProps({
    pressed: pressed === key,
    isPressed: () => context.get('pressed') === key,
    start: () => send({ type: 'PRESS.START', key }),
    end: () => send({ type: 'PRESS.END', key }),
  })

  /** 本节点当下是不是正持有焦点（含它的后代）；删掉它之前据此决定焦点去处。 */
  const holdsFocus = (el: HTMLElement): boolean => {
    const active = el.ownerDocument.activeElement
    return contains(el, active)
  }

  /**
   * 删掉某一条之后焦点落哪。焦点丢到 body 是 APG 在「Persistence of focus」里点名的
   * 失败态，删列表项正是它举的例子，所以必须显式安排。
   *
   * 落点取恒在的投放区，而不是相邻那一条。相邻那条只能按删除前的 DOM 位置取，
   * 而删完列表会上移：删第 i 条时手里攥着的是第 i+1 个节点，删完之后第 i+1 个位子
   * 恰好空出来——Vue 卸载它、WC 释放并隐藏它，焦点当场又丢了。
   * 要按「删完之后谁占了这个位子」取，就得有一个更新后的钩子，connect 这一层没有。
   *
   * 也不取 clear-trigger：它是收尾动作钮，删完一条焦点落回投放区更顺手。
   */
  const focusAfterDelete = (from: HTMLElement): HTMLElement | null => {
    const root = from.closest<HTMLElement>(parts.root.selector)
    return root?.querySelector<HTMLElement>(parts.dropzone.selector) ?? null
  }

  const label = resolveTranslations(FILE_UPLOAD_EN_US, prop('translations'))

  /** 远程附件的 url 经安全判定后的地址；本地文件没有可打开的地址。 */
  const fileHref = (file: FileUploadFile): string | undefined => (isRemote(file) ? toSafeLinkHref(file.url) : undefined)

  /** 判断点击是否落在区内自带行为的节点上。只在事件回调里调用，渲染期不得调用。 */
  const fromInteractivePart = (target: EventTarget | null): boolean =>
    isHTMLElement(target) && target.closest(INTERACTIVE_SELECTOR) != null

  /** 本地文件的传输快照；远程附件恒 done。 */
  const uploadOf = (file: FileUploadFile): FileUploadSnapshot | null => {
    // 远程附件已在服务端，恒视作传完
    if (isRemote(file))
      return { status: 'done', progress: 100, url: file.url }
    // 没配 upload：本地文件不走传输，没有快照
    if (!hasUploader)
      return null
    // 快照按内部 id 记；还没进过传输引擎的就是 idle
    const ids2 = service.refs.get('fileIds')
    const id = ids2.get(file)
    return (id ? uploads[id] : undefined) ?? { status: 'idle', progress: 0 }
  }

  return {
    acceptedFiles,
    remoteFiles,
    allFiles: [...remoteFiles, ...acceptedFiles],
    uploadOf,
    startUpload: file => send({ type: 'UPLOAD.START', file }),
    cancelUpload: file => send({ type: 'UPLOAD.CANCEL', file }),
    dragging,
    disabled,
    invalid,
    readOnly,
    required,
    empty,
    maxFiles,
    translations: label,
    fileKey: file => (isRemote(file) ? `remote:${file.id}` : fileUploadFileKey(service.refs, file)),
    fileHref,
    getFileSizeText: file => (isRemote(file) ? (file.size == null ? '' : formatFileSize(file.size)) : formatFileSize(file.size)),
    setFiles: files => send({ type: 'FILES.SET', files }),
    addFiles: files => send({ type: 'FILES.ADD', files }),
    deleteFile: file => (isRemote(file) ? send({ type: 'REMOTE.DELETE', id: file.id }) : send({ type: 'FILE.DELETE', file })),
    clear: () => send({ type: 'FILES.CLEAR' }),
    openFilePicker: () => send({ type: 'PICKER.OPEN' }),

    getRootProps: () => normalize.element({
      ...parts.root.attrs,
      'data-size': prop('size'),
      'data-dragging': dataAttr(dragging),
      'data-disabled': dataAttr(disabled),
      'data-invalid': dataAttr(invalid),
      'data-readonly': dataAttr(readOnly),
      'data-required': dataAttr(required),
      'data-empty': dataAttr(empty),
      // 粘贴冒泡到这里：焦点在投放区、选择钮或删除钮上时 Ctrl / Cmd+V 都收得到。
      // 剪贴板里没有文件时不拦截，文字照常粘贴
      'onPaste': (event: ClipboardEvent) => {
        // 禁用、只读或关了 allowPaste：不接管粘贴
        if (!canPaste)
          return
        const files = filesFromTransfer(event.clipboardData)
        if (!files.length)
          return
        event.preventDefault()
        send({ type: 'PASTE', files })
      },
    }),

    getLabelProps: () => normalize.label({
      ...parts.label.attrs,
      // for 指向隐藏输入，此部件必须是真的 <label>，别的标签点不动
      'id': ids.label,
      'for': hiddenInputId,
      'data-disabled': dataAttr(disabled),
      'data-required': dataAttr(required),
      // 原生激活会点中隐藏输入、当场弹出选择框：拦下，只把焦点交给投放区，没写投放区时交给选择钮；禁用时谁都不给
      'onClick': (event: MouseEvent) => {
        event.preventDefault()
        if (disabled)
          return
        const root = isHTMLElement(event.currentTarget) ? event.currentTarget.closest<HTMLElement>(parts.root.selector) : null
        const entry = root?.querySelector<HTMLElement>(parts.dropzone.selector) ?? root?.querySelector<HTMLElement>(parts.trigger.selector)
        entry?.focus()
      },
    }),

    /** 投放区兼作打开选择框的按钮，故报 role=button；trigger 宜放在投放区之外。 */
    getDropzoneProps: () => normalize.element({
      ...parts.dropzone.attrs,
      'id': ids.dropzone,
      'role': 'button',
      // 名字是字段标题再接上投放区自己看得见的说明：说明整句落在名字里（WCAG 2.5.3），读屏也知道是哪个字段。
      // 没渲染 label 时只引投放区自己。不另给 aria-label：labelledby 引到自己时
      // 取的是自己的 aria-label 而不是内容，兜底文案会把说明挤出名字
      'aria-labelledby': prop('labelled') ? `${ids.label} ${ids.dropzone}` : ids.dropzone,
      'aria-label': prop('labelled') ? undefined : prop('ariaLabel'),
      // div 上原生 disabled 不生效，显式写 aria-disabled 并退出 Tab 序列；只读也报按不动，但留在 Tab 序列里
      'aria-disabled': editable ? 'false' : 'true',
      // aria-invalid 是全局属性，role=button 也收；按钮不收 aria-required，必填只落 data-required
      'aria-invalid': invalid ? 'true' : 'false',
      'tabindex': disabled ? -1 : 0,
      'data-dragging': dataAttr(dragging),
      'data-disabled': dataAttr(disabled),
      'data-invalid': dataAttr(invalid),
      'data-readonly': dataAttr(readOnly),
      // 点投放区打开选择框；只读与禁用不响应，点在区内自带行为的节点（如删除钮）上时也不打开
      'onClick': (event: MouseEvent) => {
        if (!editable)
          return
        if (fromInteractivePart(event.target))
          return
        send({ type: 'PICKER.OPEN' })
      },
      // Enter 与空格打开选择框；只读与禁用不响应
      'onKeyDown': (event: KeyboardEvent) => {
        if (!editable)
          return
        if (event.key !== 'Enter' && event.key !== ' ')
          return
        // div 不会被浏览器合成点击，且空格会滚动页面，两者都要自己接管
        event.preventDefault()
        send({ type: 'PICKER.OPEN' })
      },
      // 拖着文件悬在投放区上：进入拖入态
      'onDragOver': (event: DragEvent) => {
        if (!canDrop)
          return
        // 不拦下默认行为浏览器不会派 drop
        event.preventDefault()
        send({ type: 'DRAG.OVER' })
      },
      // 拖离投放区：回到静息态
      'onDragLeave': (event: DragEvent) => {
        if (!canDrop)
          return
        // 子节点之间移动同样会派 dragleave，判据是去处还在不在区内
        if (contains(event.currentTarget as HTMLElement, event.relatedTarget as Node | null))
          return
        send({ type: 'DRAG.LEAVE' })
      },
      // 在投放区松手：把拖来的文件交给机器收下
      'onDrop': (event: DragEvent) => {
        if (!canDrop)
          return
        // 不拦下浏览器会直接打开该文件并顶掉当前页
        event.preventDefault()
        send({ type: 'DROP', files: filesFromTransfer(event.dataTransfer) })
      },
    }),

    // 单体控件用原生 disabled；编程调用由机器上的 canChange 守卫兜底
    // 定尺的独立动作按钮：盒型、四态面与 0.97 按压由 Action Control 家族按 text 档 outline 给出
    getTriggerProps: () => normalize.button({
      ...parts.trigger.attrs,
      'type': 'button',
      'disabled': nativeDisabled || undefined,
      // 只读时按不动却仍可聚焦：不用原生 disabled，报 aria-disabled，禁用面照画
      'aria-disabled': readOnly && !disabled ? 'true' : undefined,
      'data-disabled': dataAttr(!editable),
      'data-readonly': dataAttr(readOnly),
      'data-xh-action-control': '',
      'data-xh-action-profile': 'text',
      'data-xh-action-display': 'always',
      // 选择文件钮随尺寸档；清空钮（独立动作钮）与逐条删除钮不随档
      'data-xh-action-size': prop('size') ?? 'md',
      'data-xh-action-variant': 'outline',
      // 打开系统文件框后窗口失焦，跟踪器的 onBlur 随即撤下按压面
      ...press('trigger'),
      'onClick': () => send({ type: 'PICKER.OPEN' }),
    }),

    getHiddenInputProps: () => normalize.input({
      ...parts['hidden-input'].attrs,
      'data-xh-visually-hidden': '',
      // id 是机器打开选择框时找回本节点的依据
      'id': hiddenInputId,
      'type': 'file',
      // name 缺省即不产出该属性，此时不参与表单提交
      'name': prop('name'),
      'accept': acceptAttr(prop('accept')),
      // 是否多选由数量上限决定
      'multiple': maxFiles > 1 || undefined,
      // 不是标准布尔属性：按 DOM 口径写空串表示在场。写布尔 true 的话 React 不认这个属性名，会丢掉它
      'webkitdirectory': prop('directory') ? '' : undefined,
      'capture': prop('capture'),
      'disabled': nativeDisabled || undefined,
      // 只在列表为空时带：选完文件输入就被清空，恒带会把已经选了文件的表单也拦下
      'required': (required && empty) || undefined,
      // 隐藏输入不占 Tab 位，键盘入口是投放区与 trigger
      'tabindex': -1,
      // 名字与投放区同源：它是原生表单控件，没有名字会被判为未标注
      'aria-labelledby': prop('labelled') ? `${ids.label} ${ids.dropzone}` : ids.dropzone,
      'style': VISUALLY_HIDDEN_STYLE,
      'onClick': (event: MouseEvent) => {
        // 打开选择框调的就是本节点 click()，冒到投放区会被当成再次打开
        event.stopPropagation()
      },
      // 系统文件框选完：把选中的文件交给机器收下
      'onChange': (event: Event) => {
        const el = event.currentTarget as HTMLInputElement
        send({ type: 'FILES.ADD', files: Array.from(el.files ?? []) })
        // 拨回空串：不清掉的话再选同一个文件，浏览器认为"值没变"，change 不会再来一次。
        // 先比一次是因为空值再赋空值毫无意义，而文件输入的 value 只接受空串
        if (el.value !== '')
          el.value = ''
      },
    }),

    getListProps: () => normalize.element({
      ...parts.list.attrs,
      // 机器接列表动效时按它找回列表
      'id': fileUploadListId(scope),
      // 报列表语义，读屏据此播报项数
      'role': 'list',
      'data-empty': dataAttr(empty),
      'data-disabled': dataAttr(disabled),
      // 列表动效接上之前的这一帧（含服务端渲染）里的条目都属于首帧，不播进场
      'data-instant': dataAttr(!context.get('listTracked')),
    }),

    // 文件名与字节数照原样挂成属性：一致性套件只比得了属性，
    // 文本由适配器填（Vue 走插槽兜底、WC 写 textContent），属性是"这一行绑的是哪个文件"的凭据
    getItemProps: ({ file }) => normalize.element({
      ...parts.item.attrs,
      'role': 'listitem',
      'data-file-name': file.name,
      // 远程附件可以没报大小，那就不写这个属性
      'data-file-size': isRemote(file) ? (file.size == null ? undefined : String(file.size)) : String(file.size),
      'data-remote': dataAttr(isRemote(file)),
      // 传输快照落成属性供皮肤与选择器用；纯选择器（无 upload）不输出
      'data-state': uploadOf(file)?.status,
      'data-disabled': dataAttr(disabled),
    }),

    getItemNameProps: ({ file }) => normalize.element({
      ...parts['item-name'].attrs,
      // 长文件名会被收成省略号，title 提供全名
      'title': file.name,
      'data-disabled': dataAttr(disabled),
    }),

    getItemLinkProps: ({ file }) => {
      const target = prop('linkTarget')
      return normalize.element({
        ...parts['item-link'].attrs,
        'href': fileHref(file),
        'target': target,
        // 新窗口打开时切断 opener 并不带来源页，防被打开的页反向改写本页
        'rel': target === '_blank' ? 'noopener noreferrer' : undefined,
        // 只读照常可聚焦、可打开；禁用时退出 Tab 序列，点了也不跳转
        'tabindex': disabled ? -1 : undefined,
        'aria-disabled': disabled ? 'true' : undefined,
        'data-disabled': dataAttr(disabled),
        // 禁用时拦下链接的默认跳转
        'onClick': (event: MouseEvent) => {
          if (disabled)
            event.preventDefault()
        },
      })
    },

    getItemSizeTextProps: ({ file }) => normalize.element({
      ...parts['item-size-text'].attrs,
      'data-file-size': isRemote(file) ? (file.size == null ? undefined : String(file.size)) : String(file.size),
      'data-disabled': dataAttr(disabled),
    }),

    getItemPreviewProps: ({ file }) => normalize.element({
      ...parts['item-preview'].attrs,
      'data-xh-glyph': '',
      // 纯装饰，对读屏隐藏
      'aria-hidden': true,
      // 系统给不出 MIME 时写 unknown，留空串会让未知类型与属性没写在选择器里分不开
      'data-file-type': (isRemote(file) ? file.type ?? '' : file.type) || 'unknown',
      'data-disabled': dataAttr(disabled),
    }),

    // 传输进度：比例走私有槽给皮肤算宽度，相位与条目同源
    getItemProgressProps: ({ file }) => {
      const upload = uploadOf(file)
      // 本地文件的内部 id；远程附件恒为传完，不画进度
      const key = isRemote(file) ? undefined : fileUploadFileKey(service.refs, file)
      // 传输中露面；传完先走满再淡出，淡出播完（机器报落定）才藏起
      const shown = upload?.status === 'uploading'
        || (upload?.status === 'done' && key != null && !context.get('settledProgress')[key])
      return normalize.element({
        ...parts['item-progress'].attrs,
        // 机器等传完后的淡出播完时按它找回这条进度条
        'id': key == null ? undefined : fileUploadProgressId(scope, key),
        // 进度已经由条目的 data-state 与文件名一起念出来，条子本身不必再念一遍
        'aria-hidden': true,
        'data-state': upload?.status,
        'data-disabled': dataAttr(disabled),
        'hidden': !shown || undefined,
        'style': {
          '--xh-_file-upload-progress': String(Math.min(1, Math.max(0, (upload?.progress ?? 0) / 100))),
        },
      })
    },

    getItemDeleteTriggerProps: ({ file }) => normalize.button({
      ...parts['item-delete-trigger'].attrs,
      'data-xh-glyph': '',
      'type': 'button',
      // 名字带上文件名，否则多条删除按钮的可访问名完全相同
      'aria-label': label.deleteItem(file),
      'disabled': nativeDisabled || undefined,
      'aria-disabled': readOnly && !disabled ? 'true' : undefined,
      'data-disabled': dataAttr(!editable),
      'data-readonly': dataAttr(readOnly),
      // 一行里的小图标钮：Action Control icon 档 ghost，xs 视觉盒
      'data-xh-action-control': '',
      'data-xh-action-profile': 'icon',
      'data-xh-action-display': 'always',
      'data-xh-action-size': 'xs',
      'data-xh-action-variant': 'ghost',
      // Enter 在 keydown 即删掉这一条，按钮随文件离开列表后由机器松开
      ...press(fileUploadPressKey(service.refs, file)),
      // 删除这一条：远程附件按 id 删，本地文件按引用删；删之前焦点就在本钮上时，删完把焦点交给投放区
      'onClick': (event: MouseEvent) => {
        if (!editable)
          return
        const el = event.currentTarget as HTMLElement
        // 判据是本节点当下正持有焦点：删完按钮就没了，焦点会掉到 body 上。
        // 落点必须在送事件之前算好——那之后这棵子树可能已经离开文档，再也 closest 不到 root
        const restore = holdsFocus(el) ? focusAfterDelete(el) : null
        // 远程附件走 REMOTE.DELETE，本地文件走 FILE.DELETE
        if (isRemote(file))
          send({ type: 'REMOTE.DELETE', id: file.id })
        else send({ type: 'FILE.DELETE', file })
        restore?.focus()
      },
    }),

    getClearTriggerProps: () => normalize.button({
      ...parts['clear-trigger'].attrs,
      'data-xh-glyph': '',
      'type': 'button',
      'aria-label': label.clearTrigger,
      // 空列表时按钮照常在位、可聚焦，只打 data-empty 由皮肤压淡；点击是空操作
      'disabled': nativeDisabled || undefined,
      'aria-disabled': readOnly && !disabled ? 'true' : undefined,
      'data-disabled': dataAttr(!editable),
      'data-readonly': dataAttr(readOnly),
      'data-empty': dataAttr(empty),
      // 收尾动作画成不带底的文字钮：Action Control text 档 ghost，比「选择文件」小一档
      'data-xh-action-control': '',
      'data-xh-action-profile': 'text',
      'data-xh-action-display': 'always',
      'data-xh-action-size': 'sm',
      'data-xh-action-variant': 'ghost',
      // 空列表时按钮照常在位、可按（激活是空操作），按压面也照常
      ...press('clear'),
      // 清空整份列表；列表本来不空时才通知 onClear
      'onClick': () => {
        if (!editable)
          return
        send({ type: 'FILES.CLEAR' })
        // 列表本来就空时激活是空操作，不报清空
        if (!empty)
          prop('onClear')?.()
      },
    }),
  }
}
