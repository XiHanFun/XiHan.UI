/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { NormalizeProps, PropTypes, Service } from '@xihan-ui/core'
import type { ButtonApi, ButtonSchema } from './button.types'
import { dataAttr } from '@xihan-ui/core'
import { disabledByFieldset } from '../shared/dom/fieldset-disabled'
import { pressHandlers } from '../shared/press'
import { buttonAnatomy } from './button.anatomy'

const parts = buttonAnatomy.build()

// Button 没有业务状态：禁用 / 加载来自 props 与原生伪类，机器只承载按压通道。
export function connectButton<T extends PropTypes>(
  service: Service<ButtonSchema>,
  normalize: NormalizeProps<T>,
): ButtonApi<T> {
  const { prop, context } = service
  const disabled = !!prop('disabled')
  // 只因原生 fieldset 而禁用时，里面的原生控件已由浏览器停用，不另写 disabled
  const nativeDisabled = disabled && !disabledByFieldset(prop)
  const loading = !!prop('loading')
  const interactive = !disabled && !loading
  const iconOnly = !!prop('iconOnly')
  const size = prop('size')
  // 缺省形态显式落 solid：只有 Button 缺省品牌实心，其余触发器缺省中性
  const variant = prop('variant') ?? 'solid'
  // 渲染成链接时没有原生 type 与原生 disabled 可用，两件事都改走 ARIA
  const nativeButton = (prop('as') ?? 'button') === 'button'
  // 键盘 / 触屏按住期间的按压面；指针按住由 :active 表出，皮肤两者同一档
  const press = pressHandlers(service)

  return {
    disabled,
    loading,
    getRootProps: () => normalize.button({
      ...parts.root.attrs,
      'type': nativeButton ? (prop('type') ?? 'button') : undefined,
      // 真 disabled 用原生（会丢焦点）；loading 用 aria-disabled + 拦截事件（保留焦点）。
      // 链接上这两条原生属性都不成立，禁用一并落到 aria-disabled 上
      'disabled': (nativeButton && nativeDisabled) || undefined,
      'aria-disabled': (loading || (!nativeButton && disabled)) ? 'true' : undefined,
      // 在途要报 busy：aria-disabled 说的是「现在按不动」，aria-busy 说的是「这块还在更新」，
      // 两件事都成立。同族的 switch / popconfirm / table 都发这一条
      'aria-busy': loading ? 'true' : undefined,
      // Family Recipe 只需要稳定的视觉角色事实；具体尺寸与状态值全部由样式层配方决定。
      // 六种形态的底 / 前景 / 描边由家族形态矩阵按 data-xh-action-variant 给出，皮肤只桥接海拔与高光
      'data-xh-action-control': '',
      'data-xh-action-profile': iconOnly ? 'icon' : 'text',
      'data-xh-action-display': 'always',
      'data-xh-action-size': size ?? 'md',
      'data-xh-action-variant': variant,
      // 实心档是一块彩色面：面内的内容成为墨色域，作者塞进来的描边、淡底与焦点环取这块面的墨色
      'data-xh-ink-surface': dataAttr(variant === 'solid'),
      'data-variant': variant,
      'data-tone': prop('tone'),
      'data-size': size,
      'data-disabled': dataAttr(disabled),
      'data-loading': dataAttr(loading),
      'data-icon-only': dataAttr(iconOnly),
      'data-full-width': dataAttr(!!prop('fullWidth')),
      'data-pressed': dataAttr(context.get('pressed')),
      // 载入或禁用时拦掉点击（保留焦点）：阻止默认行为，同节点上作者的处理器也不再执行
      'onClick': (e: Event) => {
        // 可交互：放行点击
        if (interactive)
          return
        e.preventDefault()
        // 用 stopImmediatePropagation，同节点上作者的处理器也一并拦下
        e.stopImmediatePropagation()
      },
      'onKeyDown': press.onKeyDown,
      'onKeyUp': press.onKeyUp,
      'onBlur': press.onBlur,
      'onPointerDown': press.onPointerDown,
      'onPointerUp': press.onPointerUp,
      'onPointerCancel': press.onPointerCancel,
    }),
    getLabelProps: () => normalize.element({ ...parts.label.attrs }),
    // 在途指示压在钮上：部件空着时由加载环配方画环，进入在途一个 micro 之后才淡入
    getIndicatorProps: () => normalize.element({
      ...parts.indicator.attrs,
      'aria-hidden': true,
      'data-xh-loading-ring': 'overlay',
      'data-loading': dataAttr(loading),
    }),
    getPrefixProps: () => normalize.element({ ...parts.prefix.attrs, 'aria-hidden': true }),
    getSuffixProps: () => normalize.element({ ...parts.suffix.attrs, 'aria-hidden': true }),
  }
}
