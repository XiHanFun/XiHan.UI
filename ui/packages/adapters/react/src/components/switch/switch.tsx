/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Size, Tone } from '@xihan-ui/core'
import type { SwitchApi, SwitchSchema } from '@xihan-ui/headless'
import type { ComponentPropsWithRef, ReactNode } from 'react'
import { switchStructure } from '@xihan-ui/headless'
import { createContext, useContext, useId, useRef } from 'react'
import { useFormReset } from '../../runtime/attach-form-reset'
import { mergeReactProps } from '../../runtime/merge-props'
import { slotPaints } from '../../runtime/slot-content'
import { renderStructure } from '../../runtime/structure'
import { machineHostRef } from '../../runtime/use-machine'
import { useFieldLabelWiring, useFieldStateWiring } from '../field/use-field-control'
import { useFormControlProps } from '../form/use-form-control'
import { useSwitch } from './use-switch'

type SwitchProps = SwitchSchema['props']

/** value 与 defaultChecked 在原生 button 上另有含义，这里由状态机接管。 */
type ButtonProps = Omit<ComponentPropsWithRef<'button'>, 'value' | 'defaultChecked' | 'onChange'>

export interface XhSwitchProps extends ButtonProps {
  /** 不显示出来的名字，写成 aria-label 落在与字段标签同一个部件上；放进字段或渲染了 label 部件时以它们为准。 */
  ariaLabel?: string
  checked?: boolean
  defaultChecked?: boolean
  disabled?: boolean
  readOnly?: boolean
  invalid?: boolean
  required?: boolean
  loading?: boolean
  /** 表单字段名；提供后 hidden-input 才带 name 并参与提交 */
  name?: string
  value?: string
  tone?: Tone
  size?: Size
  onCheckedChange?: SwitchProps['onCheckedChange']
  children?: ReactNode
}

const SwitchApiContext = createContext<SwitchApi | null>(null)

/** 取 XhSwitch 提供的 api；在它之外使用时报错 */
function useSwitchApi(): SwitchApi {
  const api = useContext(SwitchApiContext)
  if (!api)
    throw new Error('[xh] 开关的部件只能渲在 XhSwitch 里')
  return api
}

/** 滑块。 */
function SwitchThumb(): ReactNode {
  return <span {...useSwitchApi().getThumbProps()} />
}

/** 表单影子：单体控件的轨道里没有子部件插槽，作者递不进来，由组件自己渲。 */
function SwitchHiddenInput(): ReactNode {
  return <input {...useSwitchApi().getHiddenInputProps()} />
}

/** 标准结构里各部件对应的组件。 */
const SWITCH_PARTS = {
  'thumb': SwitchThumb,
  'hidden-input': SwitchHiddenInput,
}

/** 开关根：建机器，把字段的说明 / 标签并进按钮的名字，接上表单重置，有文字时再包一层 label。 */
export function XhSwitch({
  ariaLabel,
  checked,
  defaultChecked,
  disabled,
  readOnly,
  invalid,
  required,
  loading,
  name,
  value,
  tone,
  size,
  onCheckedChange,
  children,
  ...rest
}: XhSwitchProps): ReactNode {
  const { api, service } = useSwitch(useFormControlProps({
    ariaLabel,
    checked,
    defaultChecked,
    disabled,
    readOnly,
    invalid,
    required,
    loading,
    name,
    value,
    tone,
    size,
    onCheckedChange,
  } as SwitchProps))

  // 字段的说明与校验状态要落在焦点所在的那颗按钮上：给了文字时封装根是外面那个 <label>，
  // 而读屏只念焦点所在节点的描述
  const fieldWiring = useFieldStateWiring()
  // 字段的标签也得并进名字链，否则按钮的名字里只剩组件自己那段文字
  const fieldLabel = useFieldLabelWiring()
  // 文字那段的 id：按钮按它取名，字段的标签再排到它前面
  const textId = useId()

  // 值攥在机器里，原生 reset 只还原原生控件——不接这条线，点重置什么都不会发生。
  // 锚点取组件渲出来的最外层节点：给了文字时是 <label>，没给时就是那颗按钮
  const rootRef = useRef<HTMLElement | null>(null)
  useFormReset(service, rootRef)

  // children 是轨道旁的文字：<label> 包住两者，点文字即切换。没给文字就只有轨道
  const labelled = slotPaints(children)

  const track = (
    <button
      {...mergeReactProps(
        fieldLabel({
          ...fieldWiring,
          ...api.getRootProps(),
          // 有文字时名字改由它承担；没文字时不写，作者写在组件上的 aria-label 照旧生效
          ...(labelled ? { 'aria-labelledby': textId } : null),
        }),
        rest,
        labelled ? {} : { ref: rootRef },
        // 交节点给机器，认作者写的禁用原生 <fieldset>
        { ref: machineHostRef(service) },
      )}
    >
      <SwitchApiContext value={api}>
        {renderStructure(switchStructure({ hiddenInput: name !== undefined }), SWITCH_PARTS)}
      </SwitchApiContext>
    </button>
  )

  // 没给文字：只渲染轨道按钮
  if (!labelled)
    return track

  return (
    <label {...api.getLabelProps()} ref={rootRef as React.RefObject<HTMLLabelElement>}>
      {track}
      <span {...api.getTextProps()} id={textId}>{children}</span>
    </label>
  )
}

XhSwitch.xhEvents = ['checked-change'] as const
