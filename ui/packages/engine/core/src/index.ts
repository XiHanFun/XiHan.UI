/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// @xihan-ui/core —— 运行时底座（框架无关）。
// 三段各自的公开面在这里汇成一个主入口：
//   kernel   结构原语、解剖、诊断、端口类型契约
//   machine  薄 FSM 运行时
//   behavior 交互行为原语
// 根上其余目录是并列的工具，各走自己的子入口、不进主入口：clipboard、color、date、hotkey、json、options、
// rich-text、svg-export、template、url、visual-environment；overlay-kit.ts 是浮层按需块本体，加载器在
// kernel/structure/overlay-kit-loader.ts。子入口与源文件的对应见 tsdown.config.ts 的 entry 表。

export * from './behavior/index'
export * from './kernel/index'
export * from './machine/index'
