/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { ActionVariant, Size, Tone } from '@xihan-ui/core'
import type { TogglePressedChangeDetails, ToggleSchema } from '@xihan-ui/headless'
import { connectToggle, toggleAnatomy, toggleMachine, toggleMeta } from '@xihan-ui/headless'
import { BOOLEAN_CONVERTER } from '../dom/converters'
import { emitEvent } from '../dom/emit-event'
import { wcNormalize } from '../dom/normalize'
import { XhElement } from '../element-base'
import { MachineController } from '../runtime/machine-controller'

/**
 * `<xh-toggle>`：Light-DOM 行为宿主，运行 toggle 状态机并把 connect 产出接到 root 角色节点。
 *
 * @customElement xh-toggle
 * @attr {boolean} pressed - 受控按下态；未提供该属性即非受控
 * @attr {boolean} default-pressed - 非受控初始为按下
 * @attr {boolean} disabled - 禁用
 * @attr {'solid'|'subtle'|'outline'|'ghost'} variant - 形态，默认 subtle；solid 只在按下时品牌实心，未按下按 ghost 取面
 * @attr {'brand'|'neutral'|'success'|'warning'|'danger'|'info'} tone - 颜色
 * @attr {'sm'|'md'|'lg'} size - 尺寸
 * @attr {boolean} icon-only - 仅图标：左右内边距清零、宽高相等；作者须自行提供可及名
 * @attr {boolean} full-width - 撑满行宽
 * @fires pressed-change - pressed 状态变化；detail 为 `{ pressed: boolean }`
 * @csspart root - role=button 的按钮（承载 aria-pressed / data-state）
 */
export class XhToggleElement extends XhElement {
  static override partContract = { anatomy: toggleAnatomy, meta: toggleMeta }

  static override properties = {
    pressed: { converter: BOOLEAN_CONVERTER },
    defaultPressed: { converter: BOOLEAN_CONVERTER, attribute: 'default-pressed' },
    disabled: { converter: BOOLEAN_CONVERTER },
    variant: {},
    tone: {},
    size: {},
    iconOnly: { converter: BOOLEAN_CONVERTER, attribute: 'icon-only' },
    fullWidth: { converter: BOOLEAN_CONVERTER, attribute: 'full-width' },
  }

  declare pressed?: boolean
  declare defaultPressed?: boolean
  declare disabled?: boolean
  declare variant?: ActionVariant
  declare tone?: Tone
  declare size?: Size
  declare iconOnly?: boolean
  declare fullWidth?: boolean

  private readonly notify = (details: TogglePressedChangeDetails): void => {
    emitEvent(this, 'pressed-change', details)
  }

  private readonly ctrl = new MachineController<ToggleSchema>(this, toggleMachine, () => this.machineProps())

  /** 把元素上的属性与回调折成机器的 props；开关缺省关，禁用缺省关。 */
  private machineProps(): Partial<ToggleSchema['props']> {
    return {
      pressed: this.pressed,
      defaultPressed: this.defaultPressed ?? false,
      disabled: this.disabled ?? false,
      variant: this.variant,
      tone: this.tone,
      size: this.size,
      iconOnly: this.iconOnly,
      fullWidth: this.fullWidth,
      onPressedChange: this.notify,
    }
  }

  /** 把 connect 产出的属性与事件打到作者写的 root 节点上。 */
  protected wire(): void {
    const api = connectToggle(this.ctrl.service, wcNormalize)
    const root = this.getPart('root')
    // 作者没写 root 节点：无处可打
    if (root)
      this.spreader.spread(root, api.getRootProps())
  }
}
