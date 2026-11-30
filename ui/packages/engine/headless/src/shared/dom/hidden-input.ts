/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 表单出口的隐藏输入：录入控件把值交给原生表单提交时铺的那一份 <input type="hidden">，全族一份写法。
// 门禁经 tooling/scripts/lib/connect-getters.mjs 的 SHARED_ATTR_HELPERS 把这里的字面量展开回各组件逐个核。

export interface HiddenInputOptions {
  /** 提交用的字段名；缺省即不产出 name，这份输入不参与提交（复选框没勾上就传 undefined）。 */
  name: string | undefined
  /** 提交的值，已序列化成字符串。 */
  value: string
  /** 禁用的控件不提交值：写原生 disabled。 */
  disabled: boolean
  /** 归属的表单 id（原生 form 属性）；组件没有这一项就不传。 */
  form?: string
}

/** 隐藏输入除部件身份（parts['hidden-input'].attrs）以外的全部属性，组件展开在自己的 getter 里。 */
export function hiddenInputProps(o: HiddenInputOptions): Record<string, unknown> {
  return {
    // type 先于 value 写入：改 type 会重置输入的值
    type: 'hidden',
    name: o.name,
    form: o.form,
    value: o.value,
    disabled: o.disabled || undefined,
  }
}
