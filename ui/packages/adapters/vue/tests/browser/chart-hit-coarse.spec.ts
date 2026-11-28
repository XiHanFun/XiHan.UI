import { afterEach, describe, expect, it } from 'vitest'
import '@xihan-ui/tokens/tokens.css'
import '@xihan-ui/styles'

// 图表的拾取从根的计算样式读度量：粗指针（触控、触笔）的命中尺寸由皮肤接到 --xh-control-hit-coarse，
// 配方把这条私有槽登记成长度，读到的是算好的 px。漏接一份皮肤，那张图读到初始值 0，粗指针就退回细指针的命中区。
const CHARTS = ['cartesian-chart', 'funnel-chart', 'graph-chart', 'hierarchy-chart', 'pie-chart', 'radar-chart', 'sankey-chart', 'sparkline']

afterEach(() => {
  document.body.innerHTML = ''
})

describe('图表的粗指针命中尺寸', () => {
  it('八种图表的根都读得到 44px 的粗指针命中尺寸，与细指针的 24px 分开', () => {
    const read = CHARTS.map((id) => {
      const root = document.createElement('figure')
      root.dataset.scope = id
      root.dataset.part = 'root'
      root.className = `xh-scope-${id}`
      document.body.append(root)
      const style = getComputedStyle(root)
      return [id, style.getPropertyValue('--xh-_chart-metric-hit-coarse').trim(), style.getPropertyValue('--xh-_chart-metric-hit-min').trim()]
    })
    expect(read).toEqual(CHARTS.map(id => [id, '44px', '24px']))
  })
})
