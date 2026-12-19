/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { NormalizeProps, PropTypes, Scope } from '@xihan-ui/core'
import type { FieldApi, FieldProps } from './field.types'
import { dataAttr, getTabbables } from '@xihan-ui/core'
import { fieldAnatomy } from './field.anatomy'

const parts = fieldAnatomy.build()

// Field 无状态机：把 label / description / error-text 的 id 串到控件上。
export function connectField<T extends PropTypes>(
  props: FieldProps,
  scope: Scope,
  normalize: NormalizeProps<T>,
): FieldApi<T> {
  const invalid = !!props.invalid
  const required = !!props.required
  const disabled = !!props.disabled
  const readOnly = !!props.readOnly
  const ids = scope.ids('field', 'label', 'control', 'description', 'error-text')
  // 作者接管 id 时以作者的为准，label 的 for 随之改写
  const controlId = props.controlId ?? ids.control
  // 名字链与描述链只收在场的部件；错误文案只在 invalid 时进描述链
  const rendered = props.parts
  const labelledBy = rendered?.label === false ? undefined : ids.label
  const describedBy = [
    rendered?.description === false ? null : ids.description,
    invalid && rendered?.errorText !== false ? ids['error-text'] : null,
  ].filter(Boolean).join(' ') || undefined

  /**
   * 库内控件直接放进字段：焦点宿主由字段接线认出，就是本字段里 aria-labelledby 带着本标签 id 的节点。
   * 按文档顺序取第一个此刻落得了焦的：宿主本身可 tab 就是它，否则是它里面第一个可 tab 的节点；
   * 看不见的宿主跳过（有值时被清空钮顶替的日历钮）。宿主都落不了焦时，焦点交给第一个宿主所在控件里
   * 第一个可 tab 的节点（日期的第一段、签名板的第一颗按钮）。一律不触发按钮的激活。
   */
  const focusWiredHost = (event: MouseEvent): void => {
    const label = event.currentTarget as HTMLElement | null
    const root = label?.closest(parts.root.selector)
    // 标签已不在文档里：不处理
    if (!root)
      return
    const hosts = [...root.querySelectorAll<HTMLElement>('[aria-labelledby]')].filter(el =>
      el !== label
      && el.closest(parts.root.selector) === root
      && (el.getAttribute('aria-labelledby') ?? '').split(/\s+/).includes(ids.label))
    // 本字段里没有指向本标签的焦点宿主：不处理
    if (hosts.length === 0)
      return
    const tabbables = getTabbables(root)
    let target: ReturnType<typeof getTabbables>[number] | undefined
    // 按文档顺序找第一个宿主：它自己或里面有可 tab 的节点就取它
    for (const host of hosts) {
      target = tabbables.find(el => host.contains(el))
      // 这个宿主里有可 tab 的节点：就是它，不再看后面的
      if (target)
        break
    }
    // 宿主自己里面都没有可 tab 的节点：从第一个宿主所在的容器逐层往外找，不越过字段根
    for (let box = hosts[0]!.parentElement; !target && box && box !== root; box = box.parentElement) {
      const scope = box
      target = tabbables.find(el => scope.contains(el))
    }
    // 一个能聚焦的节点也没找到：放弃，交给浏览器默认行为
    if (!target)
      return
    event.preventDefault()
    target.focus()
  }

  return {
    invalid,
    required,
    disabled,
    readOnly,
    controlId,
    labelId: ids.label,
    getRootProps: () => normalize.element({
      ...parts.root.attrs,
      'data-disabled': dataAttr(disabled),
      'data-readonly': dataAttr(readOnly),
      'data-invalid': dataAttr(invalid),
      'data-required': dataAttr(required),
    }),
    getLabelProps: () => normalize.label({
      ...parts.label.attrs,
      // 自带 id，供 for 不生效时改用 aria-labelledby 指过来
      'id': ids.label,
      // 库内控件直接放进字段时没有 control 部件，for 无处可指，不写
      'for': rendered?.control === false ? undefined : controlId,
      'data-disabled': dataAttr(disabled),
      'data-readonly': dataAttr(readOnly),
      // 必填星号与无效字色由 label.css 公共层按标签自己的这两位画；root 上的同名两位留给横排布局等规则
      'data-invalid': dataAttr(invalid),
      'data-required': dataAttr(required),
      // for 只对可标注元素生效，而作者把 control 标在 div 上是常态（包一层再放真控件）。
      // 那种情形下点标题聚不了焦，且不报错——替它把焦点送给里面第一个可 tab 的节点。
      // 控件根本身就是真控件时这里查的是它的子节点，查不到东西，浏览器的 for 照旧管用。
      'onClick': (event: MouseEvent) => {
        const control = scope.getById(controlId)
        // 没有 for 指向的 control 节点：改把焦点送给字段里的库内控件
        if (!control) {
          focusWiredHost(event)
          return
        }
        // for 指向弹出式触发钮（select、日期选择器等）时只聚焦、不开合，与原生 select 一致：
        // 浮层展开时按下标题先被判在外面收起，原生激活又会把触发钮点开，标题就永远收不起浮层
        const popup = control.getAttribute('aria-haspopup')
        // for 指向的是弹出式触发钮：只聚焦不激活，免得与浮层的收起打架
        if (popup !== null && popup !== 'false') {
          event.preventDefault()
          control.focus()
          return
        }
        getTabbables(control)[0]?.focus()
      },
    }),
    getControlProps: () => normalize.element({
      ...parts.control.attrs,
      // control 就是作者自己的输入控件，视觉盒由 Field Chrome 家族配方按这三位画：
      // Field 没有 size / variant 轴，固定投 md 与 outline，家族的尺寸私有槽才有值
      'data-xh-field-chrome': '',
      'data-xh-field-size': 'md',
      'data-variant': 'outline',
      'id': controlId,
      // label 的 for 只对可标注元素生效，而作者把 control 标在 div 上是常态
      // （包一层再放原生控件）。那种情形下 for 静默失效，靠这条把名字接回来。
      'aria-labelledby': labelledBy,
      'aria-describedby': describedBy,
      // 显式 true/false，不靠属性缺席表达
      'aria-invalid': invalid ? 'true' : 'false',
      'aria-required': required ? 'true' : 'false',
      'aria-readonly': readOnly ? 'true' : 'false',
      'data-disabled': dataAttr(disabled),
      'data-readonly': dataAttr(readOnly),
      'data-invalid': dataAttr(invalid),
    }),
    getDescriptionProps: () => normalize.element({
      ...parts.description.attrs,
      'id': ids.description,
      'data-disabled': dataAttr(disabled),
    }),
    getErrorTextProps: () => normalize.element({
      ...parts['error-text'].attrs,
      'id': ids['error-text'],
      // 收起时仍留着那一行、原位淡入淡出：退出收起态的公共规则，样子归 description.css
      'data-xh-hidden-visible': '',
      // invalid 翻转时排队播报，不打断当前朗读：一次提交失败会有多个字段同时翻转，
      // 打断式活区只留给表单那一处错误摘要。这段文案同时挂在控件的描述链上，
      // 焦点落到控件时读屏会再念一遍。
      // live 值显式写出：role 隐含的 live 各家读屏落实并不一致
      'role': 'status',
      'aria-live': 'polite',
      // 整句一起念，否则用户只听到半截
      'aria-atomic': 'true',
      'hidden': !invalid || undefined,
    }),
  }
}
