/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import type { SoundPlayer } from './types'
import { createSoundPlayer } from './player'

/** 语义名，或 null 表示这一类不出声。 */
export type SoundChoice = string | null

/** 首次用户手势的接线端口。DOM 事件由适配器持有，核心只请求解锁并接收撤销句柄。 */
export type SoundUnlockAttacher = (unlock: () => void) => () => void

export interface SharedSoundPlayerController {
  /** 没有共享播放器时惰性创建；播放器自身仍在第一次发声时才建立音频上下文。 */
  getPlayer: () => SoundPlayer
  /** 换入外部播放器；只有控制器自己创建的旧播放器会被销毁。 */
  setPlayer: (player: SoundPlayer) => void
}

/** 一份适配器入口自己的共享播放器槽；不同框架入口之间不共享模块状态。 */
export function createSharedSoundPlayerController(
  create: () => SoundPlayer = createSoundPlayer,
): SharedSoundPlayerController {
  let shared: SoundPlayer | null = null
  let sharedIsOwn = false

  return {
    // 取共享播放器：第一次用到才创建，并记为自有
    getPlayer() {
      // 还没有：用 create 建一个
      if (!shared) {
        shared = create()
        sharedIsOwn = true
      }
      return shared
    },
    // 换成外部给的播放器
    setPlayer(player) {
      // 被替换的是自己建的就释放它；外部传入的归外部管
      if (shared && sharedIsOwn && shared !== player)
        shared.dispose()
      shared = player
      sharedIsOwn = false
    },
  }
}

export interface SoundServiceControllerOptions<Key extends PropertyKey> {
  player: SoundPlayer
  defaults: Readonly<Record<Key, SoundChoice>>
  sounds?: Partial<Record<Key, SoundChoice>>
  autoUnlock?: boolean
  attachUnlock?: SoundUnlockAttacher
}

export interface SoundServiceController<Key extends PropertyKey> {
  /** 按业务语义键播放；映射为 null 的键静音。 */
  play: (key: Key) => void
  /** 撤销自动解锁接线；不销毁播放器，播放器归调用方或共享槽所有。 */
  dispose: () => void
}

/** 框架无关的业务语义播放器：合并覆盖、请求解锁并持有其清理。 */
export function createSoundServiceController<Key extends PropertyKey>(
  options: SoundServiceControllerOptions<Key>,
): SoundServiceController<Key> {
  const sounds = { ...options.defaults, ...options.sounds }
  const detachUnlock = options.autoUnlock === false
    ? () => undefined
    : options.attachUnlock?.(() => options.player.unlock()) ?? (() => undefined)

  return {
    // 按语义键取声音并播放
    play(key) {
      const sound = sounds[key]
      // 这个键没配置声音：不发
      if (sound)
        options.player.play(sound)
    },
    dispose: detachUnlock,
  }
}

type ServiceMethod = (...args: never[]) => unknown

/** 通知服务（卡片与轻提示两种预设同一形状）所需的最小结构；其余方法与状态通过泛型原样保留。 */
export interface NotificationSoundServicePort {
  create: ServiceMethod
  update: ServiceMethod
  info: ServiceMethod
  success: ServiceMethod
  warning: ServiceMethod
  danger: ServiceMethod
  loading: ServiceMethod
  dispose: () => void
}

/** Dialog 服务所需的最小结构；prompt 等未列方法不会被装饰。 */
export interface DialogSoundServicePort {
  confirm: ServiceMethod
  info: ServiceMethod
  success: ServiceMethod
  warning: ServiceMethod
  error: ServiceMethod
  dispose: () => void
}

/** 四档语气各一把，外加 loading 一把：语气决定声，加载中压过语气（缺省静音）。 */
export type NotificationSoundKey = 'info' | 'success' | 'warning' | 'danger' | 'loading'
export type DialogSoundKey = 'confirm' | 'info' | 'success' | 'warning' | 'error'

export interface NotificationSoundServiceOptions extends Omit<SoundServiceControllerOptions<NotificationSoundKey>, 'defaults'> {}
export interface DialogSoundServiceOptions extends Omit<SoundServiceControllerOptions<DialogSoundKey>, 'defaults'> {}

const NOTIFICATION_SOUND_DEFAULTS: Readonly<Record<NotificationSoundKey, SoundChoice>> = {
  info: 'info',
  success: 'success',
  warning: 'warning',
  // 语气叫 danger，主题里那把声叫 error：一个是词汇表里的语气，一个是声音的语义名
  danger: 'error',
  // 加载中只是过渡态，收尾时才有值得报的结果。
  loading: null,
}

const DIALOG_SOUND_DEFAULTS: Readonly<Record<DialogSoundKey, SoundChoice>> = {
  confirm: 'open',
  info: 'info',
  success: 'success',
  warning: 'warning',
  error: 'error',
}

/** 装饰过的方法加上服务其余的自有成员；访问器按原样搬过来，读到的仍是服务当下的状态。 */
function decorate<Service extends object>(service: Service, methods: Partial<Service>): Service {
  const descriptors = Object.getOwnPropertyDescriptors(service)
  const rest: PropertyDescriptorMap = {}
  // 遍历服务自有成员，被装饰覆盖的不搬
  for (const key of Reflect.ownKeys(descriptors)) {
    // 没被覆盖的原样搬过来
    if (!Object.hasOwn(methods, key))
      rest[key] = descriptors[key as keyof typeof descriptors]
  }
  return Object.defineProperties({ ...methods }, rest) as Service
}

/** 以服务本身为 this 调用原方法 */
function call<Method extends ServiceMethod>(
  service: object,
  method: Method,
  args: Parameters<Method>,
): ReturnType<Method> {
  return Reflect.apply(method, service, args) as ReturnType<Method>
}

/** 包一层：先按键发声，再调用原方法并返回它的结果 */
function soundMethod<Service extends object, Key extends keyof Service>(
  controller: { play: (key: Key) => void },
  service: Service,
  key: Key,
): Service[Key] {
  return ((...args: never[]) => {
    controller.play(key)
    return Reflect.apply(service[key] as ServiceMethod, service, args)
  }) as Service[Key]
}

/** 一条入参对应哪把声：打开 loading 时压过语气，否则按 tone；两样都没写就没有声可发。 */
function notificationSoundKeyOf(input: { tone?: Exclude<NotificationSoundKey, 'loading'>, loading?: boolean } | undefined): NotificationSoundKey | undefined {
  // 打开了 loading：压过语气
  if (input?.loading)
    return 'loading'
  return input?.tone
}

/**
 * 给结构化通知服务加声音，保留服务自身类型与返回值。
 * create 缺省按 info；update 只在显式改 tone 或打开 loading 时发声；loading 映射为静音。
 */
export function withNotificationSoundService<Service extends NotificationSoundServicePort>(
  service: Service,
  options: NotificationSoundServiceOptions,
): Service {
  const controller = createSoundServiceController({
    ...options,
    defaults: NOTIFICATION_SOUND_DEFAULTS,
  })

  return decorate(service, {
    create: (...args: Parameters<Service['create']>) => {
      controller.play(notificationSoundKeyOf(args[0] as Parameters<typeof notificationSoundKeyOf>[0]) ?? 'info')
      return call(service, service.create, args)
    },
    // 更新通知：按这次带的语气（或 loading）补发声，再转调原方法
    update: (...args: Parameters<Service['update']>) => {
      // 只改文案不响；loading 收尾成别的语气时那一刻才响
      const key = notificationSoundKeyOf(args[1] as Parameters<typeof notificationSoundKeyOf>[0])
      // 有键才发声
      if (key)
        controller.play(key)
      return call(service, service.update, args)
    },
    info: soundMethod(controller, service, 'info'),
    success: soundMethod(controller, service, 'success'),
    warning: soundMethod(controller, service, 'warning'),
    danger: soundMethod(controller, service, 'danger'),
    loading: soundMethod(controller, service, 'loading'),
    dispose: () => {
      controller.dispose()
      service.dispose()
    },
  } as Partial<Service>)
}

/** 给结构化 Dialog 服务的五个打开入口加声音；关闭、prompt 与其余方法保持原样。 */
export function withDialogSoundService<Service extends DialogSoundServicePort>(
  service: Service,
  options: DialogSoundServiceOptions,
): Service {
  const controller = createSoundServiceController({
    ...options,
    defaults: DIALOG_SOUND_DEFAULTS,
  })

  return decorate(service, {
    confirm: soundMethod(controller, service, 'confirm'),
    info: soundMethod(controller, service, 'info'),
    success: soundMethod(controller, service, 'success'),
    warning: soundMethod(controller, service, 'warning'),
    error: soundMethod(controller, service, 'error'),
    dispose: () => {
      controller.dispose()
      service.dispose()
    },
  } as Partial<Service>)
}
