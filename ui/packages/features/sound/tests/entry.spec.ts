// 适配器 sound 子入口的共用件：一份入口一只共享播放器，服务与元素配声都接它。
import type { PlayOptions, ResolvedSoundPressOptions, SoundPlayer, SoundSpec } from '../src'
import { describe, expect, it, vi } from 'vitest'
import { createSoundEntry } from '../src'

interface Recorder extends SoundPlayer {
  played: Array<[string, PlayOptions | undefined]>
}

function recorder(): Recorder {
  const player: Recorder = {
    played: [],
    play: (sound: string | SoundSpec, options?: PlayOptions) => {
      player.played.push([typeof sound === 'string' ? sound : '<spec>', options])
    },
    loop: () => ({ stop: () => undefined }),
    unlock: () => undefined,
    setEnabled: () => undefined,
    isEnabled: () => true,
    setVolume: () => undefined,
    setTheme: () => undefined,
    dispose: () => undefined,
  }
  return player
}

/** 只够 bindSoundPress 用的元素桩：一个 click 监听槽与几项属性。 */
function fakeElement(): HTMLElement & { click: () => void } {
  const attrs = new Map<string, string>()
  let listener: (() => void) | null = null
  return {
    addEventListener: (_name: string, fn: () => void) => {
      listener = fn
    },
    removeEventListener: (_name: string, fn: () => void) => {
      if (listener === fn)
        listener = null
    },
    hasAttribute: (name: string) => attrs.has(name),
    getAttribute: (name: string) => attrs.get(name) ?? null,
    setAttribute: (name: string, value: string) => void attrs.set(name, value),
    removeAttribute: (name: string) => void attrs.delete(name),
    click: () => listener?.(),
  } as unknown as HTMLElement & { click: () => void }
}

function notificationService() {
  return {
    create: vi.fn(() => 'id'),
    update: vi.fn(),
    info: vi.fn(),
    success: vi.fn(),
    warning: vi.fn(),
    danger: vi.fn(),
    loading: vi.fn(),
    dispose: vi.fn(),
  }
}

describe('createSoundEntry', () => {
  it('共享播放器惰性建立，两份入口互不共享', () => {
    const create = vi.fn(recorder)
    const first = createSoundEntry(create)
    const second = createSoundEntry(create)
    expect(create).not.toHaveBeenCalled()
    expect(first.getSoundPlayer()).toBe(first.getSoundPlayer())
    expect(second.getSoundPlayer()).not.toBe(first.getSoundPlayer())
  })

  it('服务配声缺省用共享播放器，换了播放器之后包的服务跟着用新的', () => {
    const own = recorder()
    const entry = createSoundEntry(() => own)
    entry.withNotificationSound(notificationService()).success('已保存')
    expect(own.played.map(([name]) => name)).toEqual(['success'])

    const external = recorder()
    entry.setSoundPlayer(external)
    entry.withNotificationSound(notificationService()).danger('失败')
    expect(external.played.map(([name]) => name)).toEqual(['error'])
  })

  it('服务配声可以单独指定播放器', () => {
    const shared = recorder()
    const mine = recorder()
    const entry = createSoundEntry(() => shared)
    entry.withNotificationSound(notificationService(), { player: mine }).warning('注意')
    expect(mine.played).toHaveLength(1)
    expect(shared.played).toHaveLength(0)
  })

  it('元素配声：按下即响，每次现读选项，禁用不响，撤掉后不再响', () => {
    const player = recorder()
    const entry = createSoundEntry(() => player)
    const el = fakeElement()
    let options: ResolvedSoundPressOptions = { sound: 'click' }
    const off = entry.bindSoundPress(el, () => options)

    el.click()
    options = { sound: 'send', volume: 0.6 }
    el.click()
    expect(player.played).toEqual([['click', undefined], ['send', { volume: 0.6 }]])

    el.setAttribute('aria-disabled', 'true')
    el.click()
    expect(player.played).toHaveLength(2)

    el.removeAttribute('aria-disabled')
    off()
    el.click()
    expect(player.played).toHaveLength(2)
  })

  it('元素配声指定了播放器就不走共享的', () => {
    const shared = recorder()
    const mine = recorder()
    const entry = createSoundEntry(() => shared)
    const el = fakeElement()
    entry.bindSoundPress(el, () => ({ sound: 'toggle-on', player: mine }))
    el.click()
    expect(mine.played).toHaveLength(1)
    expect(shared.played).toHaveLength(0)
  })
})
