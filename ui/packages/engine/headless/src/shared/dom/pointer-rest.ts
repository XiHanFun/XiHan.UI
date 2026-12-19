/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 鼠标停着没动、只有键盘在用的判断。
//
// 方向键把列表滚走时，指针下面换了一条，浏览器会替停着的鼠标补发指针事件：
// 各家都补 pointerenter，WebKit 还补 pointermove。照单全收的话，高亮刚被键盘挪走就被指针下那条抢回来。
//
// 补发的事件带着鼠标上一次的坐标，据此认出来。不看 movementX / movementY：WebKit 里真实移动也可能报 0。
// 只在上一次动的是键盘时才认：滚轮滚动后指针下换了一条，高亮照常跟过去。

import type { Scope } from '@xihan-ui/core'
import { isSSR } from '@xihan-ui/core'

/** 一份文档里鼠标与键盘的近况 */
interface PointerRecord {
  /** 还有几个组件在用这份记录，归零即撤监听 */
  count: number
  /** 鼠标上一次真的动到的位置；还没动过为 null */
  point: { x: number, y: number } | null
  /** 上一次动的是键盘：按过键之后鼠标还没动、没按下、也没滚过滚轮 */
  keyboard: boolean
  /** 撤掉文档上的监听 */
  stop: () => void
}

const records = new WeakMap<Document, PointerRecord>()

/** 这个指针事件是不是浏览器替停着的鼠标补发的。没有组件在记、鼠标还没动过时一律当作真的动了 */
function atRest(record: PointerRecord | undefined, event: PointerEvent): boolean {
  return !!record?.keyboard && record.point?.x === event.clientX && record.point.y === event.clientY
}

/** 在文档上挂监听，开始记鼠标与键盘的近况 */
function watch(doc: Document): PointerRecord {
  const record: PointerRecord = { count: 0, point: null, keyboard: false, stop: () => {} }
  // 记下鼠标的新位置，此后算鼠标在用
  const settle = (event: PointerEvent): void => {
    record.point = { x: event.clientX, y: event.clientY }
    record.keyboard = false
  }
  // 冒泡到文档时才记：条目上的处理器先跑完，它们拿到的仍是这次移动之前的位置
  const onMove = (event: PointerEvent): void => {
    if (!atRest(record, event))
      settle(event)
  }
  const onKeyDown = (): void => {
    record.keyboard = true
  }
  const onWheel = (): void => {
    record.keyboard = false
  }
  // 按键与按下在捕获阶段记：组件里拦住冒泡也不漏
  doc.addEventListener('keydown', onKeyDown, true)
  doc.addEventListener('pointerdown', settle, true)
  doc.addEventListener('pointermove', onMove, { passive: true })
  doc.addEventListener('wheel', onWheel, { passive: true, capture: true })
  record.stop = () => {
    doc.removeEventListener('keydown', onKeyDown, true)
    doc.removeEventListener('pointerdown', settle, true)
    doc.removeEventListener('pointermove', onMove)
    doc.removeEventListener('wheel', onWheel, true)
  }
  return record
}

/**
 * 让组件所在的文档开始记鼠标与键盘的近况，返回归还函数。
 * 随组件挂载调用而不是等展开：鼠标展开之前停在哪，也要记得。同一份文档只挂一套监听，最后一个归还时撤掉。
 */
export function retainPointerRest(scope: Scope): () => void {
  // 无 DOM 环境没有指针可记
  if (isSSR())
    return () => {}
  const doc = scope.getDoc()
  const record = records.get(doc) ?? watch(doc)
  records.set(doc, record)
  record.count++
  let released = false
  return () => {
    // 归还过了：不重复减
    if (released)
      return
    released = true
    record.count--
    // 还有别的组件在用：监听留着
    if (record.count > 0)
      return
    record.stop()
    records.delete(doc)
  }
}

/** 条目的 pointerenter / pointermove 里问：鼠标其实没动吗。是就别让高亮跟过去 */
export function pointerAtRest(event: PointerEvent): boolean {
  return atRest(records.get((event.currentTarget as Element).ownerDocument), event)
}

/** 只认 pointerenter 的条目用：鼠标没动的那次进入先欠着，等鼠标在条目里真的动了再补 */
export interface RestedEnter {
  /** pointerenter 里调：鼠标没动则记一笔并返回 true，调用方跳过这次进入 */
  skip: (event: PointerEvent) => boolean
  /** pointermove 里调：欠着一次进入、且这回鼠标真的动了，返回 true 并销账，调用方补做进入 */
  resume: (event: PointerEvent) => boolean
}

/** 建一本欠账。同一个节点上挂着两套进入处理（父层条目与子菜单入口）时各用各的 */
export function createRestedEnter(): RestedEnter {
  const owed = new WeakSet<Element>()
  return {
    skip: (event) => {
      const el = event.currentTarget as Element
      // 真的进来了：旧账作废
      if (!pointerAtRest(event)) {
        owed.delete(el)
        return false
      }
      owed.add(el)
      return true
    },
    resume: event => !pointerAtRest(event) && owed.delete(event.currentTarget as Element),
  }
}
