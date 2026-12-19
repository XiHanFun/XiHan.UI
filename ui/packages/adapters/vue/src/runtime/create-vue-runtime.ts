/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Bindable, CellParams, Dep, ReactiveRuntime } from '@xihan-ui/core'
import type { ShallowRef } from 'vue'
import { createCell } from '@xihan-ui/core'
import { getCurrentInstance, nextTick, onBeforeUnmount, onMounted, shallowRef, triggerRef, watch } from 'vue'

export interface VueRuntimeOptions {
  /**
   * 机器何时 start。缺省 'mounted'：等宿主组件挂载、节点落定后再进初态，
   * 组件的机器效应（浮层定位、焦点域）一进初态就读自己的节点。
   * 'setup' 在 setup 里当场 start，只给没有 DOM 锚点的机器（命令式服务宿主的队列机器）：
   * 宿主的 mounted 回调排在 Vue 的 post-flush 队列里，从业务组件的 onMounted 懒建宿主时
   * 会被追加到那条队列的队尾，要等调用方的 onMounted 返回后才跑；而服务端口在 setup 已接上，
   * 中间发出的命令会撞上 SEND_BEFORE_MOUNT。组件外调用时没有挂载钩子，两种取值都当场 start。
   */
  start?: 'mounted' | 'setup'
}

// 用 Vue 响应式实现 machine 的 ReactiveRuntime
export function createVueRuntime(options: VueRuntimeOptions = {}): ReactiveRuntime {
  const startInSetup = options.start === 'setup'
  return {
    name: 'vue',
    isServer: typeof window === 'undefined',

    // 建 cell：值放在 shallowRef 里，写入时自动触发依赖
    cell<V>(params: () => CellParams<V>): Bindable<V> {
      // shallowRef 写入时自己触发依赖，真变之后不必再通知
      let inner: ShallowRef<V> | undefined
      return createCell(params, {
        // 存取都落在 shallowRef 上
        store: (initial) => {
          const ref = shallowRef<V>(initial)
          inner = ref
          return {
            get: () => ref.value,
            set: (value) => {
              ref.value = value
            },
          }
        },
        // 值没换但内容就地变了时手动触发依赖
        notify: () => {
          // 还没建出存储就没有可触发的
          if (inner)
            triggerRef(inner)
        },
      })
    },

    // 登记依赖追踪：依赖变化时在渲染前（flush: 'pre'）运行回调
    track(deps: Dep[], fn) {
      watch(deps, fn, { flush: 'pre' })
    },
    // 排队一个等渲染落定后运行的回调
    flush(fn) {
      // 先让出一次微任务，等这次转移把渲染排上队，再等那一轮渲染跑完才回调
      void nextTick(() => nextTick(fn))
    },
    // 登记挂载回调
    onMount(fn) {
      // 在组件内且不要求在 setup 阶段启动：等组件挂载后运行；否则立即运行
      if (getCurrentInstance() && !startInSetup)
        onMounted(fn)
      else
        fn()
    },
    // 登记卸载清理
    onCleanup(fn) {
      // 只有组件内才有卸载时机；组件外不登记
      if (getCurrentInstance())
        onBeforeUnmount(fn)
    },
  }
}
