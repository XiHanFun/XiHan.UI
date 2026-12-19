/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { NormalizeProps, PropTypes, Service } from '@xihan-ui/core'
import type { ClipboardApi, ClipboardSchema } from './clipboard.types'
import { dataAttr } from '@xihan-ui/core'
import { CLIPBOARD_EN_US } from '../locale/en-US'
import { disabledByFieldset } from '../shared/dom/fieldset-disabled'
import { pressHandlers } from '../shared/press'
import { resolveTranslations } from '../shared/translations'
import { clipboardAnatomy } from './clipboard.anatomy'

const parts = clipboardAnatomy.build()

/** 剪贴板的 connect：算出状态、禁用与播报文字，再产出各部件的属性与事件。 */
export function connectClipboard<T extends PropTypes>(
  service: Service<ClipboardSchema>,
  normalize: NormalizeProps<T>,
): ClipboardApi<T> {
  const { state, context, prop, send, scope } = service
  const ids = scope.ids('clipboard', 'label', 'input')

  const status = state.get()
  const copying = status === 'copying'
  const copied = status === 'copied'
  const value = prop('value') ?? ''
  const disabled = !!prop('disabled')
  // 只因原生 fieldset 而禁用时，里面的原生控件已由浏览器停用，不另写 disabled
  const nativeDisabled = disabled && !disabledByFieldset(prop)
  const translations = resolveTranslations(CLIPBOARD_EN_US, prop('translations'))
  // 缺省中性淡底（只有 Button 缺省品牌实心）
  const variant = prop('variant') ?? 'subtle'
  // 播报区只在成功那一档有话说；平时是空串，读屏不会念一段旧文案
  const announcement = copied ? translations.copied : ''
  // 复制按钮键盘 / 触屏按住期间的按压面；指针按住由 :active 表出，皮肤两者同一档
  const press = pressHandlers(service)

  return {
    status,
    disabled,
    announcement,
    copied,
    value,
    copy: () => send({ type: 'COPY.TRIGGER' }),

    getRootProps: () => normalize.element({
      ...parts.root.attrs,
      // 三个视觉轴落在根上，复制按钮沿继承流取值；variant 缺省显式落 subtle
      'data-variant': variant,
      'data-tone': prop('tone'),
      'data-size': prop('size'),
      'data-state': status,
      'data-copied': dataAttr(copied),
      'data-disabled': dataAttr(disabled),
    }),

    getLabelProps: () => normalize.label({
      ...parts.label.attrs,
      'id': ids.label,
      // for 须指向真正的 input，指到外层包裹会丢掉名字与聚焦
      'for': ids.input,
      'data-state': status,
    }),

    getControlProps: () => normalize.element({
      ...parts.control.attrs,
      'data-state': status,
    }),

    getInputProps: () => normalize.input({
      ...parts.input.attrs,
      'id': ids.input,
      'type': 'text',
      'value': value,
      // 用 readonly 不用 disabled，disabled 会让框选不中、Ctrl/Cmd+C 走不通
      'readonly': true,
      // 作者把 label 换成非 <label> 元素时 for 会失效，这条兜住名字
      'aria-labelledby': prop('labelled') ? ids.label : undefined,
      'data-state': status,
      'onFocus': (event: FocusEvent) => {
        // 聚焦即全选；读事件目标节点，connect 求值期不得查 DOM
        const el = event.currentTarget as HTMLInputElement | null
        el?.select?.()
      },
    }),

    getCopyTriggerProps: () => normalize.button({
      ...parts['copy-trigger'].attrs,
      // 不给 type 会在 form 里变成 submit，Enter 直接提交表单
      'type': 'button',
      'aria-disabled': copying ? 'true' : undefined,
      'aria-busy': copying ? 'true' : undefined,
      // 单体原生控件用原生 disabled：它本就不该被聚焦，也不该派 click
      'disabled': nativeDisabled || undefined,
      // 按钮里只放一个图标时没有可见文字，可及名字只能由这里给。
      // 不给缺省值：按钮上多半写着可见的「复制」，凭空盖一个名字会让读屏念的与屏上写的对不上
      'aria-label': translations.copy,
      'data-state': status,
      'data-copied': dataAttr(copied),
      'data-disabled': dataAttr(disabled),
      'data-loading': dataAttr(copying),
      // 写入在途：加载环配方把环压在钮正中，进入在途一个 micro 之后才淡入
      'data-xh-loading-ring': 'overlay',
      // 定尺的独立动作按钮：盒型、四态面与 0.97 按压由家族配方按 data-xh-action-variant 给出
      'data-xh-action-control': '',
      'data-xh-action-profile': 'text',
      'data-xh-action-display': 'always',
      'data-xh-action-size': prop('size') ?? 'md',
      'data-xh-action-variant': variant,
      'data-xh-ink-surface': dataAttr(variant === 'solid'),
      'data-pressed': dataAttr(context.get('pressed')),
      'onClick': () => send({ type: 'COPY.TRIGGER' }),
      'onKeyDown': press.onKeyDown,
      'onKeyUp': press.onKeyUp,
      'onBlur': press.onBlur,
      'onPointerDown': press.onPointerDown,
      'onPointerUp': press.onPointerUp,
      'onPointerCancel': press.onPointerCancel,
    }),

    /**
     * 两侧指示器常挂并叠在同一格，非当前侧仅从视觉与无障碍树中收起，保留宽度避免切换抖动。
     * 这里的 data-copied 是调用方声明的所属侧，与 root / trigger 上表示当前状态的同名属性不同义。
     */
    getIndicatorProps: indicator => normalize.element({
      ...parts.indicator.attrs,
      'data-state': status,
      'data-copied': dataAttr(indicator.copied),
      'aria-hidden': indicator.copied !== copied || undefined,
    }),

    // 复制成功的文字回执：换色与换图标读屏都拿不到，这一处是唯一的通道
    getStatusProps: () => normalize.element({
      ...parts.status.attrs,
      'data-xh-visually-hidden': '',
      'role': 'status',
      'aria-live': 'polite',
      'aria-atomic': 'true',
      'data-state': status,
    }),
  }
}
