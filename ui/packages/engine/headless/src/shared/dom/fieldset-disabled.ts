/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 只因原生 fieldset 而禁用：组件落在作者写的禁用原生 <fieldset> 里，组件自己、作用域都没禁。
//
// 这时组件照样整体禁用（状态机、aria-disabled、data-disabled 都按禁用走），只有两处例外：
// - fieldset 里的原生表单控件（button / input / select / textarea / fieldset）已由浏览器停用，组件不在它们身上另写 disabled。
//   另写一份的话，撤掉 fieldset 的 disabled 时浏览器当场放开了，组件写的那份却要等重渲才摘，
//   这一拍里同步 focus()、读 FormData 都落空；不写则与原生 fieldset 一样当场恢复。
//   Portal 出去的部件不在 fieldset 里，浏览器管不到，照写 disabled。
// - 往下交给别的组件的禁用（字段交给控件、表单交给字段、按钮组交给段）不带这一份：下面的组件同在那个 fieldset 里，
//   各自认得出来；带下去的话它们只当是自己被禁用，又在原生控件上另写一份。

/**
 * 机器 props 上的保留键：disabled 只因组件落在作者写的禁用原生 fieldset 里，组件自己、作用域都没禁。
 * 由 fillXhConfigDefaults 写入，connect 经 disabledByFieldset 读，用户不写这个键。
 * 定义在这里而不在配置合并里：各组件的 connect 都读它，这个文件不能再往外引，否则经配置合并的类型导入绕回组件成环。
 */
export const FIELDSET_DISABLED_PROP = '~fieldsetDisabled'

/**
 * 组件是否只因落在禁用的原生 fieldset 里而禁用。
 * 传机器的 prop（connect 里的 `service.prop`）；没有状态机的组件直接传并过配置的那份 props。
 */
export function disabledByFieldset(source: ((key: never) => unknown) | object): boolean {
  const value = typeof source === 'function'
    ? (source as (key: string) => unknown)(FIELDSET_DISABLED_PROP)
    : (source as Record<string, unknown>)[FIELDSET_DISABLED_PROP]
  return value === true
}

/**
 * 交给内嵌子机器的 props 里展开它：外层只因原生 fieldset 而禁用时，子机器同样记下来源。
 * 子机器的 disabled 从外层现读、已经是真，配置合并不会再替它记；部件与外层铺在一处（不进 Portal）的子机器才用。
 */
export function forwardFieldsetDisabled(prop: (key: never) => unknown): Record<string, true> {
  return disabledByFieldset(prop) ? { [FIELDSET_DISABLED_PROP]: true } : {}
}
