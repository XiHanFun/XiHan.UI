// @vitest-environment jsdom
// 三个适配器运行时共用的几样小件：按需块、机器的表单重置桥、宿主登记、固定基名的 id 生成器。
import type { Service } from '../src/machine/types'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createServiceFormResetBridge } from '../src/behavior/form-reset'
import { createFixedIdGenerator } from '../src/kernel/id-generator'
import { createLazyChunk } from '../src/kernel/utils/lazy-chunk'

afterEach(() => {
  document.body.innerHTML = ''
  vi.restoreAllMocks()
})

describe('createLazyChunk', () => {
  it('只取一次，到了之后 get 给模块、onLoaded 只调一次', async () => {
    const load = vi.fn(async () => ({ name: 'bars' }))
    const onLoaded = vi.fn()
    const chunk = createLazyChunk(load, onLoaded)
    expect(chunk.get()).toBeNull()
    const [a, b] = await Promise.all([chunk.load(), chunk.load()])
    expect(a).toBe(b)
    await chunk.load()
    expect(load).toHaveBeenCalledTimes(1)
    expect(onLoaded).toHaveBeenCalledTimes(1)
    expect(chunk.get()).toEqual({ name: 'bars' })
  })

  it('失败不缓存，下一次重新取', async () => {
    let fail = true
    const load = vi.fn(async () => {
      if (fail)
        throw new Error('网络抖动')
      return 1
    })
    const chunk = createLazyChunk(load)
    await expect(chunk.load()).rejects.toThrow('网络抖动')
    fail = false
    await expect(chunk.load()).resolves.toBe(1)
    expect(load).toHaveBeenCalledTimes(2)
  })

  it('预取等文档第一次交互才取，失败不报错', async () => {
    const load = vi.fn(async () => {
      throw new Error('预取失败')
    })
    const chunk = createLazyChunk(load)
    chunk.prefetchOnInteraction(document)
    expect(load).not.toHaveBeenCalled()
    document.dispatchEvent(new Event('pointerdown'))
    await Promise.resolve()
    expect(load).toHaveBeenCalledTimes(1)
  })
})

describe('createServiceFormResetBridge', () => {
  function fakeService(status: string) {
    const send = vi.fn()
    const service = { prop: () => undefined, getStatus: () => status, send } as unknown as Service<never>
    return { service, send }
  }

  it('所在表单重置时给已启动的机器发 FORM.RESET', () => {
    const form = document.createElement('form')
    const anchor = document.createElement('div')
    form.append(anchor)
    document.body.append(form)
    const { service, send } = fakeService('Started')
    const bridge = createServiceFormResetBridge(() => service, () => anchor)
    form.reset()
    expect(send).toHaveBeenCalledWith({ type: 'FORM.RESET' })
    bridge.dispose()
    form.reset()
    expect(send).toHaveBeenCalledTimes(1)
  })

  it('机器没启动不发；机器换了就发给新的那台', () => {
    const form = document.createElement('form')
    const anchor = document.createElement('div')
    form.append(anchor)
    document.body.append(form)
    const stopped = fakeService('NotStarted')
    const started = fakeService('Started')
    let current = stopped.service
    createServiceFormResetBridge(() => current, () => anchor)
    form.reset()
    expect(stopped.send).not.toHaveBeenCalled()
    current = started.service
    form.reset()
    expect(started.send).toHaveBeenCalledTimes(1)
  })
})

describe('startRuntimeHost', () => {
  it('同一适配器只登记一次', async () => {
    vi.resetModules()
    const m = await import('../src/kernel/metadata')
    m.startRuntimeHost('vue', m.XIHAN_UI_METADATA.version)
    m.startRuntimeHost('vue', '0.0.0')
    expect(m.getRuntimeHost()).toEqual({ name: 'vue', version: m.XIHAN_UI_METADATA.version })
  })
})

describe('createFixedIdGenerator', () => {
  it('scopeId 恒为基名，partId 按「组件:实例:部件」拼', () => {
    const gen = createFixedIdGenerator('r1')
    expect(gen.scopeId()).toBe('r1')
    expect(gen.scopeId()).toBe('r1')
    expect(gen.partId('dialog', 'r1', 'title')).toBe('dialog:r1:title')
  })
})
