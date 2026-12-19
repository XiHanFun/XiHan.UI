/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 适配器 sound 子入口的共用件：一个入口一份共享播放器槽，给命令式服务配声与给元素配声都接这只播放器，
// 服务另接首次手势解锁。Vue、React 与 Web Components 的 sound 子入口各建一份，只剩各自框架的那一层绑定。

import type { Cleanup } from '@xihan-ui/core'
import type { ResolvedSoundPressOptions } from './press'
import type { DialogSoundServiceOptions, DialogSoundServicePort, NotificationSoundServiceOptions, NotificationSoundServicePort } from './service'
import type { SoundPlayer } from './types'
import { createSoundPlayer } from './player'
import { attachDocumentSoundUnlock, isSoundTargetDisabled } from './press'
import { createSharedSoundPlayerController, withDialogSoundService, withNotificationSoundService } from './service'

export interface NotificationSoundOptions extends Omit<NotificationSoundServiceOptions, 'player' | 'attachUnlock'> {
  /** 使用哪个播放器，默认共享播放器。 */
  player?: SoundPlayer
}

export interface DialogSoundOptions extends Omit<DialogSoundServiceOptions, 'player' | 'attachUnlock'> {
  /** 使用哪个播放器，默认共享播放器。 */
  player?: SoundPlayer
}

export interface SoundEntry {
  /** 取共享播放器，没有时建一个默认的；音频上下文要等第一次真正发声才建立。 */
  getSoundPlayer: () => SoundPlayer
  /** 换成自行配置的播放器；自动建立的那只会被销毁。 */
  setSoundPlayer: (player: SoundPlayer) => void
  /** 给命令式通知服务配声：没指定播放器就用共享的，首次手势时解锁音频上下文。 */
  withNotificationSound: <Service extends NotificationSoundServicePort>(service: Service, options?: NotificationSoundOptions) => Service
  /** 给命令式确认框服务配声，播放器与解锁的口径同上。 */
  withDialogSound: <Service extends DialogSoundServicePort>(service: Service, options?: DialogSoundOptions) => Service
  /**
   * 节点按下时发声：监听挂在 click 上（键盘 Enter / Space 激活同样发声，按下后拖开取消的不发声），
   * 节点带禁用标记时不响。read 在每次按下时现读，换语义名、音量、播放器都不必重绑。
   *
   * @returns 撤掉监听
   */
  bindSoundPress: (target: HTMLElement, read: () => ResolvedSoundPressOptions) => Cleanup
}

/** 建一份适配器入口自己的共享播放器槽与接线；不同框架入口之间不共享模块状态。 */
export function createSoundEntry(create: () => SoundPlayer = createSoundPlayer): SoundEntry {
  const shared = createSharedSoundPlayerController(create)
  return {
    getSoundPlayer: () => shared.getPlayer(),
    setSoundPlayer: player => shared.setPlayer(player),
    withNotificationSound: (service, options = {}) => withNotificationSoundService(service, {
      ...options,
      player: options.player ?? shared.getPlayer(),
      attachUnlock: attachDocumentSoundUnlock,
    }),
    withDialogSound: (service, options = {}) => withDialogSoundService(service, {
      ...options,
      player: options.player ?? shared.getPlayer(),
      attachUnlock: attachDocumentSoundUnlock,
    }),
    // 给目标的点击绑上提示音，返回解绑函数
    bindSoundPress(target, read) {
      // 点击时读取当下的声音配置并播放
      const handler = (): void => {
        // 目标被禁用：不发声
        if (isSoundTargetDisabled(target))
          return
        const { sound, volume, player } = read()
        ;(player ?? shared.getPlayer()).play(sound, volume === undefined ? undefined : { volume })
      }
      target.addEventListener('click', handler)
      return () => target.removeEventListener('click', handler)
    },
  }
}
