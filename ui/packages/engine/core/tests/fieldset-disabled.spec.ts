// @vitest-environment jsdom
// 原生 <fieldset disabled> 的禁用判定与浏览器判原生表单控件同一条规则：祖先里有带 disabled 的 fieldset，
// 且不在那个 fieldset 的第一个 <legend> 子元素里。组件库的控件据此与原生控件一起禁用。
import { afterEach, describe, expect, it, vi } from 'vitest'
import { isInDisabledFieldset, observeDisabledFieldset } from '../src'

afterEach(() => {
  document.body.replaceChildren()
})

function mount(html: string): void {
  document.body.innerHTML = html
}

const el = (id: string): HTMLElement => document.getElementById(id)!

describe('isInDisabledFieldset', () => {
  it('不在 fieldset 里、或所在 fieldset 没禁用：不算', () => {
    mount('<div id="free"></div><fieldset><div id="open"></div></fieldset>')
    expect(isInDisabledFieldset(el('free'))).toBe(false)
    expect(isInDisabledFieldset(el('open'))).toBe(false)
    expect(isInDisabledFieldset(null)).toBe(false)
  })

  it('禁用的 fieldset 里算，隔几层、外层禁用里层没禁用也算', () => {
    mount('<fieldset disabled><div><span id="deep"></span></div><fieldset><i id="inner"></i></fieldset></fieldset>')
    expect(isInDisabledFieldset(el('deep'))).toBe(true)
    expect(isInDisabledFieldset(el('inner'))).toBe(true)
  })

  it('第一个 legend 子元素里的不算，第二个 legend 里的照算；legend 里套的 fieldset 也随之放行', () => {
    mount(`<fieldset disabled>
      <legend><b id="first"></b><fieldset><i id="nested"></i></fieldset></legend>
      <legend><b id="second"></b></legend>
    </fieldset>`)
    expect(isInDisabledFieldset(el('first'))).toBe(false)
    expect(isInDisabledFieldset(el('nested'))).toBe(false)
    expect(isInDisabledFieldset(el('second'))).toBe(true)
  })

  it('fieldset 自己不因自己的 disabled 算进去，只看祖先；锚点是文本节点时按它的父元素判', () => {
    mount('<fieldset id="self" disabled><p id="host"></p></fieldset>')
    expect(isInDisabledFieldset(el('self'))).toBe(false)
    const anchor = document.createTextNode('')
    el('host').append(anchor)
    expect(isInDisabledFieldset(anchor)).toBe(true)
  })
})

describe('observeDisabledFieldset', () => {
  it('祖先 fieldset 的 disabled 一变就回调新值，没变不回调；撤销后不再回调', async () => {
    mount('<fieldset id="outer"><fieldset id="inner"><span id="host"></span></fieldset></fieldset>')
    const onChange = vi.fn()
    const watch = observeDisabledFieldset(el('host'), onChange)
    el('outer').setAttribute('disabled', '')
    await Promise.resolve()
    el('inner').setAttribute('disabled', '')
    await Promise.resolve()
    el('outer').removeAttribute('disabled')
    el('inner').removeAttribute('disabled')
    await Promise.resolve()
    expect(onChange.mock.calls).toEqual([[true], [false]])
    watch.dispose()
    el('outer').setAttribute('disabled', '')
    await Promise.resolve()
    expect(onChange).toHaveBeenCalledTimes(2)
  })

  it('改了第一个 legend 也重判：节点被挪出 legend 就算禁用', async () => {
    mount('<fieldset disabled><legend id="legend"><span id="host"></span></legend><div id="body"></div></fieldset>')
    const onChange = vi.fn()
    observeDisabledFieldset(el('host'), onChange)
    el('legend').before(document.createElement('legend'))
    await Promise.resolve()
    expect(onChange.mock.calls).toEqual([[true]])
  })

  it('不在任何 fieldset 里时不建观察器，撤销照样可调', () => {
    mount('<div id="host"></div>')
    const spy = vi.spyOn(window, 'MutationObserver')
    const watch = observeDisabledFieldset(el('host'), vi.fn())
    expect(spy).not.toHaveBeenCalled()
    watch.dispose()
    spy.mockRestore()
  })
})
