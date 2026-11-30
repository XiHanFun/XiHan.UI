// 作用域禁用：字段集禁用时把 disabled 压进子树的配置，子树里的组件一律禁用——
// 与原生 fieldset[disabled] 同一条语义：外面禁了，里面写 false 也拦不住；外面没禁，里面自己禁的照旧禁。
// 只落在声明了 disabled 的组件上，别的组件不平白多出一个键。
import { describe, expect, it } from 'vitest'
import { DISABLED_IS_NOT_SCOPED, fillXhConfigDefaults, mergeXhConfig } from '../src/config/config-merge'
import { disabledByFieldset } from '../src/shared/dom/fieldset-disabled'

describe('配置里的 disabled', () => {
  it('作用域禁用压过组件自己的 false 与 undefined', () => {
    expect(fillXhConfigDefaults('checkbox', { disabled: undefined }, { disabled: true })).toEqual({ disabled: true })
    expect(fillXhConfigDefaults('checkbox', { disabled: false }, { disabled: true })).toEqual({ disabled: true })
  })

  it('作用域没禁时组件自己的值照旧', () => {
    const own = { disabled: true }
    expect(fillXhConfigDefaults('checkbox', own, { disabled: false })).toBe(own)
    const open = { disabled: false }
    expect(fillXhConfigDefaults('checkbox', open, {})).toBe(open)
  })

  it('不吃作用域禁用的组件（滚动条）只认自己的值', () => {
    expect([...DISABLED_IS_NOT_SCOPED]).toEqual(['scrollbar'])
    const open = { disabled: undefined }
    expect(fillXhConfigDefaults('scrollbar', open, { disabled: true })).toBe(open)
    const own = { disabled: true }
    expect(fillXhConfigDefaults('scrollbar', own, { disabled: true })).toBe(own)
  })

  it('没声明 disabled 的组件不多出这个键', () => {
    const props = { value: 'a' }
    expect(fillXhConfigDefaults('tooltip', props, { disabled: true })).toBe(props)
  })

  it('落在禁用的原生 fieldset 里同样压成禁用，组件自己、作用域都没禁时记下只因 fieldset', () => {
    expect(fillXhConfigDefaults('checkbox', { disabled: false }, {}, undefined, true)).toEqual({ 'disabled': true, '~fieldsetDisabled': true })
    expect(fillXhConfigDefaults('checkbox', { disabled: undefined }, {}, undefined, true)).toEqual({ 'disabled': true, '~fieldsetDisabled': true })
    // 自己写了或作用域给了：禁用另有来源，原生控件照常写 disabled
    expect(fillXhConfigDefaults('checkbox', { disabled: true }, {}, undefined, true)).toEqual({ disabled: true })
    expect(fillXhConfigDefaults('checkbox', { disabled: false }, { disabled: true }, undefined, true)).toEqual({ disabled: true })
    // 不吃作用域禁用的、没声明 disabled 的都不受它影响
    const open = { disabled: undefined }
    expect(fillXhConfigDefaults('scrollbar', open, {}, undefined, true)).toBe(open)
    const props = { value: 'a' }
    expect(fillXhConfigDefaults('tooltip', props, {}, undefined, true)).toBe(props)
  })

  it('disabledByFieldset 只认机器 props 上的那个保留键', () => {
    const prop = (props: Record<string, unknown>) => (key: string) => props[key]
    expect(disabledByFieldset(prop(fillXhConfigDefaults('checkbox', { disabled: false }, {}, undefined, true)))).toBe(true)
    expect(disabledByFieldset(prop(fillXhConfigDefaults('checkbox', { disabled: true }, {}, undefined, true)))).toBe(false)
    expect(disabledByFieldset(prop({ disabled: true }))).toBe(false)
    // 没有状态机的组件直接交并过配置的那份 props
    expect(disabledByFieldset(fillXhConfigDefaults('fieldset', { disabled: false }, {}, undefined, true))).toBe(true)
    expect(disabledByFieldset({ disabled: true })).toBe(false)
  })

  it('内层显式写 false 能把外层的禁用撤掉（字段集的 legend 就这么恢复外层）', () => {
    expect(mergeXhConfig({ disabled: true }, { disabled: false }).disabled).toBe(false)
    expect(mergeXhConfig({ disabled: true }, {}).disabled).toBe(true)
  })
})
