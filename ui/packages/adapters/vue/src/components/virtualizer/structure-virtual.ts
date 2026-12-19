/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 标准结构的虚拟化部件：开了 virtual 才异步加载这个模块，没开的组件不为 Virtualizer 的内核付体积。
//
// 视口自己跑那台 Virtualizer：条数、预估高度与滚动面取宿主留的空位，上下文交给里面的内容层与条目外壳，
// 实例登记进空位，宿主据此把桥交给自己的机器、按窗口铺条目。

import type { VirtualizerSchema } from '@xihan-ui/headless'
import { defineComponent, h, onBeforeUnmount } from 'vue'
import { provideVirtualizer } from './context'
import { useStructureVirtual } from './structure-slot'
import { useVirtualizer } from './use-virtualizer'
import { XhVirtualizerContent, XhVirtualizerItem, XhVirtualizerViewport } from './virtualizer'

export const StructureVirtualViewport = defineComponent({
  name: 'StructureVirtualViewport',
  inheritAttrs: false,
  // 依次做：取宿主给的槽、用它建虚拟化机器并提供给子部件、把视图交回宿主、卸载时撤销，最后渲染视口
  setup(_, { slots, attrs }) {
    const slot = useStructureVirtual()
    // 没有槽：不是在开了 virtual 的标准结构里使用，属于用法错误
    if (!slot)
      throw new Error('[xh] StructureVirtualViewport 只在开了 virtual 的标准结构里使用')
    const view = useVirtualizer({
      // 用 getter 取数量，宿主改了条目数这里随之更新
      get count() { return slot.count() },
      // 用 getter 取估算尺寸，宿主换了估算函数这里随之更新
      get estimateSize() { return slot.estimateSize() },
      scrollContainer: slot.scrollContainer,
      estimateFromMeasured: slot.estimateFromMeasured,
      // 不占 Tab 位：键盘落在宿主自己的条目上，视口只是滚动面（或根本不滚）
      viewportTabIndex: -1,
    } as VirtualizerSchema['props'])
    provideVirtualizer(view)
    slot.view.value = view
    onBeforeUnmount(() => {
      // 槽里登记的已不是本视口（被别的接手了）：不清
      if (slot.view.value === view)
        slot.view.value = null
    })
    return () => h(XhVirtualizerViewport, attrs, slots)
  },
})

export { XhVirtualizerContent as StructureVirtualContent, XhVirtualizerItem as StructureVirtualItem }
