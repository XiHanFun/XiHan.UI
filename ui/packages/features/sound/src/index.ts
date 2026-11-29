/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// @xihan-ui/sound —— 声音层：纯 Web Audio 程序化 UI 音效，框架无关，零音频文件。
//
// 一段声音是一份可序列化的声明式配方（SoundSpec）：振荡器与噪声分层、
// 包络驱动、可选滤波与混响。主题把语义名（success / error / click …）映射到
// 配方，createSoundPlayer 负责播放：惰性建上下文、尊重自动播放策略、同名节流，
// 来电铃声这类要一直响到有结果的声音走 loop。
//
// 本包不依赖任何框架，不引第三方，也不含任何音频资源文件。

// 引擎
export { isAudioSupported } from './engine/context'
// 适配器子入口的共用件
export { createSoundEntry } from './entry'
export type { DialogSoundOptions, NotificationSoundOptions, SoundEntry } from './entry'
// 播放器
export { createSoundPlayer } from './player'
// 按压接线原语
export { attachDocumentSoundUnlock, isSoundTargetDisabled, resolveSoundPressOptions } from './press'
export type { ResolvedSoundPressOptions, SoundPressOptions, SoundPressValue } from './press'
// 服务装饰器
export { createSharedSoundPlayerController, createSoundServiceController, withDialogSoundService, withNotificationSoundService } from './service'
export type { DialogSoundKey, DialogSoundServiceOptions, DialogSoundServicePort, NotificationSoundKey, NotificationSoundServiceOptions, NotificationSoundServicePort, SharedSoundPlayerController, SoundChoice, SoundServiceController, SoundServiceControllerOptions, SoundUnlockAttacher } from './service'
// 配方
export { clampSpec, FREQ_MAX, FREQ_MIN, MAX_ENVELOPE_POINTS, MAX_LAYERS, MAX_PERIOD, MAX_TIME, MIN_PERIOD, specDuration, specPeriod } from './spec'
// 主题
export { defaultSoundTheme } from './themes/default'
export { defineSoundSpec, defineSoundTheme, flat, glide, strike } from './themes/define'
export { minimalSoundTheme } from './themes/minimal'
export { softSoundTheme } from './themes/soft'
// 类型
export { BUILTIN_SOUND_NAMES } from './types'
export type {
  BuiltinSoundName,
  EnvelopePoint,
  FilterSpec,
  NoiseLayer,
  OscillatorLayer,
  PlayOptions,
  SoundLayer,
  SoundLoop,
  SoundPlayer,
  SoundPlayerOptions,
  SoundSpec,
  SoundTheme,
} from './types'
