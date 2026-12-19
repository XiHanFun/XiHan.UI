/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Direction, Orientation } from '@xihan-ui/core'
import type { SplitterApi, SplitterPanelProps, SplitterPanelState, SplitterSchema, SplitterTranslations } from '@xihan-ui/headless'
import type { PropType, SlotsType, VNode } from 'vue'
import type { PayloadOf } from '../../runtime/payload'
import type { PropsOf } from '../../runtime/props-of'
import { normalizeItemIndex } from '@xihan-ui/core'
import { computed, defineComponent, h } from 'vue'
import { withXhConfig } from '../../config/config'
import { useFieldsetDisabled } from '../../runtime/fieldset-disabled'
import { provideSplitter, useSplitterContext } from './context'
import { useSplitter } from './use-splitter'

type SplitterProps = SplitterSchema['props']

/** 默认插槽的载荷：各面板的百分比与逐块状态、拖拽态，以及整份赋值、单块调整、折叠展开的命令。 */
export interface SplitterRootSlotProps {
  size: number[]
  panels: SplitterPanelState[]
  dragging: boolean
  setSizes: SplitterApi['setSizes']
  setPanelSize: SplitterApi['setPanelSize']
  collapsePanel: SplitterApi['collapsePanel']
  expandPanel: SplitterApi['expandPanel']
  togglePanel: SplitterApi['togglePanel']
}

/** 部件上的下标声明，兼收字符串以支持 DOM 属性写法。 */
const INDEX_PROP = { index: { type: [Number, String] as PropType<number | string>, default: 0 } }

export const XhSplitterRoot = defineComponent({
  name: 'XhSplitterRoot',
  props: {
    // 布局恒是数组；缺席值 undefined 表示非受控
    sizes: { type: Array as PropType<number[]> },
    defaultSizes: { type: Array as PropType<number[]> },
    panels: { type: Array as PropType<SplitterPanelProps[]> },
    orientation: { type: String as PropType<Orientation> },
    dir: { type: String as PropType<Direction> },
    disabled: Boolean,
    step: { type: Number },
    largeStep: { type: Number },
    translations: { type: Object as PropType<Partial<SplitterTranslations>> },
  },
  // sizes-change 携带 { sizes }，update:sizes 携带裸数组；sizes-change-end 只在操作收尾时发一次
  emits: {
    'sizes-change': (_details: PayloadOf<SplitterProps, 'onSizesChange'>) => true,
    'update:sizes': (_sizes: PayloadOf<SplitterProps, 'onSizesChange'>['sizes']) => true,
    'sizes-change-end': (_details: PayloadOf<SplitterProps, 'onSizesChangeEnd'>) => true,
  },
  slots: Object as SlotsType<{
    default?: (props: SplitterRootSlotProps) => VNode[]
  }>,
  // 依次做：把机器的两个通知转成组件事件、跟随 fieldset 禁用、建机器并提供给子部件、渲染根容器
  setup(props, { slots, emit }) {
    const notify: SplitterProps['onSizesChange'] = (details) => {
      emit('sizes-change', details)
      emit('update:sizes', details.sizes)
    }
    const notifyEnd: SplitterProps['onSizesChangeEnd'] = (details) => {
      emit('sizes-change-end', details)
    }
    useFieldsetDisabled()
    const ctx = useSplitter(withXhConfig('splitter', props) as SplitterProps, notify, notifyEnd)
    provideSplitter(ctx)
    // 容器节点交给机器，矩形在拖拽开始时现量
    return () => h('div', {
      ...ctx.api.value.getRootProps(),
      ref: ctx.rootRef,
    }, slots.default?.({
      size: ctx.api.value.sizes,
      panels: ctx.api.value.panels,
      dragging: ctx.api.value.dragging,
      setSizes: ctx.api.value.setSizes,
      setPanelSize: ctx.api.value.setPanelSize,
      collapsePanel: ctx.api.value.collapsePanel,
      expandPanel: ctx.api.value.expandPanel,
      togglePanel: ctx.api.value.togglePanel,
    }))
  },
})

export const XhSplitterPanel = defineComponent({
  name: 'XhSplitterPanel',
  props: {
    /** 第几块面板；多块时必须逐个写明（`:index="i"`）。 */
    ...INDEX_PROP,
  },
  // 取分栏上下文，按 index 渲染 connect 给的面板属性
  setup(props, { slots }) {
    const ctx = useSplitterContext()
    const index = computed(() => normalizeItemIndex(props.index))
    return () => h('div', ctx.api.value.getPanelProps(index.value), slots.default?.())
  },
})

export const XhSplitterResizeTrigger = defineComponent({
  name: 'XhSplitterResizeTrigger',
  props: {
    /** 第几条分隔条；它位于第 index 与第 index+1 块面板之间，调整的是前一块。 */
    ...INDEX_PROP,
  },
  // 取分栏上下文，按 index 渲染 connect 给的分隔条属性
  setup(props, { slots }) {
    const ctx = useSplitterContext()
    const index = computed(() => normalizeItemIndex(props.index))
    return () => h('div', ctx.api.value.getResizeTriggerProps(index.value), slots.default?.())
  },
})

// 各组件接受的 props，与 React 同名
export type XhSplitterPanelProps = PropsOf<typeof XhSplitterPanel>
export type XhSplitterResizeTriggerProps = PropsOf<typeof XhSplitterResizeTrigger>
export type XhSplitterRootProps = PropsOf<typeof XhSplitterRoot>
