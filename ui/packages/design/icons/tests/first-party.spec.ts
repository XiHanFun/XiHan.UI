import { readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { beforeAll, describe, expect, it } from 'vitest'
import { buildIconSet, exportNameOf, GENERATED_HEADER, renderDeclaration, renderModule, renderTypes, TYPES_HEADER } from '../build/index.mjs'

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)))
const SVG_DIR = join(ROOT, 'src', 'svg')
const CORE_ICON_TYPES = join(ROOT, '..', '..', 'engine', 'core', 'src', 'kernel', 'types', 'icon.ts')

/** 首方集要覆盖的语义。少一个就有界面还在拿 Unicode 字符顶；这份清单是意图，不是目录的倒影。 */
const EXPECTED = [
  'activity',
  'align-center',
  'align-left',
  'align-objects-bottom',
  'align-objects-center',
  'align-objects-left',
  'align-objects-middle',
  'align-objects-right',
  'align-objects-top',
  'align-right',
  'archive',
  'arrow-down',
  'arrow-down-left',
  'arrow-down-right',
  'arrow-left',
  'arrow-left-right',
  'arrow-right',
  'arrow-up',
  'arrow-up-down',
  'arrow-up-left',
  'arrow-up-right',
  'at-sign',
  'ban',
  'barcode',
  'bell',
  'bell-off',
  'bold',
  'book-open',
  'bookmark',
  'bot',
  'briefcase',
  'bring-forward',
  'bring-to-front',
  'bug',
  'building',
  'calculator',
  'calendar',
  'camera',
  'chart-bar',
  'chart-funnel',
  'chart-heatmap',
  'chart-line',
  'chart-pie',
  'chart-radar',
  'chart-sankey',
  'chart-treemap',
  'check',
  'chevron-down',
  'chevron-left',
  'chevron-right',
  'chevron-up',
  'chevrons-down',
  'chevrons-left',
  'chevrons-right',
  'chevrons-up',
  'circle-alert',
  'circle-check',
  'circle-dot',
  'circle-help',
  'circle-info',
  'circle-x',
  'clipboard',
  'clipboard-check',
  'clock',
  'cloud',
  'copy',
  'copy-plus',
  'corner-down-left',
  'corner-left-up',
  'cpu',
  'credit-card',
  'database',
  'distribute-horizontal',
  'distribute-vertical',
  'dollar-sign',
  'download',
  'ellipsis',
  'eraser',
  'external-link',
  'eye',
  'eye-off',
  'file',
  'file-check',
  'file-code',
  'file-image',
  'file-minus',
  'file-plus',
  'file-text',
  'filter',
  'flag',
  'flip-horizontal',
  'flip-vertical',
  'folder',
  'folder-open',
  'folder-plus',
  'gift',
  'git-branch',
  'globe',
  'grid',
  'grip-vertical',
  'hand',
  'hash',
  'headphones',
  'heart',
  'history',
  'home',
  'image',
  'inbox',
  'info',
  'italic',
  'key',
  'layers',
  'layout-grid',
  'lightbulb',
  'link',
  'list',
  'list-checks',
  'list-ordered',
  'list-tree',
  'loader',
  'lock',
  'log-in',
  'log-out',
  'magnet',
  'mail',
  'mail-open',
  'map',
  'map-pin',
  'maximize',
  'megaphone',
  'menu',
  'message-circle',
  'message-square',
  'mic',
  'mic-off',
  'minimize',
  'minus',
  'monitor',
  'moon',
  'mouse-pointer',
  'move',
  'music',
  'package',
  'page-number',
  'palette',
  'panel-left',
  'paperclip',
  'pause',
  'pencil',
  'percent',
  'phone',
  'pipette',
  'play',
  'plus',
  'power',
  'printer',
  'puzzle',
  'qr-code',
  'quote',
  'receipt',
  'redo',
  'refresh',
  'rocket',
  'rotate-left',
  'rotate-right',
  'save',
  'scissors',
  'search',
  'send',
  'send-backward',
  'send-to-back',
  'server',
  'settings',
  'shape-ellipse',
  'shape-rectangle',
  'share',
  'shield',
  'shield-alert',
  'shield-check',
  'shopping-cart',
  'skip-back',
  'skip-forward',
  'slash',
  'sliders-horizontal',
  'smartphone',
  'sparkles',
  'square',
  'square-chevron-down',
  'square-dashed',
  'star',
  'strikethrough',
  'sun',
  'table',
  'table-cells-merge',
  'table-cells-split',
  'table-column-insert-left',
  'table-column-insert-right',
  'table-column-remove',
  'table-group',
  'table-row-insert-above',
  'table-row-insert-below',
  'table-row-remove',
  'tablet',
  'tag',
  'text-rich',
  'text-wrap',
  'thumbs-down',
  'thumbs-up',
  'timer',
  'trash',
  'trending-down',
  'trending-up',
  'triangle-alert',
  'truck',
  'type',
  'underline',
  'undo',
  'unlink',
  'unlock',
  'upload',
  'user',
  'user-check',
  'user-plus',
  'users',
  'video',
  'volume',
  'volume-x',
  'wallet',
  'wifi',
  'wifi-off',
  'workflow',
  'x',
  'zoom-in',
  'zoom-out',
  'zoom-reset',
]

let icons: any[]

beforeAll(async () => {
  icons = await buildIconSet(SVG_DIR)
})

function allNodes(record: any): any[] {
  const out: any[] = []
  const walk = (nodes: any[]) => {
    for (const node of nodes) {
      out.push(node)
      if (node.children)
        walk(node.children)
    }
  }
  walk(record.nodes)
  return out
}

function allAttrs(record: any): [string, string][] {
  const out: [string, string][] = Object.entries(record.attrs ?? {})
  for (const node of allNodes(record))
    out.push(...Object.entries(node.attrs ?? {}) as [string, string][])
  return out
}

describe('集合范围', () => {
  it('清单上的语义一个不少', () => {
    expect(icons.map(i => i.name).sort()).toEqual([...EXPECTED].sort())
  })

  it('每个图标都有图元，没有空壳', () => {
    for (const { name, record } of icons)
      expect(record.nodes.length, name).toBeGreaterThan(0)
  })

  it('导出名是 PascalCase + Icon 后缀，且互不重名', () => {
    const names = icons.map(i => i.exportName)
    expect(names).toContain('ArrowUpDownIcon')
    expect(exportNameOf('triangle-alert')).toBe('TriangleAlertIcon')
    expect(new Set(names).size).toBe(names.length)
  })
})

describe('记录形状', () => {
  it('viewBox 恒为 0 0 24 24', () => {
    for (const { name, record } of icons)
      expect(record.viewBox, name).toBe('0 0 24 24')
  })

  it('记录上没有 width / height 字段，根属性里也没有这两个键', () => {
    for (const { name, record } of icons) {
      expect('width' in record, name).toBe(false)
      expect('height' in record, name).toBe(false)
      expect(Object.keys(record.attrs ?? {}), name).not.toContain('width')
      expect(Object.keys(record.attrs ?? {}), name).not.toContain('height')
    }
  })

  it('根呈现属性统一：描边成形、currentColor、粗细 2、round 端点与连接', () => {
    for (const { name, record } of icons) {
      expect(record.attrs, name).toEqual({
        'fill': 'none',
        'stroke': 'currentColor',
        'stroke-width': '2',
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
      })
    }
  })

  it('图元上不重复声明描边档位——粗细归根与皮肤', () => {
    for (const { name, record } of icons) {
      for (const node of allNodes(record))
        expect(Object.keys(node.attrs ?? {}), `${name}/${node.tag}`).not.toContain('stroke-width')
    }
  })
})

describe('渲染端不变式', () => {
  it('整集里以 data- 开头的属性键个数为 0', () => {
    const hits: string[] = []
    for (const { name, record } of icons) {
      for (const [key] of allAttrs(record)) {
        if (key.toLowerCase().startsWith('data-'))
          hits.push(`${name}:${key}`)
      }
    }
    expect(hits).toEqual([])
  })

  it('整集里没有 role / aria-* / class / style / href / on*', () => {
    const hits: string[] = []
    for (const { name, record } of icons) {
      for (const [key] of allAttrs(record)) {
        const lower = key.toLowerCase()
        if (lower === 'role' || lower.startsWith('aria-') || lower === 'class' || lower === 'style' || lower === 'href' || lower.startsWith('on'))
          hits.push(`${name}:${key}`)
      }
    }
    expect(hits).toEqual([])
  })

  it('整集里没有任何文本内容，节点只有 tag / attrs / children 三个键', () => {
    for (const { name, record } of icons) {
      for (const node of allNodes(record)) {
        for (const key of Object.keys(node))
          expect(['tag', 'attrs', 'children'], `${name}/${key}`).toContain(key)
      }
    }
  })

  it('整集的 id 收成数组后，长度等于去重后的长度', () => {
    const ids: string[] = []
    for (const { record } of icons) {
      for (const [key, value] of allAttrs(record)) {
        if (key === 'id')
          ids.push(value)
      }
    }
    expect(ids.length).toBe(new Set(ids).size)
  })
})

describe('产物', () => {
  it('运行期模块每个图标一个顶层 export const，没有别的语句', () => {
    const code = renderModule(icons)
    const statements = code.split('\n').filter(line => line.trim() !== '' && !line.startsWith('//'))
    expect(statements.length).toBe(icons.length)
    for (const line of statements)
      expect(line.startsWith('export const ')).toBe(true)
    expect(code).toContain('export const CheckIcon = {')
  })

  it('运行期模块里不出现管线的任何标识', () => {
    const code = renderModule(icons)
    for (const marker of ['parseSvg', 'svgToIconRecord', 'assertAttrName', 'assertAttrValue', 'classifyTag', 'transformPathData', 'planTransform'])
      expect(code, marker).not.toContain(marker)
  })

  it('类型声明为每个图标声明一条 IconRecord', () => {
    const dts = renderDeclaration(icons)
    for (const { exportName } of icons)
      expect(dts).toContain(`export declare const ${exportName}: IconRecord`)
  })

  it('转换器产物缺省从包入口引类型，首行不指向本包的源码树', () => {
    const dts = renderDeclaration(icons)
    expect(dts).toContain('import type { IconRecord } from \'@xihan-ui/icons\'')
    expect(dts).not.toContain('./types.mjs')
    for (const code of [dts, renderModule(icons)])
      expect(code).not.toContain(GENERATED_HEADER)
  })

  it('本包自己的 dist 带本包的生成头，类型从同目录的副本取', () => {
    const dts = renderDeclaration(icons, { header: GENERATED_HEADER, typesFrom: './types.mjs' })
    expect(dts.startsWith(`${GENERATED_HEADER}\n`)).toBe(true)
    expect(dts).toContain('export type { IconNode, IconRecord, IconTag } from \'./types.mjs\'')
    expect(renderModule(icons, { header: GENERATED_HEADER }).startsWith(`${GENERATED_HEADER}\n`)).toBe(true)
  })

  it('类型副本是 core 那份逐字节原文，只在最前面多一行来源说明', async () => {
    const core = await readFile(CORE_ICON_TYPES, 'utf8')
    const copy = renderTypes(core)
    expect(copy.startsWith(`${TYPES_HEADER}\n`)).toBe(true)
    expect(copy.slice(TYPES_HEADER.length + 1)).toBe(core)
  })
})
