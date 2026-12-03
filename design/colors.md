来源：https://ui.docs.xihanfun.com/design/colors

# 色彩

颜色分三层：**基础色板**（原语，只声明一次的原始值）、**语义角色**（`bg-*` / `fg-*` / `border-*` / `ring-*`，皮肤只消费这一层）、**组件覆盖槽**（`--xh-<组件>-*`）。这一页讲前两层怎么定、它们之间的对比度判据，以及图表用的数据色。令牌分层的一般概念见[设计令牌](/concepts/design-tokens)，产物与引入方式见[设计令牌与主题](/guide/theme)。

> 图：品牌原语按主题取档映射成语义角色，浅色取 600 / 700 / 800，深色取 500 / 400 / 300；语气轴把同一套映射换到六族颜色

## 色彩模型

**规则**：所有颜色写成 `oklch(L C H)`，不用 hex、hsl。

**为什么**：OKLCH 的明度 L 是按人眼感知校准的，同一 L 的不同色相看起来差不多一样亮，WCAG 对比度也主要由它决定。于是整套色板可以只定一条明度曲线，换色相不必重新调明度；深色主题也不是逐色手调，而是沿同一条曲线换档。

**取舍**：

- 感知均匀不等于对比度完全相同。基础色板的 600 档上铺白字，最低的 green 是 4.32:1，最高的 pink 是 5.58:1；差距落在一个窄区间里，但正文对比度要求严格的地方，仍取更深一档（700 档上白字最低 5.50:1）。
- hsl 的「亮度」对不同色相差很远，同样写 50% 的黄和蓝，一个刺眼一个发暗，要逐色调；hex 无法直接表达明度关系。

**在代码里**：原语全部以 `oklch()` 写在 `@xihan-ui/tokens` 的令牌源里，`check-color-literals` 禁止皮肤写颜色字面量。

## 基础色板

十二个色相，每个色相 11 档（50 – 950）。每档的明度与彩度取品牌曲线的基线，彩度再按该档明度与色相收进 sRGB 色域。色相 258 那一族（indigo）就是这条基线本身，同时作为 `data-brand="indigo"` 预设提供；缺省品牌是色相 277 的靛蓝（见[品牌色](#品牌色)）。

<XhTokenSwatches prefix="--xh-color-red-" label="red · 25" />
<XhTokenSwatches prefix="--xh-color-orange-" label="orange · 50" />
<XhTokenSwatches prefix="--xh-color-amber-" label="amber · 70" />
<XhTokenSwatches prefix="--xh-color-yellow-" label="yellow · 95" />
<XhTokenSwatches prefix="--xh-color-lime-" label="lime · 125" />
<XhTokenSwatches prefix="--xh-color-green-" label="green · 149" />
<XhTokenSwatches prefix="--xh-color-teal-" label="teal · 180" />
<XhTokenSwatches prefix="--xh-color-cyan-" label="cyan · 215" />
<XhTokenSwatches prefix="--xh-color-blue-" label="blue · 237" />
<XhTokenSwatches prefix="--xh-color-indigo-" label="indigo · 258（基线）" />
<XhTokenSwatches prefix="--xh-color-purple-" label="purple · 302" />
<XhTokenSwatches prefix="--xh-color-pink-" label="pink · 345" />

怎么读这张色板：

- **同一档跨色相同一明度。** 600 档 L 0.546，任何色相的 600 档上铺白字都过 3:1（大字与图形档），700 档上铺白字都过 4.5:1；50 – 200 档上铺 `--xh-fg-default` 正文超过 9:1，100 档上铺同色相的 700 档文字过 4.5:1。给数据图、标签、头像按颜色点名时，换色相不必重算对比度。
- **600 是锚点。** 直接用色板时，实心底取 600（配白字的正文档取 700），悬停 700、按下 800；淡底取 100 / 200，淡底上的文字取 700。
- **黄、青这类天然明亮的色相中档偏沉。** 这是「同档同明度」的代价：要一块亮黄，取 200 / 300 档，而不是把 600 调亮。
- **皮肤不直接消费色板。** 组件皮肤只认语义角色、语气轴与图表数据色（`--xh-chart-*`）；色板给使用者、按颜色点名的色板轴与自定义语气用，图表数据色也从它算出（见[数据色板](#数据色板)）。

**取舍**：「同档同明度」让对比度可预测，代价是天然明亮的色相（黄、青）在中档不够鲜亮。反过来按每个色相的「最好看」档位单独定明度，换色相时对比度就要逐个重验，按颜色点名的组件（热力图、头像）也就无法保证可读。

**在代码里**：色板由 `@xihan-ui/tokens` 的 `build/emit-palette.mjs` 从 `tokens/palette.seeds.json` 的十二个色相角派生，改色相只改种子；`tests/palette.spec.ts` 逐档核对生成物、明度与运行时 `deriveBrandScale` 同源。

## 中性色板

十六档，含 450 / 550 / 650 / 750 四个半档。中性色承担文字、背景、边界三种角色，正文与次要文字、装饰边与控件边、面与抬起的面之间常常只差半档，整档跳会太跳。

<XhTokenSwatches prefix="--xh-color-neutral-" />

| 语义角色 | 浅色主题 | 深色主题 |
| --- | --- | --- |
| `--xh-bg-surface` 面 | 0 | 900 |
| `--xh-bg-canvas` 画布 | 0 | 950 |
| `--xh-bg-page` 页面底 | 100（白面放在冷灰底上） | 950 |
| `--xh-bg-surface-raised` 抬起的面 | 0 | 750 |
| `--xh-fg-default` 正文 | 900 | 50 |
| `--xh-fg-muted` 次要文字、说明 | 600 | 400 |
| `--xh-fg-subtle` 占位、禁用标签 | 550 | 450 |
| `--xh-fg-disabled` 禁用文字 | 400 | 600 |

淡底与三档边线不取这张表里的灰，取墨色按比例透明：浅色档淡底 4.7% / 10.2% / 16.9%，边线 subtle 4.7%、default 10.2%、strong 16.9%。为什么用透明墨色而不用实色灰，见下文[彩色面与墨色域](#彩色面与墨色域)。

## 品牌色

**规则**：品牌色不是一枚颜色，是一条从种子派生出来的 11 档梯度。派生只取种子的色相与彩度，明度曲线原样保留。

**为什么**：语义层与语气层的对比度保证（实心按钮上的白字、选中行的字、焦点环）都建立在明度上；明度不跟种子走，这些保证对任何种子都成立。种子本身的明暗不会被原样搬进来，所以一枚很浅的种子不会让实心按钮上的白字看不清。

**取舍**：品牌色在实心按钮上的样子可能比种子本身深或浅，与品牌规范里的色值不完全一致。如果必须逐值一致，可以直接传 11 档完整梯度，代价是对比度要自己负责。

缺省品牌是 OKLCH 色相 277 的靛蓝。它和预设品牌同一个做法：每一档的明度按基线（色相 258 那一族）那一档的 WCAG 相对亮度反求，600 档实心底上的白字是 5.08:1。取更亮的一档当实心底，白字就到不了正文要求的 4.5:1。

<XhTokenSwatches prefix="--xh-color-brand-" />

品牌有两条来路，产物里的预设与运行时注册，派生方式略有不同：

| 来路 | 怎么写 | 派生 | 适合 |
| --- | --- | --- | --- |
| 预设 | 根元素写 `data-brand="blue"`，可选 blue、cyan、teal、green、orange、red、pink、purple、indigo | 构建时按基线每档的 WCAG 相对亮度反求明度，相对亮度逐档与缺省品牌一致 | 用基础色板里的色相，不跑脚本 |
| 运行时注册 | `registerBrand(id, seed)` 后写 `data-brand="<id>"` | 运行时保留基线的 OKLCH 明度，彩度按种子彩度与基线 600 档彩度之比缩放，色相取种子 | 任意品牌色，或由用户在界面里选色 |

```ts
import { registerBrand } from "@xihan-ui/tokens/runtime";

// 种子锚定在 600 档，即实心底与强调文字用的那一档
const dispose = registerBrand("ocean", "oklch(0.546 0.16 215)");
document.documentElement.dataset.brand = "ocean";

// 不再需要时移除注入的取值块
dispose();
```

`registerBrand` 把 `[data-brand='ocean']` 取值块注进文档，返回移除函数；不透明的任何 CSS 颜色都能当种子，落在 sRGB 色域外的彩度逐档收进来。品牌 id 只允许小写字母开头、由小写字母、数字与连字符组成。它需要 `document`，服务端渲染时改用 `brandScaleCss(id, seed)` 生成同一段 CSS 随首屏下发。切换品牌只换 `data-brand`，品牌淡底（12% / 20% / 28% 拼色）、焦点环、指示条全部跟着走。用[主题设计器](/design/theme-designer)可以先挑好颜色再导出接入代码，运行时 API 见[设计令牌与主题](/guide/theme)。

## 功能色

四种语气各有一族原语，档位按「每一档要落在哪块面上」逐档验过对比度，不与基础色板共用曲线：

| 语气 | 原语 | 色相 | 典型用途 |
| --- | --- | --- | --- |
| danger | `--xh-color-danger-400 … 700` | 25，同 red | 破坏性动作、校验失败、错误状态 |
| success | `--xh-color-success-500 … 700` | 149，同 green | 完成、通过、在线 |
| warning | `--xh-color-warning-400 … 800` | 400 / 500 在 86，600 – 800 在 70 | 需要注意但不阻断 |
| info | `--xh-color-info-500 … 700` | 237，同 blue | 中性提示、进行中 |

<XhTokenSwatches prefix="--xh-color-danger-" label="danger" />
<XhTokenSwatches prefix="--xh-color-success-" label="success" />
<XhTokenSwatches prefix="--xh-color-warning-" label="warning" />
<XhTokenSwatches prefix="--xh-color-info-" label="info" />

warning 一族比其他族多一档 800：黄色天然明亮，warning 700 对白底只有 3.75:1，够不着正文与高对比档要求的 4.5:1，800 档（4.98:1）才够。所以浅色主题的语气文字 `--xh-fg-warning` 取 800，高对比档的 warning 边界也取 800；其余三族的语气文字取 700。

**规则**：danger 动作与 error 状态分开定义，不共用业务语义；状态色表达任务结果，不表达空间层级。

**为什么**：「删除」按钮是 danger，但它不是一个错误；用同一套颜色表达层级（比如用红色标出重要区块）会稀释状态色的含义，用户再看到红色时就不确定是出错还是强调。

## 语义角色

皮肤只消费这一层。每个实色底都配了前景（`--xh-fg-on-brand`、语气轴的实心底前景），组件不自行计算文字色。取值随 `data-theme` 翻转，下面的色块画的是当前主题。

### 背景

<XhTokenTable
  kind="color"
  :names="['--xh-bg-page', '--xh-bg-canvas', '--xh-bg-surface', '--xh-bg-surface-raised', '--xh-bg-subtle', '--xh-bg-subtle-hover', '--xh-bg-subtle-active', '--xh-bg-field', '--xh-bg-subtle-opaque', '--xh-bg-subtle-hover-opaque', '--xh-bg-subtle-active-opaque', '--xh-bg-header', '--xh-bg-brand', '--xh-bg-brand-hover', '--xh-bg-brand-active', '--xh-bg-brand-subtle', '--xh-bg-brand-subtle-hover', '--xh-bg-brand-subtle-active', '--xh-bg-brand-disabled', '--xh-bg-brand-subtle-disabled', '--xh-bg-overlay']"
  :notes="{
    '--xh-bg-page': '页面底：面之下那一层，铺满视口',
    '--xh-bg-canvas': '不透明画布：自动填充遮罩、色块选中环等必须不透明的地方；控件盒静息不填它',
    '--xh-bg-surface': '静态内容面缺省底',
    '--xh-bg-surface-raised': '抬起的面：Card、滑块',
    '--xh-bg-subtle': '淡底；白底上的 hover；也是禁用面、头部带与图标底的中性面（没有另一支同值的令牌）',
    '--xh-bg-subtle-hover': '白底上的 pressed；淡底上的 hover',
    '--xh-bg-subtle-active': '淡底上的 pressed，只留给按下',
    '--xh-bg-field': '字段外壳静息的底：缺省与承载面同色（白底），边界由字段描边承担；主题要淡底字段只改这一支',
    '--xh-bg-subtle-opaque': '淡底的不透明档：要盖住下层内容的面（吸顶表头、浮动钮、层叠头像）',
    '--xh-bg-subtle-hover-opaque': '淡底 hover 档的不透明档',
    '--xh-bg-subtle-active-opaque': '淡底 active 档的不透明档',
    '--xh-bg-header': '头部带（Table 表头、Transfer 面板标头、Descriptions 标签格）：淡底的 55% 兑进承载面的实色，比表体的悬停淡底浅一档',
    '--xh-bg-brand': '主要动作实心底',
    '--xh-bg-brand-subtle': '选中 / 当前专属，12% 品牌拼色',
    '--xh-bg-brand-disabled': '选中又禁用的品牌实心面：主色往承载面兑一半',
    '--xh-bg-brand-subtle-disabled': '选中又禁用的品牌淡底面：同一个式子',
    '--xh-bg-overlay': '模态遮罩',
  }"
/>

字段静息为什么是白底而不是淡底：字段的边界交给描边，底色与承载面一致，聚焦时只换描边与焦点环，不换底；淡底字段在灰色页面底上与面混在一起，也与 `subtle` 形态的按钮分不开。主题要淡底字段，只改 `--xh-bg-field` 一支。

### 前景

<XhTokenTable
  kind="color"
  :names="['--xh-fg-default', '--xh-fg-muted', '--xh-fg-subtle', '--xh-fg-disabled', '--xh-fg-on-brand', '--xh-fg-on-brand-subtle', '--xh-fg-brand', '--xh-fg-brand-strong', '--xh-fg-success', '--xh-fg-warning', '--xh-fg-info', '--xh-fg-danger']"
  :notes="{
    '--xh-fg-default': '正文',
    '--xh-fg-muted': '次要文字、说明',
    '--xh-fg-subtle': '占位、禁用标签',
    '--xh-fg-disabled': '禁用文字，对画布不低于 2.5:1',
    '--xh-fg-on-brand': '实心品牌底上的字',
    '--xh-fg-on-brand-subtle': '品牌淡底上的字：品牌实心 60% 兑进正文色',
    '--xh-fg-brand': '普通底上的品牌文字与对号',
    '--xh-fg-warning': '浅色档取 warning 800，深色档取 500',
  }"
/>

### 边界与焦点环

<XhTokenTable
  kind="color"
  :names="['--xh-border-default', '--xh-border-default-opaque', '--xh-border-subtle', '--xh-border-strong', '--xh-border-control', '--xh-border-control-hover', '--xh-border-control-focus', '--xh-border-invalid', '--xh-ring-focus', '--xh-ring-gap', '--xh-ring-invalid']"
  :notes="{
    '--xh-border-default': '一切根面外边与 raised 面描边',
    '--xh-border-default-opaque': '装饰边的不透明档：压在任意内容上、必须自带浅框的部件（取色滑杆的拇指）',
    '--xh-border-subtle': '只作内部分隔线',
    '--xh-border-strong': '只作高对比档与登记过的强调边：字段悬停边、勾选方框与单选圈的静息边',
    '--xh-border-control': '控件边界，缺省档与 border-default 同色；高对比档加深到对画布与面都不低于 4.5:1',
    '--xh-border-control-hover': '控件悬停边，任何主题下都比静息边更重',
    '--xh-border-control-focus': '聚焦边，与焦点环同色、不随语气；字段聚焦时描边换成它，内侧再补一道 inset 线，合起来就是盒内的焦点环',
    '--xh-ring-focus': '公共键盘焦点环，2px 画在元素自己的盒内，外侧贴着承载面，对页面底、画布、面与淡底都不低于 3:1',
    '--xh-ring-gap': '实心面上环内侧的 1px 底色间隔线：取承载面底色，环两侧都是底色，压在任何颜色的面上都读得出来',
  }"
/>

## 语气轴

**规则**：`data-tone` 是六族语气的切换轴：brand、neutral、info、success、warning、danger。写在任何节点上，节点内即可取到整族 `--xh-tone-*`：实心底、实心底上的前景、淡底三态、可读的语气文字、描边、控件边界。组件按语气换色只经这条轴，不自行挑原语。

**为什么**：加一个语气只改语气层一处的六条规则，而不是逐个组件写六遍。实心底上的前景由语气色的相对亮度现推（低于 0.179 配白字、高于配深字），换一套语气色也不会配错。

**取舍**：

- 按钮一类的动作控件上，`neutral` 与不写等价：描边、淡底、幽灵形态就是缺省的中性面，不另铺 neutral 淡底、不换深色描边；实心形态仍是中性那一族的实心底。Tag、Alert、Badge 这类语气面的 `neutral` 照常取 neutral 淡底。
- 语气不跨组件继承：有 `tone` 的组件没写就用自己的缺省语气，不接外层容器的，否则把一个按钮放进 danger 的 Alert 里，它会意外变红。

**在代码里**：语气层在 `@xihan-ui/styles` 的 `css/tone.css`，`check-tone-contrast` 逐族核实心底与字、淡底与字、语气边界的对比度，`check-tone-boundary` 核对语气在组件根上被截断。取用方式与全表见[皮肤与样式分层](/guide/styling)。

## 彩色面与墨色域

组件放在彩色区块上时，在区块上声明它的底色极性。域内的中性描边、淡底与交互阶梯改取墨色（浅底为纯黑、深底为纯白）按比例透明，正文、焦点环与主要动作取墨色本身。

**为什么**：不透明的中性灰在彩色底上显著度随底色变化十几倍（neutral 200 描边在黄底上 1.06:1、黑底上 16.68:1）；墨色在任何底色上显著度一致，颜色取底色自身的深浅变体。

```vue
<script setup lang="ts">
import { XhButton, XhSwitch, XhTextFieldControl, XhTextFieldInput, XhTextFieldRoot } from "@xihan-ui/vue";
</script>

<template>
  <div style="width: 100%; display: grid; gap: 12px">
    <section
      data-xh-ink="dark"
      style="display: flex; flex-wrap: wrap; align-items: center; gap: 12px; padding: 16px; border-radius: var(--xh-shape-surface); background: var(--xh-color-yellow-300)"
    >
      <XhButton>发布</XhButton>
      <XhButton variant="outline">取消</XhButton>
      <XhSwitch default-checked aria-label="通知" />
      <XhTextFieldRoot>
        <XhTextFieldControl><XhTextFieldInput placeholder="搜索成员" aria-label="搜索成员" /></XhTextFieldControl>
      </XhTextFieldRoot>
    </section>
    <section
      data-xh-ink="light"
      style="display: flex; flex-wrap: wrap; align-items: center; gap: 12px; padding: 16px; border-radius: var(--xh-shape-surface); background: var(--xh-color-indigo-800)"
    >
      <XhButton>发布</XhButton>
      <XhButton variant="outline">取消</XhButton>
      <XhSwitch default-checked aria-label="通知" />
      <XhTextFieldRoot>
        <XhTextFieldControl><XhTextFieldInput placeholder="搜索成员" aria-label="搜索成员" /></XhTextFieldControl>
      </XhTextFieldRoot>
    </section>
  </div>
</template>
```

```tsx
import type { CSSProperties, ReactNode } from "react";
import { XhButton, XhSwitch, XhTextFieldControl, XhTextFieldInput, XhTextFieldRoot } from "@xihan-ui/react";

const block: CSSProperties = { display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12, padding: 16, borderRadius: "var(--xh-shape-surface)" };

function Controls(): ReactNode {
  return (
    <>
      <XhButton>发布</XhButton>
      <XhButton variant="outline">取消</XhButton>
      <XhSwitch defaultChecked aria-label="通知" />
      <XhTextFieldRoot>
        <XhTextFieldControl><XhTextFieldInput placeholder="搜索成员" aria-label="搜索成员" /></XhTextFieldControl>
      </XhTextFieldRoot>
    </>
  );
}

export default function Demo(): ReactNode {
  return (
    <div style={{ width: "100%", display: "grid", gap: 12 }}>
      <section data-xh-ink="dark" style={{ ...block, background: "var(--xh-color-yellow-300)" }}><Controls /></section>
      <section data-xh-ink="light" style={{ ...block, background: "var(--xh-color-indigo-800)" }}><Controls /></section>
    </div>
  );
}
```

```html
<div style="width: 100%; display: grid; gap: 12px">
  <section data-xh-ink="dark" style="display: flex; flex-wrap: wrap; align-items: center; gap: 12px; padding: 16px; border-radius: var(--xh-shape-surface); background: var(--xh-color-yellow-300)">
    <xh-button><button data-xh-part="root">发布</button></xh-button>
    <xh-button variant="outline"><button data-xh-part="root">取消</button></xh-button>
    <xh-switch default-checked>
      <button data-xh-part="root" aria-label="通知"><span data-xh-part="thumb"></span></button>
    </xh-switch>
    <xh-text-field placeholder="搜索成员">
      <div data-xh-part="root">
        <div data-xh-part="control"><input data-xh-part="input" aria-label="搜索成员" /></div>
      </div>
    </xh-text-field>
  </section>
  <section data-xh-ink="light" style="display: flex; flex-wrap: wrap; align-items: center; gap: 12px; padding: 16px; border-radius: var(--xh-shape-surface); background: var(--xh-color-indigo-800)">
    <xh-button><button data-xh-part="root">发布</button></xh-button>
    <xh-button variant="outline"><button data-xh-part="root">取消</button></xh-button>
    <xh-switch default-checked>
      <button data-xh-part="root" aria-label="通知"><span data-xh-part="thumb"></span></button>
    </xh-switch>
    <xh-text-field placeholder="搜索成员">
      <div data-xh-part="root">
        <div data-xh-part="control"><input data-xh-part="input" aria-label="搜索成员" /></div>
      </div>
    </xh-text-field>
  </section>
</div>
```

| 声明 | 含义 |
| --- | --- |
| `data-xh-ink="dark"` | 浅色底，黑墨；区块同时是浅色主题边界，语气色、表面与原生控件取浅色档 |
| `data-xh-ink="light"` | 深色底，白墨；区块同时是深色主题边界 |
| `data-xh-ink="auto"` + `--xh-ink-surface` | 由底色的相对亮度按 0.179 选墨（与语气实心底的黑白字同一分界）；只决定墨色与中性装饰，语气色与表面沿用外层主题。需要相对颜色语法（Chrome 119、Firefox 128、Safari 16.4 起），更早的引擎里等于未声明 |
| `data-xh-ink-margin="ample"` | 底色离分界足够远（黑墨时相对亮度 ≥ 0.5，白墨时 ≤ 0.05），次要文字与占位取墨色 72%；缺省时它们等于墨色，层级只靠字号与字重 |

```vue
<script setup lang="ts">
import { XhButton } from "@xihan-ui/vue";

const surfaces = ["var(--xh-color-orange-500)", "var(--xh-color-teal-300)", "var(--xh-color-purple-700)"];
</script>

<template>
  <div style="width: 100%; display: grid; gap: 12px">
    <section
      v-for="surface in surfaces"
      :key="surface"
      data-xh-ink="auto"
      :style="`--xh-ink-surface: ${surface}; background: ${surface}; display: flex; flex-wrap: wrap; align-items: center; gap: 12px; padding: 16px; border-radius: var(--xh-shape-surface)`"
    >
      <XhButton>发布</XhButton>
      <XhButton variant="outline">取消</XhButton>
      <XhButton variant="ghost">稍后</XhButton>
    </section>
  </div>
</template>
```

```tsx
import type { CSSProperties, ReactNode } from "react";
import { XhButton } from "@xihan-ui/react";

const surfaces = ["var(--xh-color-orange-500)", "var(--xh-color-teal-300)", "var(--xh-color-purple-700)"];

export default function Demo(): ReactNode {
  return (
    <div style={{ width: "100%", display: "grid", gap: 12 }}>
      {surfaces.map(surface => (
        <section
          key={surface}
          data-xh-ink="auto"
          style={{ "--xh-ink-surface": surface, "background": surface, "display": "flex", "flexWrap": "wrap", "alignItems": "center", "gap": 12, "padding": 16, "borderRadius": "var(--xh-shape-surface)" } as CSSProperties}
        >
          <XhButton>发布</XhButton>
          <XhButton variant="outline">取消</XhButton>
          <XhButton variant="ghost">稍后</XhButton>
        </section>
      ))}
    </div>
  );
}
```

```html
<div style="width: 100%; display: grid; gap: 12px">
  <section data-xh-ink="auto" style="--xh-ink-surface: var(--xh-color-orange-500); background: var(--xh-color-orange-500); display: flex; flex-wrap: wrap; align-items: center; gap: 12px; padding: 16px; border-radius: var(--xh-shape-surface)">
    <xh-button><button data-xh-part="root">发布</button></xh-button>
    <xh-button variant="outline"><button data-xh-part="root">取消</button></xh-button>
    <xh-button variant="ghost"><button data-xh-part="root">稍后</button></xh-button>
  </section>
  <section data-xh-ink="auto" style="--xh-ink-surface: var(--xh-color-teal-300); background: var(--xh-color-teal-300); display: flex; flex-wrap: wrap; align-items: center; gap: 12px; padding: 16px; border-radius: var(--xh-shape-surface)">
    <xh-button><button data-xh-part="root">发布</button></xh-button>
    <xh-button variant="outline"><button data-xh-part="root">取消</button></xh-button>
    <xh-button variant="ghost"><button data-xh-part="root">稍后</button></xh-button>
  </section>
  <section data-xh-ink="auto" style="--xh-ink-surface: var(--xh-color-purple-700); background: var(--xh-color-purple-700); display: flex; flex-wrap: wrap; align-items: center; gap: 12px; padding: 16px; border-radius: var(--xh-shape-surface)">
    <xh-button><button data-xh-part="root">发布</button></xh-button>
    <xh-button variant="outline"><button data-xh-part="root">取消</button></xh-button>
    <xh-button variant="ghost"><button data-xh-part="root">稍后</button></xh-button>
  </section>
</div>
```

- 没声明域的地方同样用墨色表达描边与淡底：墨色取主题极性（浅色档纯黑、深色档纯白），所以作者自己的彩色区块即使不声明，描边、分隔与淡底也是底色自身的深浅变体，只有文字需要声明域。置灰字属于文字，同样只在域里换成墨色。
- 比例不手填，按「与原中性色对比度相等」求：描边在页面底、画布、缺省面与对话框面上各求一个比例取最大值，哪种面上都不比原中性色淡；淡底只按缺省面求，压在上面的字与焦点环对比度不降。浅色档描边 10.2%、淡底 4.7%；深色档描边 22%、淡底 6.2%。
- 淡底是半透明的，叠在别的淡底上会加深。要盖住下层内容的面（粘性表头、固定列、浮在内容上的钮）取 `-opaque` 档：同一比例的墨色叠在缺省面上的实色。
- 放文字的彩色面避开相对亮度 0.15 – 0.24：neutral 950 与 neutral 50 在这一段都到不了 4.5:1，只有纯黑、纯白勉强达标。品牌色阶 500 落在其中，浅色档的品牌实心因此取 600。
- 域内的品牌实心换成墨色实心，文字取 `--xh-ink-surface`（未提供时取与墨色相反的纯白或纯黑）；选中面换成墨色 12%。语气色保留自己的实心或淡底面。
- 高对比档（`data-contrast="more"`）下域内描边回到实色；强制色下取系统色。
- 浮层经 Portal 渲染到文档末尾，不在域内：弹出的菜单、选择面板保持自己的材质。
- 声明了域的区块，底色取原语（如 `--xh-color-indigo-800`）或在区块外取值。`--xh-bg-brand`、`--xh-fg-default` 这类令牌在域内被改写为墨色，区块用它们画自己的底，底色会随域翻转。

库自己渲染的彩色面自动成为域，不需要声明：实心按钮与实心标签、写了 `tone` 的 Tooltip 里的内容按那块面的底色取墨色（与作者的 `auto` 同一套规则，面自身的底色不变），ImageViewer 的看片层整层是白墨域。把快捷键、分隔线或小徽标放进这些面时，它们的描边与淡底不会是一块不透明的灰。

## 对比度判据

判据写在 `@xihan-ui/tokens` 的 `tests/contrast.spec.ts`，改令牌先过它：

| 组合 | 门槛 |
| --- | --- |
| 正文 / 次要文字对画布、面、淡底 | ≥ 4.5:1（[WCAG 1.4.3](https://www.w3.org/Translations/WCAG21-zh/#contrast-minimum) AA） |
| 焦点环对画布、面、品牌淡底 | ≥ 3:1（[WCAG 1.4.11](https://www.w3.org/Translations/WCAG21-zh/#non-text-contrast)） |
| 品牌淡底上的指示条 | ≥ 3:1 |
| 语气实心底与淡底上的文字 | ≥ 4.5:1，六族 × 明暗逐一核 |
| 控件边界 `--xh-border-control` | 缺省档与装饰边同色（浅色 1.26:1，设计决定）；悬停档按棘轮不许更淡，且必须比静息更重 |
| 高对比档（`data-contrast="more"`）的每一条边界 | 对画布与面都 ≥ 4.5:1 |
| 装饰边 default / subtle / strong | 不在 1.4.11 范围内，但按棘轮钉住，不许悄悄变淡 |
| 禁用文字 | 1.4.3 豁免，只钉住对画布不低于 2.5:1 |

**控件边界这一条是刻意的取舍**：输入框壳、勾选框、单选圈与旁边的浮层面板、卡片描边同一重量，页面里只有一种边线。

| 选择 | 得到 | 代价 |
| --- | --- | --- |
| 缺省档控件边界与装饰边同色（现行） | 页面安静，只有一种边线重量；控件靠占位文字、标签与焦点环辨认 | 控件边界达不到 WCAG 1.4.11 的 3:1 |
| 控件边界缺省 3:1 | 每个输入框都有一道明显更重的边 | 表单密集的页面满屏重边线，与卡片、面板描边打架 |

需要 3:1 以上边界的场景打开高对比档：`data-contrast="more"` 把每一条边界加深到 4.5:1 以上，见[暗黑模式](/design/dark)里的高对比一节。

## 数据色板

图表颜色只经 `--xh-chart-*` 这一层取，按职责分五类，每类只有一种结构：分类（哪个系列）、顺序（大小，漏斗阶段的次序也走它）、发散（高于或低于基线）、语气（好坏，复用语气轴并配图标或文字）、涨跌。图表里的文字不用系列色：数值、标签与图例文字取文字令牌，身份由旁边的色标承担。

### 分类

<XhTokenSwatches prefix="--xh-chart-categorical-" :steps="['1', '2', '3', '4', '5', '6', '7', '8', 'other']" on-prefix="--xh-chart-on-categorical-" compact />

- 8 个色槽按系列在 `series` 里的声明顺序分配，隐藏、筛选、排序都不重新分配。不循环、没有第 9 色：超过 8 个系列时合并成「其他」（`--xh-chart-categorical-other`），或拆成多张小图。
- 单系列用色槽 1；突出一个系列时，其余系列改用 `--xh-chart-deemphasis`。
- 写在色块内部的数值用 `--xh-chart-on-categorical-N`，按对比度在纯白与最深的中性档之间取一个，对色块 ≥ 4.5:1；上面色块里的序号就是用它写的。

**为什么不循环**：第 9 个系列如果复用色槽 1，读者会把两条不相关的线当成同一个系列；超过 8 个系列时颜色本来就分不清，合并或拆图才是可读的做法。

色板不是手挑的。`@xihan-ui/tokens` 的 `build/emit-chart-palette.mjs` 在基础色板上为 8 个色槽搜索色相、顺序与亮暗两套档位，同一份基础色板永远得到同一套结果；`check-chart-palette` 门禁再从 `tokens.css` 复验。缺省色板是浅色调：每个色槽都是基础色板的一档往纯白里在 oklab 里按 90% / 75% / 60% / 45% 混合，柱、扇区、面积这类大块填充读起来轻。基础色板同一档跨色相同一明度，所以色板必须跨档、跨比例取值，相邻色槽之间才有明度差，色觉障碍读者主要靠明度差分辨颜色。亮暗两套各自校验，承载面取各自的 `--xh-bg-surface`：

| 检查 | 门槛 |
| --- | --- |
| 明度带 | OKLCH L：亮色 0.72 – 0.84，暗色 0.68 – 0.80 |
| 彩度带 | 0.07 ≤ C ≤ 0.14：低于下限读成灰，高于上限在亮端发荧光 |
| 对比度 | 每个色槽对承载面 ≥ 1.6:1。浅色调到不了 3:1，系列身份由图例、色块内文字与数据表补偿 |
| 相邻色槽 | 正常视觉 ΔE ≥ 15；红色弱、绿色弱模拟下 ΔE ≥ 8 |
| 前 3 个色槽两两 | 同相邻：散点、气泡这类任意两个标记都可能挨着的形态，只有前 3 个色槽保证两两可分 |
| 任意两色 | 正常视觉 ΔE ≥ 8：隐藏一个系列后，原本不相邻的两色就挨在了一起 |
| 色相分散 | 任意 45° 扇区（8 个色槽的平均间隔）里至多 2 个色槽，同一色系不挤在一起 |
| 离开告警色 | 与 danger 语气每一档的正常视觉 ΔE ≥ 10：图里的红色会被读成告警 |
| 固定顺序 | 亮暗同一色槽同一色相，色槽 1 是品牌色相 |

满足全部检查的排法里，取相邻色槽在两种色觉障碍模拟下最小 ΔE 最大的一种。red 与发红的 orange 被「离开告警色」挡在外面；yellow 整族不取，浅色调的明度带里它在亮色发土黄、在暗色只剩橄榄色。颜色按浏览器在 sRGB 显示器上的画法换算：基础色板的中档允许略出 sRGB 色域，出界的通道逐个截断。色觉障碍的模拟用 Machado–Oliveira–Fernandes 2009（严重度 1.0），与 `@xihan-ui/viz` 校验色板的函数同一口径，使用者可以用它复验自己覆盖后的色板：浅色调传 `tone: 'light'`，缺省按标准明度带（亮色 0.43 – 0.77、暗色 0.48 – 0.67，彩度 ≥ 0.10）判。

**取舍**：浅色调大块填充读起来轻，但对承载面只有 1.6:1 以上，细线与小点不够醒目；需要细线图更醒目时，换一套配色方案或覆盖分类色槽，并用 `@xihan-ui/viz` 复验。

### 配色方案

上面的分类色板是缺省的「多彩分类」。另有三套配色方案，四套都是浅色调，在任意祖先上写 `data-xh-chart-palette` 即把分类色槽与色块内文字整套换掉：写在 `<html>` 上全站生效，写在一个容器或一张图上只换这一块。方案落在令牌层，图表组件、图例、提示框与画布渲染器都不用改，切换时画布跟着重画。

```html
<html data-xh-chart-palette="monochrome">
  …
  <!-- 这一块改回缺省的多彩分类 -->
  <section data-xh-chart-palette="categorical">…</section>
</html>
```

| 取值 | 方案 | 取色 | 适合 |
| --- | --- | --- | --- |
| `categorical`（缺省） | 多彩分类 | 上一节的 8 个色槽 | 系列多、要一眼分清 |
| `monochrome` | 主题单色 | 品牌色阶由深到浅：亮色从 500 起逐档变浅，末两档再往承载面里混；暗色从 300 起往深走 | 仪表盘与指标卡统一成主题色；随 `data-brand` 换色 |
| `brand` | 柔和品牌 | 品牌色相两侧的冷色一族加一抹粉，与多彩分类同样往纯白里混出浅色调，同一色相至多取两档 | 品牌感强、又要比单色好分辨 |
| `muted` | 莫兰迪柔彩 | 基础色往浅灰（中性 300）里在 oklab 里按 35% / 50% / 65% 混合，带灰的浅色，彩度压到 0.035 – 0.10 | 信息密集或偏克制的页面 |

<XhTokenSwatches prefix="--xh-chart-palette-monochrome-" :steps="['1', '2', '3', '4', '5', '6', '7', '8']" on-prefix="--xh-chart-palette-monochrome-on-" label="主题单色" compact />
<XhTokenSwatches prefix="--xh-chart-palette-brand-" :steps="['1', '2', '3', '4', '5', '6', '7', '8']" on-prefix="--xh-chart-palette-brand-on-" label="柔和品牌" compact />
<XhTokenSwatches prefix="--xh-chart-palette-muted-" :steps="['1', '2', '3', '4', '5', '6', '7', '8']" on-prefix="--xh-chart-palette-muted-on-" label="莫兰迪柔彩" compact />

三套方案同样由生成器算出、由门禁从 `tokens.css` 复验，各有自己的规则：

| 方案 | 与多彩分类不同的检查 |
| --- | --- |
| 主题单色 | 只靠明度区分：色相随品牌、对承载面的对比度逐档递减、色槽 1 ≥ 1.6:1、前 4 个色槽相邻 ΔE ≥ 5。浅档更弱，由图例、提示框与数据表补偿；系列超过 4 个时换多彩分类 |
| 柔和品牌 | 明度带、彩度带与对比度同多彩分类；不查色相分散；冷色一族挤在亮端，相邻色槽放宽到正常视觉 ΔE ≥ 12、色觉障碍 ≥ 6；同一色相的两档只差一档明度，任意两色放宽到 ΔE ≥ 7 |
| 莫兰迪柔彩 | 彩度 0.035 – 0.10；明度带亮色 0.70 – 0.82、暗色 0.64 – 0.76；对比度同多彩分类；相邻正常视觉 ΔE ≥ 12、色觉障碍 ≥ 6；任意两色 ≥ 8；任意 45° 扇区至多 3 个色槽 |

离开告警色与色块内文字 ≥ 4.5:1 三套都照常检查。顺序色阶本来就是品牌色相，`data-brand` 换色时一起换，不随方案切换。

### 顺序与发散

<XhTokenSwatches prefix="--xh-chart-sequential-" :steps="['start', 'mid', 'end']" label="顺序：大小" compact auto-ink />
<XhTokenSwatches prefix="--xh-chart-diverging-" :steps="['negative', 'center', 'positive']" label="发散：高于 / 低于基线" compact auto-ink />

- 顺序：浅色调，单色相由浅到深，亮色锚点取品牌 50 / 300 / 500，小值贴近承载面，终点仍 ≥ 3:1；暗色下锚点翻转。压在色块上的文字（层级图按值着色时的名字）按段取 `--xh-chart-on-sequential-low` / `-high`：亮色两段都写正文色，暗色高段贴近亮端、写承载面色。漏斗图的阶段第一段取终点、逐段变浅，退到色阶的 30% 为止，`palette` 换色相。标记只带自己在色阶上的位置，皮肤用 `color-mix(in oklch, …)` 在锚点之间插值，切换主题时颜色跟着令牌走，不由脚本算色。
- 发散：amber 与 blue 两臂同档（亮色 500、暗色 400），同一幅度读起来一样重；两端仍 ≥ 3:1；中点是贴近承载面的中性色。插值用 `in oklab`：中点没有色相，oklch 插值会绕着色相环走出一段杂色。

### 涨跌与图表家具

<XhTokenTable
  kind="color"
  :names="['--xh-chart-rise', '--xh-chart-fall', '--xh-chart-deemphasis', '--xh-chart-surface', '--xh-chart-grid', '--xh-chart-axis', '--xh-chart-label', '--xh-chart-crosshair', '--xh-chart-band-highlight']"
  :notes="{
    '--xh-chart-rise': '上涨：缺省成功色相往纯白里混出的浅色调',
    '--xh-chart-fall': '下跌：缺省危险色相的浅色调，与上涨在色觉障碍模拟下靠明度拉开',
    '--xh-chart-deemphasis': '强调一个系列时其余系列的颜色，比任何色槽都弱',
    '--xh-chart-surface': '承载面：相邻填充之间的间隙与点外的描边环取它，放进淡底容器时由宿主改写',
    '--xh-chart-grid': '网格线，内部分隔；高对比档升到装饰边',
    '--xh-chart-axis': '轴线与刻度线；高对比档升到强调边',
    '--xh-chart-label': '轴标签与数据标签',
    '--xh-chart-crosshair': '折线图的十字准线',
    '--xh-chart-band-highlight': '柱图按类目悬停时整条类目带的淡底',
  }"
/>

涨跌缺省绿涨红跌，两色都是往纯白里混出的浅色调，对承载面 ≥ 1.6:1、在色觉障碍模拟下靠明度拉开。要换成红涨绿跌，在主题边界上对调两支令牌，混合比例保持不变，两色的对比度与可分性就仍然成立：

```css
:root,
[data-theme="light"] {
  --xh-chart-rise: color-mix(in oklab, var(--xh-color-danger-600) 70%, var(--xh-color-neutral-0));
  --xh-chart-fall: color-mix(in oklab, var(--xh-color-success-600) 50%, var(--xh-color-neutral-0));
}

[data-theme="dark"] {
  --xh-chart-rise: color-mix(in oklab, var(--xh-color-danger-600) 80%, var(--xh-color-neutral-0));
  --xh-chart-fall: color-mix(in oklab, var(--xh-color-success-600) 60%, var(--xh-color-neutral-0));
}
```

### 按颜色点名的色板轴

热力图、直角坐标图、层级图与漏斗图这类按颜色点名的组件走 `palette` 属性（投影成 `data-palette`），取值是基础色板的十二个色相加 `gray`，点名的颜色落在色阶满档的一端。色阶从 `--xh-bg-subtle` 到满档逐档明度严格单调，明暗两套都验过。更多颜色点名的场景直接取基础色板。

## 相关

- [暗黑模式](/design/dark)：语义角色怎么翻转
- [主题设计器](/design/theme-designer)：挑品牌色并导出接入代码
- [设计令牌与主题](/guide/theme) · [皮肤与样式分层](/guide/styling)
