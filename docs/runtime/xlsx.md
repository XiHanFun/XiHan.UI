# 表格导出

`@xihan-ui/xlsx` 把表格写成 Excel 文件（.xlsx）。工作簿是普通对象：单元格带类型（文本、数字、日期、布尔），数字与日期带 Excel 格式代码，另有粗体、水平对齐、合并单元格、列宽与冻结窗格。按 OOXML 的最小部件拼出 XML，再自己打成 zip，不依赖任何第三方库。

```ts
import { writeXlsx, xlsxBlob } from "@xihan-ui/xlsx";

const bytes = await writeXlsx({
  sheets: [
    {
      name: "销售",
      rows: [
        [
          { type: "text", value: "区域", bold: true },
          { type: "text", value: "日期", bold: true },
          { type: "text", value: "金额", bold: true, align: "right" },
        ],
        [
          { type: "text", value: "东区" },
          { type: "date", value: { year: 2026, month: 10, day: 16 } },
          { type: "number", value: 1234.5, format: "#,##0.00" },
        ],
        [
          { type: "text", value: "合计", bold: true },
          null,
          { type: "number", value: 1234.5, format: "#,##0.00", bold: true },
        ],
      ],
      merges: [{ row: 2, column: 0, rowSpan: 1, columnSpan: 2 }],
      columnWidths: [12, 14, 16],
      frozen: { rows: 1, columns: 0 },
    },
  ],
});

const blob = xlsxBlob(bytes); // 交给下载链接或上传接口
```

打开后第一行冻结；B2 是能按日期筛选的 `2026-10-16`，C 列是能求和的数字；「合计」横跨 A3:B3。

## 概念

### 解决什么问题

中后台几乎每张列表都有「导出 Excel」。导出的文件要能接着用：金额能求和、日期能筛选、表头冻结、分组表头合并好，而不是一堆看起来像数字的文本。

常见做法各有代价：导出 CSV 没有类型与格式，也没有合并单元格与多张工作表，Excel 打开不带 BOM 的 UTF-8 CSV 时中文还可能乱码；引入完整的表格库能读能写，但体积大，大多数导出场景只用得到其中写出的一小部分。

这个包只做写出这一件事：工作簿是普通对象，单元格自带类型，写出时按 [Office Open XML](https://zh.wikipedia.org/wiki/Office_Open_XML) 的最小部件拼出 XML，再打成 [ZIP](https://zh.wikipedia.org/wiki/ZIP%E6%A0%BC%E5%BC%8F)。

### 取舍

| 方案 | 代价 | 适合 |
| --- | --- | --- |
| CSV | 没有类型、格式、合并、多表；编码与分隔符要和打开它的软件对上 | 给程序读的原始数据交换 |
| 本包 | 只写不读；没有公式、图表、图片、条件格式、边框与底色；整份文件在内存里生成 | 列表、报表导出：带类型的数据加少量版式 |
| 服务端生成 | 要部署与维护服务；大文件要排队与存储 | 超大数据量、需要模板与复杂版式、需要读入 Excel |

**何时用**：把页面上的表格、报表结果导出成能直接在 Excel 里继续计算的文件。

**何时别用**：要读入用户上传的 Excel；要生成带公式、图表、图片或复杂样式的报表；数据量大到在浏览器里生成会卡住页面（见[大型项目建议](#大型项目建议)）。

### 设计约束

- **只写不读。** 不解析已有文件，不做公式、图表、图片与条件格式；需要这些时把数据交给后端处理。
- **单元格带类型。** 数字与日期以数值写入并附格式代码，打开后可以照常排序、求和与按日期筛选，不会变成文本。
- **非法输入立即报错。** 非有限数、不存在或超出 1900–9999 年的日期、超长文本、非法表名与重叠的合并区一律抛 `XlsxError`，只带错误码与位置，不静默修正。
- **结果可复现。** zip 里的时间戳固定，不压缩时同一输入得到的字节完全相同。

## 安装

它不随适配器安装，需要时单独安装：

```bash
pnpm add @xihan-ui/xlsx
```

零运行时依赖，import 无副作用，不碰 DOM，浏览器、Web Worker 与 Node.js 里都能运行；缺省的 deflate 压缩对运行环境的要求见[写出与下载](#写出与下载)。

| 导出 | 作用 |
| --- | --- |
| `writeXlsx(workbook, options?)` | 把工作簿写成 xlsx 字节，返回 `Promise<Uint8Array>` |
| `xlsxBlob(bytes)` | 把字节包成 `Blob`，类型是 `XLSX_MIME` |
| `XLSX_MIME` | `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet` |
| `sheetName(text, fallback?)` | 把任意文本整理成合法的表名 |
| `formatCode(spec)` | 把格式说明换成 Excel 格式代码 |
| `headerRows(tree, options?)` | 把多级表头树展开成单元格与合并区 |
| `writeZip(entries, options?)` | 把任意条目打成 zip |
| `XlsxError` | 写出时抛出的错误类 |

类型：`XlsxWorkbook`、`XlsxSheet`、`XlsxRow`、`XlsxCell`（`XlsxTextCell`、`XlsxNumberCell`、`XlsxDateCell`、`XlsxBooleanCell`）、`XlsxCellStyle`、`XlsxAlign`、`XlsxDateTime`、`XlsxMerge`、`XlsxFrozen`、`XlsxWriteOptions`、`XlsxFormatSpec`、`XlsxFormatRounding`、`XlsxHeaderNode`、`XlsxHeaderOptions`、`XlsxHeaderLayout`、`XlsxErrorCode`、`ZipEntry`、`ZipOptions`、`ZipCompression`。

## 写出流程

<RuntimeXlsxPipelineDiagram caption="宿主把数据映射成工作簿模型，writeXlsx 检查后拼出 OOXML 部件并打成 zip，得到的字节在浏览器里包成 Blob，在 Node.js 里直接写文件" />

宿主只负责第一步：把记录映射成行与单元格。之后的检查、XML、样式表与打包都在 `writeXlsx` 里完成。

## 工作簿与工作表

| 成员 | 说明 |
| --- | --- |
| `sheets` | 工作表数组，至少一张，按顺序成为文件里的各张表 |
| `sheet.name` | 表名，见下文 |
| `sheet.rows` | 行数组，下标即行号；每行是单元格数组，下标即列号，`null`、`undefined` 与数组空位是空格子；全空的行不写进文件 |
| `sheet.merges` | 合并区 `{ row, column, rowSpan, columnSpan }`，见[合并单元格](#合并单元格) |
| `sheet.columnWidths` | 列宽，见[列宽与冻结窗格](#列宽与冻结窗格) |
| `sheet.frozen` | 冻结窗格 `{ rows, columns }` |

表名的规则：1 至 31 个字符，不含 `[ ] : * ? / \`，不以 `'` 开头或结尾，工作簿内不区分大小写地唯一。名字来自用户输入或数据时，先用 `sheetName(text, fallback = "Sheet1")` 整理：不允许的字符换成空格，去掉首尾的 `'` 与空白，截到 31 个字符，整理完为空时用 `fallback`。

```ts
sheetName("2026/10 销售[东区]"); // "2026 10 销售 东区"
sheetName("'quoted'"); // "quoted"
sheetName("::"); // "Sheet1"
sheetName("::", "数据"); // "数据"
```

`sheetName` 不保证唯一，几张表的名字可能整理成同一个，重名时自己加后缀。

## 单元格

| `type` | `value` | `format` |
| --- | --- | --- |
| `text` | 字符串，最长 32767 个字符 | — |
| `number` | 有限数（不能是 `NaN`、`Infinity`） | Excel 数字格式代码，如 `#,##0.00`、`0.0%`、`"¥"#,##0.00`；缺省或写 `General` 时是常规格式 |
| `date` | 不带时区的墙上时间 `XlsxDateTime`，1900-01-01 至 9999-12-31 | Excel 日期格式代码；缺省时带时刻用 `yyyy-mm-dd hh:mm:ss`，不带用 `yyyy-mm-dd` |
| `boolean` | `true` / `false` | — |

四种单元格都可以带样式 `XlsxCellStyle`：

| 样式 | 取值 | 写进文件的 |
| --- | --- | --- |
| `bold` | 布尔 | 粗体字（缺省字体是 Calibri 11） |
| `align` | `left`、`center`、`right` | 水平对齐，同时垂直居中 |

### 文本

文本写成单元格里的内联字符串，空格与换行符原样写入。XML 不允许的字符（换行、回车、制表以外的控制字符，孤立的代理项）与文本里字面的 `_xHHHH_` 按 OOXML 的约定转义，Excel 打开后显示的仍是原文。

数字形式的编号（身份证号、银行卡号、以 0 开头的工号）写成 `text`：写成 `number` 会丢掉前导 0，超过 15 位的长数字 Excel 也存不准。

### 数字

数字按 JS 的数字文本写入（`0.1 + 0.2` 写成 `0.30000000000000004`，`1e21` 写成 `1e+21`），显示由 `format` 决定。要精确的十进制结果，先用[受限表达式](./expression)或 `formatValue` 算好再写，见[格式说明换成格式代码](#格式说明换成格式代码)。

### 日期

日期是不带时区的墙上时间：

```ts
interface XlsxDateTime {
  year: number; // 1900–9999
  month: number; // 1–12
  day: number; // 1–31，须是这个月存在的日子
  hour?: number; // 0–23
  minute?: number; // 0–59
  second?: number; // 0–59
  millisecond?: number; // 0–999
}
```

写出时按 Excel 的 1900 日期系统换成序列值：整数部分是天数，小数部分是一天里的时刻。Excel 把 1900 年当成闰年，1900-03-01 之前的序列值按它的计数减一，两边显示一致；它多出来的 1900-02-29 不是真实日期，这里判为非法。

| 墙上时间 | 序列值 |
| --- | --- |
| 1900-01-01 12:00 | `1.5` |
| 1900-02-28 | `59` |
| 1900-03-01 | `61` |
| 2026-10-16 | `46311` |
| 2026-10-16 08:30 | `46311.354166…` |

时间戳、`Date` 或带时区的文本，先按用户所在的时区换成墙上时间再写：Excel 的日期没有时区，同一个时刻在不同时区导出会是不同的日子。

## 样式

一次写出里，用到的格式代码各登记一次（编号从 164 起），`(格式, 粗体, 对齐)` 相同的单元格共用一个样式，文件里的样式表不会随行数增长。可用的版式就是上面的格式代码、粗体与水平对齐；边框、底色、字号、换行与字体不提供。

## 列宽与冻结窗格

- **列宽** `columnWidths`：下标即列号，单位是缺省字体下的字符数（Excel 缺省列宽约 8.43）。只写有限的正数，超过 255 的按 255 写；`null`、空位、0、负数与 `NaN` 跳过，用缺省宽度。
- **冻结窗格** `frozen: { rows, columns }`：顶部冻结的行数与左侧冻结的列数。小数向下取整，负数当 0，两个都是 0 时不冻结；滚动区从第 `rows + 1` 行、第 `columns + 1` 列开始。

```ts
const sheet = {
  name: "订单",
  rows,
  columnWidths: [16, 12, null, 14], // 第三列用缺省宽度
  frozen: { rows: 1, columns: 1 }, // 冻结表头与第一列，滚动区从 B2 开始
};
```

## 合并单元格

合并区 `{ row, column, rowSpan, columnSpan }` 的行列从 0 起：

- 四个数都是整数，`row`、`column` 不小于 0，两个跨度不小于 1，至少合并两格；
- 同一张表里的合并区彼此不重叠。

不满足时抛 `invalid-merge`。合并区的内容写在左上角那一格，其余位置留 `null`。

## 多张工作表

`sheets` 里的每一项是一张表，各自有行、合并区、列宽与冻结窗格，样式表全工作簿共用：

```ts
import { sheetName, writeXlsx } from "@xihan-ui/xlsx";

const bytes = await writeXlsx({
  sheets: regions.map(region => ({
    name: sheetName(region.name, `区域${region.id}`),
    rows: [
      [{ type: "text", value: "单号", bold: true }, { type: "text", value: "金额", bold: true, align: "right" }],
      ...region.orders.map(order => [
        { type: "text", value: order.no },
        { type: "number", value: order.amount, format: "#,##0.00" },
      ]),
    ],
    frozen: { rows: 1, columns: 0 },
  })),
});
```

## 格式说明换成格式代码

报表与设计器里的格式说明用[受限表达式](./expression#格式化)的 `formatValue` 规格保存。`formatCode(spec)` 把同形的格式说明（`XlsxFormatSpec`）换成 Excel 格式代码，交给数字与日期单元格的 `format`；Excel 表达不了时返回 `null`，此时用 `formatValue` 的结果写成文本单元格。

| 格式说明 | 格式代码 |
| --- | --- |
| `{ kind: "number", decimals: 2, grouping: true }` | `#,##0.00` |
| `{ kind: "number", decimals: 0 }` | `0` |
| `{ kind: "number", minDecimals: 1, maxDecimals: 3 }` | `0.0##`：必显位加可省位，末尾的 0 省去，整数也不会多出小数点 |
| `{ kind: "number", maxDecimals: 2 }` | `0.00`：`minDecimals` 为 0 或没给时按 `maxDecimals` 写成固定位数，因为 Excel 省掉全部可省位会留下小数点 |
| `{ kind: "number" }` | `General` |
| `{ kind: "number", grouping: true }` | `null`：不舍入又要千分位，Excel 写不出 |
| `{ kind: "percent", decimals: 1 }` | `0.0%` |
| `{ kind: "percent" }` | `null`：不舍入的百分比 |
| `{ kind: "date", pattern: "yyyy-MM-dd" }` | `yyyy-mm-dd` |
| `{ kind: "date", pattern: "yyyy年M月d日 HH:mm" }` | `yyyy"年"m"月"d"日 "hh:mm` |
| `{ kind: "date", pattern: "yyyy-MM-dd HH:mm:ss.SSS" }` | `yyyy-mm-dd hh:mm:ss.000` |
| `{ kind: "date", pattern: "'第'd'天'" }` | `"第"d"天"` |
| `{ kind: "date", pattern: "yyyy-mm" }` | `null`：`mm` 在这里是分钟，Excel 会读成月份 |
| `{ kind: "date", pattern: "HH:MM" }` | `null`：`MM` 在这里是月份，Excel 会读成分钟 |
| `{ kind: "rmb-upper" }` | `null` |
| `{ kind: "numeral", style: "cn-upper" }` | `null`：罗马数字与中文数字都写成文本 |

- **日期占位符**：`yyyy`、`yy`、`dd`、`mm`、`ss`、`d`、`m`、`s` 照写，`MM → mm`、`M → m`、`HH → hh`、`H → h`、`SSS → 000`；单引号括起的内容原样，`''` 是一个单引号。`-`、`/`、`:`、空格与逗号直接写，其余字面文本加双引号。
- **分钟与月份**：Excel 的 `m` / `mm` 只有紧挨 `h` / `hh` 之后，或紧挨 `ss` 之前才是分钟，其余位置都当成月份。分钟或月份落在会被读错的位置时返回 `null`。
- **毫秒**：只认紧跟在 `ss.` 之后的 `SSS`，其余位置返回 `null`。
- **舍入**：Excel 显示时一律四舍五入，不认 `rounding`，格式代码与 `rounding` 无关。`rounding` 不是 `half-up` 时，先用十进制运算把值舍入到要显示的位数，再写成数字单元格加格式代码，不要直接写原始值：

```ts
import type { FormatSpec } from "@xihan-ui/expression";
import { formatValue } from "@xihan-ui/expression";
import { formatCode } from "@xihan-ui/xlsx";

const spec: FormatSpec = { kind: "number", decimals: 2, rounding: "half-even" };
const cell = {
  type: "number",
  value: Number(formatValue(2.665, spec)), // 2.66；直接写 2.665 会按 Excel 的四舍五入显示
  format: formatCode(spec) ?? undefined, // "0.00"
} as const;
```

带千分位或百分比时，`formatValue` 的结果带分隔符或 `%`，不能直接 `Number()`，先去掉再换算，或者直接写成文本单元格。

`XlsxFormatSpec` 与 `formatValue` 的 `FormatSpec` 同形，包里的测试做了双向赋值检查，同一份格式说明可以直接交给两边。

## 多级表头

分组列头、交叉表的行列表头写成表头树，`headerRows(tree, { axis? })` 展开成单元格与合并区：

<RuntimeXlsxHeaderDiagram caption="有下级的标签横跨全部下级叶子，没有下级的标签向内占满余下的层，横跨或纵占超过一格的标签各产出一个合并区" />

```ts
import type { XlsxCell } from "@xihan-ui/xlsx";
import { headerRows } from "@xihan-ui/xlsx";

function bold(value: string): XlsxCell {
  return { type: "text", value, bold: true };
}

const header = headerRows([
  { cell: bold("区域") },
  { cell: bold("2026 年"), children: [{ cell: bold("一季度") }, { cell: bold("二季度") }] },
]);
// header.rows：[[区域, 2026 年, null], [null, 一季度, 二季度]]
// header.merges：[{ row: 0, column: 0, rowSpan: 2, columnSpan: 1 }, { row: 0, column: 1, rowSpan: 1, columnSpan: 2 }]
// header.depth：2，header.breadth：3
```

表头节点 `XlsxHeaderNode`：

| 成员 | 说明 |
| --- | --- |
| `cell` | 标签单元格；`null` 或不写时这一格留空、不合并 |
| `children` | 下级节点 |
| `span` | 有下级的节点纵向占几层，正整数，缺省 1。没有下级的节点不按它摆放，一律纵向占满到最内层；但它的 `span` 照样校验，也计入表头总层数（叶子写 `span: 3` 会让整个表头至少 3 层） |

- 叶子按深度优先的次序各占一列；有下级的节点横跨全部下级叶子，小计、合计这类没有下级的标签向内合并。
- `axis: "row"` 时转成行表头：层从左到右、叶子自上而下；缺省 `column`。
- 结果 `XlsxHeaderLayout` 的行列从 0 起，`depth` 是层数、`breadth` 是叶子数，合并区按行、列排序。
- `span` 不是正整数时抛 `invalid-header`，`params` 带节点路径（各层下标）与 `span`。

展开结果从第 0 行开始。表头上面还有标题行时，由调用方给合并区加上偏移：

```ts
const title: XlsxCell = { type: "text", value: "销售汇总", bold: true, align: "center" };

const sheet = {
  name: "汇总",
  rows: [[title], ...header.rows, ...body],
  merges: [
    { row: 0, column: 0, rowSpan: 1, columnSpan: header.breadth }, // 标题横跨整个表头
    ...header.merges.map(merge => ({ ...merge, row: merge.row + 1 })),
  ],
  frozen: { rows: 1 + header.depth, columns: 1 },
};
```

## 写出与下载

`writeXlsx(workbook, { compression? })` 返回 `Promise<Uint8Array>`：

| 选项 | 说明 | 缺省 |
| --- | --- | --- |
| `compression` | `deflate` 用运行环境自带的 `CompressionStream('deflate-raw')` 压缩，某个条目压缩后不比原文小就按原文存放；`store` 不压缩 | `deflate` |

- 运行环境没有 `CompressionStream` 时抛 `compression-unavailable`，不静默改为不压缩，此时显式传 `store`。
- Node.js 在 20.12 与 21.2 之前有 `CompressionStream`，但不认 `deflate-raw`，构造时抛 `TypeError`（不是 `XlsxError`）；这些版本里传 `store`。
- 文件只含最小部件：内容类型、关系、工作簿、样式表与各工作表；文本用内联字符串，不写共享字符串表。
- zip 里的时间戳固定为 1980-01-01，`store` 方式下同一输入得到的字节完全相同，可以拿来做快照测试。

在浏览器里下载：

```ts
import { writeXlsx, xlsxBlob } from "@xihan-ui/xlsx";

function download(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url));
}

download(xlsxBlob(await writeXlsx(workbook)), "订单.xlsx");
```

在 Node.js 里写文件：

```ts
import { writeFile } from "node:fs/promises";
import { writeXlsx } from "@xihan-ui/xlsx";

await writeFile("订单.xlsx", await writeXlsx(workbook));
```

作为接口响应返回时，`Content-Type` 写 `XLSX_MIME`，文件名放进 `Content-Disposition`。

## 错误

写出时的错误都是 `XlsxError`：`name` 是 `"XlsxError"`，`message` 与 `code` 都是错误码，定位放在 `params` 里，不带文案。界面按错误码与参数自己组织提示语。

| 错误码 | 原因 | `params` |
| --- | --- | --- |
| `empty-workbook` | 没有工作表 | `{}` |
| `invalid-sheet-name` | 表名不合法 | `{ sheet: 表的下标, name }` |
| `duplicate-sheet-name` | 表名与前面的表重复（不区分大小写） | `{ sheet: 表的下标, name }` |
| `invalid-merge` | 合并区不是整数、行列为负、跨度小于 1、只有一格，或与前面的合并区重叠 | `{ sheet: 表名, merge: 合并区下标 }` |
| `invalid-cell` | 单元格的类型不认识，或值不合法：非有限数、不存在的日期、超长文本、值的类型与 `type` 不符 | `{ sheet: 表的下标, row, column }`，行列从 0 起 |
| `invalid-header` | 表头树节点的 `span` 不是正整数 | `{ path, span }` |
| `compression-unavailable` | 运行环境没有 `CompressionStream` | `{}` |
| `archive-too-large` | 条目数超过 65535、总大小超过 4 GiB 或某个条目名超过 65535 字节 | `{ entries, size }` |

```ts
import { writeXlsx, XlsxError } from "@xihan-ui/xlsx";

try {
  await writeXlsx(workbook);
}
catch (error) {
  if (error instanceof XlsxError && error.code === "invalid-cell")
    console.warn(`第 ${Number(error.params.row) + 1} 行第 ${Number(error.params.column) + 1} 列的值不合法`);
  else
    throw error;
}
```

表名与合并区在写任何单元格之前先查一遍；单元格在写出时逐个检查，遇到第一个不合法的就抛出。

## 大型项目建议

- **数据量大时放进 Web Worker。** 整个文件在内存里生成：每张表先拼成 XML 文本，再压缩、拼成一整块字节，期间会占住所在的线程。几万行以上的导出放进 Worker，工作簿是普通对象，可以直接 `postMessage` 过去，结果的字节用转移的方式传回：

  ```ts
  // export.worker.ts
  import type { XlsxWorkbook } from "@xihan-ui/xlsx";
  import { writeXlsx } from "@xihan-ui/xlsx";

  globalThis.addEventListener("message", async (event: MessageEvent<XlsxWorkbook>) => {
    const bytes = await writeXlsx(event.data);
    globalThis.postMessage(bytes, { transfer: [bytes.buffer] });
  });
  ```

- **行列上限要自己守。** Excel 单张表最多 1048576 行、16384 列，`writeXlsx` 不检查这两个上限，超出了照样写出。数据可能超出时按行数拆成多张表或多个文件，或者改由服务端导出。
- **和屏幕上显示的一致。** 列表上的金额、日期用格式说明显示时，导出用同一份格式说明经 `formatCode` 换成格式代码；非四舍五入的舍入先算好再写。
- **编号写成文本。** 身份证号、订单号这类数字形式的编号一律 `text`。
- **时区在导出前定好。** 日期统一按用户的时区换成墙上时间；服务端导出时用请求带上的时区，而不是服务器的时区。
- **表名来自数据时统一过 `sheetName`**，再自己处理重名。
- **服务端复核。** 导出只是展示数据，不要把导出文件当作审计依据；需要留存的报表由服务端用同一个包（Node.js 里可用）生成并存档。

更多大型项目的组织方式见[大型项目](/practice/large-project)。

## 扩展与二次开发

### 包一层自己的导出函数

页面上的列定义通常已经有表头、宽度与取值，包一层把它映射成工作簿，各页面只传列与数据：

```ts
import type { XlsxCell, XlsxDateTime, XlsxWorkbook } from "@xihan-ui/xlsx";
import { sheetName } from "@xihan-ui/xlsx";

export interface ExportColumn<T> {
  header: string;
  width?: number;
  cell: (record: T) => XlsxCell | null;
}

export function dateOf(text: string): XlsxDateTime {
  const [year, month, day] = text.split("-").map(Number);
  return { year, month, day };
}

export function tableToWorkbook<T>(name: string, columns: readonly ExportColumn<T>[], records: readonly T[]): XlsxWorkbook {
  return {
    sheets: [{
      name: sheetName(name),
      rows: [
        columns.map((column): XlsxCell => ({ type: "text", value: column.header, bold: true })),
        ...records.map(record => columns.map(column => column.cell(record))),
      ],
      columnWidths: columns.map(column => column.width),
      frozen: { rows: 1, columns: 0 },
    }],
  };
}

const workbook = tableToWorkbook("订单/十月", [
  { header: "单号", width: 16, cell: order => ({ type: "text", value: order.no }) },
  { header: "下单日期", width: 12, cell: order => ({ type: "date", value: dateOf(order.date) }) },
  { header: "金额", width: 14, cell: order => ({ type: "number", value: order.amount, format: "#,##0.00" }) },
], orders);
// 表名整理成「订单 十月」，第一行粗体并冻结，日期与金额都是数值
```

### 单独用 zip 打包

`writeZip(entries, { compression? })` 同样公开，可以把任意条目打成 zip，例如把几份 xlsx 和一份说明打成一个包下载：

```ts
import { writeXlsx, writeZip } from "@xihan-ui/xlsx";

const archive = await writeZip([
  { name: "华东.xlsx", data: await writeXlsx(east) },
  { name: "华北.xlsx", data: await writeXlsx(north) },
  { name: "说明.txt", data: new TextEncoder().encode("十月订单") },
]);
download(new Blob([archive], { type: "application/zip" }), "十月订单.zip");
```

- 条目 `ZipEntry` 是 `{ name, data }`，`name` 可以带目录（`a/b.txt`），按 UTF-8 记录，`data` 是 `Uint8Array`。
- 压缩方式与 `writeXlsx` 相同；时间戳固定为 1980-01-01。
- 不写 ZIP64：条目数不超过 65535，单个条目与整个包都须小于 4 GiB，否则抛 `archive-too-large`。

### 版式不够用时

边框、底色、换行、公式与图片不在这个包里。需要时把数据交给服务端的完整表格库生成；不要直接改写 `writeXlsx` 产出的 XML，样式编号与部件关系都是按当前写法算好的。

## 常见问题

::: details 打开文件后金额是文本、不能求和？
写成了 `text`。金额用 `number` 加 `format`，显示格式交给格式代码，不要先格式化成字符串再写。
:::

::: details 日期显示成五位数字？
日期写成了 `number`。用 `date` 单元格，或给数字单元格写日期格式代码。
:::

::: details 报 `invalid-cell`，怎么找到是哪一格？
`params` 里有表的下标与从 0 起的行列号：第 `row + 1` 行、第 `column + 1` 列。常见原因是 `NaN`、`Infinity`、2 月 30 日这类不存在的日期，或超过 32767 个字符的文本。
:::

::: details 格式代码写了千分位，`formatCode` 却返回 `null`？
格式说明没有给小数位（不舍入），Excel 的格式代码写不出「不舍入但带千分位」。给 `decimals` 或 `maxDecimals`，或用 `formatValue` 的结果写成文本。
:::

::: details 在 Node.js 里报 `TypeError`，说 `deflate-raw` 不是合法的格式？
运行环境的 `CompressionStream` 还不认 `deflate-raw`。升级 Node.js，或传 `compression: "store"`。
:::

::: details 同样的数据，两次导出的文件字节不同？
用 `deflate` 时压缩结果取决于运行环境的实现。需要逐字节一致（如快照测试）时用 `store`。
:::

## 状态

这个包在[版本政策](/guide/versioning#实验)里属于实验级：报表设计器接入期间，单元格样式（边框、底色、换行等）可能按需补充，破坏性变更可以出现在 minor 中，并在[更新日志](/changelog)中逐条列出。

## 延伸阅读

- [Office Open XML](https://zh.wikipedia.org/wiki/Office_Open_XML)：xlsx 所属的文件格式标准。
- [ZIP 格式](https://zh.wikipedia.org/wiki/ZIP%E6%A0%BC%E5%BC%8F)：xlsx 外层的压缩包格式。
- [CompressionStream](https://developer.mozilla.org/zh-CN/docs/Web/API/CompressionStream) 与 [Blob](https://developer.mozilla.org/zh-CN/docs/Web/API/Blob)：压缩与生成文件用到的浏览器接口。
- [受限表达式](./expression)、[SVG 导出](./svg-export)、[富文本模型](./rich-text)。
