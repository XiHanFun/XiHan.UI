/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 着色器程序：编译、链接、uniform 与 attribute 位置缓存。
// 编译失败不抛异常——一张背景画不出来不该把宿主组件带崩，走诊断通道报出来再降级。

import type { UniformValue } from '../types'
import { DIAGNOSTIC_CODES, reportDiagnostic } from '@xihan-ui/core'

export interface GlProgram {
  readonly handle: WebGLProgram
  readonly uniform: (name: string, value: UniformValue) => void
  readonly attrib: (name: string) => number
  readonly dispose: () => void
}

/** 编译一个着色器；失败时发诊断、释放着色器并返回 null。 */
function compile(gl: WebGL2RenderingContext, type: number, source: string, label: string): WebGLShader | null {
  const shader = gl.createShader(type)
  // 建不出着色器对象（如上下文已失效）
  if (shader === null)
    return null
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  // 编译没通过：把着色器日志写进诊断，释放后放弃
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    reportDiagnostic({
      code: DIAGNOSTIC_CODES.warn,
      level: 'error',
      message: `[backgrounds] 着色器编译失败（${label}）：${gl.getShaderInfoLog(shader) ?? ''}`,
    })
    gl.deleteShader(shader)
    return null
  }
  return shader
}

/** 编译并链接一对着色器，返回带 uniform / attrib 位置缓存的程序封装；任何一步失败返回 null，且已清掉中间资源。 */
export function createProgram(
  gl: WebGL2RenderingContext,
  vertexSource: string,
  fragmentSource: string,
  label: string,
): GlProgram | null {
  const vs = compile(gl, gl.VERTEX_SHADER, vertexSource, `${label}/vertex`)
  const fs = compile(gl, gl.FRAGMENT_SHADER, fragmentSource, `${label}/fragment`)
  // 有一个没编译成功：把另一个已建好的释放掉再放弃
  if (vs === null || fs === null) {
    if (vs !== null)
      gl.deleteShader(vs)
    if (fs !== null)
      gl.deleteShader(fs)
    return null
  }

  const handle = gl.createProgram()
  // 建不出程序对象：释放两个着色器后放弃
  if (handle === null) {
    gl.deleteShader(vs)
    gl.deleteShader(fs)
    return null
  }

  gl.attachShader(handle, vs)
  gl.attachShader(handle, fs)
  gl.linkProgram(handle)
  gl.deleteShader(vs)
  gl.deleteShader(fs)

  // 链接失败：报告日志并释放程序
  if (!gl.getProgramParameter(handle, gl.LINK_STATUS)) {
    reportDiagnostic({
      code: DIAGNOSTIC_CODES.warn,
      level: 'error',
      message: `[backgrounds] 着色器链接失败（${label}）：${gl.getProgramInfoLog(handle) ?? ''}`,
    })
    gl.deleteProgram(handle)
    return null
  }

  const uniforms = new Map<string, WebGLUniformLocation | null>()
  const attribs = new Map<string, number>()

  return {
    handle,
    // 按值的形状写 uniform：数字写 float，数组按长度 2 / 3 / 4 写对应向量；着色器里没有的变量静默忽略
    uniform(name: string, value: UniformValue): void {
      // 位置只查一次并缓存（查不到的 null 也缓存）
      if (!uniforms.has(name))
        uniforms.set(name, gl.getUniformLocation(handle, name))
      const loc = uniforms.get(name)
      // 着色器里没有这个变量（名字不对或被优化掉）：无需写
      if (loc === null || loc === undefined)
        return
      // 单个数字
      if (typeof value === 'number') {
        gl.uniform1f(loc, value)
        return
      }
      // 向量按分量个数写；其他长度不支持，忽略
      switch (value.length) {
        case 2:
          gl.uniform2f(loc, value[0]!, value[1]!)
          break
        case 3:
          gl.uniform3f(loc, value[0]!, value[1]!, value[2]!)
          break
        case 4:
          gl.uniform4f(loc, value[0]!, value[1]!, value[2]!, value[3]!)
          break
        default:
          break
      }
    },
    // 取属性位置并缓存；找不到返回 -1
    attrib(name: string): number {
      // 第一次查询才问 GL
      if (!attribs.has(name))
        attribs.set(name, gl.getAttribLocation(handle, name))
      return attribs.get(name) ?? -1
    },
    // 释放 GL 程序
    dispose(): void {
      gl.deleteProgram(handle)
    },
  }
}
