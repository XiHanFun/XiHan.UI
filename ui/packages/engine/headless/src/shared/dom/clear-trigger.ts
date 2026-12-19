/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 输入控件里与指示符并排的内嵌清空钮：属性与按压处理器全族一份。
// 有值才出现、出现即可用：清不了就 hidden 而不是禁用——清空钮与下拉钮并排时一个灰着一个亮着，用户分不清哪个能点；
// 收起而不卸载，WC 里节点是作者写的。不占 Tab 位但对读屏可见，键盘怎么清值各组件不同，写在调用处；
// 按下不夺焦（焦点留在宿主上），点完由组件自己发 VALUE.CLEAR、通知 onClear、把焦点送回宿主。
// 门禁经 tooling/scripts/lib/connect-getters.mjs 的 SHARED_ATTR_HELPERS 把这里的字面量展开回各组件逐个核。

import type { PressHandlers } from '@xihan-ui/core'
import { dataAttr } from '@xihan-ui/core'

export interface ClearTriggerOptions {
  /** 组件的尺寸档；组件没写时由调用处按 md 给。 */
  size: string
  /** 控件里有值：投影 data-xh-action-has-value，配合 has-value 显示策略。 */
  hasValue: boolean
  /** 此刻清得了：清不了整个收起，点击也不作数。 */
  canClear: boolean
  /** 这颗钮正被键盘或触屏按住。 */
  pressed: boolean
  /** 这颗钮的按压通道。 */
  press: PressHandlers
  /** 可及名（文案桶里的 clearTrigger）。 */
  label: string
  /** 清得了时点下去要做的事：发 VALUE.CLEAR、通知 onClear、把焦点送回宿主。 */
  onClear: (event: MouseEvent) => void
}

/** 内嵌清空钮除部件身份（parts['clear-trigger'].attrs）以外的全部属性，组件展开在自己的 getter 里。 */
export function clearTriggerProps(o: ClearTriggerOptions): Record<string, unknown> {
  return {
    'data-xh-glyph': '',
    'data-xh-action-control': '',
    'data-xh-action-profile': 'field-inset',
    'data-xh-action-variant': 'ghost',
    'data-xh-action-display': 'has-value',
    'data-xh-action-size': o.size,
    'data-xh-action-has-value': dataAttr(o.hasValue),
    'data-pressed': dataAttr(o.pressed),
    'type': 'button',
    'tabindex': -1,
    'aria-label': o.label,
    'hidden': !o.canClear || undefined,
    // 左键按下时拦住默认行为，免得输入框因按钮抢走焦点而失焦；再交给按压跟踪器
    'onPointerDown': (event: PointerEvent) => {
      // 只拦左键
      if (event.button === 0)
        event.preventDefault()
      o.press.onPointerDown(event)
    },
    'onPointerUp': o.press.onPointerUp,
    'onPointerCancel': o.press.onPointerCancel,
    'onKeyDown': o.press.onKeyDown,
    'onKeyUp': o.press.onKeyUp,
    'onBlur': o.press.onBlur,
    // 点击：有值可清才触发清空
    'onClick': (event: MouseEvent) => {
      // 有值可清才触发
      if (o.canClear)
        o.onClear(event)
    },
  }
}
