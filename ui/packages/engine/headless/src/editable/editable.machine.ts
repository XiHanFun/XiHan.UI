/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Scope } from '@xihan-ui/core'
import type { EditablePressedPart, EditableSchema, EditableSubmitMode } from './editable.types'
import { focusSafely, resetDeclaredValue, setup } from '@xihan-ui/core'

const { createMachine, guards } = setup<EditableSchema>()
const { and, not } = guards

/** 收尾方式缺省：回车与离焦都算提交。 */
export const EDITABLE_DEFAULT_SUBMIT_MODE: EditableSubmitMode = 'both'
/** 激活方式缺省：单击预览区进编辑态。 */
export const EDITABLE_DEFAULT_ACTIVATION_MODE = 'click'

/** 回车算不算提交。连接层用它决定拦不拦回车的默认行为。 */
export function submitsOnEnter(mode: EditableSubmitMode | undefined): boolean {
  const m = mode ?? EDITABLE_DEFAULT_SUBMIT_MODE
  return m === 'enter' || m === 'both'
}

/** 焦点离场（失焦或 Tab）算不算提交；不算的走撤销。 */
export function submitsOnLeave(mode: EditableSubmitMode | undefined): boolean {
  const m = mode ?? EDITABLE_DEFAULT_SUBMIT_MODE
  return m === 'blur' || m === 'both'
}

/** maxLength 是否是可用上限；负数与非有限值按"没给"处理。 */
function hasLimit(maxLength: number | undefined): maxLength is number {
  return maxLength != null && Number.isFinite(maxLength) && maxLength >= 0
}

/**
 * 按 maxLength 截断。
 *
 * 原生 maxlength 只拦键盘输入这一路，setValue 与直接写 input.value 再派事件都绕得过去。
 */
export function clampEditableValue(value: string, maxLength: number | undefined): string {
  // 没设长度上限：原样返回
  if (!hasLimit(maxLength))
    return value
  return value.length > maxLength ? value.slice(0, maxLength) : value
}

/**
 * autoSize 时输入框的原生 size（能显示几个字符宽）。
 *
 * 只由值与占位算出，不读 DOM；值为空时按占位长度撑开。
 */
export function editableInputSize(value: string, placeholder: string | undefined): number {
  const text = value === '' ? (placeholder ?? '') : value
  // 按码点计数：代理对（表情之类）用 length 会算成两格
  return Math.max(1, [...text].length)
}

/** 可编辑文本机器：preview 显示文字，edit 显示输入框；值走受控 cell，编辑态走守卫加影子事件。 */
export const editableMachine = createMachine({
  name: 'editable',
  refs: () => ({
    getInputEl: () => null,
    getPreviewEl: () => null,
  }),
  context: ({ prop, cell }) => ({
    // 值走 cell 原生受控：受控（给了 value）与非受控都在这里收口，无 CONTROLLED.VALUE 影子事件
    value: cell<string>(() => ({
      value: prop('value'),
      defaultValue: prop('defaultValue') ?? '',
      onChange: value => prop('onValueChange')?.({ value }),
    })),
    // 撤销的落点：机器自己记的上一次提交值，不对外受控、也不通知
    committedValue: cell<string>(() => ({
      defaultValue: prop('value') ?? prop('defaultValue') ?? '',
    })),
    // 按压通道：被 Space / Enter 或触屏按住的那颗钮（编辑 / 提交 / 撤销），按 part 键记
    pressed: cell<EditablePressedPart | null>(() => ({ defaultValue: null })),
  }),
  initialState: ({ prop }) => ((prop('edit') ?? prop('defaultEdit')) ? 'edit' : 'preview'),
  // 编辑态走守卫 + CONTROLLED.* 影子事件 + watch，值走 cell 原生受控，两套不混用
  watch: ({ track, prop, action }) => {
    track([() => prop('edit')], () => action(['syncEdit']))
    // 按住编辑钮途中转入禁用 / 只读：按钮随即 disabled，浏览器不再派 keyup，按压面由机器自己收
    track([() => prop('disabled'), () => prop('readOnly')], () => action(['releaseWhenInert']))
  },
  // 写值不分状态：预览态也能程序化改值
  on: {
    'FORM.RESET': { actions: ['resetToDefault'] },
    'VALUE.SET': { guard: 'canEdit', actions: ['setValue'] },
    // 松开只收自己那一下；按下按状态分派：预览态只有编辑钮在场，编辑态只有提交 / 撤销钮在场
    'PRESS.END': { actions: ['endPress'] },
  },
  states: {
    // preview：只读展示，点击 / 双击 / 聚焦 / 编辑钮进入编辑；edit：输入框在场，提交或撤销后回 preview
    preview: {
      // 进编辑态后编辑钮藏起（Enter 在 keydown 即 click），不会再来 keyup，按压面随状态一起收
      exit: ['releasePress'],
      on: {
        'PRESS.START': { guard: 'canPressEditTrigger', actions: ['startPress'] },
        'EDIT.START': [
          // 禁用/只读：整条吃掉，连意图都不发
          { guard: not('canEdit') },
          // 受控只发意图，非受控转移并通知
          { guard: 'isEditControlled', actions: ['invokeEditOn'] },
          { target: 'edit', actions: ['invokeEditOn'] },
        ],
        'CONTROLLED.EDIT': { target: 'edit' },
      },
    },
    edit: {
      // 进编辑态拍下值的快照，撤销回到它。必须挂 entry 而非 EDIT.START：
      // 受控回写（CONTROLLED.EDIT）进来的编辑态也要拍这一张
      entry: ['snapshotValue'],
      // 提交 / 撤销后两颗钮藏起，不会再来 keyup，按压面随状态一起收
      exit: ['releasePress'],
      effects: ['trackEditFocus'],
      on: {
        // 提交与撤销钮的按压与它们的 click 同一口径：编辑态里在场即可按，不看 disabled / readOnly
        'PRESS.START': { guard: 'canPressEditControls', actions: ['startPress'] },
        // 提交与撤销不看 disabled/readOnly，入口已在 EDIT.START 的守卫拦过
        'EDIT.SUBMIT': [
          { guard: 'isEditControlled', actions: ['commitValue', 'invokeEditOff'] },
          { target: 'preview', actions: ['commitValue', 'invokeEditOff'] },
        ],
        // 两条候选：受控只执行回退并通知宿主，由宿主决定是否真的离开编辑态；非受控直接回 preview
        'EDIT.CANCEL': [
          { guard: 'isEditControlled', actions: ['revertValue', 'invokeEditOff'] },
          { target: 'preview', actions: ['revertValue', 'invokeEditOff'] },
        ],
        // 离场按 submitMode 分岔：算提交就提交，不算就撤销。
        // 四条分支覆盖"算不算提交"×"受不受控"，缺一条会出现受控下离场既不提交也不撤销
        'EDIT.LEAVE': [
          { guard: and('submitsOnLeave', 'isEditControlled'), actions: ['commitValue', 'invokeEditOff'] },
          { guard: 'submitsOnLeave', target: 'preview', actions: ['commitValue', 'invokeEditOff'] },
          { guard: 'isEditControlled', actions: ['revertValue', 'invokeEditOff'] },
          { target: 'preview', actions: ['revertValue', 'invokeEditOff'] },
        ],
        'CONTROLLED.PREVIEW': { target: 'preview' },
      },
    },
  },
  implementations: {
    guards: {
      isEditControlled: ({ prop }) => prop('edit') !== undefined,
      canEdit: ({ prop }) => !prop('disabled') && !prop('readOnly'),
      submitsOnLeave: ({ prop }) => submitsOnLeave(prop('submitMode')),
      // 编辑钮与 EDIT.START 同一道门：禁用 / 只读时按钮已 disabled，不该有按下的回执
      canPressEditTrigger: ({ prop, event }) => {
        const e = event.current()
        return e.type === 'PRESS.START' && e.part === 'edit-trigger' && !prop('disabled') && !prop('readOnly')
      },
      canPressEditControls: ({ event }) => {
        const e = event.current()
        return e.type === 'PRESS.START' && e.part !== 'edit-trigger'
      },
    },
    actions: {
      // 表单重置：值还原到 defaultValue，并把撤销落点同步成这份值
      resetToDefault: (params) => {
        if (resetDeclaredValue(params, 'value', 'value', 'defaultValue'))
          params.context.set('committedValue', params.context.get('value'))
      },

      // 写值前按 maxLength 截断
      setValue: ({ context, prop, event }) => {
        const e = event.current()
        if (e.type === 'VALUE.SET')
          context.set('value', clampEditableValue(e.value, prop('maxLength')))
      },
      snapshotValue: ({ context }) => {
        context.set('committedValue', context.get('value'))
      },
      // 提交：把当前值定为新的撤销落点，并通知宿主（带上提交前的落点值）
      commitValue: ({ context, prop }) => {
        const value = context.get('value')
        const previousValue = context.get('committedValue')
        context.set('committedValue', value)
        // 值没变也发：这条事件表示用户确认过一次；要跳过无变化的提交，调用方比对 previousValue
        prop('onValueCommit')?.({ value, previousValue })
      },
      // 撤销：把值写回上次提交的落点，并通知宿主丢弃了哪个值
      revertValue: ({ context, prop }) => {
        const value = context.get('committedValue')
        const discardedValue = context.get('value')
        // 受控值下这一写不落内部值，只经 cell 的 onChange 通知宿主，由宿主写回
        if (discardedValue !== value)
          context.set('value', value)
        prop('onValueRevert')?.({ value, discardedValue })
      },
      // 记下正被按住的那颗钮
      startPress: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'PRESS.START')
          context.set('pressed', e.part)
      },
      // 只收自己那一下：另一颗钮的 keyup 不该把正按着的这颗松开
      endPress: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'PRESS.END' && context.get('pressed') === e.part)
          context.set('pressed', null)
      },
      releasePress: ({ context }) => context.set('pressed', null),
      // 编辑钮被按住期间控件变成禁用 / 只读：替它松开
      releaseWhenInert: ({ context, prop }) => {
        if (context.get('pressed') === 'edit-trigger' && (prop('disabled') || prop('readOnly')))
          context.set('pressed', null)
      },
      invokeEditOn: ({ prop }) => prop('onEditChange')?.({ edit: true }),
      invokeEditOff: ({ prop }) => prop('onEditChange')?.({ edit: false }),
      // 只在受控（edit 为布尔）时回写；edit 变回 undefined = 转非受控，不强制退出
      syncEdit: ({ prop, send }) => {
        const edit = prop('edit')
        if (edit === undefined)
          return
        send(edit ? { type: 'CONTROLLED.EDIT' } : { type: 'CONTROLLED.PREVIEW' })
      },
    },
    effects: {
      /**
       * 编辑态期间的焦点归属：进来搬进输入框，出去还给预览区。
       *
       * 两头都推迟到宿主提交之后：此刻目标节点仍带着 hidden，对收起的节点 focus() 是空操作。
       */
      trackEditFocus: ({ refs, prop, scope, state, flush }) => {
        let disposed = false
        flush(() => {
          // 已拆卸（又离开了编辑态）：不再搬焦点
          if (disposed)
            return
          const input = refs.get('getInputEl')()
          // 无 DOM 环境（纯逻辑测试）下不搬焦点，状态照常转移
          if (!input)
            return
          focusWhenVisible(input, scope, () => !disposed, () => {
            // 不走 focusSafely 的 select 选项：已聚焦时它会连 select 一起跳过
            if (prop('selectOnFocus') ?? true)
              selectAll(input)
          })
        })
        return () => {
          disposed = true
          const input = refs.get('getInputEl')()
          // 判据是输入框当下持有焦点：Tab 出去时焦点已落在下一个控件上，不得抢回预览区
          if (!input || scope.getActiveElement() !== input)
            return
          const preview = refs.get('getPreviewEl')()
          // 没有预览节点可还：不处理
          if (!preview)
            return
          flush(() => {
            // 一出一进挨得极近时（撤销后立刻又点进编辑），这条回调不能把焦点从刚打开的输入框里拖走
            if (state.get() === 'edit')
              return
            focusWhenVisible(preview, scope, () => state.get() !== 'edit')
          })
        }
      },
    },
  },
})

/** 焦点重试的最大帧数。 */
const FOCUS_RETRY_FRAMES = 3

/**
 * 把焦点搬到目标节点上：当场先试一下，没落下就逐帧重试。
 *
 * 重试是为了等宿主的异步渲染（Vue 渲染任务、WC 的一轮 update）撤掉目标上的 hidden——
 * 对带 hidden 的节点调 focus() 是空操作。jsdom 不管 hidden 照样聚焦得上，
 * 这条只在真实浏览器里看得出差别。
 */
function focusWhenVisible(
  el: HTMLElement,
  scope: Scope,
  alive: () => boolean,
  afterFocus?: () => void,
): void {
  // 聚焦一次，没落下就下一帧再试，直到次数用尽
  const attempt = (remaining: number): void => {
    // 已拆卸或状态已变：放弃
    if (!alive())
      return
    focusSafely(el)
    // 焦点已落在目标上：做收尾（如全选）并结束
    if (scope.getActiveElement() === el) {
      afterFocus?.()
      return
    }
    // 还有重试次数：等下一帧再来
    if (remaining > 0)
      scope.getWin().requestAnimationFrame(() => attempt(remaining - 1))
  }
  attempt(FOCUS_RETRY_FRAMES)
}

/**
 * 全选输入框内容。
 * 用鸭子判定而非 instanceof：跨 realm（iframe、测试宿主）时 instanceof 认不出同名的类。
 */
function selectAll(el: HTMLElement): void {
  const select = (el as HTMLInputElement).select
  // 目标有 select 方法（输入框）才调用
  if (typeof select === 'function')
    select.call(el)
}
