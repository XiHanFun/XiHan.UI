/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Size, Tone } from '@xihan-ui/core'
import type { CheckboxApi, CheckboxCheckedState, CheckboxSchema } from '@xihan-ui/headless'
import type { ComponentPropsWithRef, ReactNode, RefObject } from 'react'
import { checkboxStructure } from '@xihan-ui/headless'
import { createContext, useContext, useId, useRef } from 'react'
import { useFormReset } from '../../runtime/attach-form-reset'
import { mergeReactProps } from '../../runtime/merge-props'
import { slotPaints } from '../../runtime/slot-content'
import { renderStructure } from '../../runtime/structure'
import { machineHostRef } from '../../runtime/use-machine'
import { useFieldLabelWiring, useFieldStateWiring } from '../field/use-field-control'
import { useFormControlProps } from '../form/use-form-control'
import { useCheckbox } from './use-checkbox'

type CheckboxProps = CheckboxSchema['props']

/** value、checked 与 defaultChecked 在原生 button 上另有含义，这里由状态机接管。 */
type ButtonProps = Omit<ComponentPropsWithRef<'button'>, 'value' | 'defaultChecked' | 'onChange'>

export interface XhCheckboxProps extends ButtonProps {
  /** 不显示出来的名字，写成 aria-label 落在与字段标签同一个部件上；放进字段或渲染了 label 部件时以它们为准。 */
  ariaLabel?: string
  /** 三态：true / false / 'indeterminate'。半选只能由外部提供，点击不会切换到该态。 */
  checked?: CheckboxCheckedState
  defaultChecked?: CheckboxCheckedState
  disabled?: boolean
  readOnly?: boolean
  invalid?: boolean
  required?: boolean
  /** 表单字段名；提供后 hidden-input 才带 name 并参与提交 */
  name?: string
  value?: string
  tone?: Tone
  size?: Size
  onCheckedChange?: CheckboxProps['onCheckedChange']
  /** 方框中的图形；未写时由皮肤绘制勾选标记。 */
  indicator?: ReactNode
  /** 方框旁的文字；未写时只有一个方框。 */
  children?: ReactNode
}

const CheckboxApiContext = createContext<CheckboxApi | null>(null)

/** 取所在复选框的 api；部件只能渲在 XhCheckbox 里。 */
function useCheckboxApi(): CheckboxApi {
  const api = useContext(CheckboxApiContext)
  // 不在 XhCheckbox 里：直接抛错
  if (!api)
    throw new Error('[xh] 复选框的部件只能渲在 XhCheckbox 里')
  return api
}

/** 勾选标记：作者给了 indicator 时装它，没给时由皮肤画勾。 */
function CheckboxIndicator({ children }: { children?: ReactNode }): ReactNode {
  return <span {...useCheckboxApi().getIndicatorProps()}>{children}</span>
}

/** 表单影子：单体控件的方框里没有子部件插槽，作者递不进来，由组件自己渲。 */
function CheckboxHiddenInput(): ReactNode {
  return <input {...useCheckboxApi().getHiddenInputProps()} />
}

/** 标准结构里各部件对应的组件。 */
const CHECKBOX_PARTS = {
  'indicator': CheckboxIndicator,
  'hidden-input': CheckboxHiddenInput,
}

/**
 * 复选框：并入表单字段接线后起机器，渲出方框按钮与标准结构（勾选标记、表单影子）；
 * 给了文字时再外包一层 label，点文字也能切换。
 */
export function XhCheckbox({
  ariaLabel,
  checked,
  defaultChecked,
  disabled,
  readOnly,
  invalid,
  required,
  name,
  value,
  tone,
  size,
  onCheckedChange,
  indicator,
  children,
  ...rest
}: XhCheckboxProps): ReactNode {
  const { api, service } = useCheckbox(useFormControlProps({
    ariaLabel,
    checked,
    defaultChecked,
    disabled,
    readOnly,
    invalid,
    required,
    name,
    value,
    tone,
    size,
    onCheckedChange,
  } as CheckboxProps))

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

  // children 是方框旁的文字：<label> 包住两者，点文字即切换。没给文字就只有方框
  const labelled = slotPaints(children)

  const box = (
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
      <CheckboxApiContext value={api}>
        {renderStructure(
          checkboxStructure({ hiddenInput: name !== undefined, slotted: slot => slot === 'indicator' && indicator != null }),
          CHECKBOX_PARTS,
          node => (node.slot?.name === 'indicator' ? indicator : undefined),
        )}
      </CheckboxApiContext>
    </button>
  )

  // 没给文字：只有方框按钮
  if (!labelled)
    return box

  return (
    <label {...api.getLabelProps()} ref={rootRef as RefObject<HTMLLabelElement>}>
      {box}
      <span {...api.getTextProps()} id={textId}>{children}</span>
    </label>
  )
}

XhCheckbox.xhEvents = ['checked-change'] as const
