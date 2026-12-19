/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { NormalizeProps, PressHandlers, PropTypes, Service } from '@xihan-ui/core'
import type { ApprovalApi, ApprovalPressedKey, ApprovalSchema, ApprovalScope, ApprovalStatus } from './approval.types'
import { createPressTracker, dataAttr, isComposingEvent, itemQuerySelector } from '@xihan-ui/core'
import { APPROVAL_EN_US } from '../locale/en-US'
import { resolveTranslations } from '../shared/translations'
import { approvalAnatomy } from './approval.anatomy'
import { canApproveScopes } from './approval.types'

const parts = approvalAnatomy.build()

const ROOT_SELECTOR = itemQuerySelector({ scope: approvalAnatomy.name, part: 'root' })
const NOTE_SELECTOR = itemQuerySelector({ scope: approvalAnatomy.name, part: 'note' })

/** 从按下的那个节点找到同一道闸门里的备注框；作者没渲染它时为 null。 */
function noteNear(from: EventTarget | null): HTMLElement | null {
  const el = from as HTMLElement | null
  return el?.closest?.(ROOT_SELECTOR)?.querySelector<HTMLElement>(NOTE_SELECTOR) ?? null
}

/** 判定状态对应的播报文案；待决与未识别的状态都按待决念。 */
function announcementOf(status: ApprovalStatus, translations: typeof APPROVAL_EN_US): string {
  // 三种终态各念各自的话，其余按待决
  switch (status) {
    case 'approved':
      return translations.approved
    case 'denied':
      return translations.denied
    case 'expired':
      return translations.expired
    default:
      return translations.pending
  }
}

/** 审批的连接层：产出各部件属性，把批准、拒绝、勾选、备注与按压接到机器；缺理由时拒绝要先要理由。 */
export function connectApproval<T extends PropTypes>(
  service: Service<ApprovalSchema>,
  normalize: NormalizeProps<T>,
): ApprovalApi<T> {
  const { state, prop, send, context, scope } = service
  const status = state.get()
  const settled = status !== 'pending'
  const loading = prop('loading') === true
  const granted = context.get('grantedScopes')
  const note = context.get('note')
  const scopes = prop('scopes')
  const translations = resolveTranslations(APPROVAL_EN_US, prop('translations'))
  const ids = scope.ids('approval', 'title', 'description')
  const rendered = prop('parts')
  // 必选项没勾满、或判定在途，都批不了；拒绝这条路不受它们影响
  const canApprove = !loading && canApproveScopes(scopes, granted)
  // 必选项没勾满的那一档：aria 上与在途同为 aria-disabled，家族按 data-disabled 给置灰面、按 data-loading 给在途面
  const gated = !loading && !canApprove
  const size = prop('size') ?? 'md'
  // 拒绝要写理由：只拦人手按的拒绝钮与 Escape，超时、卸载与宿主的 deny() 不是用户的判定
  const requireReason = prop('requireReason') === true
  const reasonMissing = requireReason && note.trim() === ''
  const reasonInvalid = reasonMissing && context.get('reasonPrompted') === true

  /**
   * 用户要拒绝：缺理由且备注框在场就把焦点带过去、标出无效，不发判定；
   * 备注框没渲染时照常拒绝——写不了理由的地方不能拦住拒绝这条路。
   */
  const denyByUser = (from: EventTarget | null, source: 'user' | 'escape'): void => {
    const field = reasonMissing ? noteNear(from) : null
    // 缺理由且备注框在场：标出无效、把焦点带过去，这次不发判定
    if (field) {
      send({ type: 'REASON.PROMPT' })
      field.focus()
      return
    }
    send({ type: 'DENY', source })
  }

  const isScopeGranted = (value: string): boolean => granted.includes(value)
  const scopeDisabled = (item: ApprovalScope): boolean => settled || loading || item.disabled === true

  // 按压通道：真源是机器 context 里「正被按住的那一个」，各部件按自己的键合成一份跟踪器；Space / Enter 与触屏按住
  // 投影 data-pressed，指针按住由 :active 表出，皮肤两者同一档。判定在途与必选项未勾满由机器守卫按 props 判，
  // 授权项自身的禁用只有 connect 知道，随 PRESS.START 带给守卫；落定的两颗钮原生 disabled，不派事件
  const pressed = context.get('pressed')
  const press = (key: ApprovalPressedKey, disabled = false): PressHandlers => createPressTracker({
    isPressed: () => context.get('pressed') === key,
    onChange: down => send(down ? { type: 'PRESS.START', key, disabled } : { type: 'PRESS.END', key }),
  })

  return {
    status,
    settled,
    loading,
    grantedScopes: granted,
    note,
    canApprove,
    reasonMissing,
    announcement: announcementOf(status, translations),
    approve: () => send({ type: 'APPROVE' }),
    deny: () => send({ type: 'DENY', source: 'api' }),
    setGrantedScopes: next => send({ type: 'SCOPE.SET', value: next }),
    setNote: next => send({ type: 'NOTE.SET', value: next }),
    isScopeGranted,

    // 不给 tabindex：内部按钮与勾选项都可聚焦，Escape 冒泡到这里即可。
    // 也不发 aria-busy——挂起中只在按钮上表达
    getRootProps: () => normalize.element({
      'role': 'group',
      ...parts.root.attrs,
      // 只引用作者渲染了的标题与说明：省略 parts 按都在场
      'aria-labelledby': rendered?.title !== false ? ids.title : undefined,
      'aria-describedby': rendered?.description !== false ? ids.description : undefined,
      'data-state': status,
      'data-loading': dataAttr(loading),
      'data-variant': prop('variant') ?? 'outline',
      'data-tone': prop('tone'),
      'data-size': prop('size'),
      // Escape 等价于点拒绝（缺理由时同样先要理由）；已落定、判定在途、关了 denyOnEscape 或其他键都放过
      'onKeyDown': (event: KeyboardEvent) => {
        // 备注框在根内，组合期间的 Escape 是收候选词框，不是拒绝
        if (isComposingEvent(event))
          return
        // loading 与拒绝钮同一道闸门：Escape 是那颗钮的键盘等价物，只锁住钮的话
        // 等待期里换只手按 Escape 照样打得出第二条判定
        if (event.key !== 'Escape' || settled || loading || prop('denyOnEscape') === false)
          return
        // 这不是「关闭」：本组件不提供不作答的出口
        event.preventDefault()
        denyByUser(event.target, 'escape')
      },
    }),

    getTitleProps: () => normalize.element({
      ...parts.title.attrs,
      id: ids.title,
    }),

    getDescriptionProps: () => normalize.element({
      ...parts.description.attrs,
      id: ids.description,
    }),

    // 不写 role：role=status 会把档位钉死成 polite，而这一格的档位是可配的
    getLiveRegionProps: () => normalize.element({
      ...parts['live-region'].attrs,
      'data-xh-visually-hidden': '',
      'aria-live': prop('live') ?? 'polite',
      'aria-atomic': 'true',
    }),

    getGroupProps: () => normalize.element({
      ...parts.group.attrs,
      'role': 'group',
      'aria-label': translations.scopes,
    }),

    // 每个复选框各占一个 Tab 停靠点，不做 roving：授权项要逐条读、逐条勾。
    // 整行是集合行：接 Action Control 的 row 档，ghost 形态、按下只换面不缩放；
    // 承载面的阶梯由根按 variant 经 host 槽下发；档位随 size 走
    getItemProps: (item) => {
      const handlers = press(`item:${item.value}`, scopeDisabled(item))
      return normalize.element({
        'role': 'checkbox',
        ...parts.item.attrs,
        'data-xh-action-control': '',
        'data-xh-action-profile': 'row',
        'data-xh-action-variant': 'ghost',
        'data-xh-action-display': 'always',
        'data-xh-action-size': size,
        'aria-checked': isScopeGranted(item.value) ? 'true' : 'false',
        'aria-disabled': scopeDisabled(item) ? 'true' : 'false',
        'aria-required': item.required === true ? 'true' : 'false',
        'data-value': item.value,
        'data-state': isScopeGranted(item.value) ? 'checked' : 'unchecked',
        'data-disabled': dataAttr(scopeDisabled(item)),
        'tabindex': settled ? -1 : 0,
        // Space 与触屏按住投影 data-pressed，皮肤的按下面同时认它与指针 :active（row 档只换面）；与勾选互相独立
        'data-pressed': dataAttr(pressed === `item:${item.value}`),
        // 点击勾选或取消勾选；已落定、判定在途或该项禁用时不响应
        'onClick': () => {
          // 该项可操作才翻转
          if (!scopeDisabled(item))
            send({ type: 'SCOPE.TOGGLE', value: item.value })
        },
        // 只认 Space，Enter 刻意不参与——与原生复选框一致；role=checkbox 没有 Enter 这条激活键，Enter 也不进按压面。
        // 同一个 keydown 先过跟踪器再翻转
        'onKeyDown': (event: KeyboardEvent) => {
          // 只认 Space，其他键放过；Enter 刻意不参与
          if (event.key !== ' ' && event.key !== 'Spacebar')
            return
          handlers.onKeyDown(event)
          event.preventDefault()
          // 按住不放会连发 keydown，勾选会来回翻转；键照样吞掉，只是不重复执行
          if (event.repeat)
            return
          if (!scopeDisabled(item))
            send({ type: 'SCOPE.TOGGLE', value: item.value })
        },
        'onKeyUp': handlers.onKeyUp,
        'onBlur': handlers.onBlur,
        'onPointerDown': handlers.onPointerDown,
        'onPointerUp': handlers.onPointerUp,
        'onPointerCancel': handlers.onPointerCancel,
      })
    },

    getItemIndicatorProps: item => normalize.element({
      ...parts['item-indicator'].attrs,
      'data-xh-glyph': '',
      'aria-hidden': true,
      'data-state': isScopeGranted(item.value) ? 'checked' : 'unchecked',
    }),

    // 排在勾选项之内，文本自然构成它的可及名
    getItemTextProps: item => normalize.element({
      ...parts['item-text'].attrs,
      'data-value': item.value,
    }),

    // 只随判定载荷发出，不参与 canApprove。判过了就跟着两颗按钮一起禁用。
    // 要求写理由时它就是拒绝的理由：名字换成理由、标必填，缺理由时按过拒绝就标无效
    getNoteProps: () => normalize.input({
      ...parts.note.attrs,
      'type': 'text',
      'value': note,
      'aria-label': requireReason ? translations.reason : translations.note,
      'aria-required': requireReason ? 'true' : undefined,
      'aria-invalid': reasonInvalid ? 'true' : undefined,
      'placeholder': translations.notePlaceholder,
      'disabled': settled || undefined,
      'data-state': status,
      'data-invalid': dataAttr(reasonInvalid),
      'onInput': (event: Event) => {
        send({ type: 'NOTE.SET', value: (event.target as HTMLInputElement).value })
      },
    }),

    /**
     * 待决时一颗呼吸的圆点：这道闸门正等着人来判，表达「正在进行、需要被察觉」。
     * 判过了就收起，由结果那一格接着表达。对读屏隐藏：待决与否由播报区与两颗按钮说清
     */
    getPendingIndicatorProps: () => normalize.element({
      ...parts['pending-indicator'].attrs,
      // 机器按 id 找到它，等它的淡出播完再藏起
      'id': scope.partId('approval', 'pending-indicator'),
      'aria-hidden': true,
      'hidden': (settled && !context.get('pendingRendered')) || undefined,
      'data-state': status,
    }),

    // 逐秒变化的剩余时间若进活区会不停打断；截止这件事在播报区里一次说清
    getTimerProps: () => normalize.element({
      ...parts.timer.attrs,
      'aria-hidden': true,
      'data-state': status,
    }),

    // 判定落定后才露出的那一格。文字由播报区念，这里只给眼睛看
    // 语气随判定：批准 success，拒绝与超时同档 danger（超时按拒绝收口）
    getResultProps: () => normalize.element({
      ...parts.result.attrs,
      'aria-hidden': true,
      'hidden': !settled || undefined,
      'data-state': status,
      'data-tone': status === 'approved' ? 'success' : settled ? 'danger' : undefined,
    }),

    // 只排布两颗按钮，不承载语义
    // 判定在途的环挂在两颗钮那一行上：连接层只拿到「有一条判定在途」，拿不到是哪一颗按下的
    getFooterProps: () => normalize.element({
      ...parts.footer.attrs,
      'data-xh-loading-ring': '',
      'data-loading': dataAttr(loading),
    }),

    // 待决时用 aria-disabled 而不是原生 disabled：保住可聚焦，让读屏念得到为什么按不动。
    // 离散动作控件：接 Action Control 的 text 档 solid 形态（判定闸门里的主要动作）；
    // 家族只认 data-disabled 给禁用面，没勾满与落定都投它，在途不投（那一档另有在途面）。
    // 语气与 Button 同构地投在这颗钮自己身上：家族的深色 solid 规则只看触发器自身的 data-tone，
    // 没有它就把实心面改写成品牌色，亮色语气色、暗色品牌蓝，两套主题对不上
    getApproveTriggerProps: () => normalize.button({
      ...parts['approve-trigger'].attrs,
      'type': 'button',
      'data-xh-action-control': '',
      'data-xh-action-profile': 'text',
      'data-xh-action-variant': 'solid',
      'data-xh-ink-surface': '',
      'data-xh-action-display': 'always',
      'data-xh-action-size': size,
      'data-tone': prop('tone'),
      'aria-disabled': (!canApprove || loading) ? 'true' : 'false',
      'aria-busy': loading ? 'true' : undefined,
      'aria-label': translations.approve,
      'disabled': settled || undefined,
      'data-state': status,
      'data-loading': dataAttr(loading),
      'data-disabled': dataAttr(settled || gated),
      // Space / Enter 与触屏按住投影 data-pressed，家族的按下面同时认它与指针 :active；在途与没勾满不进
      'data-pressed': dataAttr(pressed === 'approve'),
      ...press('approve'),
      // 点批准：交给机器，机器还会按必选项与在途状态再把一道关
      'onClick': () => {
        // 已落定或批不了：忽略
        if (!settled && canApprove)
          send({ type: 'APPROVE' })
      },
    }),

    // 拒绝不吃必选项那道闸门——没勾满照样拒得掉。但一条判定已经在途时它必须跟批准一样锁住：
    // 状态机要等宿主回话才落定，这段空窗里再按一次就会送出第二条判定，闸门后面的系统收到
    // 两条相互矛盾的结论。锁法与批准同构：aria-disabled 而不是原生 disabled，保住可聚焦，
    // 让读屏念得到为什么按不动
    // 接 Action Control 的 text 档 outline 形态：非 Button 的触发器缺省中性描边
    getDenyTriggerProps: () => normalize.button({
      ...parts['deny-trigger'].attrs,
      'type': 'button',
      'data-xh-action-control': '',
      'data-xh-action-profile': 'text',
      'data-xh-action-variant': 'outline',
      'data-xh-action-display': 'always',
      'data-xh-action-size': size,
      'aria-disabled': loading ? 'true' : 'false',
      'aria-busy': loading ? 'true' : undefined,
      'aria-label': translations.deny,
      'disabled': settled || undefined,
      'data-state': status,
      'data-loading': dataAttr(loading),
      'data-disabled': dataAttr(settled),
      // Space / Enter 与触屏按住投影 data-pressed，家族的按下面同时认它与指针 :active；在途不进
      'data-pressed': dataAttr(pressed === 'deny'),
      ...press('deny'),
      // 点拒绝：缺理由时先要理由，否则直接拒绝
      'onClick': (event?: MouseEvent) => {
        // 已落定或判定在途：忽略
        if (!settled && !loading)
          denyByUser(event?.currentTarget ?? null, 'user')
      },
    }),
  }
}
