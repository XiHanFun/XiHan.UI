/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Size, Tone } from '@xihan-ui/core'
import type { SwitchApi, SwitchSchema } from '@xihan-ui/headless'
import type { InjectionKey, PropType, Ref } from 'vue'
import type { PayloadOf } from '../../runtime/payload'
import type { PropsOf } from '../../runtime/props-of'
import { switchStructure } from '@xihan-ui/headless'
import { defineComponent, h, inject, provide, useId } from 'vue'
import { slotPaints } from '../../runtime/slot-content'
import { renderStructure } from '../../runtime/structure'
import { useFieldLabelWiring, useFieldStateWiring } from '../field/use-field-control'
import { useFormControlProps } from '../form/use-form-control'
import { useSwitch } from './use-switch'

type SwitchProps = SwitchSchema['props']

const SWITCH_API: InjectionKey<Readonly<Ref<SwitchApi>>> = Symbol('XhSwitchApi')

/** 取 XhSwitch 提供的 api；在它之外使用时报错 */
function useSwitchApi(): Readonly<Ref<SwitchApi>> {
  const api = inject(SWITCH_API)
  if (!api)
    throw new Error('[xh] 开关的部件只能渲在 XhSwitch 里')
  return api
}

/** 滑块。 */
const SwitchThumb = defineComponent({
  name: 'XhSwitchThumb',
  // 渲染带滑块属性的 span
  setup() {
    const api = useSwitchApi()
    return () => h('span', api.value.getThumbProps())
  },
})

/** 表单影子：单体控件的轨道里没有子部件插槽，作者递不进来，由组件自己渲。 */
const SwitchHiddenInput = defineComponent({
  name: 'XhSwitchHiddenInput',
  // 渲染带表单影子属性的 input
  setup() {
    const api = useSwitchApi()
    return () => h('input', api.value.getHiddenInputProps())
  },
})

/** 标准结构里各部件对应的组件。 */
const SWITCH_PARTS = {
  'thumb': SwitchThumb,
  'hidden-input': SwitchHiddenInput,
}

export const XhSwitch = defineComponent({
  name: 'XhSwitch',
  props: {
    /** 不显示出来的名字，写成 aria-label 落在与字段标签同一个部件上；放进字段或渲染了 label 部件时以它们为准。 */
    ariaLabel: { type: String },
    checked: { type: Boolean, default: undefined },
    defaultChecked: { type: Boolean, default: undefined },
    disabled: { type: Boolean, default: undefined },
    readOnly: { type: Boolean, default: undefined },
    invalid: { type: Boolean, default: undefined },
    required: { type: Boolean, default: undefined },
    loading: { type: Boolean, default: undefined },
    /** 表单字段名；提供后 hidden-input 才带 name 并参与提交 */
    name: { type: String },
    value: { type: String },
    tone: String as PropType<Tone>,
    size: String as PropType<Size>,
  },
  // checked-change 携带 { checked }，update:checked 携带裸布尔
  emits: {
    'checked-change': (_details: PayloadOf<SwitchProps, 'onCheckedChange'>) => true,
    'update:checked': (_checked: PayloadOf<SwitchProps, 'onCheckedChange'>['checked']) => true,
  },
  // 依次做：把机器的勾选变化转成组件事件、建机器并提供给子部件、接字段的说明 / 标签、渲染轨道，有文字时再包一层 label
  setup(props, { emit, slots }) {
    const notify: SwitchProps['onCheckedChange'] = (details) => {
      emit('checked-change', details)
      emit('update:checked', details.checked)
    }
    const { api } = useSwitch(useFormControlProps(props) as SwitchProps, notify)
    provide(SWITCH_API, api)
    // 字段的说明与校验状态要落在焦点所在的那颗按钮上：给了文字时封装根是外面那个 <label>，
    // XhFieldControl 把整份接线合在它身上，而读屏只念焦点所在节点的描述
    const fieldWiring = useFieldStateWiring()
    // 字段的标签也得并进名字链，否则按钮的名字里只剩组件自己那段文字
    const fieldLabel = useFieldLabelWiring()
    // 文字那段的 id：按钮按它取名，字段的标签再排到它前面
    const textId = useId()
    // 表单影子由组件自己渲染：单体控件的轨道里没有子部件插槽，作者递不进来。
    // 给了 name 才有这个节点——type=hidden 不是交互内容，放进 button 里是合法的
    return () => {
      // 默认插槽是轨道旁的文字：<label> 包住两者，点文字即切换。没给文字就只有轨道
      const text = slots.default?.()
      const labelled = slotPaints(text)
      const track = h('button', fieldLabel.value({
        ...fieldWiring.value,
        ...api.value.getRootProps(),
        // 有文字时名字改由它承担；没文字时不写，作者写在组件上的 aria-label 照旧生效
        ...(labelled ? { 'aria-labelledby': textId } : null),
      }), renderStructure(switchStructure({ hiddenInput: props.name !== undefined }), SWITCH_PARTS))
      // 没给文字：只渲染轨道按钮
      if (!labelled)
        return track
      return h('label', api.value.getLabelProps(), [
        track,
        h('span', { ...api.value.getTextProps(), id: textId }, text),
      ])
    }
  },
})

// 各组件接受的 props，与 React 同名
export type XhSwitchProps = PropsOf<typeof XhSwitch>
