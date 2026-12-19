/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ItemQuery, NormalizeProps, PropTypes, Service } from '@xihan-ui/core'
import type { PinInputApi, PinInputSchema } from './pin-input.types'
import { dataAttr, focusSafely, hasCommandModifier, isComposingEvent, navIntentFromKey, queryItems, readDirection, stepIndex } from '@xihan-ui/core'
import { PIN_INPUT_EN_US } from '../locale/en-US'
import { disabledByFieldset } from '../shared/dom/fieldset-disabled'
import { hiddenInputProps } from '../shared/dom/hidden-input'
import { resolveTranslations } from '../shared/translations'
import { pinInputAnatomy, pinInputCellId } from './pin-input.anatomy'
import { firstEmptyPinIndex, isPinComplete, padPinValue, pinLength, sanitizePin } from './pin-input.machine'

const parts = pinInputAnatomy.build()

// 格子集合只在事件处理器里查活 DOM，顺序即文档序。
const INPUT_QUERY: ItemQuery = { scope: pinInputAnatomy.name, part: 'input' }

/** 剥掉框里本来就有的那个字符，剩下的才是这次真正键入的内容；旧字符从它出现的那一头剥掉。 */
function incomingChars(raw: string, current: string): string {
  const chars = [...raw]
  // 框里原本没有字，或这次键入不足两个字符：整串都是新键入的
  if (current === '' || chars.length < 2)
    return raw
  // 旧字符排在最前（新字符敲在它后面）：剥掉开头那一个
  if (chars[0] === current)
    return chars.slice(1).join('')
  // 旧字符排在最后（新字符敲在它前面）：剥掉末尾那一个
  if (chars[chars.length - 1] === current)
    return chars.slice(0, -1).join('')
  return raw
}

/** 分格输入的连接层：从机器取值与焦点锚点，产出各部件的属性，以及输入、粘贴、聚焦、失焦与键盘的处理器。 */
export function connectPinInput<T extends PropTypes>(
  service: Service<PinInputSchema>,
  normalize: NormalizeProps<T>,
): PinInputApi<T> {
  const { context, prop, send, scope } = service
  const length = pinLength(prop('length'))
  const type = prop('type') ?? 'numeric'
  const pattern = prop('pattern')
  const disabled = !!prop('disabled')
  // 只因原生 fieldset 而禁用时，里面的原生控件已由浏览器停用，不另写 disabled
  const nativeDisabled = disabled && !disabledByFieldset(prop)
  const readOnly = !!prop('readOnly')
  const required = !!prop('required')
  const invalid = !!prop('invalid')
  const mask = !!prop('mask')
  const otp = !!prop('otp')
  const value = padPinValue(context.get('value'), length)
  const valueAsString = value.join('')
  const complete = isPinComplete(value)
  const focusedIndex = context.get('focusedIndex') ?? -1
  const label = resolveTranslations(PIN_INPUT_EN_US, prop('translations'))
  const ids = scope.ids('pin-input', 'label')
  const inputId = (index: number): string => pinInputCellId(scope, index)

  // 按顺序录入：焦点不许越过第一个空格。只读与禁用不设限，那两档值改不动，
  // 把焦点往回拽只会挡住读与复制
  const orderedEntry = !disabled && !readOnly
  // 这一格之后的格子还轮不到：填满时是 -1，即哪一格都能落
  const lockedFrom = orderedEntry ? firstEmptyPinIndex(value) : -1

  // 处理器里一律读活值而不是闭包里那份快照
  const liveValue = (): string[] => padPinValue(context.get('value'), length)

  /** 事件那一刻现查同组格子：文档序即下标序，不缓存节点数组。 */
  const boxesOf = (el: HTMLElement): HTMLElement[] =>
    queryItems(el.closest<HTMLElement>(parts.root.selector), INPUT_QUERY)

  /**
   * 把 DOM 焦点搬到机器裁定的锚点上：锚点在组外（填满收工）就撤走焦点，否则聚焦那一格并全选，
   * 使打字替换而非追加。落点一律由机器裁，这里不再按值裁一次——受控值此刻可能还没写回，
   * 按它裁会把焦点拽回刚填过的格子。
   */
  const followAnchor = (from: HTMLInputElement): void => {
    const target = context.get('focusedIndex') ?? -1
    // 锚点在组外（填满并开了 blurOnComplete）：撤走焦点
    if (target < 0) {
      from.blur()
      return
    }
    const boxes = boxesOf(from)
    // 同组一个格子都查不到（节点已卸）：不搬
    if (!boxes.length)
      return
    focusSafely(boxes[Math.min(target, boxes.length - 1)], { select: true })
  }

  /** 把框里的内容拨回权威值：非法字符被丢弃、多字符铺开时值不变，宿主不重渲，须手动同步。 */
  const resync = (el: HTMLInputElement, index: number): void => {
    const next = liveValue()[index] ?? ''
    // 框里的字与权威值不一致才回写，一致时不去碰，免得打断光标
    if (el.value !== next)
      el.value = next
  }

  /** 把一段字符从某一格起铺进值里，再把框内容与焦点拨到机器裁定的位置。 */
  const fillFrom = (el: HTMLInputElement, index: number, chars: string): void => {
    send({ type: 'VALUE.FILL', index, value: chars })
    resync(el, index)
    followAnchor(el)
  }

  // 形态默认落 outline：不写时 root 如实投影，皮肤不再依赖缺省档
  const variant = prop('variant') ?? 'outline'

  return {
    value,
    valueAsString,
    complete,
    length,
    focusedIndex,
    disabled,
    readOnly,
    invalid,
    setValue: next => send({ type: 'VALUE.SET', value: next }),
    clear: () => send({ type: 'VALUE.CLEAR' }),

    getRootProps: () => normalize.element({
      ...parts.root.attrs,
      // 一组格子对读屏是一个整体，标题由 label 提供
      'role': 'group',
      'aria-labelledby': prop('labelled') ? ids.label : undefined,
      'aria-label': prop('ariaLabel'),
      // 三个视觉轴只落在 root 上，格子从这里继承皮肤声明的私有槽
      'data-variant': variant,
      'data-tone': prop('tone'),
      'data-size': prop('size'),
      'data-disabled': dataAttr(disabled),
      'data-readonly': dataAttr(readOnly),
      'data-invalid': dataAttr(invalid),
      'data-complete': dataAttr(complete),
    }),

    // 分段：连着的几格圈成一段，纯排版。格子的下标由作者在部件上声明，与嵌不嵌套无关
    getGroupProps: () => normalize.element({
      ...parts.group.attrs,
      'data-disabled': dataAttr(disabled),
      'data-invalid': dataAttr(invalid),
    }),

    // 段间分隔：读屏念出来只会打断验证码，这里一律不进可及树
    getSeparatorProps: () => normalize.element({
      ...parts.separator.attrs,
      'aria-hidden': true,
      'data-disabled': dataAttr(disabled),
    }),

    getLabelProps: () => normalize.label({
      ...parts.label.attrs,
      'id': ids.label,
      // for 恒指向首格：这是一份不随值变动的关联，点标题即落到首格，
      // 再由落焦裁定接手（值还空着时那里就是第一个空格）
      'for': inputId(0),
      'data-disabled': dataAttr(disabled),
    }),

    // 每一格 input 自身就是 Field Chrome 的 chrome 节点：描边、底、圆角与五态由家族按 data-variant 画；
    // 不投影 data-xh-field-input，否则家族会把格子的边框重置掉
    getInputProps: ({ index }) => normalize.input({
      ...parts.input.attrs,
      'id': inputId(index),
      'data-index': String(index),
      'data-xh-field-chrome': '',
      'data-xh-field-size': prop('size') ?? 'md',
      'data-variant': variant,
      'data-disabled': dataAttr(disabled),
      'data-readonly': dataAttr(readOnly),
      'data-invalid': dataAttr(invalid),
      // 这一格填没填上；皮肤据此把填过的格子与还空着的分开
      'data-empty': dataAttr((value[index] ?? '') === ''),
      'data-focus': dataAttr(focusedIndex === index),
      // 还轮不到的格子退出 Tab 序列：留在序列里，Tab 一停上去就会被拨回第一个空格，
      // 键盘与读屏用户按多少下都走不出这一组
      'tabindex': lockedFrom >= 0 && index > lockedFrom ? -1 : undefined,
      // 每格自带名字，读屏念得出这是第几格、一共几格；
      // label 部件命名的是整组（root 的 aria-labelledby），单格的名字只能由这里给
      'aria-label': label.input(index + 1, length),
      // 遮蔽走原生 password，读屏与密码管理器才认得
      'type': mask ? 'password' : 'text',
      // 移动端弹哪种键盘由 type 决定，与 otp 无关
      'inputmode': type === 'numeric' ? 'numeric' : 'text',
      // one-time-code 是系统填入短信验证码的钩子；不是一次性验证码就明确关掉自动填充
      'autocomplete': otp ? 'one-time-code' : 'off',
      'placeholder': prop('placeholder'),
      'value': value[index] ?? '',
      // 单体表单控件用原生 disabled，禁用的格子不可聚焦
      'disabled': nativeDisabled || undefined,
      // 只读仍可聚焦、可复制，写不进
      'readonly': readOnly || undefined,
      'required': required || undefined,
      'aria-invalid': invalid ? 'true' : 'false',
      // 输入事件：框被清空就清格；否则剥掉旧字符、按准入表过滤，再从本格起铺开
      'onInput': (event: Event) => {
        const el = event.currentTarget as HTMLInputElement
        const raw = el.value
        if (raw === '') {
          // 框被清空（剪切、输入法回删这类不走 Backspace 的删除）
          send({ type: 'VALUE.CLEAR_AT', index })
          resync(el, index)
          return
        }
        const chars = sanitizePin(incomingChars(raw, liveValue()[index] ?? ''), type, pattern)
        if (chars === '') {
          // 敲进来的全是不接受的字符：值不动，框里也不留下它们
          resync(el, index)
          return
        }
        // 单字符与整串（系统自动填充验证码时会把整串塞进这一格）走同一条铺开路径
        fillFrom(el, index, chars)
      },
      // 粘贴：整串按格分发，不让浏览器把整串塞进一格
      'onPaste': (event: ClipboardEvent) => {
        // 自己按格分发，浏览器默认会把整串塞进一格
        event.preventDefault()
        const el = event.currentTarget as HTMLInputElement
        const chars = sanitizePin(event.clipboardData?.getData('text') ?? '', type, pattern)
        // 粘贴内容过滤后一个字符都不剩：值不动
        if (chars === '')
          return
        fillFrom(el, index, chars)
      },
      // 聚焦：通知机器记下锚点，再按机器裁定的落点搬焦点
      'onFocus': (event: FocusEvent) => {
        // 格子先于机器可聚焦：Vue 里由同一次改动触发的父组件 post 侦听排在新挂组件的 onMounted 之前，
        // 作者在那里聚焦刚渲出的格子时机器还没启动。这时派的事件被丢弃、锚点仍是 -1，照它搬就把这一格失焦了。
        // 这一下不接，机器启动时认领焦点所在的格子
        if (service.getStatus() !== 'Started')
          return
        send({ type: 'INPUT.FOCUS', index })
        // 机器裁定的落点与点中的那一格不同（前面还空着）时，把焦点交过去。
        // 裁定过的落点自己再裁一次仍是它，所以这一步至多搬一次，不会来回弹
        followAnchor(event.currentTarget as HTMLInputElement)
      },
      // 失焦：只清自己持有的锚点
      'onBlur': () => {
        // 只在本格当下持有焦点锚点时才清，避免格间移动时抹掉刚记下的锚点
        if (context.get('focusedIndex') === index)
          send({ type: 'INPUT.BLUR' })
      },
      // 键盘：Backspace / Delete 清格，左右键移格，其余按键放行给输入框
      'onKeyDown': (event: KeyboardEvent) => {
        // 整组禁用，或带命令修饰键的组合（复制、全选之类）：交给浏览器
        if (disabled || hasCommandModifier(event))
          return
        // 组合期间的按键属于输入法候选框，组件一律不接
        if (isComposingEvent(event))
          return
        const el = event.currentTarget as HTMLInputElement
        if (event.key === 'Backspace') {
          // 整条自己接管，避免浏览器删完再派一次 input 事件
          event.preventDefault()
          // 本格有字：清掉本格，焦点不动
          if (liveValue()[index]) {
            send({ type: 'VALUE.CLEAR_AT', index })
            resync(el, index)
            return
          }
          // 空格子上的退格：退回上一格并把它清掉；清格把锚点停在被清的那一格，照着搬过去
          if (index > 0) {
            send({ type: 'VALUE.CLEAR_AT', index: index - 1 })
            followAnchor(el)
          }
          return
        }
        // Delete：清掉本格，焦点不动
        if (event.key === 'Delete') {
          event.preventDefault()
          send({ type: 'VALUE.CLEAR_AT', index })
          resync(el, index)
          return
        }
        // 只认水平轴，上下键放行给页面滚动
        const intent = navIntentFromKey(event, { axis: 'horizontal', dir: readDirection(event.currentTarget as Element) })
        // 不是左右移格键：放行
        if (!intent)
          return
        // 左右键改成移格，拦下输入框默认的移动光标
        event.preventDefault()
        const boxes = boxesOf(el)
        // 不回绕：末格再按右键停住
        const target = stepIndex(boxes.length, index, intent, { loop: false })
        // 已在首格或末格、不回绕：不动
        if (target < 0)
          return
        // 往回改上一格照走，往前越不过第一个空格：先交机器裁定锚点，再照锚点搬
        send({ type: 'INPUT.FOCUS', index: target })
        followAnchor(el)
      },
    }),

    getHiddenInputProps: () => normalize.input({
      ...parts['hidden-input'].attrs,
      'data-xh-visually-hidden': '',
      ...hiddenInputProps({
        name: prop('name'),
        value: valueAsString,
        disabled: nativeDisabled,
      }),
    }),
  }
}
