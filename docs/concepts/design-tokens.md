# 设计令牌

设计令牌（design tokens）是给设计决策起的名字：品牌色是哪一个、控件高多少、圆角多大、动画多快。决策以与平台无关的数据存一份，再生成各平台能直接用的代码。XiHan.UI 的全部视觉取值都从令牌出：`@xihan-ui/tokens` 产出一份 `--xh-*` CSS 自定义属性，皮肤只读令牌，不写散值。

## 是什么

### 一个令牌由什么组成

一个令牌至少有名字与取值，通常还有类型与说明。取值可以是字面量，也可以引用另一个令牌：

| 组成 | 例子 | 作用 |
| --- | --- | --- |
| 名字 | `bg.page` | 按用途命名，代码与设计稿都用这个名字 |
| 取值 | `{color.neutral.100}` | 引用中性色第 100 档；改原语，所有引用它的令牌一起变 |
| 类型 | `color` | 告诉工具怎么解释取值、生成什么代码 |
| 说明 | 「页面底：面之下的那一层，铺满视口、不承载任何部件」 | 给人看，说清这个角色该用在哪 |

引用是令牌体系的关键：「品牌按钮的底色」不直接写成某个色值，而是指向「品牌色第 600 档」，后者才是具体颜色。换品牌只改后者，前者自动跟上。

### DTCG 格式

令牌没有统一的格式时，每个工具各存一套，设计稿与代码对不上。W3C 设计令牌社区组（Design Tokens Community Group，DTCG）为此制定了一份交换格式：令牌写成 JSON，组可以任意嵌套，每个令牌是一个带 `$value` 的对象，可选 `$type` 与 `$description`，引用写成 `{组.令牌}`。规范的 2025.10 版是社区组的最终报告，另有一份单独的颜色模块。

本库的令牌源就是这种格式。下面是同一个令牌从源到产物的样子：

::: code-group

```json [primitive.json]
{
  "color": {
    "brand": {
      "600": { "$type": "color", "$value": "oklch(0.557 0.216 277)" }
    }
  }
}
```

```json [semantic.light.json]
{
  "bg": {
    "brand": { "$type": "color", "$value": "{color.brand.600}" }
  }
}
```

```json [semantic.dark.json]
{
  "bg": {
    "brand": { "$type": "color", "$value": "{color.brand.500}" }
  }
}
```

```css [tokens.css（生成，节选）]
@layer xihan.tokens {
  :where(:root) {
    --xh-color-brand-600: oklch(0.557 0.216 277);
  }

  :where(:root), :where([data-theme='light']), :where([data-theme='system']) {
    --xh-bg-brand: var(--xh-color-brand-600);
  }

  :where([data-theme='dark']) {
    --xh-bg-brand: var(--xh-color-brand-500);
  }
}
```

:::

本库沿用 DTCG 的文件结构、`$` 前缀属性与 `{…}` 引用写法；颜色取值直接写 CSS 颜色字符串（`oklch(…)`），而规范的颜色模块把颜色写成 `colorSpace` 加 `components` 的对象。把令牌源交给只认规范写法的工具时，颜色要先转换一次。

### 三层：原语、语义、组件

令牌通常分三层，每层只引用下一层：

<ConceptDesignTokensTiersDiagram caption="一条真实的引用链：开关选中时的轨道底色。改原语换品牌，改语义令牌全库生效，改组件槽只动这一个组件" />

| 层 | 本库的名字 | 含义 | 谁来改 |
| --- | --- | --- | --- |
| 原语（primitive） | `--xh-color-brand-600`、`--xh-space-4`、`--xh-radius-seed` | 原始值本身，没有用途含义；不随明暗、密度变化，品牌色阶随 `data-brand` 整套替换 | 设计系统维护者 |
| 语义（semantic） | `--xh-bg-brand`、`--xh-fg-muted`、`--xh-shape-control`、`--xh-control-h-md` | 按角色命名，指向原语；明暗、密度、对比度切换时换的就是这一层的取值 | 设计系统维护者；应用要统一改风格时也改这一层 |
| 组件（component） | `--xh-switch-bg-checked`、`--xh-button-radius` | 单个组件的覆盖点，缺省不赋值，皮肤用 `var(槽, 回退)` 读，没设就回落到语义令牌 | 应用开发者，只想动一个组件时 |

皮肤只消费语义令牌与组件槽，不直接读原语。这条规则保证了「换主题只换语义层」：深色模式不用改任何一条组件 CSS。

### 令牌与 CSS 自定义属性

两者常被混为一谈，其实是两个层面的东西：

| | 设计令牌 | CSS 自定义属性 |
| --- | --- | --- |
| 是什么 | 设计决策的数据表示 | 浏览器里的一种运行时变量 |
| 存在哪 | 令牌源（JSON），与平台无关 | 样式表与元素上，随层叠继承 |
| 能生成什么 | CSS、JS 常量、设计工具变量、其他平台的代码 | 只在 CSS 里用 |
| 作用域 | 没有，模式与变体要单独建模 | 天然有：在子树上重新声明，就只影响那棵子树 |

本库把令牌输出成 CSS 自定义属性，于是两者的长处都拿到了：令牌源是唯一真源，输出到浏览器后又能借层叠实现作用域，在某个区块上写 `data-theme="dark"`，这块区域的语义令牌就换成深色取值，不需要任何 JS。反过来，不是每个 CSS 自定义属性都是令牌：皮肤内部用的 `--xh-_switch-accent` 这类带下划线前缀的私有槽只是实现细节，不是公开接口。

## 解决什么问题

- **一处改，处处生效。** 品牌色、圆角基数这类决策只存一份，改一处，所有引用它的地方一起变，不用全局搜色值。
- **多套模式不重写样式。** 明暗、紧凑、高对比、减弱动效只是语义层的另一组取值；组件规则不变，切换就是换一个属性。
- **设计与代码说同一种话。** 设计稿里写「`bg.brand`」，代码里就是 `--xh-bg-brand`，评审与交接按名字对，不按色值猜。
- **约束散值。** 皮肤里禁止写死颜色、间距、圆角，门禁会把没有经过令牌的字面量报出来，视觉一致性不靠自觉。

## 优缺点

| 优点 | 代价 |
| --- | --- |
| 视觉决策集中，一处改全局生效 | 多一层间接：看到 `var(--xh-bg-brand)` 还要查它在当前模式下取什么 |
| 多模式、多品牌只是多几组取值 | 命名要有设计，语义层的角色划分不清会越用越乱 |
| 机读产物能喂给设计工具与脚本 | 令牌源与产物要保持同步，需要生成步骤与校验 |
| 作用域借层叠实现，局部换主题不要 JS | 引用链很长时，浏览器开发者工具里追取值要多点几层 |

## 适用场景

- **有多种模式或多个品牌。** 明暗切换、紧凑密度、白标产品给不同客户换品牌色。
- **设计系统服务多个产品或多个技术栈。** 一份令牌源，生成各端都能用的产物。
- **设计与开发要长期对齐。** 设计规范更新时，改令牌源就能把变化带进代码。

只有一个页面、没有模式切换的小项目不必自建令牌体系：直接用本库的令牌，在 `:root` 上覆盖几个语义令牌就够。

## 本库怎么落地

### 源与产物

<ConceptDesignTokensPipelineDiagram caption="DTCG 源经 emit-tokens.mjs 展开引用、生成三份产物；组件槽清单从皮肤的消费位反向收集" />

令牌源在 `ui/packages/design/tokens/tokens/`，构建脚本 `build/emit-tokens.mjs` 把它们生成为三份产物，三份都随源码一起提交，`pnpm gate:tokens` 重新生成并比对，源与产物不一致就失败：

| 产物 | 内容 | 怎么用 |
| --- | --- | --- |
| `tokens.css` | 全部 `--xh-*` 自定义属性，按模式分块，放在 `@layer xihan.tokens` 里 | 经 `@xihan-ui/tokens/tokens.css` 引入；`@xihan-ui/styles` 已经包含它 |
| `tokens.json` | 令牌名到基线取值的平面表，引用写成 `var()` | 经 `@xihan-ui/tokens/tokens.json` 读取，给脚本与设计工具 |
| `src/generated/tokens.ts` | 同一张表的 `tokens` 对象与 `TokenName` 类型 | `import { tokens } from "@xihan-ui/tokens"` |

### 模式怎么分块

每份语义源文件对应 `tokens.css` 里的一块，块的选择器就是视觉环境的属性：

| 令牌源 | 落在 `tokens.css` 的哪一块 |
| --- | --- |
| `primitive.json`、`primitive.palette.json` | `:where(:root)`：原语 |
| `primitive.brand-presets.json` | `:where([data-brand='blue'])` 等：预设品牌的整套品牌色阶 |
| `semantic.base.json` | 与明暗无关的语义：控件尺寸、形状、层级、动效时长等 |
| `semantic.light.json`、`semantic.dark.json` | `[data-theme='light']`、`[data-theme='dark']`；`[data-theme='system']` 随 `prefers-color-scheme` 取其一 |
| `semantic.compact.json` | `[data-density='compact']` |
| `semantic.light.more.json`、`semantic.dark.more.json` | `[data-contrast='more']`，按所在明暗取浅色或深色那一份 |
| `semantic.reduce.json` | `[data-motion='reduce']` 与 `prefers-reduced-motion` |
| `semantic.transparency.reduce.json` | `[data-transparency='reduce']` 与 `prefers-reduced-transparency` |
| `semantic.forced-colors.json` | `forced-colors: active` |
| `semantic.print.json` | `@media print` |
| `semantic.rtl.json` | `[dir='rtl' i]` |

调色板种子、品牌预设、图表色与材质配方另有几份源，由同目录的构建脚本先展开再并入。这些 `data-*` 属性由视觉环境控制器写到根元素上，见[主题与皮肤](/concepts/theming)。

### 组件槽

组件槽不在令牌源里，而是从皮肤反向收集：`@xihan-ui/styles` 里每处 `var(--xh-<组件>-<名>, 回退)` 就是一个公开槽，生成器把它们汇总成 `@xihan-ui/styles/components.tokens.json`，每条记录槽名、所属组件、部件、影响的 CSS 属性、生效的状态与回退的语义令牌。TypeScript 侧有对应的类型：

```ts
import type { ComponentTokenName } from "@xihan-ui/styles/component-tokens";

const slot: ComponentTokenName = "--xh-switch-bg-checked";
```

### 在项目里用

改令牌就是在 CSS 里重新声明，按影响范围选层：

```css
/* 语义令牌：全库的控件圆角一起变 */
:root {
  --xh-shape-control: var(--xh-radius-lg);
}

/* 组件槽：只改开关选中时的轨道色 */
:root {
  --xh-switch-bg-checked: var(--xh-color-green-600);
}

/* 自己写的样式也读令牌，跟着明暗与密度走 */
.order-summary {
  padding: var(--xh-space-4);
  background: var(--xh-bg-surface);
  color: var(--xh-fg-muted);
}
```

全部令牌与组件槽可以在[令牌浏览器](/design/token-browser)里按名字搜、切模式看实算取值；各层的取值规则见[设计体系](/design/)，产物的引入方式见[设计令牌与主题](/guide/theme)。

## 怎么取舍

| 想改的东西 | 改哪一层 | 代价 |
| --- | --- | --- |
| 换品牌色 | 品牌原语：预设品牌或 `registerBrand` 注册整套色阶 | 只改 `--xh-bg-brand` 不够：悬停、按下、品牌前景、聚焦环、渐变与图表色各自指向品牌色阶的某一档，不跟着变 |
| 全库的风格（圆角、密度、某个前景色） | 语义令牌 | 影响所有消费它的组件，改前在令牌浏览器里确认影响面 |
| 某一个组件的某一处 | 组件槽 | 只对这个组件生效，槽名随皮肤生成，以 `components.tokens.json` 为准 |
| 局部区域换模式 | 在区域根上写 `data-theme`、`data-density` 等 | 品牌要与 `data-theme` 写在同一个元素上才换得动 |
| 令牌表达不了的形状变化 | 不改令牌，写覆盖规则或换皮肤 | 绕开令牌的规则不随模式切换，见[主题与皮肤](/concepts/theming) |

选择建议：能用语义令牌解决的不动组件槽，能用组件槽解决的不写覆盖规则。改原语只用来换品牌，不用来调某个组件的颜色。

## 常见误区

- **在皮肤或业务样式里直接读原语。** `var(--xh-color-brand-600)` 不随明暗切换，深色下就是错的；读语义令牌 `var(--xh-bg-brand)`。
- **改一个语义令牌去调一个组件。** 语义令牌被许多组件共用，改它会连带影响别处；只想动一个组件就用它的组件槽。
- **设置带下划线前缀的变量。** `--xh-_*` 是皮肤私有槽，不是公开接口，随时可能调整。
- **把 `tokens.json` 当成「当前取值」。** 它只记基线模式（浅色、舒适密度）下的取值，深色与紧凑下的取值在 `tokens.css` 的对应块里。
- **手改生成的产物。** `tokens.css`、`tokens.json` 与 `src/generated/tokens.ts` 都由令牌源生成，手改会被门禁发现并在下次生成时覆盖。

## 延伸阅读

- [DTCG · Design Tokens Format Module 2025.10](https://www.designtokens.org/tr/2025.10/format/)
- [DTCG · Design Tokens Color Module 2025.10](https://www.designtokens.org/tr/2025.10/color/)
- [MDN · 使用 CSS 自定义属性（变量）](https://developer.mozilla.org/zh-CN/docs/Web/CSS/Using_CSS_custom_properties)
- [MDN · var()](https://developer.mozilla.org/zh-CN/docs/Web/CSS/var)
- 本站：[主题与皮肤](/concepts/theming)、[CSS 层叠层](/concepts/cascade-layers)、[设计令牌与主题](/guide/theme)、[设计体系](/design/)、[色彩](/design/colors)、[令牌浏览器](/design/token-browser)
