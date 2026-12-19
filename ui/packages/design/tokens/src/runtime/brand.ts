/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

import { colorFormatOklch } from '@xihan-ui/core/color'
import { parseColor } from './color'

// 品牌轴的取值来源：把一枚种子色派生成整套 brand 原语（--xh-color-brand-50…950），
// 以 [data-brand='<id>'] 取值块注入。派生只取种子的色相与彩度，明度曲线沿用基线，
// 语义层与语气层建立在明度之上的对比度保证因此对任何种子都成立。

const BRAND_STEPS = ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950'] as const

export type BrandStep = (typeof BRAND_STEPS)[number]

/** 一套完整的品牌原语：11 档，值是任意可解析的 CSS 颜色。 */
export type BrandScale = Record<BrandStep, string>

/* 基线品牌曲线（与基础色板色相 258 的 indigo 逐值一致，有测试守着不漂移；那是原缺省品牌，现为 data-brand="indigo"
   预设。缺省品牌 color.brand 换成色相 277 后按这条曲线的相对亮度反求明度，不在这里）。
   L 决定对比度，C 决定饱和感；派生时 L 原样保留、C 按种子等比缩放。 */
const BASE_L: Record<BrandStep, number> = {
  50: 0.971,
  100: 0.936,
  200: 0.885,
  300: 0.809,
  400: 0.702,
  500: 0.623,
  600: 0.546,
  700: 0.488,
  800: 0.424,
  900: 0.379,
  950: 0.282,
}
const BASE_C: Record<BrandStep, number> = {
  50: 0.014,
  100: 0.032,
  200: 0.062,
  300: 0.105,
  400: 0.165,
  500: 0.214,
  600: 0.216,
  700: 0.196,
  800: 0.164,
  900: 0.132,
  950: 0.089,
}
/** 种子锚定在 600 档：那是实心底与强调文字用的档位。 */
const ANCHOR_STEP: BrandStep = '600'

/* ---------- 派生 ---------- */

/**
 * 种子色 → 11 档品牌原语。色相取种子的，彩度按 种子C / 基线600档C 等比缩放并逐档收进
 * sRGB 色域，明度曲线原样保留。用基线 600 档当种子会得到与基线逐值一致的一套。
 */
export function deriveBrandScale(seed: string): BrandScale {
  const { c, h, a } = parseColor(seed)
  // 半透明的种子色定不出品牌主色，直接拒绝
  if (a !== 1)
    throw new Error('品牌种子色必须完全不透明')
  const k = c / BASE_C[ANCHOR_STEP]
  const out = {} as BrandScale
  // 每一档：明度沿用基线曲线，彩度 = 基线彩度 × 缩放系数 k，色相取种子的
  for (const step of BRAND_STEPS) {
    out[step] = colorFormatOklch({ l: BASE_L[step], c: BASE_C[step] * k, h, a: 1 })
  }
  return out
}

/* ---------- 注入 ---------- */

const BRAND_ID_PATTERN = /^[a-z][a-z0-9-]*$/

/** 校验品牌 id 的写法，不合法就抛错。 */
function assertBrandRegistryId(id: string): void {
  // id 会写进 [data-brand] 选择器，只允许小写字母开头的小写字母 / 数字 / 连字符
  if (!BRAND_ID_PATTERN.test(id))
    throw new Error(`品牌 id 只允许小写字母开头、小写字母/数字/连字符组成：${id}`)
}

/** 把种子色或现成梯度统一成完整的 11 档品牌梯度。 */
function toScale(seedOrScale: string | BrandScale): BrandScale {
  // 传的是种子色：按种子派生
  if (typeof seedOrScale === 'string')
    return deriveBrandScale(seedOrScale)
  const out = {} as BrandScale
  // 传的是现成梯度：每一档都必须有，且去掉首尾空白
  for (const step of BRAND_STEPS) {
    const value = seedOrScale[step]
    // 缺档或不是非空字符串：直接报错，不补默认值
    if (typeof value !== 'string' || !value.trim())
      throw new Error(`品牌梯度缺少 ${step} 档`)
    out[step] = value.trim()
  }
  return out
}

/** 一个品牌 id 的取值块。选择器不在任何 @layer 里，稳压生成产物里零特异度的原语声明。 */
export function brandScaleCss(id: string, seedOrScale: string | BrandScale): string {
  assertBrandRegistryId(id)
  const scale = toScale(seedOrScale)
  const lines = BRAND_STEPS.map(step => `  --xh-color-brand-${step}: ${scale[step]};`)
  return `[data-brand='${id}'] {\n${lines.join('\n')}\n}`
}

export interface RegisterBrandOptions {
  /** 注入样式的文档，默认当前 document。 */
  doc?: Document
}

/**
 * 把一个品牌注册进文档：注入（或替换）该 id 的 [data-brand] 取值块。
 * 之后 setPreference({ brand }) 切到这个 id 即生效。返回移除函数。
 * SSR 下没有可注入的文档，请改用 brandScaleCss 把取值块随首屏 HTML 下发。
 */
export function registerBrand(id: string, seedOrScale: string | BrandScale, opts: RegisterBrandOptions = {}): () => void {
  const doc = opts.doc ?? (typeof document === 'undefined' ? undefined : document)
  // 没有可注入的 document（SSR 或没传 doc）：直接报错，不静默跳过
  if (!doc)
    throw new Error('registerBrand 需要 document；SSR 场景请用 brandScaleCss 随首屏 HTML 下发取值块')
  const css = brandScaleCss(id, seedOrScale)
  let el = doc.head.querySelector<HTMLStyleElement>(`style[data-xh-brand='${id}']`)
  // 这个 id 还没有取值块就新建一个挂到 head；已有的复用并覆盖内容，实现“替换”
  if (!el) {
    el = doc.createElement('style')
    el.setAttribute('data-xh-brand', id)
    doc.head.appendChild(el)
  }
  el.textContent = css
  return () => {
    el?.remove()
    el = null
  }
}
