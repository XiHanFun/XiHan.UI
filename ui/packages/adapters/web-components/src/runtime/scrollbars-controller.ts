/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { Orientation, Service } from '@xihan-ui/core'
import type { ScrollbarAnchor, ScrollbarSchema } from '@xihan-ui/headless'
import type { ReactiveControllerHost } from '../reactive'
import { createCounterIdGenerator, createScope } from '@xihan-ui/core'
import { connectScrollbar, scrollbarMachine, scrollbarsShareCorner } from '@xihan-ui/headless'
import { wcNormalize } from '../dom/normalize'
import { createSpreader } from '../dom/spread'
import { MachineController } from './machine-controller'

// 给已有滚动层配一套自绘滚动条，与 Vue 侧的 useScrollbars 同形。
//
// 节点由本件建、挂在组件既有的壳上（浮层族是 positioner，其余是 root），作者一个字不用写。
// 建出来的节点一律不打 data-xh-part：打了会被宿主的 discoverParts 收进 partMap，
// 于是野节点告警、宿主重接线环、契约 delegates 三样一起找上门。
//
// 多个滚动层并排共用一个壳（级联的列、时间列）时取 anchor: 'layer' 并交 scrollables：
// 本件按当前在场的层逐个建一套条子（各自一台机器），条子紧跟在那一层后面、按层在壳内的偏移盒定位，
// 层离场时那套条子随之拆掉。

/** 交给条子的 props。轴由 axes 决定、让位按实测溢出算、锚定由 anchor 给，都不从外面收。 */
export type ScrollbarsProps = Omit<ScrollbarSchema['props'], 'orientation' | 'gutter' | 'anchor'>

interface ScrollbarsControllerBaseOptions {
  /** 条子挂进去的壳：滚动层的父、组件的定位盒，本身不滚（贴层锚定时它可以横向滚，条子随层一起走）。 */
  shell: () => HTMLElement | null
  /** 排布哪几条轴，默认只排竖向。 */
  axes?: readonly Orientation[]
  /** 露面时机、尺寸档、方向这些，逐帧现读。 */
  props?: () => ScrollbarsProps
}

/** 一路滚动层：条子贴壳边（缺省）或贴层的盒子。 */
export interface ScrollbarsSingleOptions extends ScrollbarsControllerBaseOptions {
  /** 真正在滚动的层；多档互斥的宿主在这里返回当前生效的那个。 */
  scrollable: () => HTMLElement | null
  /** 条子贴在壳边（shell，默认）还是贴在滚动层自己的盒子上（layer）。 */
  anchor?: ScrollbarAnchor
  scrollables?: undefined
}

/** 多路并排的滚动层：每层一套条子，只能贴层的盒子。 */
export interface ScrollbarsSetOptions extends ScrollbarsControllerBaseOptions {
  /** 此刻在场的全部滚动层，逐帧现读；离场的层其条子随之拆掉。 */
  scrollables: () => readonly HTMLElement[]
  anchor: 'layer'
  scrollable?: undefined
}

export type ScrollbarsControllerOptions = ScrollbarsSingleOptions | ScrollbarsSetOptions

interface BarNodes {
  root: HTMLElement
  track: HTMLElement
  thumb: HTMLElement
  /** 交叉口补丁，只在双轴的竖条里有。 */
  corner: HTMLElement | null
}

const DEFAULT_AXES: readonly Orientation[] = ['vertical']

export class ScrollbarsController {
  private readonly axes: readonly Orientation[]
  private readonly ctrls = new Map<Orientation, MachineController<ScrollbarSchema>>()
  private readonly nodes = new Map<Orientation, BarNodes>()
  private readonly spreader = createSpreader()
  /** 几条轴共用一个 scope：id 由它派生，同一套条子归在一起。 */
  private readonly scope = createScope(null, createCounterIdGenerator())
  /** 当前这套节点挂在哪个外壳上；外壳更换后整套重建。 */
  private mountedShell: HTMLElement | null = null
  /** 贴层锚定时条子紧跟着哪一层；层换了整套重建。 */
  private mountedLayer: HTMLElement | null = null
  /** 多路模式：每一层一套子控制器。 */
  private readonly members = new Map<HTMLElement, ScrollbarsController>()

  constructor(
    private readonly host: ReactiveControllerHost & HTMLElement,
    private readonly options: ScrollbarsControllerOptions,
  ) {
    this.axes = options.axes ?? DEFAULT_AXES
  }

  /** 宿主在自己的 wire() 末尾调用一次：建节点、建状态机、把 connect 产出接上。 */
  wire(): void {
    // 多路模式：按各成员层逐个接线
    if (this.options.scrollables) {
      this.wireMembers(this.options.scrollables())
      return
    }
    // 外壳或贴层还没就位：不建
    if (!this.ensureNodes())
      return
    this.ensureMachines()
    const both = this.both()
    // 逐条轴铺属性；贴层锚定时每轮重量偏移盒
    for (const axis of this.axes) {
      const service = this.serviceOf(axis)
      const nodes = this.nodes.get(axis)
      // 机器或节点缺一个：跳过
      if (!service || !nodes)
        continue
      const api = connectScrollbar(service, wcNormalize)
      this.spreader.spread(nodes.root, api.getRootProps())
      this.spreader.spread(nodes.track, api.getTrackProps())
      this.spreader.spread(nodes.thumb, api.getThumbProps())
      // 只有一条轴在场时右下角没有缺口要补，收起来免得平白盖住一块内容
      if (nodes.corner) {
        this.spreader.spread(nodes.corner, {
          ...api.getCornerProps(),
          hidden: both ? undefined : true,
        })
      }
      // 贴层的条子随并排兄弟的伸缩挪位：宿主每轮接线都重量一次偏移盒
      if (this.options.anchor === 'layer')
        api.measure()
    }
  }

  /** 拆掉整套：节点摘掉、机器停下并从宿主注销；多路模式连成员一起拆。 */
  dispose(): void {
    // 逐个拆掉成员
    for (const member of this.members.values())
      member.dispose()
    this.members.clear()
    this.releaseNodes()
    // 停掉各条轴的机器并从宿主注销
    for (const ctrl of this.ctrls.values()) {
      ctrl.hostDisconnected()
      this.host.removeController(ctrl)
    }
    this.ctrls.clear()
    this.mountedShell = null
    this.mountedLayer = null
  }

  /** 多路模式：按此刻在场的层对一遍成员，新层建一套、离场的拆掉，在场的逐个接线。 */
  private wireMembers(layers: readonly HTMLElement[]): void {
    const live = new Set(layers)
    // 已离场的层：拆掉它的成员
    for (const [layer, member] of this.members) {
      if (!live.has(layer)) {
        member.dispose()
        this.members.delete(layer)
      }
    }
    // 在场的层：没有成员就建一套，再接线
    for (const layer of layers) {
      let member = this.members.get(layer)
      if (!member) {
        member = new ScrollbarsController(this.host, {
          shell: this.options.shell,
          scrollable: () => layer,
          anchor: 'layer',
          axes: this.options.axes,
          props: this.options.props,
        })
        this.members.set(layer, member)
      }
      member.wire()
    }
  }

  /**
   * 节点就位之后才建立状态机。
   * 状态机一运行就去解析滚动容器，解析到即为它写 data-xh-scrollbar（皮肤据此把原生条隐藏为零宽），
   * 解析不到则投递一条 scrollbar.missing-scrollable。
   * 外壳不在场时一条自绘滚动条都未建立，这两件事都不应发生。
   */
  private ensureMachines(): void {
    // 机器已建过：不重复建
    if (this.ctrls.size)
      return
    // 每条轴一台机器
    for (const axis of this.axes) {
      this.ctrls.set(axis, new MachineController<ScrollbarSchema>(
        this.host,
        scrollbarMachine,
        () => this.machineProps(axis),
        { scope: this.scope, onBuilt: svc => this.injectRefs(svc, axis) },
      ))
    }
  }

  /** 状态机建立之前 service 尚不存在，取用处一律先判断。 */
  private serviceOf(axis: Orientation): Service<ScrollbarSchema> | null {
    return (this.ctrls.get(axis)?.service as Service<ScrollbarSchema> | undefined) ?? null
  }

  /** 机器的 props：外部给的，加上方向、锚定方式与「两条轴并存」时的让位。 */
  private machineProps(axis: Orientation): Partial<ScrollbarSchema['props']> {
    return {
      ...this.options.props?.(),
      orientation: axis,
      anchor: this.options.anchor,
      gutter: this.both(),
    }
  }

  /** 两条轴都建起来且都在场：各自在末端让出交叉口那一格。 */
  private both(): boolean {
    return scrollbarsShareCorner(this.axes.map(axis => this.serviceOf(axis)), this.axes.length, this.options.props?.())
  }

  /** 把滚动容器、轨道与根的取节点函数交给机器。 */
  private injectRefs(service: Service<ScrollbarSchema>, axis: Orientation): void {
    // 传 getter 而非节点：节点在 wire() 里才建出来，量尺寸与挂监听都在机器的效应里进行
    service.refs.set('getScrollableEl', this.options.scrollable ?? (() => null))
    service.refs.set('getTrackEl', () => this.nodes.get(axis)?.track ?? null)
    service.refs.set('getRootEl', () => this.nodes.get(axis)?.root ?? null)
  }

  /** 摘掉现有的节点并释放它们身上的 spread。 */
  private releaseNodes(): void {
    // 逐条轴释放并摘掉节点
    for (const nodes of this.nodes.values()) {
      this.spreader.release(nodes.root)
      this.spreader.release(nodes.track)
      this.spreader.release(nodes.thumb)
      // 有角落节点才释放
      if (nodes.corner)
        this.spreader.release(nodes.corner)
      nodes.root.remove()
    }
    this.nodes.clear()
  }

  /**
   * 按当前壳建一套条子；壳没到就早退，壳换了就把旧那套摘掉重建。
   * 贴层锚定时条子紧跟在层后面（与 Vue / React 把条子渲在该层之后同一 DOM 序），层换了同样重建。
   */
  private ensureNodes(): boolean {
    const shell = this.options.shell()
    // 壳还没到：不建
    if (!shell)
      return false
    const layer = this.options.anchor === 'layer' ? (this.options.scrollable?.() ?? null) : null
    // 贴层的条子要能按层在壳内的偏移盒定位：层得在壳里，且壳是它的定位祖先（结构由宿主保证）
    if (this.options.anchor === 'layer' && (!layer || !shell.contains(layer)))
      return false
    if (this.mountedShell === shell && this.mountedLayer === layer)
      return true

    this.releaseNodes()

    const doc = this.host.ownerDocument
    let tail: HTMLElement | null = layer
    // 逐条轴建节点：贴层锚定时紧跟在层之后，否则追加进壳
    for (const axis of this.axes) {
      const root = doc.createElement('div')
      const track = doc.createElement('div')
      const thumb = doc.createElement('div')
      track.append(thumb)
      root.append(track)
      const corner = this.axes.length > 1 && axis === 'vertical' ? doc.createElement('div') : null
      // 两条轴并存时，竖条带一块角落补丁
      if (corner)
        root.append(corner)
      // 有前一个节点就排在它后面，否则追加进壳
      if (tail) {
        tail.after(root)
        tail = root
      }
      else {
        shell.append(root)
      }
      this.nodes.set(axis, { root, track, thumb, corner })
    }
    this.mountedShell = shell
    this.mountedLayer = layer
    // 本轮的追踪器已经跑过，新节点它看不见：再催一轮，下一轮才把监听与量尺寸挪到这套节点上
    this.host.requestUpdate()
    return true
  }
}
