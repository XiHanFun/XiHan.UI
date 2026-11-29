// @vitest-environment jsdom
// 判据按「配了声音的服务与原服务行为完全一致」写：视觉照旧、返回值照旧，只是多出一声；
// 元素配声挂在 click 上，禁用不响，撤掉后不再响。与 Vue、React 的 sound 子入口同一口径。
import type { SoundPlayer, SoundSpec } from '@xihan-ui/sound'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createDialogService, createNotificationService } from '../src/services'
import { bindSoundOnPress, setSoundPlayer, withDialogSound, withNotificationSound } from '../src/sound'

interface Recorder extends SoundPlayer {
  played: string[]
}

function recorder(): Recorder {
  const played: string[] = []
  return {
    played,
    play: (sound: string | SoundSpec) => {
      played.push(typeof sound === 'string' ? sound : '<spec>')
    },
    loop: () => ({ stop: () => undefined }),
    unlock: () => undefined,
    setEnabled: () => undefined,
    isEnabled: () => true,
    setVolume: () => undefined,
    setTheme: () => undefined,
    dispose: () => undefined,
  }
}

/** 元素的更新是异步批处理的，让出几拍等它落定。 */
async function tick(): Promise<void> {
  for (let i = 0; i < 4; i++)
    await new Promise(r => setTimeout(r, 0))
}

function buttonWith(text: string): HTMLButtonElement {
  const target = [...document.querySelectorAll<HTMLButtonElement>('button')].find(node => node.textContent!.includes(text))
  if (!target)
    throw new Error(`找不到「${text}」按钮`)
  return target
}

afterEach(() => {
  document.body.innerHTML = ''
})

describe('withNotificationSound', () => {
  it('语气各发各的声，视觉照旧', async () => {
    const player = recorder()
    const toast = withNotificationSound(createNotificationService({ preset: 'toast' }), { player, autoUnlock: false })
    toast.success('已保存')
    toast.danger('保存失败')
    await tick()
    expect(player.played).toEqual(['success', 'error'])
    expect(document.body.textContent).toContain('保存失败')
    toast.dispose()
  })

  it('loading 不发声，转成 success 时才响', async () => {
    const player = recorder()
    const toast = withNotificationSound(createNotificationService({ preset: 'toast' }), { player, autoUnlock: false })
    const id = toast.loading('上传中')
    await tick()
    expect(player.played).toEqual([])
    toast.update(id, { loading: false, tone: 'success', title: '上传完成' })
    await tick()
    expect(player.played).toEqual(['success'])
    expect(document.body.textContent).toContain('上传完成')
    toast.dispose()
  })
})

describe('withDialogSound', () => {
  it('confirm 弹出发 open，收场不发声，resolve 照旧', async () => {
    const player = recorder()
    const dialog = withDialogSound(createDialogService(), { player, autoUnlock: false })
    const answer = dialog.confirm({ title: '删除？' })
    await tick()
    expect(player.played).toEqual(['open'])
    buttonWith('OK').click()
    await expect(answer).resolves.toBe(true)
    expect(player.played).toEqual(['open'])
    dialog.dispose()
  })
})

describe('bindSoundOnPress', () => {
  it('默认放 click，字符串值即语义名', () => {
    const player = recorder()
    setSoundPlayer(player)
    const plain = document.createElement('button')
    const named = document.createElement('button')
    document.body.append(plain, named)
    bindSoundOnPress(plain)
    bindSoundOnPress(named, 'send')
    plain.click()
    named.click()
    expect(player.played).toEqual(['click', 'send'])
  })

  it('挂在库内元素的宿主上，里面按钮的 click 冒泡上来也响', () => {
    const player = recorder()
    setSoundPlayer(player)
    const host = document.createElement('div')
    const inner = document.createElement('button')
    host.append(inner)
    document.body.append(host)
    bindSoundOnPress(host, 'send')
    inner.click()
    expect(player.played).toEqual(['send'])
  })

  it('禁用态不发声，撤掉后不再发声', () => {
    const player = recorder()
    setSoundPlayer(player)
    const el = document.createElement('button')
    document.body.append(el)
    const off = bindSoundOnPress(el)
    el.setAttribute('aria-disabled', 'true')
    el.click()
    el.removeAttribute('aria-disabled')
    off()
    el.click()
    expect(player.played).toEqual([])
  })
})

describe('共享播放器', () => {
  it('setSoundPlayer 销毁自动建的那个，不销毁外面塞进来的', async () => {
    // 共享播放器是模块级状态，这条判据要从未被设置过的那一刻起看
    vi.resetModules()
    const fresh = await import('../src/sound')
    const auto = fresh.getSoundPlayer()
    const disposeAuto = vi.spyOn(auto, 'dispose')
    const mine = recorder()
    fresh.setSoundPlayer(mine)
    expect(disposeAuto).toHaveBeenCalledTimes(1)
    expect(fresh.getSoundPlayer()).toBe(mine)
    const disposeMine = vi.spyOn(mine, 'dispose')
    fresh.setSoundPlayer(recorder())
    expect(disposeMine).not.toHaveBeenCalled()
  })
})
