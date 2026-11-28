/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 text field 相关实现。

import type { NormalizeProps, PropTypes, Service } from '@xihan-ui/core'
import type { TextFieldApi, TextFieldSchema } from './text-field.types'
import { dataAttr, isComposingEvent } from '@xihan-ui/core'
import { TEXT_FIELD_EN_US } from '../locale/en-US'
import { graphemeLength } from '../shared/grapheme'
import { pressHandlers } from '../shared/press'
import { resolveTranslations } from '../shared/translations'
import { textFieldAnatomy } from './text-field.anatomy'
import { autoSizeTextarea } from './text-field.autosize'
import { fitToMaxLength, isAtLimit } from './text-field.machine'
import { applyTextFieldMask, fitToTextFieldMask, isNumericTextFieldMask } from './text-field.mask'

const parts = textFieldAnatomy.build()

/** 输入法组合开始时框里的值：组合落定后按它判这一次插入了什么。 */
const composeBase = new WeakMap<Element, string>()

export function connectTextField<T extends PropTypes>(
  service: Service<TextFieldSchema>,
  normalize: NormalizeProps<T>,
): TextFieldApi<T> {
  const { prop, send, context, scope } = service
  const ids = scope.ids('text-field', 'label', 'input')
  const label = resolveTranslations(TEXT_FIELD_EN_US, prop('translations'))

  const value = context.get('value')
  const empty = value === ''
  const disabled = !!prop('disabled')
  const readOnly = !!prop('readOnly')
  const invalid = !!prop('invalid')
  const clearable = !!prop('clearable')
  const maxLength = prop('maxLength')
  const editable = !disabled && !readOnly
  const atLimit = isAtLimit(value, maxLength)
  const autoSize = prop('autoSize') ?? false
  const showCount = !!prop('showCount')
  const loading = !!prop('loading')
  // 形态默认落 outline：不写时 root 与 control 都如实投影，皮肤不再依赖缺省档
  const variant = prop('variant') ?? 'outline'
  const count = graphemeLength(value)
  // 与机器里 canClear 守卫同义。两处都要：这里决定按钮长什么样，那里挡住绕过 DOM 的调用
  const canClear = clearable && editable && !empty
  // 清空按钮的按压通道：键盘 / 触屏按住期间的按压面，指针按住由 :active 表出，皮肤两者同一档
  const press = pressHandlers(service)

  // 用户的一次编辑超出上限：截掉这次新插入的文本里放不下的那一截，光标落回保留下来的文本之后。
  // 直接改节点：宿主随后按同一个值重渲，值没变就不再挪光标。email 这类不支持选区的类型 selectionStart 为 null，不动光标
  const mask = prop('mask') || undefined
  const masked = mask ? applyTextFieldMask(mask, value) : undefined
  const fitInput = (el: HTMLInputElement | HTMLTextAreaElement, prev: string): void => {
    // 掩码：值重排、光标落到排好之后的位置，同样直接改节点
    if (mask) {
      const fit = fitToTextFieldMask(mask, el.value, el.selectionStart)
      if (fit.value !== el.value)
        el.value = fit.value
      if (el.selectionStart != null)
        el.setSelectionRange(fit.caret, fit.caret)
      return
    }
    const fit = fitToMaxLength(prev, el.value, maxLength)
    if (!fit)
      return
    el.value = fit.value
    if (el.selectionStart != null)
      el.setSelectionRange(fit.caret, fit.caret)
  }

  return {
    value,
    empty,
    disabled,
    readOnly,
    invalid,
    clearable,
    atLimit,
    count,
    maxLength,
    showCount,
    loading,
    unmaskedValue: masked ? masked.unmasked : value,
    maskComplete: masked ? masked.complete : false,
    canClear,
    autoSize,
    setValue: next => send({ type: 'VALUE.SET', value: next }),
    clear: () => send({ type: 'VALUE.CLEAR' }),

    getRootProps: () => normalize.element({
      ...parts.root.attrs,
      // variant/tone/size 落在 root；control 再带一份 data-variant 给 Field Chrome 家族选择器
      'data-variant': variant,
      'data-tone': prop('tone'),
      'data-size': prop('size'),
      'data-disabled': dataAttr(disabled),
      'data-readonly': dataAttr(readOnly),
      'data-invalid': dataAttr(invalid),
      'data-empty': dataAttr(empty),
      'data-at-max': dataAttr(atLimit),
      'data-loading': dataAttr(loading),
    }),

    // 视觉盒：描边、底色与聚焦环画在这个节点上，输入框与清空按钮排在它里面
    getControlProps: () => normalize.element({
      ...parts.control.attrs,
      // 字段盒是清空钮显隐的宿主：可悬停的精细指针下，指针落在盒上或盒里有焦点时清空钮才显出
      'data-xh-action-owner': '',
      'data-xh-field-chrome': '',
      'data-xh-field-size': prop('size') ?? 'md',
      'data-variant': variant,
      'data-disabled': dataAttr(disabled),
      'data-readonly': dataAttr(readOnly),
      'data-invalid': dataAttr(invalid),
      'data-empty': dataAttr(empty),
      'data-at-max': dataAttr(atLimit),
      'data-loading': dataAttr(loading),
    }),

    getLabelProps: () => normalize.label({
      ...parts.label.attrs,
      'id': ids.label,
      // for 指向真正的 input，不是外层包裹节点：指到不可标注的元素上，点标题不会聚焦
      'for': ids.input,
      'data-disabled': dataAttr(disabled),
    }),

    getInputProps: (input = {}) => normalize.input({
      ...parts.input.attrs,
      'id': ids.input,
      // textarea 没有 type 属性
      'type': (input.as ?? 'input') === 'textarea' ? undefined : (prop('type') ?? 'text'),
      'name': prop('name'),
      'value': value,
      'placeholder': prop('placeholder'),
      // 掩码只收数字时请移动端弹数字键盘
      'inputMode': mask && isNumericTextFieldMask(mask) ? 'numeric' : undefined,
      // 多行宿主首帧先按 minRows 站好，量高补在挂载后
      'rows': (input.as ?? 'input') === 'textarea' && typeof autoSize === 'object' ? autoSize.minRows : undefined,
      'disabled': disabled || undefined,
      'readonly': readOnly || undefined,
      'required': prop('required') || undefined,
      // 作者把 label 换成非 <label> 元素时 for 会失效，这条兜住名字
      'aria-labelledby': prop('labelled') ? ids.label : undefined,
      'aria-label': prop('ariaLabel'),
      // 显式 true/false：省略是没说，显式 false 是明确说了不是
      'aria-invalid': invalid ? 'true' : 'false',
      'aria-readonly': readOnly ? 'true' : 'false',
      'aria-required': prop('required') ? 'true' : 'false',
      // 在途不算禁用：仍可输入，读屏经 aria-busy 知道这块还在更新
      'aria-busy': loading ? 'true' : undefined,
      // Field Chrome 不读取 text-field anatomy；布局与原生输入角色由 Headless 明确投影。
      'data-xh-field-input': '',
      'data-xh-field-layout': (input.as ?? 'input') === 'textarea' ? 'textarea' : 'single-line',
      'data-xh-field-auto-size': dataAttr((input.as ?? 'input') === 'textarea' && !!autoSize),
      'data-disabled': dataAttr(disabled),
      'data-invalid': dataAttr(invalid),
      'data-empty': dataAttr(empty),
      'data-at-max': dataAttr(atLimit),
      'onInput': (event: Event) => {
        const el = event.target as HTMLInputElement | HTMLTextAreaElement
        // 输入法组合中（compositionstart 到 compositionend 之间）的中间态原样收下，落定时再按上限收住。
        // 不读 event.isComposing：React 的合成 input 事件不带它
        if (composeBase.has(el)) {
          send({ type: 'VALUE.SET', value: el.value, composing: true })
        }
        else {
          fitInput(el, value)
          send({ type: 'VALUE.SET', value: el.value })
        }
        if ((input.as ?? 'input') === 'textarea')
          autoSizeTextarea(el as HTMLTextAreaElement, autoSize)
      },
      'onCompositionStart': (event: CompositionEvent) => {
        composeBase.set(event.currentTarget as Element, value)
      },
      'onCompositionEnd': (event: CompositionEvent) => {
        const el = event.currentTarget as HTMLInputElement | HTMLTextAreaElement
        fitInput(el, composeBase.get(el) ?? value)
        composeBase.delete(el)
        send({ type: 'VALUE.SET', value: el.value })
      },
      'onKeyDown': (event: KeyboardEvent) => {
        // 组合期间的按键属于输入法候选框，组件一律不接：选字时按的回车不是提交
        if (isComposingEvent(event))
          return
        if (event.ctrlKey || event.metaKey || event.altKey)
          return
        if (event.key === 'Enter') {
          // 多行宿主里回车是换行；禁用与只读没有可提交的编辑；按住不放的连发不是又一次提交；
          // 组合起止之间的回车同样是在选字（React 的合成键盘事件不带 isComposing，靠组合事件记下的这一段兜住）。
          // 不拦缺省行为：放在表单里照常触发隐式提交
          if ((input.as ?? 'input') === 'textarea' || !editable || event.repeat || composeBase.has(event.currentTarget as Element))
            return
          // 现读机器里的值：这一下按键与上一次渲染之间可能还隔着没刷新的输入
          const current = context.get('value')
          prop('onValueCommit')?.(mask ? { value: current, unmaskedValue: applyTextFieldMask(mask, current).unmasked } : { value: current })
          return
        }
        if (event.key !== 'Escape')
          return
        // 不可清空时不吞键：Escape 在输入框里还有外层浮层消解、输入法候选框收起等去处
        if (!canClear)
          return
        // 拦下浏览器自己那套 Escape 行为，部分浏览器会把输入框回滚到默认值
        event.preventDefault()
        send({ type: 'VALUE.CLEAR' })
      },
    }),

    // 装饰段：货币符、单位、图标。名字由 label 部件给，这两段一律不进名字链
    getPrefixProps: () => normalize.element({
      ...parts.prefix.attrs,
      'data-xh-field-affix': 'prefix',
      'aria-hidden': true,
      'data-disabled': dataAttr(disabled),
    }),

    getSuffixProps: () => normalize.element({
      ...parts.suffix.attrs,
      'data-xh-field-affix': 'suffix',
      'aria-hidden': true,
      'data-disabled': dataAttr(disabled),
    }),

    getClearTriggerProps: () => normalize.button({
      ...parts['clear-trigger'].attrs,
      'data-xh-glyph': '',
      'data-xh-action-control': '',
      'data-xh-action-profile': 'field-inset',
      // 字段底是 canvas，清空钮走 ghost 档：透明 → 悬停 100 → 按下 200
      'data-xh-action-variant': 'ghost',
      'data-xh-action-display': 'has-value',
      'data-xh-action-size': prop('size') ?? 'md',
      'data-xh-action-has-value': dataAttr(!empty),
      // Space / Enter 与触屏按住投影 data-pressed，家族的按下面同时认它与指针 :active
      'data-pressed': dataAttr(context.get('pressed')),
      'type': 'button',
      // 不占 Tab 位（键盘用户走 Escape），但读屏按虚拟光标仍找得到它
      'tabindex': -1,
      'aria-label': label.clearTrigger,
      // 没开 clearable 或此刻清不了时按钮收起而不是卸载，节点是作者写的
      'hidden': !canClear || undefined,
      'onPointerDown': (event: PointerEvent) => {
        // 只认主键，右键留给上下文菜单；焦点留在输入框，清完还能接着打字。触屏按下仍要进按压通道
        if (event.button === 0)
          event.preventDefault()
        press.onPointerDown(event)
      },
      'onPointerUp': press.onPointerUp,
      'onPointerCancel': press.onPointerCancel,
      'onKeyDown': press.onKeyDown,
      'onKeyUp': press.onKeyUp,
      'onBlur': press.onBlur,
      'onClick': () => {
        if (!canClear)
          return
        send({ type: 'VALUE.CLEAR' })
        // 按清空钮这一下单独通知：调用方常要在清空后重新查询，只看值变化分不出是清空还是删光了字
        prop('onClear')?.()
        // 清完把焦点送回输入框，接着打字不用再点一次
        scope.getById(ids.input)?.focus()
      },
    }),

    // 在途指示：盒里输入框之后的一枚加载环，由加载环配方画在 ::before 上，随 data-loading 转起来。
    // 对读屏隐藏：在途由输入框的 aria-busy 上报，环本身不说话
    getLoadingProps: () => normalize.element({
      ...parts.loading.attrs,
      'aria-hidden': true,
      'data-xh-loading-ring': '',
      'data-loading': dataAttr(loading),
      // 没在途时收起而不是卸载，节点是作者写的
      'hidden': !loading || undefined,
    }),

    // 字数：数字由作者用 count / maxLength 渲。对读屏隐藏——它是上限的视觉镜像，
    // 每敲一个字就播报一次的活区反而盖住了正在输入的内容
    getCountProps: () => normalize.element({
      ...parts.count.attrs,
      'aria-hidden': true,
      // 没开 showCount 时收起而不是卸载，节点是作者写的
      'hidden': !showCount || undefined,
      'data-disabled': dataAttr(disabled),
      'data-at-max': dataAttr(atLimit),
    }),
  }
}
