/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ControlVariant, NormalizeProps, PropTypes, Service } from '@xihan-ui/core'
import type { TagApi, TagPressedPart, TagPressPort, TagSchema, TagVariant } from './tag.types'
import { createPressTracker, dataAttr } from '@xihan-ui/core'
import { TAG_EN_US } from '../locale/en-US'
import { disabledByFieldset } from '../shared/dom/fieldset-disabled'
import { resolveTranslations } from '../shared/translations'
import { tagAnatomy } from './tag.anatomy'

const parts = tagAnatomy.build()

/**
 * 控件面到标签形态的映射：subtle 的面本身是淡底，摆描边标签才看得出是一枚标签；
 * 默认实体面、outline 与 ghost 均摆淡底标签。
 * 形态恒有值，语气才有落点——tag 的语气规则都挂在形态之下。
 */
export function tagVariantForControl(variant: ControlVariant | undefined): TagVariant {
  return variant === 'subtle' ? 'outline' : 'subtle'
}

/** 标签的 props：机器路从 service 读，快路直接收一份。 */
type TagProps = TagSchema['props']

/** 展开态住在哪儿：机器路读状态、快路读一个本地格子。 */
interface TagOpenPort {
  get: () => boolean
  set: (open: boolean) => void
  /** 收起后根节点是否还留着（退场动画在播）；不给即收起立刻藏起。 */
  rendered?: boolean
  /** 根节点的 id：机器路按它找节点等退场播完；快路不写。 */
  rootId?: string
}

/** 没有宿主供给按压通道的静态标签：两个部件都不投影、也不合成处理器。 */
const NO_PRESS: TagPressPort = {
  pressed: null,
  handlers: () => ({}) as never,
}

/** 按开合端口与按压端口算出标签的 connect 接口，有机器与无机器两条路共用。 */
function buildTagApi<T extends PropTypes>(
  prop: <K extends keyof TagProps>(key: K) => TagProps[K],
  port: TagOpenPort,
  press: TagPressPort,
  normalize: NormalizeProps<T>,
): TagApi<T> {
  const translations = resolveTranslations(TAG_EN_US, prop('translations'))
  const open = port.get()
  // 收起后先播完退场才写 hidden：期间 data-state 已是 closed，根节点不可交互
  const exiting = !open && !!port.rendered
  // 标签默认不给关闭钮：多数标签只是身份标记，摘不摘得掉由作者说了算
  const closable = prop('closable') ?? false
  const disabled = !!prop('disabled')
  // 禁用或只读的标签摘不掉：关闭钮仍在位置上，但按不动；只读不落到 root，标签本身不置灰
  const canClose = closable && !disabled && !prop('readOnly')
  // 关闭钮的原生 disabled 不算只因原生 fieldset 的那份禁用：浏览器已停用它，撤掉 fieldset 当场恢复
  const nativeCanClose = closable && !(disabled && !disabledByFieldset(prop)) && !prop('readOnly')

  // 请求改开合：与当前相同就不发，免得重复通知
  const setOpen = (next: boolean): void => {
    if (next !== open)
      port.set(next)
  }

  return {
    open,
    closable,
    disabled,
    setOpen,

    getRootProps: () => normalize.element({
      ...parts.root.attrs,
      // 三轴只落在 root 上，子部件靠继承拿到语气槽；缺省档由皮肤承担，这里不补默认值
      'data-variant': prop('variant'),
      'data-tone': prop('tone'),
      'data-size': prop('size'),
      // 实心档是一块彩色面：面内的图标与作者内容成为墨色域
      'data-xh-ink-surface': dataAttr(prop('variant') === 'solid'),
      'id': port.rootId,
      'data-state': open ? 'open' : 'closed',
      'data-disabled': dataAttr(disabled),
      'hidden': (!open && !exiting) || undefined,
      'inert': exiting || undefined,
      // 按压通道：把标签当可选条目用的宿主（tag-group）按住这一枚时投影；与选中、显隐都无关
      'data-pressed': dataAttr(press.pressed === 'root'),
      ...press.handlers('root'),
    }),

    // 标签文字所在的块，横向空间不够时由皮肤截断
    getLabelProps: () => normalize.element({
      ...parts.label.attrs,
    }),

    getCloseTriggerProps: () => normalize.button({
      ...parts['close-trigger'].attrs,
      'data-xh-glyph': '',
      'type': 'button',
      // 摘掉一枚标签这个动作在 select 与 tags-input 里念的是 Delete，三处用同一个词
      'aria-label': translations.close,
      // 单体控件用原生 disabled：不可聚焦、也不占 Tab 位
      'disabled': !nativeCanClose || undefined,
      'data-disabled': dataAttr(!canClose),
      // 不开放关闭时连按钮一起收起，不留一个按不动的叉；
      // 只是禁用（closable 仍为真）时按钮留在原地，标签的宽度不会因禁用而跳变
      'hidden': !closable || undefined,
      // Space / Enter 与触屏按住投影 data-pressed，皮肤的按下面同时认它与指针 :active
      'data-pressed': dataAttr(press.pressed === 'close-trigger'),
      ...press.handlers('close-trigger'),
      // 点关闭钮：把标签收起
      'onClick': () => {
        // 作者把这份 props 摊到非按钮节点上时原生 disabled 不生效，守卫得自己带
        if (!canClose)
          return
        setOpen(false)
      },
    }),
  }
}

/** 接上机器的标签 connect：开合取自机器状态，按压取自 context，关闭意图作为 OPEN / CLOSE 事件发给机器。 */
export function connectTag<T extends PropTypes>(
  service: Service<TagSchema>,
  normalize: NormalizeProps<T>,
): TagApi<T> {
  const { state, prop, send, context, scope } = service
  return buildTagApi(
    prop as never,
    {
      get: () => state.get() === 'open',
      set: next => send({ type: next ? 'OPEN' : 'CLOSE' }),
      rendered: context.get('rendered'),
      // 只有可关闭的标签需要按 id 找回根节点播退场；不可关闭的在 Vue / React 走无机器的快路、
      // 不带 id，这里跟着不投影，三端同一份 DOM
      rootId: prop('closable') ? scope.partId('tag', 'root') : undefined,
    },
    {
      // 真源在机器 context，跟踪器只把键盘与粗指针的按住翻成事件
      pressed: context.get('pressed'),
      handlers: (part: TagPressedPart) => createPressTracker({
        isPressed: () => context.get('pressed') === part,
        onChange: down => send({ type: down ? 'PRESS.START' : 'PRESS.END', part }),
      }),
    },
    normalize,
  )
}

/**
 * 不建机器的连接层：给「这一枚标签不可能改状态」的场合用。
 *
 * 标签的事件只有 OPEN / CLOSE 两个，都从关闭钮或 setOpen 来。不给关闭钮时
 * 这两条路都走不到，状态恒等于 `open ?? defaultOpen ?? true`——一台机器
 * 在这里纯属开销，而表格一页几十行、每行几个状态药丸就是几百台。
 *
 * 受控（open 给定）时 `store` 只管发意图，展开态每次都从 prop 现读；
 * 非受控时 `store` 是宿主自己的一个格子。两种语义与机器路逐条一致。
 *
 * press 是宿主替它供给的按压通道（tag-group 按条目记按住的那一枚），未提供时两个部件都不接按压。
 */
export function connectStaticTag<T extends PropTypes>(
  props: TagProps,
  store: TagOpenPort,
  normalize: NormalizeProps<T>,
  press: TagPressPort = NO_PRESS,
): TagApi<T> {
  const controlled = props.open !== undefined
  return buildTagApi(
    (<K extends keyof TagProps>(key: K) => props[key]) as never,
    {
      get: store.get,
      // 请求改开合：非受控才写宿主的格子，受控与否都通知使用者
      set: (next) => {
        // 受控时不落内部值，只发意图——与机器路的 isOpenControlled 守卫同一条规矩
        if (!controlled)
          store.set(next)
        props.onOpenChange?.({ open: next })
      },
    },
    press,
    normalize,
  )
}
