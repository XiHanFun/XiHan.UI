来源：https://ui.docs.xihanfun.com/

# 曦寒视图组件

```yaml
layout: home
title: 曦寒视图组件
titleTemplate: 快速 轻量 高效 用心的框架无关 Headless UI 组件库

hero:
  name: 曦寒视图组件
  text: 框架无关的 Headless UI 组件库
  tagline: 面向企业级前端的设计系统运行时，无头内核，多框架适配器
  image:
    src: /images/logo.png
    alt: 曦寒视图组件
  actions:
    - theme: brand
      text: 快速上手
      link: /quickstart

    - theme: alt
      text: 组件库简介
      link: /introduction

    - theme: alt
      text: 架构总览
      link: /overview

features:
  - title: 无头内核
    icon: 🧠
    details: 解剖、状态机与无障碍逻辑位于框架无关的内核，适配器只负责把属性写到宿主元素上，不重新实现任何行为。
    link: /guide/anatomy
    linkText: "了解解剖与部件契约"

  - title: 一份行为，三种宿主
    icon: 🔁
    details: Vue、React 组件与自定义元素运行同一个状态机、同一份 connect。跨适配器一致性套件逐帧比对归一化后的 DOM，验证框架无关。
    link: /adapters/
    linkText: "查看三端共同约定"

  - title: 无障碍是判据
    icon: ♿
    details: 每个组件都有一份机读的键盘规格表，它同时是测试的分母，用例少覆盖一条即判套件失败。无障碍扫描运行在真实 Chromium 上。
    link: /guide/a11y
    linkText: "了解无障碍规格"

  - title: 样式与逻辑解耦
    icon: 🎨
    details: 皮肤按 data-scope / data-part 与状态属性书写，与所用框架无关。令牌从 DTCG 源产出 CSS 变量，整体更换皮肤不需要修改 JS。
    link: /guide/styling
    linkText: "了解皮肤与样式分层"

  - title: 依赖面收敛
    icon: 📦
    details: 除宿主框架外，全部库包都没有运行时第三方依赖。日期运算、浮层定位、代码着色、虚拟滚动、Web Components 响应式基类、流式 Markdown 均为自研。
    link: /npm-package-dependency
    linkText: "查看包与依赖关系"

  - title: AI 对话内核
    icon: 🤖
    details: SSE 读取、协议归一、parts 归约、会话 store 全部位于零 DOM 的内核，渲染部分交给消息流、日志、提示输入框、代码视图与流式 Markdown。
    link: /guide/ai
    linkText: "了解 AI 对话内核"

  - title: 从概念到项目
    icon: 🧭
    details: 概念一册讲清 Headless、状态机、设计令牌、层叠层、SSR 这些背后的道理；项目实践按小型项目、大型项目与二次开发三条路线给出落地写法。
    link: /practice/
    linkText: "查看学习路线"
```
