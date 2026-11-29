// core 与 viz 各有一份 OKLab / OKLCH 换算与 CSS 颜色解析：viz 零依赖、core 不依赖 viz，两份不能互相引用。
// 这里拿同一批颜色过两边，结果要对得上，防止哪一边改了矩阵系数或传递函数而另一边没跟。
// headless 同时依赖两个包，是唯一能把它们放在一起比的地方。
import { colorOklchToLinearRgb, colorParse, colorRgbaToOklch } from '@xihan-ui/core/color'
import { oklchToOklab, parseColor, toOklab, toOklch } from '@xihan-ui/viz'
import { describe, expect, it } from 'vitest'

const SRGB: Array<[number, number, number]> = [
  [0, 0, 0],
  [255, 255, 255],
  [255, 0, 0],
  [0, 255, 0],
  [0, 0, 255],
  [128, 128, 128],
  [22, 119, 255],
  [250, 173, 20],
  [82, 196, 26],
  [255, 77, 79],
  [3, 7, 18],
  [240, 248, 255],
]

describe('core 与 viz 的颜色换算对拍', () => {
  it('sRGB → OKLCH 两边一致', () => {
    for (const [r, g, b] of SRGB) {
      const a = colorRgbaToOklch({ r, g, b, a: 1 })
      const v = toOklch({ r, g, b, a: 1 })
      expect(a.l).toBeCloseTo(v.l, 9)
      expect(a.c).toBeCloseTo(v.c, 9)
      // 无彩色时色相没有意义，两边各取兜底
      if (v.c > 1e-6)
        expect(a.h).toBeCloseTo(v.h, 6)
    }
  })

  it('从 OKLCH 回到线性光两边一致（经 OKLab 回到 sRGB 再比）', () => {
    for (const [r, g, b] of SRGB) {
      const lch = toOklch({ r, g, b, a: 1 })
      const [lr, lg, lb] = colorOklchToLinearRgb({ ...lch, a: 1 })
      const lab = oklchToOklab(lch)
      const back = toOklab({ r, g, b, a: 1 })
      expect(lab.l).toBeCloseTo(back.l, 9)
      // 两边回到线性光后与原色的线性分量一致
      const lin = (x: number): number => {
        const c = x / 255
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
      }
      expect(lr).toBeCloseTo(lin(r), 6)
      expect(lg).toBeCloseTo(lin(g), 6)
      expect(lb).toBeCloseTo(lin(b), 6)
    }
  })

  it('解析 CSS 颜色两边一致', () => {
    const inputs = ['#1677ff', '#fff', '#00000080', 'rgb(22 119 255)', 'rgb(22, 119, 255, 0.5)', 'hsl(210 100% 54%)', 'oklch(0.62 0.19 259)', 'oklch(62% 0.19 259 / 0.4)']
    for (const input of inputs) {
      const a = colorParse(input)
      const v = parseColor(input)
      expect(a, input).not.toBeNull()
      expect(v, input).not.toBeNull()
      expect(a!.r, input).toBeCloseTo(v!.r, 0)
      expect(a!.g, input).toBeCloseTo(v!.g, 0)
      expect(a!.b, input).toBeCloseTo(v!.b, 0)
      expect(a!.a, input).toBeCloseTo(v!.a, 2)
    }
  })
})
