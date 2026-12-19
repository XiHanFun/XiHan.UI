/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

/** 只校验值结构，不依赖异步候选树是否已经加载。 */
export function assertCascaderPath(path: unknown): asserts path is readonly string[] {
  // 空数组或不是数组：路径必须至少有一段
  if (!Array.isArray(path) || path.length === 0)
    throw new TypeError('[xh] Cascader 路径必须是非空字符串数组')
  // 逐段检查
  for (let index = 0; index < path.length; index++) {
    // 每一段都得是字符串
    if (typeof path[index] !== 'string')
      throw new TypeError('[xh] Cascader 路径的每一段都必须是字符串')
  }
}

/** 路径编码成 JSON 字符串，作为表单隐藏输入的值；路径不合法会抛错。 */
export function encodeCascaderPath(path: readonly string[]): string {
  assertCascaderPath(path)
  return JSON.stringify(path)
}
