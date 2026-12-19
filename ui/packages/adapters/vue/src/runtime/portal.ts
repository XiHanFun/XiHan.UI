/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Cleanup } from '@xihan-ui/core'
import type { PropType, Ref, VNode } from 'vue'
import { connectPortalVisualBridge } from '@xihan-ui/core'
import { createCommentVNode, defineComponent, getCurrentInstance, h, inject, onBeforeUnmount, onMounted, ref, ssrContextKey, Teleport, watch } from 'vue'
import { clearFieldContext } from '../components/field/context'

/**
 * Vue 内部 Portal：Teleport 只负责物理搬运，本层为每个实例增加无盒壳并桥接逻辑来源的视觉轴。
 * 不公开成组件家族；所有浮层部件统一经这里走。
 */
export const XhPortal = defineComponent({
  name: 'XhPortal',
  props: {
    to: { type: [String, Object] as PropType<string | Element>, required: true },
    /** 客户端来源节点尚未落定时先原地渲染，绑定所属 Document 后再迁移到正式目标。 */
    disabled: Boolean,
    /** 已有锚点时直接作为逻辑来源，避免在结构敏感的 ButtonGroup/Toolbar 里增加元素标记。 */
    source: { type: Object as PropType<Readonly<Ref<HTMLElement | null>>>, default: undefined },
    /**
     * 浮层此刻是否呈现（展开中，或退场动画还没播完）。为假时不建视觉桥：关着的浮层壳里只有藏起来的
     * 内容，而每台桥都要在来源整条祖先链上挂观察、建时读一遍计算样式，页面上几十个关着的提示与下拉
     * 白付这笔账，缓存页一进一出还要各重算一遍。缺省为真：常显、或展开才渲染的落点照旧随挂载建桥。
     */
    present: { type: Boolean, default: true },
  },
  // setup：先清掉字段上下文；服务端与水合首帧就地渲染，挂载后搬到正式落点；落点就绪后建视觉桥，卸载时拆桥
  setup(props, { slots }) {
    // 浮层内容搬到落点后不再是外层字段的控件：放在里面的输入框不被外层字段命名、描述，也不拿同一个 id。
    // 与 Web Components 一致：那边的 Portal 把节点物理搬走，字段按 DOM 祖先链找控件，本来就够不着
    clearFieldContext()
    // 服务端与水合那一帧就地渲染，挂载后再搬到正式落点，与 React 的服务端就地输出一致。
    // 按落点水合靠不住：服务端没有运行时的浮层容器只能写进 body，客户端的落点却是那个容器，
    // Vue 在空落点里水合时每个实例都去认领前一个实例的标记；同页示例按分包到达的先后乱序水合，
    // 落点相同也会认错。几个实例共用一份 DOM，之后的补丁就插不进去，正文也找不着了。
    // 水合中的组件在 setup 时已经指向服务端那份节点，全新挂载时还是空的，以此区分两条路径
    const inPlace = ref(inject(ssrContextKey, null) != null || getCurrentInstance()?.vnode.el != null)
    onMounted(() => {
      inPlace.value = false
    })
    const sourceRef = ref<HTMLTemplateElement | null>(null)
    const shellRef = ref<HTMLElement | null>(null)
    let disconnectBridge: Cleanup | null = null

    const disconnect = (): void => {
      disconnectBridge?.()
      disconnectBridge = null
    }

    // 重新建桥：先拆旧桥，再按当前的来源与壳建立
    const connect = (): void => {
      disconnect()
      const source = props.source?.value ?? sourceRef.value
      const shell = shellRef.value
      // 来源或壳缺一个，或浮层没呈现：不建桥
      if (!source || !shell || !props.present)
        return
      // 逻辑来源当场登记（搬进壳的控件照旧找得到所在位置的配置）；视觉桥住在 core 的浮层按需块里，
      // 已经到了当场建，第一次打开时还没到就等它到了再建。定位引擎同样等这一块到了才第一次量，
      // 所以量尺寸时壳上照旧已经是来源的环境
      disconnectBridge = connectPortalVisualBridge({ source, shell })
    }

    // 来源、壳、落点或呈现状态变了，在渲染完成后重新建桥
    watch([sourceRef, shellRef, () => props.source?.value, () => props.to, () => props.disabled, inPlace], connect, { flush: 'post' })
    // 来源与壳在挂载时就已就位，转为呈现时赶在本轮渲染之前建桥：内容第一次排版、定位引擎第一次
    // 量尺寸时，壳上已经是来源的环境（密度、方向、主题），不会先按落点的环境量一遍再跳
    watch(() => props.present, connect, { flush: 'pre' })
    onBeforeUnmount(disconnect)

    return (): VNode | VNode[] => [
      // 来源锚点在就地渲染那一帧用注释节点占位，挂载后换成 <template>：空的 <template> 水合不了，
      // 占位让 Teleport 留在原来的位置上，换锚点时不重挂正文
      ...(props.source ? [] : [inPlace.value ? createCommentVNode() : h('template', { 'ref': sourceRef, 'data-xh-portal-source': '' })]),
      h(Teleport, { to: props.to, disabled: props.disabled || inPlace.value }, [
        h('div', {
          'ref': shellRef,
          'data-xh-portal-shell': '',
          'style': { display: 'contents' },
        }, slots.default?.()),
      ]),
    ]
  },
})
