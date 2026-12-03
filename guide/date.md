来源：https://ui.docs.xihanfun.com/guide/date

# 日期与时间

`@xihan-ui/core/date` 是日期族组件共用的日期时间层：不带时区的墙上时间、带 IANA 时区的时刻、公历运算、时区换算、按地区划分的周与格式化。自研实现，零运行时依赖，组件之外也可以直接调用。

## 概念

### 墙上时间与时刻

日常说的「日期」有两种意思：

- **墙上时间**：日历与钟面上读到的字段，例如 2026 年 9 月 26 日 14:05。它本身不指向时间轴上的某一点，同一个墙上时间在上海和纽约是两个不同的时刻。生日、账期、预约日期、营业时间都属于这一类。
- **时刻**：时间轴上的一点，例如 epoch 毫秒或一个 [`Date`](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Reference/Global_Objects/Date)。只有换算到某个时区才知道是几号几点。日志时间戳、接口返回的带 `Z` 的时间都属于这一类。

两者混用，是边界日期错位的主要来源。本模块把它们分成不同的类型，换算时必须显式给出时区：

> 图：左边三种值只有字段没有时区，右边是时间轴上的一点；两边互换都要给时区，墙上时间换成时刻还要决定夏令时里不唯一的那段取哪一刻

命名、取值范围与越界规则沿用 [Temporal](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Reference/Global_Objects/Temporal)。`PlainDate`、`PlainTime`、`PlainDateTime`、`ZonedDateTime` 与 Temporal 的同名类型核心语义一致，运行环境普遍提供 Temporal 之后，调用点可以逐个换成原生对象。

### 解决什么问题

组件对外的值一律是 ISO 串（`2026-09-26`、`14:05`、`2026-09-26T14:05`）。把串换成可运算的值时，下面任何一处写错，症状都是边界日期错位：

- **月份加减要夹住日号。** 1 月 31 日加一个月是 2 月 28 日（闰年 29 日），不是 3 月 3 日。
- **`Date` 表示的是时刻，不是日期。**
  - 用 `Date` 做日期运算时，运行环境所在的时区会隐式参与，跨越[夏令时](https://zh.wikipedia.org/wiki/%E5%A4%8F%E6%97%B6%E5%88%B6)的那一天会多出或少掉一小时。
  - `Date.UTC` 还会把 0–99 年映射到 1900 年代。
- **一周从星期几开始由地区决定。** 美国、日本从星期日开始，中国和欧洲多数国家从星期一开始，埃及从星期六开始。月历的首列与行数都随之变化。
- **[ISO 周](https://zh.wikipedia.org/wiki/ISO%E9%80%B1%E6%97%A5%E6%9B%86)固定从星期一开始，跨年的那一周归星期四所在的年。** 例如 2027-01-01 属于 2026 年的第 53 周。
- **墙上时间在某些时区里不唯一。** 夏令时开始时有一段时间不存在，结束时有一段时间出现两次，换成时刻前必须决定取哪一刻。

### 怎么选

| 做法 | 好处 | 代价 | 建议 |
| --- | --- | --- | --- |
| 直接用 `Date` | 内建，接口和日志都认 | 日期与时刻不分，时区隐式参与；月份越界会滚到下个月 | 只用来记录、传输时刻 |
| `@xihan-ui/core/date` | 墙上时间与时刻分开，规则同 Temporal；组件内部用的就是它，值的含义一致 | 精度只到毫秒，只有公历 | 业务里的日期、时间、日历计算 |
| 原生 Temporal | 标准 API，纳秒精度，支持多种历法 | 运行环境支持不一 | 目标环境都已提供时再用；调用点可以逐个替换 |

## 快速开始

只装适配器时，`@xihan-ui/core` 已经作为依赖一起装上。要在自己的代码里直接 import 它，需要把它列进项目依赖（pnpm 默认只让项目访问直接依赖），版本与适配器同号：

```bash
pnpm add @xihan-ui/core
```

```ts
import { PlainDate, today } from "@xihan-ui/core/date";

PlainDate.from("2026-01-31").add({ months: 1 }).toString(); // '2026-02-28'
today("Asia/Shanghai").toString(); // 上海此刻的日期
```

组件内部已经接入这一层，日常使用不会碰到它。需要在组件之外计算日期时直接调用，例如快捷预设、查询参数、`min` / `max`。

## 在组件里使用

日期族组件的值、`min`、`max` 都是 ISO 串，判定函数收到的也是 ISO 串。下面用本模块算出「今天起三个月内、跳过周末」的可选范围。周末按地区判定，不用自己写星期几：

::: code-group

```vue [Vue]
<script setup lang="ts">
import { isWeekend, PlainDate, today } from "@xihan-ui/core/date";
import { XhDatePickerRoot } from "@xihan-ui/vue";

const min = today().toString();
const max = today().add({ months: 3 }).toString();

function isRestDay(iso: string) {
  return isWeekend(PlainDate.from(iso), "zh-CN");
}
</script>

<template>
  <XhDatePickerRoot :min="min" :max="max" :is-date-unavailable="isRestDay" locale="zh-CN">
    <!-- 部件结构同日期选择器页的示例 -->
  </XhDatePickerRoot>
</template>
```

```tsx [React]
import type { ReactNode } from "react";
import { isWeekend, PlainDate, today } from "@xihan-ui/core/date";
import { XhDatePickerRoot } from "@xihan-ui/react";

function isRestDay(iso: string): boolean {
  return isWeekend(PlainDate.from(iso), "zh-CN");
}

export default function BookingDate(): ReactNode {
  return (
    <XhDatePickerRoot
      min={today().toString()}
      max={today().add({ months: 3 }).toString()}
      isDateUnavailable={isRestDay}
      locale="zh-CN"
    >
      {/* 部件结构同日期选择器页的示例 */}
    </XhDatePickerRoot>
  );
}
```

```html [Web Components]
<xh-date-picker locale="zh-CN">
  <!-- 部件结构同日期选择器页的示例 -->
</xh-date-picker>

<script type="module">
  import { isWeekend, PlainDate, today } from "@xihan-ui/core/date";

  const picker = document.querySelector("xh-date-picker");
  picker.min = today().toString();
  picker.max = today().add({ months: 3 }).toString();
  // 判定函数只能走 property
  picker.isDateUnavailable = iso => isWeekend(PlainDate.from(iso), "zh-CN");
</script>
```

:::

完整的部件结构与可运行示例见[日期选择器](/components/date-picker)。

## 值类型

| 类型 | 字段 | 字符串形态 |
| --- | --- | --- |
| `PlainDate` | `year` `month` `day` | `YYYY-MM-DD`；0–9999 以外的年份写成 `±YYYYYY-MM-DD` |
| `PlainTime` | `hour` `minute` `second` `millisecond` | `HH`、`HH:mm`、`HH:mm:ss`、`HH:mm:ss.SSS`，可带前缀 `T` |
| `PlainDateTime` | 以上全部 | `YYYY-MM-DD`（时间取 00:00）或 `YYYY-MM-DDTHH[:mm[:ss[.SSS]]]`，分隔符可以是 `T` 或空格 |
| `ZonedDateTime` | 日期时间字段、`epochMilliseconds`、`timeZoneId`、`offset` | `YYYY-MM-DDTHH:mm:ss.SSS+08:00[Asia/Shanghai]`；偏移与 IANA 时区必须在该时刻一致 |

几条共同规则：

- 四种值都不可变：实例是冻结的，所有变换都返回新值。
- 月份从 1 起算。星期几按 [ISO 8601](https://zh.wikipedia.org/wiki/ISO_8601) 编号：1 = 星期一 … 7 = 星期日。
- 日期范围与 Temporal 相同：-271821-04-19 至 +275760-09-13。

字符串解析是严格的：

- Plain 值：`2026-02-29`、`2026-1-1`、带时区偏移的串（`...Z`、`...+08:00`）都会抛 `RangeError`。
- `ZonedDateTime`：字符串必须同时带偏移与 `[IANA/TimeZone]`，两者不一致时拒绝。
- 组件内部把解析失败当作「没有值」处理，不会把错误抛给使用者。

### 构造与越界

构造函数只接受合法字段，越界会抛 `RangeError`。`from(fields)` 与 `with(fields)` 缺省把越界的字段夹到最近的合法值；传 `{ overflow: 'reject' }` 改为抛错：

```ts
import { PlainDate } from "@xihan-ui/core/date";

PlainDate.from({ year: 2026, month: 2, day: 31 }).toString(); // '2026-02-28'
PlainDate.from("2026-01-31").with({ month: 2 }).toString(); // '2026-02-28'
PlainDate.from({ year: 2026, month: 2, day: 31 }, { overflow: "reject" }); // RangeError
```

### 运算

| 方法 | 说明 |
| --- | --- |
| `add(duration)` / `subtract(duration)` | 先加年月并夹住日号，再加周与日。`PlainDateTime` 先加时间部分，满一天进位，再按同样规则加日期部分。`PlainTime` 跨过午夜时绕回 |
| `with(fields)` | 换掉部分字段 |
| `until(other, { largestUnit })` / `since(other, ...)` | 两者之差，`since` 是 `until` 的相反数。`largestUnit` 缺省为天；取月或年时，月数取「不越过终点」的最大值，起点加上结果恰好落在终点 |
| `round({ smallestUnit, roundingIncrement, roundingMode })` | `PlainTime` 与 `PlainDateTime` 按单位与步长取整，例如按 15 分钟取整。步长须整除上一级单位；取整方式与 Temporal 的九种相同 |
| `compare(a, b)` / `equals(other)` | 判断先后与相等 |

```ts
import { PlainDate, PlainTime } from "@xihan-ui/core/date";

const start = PlainDate.from("2026-01-01");
start.until(PlainDate.from("2026-03-15"), { largestUnit: "month" });
// { years: 0, months: 2, weeks: 0, days: 14 }

PlainTime.from("14:07").round({ smallestUnit: "minute", roundingIncrement: 15 }).toString(); // '14:00:00'
```

值对象不能直接比大小或做算术：`a < b`、`a + 1` 会抛 `TypeError`，比较一律用 `compare`。`toString()` 与 `toJSON()` 输出 ISO 串，所以放进模板字符串或 `JSON.stringify` 得到的也是 ISO 串。

`PlainDate` 与 `PlainDateTime` 另有只读字段：

- `dayOfWeek`、`dayOfYear`
- `weekOfYear`、`yearOfWeek`：按 ISO 周计算
- `daysInMonth`、`daysInYear`、`inLeapYear`

## 时区

值对象本身不带时区。与时刻互换时要显式给出时区，不给时取运行环境所在的时区：

| 导出 | 说明 |
| --- | --- |
| `today(timeZone?)` / `now(timeZone?)` | 某个时区里的今天（`PlainDate`）与此刻（`PlainDateTime`） |
| `PlainDate.fromDate(instant, timeZone?)` / `PlainDateTime.fromDate(...)` | 时刻（`Date` 或毫秒数）在某个时区里的日期与日期时间 |
| `plainDate.toDate(timeZone?)` | 这一天在某个时区里开始的时刻 |
| `plainDateTime.toDate(timeZone?, { disambiguation })` | 墙上时间在某个时区里对应的时刻 |
| `getLocalTimeZone()` | 运行环境所在时区的 IANA 名 |
| `getTimeZoneOffset(instant, timeZone?)` | 该时刻的偏移量，单位毫秒，东正西负 |
| `isValidTimeZone(timeZone)` | 运行环境是否认得这个时区名 |
| `canonicalizeTimeZone(timeZone)` | 校验并返回 Intl 规范化后的 IANA 标识 |
| `getAvailableTimeZones()` | 运行环境支持的 IANA 时区，冻结列表，显式包含 UTC |
| `formatTimeZoneOffset(offsetMilliseconds)` | 把毫秒偏移量格式化为 `+08:00`、`-03:30` 这样的 ISO 形式 |

偏移量向 `Intl` 询问，库里不带[时区数据库](https://www.iana.org/time-zones)。墙上时间不唯一时，按 `disambiguation` 取舍：

| 取值 | 夏令时跳过的时间 | 夏令时重复的时间 |
| --- | --- | --- |
| `compatible`（缺省） | 跳过之后的那一刻 | 较早的一次 |
| `earlier` | 跳过之前的那一刻 | 较早的一次 |
| `later` | 跳过之后的那一刻 | 较晚的一次 |
| `reject` | 抛 `RangeError` | 抛 `RangeError` |

有些日子的零点会被夏令时跳过（例如智利）。这时 `plainDate.toDate()` 取当天第一个存在的时刻。

### 带时区值

`ZonedDateTime` 同时保存时间点和 IANA 时区：

- `withTimeZone()` 保持时间点，只改变当地字段。
- `withPlainDateTime()` 保持时区，按夏令时消歧规则重新计算时间点。

```ts
import { ZonedDateTime } from "@xihan-ui/core/date";

const shanghai = ZonedDateTime.from("2026-01-01T08:00:00+08:00[Asia/Shanghai]");
shanghai.withTimeZone("America/Los_Angeles").toPlainDateTime().toString();
// '2025-12-31T16:00:00'

// 洛杉矶 2026-11-01 01:30 出现两次，later 取第二次
ZonedDateTime.from(
  { year: 2026, month: 11, day: 1, hour: 1, minute: 30, timeZone: "America/Los_Angeles" },
  { disambiguation: "later" },
).toString();
// '2026-11-01T01:30:00-08:00[America/Los_Angeles]'
```

- `compare(a, b)` 只比较时间点；`equals(other)` 同时比较时间点与时区。
- `toPlainDate()`、`toPlainTime()`、`toPlainDateTime()` 取当地字段，`toDate()` 取时刻。
- 模型精度为毫秒，不提供多历法。多历法需要单独定义值语义、字段顺序和组件交互，不作为时区能力的隐式扩展。

### 组件的 timeZone 属性

日期类组件的 `timeZone` 属性只决定两件事：

- 「今天」是哪一天，用于聚焦日的兜底、今天的标记和快捷预设。
- 日期字段的 `valueAsDate`。

格式化只由日期字段决定，与时区无关。

## 周与地区

```ts
import { getWeekInfo, PlainDate, startOfWeek, weeksInMonth } from "@xihan-ui/core/date";

getWeekInfo("en-US"); // { firstDay: 7, weekend: [6, 7] }
startOfWeek(PlainDate.from("2026-09-26"), "zh-CN").toString(); // '2026-09-21'
weeksInMonth(PlainDate.from("2026-08-01"), "en-US"); // 6
```

| 导出 | 说明 |
| --- | --- |
| `getWeekInfo(locale)` | 周首日与周末 |
| `startOfWeek(date, weekStart)` / `endOfWeek(date, weekStart)` | 所在那一周的第一天与最后一天 |
| `dayOfWeekIn(date, weekStart)` | 在那一周里排第几，0 即周首日 |
| `weeksInMonth(date, weekStart)` | 所在月份在月历上占几行（4–6） |
| `isWeekend(date, locale)` | 是否周末 |

`weekStart` 可以是 locale，也可以直接给星期几，例如 `1` 表示从周一起算，与 ISO 周相同。

周规则取自 [Unicode CLDR](https://cldr.unicode.org/) 的 weekData，按地区查表：

- 只写语言时按语言推断地区：`zh` 按中国，`ar` 按埃及。
- 认三种扩展：
  - `-u-fw-`，如 `en-US-u-fw-mon`。
  - `-u-ca-iso8601`，周一起算。
  - `-u-rg-`，如 `en-US-u-rg-gbzzzz` 按英国。

本模块不向 `Intl.Locale#getWeekInfo` 询问。各浏览器对它的支持与数据版本不一，同一个 locale 会排出不同的月历。

## 月、季度与年

| 导出 | 说明 |
| --- | --- |
| `startOfMonth` / `endOfMonth` | 月初与月末 |
| `startOfQuarter` / `endOfQuarter` / `quarterOf` | 季初、季末与第几季度 |
| `startOfYear` / `endOfYear` | 年初与年末 |
| `fromIsoWeek(yearOfWeek, week, dayOfWeek?)` | ISO 周年第几周的星期几是哪一天，星期几缺省为 1 |
| `isoWeeksInYear(year)` | 一个 ISO 周年有 52 周还是 53 周 |
| `isLeapYear` / `daysInMonth` / `daysInYear` | 按年份与月份给出的公历常识 |

边界函数作用于 `PlainDateTime` 时只挪日期，保留时间部分。

## 数据里的日期值与分桶

报表、图表与列表拿到的日期常常是 ISO 字符串、毫秒数与 `Date` 混在一起，字符串还可能只写到年或月。下面三个函数把它们统一读成某个时区里的墙上时间：

```ts
import { bucketKey, wallClock } from "@xihan-ui/core/date";

bucketKey("2026-10-16", "quarter"); // '2026-Q4'
bucketKey(Date.UTC(2026, 9, 15, 20), "day", { timeZone: "Asia/Shanghai" }); // '2026-10-16'
wallClock("2026-10", "datetime"); // '2026-10-01T00:00:00.000'
```

| 导出 | 说明 |
| --- | --- |
| `wallClockParts(value, { timeZone? })` | 年、月、日、时、分、秒、毫秒各部分；字符串没写到的部分为 null |
| `wallClock(value, 'date' \| 'datetime', { timeZone? })` | 可以按字符串比较的墙上时间，没写到的部分取最小值 |
| `bucketKey(value, unit, { timeZone? })` | 分桶键：`2026`、`2026-Q4`、`2026-10`、`2026-W42`（ISO 周年与周）、`2026-10-16`、`2026-10-16T08`。按字符串排序即按时间排序 |
| `DATE_BUCKET_UNITS` | 全部分桶粒度，由粗到细 |

输入怎么解读：

- 不带偏移的字符串按写下的墙上时间取，与时区无关。
- 带 `Z` 或偏移（`+08`、`+0800`、`+08:00`）的字符串、毫秒数与 `Date` 都是时刻，换算到 `timeZone` 的墙上时间；不给时区时取运行环境所在的时区。
- `null`、`undefined`、`NaN` 与无效 `Date` 得到 null。

以下情况抛 `RangeError`：字符串不合法、毫秒数不是有限数、时区不认识、字符串没写到分桶所需的部分。其它类型的值抛 `TypeError`。

## 格式化

```ts
import { createDateFormatter, PlainDate } from "@xihan-ui/core/date";

const heading = createDateFormatter("zh-CN", { year: "numeric", month: "long" });
heading.format(PlainDate.from("2026-02-01")); // '2026年2月'
```

`createDateFormatter(locales, options)` 建一个可复用的格式化器：

- 提供 `format`、`formatToParts`、`formatRange`、`formatRangeToParts` 与 `resolvedOptions`。
- 参数同 [`Intl.DateTimeFormat`](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat)，但不含时区。
- 值对象上的 `toLocaleString(locales, options)` 做同样的事。

值本身不带时区，格式化按字段原样呈现，结果与运行环境所在的时区无关。

没有给任何日期或时间字段时：日期输出年月日，时间输出时分秒，日期时间两者都输出。

`Intl.DateTimeFormat` 的构造开销较大，同一组参数只构造一次。

## 与 Temporal 的差异

| 方面 | 本模块 | Temporal |
| --- | --- | --- |
| 精度 | 毫秒 | 纳秒 |
| 历法 | 只有 ISO 8601 推及历 | 支持多种历法 |
| 字符串解析 | Plain 值只认上文列出的扩展格式；Zoned 值严格校验偏移与时区 | 另收更多基本格式与注记组合 |
| 带时区的值 | 毫秒精度 `ZonedDateTime` | 纳秒精度 `Temporal.ZonedDateTime` |
| 时长 | 冻结的普通对象 | `Temporal.Duration` |
| 周与季度 | 另有按地区的周规则、季度与边界函数 | 无 |

## 大型项目建议

- **接口上分清两种值。**
  - 纯日期（生日、账期、截止日）传 `YYYY-MM-DD`。
  - 时刻传带 `Z` 或偏移的 ISO 串，或毫秒数。
  - 不要用时刻表示纯日期：存成 UTC 零点的生日，在西半球会显示成前一天。
- **统一「今天」的时区。** 多时区业务通常以用户在账户里设置的时区为准，而不是浏览器所在地。可以用全局配置的 `defaults` 给日期类组件统一设置 `timeZone`，见[组件级缺省](/runtime/config#组件级缺省)：

  ```ts
  const defaults = {
    "date-picker": { timeZone: "Asia/Shanghai" },
    "date-range-picker": { timeZone: "Asia/Shanghai" },
    "date-field": { timeZone: "Asia/Shanghai" },
  };
  ```

  组件之外计算日期的地方，同样把这个时区传给 `today()`、`fromDate()` 与 `bucketKey()`。
- **周首日跟着 locale 走，别写死。** 月历、按周汇总与 `startOfWeek` 都传同一个 locale，避免月历按周日起排、报表却按周一起算。
- **报表分桶在一处完成。** 后端返回的混合日期值先用 `bucketKey` 统一分桶，再交给图表或表格，避免各个组件各自解析。
- **复用格式化器。** 表格单元格里格式化日期时，在组件外建一次 `createDateFormatter`，不要在每次渲染时新建。

## 扩展与二次开发

- **自己的日期组件**可以直接建立在这些值类型上：用 `weeksInMonth`、`startOfWeek` 排月历，用 `getWeekInfo` 决定首列与周末样式，与内置组件得到同样的结果。
- **把业务规则封装成纯函数**，再传给组件的判定函数属性。例如工作日判定，节假日与调休上班日由后端下发：

  ```ts
  import { isWeekend, PlainDate } from "@xihan-ui/core/date";

  export function createRestDayRule(holidays: ReadonlySet<string>, workdays: ReadonlySet<string>) {
    return (iso: string): boolean => {
      if (workdays.has(iso))
        return false;
      return holidays.has(iso) || isWeekend(PlainDate.from(iso), "zh-CN");
    };
  }
  ```

- **将来换成原生 Temporal**：本模块的类型名、字段名与方法名都与 Temporal 对齐。替换时注意精度（毫秒与纳秒）和时长类型（普通对象与 `Temporal.Duration`）这两处差异。

## 常见问题

**`until` 的结果里出现 `NaN`？**

`until`、`since`、`compare` 的参数要求是值对象或字段对象，不接受字符串。在 TypeScript 里传字符串是类型错误；在纯 JavaScript 里会算出 `NaN`。先用 `PlainDate.from("…")` 转换。

**`PlainDate.from("2026-02-29")` 抛错，但 `from({ year: 2026, month: 2, day: 29 })` 却得到 28 日？**

字符串解析是严格的，非法日期直接拒绝；字段对象缺省按 `overflow: 'constrain'` 夹到合法值。想让字段对象也拒绝，传 `{ overflow: "reject" }`。

**同一个 `Date` 在不同时区读出的日期不一样？**

这是预期行为：`Date` 是时刻。用 `PlainDate.fromDate(date, timeZone)` 显式给出时区，结果就固定了。

**月历首列和别人看到的不一样？**

一周从星期几开始取决于 locale 里的地区部分。`zh` 与 `zh-CN` 从周一开始，`en-US` 从周日开始；需要固定时可以在 locale 后加 `-u-fw-mon`。

## 延伸阅读

- [国际化](/guide/i18n)：组件如何接收 `locale`、文案怎样回退
- [全局配置](/runtime/config)：`locale` 与组件级 `defaults`
- [日期选择器](/components/date-picker)：完整的部件结构与示例
- [MDN：Temporal](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Reference/Global_Objects/Temporal)
- [MDN：Intl.DateTimeFormat](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat)
- [维基百科：ISO 8601](https://zh.wikipedia.org/wiki/ISO_8601)
- [Unicode CLDR](https://cldr.unicode.org/)
