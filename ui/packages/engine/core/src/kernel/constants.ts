/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 属性名 / 事件名常量。

// —— 公共样式接口 ——
export const DATA_SCOPE = 'data-scope' // 组件名，如 dialog
export const DATA_PART = 'data-part' // 部件名，如 content

/**
 * 皮肤的挂载类前缀：每个角色节点另带 `xh-scope-<组件名>`，与 data-scope 一一对应。
 * 皮肤产物以它领头（与属性选择器同为 (0,1,0)，层叠不变）：浏览器按类名给规则分桶，
 * 而属性选择器只按属性名分桶——几千条皮肤规则都以 [data-scope] 领头时，
 * 每个带 data-scope 的节点每次样式重算都要逐条试一遍。
 */
export const SCOPE_CLASS_PREFIX = 'xh-scope-'

/** 组件名对应的挂载类，如 dialog → xh-scope-dialog。 */
export function scopeClass(scope: string): string {
  return SCOPE_CLASS_PREFIX + scope
}

/**
 * 去掉 class 串里的挂载类，其余词原样保留。asChild 把部件属性合进自带解剖的子节点时用：
 * data-scope 让位给子节点自己的，挂载类也得一起让位，否则一个节点会同时吃两个组件的皮肤。
 */
export function stripScopeClass(value: string): string {
  return value.split(/\s+/).filter(token => token && !token.startsWith(SCOPE_CLASS_PREFIX)).join(' ')
}

/**
 * 角色标记：解剖两位、家族标记（data-xh-*）与随视觉盒走的形态轴（data-variant）。
 * 部件属性合进自带解剖的节点时这些都要让位：家族标记会在封装自己的视觉盒外再画一层壳，
 * 形态轴会盖掉封装根上作者写的那一档。
 */
export function isRoleMarker(key: string): boolean {
  return key === DATA_SCOPE || key === DATA_PART || key === 'data-variant' || key.startsWith('data-xh-')
}

/**
 * 摘掉一份部件属性里的角色标记，挂载类随 data-scope 一起让位：classKey 那一项只留作者写的类。
 * 部件用 data-xh-own 点名的那个属性（值就是属性名）只说它自己，也不带走：提示、悬浮卡片、右键菜单的触发器
 * 用它点名 data-disabled，那里关掉的只是浮层、节点照常可用，而皮肤见到 data-disabled 就画成禁用，落上去会让可用的按钮变灰。
 *
 * @param props 部件属性
 * @param classKey 这一端放类名的键（Vue 与 Web Components 是 class，React 是 className）
 * @param toClassString 把类名值换成串；Vue 的类名可以是数组或对象，交它自己的 normalizeClass。缺省只认字符串
 */
export function withoutRoleMarkers(
  props: Record<string, unknown>,
  classKey: 'class' | 'className',
  toClassString: (value: unknown) => string = value => (typeof value === 'string' ? value : ''),
): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  // 逐项复制，角色标记不带走
  for (const [key, value] of Object.entries(props)) {
    // data-scope / data-part 这类角色标记让位给调用方；部件点名只说自己的那个属性也留下，由节点自己说了算
    if (isRoleMarker(key) || key === props['data-xh-own'])
      continue
    // 类名项：去掉皮肤挂载类，只留作者自己写的
    if (key === classKey) {
      const extra = stripScopeClass(toClassString(value))
      // 除了挂载类还有作者的类才保留这一项
      if (extra)
        out[key] = extra
      continue
    }
    out[key] = value
  }
  return out
}

// —— core 自用的内部标记（不作为公共样式接口）——
export const DATA_FOCUS_GUARD = 'data-xh-focus-guard'
/**
 * 带此属性的元素及其后代不被 hideOutside 藏起（不打 aria-hidden），其祖先只递归不整块罩住。
 * 属性名沿用早先打 inert 时的叫法，语义仍是「不随模态背景一起失活」。
 */
export const DATA_INERT_EXEMPT = 'data-xh-inert-exempt'

// —— 结构落点 ——
/** body 末尾单一 portal 落点的 id。 */
export const PORTAL_ROOT_ID = 'xh-portal-root'

// —— 内部 CustomEvent 名 ——
export const EV_ESCAPE_KEY_DOWN = 'xh.dismiss.escapeKeyDown'
export const EV_POINTER_DOWN_OUTSIDE = 'xh.dismiss.pointerDownOutside'
export const EV_FOCUS_OUTSIDE = 'xh.dismiss.focusOutside'
export const EV_INTERACT_OUTSIDE = 'xh.dismiss.interactOutside'
export const EV_MOUNT_AUTO_FOCUS = 'xh.focusScope.mountAutoFocus'
export const EV_UNMOUNT_AUTO_FOCUS = 'xh.focusScope.unmountAutoFocus'
