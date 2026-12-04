/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { KeyboardTable } from '../spec/types'

// Transfer 不是 APG 的一个模式，它是两个多选 listbox 加中间的搬运按钮。
// 列表那一半逐条对齐 listbox 的键盘规格，按钮那一半是原生 button 的激活行为。
const APG = 'https://www.w3.org/WAI/ARIA/apg/patterns/listbox/#keyboardinteraction'

export const transferKeyboard: KeyboardTable = {
  component: 'transfer',
  source: APG,
  rows: [
    { id: 'transfer.kbd.press', keys: ['Enter', 'Space'], when: 'held on 条目 / 全选格 / 搬运按钮, 未禁用、未只读、未加载且部件自身可用', does: '按住期间条目、全选格或搬运按钮投影 data-pressed，与指针 :active 同一副按压面；抬起或失焦撤下，搬完后按钮失去可搬的条目时由机器撤下。勾选与搬运语义照旧由这一次按键承担' },
    { id: 'transfer.kbd.tab', keys: ['Tab', 'Shift+Tab'], when: 'focus outside a list', does: '每一侧列表只占一个 Tab 位：焦点进入该侧锚点条目，无锚点时先落列表容器再由它转投；两个搬运按钮与两个全选格各自另占一位，禁用时自动退出 Tab 序列；分组全选格长在列表里，不进 Tab 序列、对读屏隐藏' },
    { id: 'transfer.kbd.next', keys: ['ArrowDown'], when: 'focus in a list', does: '焦点移到本侧下一个可停留条目（禁用项跳过、尽头按 loop 回绕）；不会走到对面那一侧去' },
    { id: 'transfer.kbd.prev', keys: ['ArrowUp'], when: 'focus in a list', does: '焦点移到本侧上一个可停留条目' },
    { id: 'transfer.kbd.first', keys: ['Home'], when: 'focus in a list', does: '焦点移到本侧首个可停留条目' },
    { id: 'transfer.kbd.last', keys: ['End'], when: 'focus in a list', does: '焦点移到本侧末个可停留条目' },
    { id: 'transfer.kbd.toggle', keys: ['Space', 'Enter', 'Ctrl+Space'], when: 'focus on item, 本侧可勾选', does: '切换焦点条目的勾选态，其余勾选不动；条目禁用、或已被搜索藏起来则不认' },
    { id: 'transfer.kbd.extend', keys: ['Shift+ArrowDown', 'Shift+ArrowUp'], when: 'focus in a list, 本侧可勾选', does: '焦点移到相邻条目并切换它的勾选态；反向移动即取消刚扩展进来的条目' },
    { id: 'transfer.kbd.select-all', keys: ['Ctrl+A', 'Cmd+A'], when: 'focus in a list, 本侧可勾选', does: '勾中本侧全部可操作条目（可见且未禁用）；已经全勾则一并取消' },
    { id: 'transfer.kbd.group-select-all', keys: ['Ctrl+Shift+A', 'Cmd+Shift+A'], when: 'focus on item, 本侧可勾选, 焦点条目写了 group', does: '勾中焦点条目所在那一组在本侧的全部可操作条目；已经全勾则一并取消。与分组全选格同一口径；焦点条目不属于任何组时该键放行给页面' },
    { id: 'transfer.kbd.move', keys: ['ArrowRight', 'ArrowLeft'], when: 'focus in a list, 该方向指向对面且可以移动', does: '把本侧勾选的条目移动到对面（dir=rtl 时左右语义对调）；移动完成后焦点落到目标侧的列表上。方向指向本侧、或当前无法移动时该键放行给页面' },
    { id: 'transfer.kbd.trigger', keys: ['Enter', 'Space'], when: 'focus on to-target-trigger / to-source-trigger', does: '把对面勾中的条目搬过来（原生按钮的激活行为）；搬完按钮多半随即变禁用，焦点改落到目的地那一侧的列表上' },
    { id: 'transfer.kbd.select-all-trigger', keys: ['Enter', 'Space'], when: 'focus on select-all-trigger', does: '全选/取消全选该侧可操作条目（原生按钮的激活行为）；三态经 aria-checked 上报，半选时是 mixed' },
  ],
}
