/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { PropTypes } from '@xihan-ui/core'
import type { ButtonProps } from '@xihan-ui/headless'
import type { ComponentPropsWithRef, ReactNode } from 'react'
import { buttonMachine, connectButton } from '@xihan-ui/headless'
import { createContext, useContext, useRef } from 'react'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { mergeReactProps } from '../../runtime/merge-props'
import { useNativeEvents } from '../../runtime/native-events'
import { reactNormalize } from '../../runtime/normalize-props'
import { useMachine } from '../../runtime/use-machine'
import { useButtonGroupContext } from '../button-group/context'

/** 从实际调用推导 api 形状，避免再写一遍 normalize 的类型参数。 */
type ReactButtonApi = ReturnType<typeof connectButton<PropTypes>>

const ButtonCtx = createContext<ReactButtonApi | undefined>(undefined)

/** 子部件取按钮上下文；放在 XhButton 之外会抛错。 */
function useButtonApi(): ReactButtonApi {
  const api = useContext(ButtonCtx)
  // 没有上层按钮：用法错误，直接抛出
  if (!api)
    throw new Error('[xh] XhButton 的子部件必须放在 XhButton 里')
  return api
}

export interface XhButtonProps extends Omit<ComponentPropsWithRef<'button'>, 'type'> {
  type?: 'button' | 'submit' | 'reset'
  disabled?: boolean
  loading?: boolean
  iconOnly?: boolean
  fullWidth?: boolean
  variant?: ButtonProps['variant']
  tone?: ButtonProps['tone']
  size?: ButtonProps['size']
  /** 渲染为哪个标签，默认 button；写为 a 时作者自行提供 href。 */
  as?: ButtonProps['as']
  href?: ComponentPropsWithRef<'a'>['href']
  target?: ComponentPropsWithRef<'a'>['target']
  rel?: ComponentPropsWithRef<'a'>['rel']
  /** 写为 a 时让浏览器把链接当下载处理；给字符串即建议的文件名。 */
  download?: ComponentPropsWithRef<'a'>['download']
}

/** 按钮：合并按钮组下发的禁用与形态，建只管按压通道的机器，渲染成 button 或 a。 */
export function XhButton({
  type = 'button',
  disabled,
  loading,
  iconOnly,
  fullWidth,
  variant,
  tone,
  size,
  as = 'button',
  children,
  ...rest
}: XhButtonProps): ReactNode {
  // 外层按钮组禁用时整组一起禁用；段自己写了禁用的仍然禁用。
  // 组的 variant / tone / size 走同一条路下来，段自己写了的优先，组值再压过全局配置的 size
  const group = useButtonGroupContext()
  // 机器只承载按压通道；全局配置（size）由 useMachine 那一处并入。
  // 开发期挂载后据根节点判断仅图标的按钮有没有可及名
  const rootRef = useRef<HTMLElement | null>(null)
  const service = useMachine(buttonMachine, () => ({
    type,
    disabled: disabled || !!group?.disabled,
    loading,
    iconOnly,
    fullWidth,
    variant: variant ?? group?.variant,
    tone: tone ?? group?.tone,
    size: size ?? group?.size,
    as,
  } as ButtonProps), {
    fieldset: useFieldsetDisabled,
    host: rootRef,
    onCreate: (svc) => {
      svc.refs.set('getRootEl', () => rootRef.current)
    },
  })
  const api = connectButton(service, reactNormalize)
  // 连接层的 onClick 在载入态里调 stopImmediatePropagation 把同节点上作者的处理器一并拦下。
  // 那是 DOM 语义：React 的合成事件既没有这个方法，两个处理器也早被合成一条链，拦不住。
  // 装成原生监听器之后，事件在节点上就被截住、根本到不了 React 委派的那一层
  const bind = useNativeEvents(api.getRootProps())
  const Tag = as as 'button' | 'a'
  return (
    <ButtonCtx value={api}>
      <Tag {...mergeReactProps(bind.attrs, rest, { ref: bind.ref }, { ref: rootRef })}>
        {children}
      </Tag>
    </ButtonCtx>
  )
}

export interface XhButtonLabelProps extends ComponentPropsWithRef<'span'> {}
/** 文字部件：渲染为 span。 */
export function XhButtonLabel({ children, ...rest }: XhButtonLabelProps): ReactNode {
  const api = useButtonApi()
  return <span {...mergeReactProps(api.getLabelProps(), rest)}>{children}</span>
}

export interface XhButtonPrefixProps extends ComponentPropsWithRef<'span'> {}
/** 前缀部件（如图标）：渲染为 span，对读屏隐藏。 */
export function XhButtonPrefix({ children, ...rest }: XhButtonPrefixProps): ReactNode {
  const api = useButtonApi()
  return <span {...mergeReactProps(api.getPrefixProps(), rest)}>{children}</span>
}

export interface XhButtonSuffixProps extends ComponentPropsWithRef<'span'> {}
/** 后缀部件（如图标）：渲染为 span，对读屏隐藏。 */
export function XhButtonSuffix({ children, ...rest }: XhButtonSuffixProps): ReactNode {
  const api = useButtonApi()
  return <span {...mergeReactProps(api.getSuffixProps(), rest)}>{children}</span>
}

export interface XhButtonIndicatorProps extends ComponentPropsWithRef<'span'> {}
/** 载入态的旋转标记；皮肤为它挂载旋转动画，作者只需放置位置。 */
export function XhButtonIndicator({ children, ...rest }: XhButtonIndicatorProps): ReactNode {
  const api = useButtonApi()
  return <span {...mergeReactProps(api.getIndicatorProps(), rest)}>{children}</span>
}
