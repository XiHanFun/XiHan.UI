/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// @xihan-ui/web-components/sound —— 声音层的 Web Components 适配。
//
// 与主入口分开：@xihan-ui/sound 是可选 peer，不用音效的应用不会因为装了本包
// 而多出一个音频引擎。用之前先装 @xihan-ui/sound。
//
// 三种用法，从轻到重：
//   bindSoundOnPress       给任意元素按下时配一声，返回撤销函数
//   withNotificationSound  给命令式通知服务配上声音，调用点一行都不用改
//   getSoundPlayer         自己拿播放器，接偏好开关或调音面板

import type { Cleanup } from '@xihan-ui/core'
import type { DialogSoundOptions, NotificationSoundOptions, NotificationSoundServicePort, SoundPlayer, SoundPressValue } from '@xihan-ui/sound'
import type { DialogService } from './services/types'
import { createSoundEntry, resolveSoundPressOptions } from '@xihan-ui/sound'

export type { DialogSoundKey, DialogSoundOptions, NotificationSoundKey, NotificationSoundOptions, SoundChoice, SoundPressOptions, SoundPressValue } from '@xihan-ui/sound'

const entry = createSoundEntry()

/**
 * 取共享播放器，没有时建立一个默认的。
 * 播放器本身很轻，音频上下文要等第一次真正发声才建立，取用后不使用不产生开销。
 */
export function getSoundPlayer(): SoundPlayer {
  return entry.getSoundPlayer()
}

/** 换为自行配置的播放器（更换主题、接入用户偏好）。自动建立的播放器会被销毁。 */
export function setSoundPlayer(player: SoundPlayer): void {
  entry.setSoundPlayer(player)
}

/**
 * 为命令式通知服务配上声音：入队即发声，调用点无需修改。
 *
 * ```ts
 * import { createNotificationService } from '@xihan-ui/web-components/services'
 * import { withNotificationSound } from '@xihan-ui/web-components/sound'
 *
 * export const notify = withNotificationSound(createNotificationService())
 * notify.success('已保存') // 视觉 + 听觉
 * ```
 *
 * `update` 只在类型改变且新类型不是 loading 时发声：上传完成时应当发声，
 * 修改文案不应发声。
 */
export function withNotificationSound<Service extends NotificationSoundServicePort>(service: Service, options: NotificationSoundOptions = {}): Service {
  return entry.withNotificationSound(service, options)
}

/**
 * 为命令式确认框服务配上声音：弹出时发声，关闭时不发声
 * （按钮的按下声与随后的通知已经表明了结果）。
 */
export function withDialogSound(service: DialogService, options: DialogSoundOptions = {}): DialogService {
  return entry.withDialogSound(service, options)
}

/**
 * 为任意元素按下时配一声，返回撤销函数。
 *
 * 挂在 click 上而不是 pointerdown：键盘按 Enter / Space 激活也要发声，
 * 而按下后拖开取消的操作不应发声。带 `disabled` / `aria-disabled` / `data-disabled` 的元素不发声。
 * 挂到库内元素（如 `<xh-button>`）上即可：里面按钮的 click 冒泡到它身上。
 *
 * ```ts
 * bindSoundOnPress(document.querySelector('#submit'))
 * bindSoundOnPress(document.querySelector('#send'), 'send')
 * const off = bindSoundOnPress(panel, { sound: 'toggle-on', volume: 0.6 })
 * off() // 撤掉
 * ```
 *
 * 要换语义名或音量时撤掉重绑一次。
 */
export function bindSoundOnPress(element: HTMLElement, value?: SoundPressValue): Cleanup {
  const options = resolveSoundPressOptions(value)
  return entry.bindSoundPress(element, () => options)
}
