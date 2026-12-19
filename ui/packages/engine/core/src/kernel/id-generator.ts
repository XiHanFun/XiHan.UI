/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// id 生成端口 + 计数器回退实现。SSR 安全的实现（如 Vue 的 useId）由适配器注入。

export interface IdGenerator {
  /** 生成一个组件实例级的 scope id。 */
  scopeId: () => string
  /** 由 scopeId 派生 part id，格式固定 `${component}:${scopeId}:${part}`。 */
  partId: (component: string, scopeId: string, part: string) => string
}

/** 部件 id：组件名、作用域 id、部件名拼成，同一作用域里同一部件始终得到同一个 id。 */
function partIdOf(component: string, scopeId: string, part: string): string {
  return `${component}:${scopeId}:${part}`
}

// 计数器必须在模块级：调用点大多每个组件实例新建一个生成器，计数器若随生成器走，
// 各实例的首个 scopeId 都是 'xh-1'，DOM id 撞车会让 aria-controls / aria-labelledby 串到别的实例。
let counter = 0

/** 基名由宿主给定的生成器：Vue 与 React 拿框架的 useId 作基名，服务端直出与水合时两边的 id 一致。 */
export function createFixedIdGenerator(base: string): IdGenerator {
  return {
    scopeId: () => base,
    partId: partIdOf,
  }
}

/**
 * 创建递增计数的 id 生成器：每个作用域拿到 prefix-序号，部件 id 由作用域 id 派生。
 * 用于测试与 vanilla 场景；计数不跨端一致，不可用于 SSR。
 * @param prefix scope id 前缀，默认 'xh'。
 */
export function createCounterIdGenerator(prefix = 'xh'): IdGenerator {
  return {
    scopeId: () => `${prefix}-${++counter}`,
    partId: partIdOf,
  }
}
