// 树形层级键的意图：Tree、TreeSelect、JsonViewer 三处共用这一张表，连接层只负责认键、发事件与挪焦点。
import { describe, expect, it } from 'vitest'
import { treeArrowIntent } from '../src/shared/collection/tree-nav'

const child = (value: string): string | undefined => (value === 'fruit' ? 'apple' : undefined)
const branch = (o: { expanded: boolean, disabled?: boolean, parent?: string | null }) => ({ value: 'fruit', branch: true, parent: null, ...o })
const leaf = { value: 'apple', branch: false, expanded: false, parent: 'fruit' }

describe('treeArrowIntent', () => {
  it('往里键：收起的分支展开，展开的分支进首个子项', () => {
    expect(treeArrowIntent('forward', branch({ expanded: false }), child)).toEqual({ kind: 'expand', value: 'fruit' })
    expect(treeArrowIntent('forward', branch({ expanded: true }), child)).toEqual({ kind: 'focus', value: 'apple' })
  })

  it('往外键：展开的分支收起，收起的分支与叶子回父项', () => {
    expect(treeArrowIntent('backward', branch({ expanded: true }), child)).toEqual({ kind: 'collapse', value: 'fruit' })
    expect(treeArrowIntent('backward', leaf, child)).toEqual({ kind: 'focus', value: 'fruit' })
    expect(treeArrowIntent('backward', branch({ expanded: false, parent: 'food' }), child)).toEqual({ kind: 'focus', value: 'food' })
  })

  it('禁用的分支展不开也收不起，进出子项照常走', () => {
    expect(treeArrowIntent('forward', branch({ expanded: false, disabled: true }), child)).toBeNull()
    expect(treeArrowIntent('backward', branch({ expanded: true, disabled: true }), child)).toBeNull()
    expect(treeArrowIntent('forward', branch({ expanded: true, disabled: true }), child)).toEqual({ kind: 'focus', value: 'apple' })
  })

  it('无事可做时给 null，键放行：没有焦点行、叶子上往里、根层往外、展开的分支没有子项', () => {
    expect(treeArrowIntent('forward', undefined, child)).toBeNull()
    expect(treeArrowIntent('forward', leaf, child)).toBeNull()
    expect(treeArrowIntent('backward', branch({ expanded: false }), child)).toBeNull()
    expect(treeArrowIntent('forward', { ...branch({ expanded: true }), value: 'empty' }, child)).toBeNull()
  })
})
