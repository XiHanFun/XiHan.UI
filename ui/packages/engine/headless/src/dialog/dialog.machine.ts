/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { OverlayRelease } from '../shared/overlay/overlay-shell'
import type { DialogGesture, DialogOffset, DialogPressedPart, DialogSchema } from './dialog.types'
import { getTabbables, removeLinks, requireOverlayKit, setup, warn } from '@xihan-ui/core'
import { controlledOpenActions, controlledOpenGuards } from '../shared/disclosure/controlled-open'
import { markOpened, openedCell } from '../shared/disclosure/disclosure-mount'
import { clearOpenedAtMount, openAtMount, openedAtMountCell } from '../shared/overlay/opened-at-mount'
import { createModalLayerResources, overlayCloseOnDismiss, setupLayerTransaction, trackPresenceResources } from '../shared/overlay/overlay-shell'
import { clampDialogOffset, dialogDragBounds, startGesturePointer } from './dialog.gesture'

const { createMachine } = setup<DialogSchema>()

/** 居中落点：每次打开都从这里起。 */
const HOME: DialogOffset = { x: 0, y: 0 }

// 选择器写错时不让异常穿出 rAF 回调，回 null 走默认聚焦顺序
function queryInContent(content: HTMLElement | null, selector: string): HTMLElement | null {
  // 没有内容节点：没有可聚焦的目标
  if (!content)
    return null
  // 选择器写错会抛异常：吞掉并告警，回 null 走默认聚焦顺序
  try {
    return content.querySelector<HTMLElement>(selector)
  }
  catch {
    warn(false, `dialog: initialFocus 不是合法的选择器：${selector}`)
    return null
  }
}

export const dialogMachine = createMachine({
  name: 'dialog',
  context: ({ cell, prop }) => ({
    // 按压通道：正被按住的那颗按钮，与开合无关
    pressed: cell<DialogPressedPart | null>(() => ({ defaultValue: null })),
    offset: cell<DialogOffset>(() => ({ defaultValue: HOME })),
    gesture: cell<DialogGesture | null>(() => ({ defaultValue: null })),
    openedAtMount: openedAtMountCell(cell, openAtMount(prop)),
    // 首帧即打开也算打开过：内容照常首屏就在
    opened: openedCell(cell, openAtMount(prop)),
  }),
  refs: () => ({
    config: null,
    registerLayer: null,
    presence: null,
    syncModalResources: null,
    getContentEl: () => null,
    getTriggerEl: () => null,
    branches: () => [],
    partScope: 'dialog',
    gesture: null,
    pointer: null,
  }),
  initialState: ({ prop }) => (openAtMount(prop) ? 'open' : 'closed'),
  // 资源由机器生命周期持有；逻辑关闭之后继续保留，等 Presence 真正退出再释放。
  // 指针手势（拖动、抽屉改尺）的会话跟着 context 里的手势种类挂与拆，同样归机器生命周期
  effects: ['trackOverlay', 'trackGesture'],
  // 受控时用户事件只发意图回调；宿主写回 open 后由这条 watch 派发 CONTROLLED.* 回写状态。
  watch: ({ track, prop, action }) => {
    track([() => prop('open')], () => action(['syncOpen']))
    track([() => prop('modal')], () => action(['syncModalResources']))
  },
  // 按压通道：trigger 与 close-trigger 都不受开合状态影响，两个状态都认 PRESS.*
  on: {
    'PRESS.START': { actions: ['startPress'] },
    'PRESS.END': { actions: ['endPress'] },
  },
  states: {
    closed: {
      // 第一次收起即撤首帧标记：之后的每一次打开都是用户操作带来的
      entry: ['clearOpenedAtMount'],
      on: {
        // 受控命中 → 只发意图；非受控 → 落 target 并一并通知
        'OPEN': [
          { guard: 'isOpenControlled', actions: ['invokeOnOpen'] },
          { target: 'open', actions: ['invokeOnOpen'] },
        ],
        // 收起态的 TOGGLE 与 OPEN 同路：受控时只通知宿主，非受控转到 open
        'TOGGLE': [
          { guard: 'isOpenControlled', actions: ['invokeOnOpen'] },
          { target: 'open', actions: ['invokeOnOpen'] },
        ],
        'CONTROLLED.OPEN': { target: 'open' },
      },
    },
    open: {
      // 每次打开都是一块新面板：拖动位移从居中落点起
      entry: ['resetOffset', 'markOpened'],
      // 收起即松开：按住 Enter 关掉面板，里面那颗关闭钮随内容一起藏起，不会再来 keyup 或 blur；
      // 拖到一半收起，手势一并收尾
      exit: ['releasePress', 'endGesture'],
      on: {
        'DRAG.START': { guard: 'canDrag', actions: ['startDrag'] },
        'DRAG.NUDGE': { guard: 'canDrag', actions: ['nudgeDrag'] },
        'DRAG.RESET': { actions: ['resetOffset'] },
        'GESTURE.MOVE': { actions: ['moveGesture'] },
        'GESTURE.END': { actions: ['endGesture'] },
        // 展开态收起：受控时只通知宿主，非受控转到 closed
        'CLOSE': [
          { guard: 'isOpenControlled', actions: ['invokeOnClose'] },
          { target: 'closed', actions: ['invokeOnClose'] },
        ],
        // 展开态的 TOGGLE 与 CLOSE 同路
        'TOGGLE': [
          { guard: 'isOpenControlled', actions: ['invokeOnClose'] },
          { target: 'closed', actions: ['invokeOnClose'] },
        ],
        'CONTROLLED.CLOSE': { target: 'closed' },
      },
    },
  },
  implementations: {
    guards: {
      ...controlledOpenGuards<DialogSchema>(),
      // 作者开了拖动、且此刻没有别的手势在跑：同一次按下冒泡到标题栏与 header 只算一次
      canDrag: ({ prop, context }) => !!prop('draggable') && context.get('gesture') == null,
    },
    actions: {
      ...controlledOpenActions<DialogSchema>({ reason: true }),
      // 记下正被按住的是哪颗钮
      startPress: ({ context, event }) => {
        const e = event.current()
        if (e.type === 'PRESS.START')
          context.set('pressed', e.part)
      },
      // 只收自己那一下：另一颗钮的 keyup 不该把正按着的这颗松开
      endPress: ({ context, event }) => {
        const e = event.current()
        // 松开的不是正按着的那一颗：忽略
        if (e.type === 'PRESS.END' && context.get('pressed') === e.part)
          context.set('pressed', null)
      },
      releasePress: ({ context }) => context.set('pressed', null),
      /**
       * 冻住这一场拖动的依据：按下那一刻的位移与四个边界。边界量的是面板此刻的矩形与视口，
       * 拖动途中不再量：面板跟着指针走，每一帧都从按下时的位移加总位移重新算。
       */
      startDrag: ({ context, refs, scope, event, send }) => {
        const e = event.current()
        if (e.type !== 'DRAG.START')
          return
        const content = refs.get('getContentEl')()
        // 还没有内容节点：量不出边界，不开始拖动
        if (!content)
          return
        refs.get('pointer')?.dispose()
        refs.set('pointer', startGesturePointer(
          content,
          e.pointerId,
          point => send({ type: 'GESTURE.MOVE', point }),
          () => send({ type: 'GESTURE.END' }),
        ))
        const win = scope.getWin()
        const offset = context.get('offset')
        refs.set('gesture', {
          origin: { clientX: e.point.clientX, clientY: e.point.clientY },
          start: { ...offset },
          bounds: dialogDragBounds(content.getBoundingClientRect(), offset, { width: win.innerWidth, height: win.innerHeight }),
          sign: 1,
          axis: 'x',
          pointerId: e.pointerId,
        })
        context.set('gesture', 'drag')
      },
      // 键盘一步：现量矩形求边界，夹进视口
      nudgeDrag: ({ context, refs, scope, event }) => {
        const e = event.current()
        if (e.type !== 'DRAG.NUDGE')
          return
        const content = refs.get('getContentEl')()
        const offset = context.get('offset')
        const next = { x: offset.x + e.dx, y: offset.y + e.dy }
        // 取不到内容节点：量不出边界，直接按位移落
        if (!content) {
          context.set('offset', next)
          return
        }
        const win = scope.getWin()
        context.set('offset', clampDialogOffset(next, dialogDragBounds(content.getBoundingClientRect(), offset, { width: win.innerWidth, height: win.innerHeight })))
      },
      resetOffset: ({ context }) => context.set('offset', HOME),
      // 基准是按下那一刻的位移，不是上一帧：增量累加在顶到视口边之后回不来
      moveGesture: ({ context, refs, event }) => {
        const e = event.current()
        const session = refs.get('gesture')
        // 没有进行中的拖动手势：忽略
        if (e.type !== 'GESTURE.MOVE' || !session || context.get('gesture') !== 'drag')
          return
        context.set('offset', clampDialogOffset({
          x: session.start.x + e.point.clientX - session.origin.clientX,
          y: session.start.y + e.point.clientY - session.origin.clientY,
        }, session.bounds))
      },
      // 手势收尾：拆掉指针会话，清掉手势记录与手势态（拖动途中收起面板时也走这里）
      endGesture: ({ context, refs }) => {
        refs.get('pointer')?.dispose()
        refs.set('pointer', null)
        refs.set('gesture', null)
        // 手势态还没清：清掉
        if (context.get('gesture') != null)
          context.set('gesture', null)
      },
      clearOpenedAtMount,
      markOpened,
      syncModalResources: ({ refs }) => refs.get('syncModalResources')?.(),
    },
    effects: {
      // 指针会话由按下那一刻的动作挂上、收尾动作拆掉；机器停止时这里兜底拆掉还没收尾的那一场
      trackGesture: ({ refs }) => () => {
        refs.get('pointer')?.dispose()
        refs.set('pointer', null)
        refs.set('gesture', null)
      },
      // 建立模态浮层的运行时资源（层登记、消解层、焦点域、背景失活），交给 Presence 租约，退场播完才释放
      trackOverlay: ({ refs, prop, scope, send, flush, state, track }) => {
        const config = refs.get('config')
        const registerLayer = refs.get('registerLayer')
        // 无 DOM 环境（纯逻辑测试）：状态机照常转移，不挂副作用
        if (!config || !registerLayer)
          return undefined

        let reactivateFocus: (() => void) | undefined
        let returnFocusNow: (() => void) | undefined
        let revealBackgroundNow: ((then?: () => void) => void) | undefined
        let resourcePolicy: string | undefined
        const acquire = (): OverlayRelease => setupLayerTransaction(registerLayer, (layer, defer, run) => {
          const kit = requireOverlayKit()
          const role = prop('role') ?? 'dialog'
          resourcePolicy = role
          const getContentEl = refs.get('getContentEl')

          const dismiss = kit.createDismissLayer({
            config,
            layer,
            // 两个开关都现读 prop，展开中途改也立刻生效
            onEscapeKeyDown: (e) => {
              // 已不是展开态，或作者关了 Escape 关闭：拦下这次按键，不消解
              if (state.get() !== 'open' || !(prop('closeOnEscape') ?? true))
                e.preventDefault()
            },
            // 层外交互：算出这次允不允许关闭，不允许就拦下
            onInteractOutside: (e) => {
            // 缺省值依赖 role 与 modal，这两项也一并现读：
            // alertdialog 一律不许点外面关，其余回落 modal
              const allowed = (prop('role') ?? 'dialog') === 'alertdialog'
                ? false
                : prop('closeOnInteractOutside') ?? prop('modal') ?? true
              // 已不是展开态，或不允许层外关闭：拦下，不消解
              if (state.get() !== 'open' || !allowed)
                e.preventDefault()
            },
            onDismiss: overlayCloseOnDismiss(send),
          })
          defer(() => dismiss.dispose())

          // 焦点域无条件建，modal 只决定陷不陷焦点；放进 if (modal) 会让非模态
          // 既不初始聚焦也不归还焦点，restoreFocus 失效
          const focus = kit.createFocusScope({
            config,
            layer,
            flush,
            container: getContentEl,
            // 退出内容已经 inert，保留焦点域归还资格但不向失活内容反复拉焦点。
            trapped: () => (prop('modal') ?? true) && state.get() === 'open',
            loop: () => prop('modal') ?? true,
            // 展开后的初始焦点：作者给了选择器按选择器，alertdialog 落在内容容器，其余落到第一个真正的控件
            initialFocus: () => {
              const selector = prop('initialFocus')
              // 给了选择器就只认它；还没匹配上回 null，把机会留给下一帧重试
              if (selector !== undefined)
                return queryInContent(getContentEl(), selector)
              // alertdialog 焦点落在 content 容器本身，不预选按钮；
              // 普通 dialog 交给 tabbable 探测选首个可聚焦元素
              if (role === 'alertdialog')
                return getContentEl()
              // 初始焦点落到第一个真正的控件上：拖动与改尺把手只是挪面板、拉边的落脚点，关闭钮是退路而不是要做的事，
              // 写在标题旁时它排在文档序最前，这几样都越过；除它们之外没有可聚焦的，再交回探测（落在关闭钮上）
              const content = getContentEl()
              // 内容还没挂上：返回 null，焦点域下一帧重试
              if (!content)
                return null
              const skipped = `[data-scope="${refs.get('partScope')}"]:is([data-part="drag-trigger"], [data-part="resize-trigger"], [data-part="close-trigger"])`
              return removeLinks(getTabbables(content)).find(el => !el.matches(skipped)) ?? null
            },
            restoreFocus: () => prop('restoreFocus') ?? true,
            // 归还落点显式给 trigger：指针打开那一刻焦点未必真在它身上（Safari 点按不给按钮焦点），
            // 靠焦点域的创建前快照会把 Escape 之后的 Tab 起点丢到 body 上。
            // 按 connect 给 trigger 落的 id 现取，没有 trigger 的用法回 null，归还照旧走快照。
            // 组件名取自 refs：抽屉跑同一台机器，它的部件 id 挂在 drawer 名下
            restoreTarget: () => scope.getById<HTMLElement>(scope.partId(refs.get('partScope'), 'trigger')),
          })
          reactivateFocus = focus.reactivate
          returnFocusNow = focus.returnFocus
          defer(() => {
            // 只清自己登记的句柄：重开后若已换成新一轮的就不动
            if (reactivateFocus === focus.reactivate)
              reactivateFocus = undefined
            if (returnFocusNow === focus.returnFocus)
              returnFocusNow = undefined
            focus.dispose()
          })

          const modalResources = createModalLayerResources({
            config,
            layer,
            enabled: () => prop('modal') ?? true,
            // 栈中位于本层之上的层一并算作目标：内层浮层 portal 到 body 之后也是 body 的
            // 直接子元素，不排除会被本层的 MutationObserver 打上 aria-hidden
            targets: () => [
              getContentEl(),
              ...refs.get('branches')(),
              ...config.layerRegistry.elementsAbove(layer),
            ].filter(Boolean) as Element[],
            flush,
            run,
          })
          defer(modalResources.dispose)
          revealBackgroundNow = modalResources.reveal
          defer(() => {
            // 只清自己登记的句柄
            if (revealBackgroundNow === modalResources.reveal)
              revealBackgroundNow = undefined
          })
          // 按当前 modal 开关重算背景失活等模态资源
          const syncModalResources = (): void => {
            // 退场期间保留关闭时的策略；重新展开或展开中改值才切换。
            if (state.get() === 'open')
              modalResources.sync()
          }
          refs.set('syncModalResources', syncModalResources)
          defer(() => {
            // 只清自己登记的句柄
            if (refs.get('syncModalResources') === syncModalResources)
              refs.set('syncModalResources', null)
          })
          syncModalResources()
        }, { registry: config.layerRegistry, flush })

        // 层、消解层、焦点域与模态资源共用一份租约：展开时至多建一次，退场播完才释放，退场途中重开原样复用
        return trackPresenceResources({
          presence: refs.get('presence'),
          open: () => state.get() === 'open',
          track,
          acquire: () => {
            const release = acquire()
            return Object.assign(() => release(), {
              // 关闭时交接焦点：内容随即 inert，资源要留到退场播完，焦点不能跟着等。先撤下背景失活再归还，
              // 焦点不落进还对读屏藏着的背景（见 createModalLayerResources.reveal）
              returnFocus: () => {
                // 有背景失活句柄：先撤下失活再归还焦点；没有就直接归还
                if (revealBackgroundNow)
                  revealBackgroundNow(returnFocusNow)
                else
                  returnFocusNow?.()
              },
              reactivate: () => reactivateFocus?.(),
              // 退场播完后等开在本层里的层（比如内容里一颗按钮的提示）先退栈再释放
              nested: release.nested,
            })
          },
          // 退场中重开沿用原资源；角色变了要按这一次重建初始焦点语义，modal 本身由共享资源控制器原位切换
          shouldRebuildOnReopen: () => resourcePolicy !== (prop('role') ?? 'dialog'),
          // 关闭时撤下的背景失活在重开时补回
          onReopen: () => refs.get('syncModalResources')?.(),
          onReleased: () => prop('onExitComplete')?.(),
          doc: scope.getDoc(),
          flush,
          scope,
        })
      },
    },
  },
})
