// FileUpload 的尺寸档：选择文件钮随 sm / md / lg 取控件高，列表行的文件名随档取字号，md 与不写 size 一致；
// 清空钮（独立动作钮，基准 control-h-sm）与逐条删除钮（行内 xs）不随档。判据是皮肤算出来的盒高与字号。
import type { App } from 'vue'
import { afterEach, describe, expect, it } from 'vitest'
import { createApp, h, nextTick } from 'vue'
import {
  XhFileUploadClearTrigger,
  XhFileUploadHiddenInput,
  XhFileUploadItem,
  XhFileUploadItemDeleteTrigger,
  XhFileUploadItemName,
  XhFileUploadList,
  XhFileUploadRoot,
  XhFileUploadTrigger,
} from '../../src'
import '@xihan-ui/tokens/tokens.css'
import '@xihan-ui/styles'

let app: App | null = null
let host: HTMLElement | null = null

afterEach(() => {
  app?.unmount()
  host?.remove()
  app = null
  host = null
})

async function mount(props: Record<string, unknown>): Promise<void> {
  host = document.createElement('div')
  document.body.append(host)
  const file = new File(['xh'], '报告.pdf', { type: 'application/pdf' })
  app = createApp({
    render: () => h(XhFileUploadRoot, { defaultFiles: [file], ...props }, {
      default: ({ acceptedFiles: files }: { acceptedFiles: File[] }) => [
        h(XhFileUploadHiddenInput),
        h(XhFileUploadTrigger, null, () => '选择文件'),
        h(XhFileUploadList, null, () => files.map(f => h(XhFileUploadItem, { key: f.name, file: f }, () => [
          h(XhFileUploadItemName),
          h(XhFileUploadItemDeleteTrigger),
        ]))),
        h(XhFileUploadClearTrigger, null, () => '清空'),
      ],
    }),
  })
  app.mount(host)
  await nextTick()
  await nextTick()
}

function unmount(): void {
  app?.unmount()
  host?.remove()
  app = null
  host = null
}

function part(name: string): HTMLElement {
  return document.querySelector<HTMLElement>(`[data-scope='file-upload'][data-part='${name}']`)!
}

function token(name: string): number {
  const probe = document.createElement('div')
  probe.style.blockSize = `var(${name})`
  document.body.append(probe)
  const height = probe.getBoundingClientRect().height
  probe.remove()
  return height
}

function measure(): { trigger: number, clear: number, del: number, font: number } {
  return {
    trigger: part('trigger').getBoundingClientRect().height,
    clear: part('clear-trigger').getBoundingClientRect().height,
    del: part('item-delete-trigger').getBoundingClientRect().height,
    font: Number.parseFloat(getComputedStyle(part('item-name')).fontSize),
  }
}

describe('file-upload 的尺寸档', () => {
  it('选择文件钮与列表行的字号随档换，清空钮与删除钮不动，md 与不写 size 一致', async () => {
    await mount({})
    const base = measure()
    unmount()

    const tiers = {} as Record<'sm' | 'md' | 'lg', ReturnType<typeof measure>>
    for (const size of ['sm', 'md', 'lg'] as const) {
      await mount({ size })
      tiers[size] = measure()
      unmount()
    }

    expect(tiers.md).toEqual(base)
    expect(tiers.sm.trigger).toBeCloseTo(token('--xh-control-h-sm'), 1)
    expect(tiers.md.trigger).toBeCloseTo(token('--xh-control-h-md'), 1)
    expect(tiers.lg.trigger).toBeCloseTo(token('--xh-control-h-lg'), 1)
    expect(tiers.sm.font).toBeLessThan(tiers.md.font)
    expect(tiers.lg.font).toBeGreaterThan(tiers.md.font)
    for (const size of ['sm', 'lg'] as const) {
      expect(tiers[size].clear).toBe(base.clear)
      expect(tiers[size].del).toBe(base.del)
    }
  })

  it('作者放进来的图标按档取控件内图标尺，不跟字号走：sm / md / lg 依次是 --xh-glyph-size-sm / md / lg', async () => {
    for (const [size, glyph] of [['sm', '--xh-glyph-size-sm'], ['md', '--xh-glyph-size-md'], ['lg', '--xh-glyph-size-lg']] as const) {
      await mount({ size })
      // 量 root 下发的 --xh-icon-size：图标组件与作者的 svg 都读这一把尺
      const probe = document.createElement('i')
      probe.style.cssText = 'display: block; block-size: var(--xh-icon-size)'
      part('root').append(probe)
      expect(probe.getBoundingClientRect().height).toBe(token(glyph))
      unmount()
    }
  })
})
