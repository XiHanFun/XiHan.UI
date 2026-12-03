# 图标集

`@xihan-ui/icons` 是一套结构化的图标数据，加一条把任意 SVG 目录转成同样数据的构建期管线。图标由 `XhIcon` 绘制，三端与不用框架的场景消费同一份数据。

## 概念

每枚图标是一条 `IconRecord`：名字、`viewBox`、根上的呈现属性与若干节点，节点带标签与属性。它不是 SVG 字符串，也不是图标字体：

```ts
import { ArrowDownIcon } from "@xihan-ui/icons";

// {
//   name: "arrow-down",
//   viewBox: "0 0 24 24",
//   attrs: { "fill": "none", "stroke": "currentColor", "stroke-width": "2", … },
//   nodes: [{ tag: "path", attrs: { d: "M12 4V20" } }, { tag: "path", attrs: { d: "M6 14L12 20L18 14" } }],
// }
```

渲染端逐节点创建元素，运行期不经任何解析，因此不存在把外来字符串写入 `innerHTML` 的路径。每枚图标是模块里一个独立的 `export const`：打包器逐枚判定有没有被引用，只引用一枚就只承担一枚的体积，集合多大都不影响产物。

<IconsPipelineDiagram caption="SVG 只在构建期被解析一次，转成可摇树的 IconRecord 模块；运行期 XhIcon 按记录逐节点建元素" />

| 做法 | 好处 | 代价 |
| --- | --- | --- |
| 结构化记录 + `XhIcon`（本库） | 可摇树、无 `innerHTML`、尺寸粗细语气随令牌 | 第三方图标要先过一次转换 |
| 内联 SVG 字符串 | 拿来就用 | 要写进 `innerHTML`，外来字符串是注入面；样式难统一 |
| 图标字体 | 一个文件全带上 | 用不到的也下载；只能单色；读屏会读出私有区字符 |
| `<img src="*.svg">` | 简单 | 不能随 `currentColor` 变色，不能随主题变粗细 |

首方集覆盖中后台界面的常用语义，逐枚绘制、统一 24 网格与 2 粗描边：方向与布局、文件与文档、文本编辑、媒体与设备、通信、状态与安全、数据与图表、系统与账户、商业场景，以及设计器画布与表格的编辑命令（对象对齐与等距分布、层级、网格与吸附、表格的行列增删与单元格合并拆分）。

它不打算成为穷尽的图标库。图标审美与授权属于使用者：用 Lucide、Tabler、Bootstrap Icons 或自绘的图标集，把 SVG 目录交给下文的转换器即可，第三方图标集的许可证照它自己的条款。

## 快速开始

::: code-group

```vue [Vue]
<script setup lang="ts">
import { CheckIcon } from "@xihan-ui/icons";
import { XhIcon } from "@xihan-ui/vue";
</script>

<template>
  <XhIcon :icon="CheckIcon" />
</template>
```

```tsx [React]
import { CheckIcon } from "@xihan-ui/icons";
import { XhIcon } from "@xihan-ui/react";

export function Done() {
  return <XhIcon icon={CheckIcon} />;
}
```

```html [Web Components]
<xh-icon id="done"></xh-icon>

<script type="module">
  import { CheckIcon } from "@xihan-ui/icons";

  // 记录是对象，只能经 property 赋值
  document.getElementById("done").icon = CheckIcon;
</script>
```

:::

`icon` 收的是记录本身而不是名字：按名字查表就必须把全表静态引入，摇树随之失效。库里没有运行期的图标注册表。

## XhIcon 的属性

| 属性 | 取值 | 缺省 | 说明 |
| --- | --- | --- | --- |
| `icon` | `IconRecord` | — | 要绘制的图标 |
| `label` | 字符串 | — | 可及名。非空白时输出 `role="img"` 与 `aria-label`；缺席或全空白时输出 `aria-hidden="true"`，按装饰处理 |
| `size` | `text` / `sm` / `md` / `lg` / `xl` / `2xl` / `3xl` / `4xl` | `md` | 直径档，逐档对应 `--xh-glyph-size-*`；`text` 跟随相邻文字的字号 |
| `weight` | `light` / `regular` / `bold` | `regular` | 描边粗细，皮肤用 CSS 的 `stroke-width` 覆盖记录里的呈现属性 |
| `tone` | `brand` / `neutral` / `success` / `warning` / `danger` / `info` | — | 颜色；加了底框时同时决定框的配色 |
| `frame` | `solid` / `subtle` / `outline` / `ghost` | — | 底框：定直径的圆底座，只是外观，不改变可及名 |
| `rotate` | `90` / `180` / `270` | — | 四分之一圈的整数倍 |
| `flip` | `horizontal` / `vertical` / `both` | — | 翻转轴；与旋转同时给时叠加 |

部件只有两个：`root` 是 `<svg>`，`glyph` 是里面的 `<g>`，图元铺在 `glyph` 里。

一枚图标要么是装饰，要么是页面上唯一表达这条信息的元素。放在有文字的按钮里的图标是装饰，不写 `label`；只有图标的按钮由按钮自己带可及名（写在按钮的 `aria-label` 上），图标照样不写 `label`，否则读屏会把名字读两遍。

Web Components 侧作者可以只写 `<xh-icon>`，元素生成 `<svg>` 与 `glyph`；也可以在 `<svg data-xh-part="root">` 里直接手写图形，元素只把命名与档位写到 `root` 上，不改作者的节点：

```html
<xh-icon size="lg" label="完成">
  <svg data-xh-part="root" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
    <path d="M4 12.5L9.5 18L20 6" />
  </svg>
</xh-icon>
```

## 组件自带的兜底字形

作者未向部件写入内容时，皮肤会绘制一个默认字形：多选框的勾、下拉框的箭头、清空按钮的叉、表头的排序方向、树的展开把手、数字框的加减号。这些图形不是字符，而是图标包中对应的 SVG：令牌 `--xh-glyph-mark-*` 的取值是 `url("data:image/svg+xml,…")`，皮肤把它用作 `mask-image`、以 `currentColor` 着色，因此随语气、悬停、禁用自动变色，与使用 `<XhIcon>` 绘制的结果一致。

令牌清单与各自的用途见设计册的[兜底字形](../design/icons#兜底字形)。

### 替换方式

通道一：修改令牌。全局修改写在 `:root` 上，只改一块区域就写在该区域的容器上：它是普通的自定义属性，随 DOM 继承。取值是任意一张 SVG 的 `url()`，着色同样使用 `currentColor`：

```css
:root {
  --xh-glyph-mark-check: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E…%3C/svg%3E");
}

/* 只有这张表里的排序箭头换成实心三角 */
.report-table {
  --xh-glyph-mark-sort-asc: url("/icons/caret-up.svg");
  --xh-glyph-mark-sort-desc: url("/icons/caret-down.svg");
}
```

遮罩只读取图形的不透明度，颜色由部件的 `color` 决定，因此 SVG 中的 `fill` / `stroke` 取值不影响结果。

通道二：自行放置节点。向该部件写入内容后，皮肤规则不再命中，它带有 `:empty` 守卫：

```vue
<XhSelectItemIndicator>
  <XhIcon :icon="CheckIcon" />
</XhSelectItemIndicator>
```

```html
<span data-xh-part="item-indicator"><svg data-xh-part="root">…</svg></span>
```

`:empty` 对空白文本同样敏感：HTML 中要写成 `<span data-xh-part="item-indicator"></span>`，标签之间不留换行。

有几处部件本身已有其他内容，`:empty` 恒不命中，只能使用通道一：checkbox-group 与 transfer 的全选格、field 与 fieldset 的必填星号。

json-viewer 键名后的冒号不在这一族中：它是 JSON 数据格式的语法字符，不是视觉标记。Kbd 的 `⌘` `⇧` 键名由 JS 渲染为文本，使用它自己的 `translations`。

## 把任意 SVG 目录转成图标集

包里带一个 `xihan-icons` 命令：

```bash
npx xihan-icons ./node_modules/lucide-static/icons --out src/icons.mjs --dts
```

产出一份运行期模块，每枚图标一个顶层 `export const`，可摇树；`--dts` 一并产出类型声明。之后照常使用：

```ts
import { ArrowDownIcon } from "./icons.mjs";
```

命令行参数：

| 参数 | 说明 |
| --- | --- |
| `<svg 目录>` | 必填。扫描该目录下的 `*.svg`，不递归，按文件名排序处理 |
| `--out <文件>` | 产物路径，默认 `icons.mjs`；所在目录不存在时自动创建。扩展名写 `.mjs` 或 `.js` |
| `--dts` | 一并产出同名 `.d.mts`（`icons.mjs` → `icons.d.mts`） |
| `--quiet` | 跳过的图标只列前 5 条 |

运行结果：

- 至少转成一枚时写产物，打印「N 枚 → 路径」，跳过的逐条打印文件名与原因，退出码 0。
- 一枚都没转成时不写任何文件，打印前 5 条原因，退出码 1。

::: warning `--dts` 产物需要一个类型文件
生成的 `.d.mts` 从同目录的 `./types.mjs` 引入 `IconRecord` 等类型，命令本身不写这个文件。在产物旁边补一份 `types.d.mts`，从包里转出这几个类型：

```ts
// src/types.d.mts
export type { IconNode, IconRecord, IconTag } from "@xihan-ui/icons";
```

生成物首行的注释写的是本包自己的构建来源，不代表你的目录；它只是「勿手改」的标记，重新生成时整份覆盖。
:::

### 在构建脚本里调用

需要接进自己的构建流程（改名规则、只取部分图标、自己写产物）时用 `@xihan-ui/icons/codegen`：

```js
import { writeFile } from "node:fs/promises";
import { ingestIconDir, renderModule, toIconName } from "@xihan-ui/icons/codegen";

const { icons, skipped } = await ingestIconDir("./svg", {
  // 文件名（不含扩展名）→ 图标名；返回 null 跳过这一枚
  rename: base => (base.startsWith("draft-") ? null : toIconName(base)),
});
for (const item of skipped)
  console.warn(`${item.file}：${item.reason}`);
await writeFile("icons.mjs", renderModule(icons));
```

`ingestIconDir` 不中断：无法转换的图标收进 `skipped`（带文件名与原因）后继续，由调用方决定报告还是视为失败。`rename` 替换缺省的 `toIconName`，返回值原样作为图标名，要自己保证是小写、连字符分段、字母开头的形式，最省事的是在里面调一次 `toIconName`。

| 导出 | 说明 |
| --- | --- |
| `ingestIconDir(dir, { rename })` | 宽松模式扫目录（`rename` 缺省是 `toIconName`），返回 `{ icons, skipped }`；`icons` 每项是 `{ name, exportName, record, notes }` |
| `svgToIconRecord(source, name, file?, { lenient })` | 单枚转换，返回 `{ record, notes }`；缺省严格模式，不合规即抛 `IconPipelineError` |
| `buildIconSet(dir)` | 严格模式扫目录，返回 `IngestedIcon[]`，任何一枚不合规都抛错 |
| `renderModule(icons)` | 渲染运行期模块源码 |
| `renderDeclaration(icons)` | 渲染 `.d.mts` 源码（依赖同目录的 `./types.mjs`，见上文） |
| `recordLiteral(record)` | 单枚记录渲染成对象字面量源码，自己写发射器时用 |
| `toIconName(input)` | 文件名归一成图标名，归一后为空时返回 `null` |
| `exportNameOf(name)` | 图标名派生导出名：`arrow-down` → `ArrowDownIcon` |
| `IconPipelineError` | 严格模式下不合规时抛出的错误类 |
| `renderTypes` / `renderTypesRuntime` / `GENERATED_HEADER` / `TYPES_HEADER` | 本包自己构建类型副本与生成物标记用，一般用不到 |

## 转换时丢弃的内容

图标名由文件名归一而来：小写，非字母数字的字符折成连字符。数字开头的（Bootstrap Icons 的 `0-circle`）会派生出不合法的导出标识符，前缀一个 `n` 归为 `n0-circle` → `N0CircleIcon`。重名时按文件名排序先到的保留，后来者进 `skipped`，不覆盖。

非 24 网格的源会就地归一到 `0 0 24 24`：坐标、描边宽度、半径一并按比例换算，不是只修改 `viewBox`。根上必须有 `viewBox`。

外部图标集普遍带有与图标本身无关的内容，这些会被丢弃并逐条记入 `notes`：

- 根上的 `width` / `height` / `xmlns` / `version` / `xml:space` 等
- 任何节点上的 `class`（样式归皮肤）、`style`、`onclick` 等内联事件属性
- 白名单外的属性、取值不合规的属性
- `<title>` / `<desc>` / 许可注释

内联事件属性走同一条丢弃路径，源中的任何脚本都不会进入产物。

丢弃它们正是预期行为：尺寸由使用处决定，颜色使用 `currentColor`，无障碍名字由 `XhIcon` 的 `label` 提供。节点里的 `id` 会加上图标名前缀，同一页上两枚图标的渐变、遮罩不会串。

收下的标签（`IconTag`）是：`path`、`circle`、`ellipse`、`rect`、`line`、`polyline`、`polygon`、`g`、`defs`、`clipPath`、`mask`、`linearGradient`、`radialGradient`、`stop`。

## 无法转换时明确报错

属性层可以宽松，标签层不可以。宽松模式下以下几类仍然跳过并给出原因：

- `<use>`：外观依赖记录无法表达的外部引用
- `<text>` / `<tspan>` / 任何文本内容：记录没有文本变体，字体缺席时无法绘制
- `<style>` / `<image>` / `<script>`：使图标外观依赖记录之外的内容

接收这些会产出一枚绘制错误的图标，而绘制错误比缺少一枚更难发现。CLI 逐条打印跳过的图标：静默缺少图标时使用者只会以为名字写错。

另一类同样跳过：源不是 24 网格且节点带 `transform`。正确归一需要先把变换乘入坐标，管线不做这件事，直接报告。

按 Lucide、Tabler（outline）与 Bootstrap Icons 实测，绝大部分图标可以直接转换，跳过的都属于上面几类。

### 首方集使用严格模式

本仓库 `src/svg` 下的图标由 `buildIconSet` 构建，任何属性不合规都直接失败：首方集的每一枚都由库自行绘制，不设宽松接收的余地。这条路径与摄取管线共用同一套白名单与变换，只是不开启宽松开关。

## 大型项目建议

- **图标模块生成一次入库**：第三方图标集转成的 `icons.mjs` 提交进仓库或放进构建步骤，不要在运行期动态拼路径加载 SVG。
- **按业务语义再导出一层**：在应用里建一个 `app-icons.ts`，把 `SaveIcon as ActionSaveIcon` 这类按业务命名的别名集中导出，换一套图标集只改这一个文件。
- **装饰与语义分清**：评审时看 `label`，有文字相伴的图标一律不写；只有图标的按钮检查按钮本身有没有名字（开发期没有名字会报 `button.missing-name` 诊断）。
- **尺寸跟档位走**：用 `size` 档而不是自己写 `width` / `height`，图标与相邻的控件、头像同档对齐，密度切换时一起变。

## 扩展与二次开发

### 手写一条记录

自绘的单枚图标不必过管线，直接写一条符合 `IconRecord` 的常量即可：

```ts
import type { IconRecord } from "@xihan-ui/icons";

export const BrandMarkIcon: IconRecord = {
  name: "brand-mark",
  viewBox: "0 0 24 24",
  attrs: { "fill": "none", "stroke": "currentColor", "stroke-width": "2" },
  nodes: [
    { tag: "circle", attrs: { cx: "12", cy: "12", r: "9" } },
    { tag: "path", attrs: { d: "M8 8L16 16M16 8L8 16" } },
  ],
};
```

手写时自己守住管线的约束：只用上文白名单里的标签，颜色用 `currentColor`，不写 `class` 与 `style`。

### 包一个业务图标组件

需要统一默认档位（例如工具栏图标一律 `sm`）时，在业务层包一层组件，把 `size` 等固定下来再转给 `XhIcon`；不要复制 `XhIcon` 的渲染逻辑。

## 常见问题

**`--dts` 生成的声明报找不到 `./types.mjs`？** 见上文的提示，在产物旁边补一份 `types.d.mts`。

**图标不随文字变色？** 源 SVG 把颜色写死在 `fill="#000"` 一类属性上。转换不会改颜色值，重新导出源图标，或在源里把颜色改成 `currentColor`。

**`weight` 对某套图标不起作用？** `weight` 改的是描边粗细，实心填充的图标（如 Bootstrap Icons 的多数图标）没有描边，粗细不变。

**为什么不能写 `<XhIcon name="check" />`？** 按名字查表要把全表打进产物。传记录让打包器只保留用到的那几枚。

## 延伸阅读

- [兜底字形](../design/icons#兜底字形)：`--xh-glyph-mark-*` 令牌清单
- [设计令牌与主题](./theme)：`--xh-glyph-size-*` 等尺寸令牌
- [MDN：SVG viewBox](https://developer.mozilla.org/zh-CN/docs/Web/SVG/Attribute/viewBox)、[MDN：mask-image](https://developer.mozilla.org/zh-CN/docs/Web/CSS/mask-image)
- [APG：可及名与描述](https://www.w3.org/WAI/ARIA/apg/practices/names-and-descriptions/)
