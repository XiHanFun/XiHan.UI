来源：https://ui.docs.xihanfun.com/components/typography

# Typography 排印

用于组织标题、正文和富文本内容。

<div class="xh-resource-links">
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/engine/headless/src/typography" target="_blank" rel="noreferrer">Headless</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/blob/dev/ui/packages/design/styles/css/typography.css" target="_blank" rel="noreferrer">Styles</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/adapters/vue/src/components/typography" target="_blank" rel="noreferrer">Vue</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/adapters/react/src/components/typography" target="_blank" rel="noreferrer">React</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/blob/dev/ui/packages/adapters/web-components/src/elements/typography.ts" target="_blank" rel="noreferrer">Web Components</a>
</div>

## 用法

组合标题和正文

```vue
<script setup lang="ts">
import { XhTypographyHeading, XhTypographyLink, XhTypographyParagraph, XhTypographyRoot } from "@xihan-ui/vue";
</script>

<template>
  <XhTypographyRoot>
    <XhTypographyHeading as="h3" :level="3">构建一致的产品体验</XhTypographyHeading>
    <XhTypographyParagraph>
      使用清晰的层级和舒适的行距组织内容。<XhTypographyLink href="#">阅读设计指南</XhTypographyLink>
    </XhTypographyParagraph>
  </XhTypographyRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhTypographyHeading, XhTypographyLink, XhTypographyParagraph, XhTypographyRoot } from "@xihan-ui/react";

export default function Demo(): ReactNode {
  return (
    <XhTypographyRoot>
      <XhTypographyHeading as="h3" level={3}>构建一致的产品体验</XhTypographyHeading>
      <XhTypographyParagraph>
        使用清晰的层级和舒适的行距组织内容。
        <XhTypographyLink href="#">阅读设计指南</XhTypographyLink>
      </XhTypographyParagraph>
    </XhTypographyRoot>
  );
}
```

```html
<xh-typography>
  <div data-xh-part="root">
    <h3 data-xh-part="heading" level="3">构建一致的产品体验</h3>
    <p data-xh-part="paragraph">
      使用清晰的层级和舒适的行距组织内容。<a data-xh-part="link" href="#">阅读设计指南</a>
    </p>
  </div>
</xh-typography>
```

## 组件结构

加粗的是必需部件。

`data-scope="typography"`：**`root`** · `heading` · `paragraph` · `text` · `link` · `prose`

## 示例

### 标题层级

设置标题的视觉层级

```vue
<script setup lang="ts">
import { XhTypographyHeading, XhTypographyRoot } from "@xihan-ui/vue";

const headings = [
  { level: 1, label: "一级标题" },
  { level: 2, label: "二级标题" },
  { level: 3, label: "三级标题" },
  { level: 4, label: "四级标题" },
  { level: 5, label: "五级标题" },
  { level: 6, label: "六级标题" },
] as const;
</script>

<template>
  <XhTypographyRoot>
    <XhTypographyHeading v-for="heading in headings" :key="heading.level" :level="heading.level">
      {{ heading.label }}
    </XhTypographyHeading>
  </XhTypographyRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhTypographyHeading, XhTypographyRoot } from "@xihan-ui/react";

const headings = [
  { level: 1, label: "一级标题" },
  { level: 2, label: "二级标题" },
  { level: 3, label: "三级标题" },
  { level: 4, label: "四级标题" },
  { level: 5, label: "五级标题" },
  { level: 6, label: "六级标题" },
] as const;

export default function Demo(): ReactNode {
  return (
    <XhTypographyRoot>
      {headings.map(heading => (
        <XhTypographyHeading key={heading.level} level={heading.level}>
          {heading.label}
        </XhTypographyHeading>
      ))}
    </XhTypographyRoot>
  );
}
```

```html
<xh-typography>
  <div data-xh-part="root">
    <p data-xh-part="heading" level="1">一级标题</p>
    <p data-xh-part="heading" level="2">二级标题</p>
    <p data-xh-part="heading" level="3">三级标题</p>
    <p data-xh-part="heading" level="4">四级标题</p>
    <p data-xh-part="heading" level="5">五级标题</p>
    <p data-xh-part="heading" level="6">六级标题</p>
  </div>
</xh-typography>
```

### 形态、语气与尺寸

variant 设置正文、辅助、强调与代码样式，链接另用 link 部件；tone 使用语义颜色；size 设置正文大小

```vue
<script setup lang="ts">
import {
  XhTypographyLink,
  XhTypographyParagraph,
  XhTypographyRoot,
  XhTypographyText,
} from "@xihan-ui/vue";

const tones = [
  { tone: "brand", label: "品牌" },
  { tone: "success", label: "成功" },
  { tone: "warning", label: "警告" },
  { tone: "danger", label: "危险" },
  { tone: "info", label: "信息" },
] as const;

const sizes = [
  { size: "sm", label: "小号正文" },
  { size: undefined, label: "默认正文" },
  { size: "lg", label: "大号正文" },
] as const;
</script>

<template>
  <div style="display: grid; gap: var(--xh-space-8)">
    <XhTypographyRoot>
      <XhTypographyParagraph>默认正文</XhTypographyParagraph>
      <XhTypographyParagraph><XhTypographyText variant="muted">辅助信息</XhTypographyText></XhTypographyParagraph>
      <XhTypographyParagraph><XhTypographyText variant="strong">重要内容</XhTypographyText></XhTypographyParagraph>
      <XhTypographyParagraph><XhTypographyText as="code" variant="code">pnpm add @xihan-ui/vue</XhTypographyText></XhTypographyParagraph>
      <XhTypographyParagraph><XhTypographyLink href="#">查看文档</XhTypographyLink></XhTypographyParagraph>
    </XhTypographyRoot>

    <XhTypographyRoot>
      <XhTypographyParagraph v-for="item in tones" :key="item.tone">
        <XhTypographyText :tone="item.tone">{{ item.label }}</XhTypographyText>
      </XhTypographyParagraph>
    </XhTypographyRoot>

    <div style="display: flex; flex-direction: column; gap: var(--xh-space-6)">
      <XhTypographyRoot v-for="s in sizes" :key="s.label" :size="s.size">
        <XhTypographyParagraph>{{ s.label }}</XhTypographyParagraph>
      </XhTypographyRoot>
    </div>
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhTypographyLink,
  XhTypographyParagraph,
  XhTypographyRoot,
  XhTypographyText,
} from "@xihan-ui/react";

const tones = [
  { tone: "brand", label: "品牌" },
  { tone: "success", label: "成功" },
  { tone: "warning", label: "警告" },
  { tone: "danger", label: "危险" },
  { tone: "info", label: "信息" },
] as const;

const sizes = [
  { size: "sm", label: "小号正文" },
  { size: undefined, label: "默认正文" },
  { size: "lg", label: "大号正文" },
] as const;

export default function Demo(): ReactNode {
  return (
    <div style={{ display: "grid", gap: "var(--xh-space-8)" }}>
      <XhTypographyRoot>
        <XhTypographyParagraph>默认正文</XhTypographyParagraph>
        <XhTypographyParagraph><XhTypographyText variant="muted">辅助信息</XhTypographyText></XhTypographyParagraph>
        <XhTypographyParagraph><XhTypographyText variant="strong">重要内容</XhTypographyText></XhTypographyParagraph>
        <XhTypographyParagraph><XhTypographyText as="code" variant="code">pnpm add @xihan-ui/react</XhTypographyText></XhTypographyParagraph>
        <XhTypographyParagraph><XhTypographyLink href="#">查看文档</XhTypographyLink></XhTypographyParagraph>
      </XhTypographyRoot>

      <XhTypographyRoot>
        {tones.map(item => (
          <XhTypographyParagraph key={item.tone}>
            <XhTypographyText tone={item.tone}>{item.label}</XhTypographyText>
          </XhTypographyParagraph>
        ))}
      </XhTypographyRoot>

      <div style={{ display: "flex", flexDirection: "column", gap: "var(--xh-space-6)" }}>
        {sizes.map(s => (
          <XhTypographyRoot key={s.label} size={s.size}>
            <XhTypographyParagraph>{s.label}</XhTypographyParagraph>
          </XhTypographyRoot>
        ))}
      </div>
    </div>
  );
}
```

```html
<div style="display: grid; gap: var(--xh-space-8)">
  <xh-typography>
    <div data-xh-part="root">
      <p data-xh-part="paragraph">默认正文</p>
      <p data-xh-part="paragraph"><span data-xh-part="text" variant="muted">辅助信息</span></p>
      <p data-xh-part="paragraph"><span data-xh-part="text" variant="strong">重要内容</span></p>
      <p data-xh-part="paragraph"><code data-xh-part="text" variant="code">pnpm add @xihan-ui/web-components</code></p>
      <p data-xh-part="paragraph"><a data-xh-part="link" href="#">查看文档</a></p>
    </div>
  </xh-typography>

  <xh-typography>
    <div data-xh-part="root">
      <p data-xh-part="paragraph">
        <span data-xh-part="text" tone="brand">品牌</span>
      </p>
      <p data-xh-part="paragraph">
        <span data-xh-part="text" tone="success">成功</span>
      </p>
      <p data-xh-part="paragraph">
        <span data-xh-part="text" tone="warning">警告</span>
      </p>
      <p data-xh-part="paragraph">
        <span data-xh-part="text" tone="danger">危险</span>
      </p>
      <p data-xh-part="paragraph">
        <span data-xh-part="text" tone="info">信息</span>
      </p>
    </div>
  </xh-typography>

  <div style="display: flex; flex-direction: column; gap: var(--xh-space-6)">
    <xh-typography size="sm">
      <div data-xh-part="root">
        <p data-xh-part="paragraph">小号正文</p>
      </div>
    </xh-typography>

    <xh-typography>
      <div data-xh-part="root">
        <p data-xh-part="paragraph">默认正文</p>
      </div>
    </xh-typography>

    <xh-typography size="lg">
      <div data-xh-part="root">
        <p data-xh-part="paragraph">大号正文</p>
      </div>
    </xh-typography>
  </div>
</div>
```

### 富文本

排版外部 HTML 内容

```vue
<script setup lang="ts">
import { XhTypographyProse, XhTypographyRoot } from "@xihan-ui/vue";

const html = `
  <h3>安装</h3>
  <p>安装 Vue 组件和默认样式。</p>
  <pre><code>pnpm add @xihan-ui/vue @xihan-ui/styles</code></pre>
  <ul><li>组件按需引入</li><li>皮肤整份引入</li></ul>
`;
</script>

<template>
  <XhTypographyRoot>
    <!-- eslint-disable-next-line vue/no-v-text-v-html-on-component -- prose 用于渲染可信 HTML -->
    <XhTypographyProse v-html="html" />
  </XhTypographyRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhTypographyProse, XhTypographyRoot } from "@xihan-ui/react";

const html = `
  <h3>安装</h3>
  <p>安装 React 组件和默认样式。</p>
  <pre><code>pnpm add @xihan-ui/react @xihan-ui/styles</code></pre>
  <ul><li>组件按需引入</li><li>皮肤整份引入</li></ul>
`;

export default function Demo(): ReactNode {
  return (
    <XhTypographyRoot>
      <XhTypographyProse dangerouslySetInnerHTML={{ __html: html }} />
    </XhTypographyRoot>
  );
}
```

```html
<xh-typography>
  <div data-xh-part="root">
    <div data-xh-part="prose">
      <h3>安装</h3>
      <p>安装 Web Components 和默认样式。</p>
      <pre><code>pnpm add @xihan-ui/web-components @xihan-ui/styles</code></pre>
      <ul>
        <li>元素按需注册</li>
        <li>皮肤整份引入</li>
      </ul>
    </div>
  </div>
</xh-typography>
```

### 删除线、下划线与标记

三个开关与形态、语气叠加；需要删除或标出的原生语义时把标签写成 del、mark

```vue
<script setup lang="ts">
import { XhTypographyParagraph, XhTypographyRoot, XhTypographyText } from "@xihan-ui/vue";
</script>

<template>
  <XhTypographyRoot>
    <XhTypographyParagraph>
      现价 ¥129
      <XhTypographyText as="del" variant="muted" strikethrough>原价 ¥199</XhTypographyText>
    </XhTypographyParagraph>
    <XhTypographyParagraph>
      提交前请<XhTypographyText underline>逐项核对</XhTypographyText>收货地址。
    </XhTypographyParagraph>
    <XhTypographyParagraph>
      搜索结果中的<XhTypographyText as="mark" mark>关键词</XhTypographyText>会被标出，
      待确认的条目用<XhTypographyText as="mark" mark tone="warning">警告色标记</XhTypographyText>。
    </XhTypographyParagraph>
  </XhTypographyRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhTypographyParagraph, XhTypographyRoot, XhTypographyText } from "@xihan-ui/react";

export default function Demo(): ReactNode {
  return (
    <XhTypographyRoot>
      <XhTypographyParagraph>
        现价 ¥129
        {" "}
        <XhTypographyText as="del" variant="muted" strikethrough>原价 ¥199</XhTypographyText>
      </XhTypographyParagraph>
      <XhTypographyParagraph>
        提交前请
        <XhTypographyText underline>逐项核对</XhTypographyText>
        收货地址。
      </XhTypographyParagraph>
      <XhTypographyParagraph>
        搜索结果中的
        <XhTypographyText as="mark" mark>关键词</XhTypographyText>
        会被标出，待确认的条目用
        <XhTypographyText as="mark" mark tone="warning">警告色标记</XhTypographyText>
        。
      </XhTypographyParagraph>
    </XhTypographyRoot>
  );
}
```

```html
<xh-typography>
  <div data-xh-part="root">
    <p data-xh-part="paragraph">
      现价 ¥129
      <del data-xh-part="text" variant="muted" strikethrough>原价 ¥199</del>
    </p>
    <p data-xh-part="paragraph">
      提交前请<span data-xh-part="text" underline>逐项核对</span>收货地址。
    </p>
    <p data-xh-part="paragraph">
      搜索结果中的<mark data-xh-part="text" mark>关键词</mark>会被标出，
      待确认的条目用<mark data-xh-part="text" mark tone="warning">警告色标记</mark>。
    </p>
  </div>
</xh-typography>
```

### 渐变字

为标题里的关键词铺品牌渐变；tone 换成语气色板，覆盖槽改写两端颜色与走向

```vue
<script setup lang="ts">
import { XhTypographyHeading, XhTypographyRoot, XhTypographyText } from "@xihan-ui/vue";

const tones = [
  { tone: "success", label: "成功" },
  { tone: "warning", label: "警告" },
  { tone: "danger", label: "危险" },
  { tone: "info", label: "信息" },
] as const;
</script>

<template>
  <XhTypographyRoot>
    <XhTypographyHeading as="h2" :level="1">
      快速、轻量的<XhTypographyText variant="gradient">Headless 组件库</XhTypographyText>
    </XhTypographyHeading>
    <XhTypographyHeading :level="3">
      <template v-for="(item, index) in tones" :key="item.tone">
        <template v-if="index > 0">
          ·
        </template>
        <XhTypographyText variant="gradient" :tone="item.tone">
          {{ item.label }}
        </XhTypographyText>
      </template>
    </XhTypographyHeading>
    <XhTypographyHeading :level="3">
      <XhTypographyText
        variant="gradient"
        style="--xh-typography-gradient-from: var(--xh-color-orange-500); --xh-typography-gradient-to: var(--xh-color-pink-500)"
      >
        日落橙
      </XhTypographyText>
      ·
      <XhTypographyText
        variant="gradient"
        style="--xh-typography-gradient-from: var(--xh-color-purple-500); --xh-typography-gradient-to: var(--xh-color-cyan-500); --xh-typography-gradient-direction: to bottom right"
      >
        极光紫
      </XhTypographyText>
    </XhTypographyHeading>
  </XhTypographyRoot>
</template>
```

```tsx
import type { CSSProperties, ReactNode } from "react";
import { XhTypographyHeading, XhTypographyRoot, XhTypographyText } from "@xihan-ui/react";
import { Fragment } from "react";

const tones = [
  { tone: "success", label: "成功" },
  { tone: "warning", label: "警告" },
  { tone: "danger", label: "危险" },
  { tone: "info", label: "信息" },
] as const;

export default function Demo(): ReactNode {
  return (
    <XhTypographyRoot>
      <XhTypographyHeading as="h2" level={1}>
        快速、轻量的
        <XhTypographyText variant="gradient">Headless 组件库</XhTypographyText>
      </XhTypographyHeading>
      <XhTypographyHeading level={3}>
        {tones.map((item, index) => (
          <Fragment key={item.tone}>
            {index > 0 ? " · " : null}
            <XhTypographyText variant="gradient" tone={item.tone}>{item.label}</XhTypographyText>
          </Fragment>
        ))}
      </XhTypographyHeading>
      <XhTypographyHeading level={3}>
        <XhTypographyText
          variant="gradient"
          style={{
            "--xh-typography-gradient-from": "var(--xh-color-orange-500)",
            "--xh-typography-gradient-to": "var(--xh-color-pink-500)",
          } as CSSProperties}
        >
          日落橙
        </XhTypographyText>
        {" · "}
        <XhTypographyText
          variant="gradient"
          style={{
            "--xh-typography-gradient-from": "var(--xh-color-purple-500)",
            "--xh-typography-gradient-to": "var(--xh-color-cyan-500)",
            "--xh-typography-gradient-direction": "to bottom right",
          } as CSSProperties}
        >
          极光紫
        </XhTypographyText>
      </XhTypographyHeading>
    </XhTypographyRoot>
  );
}
```

```html
<xh-typography>
  <div data-xh-part="root">
    <h2 data-xh-part="heading" level="1">
      快速、轻量的<span data-xh-part="text" variant="gradient">Headless 组件库</span>
    </h2>
    <p data-xh-part="heading" level="3">
      <span data-xh-part="text" variant="gradient" tone="success">成功</span>
      ·
      <span data-xh-part="text" variant="gradient" tone="warning">警告</span>
      ·
      <span data-xh-part="text" variant="gradient" tone="danger">危险</span>
      ·
      <span data-xh-part="text" variant="gradient" tone="info">信息</span>
    </p>
    <p data-xh-part="heading" level="3">
      <span
        data-xh-part="text"
        variant="gradient"
        style="--xh-typography-gradient-from: var(--xh-color-orange-500); --xh-typography-gradient-to: var(--xh-color-pink-500)"
      >日落橙</span>
      ·
      <span
        data-xh-part="text"
        variant="gradient"
        style="--xh-typography-gradient-from: var(--xh-color-purple-500); --xh-typography-gradient-to: var(--xh-color-cyan-500); --xh-typography-gradient-direction: to bottom right"
      >极光紫</span>
    </p>
  </div>
</xh-typography>
```

## 设计指引

### 何时使用

- 展示文章、说明、条款或消息正文。
- 统一标题层级、段落间距和行宽。
- 为标题、品牌名称或关键词铺渐变强调。

### 何时不用

- 单行标签或简短提示直接使用文本。
- 需要限制长文本行数时，使用[文本截断](./truncate)。
- Markdown 内容使用 `@xihan-ui/markdown` 渲染后放入 `prose`。

### 相近组件

- [流式正文](./markdown-stream)：把已渲染的 Markdown 块列表投影成带稳定 key 的正文，按块的种类分流（代码块交给代码视图，公式块交给宿主选的公式引擎），边生成边显示，而排印只给静态内容定字号、层级与行宽，外来 HTML 由 `prose` 排版；正文是 AI 回复这类流式生成的内容时选它。
- [代码视图](./code-view)：逐行呈现一段代码，带行号、行高亮、折叠与可选的语法着色，而排印的 `code` 形态只是一段等宽的行内文字；代码自成一块、要行号或要指出某几行时选它。
- [文本截断](./truncate)：按行数裁掉放不下的文字，单行时省略号可以放在中间，真被裁掉时才出现展开钮，而排印不裁内容；文字所在的格子空间固定、只能放一行或几行时选它。

### 特性

- 支持六档标题层级和三档正文尺寸。
- 支持弱化、强调、代码和渐变等文本形态。
- 行内文字另有删除线、下划线与标记三个开关，可与形态、语气叠加；需要删除或标出的原生语义时把标签写成 `del` / `s` / `mark`。
- 支持链接、语气、对齐和字重。
- 渐变字缺省取品牌渐变，`tone` 换成语气色板；两端颜色与走向由 `--xh-typography-gradient-from`、`--xh-typography-gradient-to` 与 `--xh-typography-gradient-direction` 改写。
- 高对比、强制色和打印环境下渐变字退回实色文字。
- `prose` 可直接排版外部 HTML 内容。

### 组合

- 可与[文本高亮](./highlight)和[代码视图](./code-view)组合使用。

### 最佳实践

- 使用 `root` 控制正文最大行宽。
- 根据文档结构选择标题标签，使用 `level` 调整视觉大小。
- 渐变字的两端颜色取明度接近的一对，每个视图只留少量渐变强调。

### 反模式

- 不要仅为了放大文字而改变标题语义。
- 不要在正文中密集放置交互控件。
- 不要给正文、表单标签或长段落铺渐变。

## API 参考

### 产物

| 层 | 值 |
| --- | --- |
| 自定义元素 | `<xh-typography>` |
| Vue / React 组件 | `XhTypographyHeading` `XhTypographyLink` `XhTypographyParagraph` `XhTypographyProse` `XhTypographyRoot` `XhTypographyText` |
| 状态机 | 无，`connect` 直接由 props 算属性 |
| 皮肤 | `@xihan-ui/styles/typography.css` |

### Props

| 属性 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `align` | `TypographyAlign` |  | 对齐：start / center / end / justify，整块正文随之变化。 |
| `size` | `Size` |  | 尺寸：sm / md / lg，整块正文的字号与段间距随之换档。 |
| `weight` | `TypographyWeight` |  | 字重：regular / medium / semibold / bold，整块正文随之变化。 |

### React 适配器 props

只列各组件自己声明的那些：继承自 `ComponentPropsWithRef` 的 DOM 属性不在其中，根组件上与上面 Props 表同名的也不重复列。Vue 的对应物是上面的插槽表。

| React 组件 | 属性 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `XhTypographyHeading` | `level` | `TypographyLevel \| string` |  | 字号档位 1-6，超出范围收敛到边界。 |
| `XhTypographyHeading` | `as` | `ElementType` |  | 渲染为哪个标签，默认 p；需要进入文档大纲时写 h2（或 hN）。 |
| `XhTypographyProse` | `as` | `ElementType` |  | 渲染为哪个标签，默认 div。 |
| `XhTypographyText` | `tone` | `Tone` |  | 语气：决定使用哪族颜色。 |
| `XhTypographyText` | `variant` | `TypographyVariant` |  | 形态：muted 弱化 / strong 加重 / code 等宽 / gradient 渐变。 |
| `XhTypographyText` | `weight` | `TypographyWeight` |  | 字重：regular / medium / semibold / bold，只作用于该段行内文字。 |
| `XhTypographyText` | `strikethrough` | `boolean` |  | 删除线：只画线，表达"已删除"时 as 写 del 或 s。 |
| `XhTypographyText` | `underline` | `boolean` |  | 下划线：只画线，与链接同形。 |
| `XhTypographyText` | `mark` | `boolean` |  | 标记：淡底加同族字色，有 tone 时换成该族；表达"被标出"时 as 写 mark。 |
| `XhTypographyText` | `as` | `ElementType` |  | 渲染为哪个标签，默认 span；需要 code / strong / del / mark 的原生语义时自行写明。 |

### connect API

`getXxxProps()` 返回对应部件的宿主属性。

| 成员 | 类型 | 说明 |
| --- | --- | --- |
| `getRootProps` | `() => T['element']` |  |
| `getHeadingProps` | `(props?: TypographyHeadingProps) => T['element']` |  |
| `getParagraphProps` | `() => T['element']` |  |
| `getTextProps` | `(props?: TypographyTextProps) => T['element']` |  |
| `getLinkProps` | `() => T['element']` |  |
| `getProseProps` | `() => T['element']` | 富文本容器：外来的 HTML（Markdown 渲染结果）铺入其中，样式按标签提供。 |

## 无障碍

### 交互模式

[WAI-ARIA APG](https://www.w3.org/WAI/ARIA/apg/) 没有与之对应的组件模式。什么是 APG 模式见[无障碍与 WAI-ARIA](../concepts/accessibility)，本库怎么在真实浏览器里核对见[无障碍与键盘规格](../guide/a11y)。

### 键盘

无键盘交互（不接收焦点，或焦点行为完全由原生元素提供）。

## 样式参考

### 皮肤

`@xihan-ui/styles/typography.css` 按 `[data-scope="typography"][data-part="root"]` 部件选择器书写，发布产物以挂载类 `.xh-scope-typography` 代替其中的 data-scope（特异性相同），位于 `xihan.components` 层。覆盖样式使用 `xihan.overrides`，部件选择器照常可用。

`forced-colors: active` 下另有一套规则：颜色交给系统，边框与状态标记改用系统色关键字。

### 数据属性

由 `connect` 生成；条件不成立时不输出无值属性。

| 部件 | 属性 | 值 |
| --- | --- | --- |
| `root` | `data-align` | 'start' \| 'end' \| 'center' \| 'justify'（条件成立时才出现） |
| `root` | `data-size` | 'sm' \| 'md' \| 'lg'（条件成立时才出现） |
| `root` | `data-weight` | 'regular' \| 'bold' \| 'medium' \| 'semibold'（条件成立时才出现） |
| `heading` | `data-level` | levelAttr(heading.level) |
| `text` | `data-marked` | ''（条件成立时才出现） |
| `text` | `data-strikethrough` | ''（条件成立时才出现） |
| `text` | `data-tone` | 'brand' \| 'neutral' \| 'success' \| 'warning' \| 'danger' \| 'info'（条件成立时才出现） |
| `text` | `data-underline` | ''（条件成立时才出现） |
| `text` | `data-variant` | 'code' \| 'gradient' \| 'muted' \| 'strong'（条件成立时才出现） |
| `text` | `data-weight` | 'regular' \| 'bold' \| 'medium' \| 'semibold'（条件成立时才出现） |

<!-- xh-component-tokens:start -->
### CSS 变量

本组件公开覆盖槽由独立皮肤的实际消费位生成；默认来源、作用部件和状态均与 CSS 同源。

| 变量 | 部件 | CSS 属性 | 状态 | 默认来源 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `--xh-typography-block-gap` | `heading`<br>`paragraph` | `margin-block-start` | `is([data-part='heading'], [data-part='paragraph'])` | `--xh-_typography-block-gap` | typography 的 heading、paragraph 部件 margin-block-start 覆盖槽。 |
| `--xh-typography-code-bg` | `prose`<br>`text` | `background` | `variant=code`<br>`where(code)` | `--xh-bg-subtle` | typography 的 prose、text 部件 background 覆盖槽。 |
| `--xh-typography-code-fg` | `prose`<br>`text` | `color` | `variant=code`<br>`where(code)` | `--xh-fg-muted` | typography 的 prose、text 部件 color 覆盖槽。 |
| `--xh-typography-code-font` | `prose`<br>`text` | `font-family` | `variant=code`<br>`where(code)`<br>`where(pre)` | `--xh-font-family-mono` | typography 的 prose、text 部件 font-family 覆盖槽。 |
| `--xh-typography-code-font-size` | `prose`<br>`text` | `font-size` | `variant=code`<br>`where(code)`<br>`where(pre)` | `--xh-_typography-code-size` | typography 的 prose、text 部件 font-size 覆盖槽。 |
| `--xh-typography-code-px` | `prose`<br>`text` | `padding-inline` | `variant=code`<br>`where(code)` | `--xh-space-2` | typography 的 prose、text 部件 padding-inline 覆盖槽。 |
| `--xh-typography-code-py` | `prose`<br>`text` | `padding-block` | `variant=code`<br>`where(code)` | `--xh-space-0_5` | typography 的 prose、text 部件 padding-block 覆盖槽。 |
| `--xh-typography-code-radius` | `prose`<br>`text` | `border-radius` | `variant=code`<br>`where(code)` | `--xh-shape-inset` | typography 的 prose、text 部件 border-radius 覆盖槽。 |
| `--xh-typography-fg` | `root` | `color` | `default` | `--xh-fg-default` | typography 的 root 部件 color 覆盖槽。 |
| `--xh-typography-font-size` | `root` | `font-size` | `default` | `--xh-_typography-body-size` | typography 的 root 部件 font-size 覆盖槽。 |
| `--xh-typography-font-weight` | `root` | `font-weight` | `default`<br>`weight=bold`<br>`weight=medium`<br>`weight=regular`<br>`weight=semibold` | `--xh-font-weight-bold`<br>`--xh-font-weight-medium`<br>`--xh-font-weight-regular`<br>`--xh-font-weight-semibold`<br>`--xh-text-body-weight` | typography 的 root 部件 font-weight 覆盖槽。 |
| `--xh-typography-gradient-direction` | `text` | `background-image` | `variant=gradient` | `to right` | typography 的 text 部件 background-image 覆盖槽。 |
| `--xh-typography-gradient-from` | `text` | `background-image` | `variant=gradient` | `--xh-_typography-gradient-from` | typography 的 text 部件 background-image 覆盖槽。 |
| `--xh-typography-gradient-to` | `text` | `background-image` | `variant=gradient` | `--xh-_typography-gradient-to` | typography 的 text 部件 background-image 覆盖槽。 |
| `--xh-typography-heading-fg` | `heading` | `color` | `default` | `--xh-fg-default` | typography 的 heading 部件 color 覆盖槽。 |
| `--xh-typography-heading-font-size` | `heading` | `font-size` | `default`<br>`level=1`<br>`level=2`<br>`level=3`<br>`level=4`<br>`level=5`<br>`level=6` | `--xh-_typography-h1`<br>`--xh-_typography-h2`<br>`--xh-_typography-h3`<br>`--xh-_typography-h4`<br>`--xh-_typography-h5`<br>`--xh-_typography-h6` | typography 的 heading 部件 font-size 覆盖槽。 |
| `--xh-typography-heading-font-weight` | `heading` | `font-weight` | `default` | `--xh-font-weight-medium` | typography 的 heading 部件 font-weight 覆盖槽。 |
| `--xh-typography-heading-gap` | `heading`<br>`paragraph` | `margin-block-start` | `is([data-part='heading'], [data-part='paragraph'])` | `--xh-_typography-heading-gap` | typography 的 heading、paragraph 部件 margin-block-start 覆盖槽。 |
| `--xh-typography-heading-leading` | `heading` | `line-height` | `default` | `--xh-leading-tight` | typography 的 heading 部件 line-height 覆盖槽。 |
| `--xh-typography-leading` | `root` | `line-height` | `default` | `--xh-text-body-leading` | typography 的 root 部件 line-height 覆盖槽。 |
| `--xh-typography-link-fg` | `link`<br>`prose` | `color` | `default`<br>`where(a)` | `--xh-fg-brand` | typography 的 link、prose 部件 color 覆盖槽。 |
| `--xh-typography-link-fg-hover` | `link` | `color` | `@media (hover: hover)`<br>`hover` | `--xh-fg-brand-strong` | typography 的 link 部件 color 覆盖槽。 |
| `--xh-typography-link-radius` | `link`<br>`prose` | `border-radius` | `default`<br>`where(a)` | `--xh-shape-inset` | typography 的 link、prose 部件 border-radius 覆盖槽。 |
| `--xh-typography-link-underline-offset` | `link`<br>`prose` | `text-underline-offset` | `default`<br>`where(a)` | `--xh-space-0_5` | typography 的 link、prose 部件 text-underline-offset 覆盖槽。 |
| `--xh-typography-mark-bg` | `text` | `background` | `marked`<br>`tone` | `--xh-_tone-subtle`<br>`--xh-bg-mark` | typography 的 text 部件 background 覆盖槽。 |
| `--xh-typography-mark-fg` | `text` | `color` | `marked`<br>`tone` | `--xh-_tone-fg`<br>`--xh-fg-default` | typography 的 text 部件 color 覆盖槽。 |
| `--xh-typography-mark-px` | `text` | `padding-inline` | `marked` | `--xh-space-0_5` | typography 的 text 部件 padding-inline 覆盖槽。 |
| `--xh-typography-mark-radius` | `text` | `border-radius` | `marked` | `--xh-shape-inset` | typography 的 text 部件 border-radius 覆盖槽。 |
| `--xh-typography-measure` | `root` | `max-inline-size` | `default` | `--xh-_typography-measure` | typography 的 root 部件 max-inline-size 覆盖槽。 |
| `--xh-typography-prose-block-gap` | `prose` | `margin-block-start` | `where(h1, h2, h3, h4, h5, h6, p, ul, ol, pre, blockquote, table, hr)` | `--xh-_typography-block-gap` | typography 的 prose 部件 margin-block-start 覆盖槽。 |
| `--xh-typography-prose-cell-border` | `prose` | `border-block-end` | `where(th, td)` | `--xh-border-subtle` | typography 的 prose 部件 border-block-end 覆盖槽。 |
| `--xh-typography-prose-cell-px` | `prose` | `padding-inline` | `where(th, td)` | `--xh-space-3` | typography 的 prose 部件 padding-inline 覆盖槽。 |
| `--xh-typography-prose-cell-py` | `prose` | `padding-block` | `where(th, td)` | `--xh-space-2` | typography 的 prose 部件 padding-block 覆盖槽。 |
| `--xh-typography-prose-fg` | `prose` | `color` | `default` | `--xh-fg-default` | typography 的 prose 部件 color 覆盖槽。 |
| `--xh-typography-prose-font-size` | `prose` | `font-size` | `default` | `--xh-_typography-body-size` | typography 的 prose 部件 font-size 覆盖槽。 |
| `--xh-typography-prose-h1` | `prose` | `font-size` | `where(h1)` | `--xh-_typography-h1` | typography 的 prose 部件 font-size 覆盖槽。 |
| `--xh-typography-prose-h2` | `prose` | `font-size` | `where(h2)` | `--xh-_typography-h2` | typography 的 prose 部件 font-size 覆盖槽。 |
| `--xh-typography-prose-h3` | `prose` | `font-size` | `where(h3)` | `--xh-_typography-h3` | typography 的 prose 部件 font-size 覆盖槽。 |
| `--xh-typography-prose-h4` | `prose` | `font-size` | `where(h4)` | `--xh-_typography-h4` | typography 的 prose 部件 font-size 覆盖槽。 |
| `--xh-typography-prose-h5` | `prose` | `font-size` | `where(h5)` | `--xh-_typography-h5` | typography 的 prose 部件 font-size 覆盖槽。 |
| `--xh-typography-prose-h6` | `prose` | `font-size` | `where(h6)` | `--xh-_typography-h6` | typography 的 prose 部件 font-size 覆盖槽。 |
| `--xh-typography-prose-heading-fg` | `prose` | `color` | `where(h1, h2, h3, h4, h5, h6)` | `--xh-fg-default` | typography 的 prose 部件 color 覆盖槽。 |
| `--xh-typography-prose-heading-font-weight` | `prose` | `font-weight` | `where(h1, h2, h3, h4, h5, h6)` | `--xh-font-weight-medium` | typography 的 prose 部件 font-weight 覆盖槽。 |
| `--xh-typography-prose-heading-gap` | `prose` | `margin-block-start` | `where(h1, h2, h3, h4, h5, h6)`<br>`where(h1, h2, h3, h4, h5, h6, p, ul, ol, pre, blockquote, table, hr)` | `--xh-_typography-heading-gap` | typography 的 prose 部件 margin-block-start 覆盖槽。 |
| `--xh-typography-prose-item-gap` | `prose` | `margin-block-start` | `where(li + li)`<br>`where(li)`<br>`where(ul, ol)` | `--xh-space-1` | typography 的 prose 部件 margin-block-start 覆盖槽。 |
| `--xh-typography-prose-leading` | `prose` | `line-height` | `default` | `--xh-text-prose-leading` | typography 的 prose 部件 line-height 覆盖槽。 |
| `--xh-typography-prose-link-fg` | `prose` | `color` | `where(a)` | `--xh-typography-link-fg` | typography 的 prose 部件 color 覆盖槽。 |
| `--xh-typography-prose-link-radius` | `prose` | `border-radius` | `where(a)` | `--xh-typography-link-radius` | typography 的 prose 部件 border-radius 覆盖槽。 |
| `--xh-typography-prose-link-underline-offset` | `prose` | `text-underline-offset` | `where(a)` | `--xh-typography-link-underline-offset` | typography 的 prose 部件 text-underline-offset 覆盖槽。 |
| `--xh-typography-prose-list-ps` | `prose` | `padding-inline-start` | `where(ul, ol)` | `--xh-space-5` | typography 的 prose 部件 padding-inline-start 覆盖槽。 |
| `--xh-typography-prose-pre-bg` | `prose` | `background` | `where(pre)` | `--xh-bg-subtle` | typography 的 prose 部件 background 覆盖槽。 |
| `--xh-typography-prose-pre-p` | `prose` | `padding` | `where(pre)` | `--xh-space-4` | typography 的 prose 部件 padding 覆盖槽。 |
| `--xh-typography-prose-pre-radius` | `prose` | `border-radius` | `where(pre)` | `--xh-shape-surface` | typography 的 prose 部件 border-radius 覆盖槽。 |
| `--xh-typography-prose-quote-border` | `prose` | `border-inline-start` | `where(blockquote)` | `--xh-border-strong` | typography 的 prose 部件 border-inline-start 覆盖槽。 |
| `--xh-typography-prose-quote-fg` | `prose` | `color` | `where(blockquote)` | `inherit` | typography 的 prose 部件 color 覆盖槽。 |
| `--xh-typography-prose-quote-ps` | `prose` | `padding-inline-start` | `where(blockquote)` | `--xh-space-2` | typography 的 prose 部件 padding-inline-start 覆盖槽。 |
| `--xh-typography-prose-rule-border` | `prose` | `border-block-start` | `where(hr)` | `--xh-border-subtle` | typography 的 prose 部件 border-block-start 覆盖槽。 |
| `--xh-typography-prose-strong-font-weight` | `prose` | `font-weight` | `where(strong)` | `--xh-font-weight-medium` | typography 的 prose 部件 font-weight 覆盖槽。 |
| `--xh-typography-prose-th-font-weight` | `prose` | `font-weight` | `where(th)` | `--xh-font-weight-semibold` | typography 的 prose 部件 font-weight 覆盖槽。 |
| `--xh-typography-text-fg-muted` | `text` | `color` | `variant=muted` | `--xh-fg-muted` | typography 的 text 部件 color 覆盖槽。 |
| `--xh-typography-text-fg-tone` | `text` | `color` | `tone` | `--xh-_tone-fg` | typography 的 text 部件 color 覆盖槽。 |
| `--xh-typography-text-font-weight` | `text` | `font-weight` | `variant=strong` | `--xh-font-weight-medium` | typography 的 text 部件 font-weight 覆盖槽。 |
| `--xh-typography-text-underline-offset` | `text` | `text-underline-offset` | `underline` | `--xh-space-0_5` | typography 的 text 部件 text-underline-offset 覆盖槽。 |
<!-- xh-component-tokens:end -->

### 动效

动效角色：状态（见[动效规范](../design/motion#角色)）。

`color` 走 `transition` 过渡。时长与缓动读[动效令牌](../guide/motion)，改令牌即改全局节奏。

系统开启减弱动效时由令牌层统一收敛，皮肤不另作判断。

### 响应式

皮肤另按输入能力分档：`hover: hover`：同一份皮肤在触屏与带指针的设备上不一样，与视口宽度无关。

### RTL

皮肤用逻辑属性排布（`inline-start` 一族），`dir="rtl"` 下自动镜像。
