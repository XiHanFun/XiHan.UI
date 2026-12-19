/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 披露内容在 Light DOM 下的挂卸：挂不挂由 headless 判定，这里只把判定落到作者节点上。

export interface LazyContentOptions {
  /** 没写模板时把作者节点摘进游离片段暂存，默认 true；false 时不动作者节点。 */
  stash?: boolean
}

/**
 * 一块披露内容（Collapsible / Accordion 的 content，浮层的 content）的挂卸落点。
 *
 * 作者写在 content 里的一个 `<template>` 是可挂载的模板：该挂载时克隆一份放进 content，
 * 该卸载时连同克隆一起拿掉，再挂载时重新克隆——与 Vue / React 卸载后重新渲染同样丢掉内容里的状态，
 * 解析 HTML 时 `<template>` 里的节点也不会被实例化，lazyMount 因此真正省下首屏的构建开销。
 *
 * 没写模板时内容节点本来就在，只能暂存：该卸载时把它们移进一个游离片段，该挂载时原样放回。
 * 浮层（Dialog / Drawer）不暂存：它们的作者节点一向常驻、收起只隐藏，只有写进模板的内容才按判定挂卸。
 */
export class LazyContent {
  readonly #stashAuthorNodes: boolean
  /** content 里作者写的模板；首次同步时认一次。 */
  #template: HTMLTemplateElement | null | undefined
  /** 从模板克隆出、此刻挂在 content 里的节点。 */
  #clones: Node[] = []
  /** 没写模板时卸下的作者节点。 */
  #stash: DocumentFragment | null = null

  constructor(options: LazyContentOptions = {}) {
    this.#stashAuthorNodes = options.stash ?? true
  }

  /** 按判定挂卸；返回这一轮有没有动 DOM。刚克隆进来的部件要等部件观察器补的那一轮 wire 才接上属性。 */
  sync(content: HTMLElement | null, mounted: boolean): boolean {
    // 没有 content 节点：什么也没动
    if (!content)
      return false
    // 第一次：找 content 直属的 <template>，没有就记为 null
    if (this.#template === undefined)
      this.#template = [...content.children].find((el): el is HTMLTemplateElement => el instanceof HTMLTemplateElement) ?? null

    const template = this.#template
    // 有模板：按判定克隆或撤走
    if (template) {
      // 该挂载而还没克隆：克隆并插在模板之后
      if (mounted && this.#clones.length === 0) {
        const fragment = template.content.cloneNode(true) as DocumentFragment
        this.#clones = [...fragment.childNodes]
        template.after(fragment)
        return true
      }
      // 不该挂载而有克隆：移除克隆
      if (!mounted && this.#clones.length > 0) {
        for (const node of this.#clones)
          node.parentNode?.removeChild(node)
        this.#clones = []
        return true
      }
      return false
    }

    // 没有模板，也不暂存作者节点：不动
    if (!this.#stashAuthorNodes)
      return false
    // 该卸载而还没暂存：把作者写的子节点暂存进片段
    if (!mounted && !this.#stash) {
      const stash = content.ownerDocument.createDocumentFragment()
      while (content.firstChild)
        stash.append(content.firstChild)
      this.#stash = stash
      return true
    }
    // 该挂载而有暂存：放回
    if (mounted && this.#stash) {
      content.append(this.#stash)
      this.#stash = null
      return true
    }
    return false
  }
}
