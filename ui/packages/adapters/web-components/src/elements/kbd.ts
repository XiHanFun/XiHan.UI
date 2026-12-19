/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 提供 kbd 展示与快捷键注册实现。

import type { KbdPlatform } from '@xihan-ui/core/hotkey'
import type { KbdApi, KbdProps, KbdTarget, KbdTranslations, KbdTriggerDetails, KbdVariant } from '@xihan-ui/headless'
import { detectKbdPlatform } from '@xihan-ui/core/hotkey'
import { connectKbd, kbdAnatomy, kbdMeta } from '@xihan-ui/headless'
import { BOOLEAN_CONVERTER, STRING_CONVERTER, STRING_LIST_CONVERTER } from '../dom/converters'
import { emitEvent } from '../dom/emit-event'
import { wcNormalize } from '../dom/normalize'
import { XhElement } from '../element-base'

/**
 * `<xh-kbd>`：单键、组合键与可选快捷键监听的统一入口。
 * @customElement xh-kbd
 * @attr {string} keys - 按键组合，逗号分隔
 * @attr {'auto'|'mac'|'other'} platform - 平台写法，默认挂载后实测
 * @attr {'default'|'light'} variant - 外观，默认 default
 * @attr {boolean} register - 是否注册快捷键监听，默认 false
 * @attr {boolean} prevent-default - 命中后是否阻止默认动作，默认 true
 * @attr {boolean} disabled - 暂停已注册的监听，默认 false
 * @fires hotkey - 组合被按下；detail 为 `{ keys: string[], event: KeyboardEvent }`
 * @csspart root - 原生 kbd 表面与整组可读名称
 * @csspart key - 一个可见键名
 */
export class XhKbdElement extends XhElement {
  static override partContract = { anatomy: kbdAnatomy, meta: kbdMeta }
  static override properties = {
    keys: { converter: STRING_LIST_CONVERTER },
    platform: { converter: STRING_CONVERTER },
    variant: { converter: STRING_CONVERTER },
    register: { converter: BOOLEAN_CONVERTER },
    target: { attribute: false },
    preventDefault: { converter: BOOLEAN_CONVERTER, attribute: 'prevent-default' },
    disabled: { converter: BOOLEAN_CONVERTER },
    translations: { attribute: false },
  }

  declare keys: string[]
  declare platform?: KbdPlatform
  declare variant?: KbdVariant
  declare register?: boolean
  declare target?: KbdTarget
  declare preventDefault?: boolean
  declare disabled?: boolean
  declare translations?: Partial<KbdTranslations>

  #detected: KbdPlatform = 'auto'
  #bound: EventTarget | null = null
  #painted = ''
  #notify = (details: KbdTriggerDetails): void => {
    emitEvent(this, 'hotkey', details)
  }

  /** 按当前 property 现算一次连接层 api；平台为 auto 或没给时用连接时探测到的平台。 */
  #api(): KbdApi {
    return connectKbd(this.configured('kbd', {
      keys: this.keys,
      platform: this.platform && this.platform !== 'auto' ? this.platform : this.#detected,
      variant: this.variant,
      register: this.register,
      target: this.target,
      preventDefault: this.preventDefault,
      disabled: this.disabled,
      translations: this.translations,
      onHotkey: this.#notify,
    } satisfies KbdProps), wcNormalize)
  }

  #onKeyDown = (event: Event): void => this.#api().handleKeyDown(event as KeyboardEvent)

  /** 连接进文档时先探测运行平台，再走基类的挂载流程。 */
  override connectedCallback(): void {
    this.#detected = detectKbdPlatform()
    super.connectedCallback()
  }

  /** 离开文档时摘掉 keydown 监听。 */
  override disconnectedCallback(): void {
    super.disconnectedCallback()
    this.#bound?.removeEventListener('keydown', this.#onKeyDown)
    this.#bound = null
  }

  /** 把键帽结构与监听接到 DOM：根属性、逐键 span、keydown 目标三件事。 */
  protected wire(): void {
    const root = this.getPart('root')
    // 作者没写 root 部件：无事可做
    if (!root)
      return
    // 键帽只能用原生 kbd，否则语义不对
    if (root.localName !== 'kbd')
      throw new TypeError('[xh] <xh-kbd> 的 root 必须使用原生 <kbd>')
    const api = this.#api()
    this.spreader.spread(root, api.getRootProps())
    const key = JSON.stringify(api.segments)
    // 键组合没变就不重建 span，避免无谓的 DOM 抖动
    if (key !== this.#painted) {
      this.#painted = key
      const frame = root.ownerDocument.createDocumentFragment()
      // 每个键生成一个 span，装进文档片段后一次替换
      for (const segment of api.segments) {
        const node = root.ownerDocument.createElement('span')
        this.spreader.spread(node, api.getKeyProps({ value: segment.source }))
        node.textContent = segment.label
        frame.append(node)
      }
      root.replaceChildren(frame)
    }
    const next = api.resolveTarget(this.ownerDocument)
    // 目标变了才换监听：摘旧挂新，目标为 null（未注册）时只摘不挂
    if (next !== this.#bound) {
      this.#bound?.removeEventListener('keydown', this.#onKeyDown)
      this.#bound = next
      next?.addEventListener('keydown', this.#onKeyDown)
    }
  }
}
