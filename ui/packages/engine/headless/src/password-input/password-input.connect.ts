/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { NormalizeProps, PropTypes, Service } from '@xihan-ui/core'
import type { PasswordInputApi, PasswordInputSchema } from './password-input.types'
import { dataAttr, isComposingEvent } from '@xihan-ui/core'
import { PASSWORD_INPUT_EN_US } from '../locale/en-US'
import { disabledByFieldset } from '../shared/dom/fieldset-disabled'
import { pressHandlers } from '../shared/press'
import { resolveTranslations } from '../shared/translations'
import { passwordInputAnatomy, passwordInputInputId } from './password-input.anatomy'

const parts = passwordInputAnatomy.build()

/** 强度档位的上限：0 到 4 共五档。 */
const STRENGTH_MAX = 4

/**
 * 从按键事件里读大写锁定的开关。
 * 只有事件对象知道这件事：平台没有"现在查一下修饰键"的接口，所以提示要等用户按下第一个键才亮得起来。
 */
function capsLockOf(event: KeyboardEvent): boolean {
  // 合成事件与个别环境里没有这个方法，读不到就当没开
  return typeof event.getModifierState === 'function' && event.getModifierState('CapsLock')
}

/** 密码框的连接层：从机器状态算出各部件的属性，并把输入、按键、焦点和切换钮的事件送回机器。 */
export function connectPasswordInput<T extends PropTypes>(
  service: Service<PasswordInputSchema>,
  normalize: NormalizeProps<T>,
): PasswordInputApi<T> {
  const { prop, send, context, scope } = service
  const ids = scope.ids(passwordInputAnatomy.name, 'label', 'capsLock')
  // 与机器里放回光标用的是同一份算法
  const inputId = passwordInputInputId(scope)

  const value = context.get('value')
  const revealed = context.get('revealed')
  const capsLock = context.get('capsLock')
  const empty = value === ''
  const disabled = !!prop('disabled')
  // 只因原生 fieldset 而禁用时，里面的原生控件已由浏览器停用，不另写 disabled
  const nativeDisabled = disabled && !disabledByFieldset(prop)
  const readOnly = !!prop('readOnly')
  const invalid = !!prop('invalid')
  const inputType = revealed ? 'text' : 'password'
  // 切换按钮的按压通道：键盘 / 触屏按住期间的按压面，指针按住由 :active 表出，皮肤两者同一档
  const press = pressHandlers(service)

  const label = resolveTranslations(PASSWORD_INPUT_EN_US, prop('translations'))

  const rawStrength = prop('strength')
  const strength = rawStrength == null || !Number.isFinite(rawStrength)
    ? undefined
    : Math.min(Math.max(Math.trunc(rawStrength), 0), STRENGTH_MAX)

  // 状态没变就不送：每敲一个字符都会走一遍这条路
  const syncCapsLock = (event: KeyboardEvent): void => {
    // 组合期间的按键属于输入法候选框：那一刻的 keydown 是合成事件，读出来的锁定态不可信，
    // 据此翻提示会在用户敲候选词时闪一句错的
    if (isComposingEvent(event))
      return
    const on = capsLockOf(event)
    if (on !== capsLock)
      send({ type: 'CAPS_LOCK.SET', on })
  }

  // 形态默认落 outline：不写时 root 如实投影，皮肤不再依赖缺省档
  const variant = prop('variant') ?? 'outline'

  return {
    value,
    empty,
    revealed,
    capsLock,
    disabled,
    readOnly,
    invalid,
    strength,
    inputType,
    capsLockMessage: capsLock ? label.capsLockOn : '',
    setValue: next => send({ type: 'VALUE.SET', value: next }),
    setRevealed: next => send({ type: 'REVEALED.SET', revealed: next }),
    toggleRevealed: () => send({ type: 'REVEALED.TOGGLE' }),

    getRootProps: () => normalize.element({
      ...parts.root.attrs,
      // 三个视觉轴只落在 root，子部件从这里继承皮肤声明的私有槽
      'data-variant': variant,
      'data-tone': prop('tone'),
      'data-size': prop('size'),
      'data-disabled': dataAttr(disabled),
      'data-readonly': dataAttr(readOnly),
      'data-invalid': dataAttr(invalid),
      'data-empty': dataAttr(empty),
    }),

    getLabelProps: () => normalize.label({
      ...parts.label.attrs,
      'id': ids.label,
      // for 指向真正的 input，不是外层包裹节点：指到不可标注的元素上，点标题不会聚焦
      'for': inputId,
      'data-disabled': dataAttr(disabled),
    }),

    // 视觉盒由 Field Chrome 家族画在 control 上：描边、底色与聚焦环归它，框内三件都是透明分段；
    // size 缺省 md，variant 与 root 同源
    getControlProps: () => normalize.element({
      ...parts.control.attrs,
      'data-xh-field-chrome': '',
      'data-xh-field-size': prop('size') ?? 'md',
      'data-variant': variant,
      'data-disabled': dataAttr(disabled),
      'data-readonly': dataAttr(readOnly),
      'data-invalid': dataAttr(invalid),
    }),

    getInputProps: () => normalize.input({
      ...parts.input.attrs,
      'id': inputId,
      // 隐藏态就是原生密码框；显示态换成 text，除此之外两态完全一样
      'type': inputType,
      'name': prop('name'),
      'value': value,
      'placeholder': prop('placeholder'),
      // 密码管理器靠 autocomplete 决定这一格是填旧密码还是存新密码
      'autocomplete': prop('autoComplete') ?? 'current-password',
      // 明文态下 input 就是普通文本框，平台的拼写检查会把框里的内容发去远端服务，
      // 移动端还会给首字母自动大写、按词典自动纠错——三件事都不能落到密码上
      'spellcheck': 'false',
      'autocapitalize': 'off',
      'autocorrect': 'off',
      'disabled': nativeDisabled || undefined,
      'readonly': readOnly || undefined,
      'required': prop('required') || undefined,
      // 作者把 label 换成非 <label> 元素时 for 会失效，这条兜住名字
      'aria-labelledby': prop('labelled') ? ids.label : undefined,
      'aria-label': prop('ariaLabel'),
      // 显式 true/false：省略是没说，显式 false 是明确说了不是
      'aria-invalid': invalid ? 'true' : 'false',
      // 大写锁定亮着时把提示挂进描述：焦点晚于提示出现的用户，进框就能听见
      'aria-describedby': capsLock ? ids.capsLock : undefined,
      // Field Chrome 不读取 password-input anatomy；原生输入角色与单行布局由 Headless 明确投影
      'data-xh-field-input': '',
      'data-xh-field-layout': 'single-line',
      'data-disabled': dataAttr(disabled),
      'data-readonly': dataAttr(readOnly),
      'data-invalid': dataAttr(invalid),
      'onInput': (event: Event) => {
        const el = event.target as HTMLInputElement
        send({ type: 'VALUE.SET', value: el.value })
      },
      // 按下与松开各读一次：按 CapsLock 这一下本身，两个时刻报出来的状态在各平台不一致
      'onKeyDown': syncCapsLock,
      'onKeyUp': syncCapsLock,
      // 焦点走了就熄灭：没有按键就再也读不到状态，留着的那句提示会一直停在过期值上
      'onBlur': () => send({ type: 'CAPS_LOCK.SET', on: false }),
    }),

    // 明暗钮走 Action Control 的 field-inset ghost 档：正方视觉盒、inset 圆角、悬停 100 / 按下 200
    getVisibilityTriggerProps: () => normalize.button({
      ...parts['visibility-trigger'].attrs,
      'data-xh-action-control': '',
      'data-xh-action-profile': 'field-inset',
      'data-xh-action-variant': 'ghost',
      'data-xh-action-display': 'always',
      'data-xh-action-size': prop('size') ?? 'md',
      // 少了 type，按钮落在 form 里会变成 submit
      'type': 'button',
      // 名字随动作走。名字换了就不再加 aria-pressed：两个通道各说各的，
      // 会念成"隐藏密码 已按下"，听的人分不清此刻到底是明是暗
      'aria-label': revealed ? label.visibilityTriggerHide : label.visibilityTriggerShow,
      'aria-controls': inputId,
      // 单体控件走原生 disabled
      'disabled': nativeDisabled || undefined,
      'data-state': revealed ? 'visible' : 'hidden',
      'data-disabled': dataAttr(disabled),
      // Space / Enter 与触屏按住投影 data-pressed，家族的按下面同时认它与指针 :active；
      // 按住途中明暗会翻（Enter 在 keydown 即 click），按压面不随 data-state 丢
      'data-pressed': dataAttr(context.get('pressed')),
      // 不拦 pointerdown：焦点本就该落在按钮上，切完还能接着按第二下。触屏按下照进按压通道
      'onPointerDown': press.onPointerDown,
      'onPointerUp': press.onPointerUp,
      'onPointerCancel': press.onPointerCancel,
      'onKeyDown': press.onKeyDown,
      'onKeyUp': press.onKeyUp,
      'onBlur': press.onBlur,
      // 点击切换明暗；只读不拦，禁用时不切换
      'onClick': () => {
        if (!disabled)
          send({ type: 'REVEALED.TOGGLE' })
      },
    }),

    // 播报区恒在场、恒渲染，只换区内文字：读屏念的是活区域里变动的内容，
    // 拿 hidden 或 display 把区域本身撤下去，再出现时它当作插入了个新节点，多数不念
    getCapsLockIndicatorProps: () => normalize.element({
      ...parts['caps-lock-indicator'].attrs,
      'id': ids.capsLock,
      'role': 'status',
      'aria-live': 'polite',
      // 整段一起念：文案是一句话，只念新增的半句听不懂
      'aria-atomic': 'true',
      'data-state': capsLock ? 'visible' : 'hidden',
    }),

    // 强度条：档位由调用方打分后传进来，这里只负责把它落成读屏读得懂的量表与皮肤抓得住的档位
    getStrengthMeterProps: () => normalize.element({
      ...parts['strength-meter'].attrs,
      'role': 'meter',
      'aria-label': label.strengthMeter,
      'aria-valuemin': 0,
      'aria-valuemax': STRENGTH_MAX,
      'aria-valuenow': strength,
      // 没给 strength 时收起而不是卸载，节点是作者写的
      'hidden': strength === undefined || undefined,
      'data-level': strength === undefined ? undefined : String(strength),
      'data-disabled': dataAttr(disabled),
    }),
  }
}
