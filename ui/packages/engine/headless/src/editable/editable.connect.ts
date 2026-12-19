/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { NormalizeProps, PressHandlers, PropTypes, Service } from '@xihan-ui/core'
import type { EditableActivationMode, EditableApi, EditablePressedPart, EditableSchema } from './editable.types'
import { createPressTracker, dataAttr, hasCommandModifier, isComposingEvent } from '@xihan-ui/core'
import { disabledByFieldset } from '../shared/dom/fieldset-disabled'
import { editableAnatomy } from './editable.anatomy'
import {
  EDITABLE_DEFAULT_ACTIVATION_MODE,
  EDITABLE_DEFAULT_SUBMIT_MODE,
  editableInputSize,
  submitsOnEnter,
} from './editable.machine'

const parts = editableAnatomy.build()

/** 把可编辑文本的状态投影成各部件属性；预览区与输入框常驻，靠 hidden 切换显示。 */
export function connectEditable<T extends PropTypes>(
  service: Service<EditableSchema>,
  normalize: NormalizeProps<T>,
): EditableApi<T> {
  const { state, prop, send, context, scope } = service
  const ids = scope.ids('editable', 'label', 'preview', 'input')

  const editing = state.get() === 'edit'
  const value = context.get('value')
  const committedValue = context.get('committedValue')
  const empty = value === ''
  const disabled = !!prop('disabled')
  // 只因原生 fieldset 而禁用时，里面的原生控件已由浏览器停用，不另写 disabled
  const nativeDisabled = disabled && !disabledByFieldset(prop)
  const readOnly = !!prop('readOnly')
  const required = !!prop('required')
  const invalid = !!prop('invalid')
  const interactive = !disabled && !readOnly
  const placeholder = prop('placeholder')
  const displayValue = empty ? (placeholder ?? '') : value
  const submitMode = prop('submitMode') ?? EDITABLE_DEFAULT_SUBMIT_MODE
  const activationMode: EditableActivationMode = prop('activationMode') ?? EDITABLE_DEFAULT_ACTIVATION_MODE
  const autoSize = !!prop('autoSize')
  const maxLength = prop('maxLength')
  const stateAttr = editing ? 'edit' : 'preview'
  // 形态默认落 outline：不写时 root 如实投影，皮肤不再依赖缺省档
  const variant = prop('variant') ?? 'outline'
  const previewActivates = interactive && activationMode !== 'none'

  // -1 这档不能删：退出编辑态要把焦点还回预览区，没有 tabindex 就 focus 不上去
  const previewTabIndex = !interactive ? undefined : activationMode === 'focus' ? 0 : -1

  // 可交互（没禁用也没只读）才发进入编辑的意图；src 记着是从哪个入口进的
  const startEdit = (src: 'preview' | 'edit-trigger' | 'label'): void => {
    if (interactive)
      send({ type: 'EDIT.START', src })
  }

  // 提交/取消按钮按下时把焦点摁在输入框里：按钮抢走焦点会让输入框先派 blur、机器按
  // submitMode 收尾并把按钮收起，那一下 click 就落不到按钮上了
  const holdFocus = (event: { button?: number, preventDefault: () => void }): void => {
    // 只认主键，右键留给上下文菜单
    if (event.button != null && event.button !== 0)
      return
    event.preventDefault()
  }

  // 按压通道：三颗钮各自合成一份跟踪器，真源是机器 context 里「正被按住的那颗」；
  // Space / Enter 与触屏按住投影 data-pressed，指针按住由 :active 表出，皮肤两者同一档
  const pressed = context.get('pressed')
  type PressProps = PressHandlers & { 'data-pressed': '' | undefined }
  const press = (part: EditablePressedPart): PressProps => {
    const handlers = createPressTracker({
      isPressed: () => context.get('pressed') === part,
      onChange: down => send({ type: down ? 'PRESS.START' : 'PRESS.END', part }),
    })
    return {
      'data-pressed': dataAttr(pressed === part),
      'onKeyDown': handlers.onKeyDown,
      'onKeyUp': handlers.onKeyUp,
      'onBlur': handlers.onBlur,
      'onPointerDown': handlers.onPointerDown,
      'onPointerUp': handlers.onPointerUp,
      'onPointerCancel': handlers.onPointerCancel,
    }
  }
  // 提交 / 撤销钮：按下先把焦点摁在输入框里，再交给跟踪器（触屏按下照进按压通道）
  const holdFocusThenPress = (part: EditablePressedPart): PressProps => {
    const handlers = press(part)
    return {
      ...handlers,
      onPointerDown: (event: PointerEvent) => {
        holdFocus(event)
        handlers.onPointerDown(event)
      },
    }
  }

  return {
    value,
    committedValue,
    editing,
    empty,
    displayValue,
    disabled,
    readOnly,
    required,
    invalid,
    interactive,
    setValue: next => send({ type: 'VALUE.SET', value: next }),
    edit: () => startEdit('edit-trigger'),
    submit: () => send({ type: 'EDIT.SUBMIT' }),
    cancel: () => send({ type: 'EDIT.CANCEL' }),

    getRootProps: () => normalize.element({
      ...parts.root.attrs,
      'role': 'group',
      'aria-labelledby': prop('labelled') ? ids.label : undefined,
      'aria-label': prop('ariaLabel'),
      // 三个视觉轴只落在 root，子部件从这里继承皮肤声明的私有槽
      'data-variant': variant,
      'data-tone': prop('tone'),
      'data-size': prop('size'),
      'data-state': stateAttr,
      'data-disabled': dataAttr(disabled),
      'data-readonly': dataAttr(readOnly),
      'data-invalid': dataAttr(invalid),
      // 必填标记只做钩子：星号由外面的字段壳画
      'data-required': dataAttr(required),
      'data-empty': dataAttr(empty),
    }),

    getLabelProps: () => normalize.label({
      ...parts.label.attrs,
      'id': ids.label,
      // 预览态输入框是收起的，点 label 不会触发原生行为，靠下面的 onClick 进编辑态
      'for': ids.input,
      'data-state': stateAttr,
      'data-disabled': dataAttr(disabled),
      // 预览区可被激活且当前不在编辑：点标签进入编辑态
      'onClick': () => {
        if (previewActivates && !editing)
          startEdit('label')
      },
    }),

    getPreviewProps: () => normalize.element({
      ...parts.preview.attrs,
      'id': ids.preview,
      // 用 hidden 收起而非卸载：节点由作者提供，卸载后拿不回来
      'hidden': editing || undefined,
      'tabindex': previewTabIndex,
      // 预览区挂不了原生 disabled；这里必须显式 'false' 而非省略，读屏对两者处理不同
      'aria-disabled': disabled ? 'true' : 'false',
      'data-state': stateAttr,
      'data-disabled': dataAttr(disabled),
      'data-readonly': dataAttr(readOnly),
      'data-invalid': dataAttr(invalid),
      // 供皮肤区分"显示的是占位文字"与"显示的是真值"
      'data-placeholder': dataAttr(empty),
      // 供皮肤决定光标形状
      'data-activation-mode': activationMode,
      // activationMode 为 click：单击预览区进入编辑态
      'onClick': () => {
        if (activationMode === 'click')
          startEdit('preview')
      },
      // activationMode 为 dblclick：双击预览区进入编辑态
      'onDblClick': () => {
        if (activationMode === 'dblclick')
          startEdit('preview')
      },
      // activationMode 为 focus：预览区得焦即进入编辑态
      'onFocus': (event: FocusEvent) => {
        if (activationMode !== 'focus')
          return
        // 焦点从本实例输入框还回来的这一下不得再进编辑态，否则 focus 模式一提交就被拽回去
        const from = event.relatedTarget as { id?: string } | null
        if (from?.id === ids.input)
          return
        startEdit('preview')
      },
    }),

    getInputProps: () => normalize.input({
      ...parts.input.attrs,
      'id': ids.input,
      'type': 'text',
      'name': prop('name'),
      'value': value,
      'placeholder': placeholder,
      // 原生 maxlength 挡键盘输入这一路，机器侧截断挡绕过键盘的那一路，两道并存
      'maxlength': maxLength,
      // connect 在 render 期求值、不得读 DOM，宽度只能用由值算出的原生 size
      'size': autoSize ? editableInputSize(value, placeholder) : undefined,
      'disabled': nativeDisabled || undefined,
      'readonly': readOnly || undefined,
      // label 部件若不是 <label> 元素，for 会失效，靠这条兜住可访问名
      'aria-labelledby': prop('labelled') ? ids.label : undefined,
      'aria-label': prop('ariaLabel'),
      'aria-invalid': invalid ? 'true' : 'false',
      // 必填只经 aria 上报：预览态这份输入框收着，原生 required 的提示落不到它身上
      'aria-required': required ? 'true' : 'false',
      // Field Chrome 不读取 editable anatomy；原生输入角色与单行布局由 Headless 明确投影
      'data-xh-field-input': '',
      'data-xh-field-layout': 'single-line',
      'data-state': stateAttr,
      'data-disabled': dataAttr(disabled),
      'data-readonly': dataAttr(readOnly),
      'data-invalid': dataAttr(invalid),
      'data-auto-size': dataAttr(autoSize),
      // 用 hidden 收起而非卸载：常挂着才留得住输入法状态与作者挂在节点上的东西
      'hidden': !editing || undefined,
      'onInput': (event: Event) => {
        send({ type: 'VALUE.SET', value: (event.target as HTMLInputElement).value })
      },
      // 收尾归机器判：EDIT.LEAVE 只在编辑态被接住，退出时还焦点带出的那条 blur 无人接管
      'onBlur': () => send({ type: 'EDIT.LEAVE', src: 'blur' }),
      // Escape 撤销，Enter 按 submitMode 提交，Tab 离场（提交还是撤销由 submitMode 定）
      'onKeyDown': (event: KeyboardEvent) => {
        // 不在编辑态，或带了命令修饰键：放行给浏览器
        if (!editing || hasCommandModifier(event))
          return
        // 组合期间的按键属于输入法候选框，组件一律不接
        if (isComposingEvent(event))
          return
        if (event.key === 'Escape') {
          // 拦下浏览器自带的 Escape 回滚（部分浏览器会把输入框还原到默认值），免得两套撤销打架
          event.preventDefault()
          send({ type: 'EDIT.CANCEL', src: 'escape' })
          return
        }
        if (event.key === 'Enter') {
          // 回车不算提交时把键原样交回去：多行输入靠它换行、外层表单靠它提交
          if (!submitsOnEnter(submitMode))
            return
          // 拦下"顺带提交外层 form"的默认行为，提交由组件收口
          event.preventDefault()
          // 按住不放会连发 keydown，这是切换：重复执行会来回翻转
          if (event.repeat)
            return
          send({ type: 'EDIT.SUBMIT', src: 'enter' })
          return
        }
        if (event.key === 'Tab') {
          // 不拦默认行为，Tab 照常移焦；这里只决定这次编辑按 submitMode 提交还是撤销
          send({ type: 'EDIT.LEAVE', src: 'tab' })
        }
      },
    }),

    // 三颗动作走 Action Control 的 field-inset ghost 档：正方视觉盒、inset 圆角、悬停 100 / 按下 200
    getEditTriggerProps: () => normalize.button({
      ...parts['edit-trigger'].attrs,
      'data-xh-action-control': '',
      'data-xh-action-profile': 'field-inset',
      'data-xh-action-variant': 'ghost',
      'data-xh-action-display': 'always',
      'data-xh-action-size': prop('size') ?? 'md',
      'type': 'button',
      'aria-controls': ids.input,
      // 用原生 disabled 而非 aria-disabled：只给 data-disabled 的话按钮仍可聚焦、读屏仍念"可点"
      // 原生 disabled 不算只因原生 fieldset 的那份禁用
      'disabled': (nativeDisabled || readOnly) || undefined,
      'data-disabled': dataAttr(!interactive),
      'hidden': editing || undefined,
      'data-state': stateAttr,
      ...press('edit-trigger'),
      'onClick': () => startEdit('edit-trigger'),
    }),

    getSubmitTriggerProps: () => normalize.button({
      ...parts['submit-trigger'].attrs,
      'data-xh-action-control': '',
      'data-xh-action-profile': 'field-inset',
      'data-xh-action-variant': 'ghost',
      'data-xh-action-display': 'always',
      'data-xh-action-size': prop('size') ?? 'md',
      'type': 'button',
      'disabled': !editing || undefined,
      'data-disabled': dataAttr(!editing),
      'hidden': !editing || undefined,
      'data-state': stateAttr,
      ...holdFocusThenPress('submit-trigger'),
      // 编辑中点提交钮：提交当前值
      'onClick': () => {
        if (editing)
          send({ type: 'EDIT.SUBMIT', src: 'submit-trigger' })
      },
    }),

    getCancelTriggerProps: () => normalize.button({
      ...parts['cancel-trigger'].attrs,
      'data-xh-action-control': '',
      'data-xh-action-profile': 'field-inset',
      'data-xh-action-variant': 'ghost',
      'data-xh-action-display': 'always',
      'data-xh-action-size': prop('size') ?? 'md',
      'type': 'button',
      'disabled': !editing || undefined,
      'data-disabled': dataAttr(!editing),
      'hidden': !editing || undefined,
      'data-state': stateAttr,
      ...holdFocusThenPress('cancel-trigger'),
      // 编辑中点撤销钮：丢弃修改
      'onClick': () => {
        if (editing)
          send({ type: 'EDIT.CANCEL', src: 'cancel-trigger' })
      },
    }),

    // control 是唯一的视觉盒：描边、底色、聚焦换色由 Field Chrome 家族画在它身上，
    // 三个状态属性供家族按禁用 / 只读 / 校验切换盒观感；size 缺省 md。
    // 预览态与编辑态都取 root 的形态（缺省 outline），与别的字段同一副盒；要读起来像一段文字的显式写 ghost
    getControlProps: () => normalize.element({
      ...parts.control.attrs,
      'data-xh-field-chrome': '',
      'data-xh-field-size': prop('size') ?? 'md',
      'data-variant': variant,
      'data-state': stateAttr,
      'data-disabled': dataAttr(disabled),
      'data-readonly': dataAttr(readOnly),
      'data-invalid': dataAttr(invalid),
    }),
  }
}
