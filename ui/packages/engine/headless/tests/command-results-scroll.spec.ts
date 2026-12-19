// @vitest-environment jsdom
// 检索串变了之后列表滚回开头。jsdom 不做布局：列表有没有尺寸由 getClientRects 的替身说了算。
import type { CommandSchema } from '../src/command'
import { createService, normalizeProps } from '@xihan-ui/core'
import { createVanillaRuntime } from '@xihan-ui/core/vanilla'
import { afterEach, expect, it } from 'vitest'
import { commandMachine, connectCommand } from '../src/command'

const cleanups: (() => void)[] = []

afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup()
})

function tick(): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, 0))
}

async function fixture() {
  const runtime = createVanillaRuntime()
  const props = runtime.signal<CommandSchema['props']>({
    collection: [{ value: 'first', label: '首项' }, { value: 'second', label: '次项' }],
    filter: false,
    defaultOpen: true,
  })
  const list = document.createElement('div')
  let shown = true
  list.getClientRects = () => (shown ? [{}] : []) as unknown as DOMRectList
  document.body.append(list)
  const service = createService(commandMachine, { props: () => props.get(), runtime })
  service.refs.set('getListEl', () => list)
  runtime.start()
  cleanups.push(() => {
    runtime.stop()
    list.remove()
  })
  await tick()
  return {
    api: () => connectCommand(service, normalizeProps),
    list,
    setShown: (next: boolean) => { shown = next },
    setProps: (next: Partial<CommandSchema['props']>) => props.set({ ...props.get(), ...next }),
  }
}

it('滚下去之后接着打字：滚回第一条', async () => {
  const f = await fixture()
  f.list.scrollTop = 120
  f.api().setInputValue('项')
  await tick()
  expect(f.list.scrollTop).toBe(0)
})

it('换了一批命令但检索串没变：不动滚动位置', async () => {
  const f = await fixture()
  f.list.scrollTop = 120
  f.setProps({ collection: [{ value: 'first', label: '首项' }] })
  f.list.append(document.createElement('div'))
  await tick()
  expect(f.list.scrollTop).toBe(120)
})

it('宿主先清空结果、列表藏起：等新结果进来再滚回第一条，之后不再动', async () => {
  const f = await fixture()
  f.list.scrollTop = 120
  f.setShown(false)
  f.api().setInputValue('项')
  await tick()
  expect(f.list.scrollTop).toBe(120)

  f.setShown(true)
  f.list.append(document.createElement('div'))
  await tick()
  expect(f.list.scrollTop).toBe(0)

  f.list.scrollTop = 60
  f.list.append(document.createElement('div'))
  await tick()
  expect(f.list.scrollTop).toBe(60)
})

it('没等到新结果就收起：那一下作废', async () => {
  const f = await fixture()
  f.setShown(false)
  f.api().setInputValue('项')
  await tick()
  f.api().setOpen(false)
  f.setShown(true)
  f.list.scrollTop = 120
  f.list.append(document.createElement('div'))
  await tick()
  expect(f.list.scrollTop).toBe(120)
})
