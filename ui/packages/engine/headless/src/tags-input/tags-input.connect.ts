/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { NormalizeProps, PropTypes, Service } from '@xihan-ui/core'
import type { TagApi } from '../tag'
import type { TagsInputApi, TagsInputItemProps, TagsInputSchema } from './tags-input.types'
import { contains, dataAttr, hasCommandModifier, isComposingEvent, ITEM_VALUE_ATTR, mergeProps } from '@xihan-ui/core'
import { TAGS_INPUT_EN_US } from '../locale/en-US'
import { clearTriggerProps } from '../shared/dom/clear-trigger'
import { disabledByFieldset } from '../shared/dom/fieldset-disabled'
import { hiddenInputProps } from '../shared/dom/hidden-input'
import { pressHandlers } from '../shared/press'
import { resolveTranslations } from '../shared/translations'
import { connectStaticTag, tagVariantForControl } from '../tag'
import { tagsInputAnatomy, tagsInputEditInputId } from './tags-input.anatomy'
import { appendTags, editRejection, isAtMax, isOverflow, splitTags, TAGS_INPUT_DELIMITER, tagsDelimiter } from './tags-input.machine'

const parts = tagsInputAnatomy.build()

/**
 * 光标是不是贴着输入框最左端、且没有选区。
 * 取不到选区（个别输入类型不支持 selectionStart）时按在最左处理。
 */
function atInputStart(el: HTMLInputElement): boolean {
  const start = el.selectionStart
  const end = el.selectionEnd
  return (start == null || start === 0) && (end == null || end === 0)
}

/** 把标签输入框的机器状态投影成三端共用的 connect 接口：各部件属性、事件处理与派生量。 */
export function connectTagsInput<T extends PropTypes>(
  service: Service<TagsInputSchema>,
  normalize: NormalizeProps<T>,
): TagsInputApi<T> {
  const { context, prop, send, scope, state } = service
  const ids = scope.ids('tags-input', 'label', 'input')

  const value = context.get('value')
  const inputValue = context.get('inputValue')
  const count = value.length
  const disabled = !!prop('disabled')
  // 只因原生 fieldset 而禁用时，里面的原生控件已由浏览器停用，不另写 disabled
  const nativeDisabled = disabled && !disabledByFieldset(prop)
  const readOnly = !!prop('readOnly')
  const invalid = !!prop('invalid')
  const required = !!prop('required')
  // 形态默认落 outline：不写时 root 如实投影，皮肤不再依赖缺省档；标签的形态也从这个常量派
  const variant = prop('variant') ?? 'outline'
  const showCount = !!prop('showCount')
  const editable = !disabled && !readOnly
  const canEditTags = editable && !!prop('editable')
  // 断词用整组（任何一个都断），拼 hidden-input 用第一个
  const delimiters = prop('delimiter') ?? TAGS_INPUT_DELIMITER
  const joiner = tagsDelimiter(delimiters)
  const validate = prop('validate')
  const maxTags = prop('maxTags')
  const allowOverflow = !!prop('allowOverflow')
  const atMax = isAtMax(count, maxTags)
  const overflow = isOverflow(count, maxTags)
  const empty = count === 0
  // 清空能力缺省开着；与机器里 canClear / canPress 守卫同一口径，这里决定按钮露不露，那里挡住绕过 DOM 的调用
  const clearable = prop('clearable') !== false
  const canClear = clearable && editable && (count > 0 || inputValue !== '')
  // 清空按钮的按压通道：键盘 / 触屏按住期间的按压面，指针按住由 :active 表出，皮肤两者同一档
  const press = pressHandlers(service)

  const label = resolveTranslations(TAGS_INPUT_EN_US, prop('translations'))

  // 宿主整份换掉 value 时锚点可能悬空：读侧一律夹回集合内
  const anchor = context.get('focusedValue')
  const focusedValue = anchor != null && value.includes(anchor) ? anchor : null
  const highlightedValue = state.matches('navigating') ? focusedValue : null
  const editedValue = state.matches('editing') ? focusedValue : null

  /**
   * 事件那一刻现查本组件的主输入框。
   * 连接期不得调用：connect 在 Vue 的 render 期求值，此时 DOM 尚不存在。
   */
  const inputOf = (from: HTMLElement): HTMLInputElement | null => {
    const owner = from.closest<HTMLElement>(parts.root.selector) ?? from.closest<HTMLElement>(parts.control.selector)
    return owner?.querySelector<HTMLInputElement>(parts.input.selector) ?? null
  }

  /** 本节点当下是不是正持有焦点（含它的后代）；删掉它之前据此决定焦点去处。 */
  const holdsFocus = (el: HTMLElement): boolean => {
    const active = scope.getActiveElement()
    return !!active && contains(el, active)
  }

  /** 往左走一格；已经在第一个就停住，不回绕。 */
  const prevTag = (from: string | null): string | null => {
    // 没有标签：没处可走
    if (count === 0)
      return null
    // 光标还在输入框：往左走到最后一个标签
    if (from == null)
      return value[count - 1]!
    const index = value.indexOf(from)
    return index > 0 ? value[index - 1]! : value[0]!
  }

  /** 往右走一格；走出末尾即返回 null，光标交回输入框。 */
  const nextTag = (from: string | null): string | null => {
    // 光标已在输入框里：没有再往右的标签
    if (from == null)
      return null
    const index = value.indexOf(from)
    return index >= 0 && index + 1 < count ? value[index + 1]! : null
  }

  // item 与 item-input 共用同一份状态标记，样式层各处一致
  const stateAttrs = (item: TagsInputItemProps): Record<string, string | undefined> => ({
    'data-highlighted': dataAttr(highlightedValue === item.value),
    'data-editing': dataAttr(editedValue === item.value),
    'data-disabled': dataAttr(disabled),
    'data-readonly': dataAttr(readOnly),
  })

  // 标签的预览套的是库里的 tag：语气、尺寸、禁用与只读从本控件传下去，形态按控件的面派。
  // 显隐受控在这里——预览露不露面只看这一枚是不是正被就地编辑，不建机器。
  // 关闭钮即删除钮：受控 open 下按它只发 onOpenChange，摘值从这里回到机器；
  // 禁用与只读都由 tag 挡在钮上，这里不再守一次
  const hostedTag = (item: TagsInputItemProps): TagApi<T> => {
    const open = editedValue !== item.value
    return connectStaticTag(
      {
        variant: tagVariantForControl(variant),
        tone: prop('tone'),
        size: prop('size'),
        disabled,
        readOnly,
        closable: true,
        open,
        translations: { close: label.deleteItem(item.value) },
        // 标签的删除钮被按下（open 变 false）：摘掉这一枚，焦点原来在这一枚里就交回输入框
        onOpenChange: ({ open: next }) => {
          // 只处理收起，打开不用管
          if (next)
            return
          // 判据是焦点当下正落在这一枚里：删完钮就没了，焦点会掉到 body 上。
          // 输入框必须在送事件之前先拿到，删完整块节点离开文档后就找不到了
          const active = scope.getActiveElement()
          const restore = active?.closest<HTMLElement>(parts.item.selector)?.getAttribute(ITEM_VALUE_ATTR) === item.value
            ? scope.getById(ids.input)
            : null
          send({ type: 'TAG.DELETE', value: item.value })
          restore?.focus()
        },
      },
      { get: () => open, set: () => {} },
      normalize,
    )
  }

  // root 与 control 报同一组闸门与容量标记：作者的边框、计数提示常挂在其中任一层上
  const surfaceAttrs = (): Record<string, string | undefined> => ({
    'data-disabled': dataAttr(disabled),
    'data-readonly': dataAttr(readOnly),
    'data-invalid': dataAttr(invalid),
    'data-empty': dataAttr(empty),
    'data-at-max': dataAttr(atMax),
    'data-overflowing': dataAttr(overflow),
  })

  return {
    value,
    count,
    inputValue,
    empty,
    disabled,
    readOnly,
    required,
    invalid,
    maxTags,
    showCount,
    atMax,
    overflow,
    clearable,
    highlightedValue,
    editedValue,
    canClear,
    setValue: next => send({ type: 'VALUE.SET', value: next }),
    addValue: next => send({ type: 'TAG.ADD', values: [next] }),
    deleteValue: v => send({ type: 'TAG.DELETE', value: v }),
    clear: () => send({ type: 'VALUE.CLEAR' }),
    setInputValue: next => send({ type: 'INPUT.CHANGE', value: next }),
    highlight: v => send({ type: 'TAG.HIGHLIGHT', value: v }),
    edit: v => send({ type: 'TAG.EDIT', value: v }),

    getRootProps: () => normalize.element({
      ...parts.root.attrs,
      ...surfaceAttrs(),
      // 三个视觉轴只落在 root 上，框、标签与各按钮从这里继承皮肤声明的私有槽
      'data-variant': variant,
      'data-tone': prop('tone'),
      'data-size': prop('size'),
      // 必填标记只做钩子：星号由外面的字段壳画
      'data-required': dataAttr(required),
    }),

    getLabelProps: () => normalize.label({
      ...parts.label.attrs,
      'id': ids.label,
      // for 指向真正的输入框，不是外层包裹：指到不可标注的元素上，点标题不会聚焦
      'for': ids.input,
      'data-disabled': dataAttr(disabled),
    }),

    // control 是唯一的视觉盒：描边、底色、聚焦环由 Field Chrome 家族画在它身上，多标签布局
    // （可换行、自动高、半档纵向内衬）由家族按 multi-tag 生成；size 缺省 md，variant 与 root 同源
    getControlProps: () => normalize.element({
      ...parts.control.attrs,
      // 字段盒是清空钮显隐的宿主：可悬停的精细指针下，指针落在盒上或盒里有焦点时清空钮才显出
      'data-xh-action-owner': '',
      ...surfaceAttrs(),
      'data-xh-field-chrome': '',
      'data-xh-field-size': prop('size') ?? 'md',
      'data-xh-field-layout': 'multi-tag',
      'data-variant': variant,
      // 列表动效接上之前的这一帧（含服务端渲染）里的标签都属于首帧，不播进场
      'data-instant': dataAttr(!context.get('listTracked')),
      // 一排标签加一个输入框在读屏那里是一个整体，靠 group 兜住，名字由 label 提供
      'role': 'group',
      'aria-labelledby': prop('labelled') ? ids.label : undefined,
      'aria-label': prop('ariaLabel'),
      // 显式 true/false：省略是没说，显式 false 是明确说了不是
      'aria-disabled': disabled ? 'true' : 'false',
      // 点在容器空白处：把焦点交给输入框
      'onPointerDown': (event: PointerEvent) => {
        // 只认容器自己的空白处，点在标签、删除按钮、输入框上时各归各的处理器
        if (event.currentTarget !== event.target || event.button !== 0 || disabled)
          return
        const input = inputOf(event.currentTarget as HTMLElement)
        // 找不到输入框：不处理
        if (!input)
          return
        // 挡掉浏览器把容器设成 activeElement 的默认行为，焦点直接给输入框
        event.preventDefault()
        input.focus()
      },
    }),

    getInputProps: () => normalize.input({
      ...parts.input.attrs,
      'id': ids.input,
      'type': 'text',
      // 表单出口是 hidden-input：主输入框带上 name 会把还没成为标签的半截文本一并提交
      'autocomplete': 'off',
      'value': inputValue,
      'placeholder': prop('placeholder'),
      // 单体表单控件用原生 disabled：禁用的框不该能聚焦
      'disabled': nativeDisabled || undefined,
      'readonly': readOnly || undefined,
      // 作者把 label 换成非 <label> 元素时 for 会失效，这条兜住名字
      'aria-labelledby': prop('labelled') ? ids.label : undefined,
      'aria-label': prop('ariaLabel'),
      // 表单出口是 hidden-input，原生 required 挂上去也不参与校验，必填只经 aria 上报
      'aria-required': required ? 'true' : 'false',
      'aria-invalid': invalid ? 'true' : 'false',
      // Field Chrome 不读取 tags-input anatomy；原生输入角色由 Headless 明确投影，
      // 布局落在 control 上（multi-tag），input 不再重复投影
      'data-xh-field-input': '',
      'data-disabled': dataAttr(disabled),
      'data-readonly': dataAttr(readOnly),
      'data-invalid': dataAttr(invalid),
      // 输入文字变化：交给机器（打出断词符会断成标签），再把框里的文字对回机器的结果
      'onInput': (event: Event) => {
        const el = event.currentTarget as HTMLInputElement
        send({ type: 'INPUT.CHANGE', value: el.value })
        // 机器可能把这一次输入改写掉（断词、只剩空白、受控宿主不写回）；
        // 值若没变宿主不会重渲，须手动把框里的文本对回来
        const next = context.get('inputValue')
        // 框里的文字与机器的结果不一致：改回去
        if (el.value !== next)
          el.value = next
      },
      // 粘贴：开了 addOnPaste 时按断词符拆成标签一并加入；不能整体加入时交回浏览器照常粘贴
      'onPaste': (event: ClipboardEvent) => {
        // 不可编辑或没开粘贴成标签：交给浏览器
        if (!editable || !prop('addOnPaste'))
          return
        const tags = splitTags(event.clipboardData?.getData('text') ?? '', delimiters)
        // 剪贴板里没有能成标签的内容：交给浏览器照常粘进框里
        if (tags.length === 0)
          return
        // 顶到上限或被 validate 拒收时也不接管：拦下来又加不进去，让它照常粘进框里，用户改完再按 Enter
        if (appendTags(value, tags, { maxTags, allowOverflow, validate }).rejected.length > 0)
          return
        event.preventDefault()
        send({ type: 'TAG.ADD', values: tags })
      },
      // 输入框失焦：焦点真的离开整个组件才交给机器，按 blurBehavior 处理剩下的文字
      'onBlur': (event: FocusEvent) => {
        // 禁用或只读：不处理
        if (!editable)
          return
        // 只有焦点真的离开整个组件才算失焦；点删除按钮、跳进就地编辑框都还在组件里
        const el = event.currentTarget as HTMLElement
        const owner = el.closest<HTMLElement>(parts.root.selector) ?? el.closest<HTMLElement>(parts.control.selector)
        // 焦点仍在组件内（如点了删除钮、进了就地编辑框）：不算离开
        if (contains(owner, event.relatedTarget as Node | null))
          return
        send({ type: 'INPUT.BLUR' })
      },
      // 键盘：Enter 提交文字或进入编辑，Escape 退出标签导航，Backspace / Delete 删除，方向键与 Home / End 在标签间走
      'onKeyDown': (event: KeyboardEvent) => {
        // 带 Ctrl/Meta/Alt 的组合归浏览器与读屏，一律不接
        if (!editable || hasCommandModifier(event))
          return
        // 组合期间的按键属于输入法候选框，组件一律不接
        if (isComposingEvent(event))
          return
        const el = event.currentTarget as HTMLInputElement

        if (event.key === 'Enter') {
          // 光标停在某个标签上且开了就地编辑时，Enter 是改这一个而不是再加一个
          if (highlightedValue != null && canEditTags) {
            event.preventDefault()
            send({ type: 'TAG.EDIT', value: highlightedValue })
            return
          }
          // 框里没有能成标签的内容就不接这个键，Enter 还要用来提交表单
          if (splitTags(el.value, delimiters).length === 0)
            return
          event.preventDefault()
          // 按住不放会连发 keydown，这是切换：重复执行会来回翻转
          if (event.repeat)
            return
          send({ type: 'INPUT.COMMIT' })
          return
        }

        if (event.key === 'Escape') {
          // 没在标签间走就不吞 Escape，它还要留给外层浮层与输入法候选框
          if (highlightedValue == null)
            return
          event.preventDefault()
          send({ type: 'TAG.HIGHLIGHT', value: null })
          return
        }

        if (event.key === 'Backspace') {
          // 框里还有字时，退格就是退格
          if (el.value !== '')
            return
          if (highlightedValue != null) {
            event.preventDefault()
            send({ type: 'TAG.DELETE', value: highlightedValue })
            return
          }
          if (count === 0)
            return
          // 头一下只高亮最后一个，不直接删
          event.preventDefault()
          send({ type: 'TAG.HIGHLIGHT', value: value[count - 1]! })
          return
        }

        // Delete 只删光标所在（高亮）的标签
        if (event.key === 'Delete') {
          // 没有高亮的标签：不接管
          if (highlightedValue == null)
            return
          event.preventDefault()
          send({ type: 'TAG.DELETE', value: highlightedValue })
          return
        }

        // 左键只在光标贴着最左端且没有选区时才接管，否则会把光标左移吞掉
        if (event.key === 'ArrowLeft') {
          // 没有标签，或光标不在输入框最左端（含有选区）：交给浏览器
          if (count === 0 || !atInputStart(el))
            return
          event.preventDefault()
          send({ type: 'TAG.HIGHLIGHT', value: prevTag(highlightedValue) })
          return
        }

        // 右键、Home、End 只在已经走进标签时才接管，光标还在框里时全归浏览器
        if (highlightedValue == null)
          return
        if (event.key === 'ArrowRight') {
          event.preventDefault()
          send({ type: 'TAG.HIGHLIGHT', value: nextTag(highlightedValue) })
          return
        }
        if (event.key === 'Home') {
          event.preventDefault()
          send({ type: 'TAG.HIGHLIGHT', value: value[0]! })
          return
        }
        if (event.key === 'End') {
          event.preventDefault()
          send({ type: 'TAG.HIGHLIGHT', value: null })
        }
      },
    }),

    getItemProps: item => normalize.element({
      ...parts.item.attrs,
      ...stateAttrs(item),
      // 标签身份，适配器与测试据此认出离场的是哪一个标签
      [ITEM_VALUE_ATTR]: item.value,
    }),

    // 预览就是 tag 的 root（data-scope="tag"）：就地编辑时由 tag 按 open=false 收起而不是卸载
    getItemPreviewProps: item => mergeProps<T['element']>(
      hostedTag(item).getRootProps(),
      normalize.element({
        // 双击预览：开了就地编辑就进入编辑
        onDblclick: () => {
          if (canEditTags)
            send({ type: 'TAG.EDIT', value: item.value })
        },
      }),
    ),

    // 标签文字落在 tag 的 label 上，截断规则挂在那一层
    getItemTextProps: item => hostedTag(item).getLabelProps(),

    // 删除钮就是所在标签那份 tag 的 close-trigger：可及名、禁用与点按都由 tag 给。
    // 不占 Tab 位：标签一多每个都占停靠点会让 Tab 没法用，键盘那一路走方向键与 Backspace/Delete
    getItemDeleteTriggerProps: item => mergeProps<T['button']>(
      hostedTag(item).getCloseTriggerProps(),
      normalize.button({
        tabindex: -1,
        // 按下删除钮不抢走输入框的焦点
        onPointerDown: (event: PointerEvent) => {
          // 只认主键，右键留给上下文菜单；焦点留在输入框，删完还能接着打字
          if (event.button === 0)
            event.preventDefault()
        },
      }),
    ),

    getItemInputProps: item => normalize.input({
      ...parts['item-input'].attrs,
      ...stateAttrs(item),
      // id 是机器的聚焦副作用捞节点的唯一依据，两处算法必须一致
      'id': tagsInputEditInputId(scope, item.value),
      'type': 'text',
      'autocomplete': 'off',
      // 不编辑这个标签时收起而不是卸载，与 item-preview 互斥
      'hidden': editedValue === item.value ? undefined : true,
      // 缓冲只在编辑本标签时才是权威值，别的标签的编辑框照原值显示
      'value': editedValue === item.value ? context.get('editedValue') : item.value,
      'disabled': nativeDisabled || undefined,
      'readonly': readOnly || undefined,
      // 编辑框没有可见标题，不给名字读屏只会念编辑框
      'aria-label': label.editTagInput(item.value),
      // 就地编辑框输入：只在正编辑这一枚时同步编辑缓冲
      'onInput': (event: Event) => {
        // 不是正在编辑的这一枚：忽略
        if (editedValue !== item.value)
          return
        send({ type: 'EDIT.CHANGE', value: (event.currentTarget as HTMLInputElement).value })
      },
      // 就地编辑框键盘：Enter 提交改写，Escape 取消，其余按键不接管
      'onKeyDown': (event: KeyboardEvent) => {
        // 不是正在编辑的这一枚，或带命令修饰键：不接
        if (editedValue !== item.value || hasCommandModifier(event))
          return
        // 只认 Enter 与 Escape
        if (event.key !== 'Enter' && event.key !== 'Escape')
          return
        // 输入框先拿到再送事件：改成空白等于删掉标签，整块节点会随之离开文档
        const back = inputOf(event.currentTarget as HTMLElement)
        event.preventDefault()
        // 被 validate 拒收的改写留在编辑态：焦点也留在编辑框里，等用户改
        const rejected = event.key === 'Enter' && editRejection(value, item.value, context.get('editedValue'), validate) != null
        send({ type: event.key === 'Enter' ? 'EDIT.SUBMIT' : 'EDIT.CANCEL' })
        // 编辑框马上收起，焦点先交回输入框，否则会掉到 body 上
        if (!rejected)
          back?.focus()
      },
      // 编辑框失焦：提交改写
      'onBlur': () => {
        // 判据是本节点正是当下在编辑的那一个，别的编辑框迟到的失焦不该提交这次编辑
        if (editedValue !== item.value)
          return
        send({ type: 'EDIT.SUBMIT', blur: true })
      },
    }),

    // 清空钮走 Action Control 的 field-inset ghost 档：字段底是 canvas，透明 → 悬停 100 → 按下 200
    getClearTriggerProps: () => normalize.button({
      ...parts['clear-trigger'].attrs,
      // 键盘用户走 Backspace 逐个删；焦点留在输入框，清完还能接着打字
      ...clearTriggerProps({
        size: prop('size') ?? 'md',
        hasValue: count > 0 || inputValue !== '',
        canClear,
        pressed: context.get('pressed'),
        press,
        label: label.clearTrigger,
        // 点清空钮：清空标签与文字，焦点先交回输入框，再单独通知 onClear
        onClear: (event: MouseEvent) => {
          const el = event.currentTarget as HTMLElement
          // 清完这个按钮会收起，收起的元素持不住焦点，须先把焦点交回输入框
          const restore = holdsFocus(el) ? inputOf(el) : null
          send({ type: 'VALUE.CLEAR' })
          // 按清空钮这一下单独通知：调用方常要在清空后重新查询，只看值变化分不出是清空还是删光了字
          prop('onClear')?.()
          restore?.focus()
        },
      }),
    }),

    // 计数：数字由作者用 count / maxTags 渲。对读屏隐藏——它是标签个数的视觉镜像，
    // 每加一个标签就播报一次的活区反而盖住了刚加进去的那一个
    getCountProps: () => normalize.element({
      ...parts.count.attrs,
      'aria-hidden': true,
      // 没开 showCount 时收起而不是卸载，节点是作者写的
      'hidden': !showCount || undefined,
      'data-disabled': dataAttr(disabled),
      'data-at-max': dataAttr(atMax),
    }),

    getHiddenInputProps: () => normalize.input({
      ...parts['hidden-input'].attrs,
      ...hiddenInputProps({
        name: prop('name'),
        // 按断词符拼成一串，后端按同一个符号拆回
        value: value.join(joiner),
        disabled: nativeDisabled,
      }),
    }),
  }
}
