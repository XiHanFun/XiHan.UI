/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 统计数值的格式化：按语言交给 Intl.NumberFormat，选项原样转交，不另加默认值。
// 纯字符串处理，不认识 DOM。

/**
 * 按语言与选项铺出一个数。分组、小数位、货币与单位都照 Intl 的规则走：
 * 不写选项时分组打开、至多三位小数；非有限数照 Intl 的写法输出（NaN、∞），不替作者改成 0。
 * 选项或语言标记不合法时 Intl 当场抛 RangeError。
 */
import { cachedNumberFormat } from '@xihan-ui/core'

/** 按语言与 Intl.NumberFormat 选项把数值格式化成文字，格式器有缓存。 */
export function formatStatisticValue(value: number, locale: string, options?: Intl.NumberFormatOptions): string {
  return cachedNumberFormat(locale, options).format(value)
}
