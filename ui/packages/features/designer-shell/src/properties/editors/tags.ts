/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 标签编辑器：库内 xh-tags-input，标签随取值增删。

import type { JsonValue } from '@xihan-ui/core/json'
import type { ControlElement, FieldContext, FieldInstance, ValueChange } from './shared'
import { createAuthoredElement } from '@xihan-ui/web-components/authoring'
import { placeholder } from './shared'

/** 标签：库内 xh-tags-input，值是字符串数组；没有标签时不写这个值。 */
export function tagsEditor(initial: FieldContext): FieldInstance {
  const doc = initial.ownerDocument
  const input = createAuthoredElement(doc, 'input', { 'data-xh-part': 'input' })
  const box = createAuthoredElement(doc, 'div', { 'data-xh-part': 'control' }, [input])
  const field: ControlElement = createAuthoredElement(doc, 'xh-tags-input', { 'data-xh-part': 'control', 'size': 'sm' }, [createAuthoredElement(doc, 'div', { 'data-xh-part': 'root' }, [box])])
  // 按标签数组同步标签节点：摘掉不在了的，补上新的（插在输入框前）
  const render = (tags: readonly string[]): void => {
    const alive = new Map<string, Element>()
    // 收集现有的标签节点，按 value 索引
    for (const item of Array.from(box.querySelectorAll('[data-xh-part="item"]')))
      alive.set(item.getAttribute('value') ?? '', item)
    // 不在新数组里的节点摘掉
    for (const [value, item] of alive) {
      if (!tags.includes(value))
        item.remove()
    }
    // 已有节点的标签跳过，缺的新建
    for (const tag of tags) {
      if (alive.has(tag))
        continue
      box.insertBefore(createAuthoredElement(doc, 'div', { 'data-xh-part': 'item', 'value': tag }, [
        createAuthoredElement(doc, 'div', { 'data-xh-part': 'item-preview' }, [
          createAuthoredElement(doc, 'span', { 'data-xh-part': 'item-text' }, [tag]),
          createAuthoredElement(doc, 'button', { 'data-xh-part': 'item-delete-trigger', 'type': 'button' }),
        ]),
      ]), input)
    }
  }
  const tagsOf = (value: JsonValue | undefined): string[] =>
    Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : []
  let context = initial
  field.addEventListener('value-change', (event) => {
    event.stopPropagation()
    const tags = (event as ValueChange<string[]>).detail.value
    field.value = tags
    render(tags)
    context.setValue(tags.length === 0 ? undefined : tags)
    context.commit()
  })
  // 每轮刷新：占位与标签数组
  const update = (next: FieldContext): void => {
    context = next
    placeholder(field, next, undefined)
    const tags = next.mixed ? [] : tagsOf(next.value)
    const current = Array.isArray(field.value) ? field.value as string[] : []
    // 标签数组与控件里的不同：写进控件并重画标签节点
    if (current.length !== tags.length || current.some((tag, index) => tag !== tags[index])) {
      field.value = tags
      render(tags)
    }
  }
  update(initial)
  return { element: field, update }
}
