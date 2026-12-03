来源：https://ui.docs.xihanfun.com/runtime/code-highlight

# 代码着色

`@xihan-ui/code-highlight` 是着色端口 `HighlighterPort` 的自研实现：粗粒度词法着色，零第三方依赖。[代码视图](../components/code-view)组件不认识任何具体的着色器，只认这个端口；装上这个包它就自动着色，换成别的实现也只是换一个对象。

## 概念

端口只有一个方法：给一段代码和语言标注，返回一串记号，或者返回 `null` 表示这一次不着色。

```ts
type CodeTokenKind = "plain" | "comment" | "string" | "number" | "keyword" | "punctuation";

interface CodeToken {
  readonly text: string;
  readonly kind: CodeTokenKind;
}

interface HighlighterPort {
  highlight: (code: string, lang: string) => readonly CodeToken[] | null;
}
```

两条约定：`highlight` 必须是同步纯函数，组件在渲染期调用它，不能等 Promise；返回 `null` 是合法结果，不是错误，组件据此原样渲染纯文本。记号只带种类，配色全交给皮肤按种类上色。

> 图：代码视图的 highlighter 三种取值，经端口切成记号，再由皮肤按种类上色

### 区分范围

只区分五类：注释、字符串、数字、关键字、标点。标识符、空白与不在标点表里的字符合成 `plain` 记号，不另上色。

类型名、函数名、属性名这类需要语法树才能区分的内容一概不分：那属于 TextMate 语法一档的工作，本实现不追求。因此同一段代码在这里与在编辑器里的显示不会完全相同，这是预期内的。

这条端口存在的理由：库不替使用方决定是否为语法高亮付出额外的体积与异步加载。默认提供一个够用且没有额外代价的实现，对文档里偶尔出现一段代码的场景足够；要构建代码编辑器一类精度要求更高的界面时，把自己选的着色器包装成同一个形状接进来，组件侧不用改。

## 安装

它是各适配器的可选 peer，不随适配器一起安装：

```bash
pnpm add @xihan-ui/code-highlight
```

## 快速开始

装上之后，代码视图不写 `highlighter` 也会着色：组件在需要时按需动态导入这个包，模块到达后重渲一次。没有安装时渲染纯文本，不报错。

::: code-group

```vue [Vue]
<script setup lang="ts">
import { XhCodeViewCode, XhCodeViewPre, XhCodeViewRoot } from "@xihan-ui/vue";

const code = `const answer = 42 // 注释`;
</script>

<template>
  <!-- 静态代码要写 complete，否则按「还在生长」处理，不着色 -->
  <XhCodeViewRoot :code="code" lang="ts" complete>
    <XhCodeViewPre>
      <XhCodeViewCode />
    </XhCodeViewPre>
  </XhCodeViewRoot>
</template>
```

```tsx [React]
import { XhCodeViewCode, XhCodeViewPre, XhCodeViewRoot } from "@xihan-ui/react";

const code = `const answer = 42 // 注释`;

export function Snippet() {
  // 静态代码要写 complete，否则按「还在生长」处理，不着色
  return (
    <XhCodeViewRoot code={code} lang="ts" complete>
      <XhCodeViewPre>
        <XhCodeViewCode />
      </XhCodeViewPre>
    </XhCodeViewRoot>
  );
}
```

```html [Web Components]
<!-- 静态代码要写 complete，否则按「还在生长」处理，不着色 -->
<xh-code-view code="const answer = 42 // 注释" code-lang="ts" complete>
  <div data-xh-part="root">
    <pre data-xh-part="pre"><code data-xh-part="code"></code></pre>
  </div>
</xh-code-view>
```

:::

也可以显式建一个交给组件，或者直接拿记号自己渲染：

```ts
import { createHighlighter } from "@xihan-ui/code-highlight";

const highlighter = createHighlighter();
highlighter.highlight(`const a = "x" // hi`, "ts");
// [
//   { text: "const", kind: "keyword" },
//   { text: " a ", kind: "plain" },
//   { text: "=", kind: "punctuation" },
//   { text: " ", kind: "plain" },
//   { text: "\"x\"", kind: "string" },
//   { text: " ", kind: "plain" },
//   { text: "// hi", kind: "comment" },
// ]
```

```vue
<script setup lang="ts">
import { XhCodeViewCode, XhCodeViewPre, XhCodeViewRoot } from "@xihan-ui/vue";

const manifest = `# 部署清单
image: xihan/ui:latest
replicas: 2
env:
  - name: MODE
    value: production`;

// 端口只有一个方法：给代码与语言，返回记号序列；返回 null 表示这一次不着色
const yamlComments = {
  highlight(code: string, lang: string) {
    if (lang !== "yaml")
      return null;
    return code
      .split(/(#[^\n]*)/)
      .filter(text => text !== "")
      .map(text => ({
        text,
        kind: text.startsWith("#") ? ("comment" as const) : ("plain" as const),
      }));
  },
};
</script>

<template>
  <div style="display: grid; gap: 12px">
    <!-- 自带的着色实现不认识 yaml，退回纯文本；不着色是合法结果 -->
    <XhCodeViewRoot :code="manifest" lang="yaml" complete style="inline-size: 100%;">
      <XhCodeViewPre>
        <XhCodeViewCode />
      </XhCodeViewPre>
    </XhCodeViewRoot>

    <!-- 换成自己的实现：只把注释挑出来 -->
    <XhCodeViewRoot
      :code="manifest"
      lang="yaml"
      complete
      :highlighter="yamlComments"
      style="inline-size: 100%;"
    >
      <XhCodeViewPre>
        <XhCodeViewCode />
      </XhCodeViewPre>
    </XhCodeViewRoot>

    <!-- 显式 null：一个记号都不产，每行就一个文本节点 -->
    <XhCodeViewRoot
      :code="manifest"
      lang="yaml"
      complete
      :highlighter="null"
      style="inline-size: 100%;"
    >
      <XhCodeViewPre>
        <XhCodeViewCode />
      </XhCodeViewPre>
    </XhCodeViewRoot>
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhCodeViewCode, XhCodeViewPre, XhCodeViewRoot } from "@xihan-ui/react";

const manifest = `# 部署清单
image: xihan/ui:latest
replicas: 2
env:
  - name: MODE
    value: production`;

// 端口只有一个方法：给代码与语言，返回记号序列；返回 null 表示这一次不着色
const yamlComments = {
  highlight(code: string, lang: string) {
    if (lang !== "yaml")
      return null;
    return code
      .split(/(#[^\n]*)/)
      .filter(text => text !== "")
      .map(text => ({
        text,
        kind: text.startsWith("#") ? ("comment" as const) : ("plain" as const),
      }));
  },
};

export default function Demo(): ReactNode {
  return (
    <div style={{ display: "grid", gap: "12px" }}>
      {/* 自带的着色实现不认识 yaml，退回纯文本；不着色是合法结果 */}
      <XhCodeViewRoot code={manifest} lang="yaml" complete style={{ inlineSize: "100%" }}>
        <XhCodeViewPre>
          <XhCodeViewCode />
        </XhCodeViewPre>
      </XhCodeViewRoot>

      {/* 换成自己的实现：只把注释挑出来 */}
      <XhCodeViewRoot
        code={manifest}
        lang="yaml"
        complete
        highlighter={yamlComments}
        style={{ inlineSize: "100%" }}
      >
        <XhCodeViewPre>
          <XhCodeViewCode />
        </XhCodeViewPre>
      </XhCodeViewRoot>

      {/* 显式 null：一个记号都不产，每行就一个文本节点 */}
      <XhCodeViewRoot
        code={manifest}
        lang="yaml"
        complete
        highlighter={null}
        style={{ inlineSize: "100%" }}
      >
        <XhCodeViewPre>
          <XhCodeViewCode />
        </XhCodeViewPre>
      </XhCodeViewRoot>
    </div>
  );
}
```

```html
<div style="display: grid; gap: 12px">
  <!-- 自带的着色实现不认识 yaml，退回纯文本；不着色是合法结果 -->
  <xh-code-view
    code="# 部署清单
image: xihan/ui:latest
replicas: 2
env:
  - name: MODE
    value: production"
    code-lang="yaml"
    complete
    style="inline-size: 100%"
  >
    <div data-xh-part="root">
      <pre data-xh-part="pre"><code data-xh-part="code"></code></pre>
    </div>
  </xh-code-view>

  <!-- 换成自己的实现：只把注释挑出来 -->
  <xh-code-view
    id="code-view-highlighter-custom"
    code="# 部署清单
image: xihan/ui:latest
replicas: 2
env:
  - name: MODE
    value: production"
    code-lang="yaml"
    complete
    style="inline-size: 100%"
  >
    <div data-xh-part="root">
      <pre data-xh-part="pre"><code data-xh-part="code"></code></pre>
    </div>
  </xh-code-view>

  <!-- 显式 null：一个记号都不产，每行就一个文本节点 -->
  <xh-code-view
    id="code-view-highlighter-off"
    code="# 部署清单
image: xihan/ui:latest
replicas: 2
env:
  - name: MODE
    value: production"
    code-lang="yaml"
    complete
    style="inline-size: 100%"
  >
    <div data-xh-part="root">
      <pre data-xh-part="pre"><code data-xh-part="code"></code></pre>
    </div>
  </xh-code-view>
</div>

<script type="module">
  // 对象值走不了 HTML 属性，着色端口只能用 property 赋值
  const yamlComments = {
    highlight(code, lang) {
      if (lang !== "yaml") return null;
      return code
        .split(/(#[^\n]*)/)
        .filter((text) => text !== "")
        .map((text) => ({ text, kind: text.startsWith("#") ? "comment" : "plain" }));
    },
  };

  // 它不是响应式字段，元素已经渲过一轮之后赋值要自己要求一次重渲
  const custom = document.getElementById("code-view-highlighter-custom");
  custom.highlighter = yamlComments;
  custom.requestUpdate();

  const off = document.getElementById("code-view-highlighter-off");
  off.highlighter = null;
  off.requestUpdate();
</script>
```

## 详细用法

### 导出一览

| 导出 | 签名 | 说明 |
| --- | --- | --- |
| `createHighlighter` | `() => HighlighterPort` | 建一个着色器。空串、超过 `HIGHLIGHT_MAX_LENGTH` 的代码、认不出的语言都返回 `null` |
| `langSpecOf` | `(lang: string) => LangSpec \| null` | 按语言标注查词法规格，先去掉首尾空白再转小写；认不出返回 `null` |
| `tokenizeCode` | `(code: string, spec: LangSpec) => readonly CodeToken[]` | 按给定规格切记号，不做长度检查 |
| `HIGHLIGHT_MAX_LENGTH` | `number` | 着色的长度上限，只读 |
| `LangSpec` | 类型 | 词法规格，见下文 |

### 支持的语言

`langSpecOf(lang)` 认得的标注即受支持的语言，大小写与首尾空白不敏感：

| 标注 | 词法规格 | 说明 |
| --- | --- | --- |
| `javascript` `js` `jsx` `typescript` `ts` `tsx` `mjs` `cjs` | JavaScript / TypeScript | `//` 与 `/* */` 注释，单引号、双引号与反引号，关键字含 TypeScript 的类型关键字 |
| `python` `py` | Python | `#` 注释，单双引号 |
| `json` `jsonc` | JSON | 只认双引号字符串与 `true` `false` `null`；`jsonc` 用同一份规格，里面的注释不会认成注释 |
| `bash` `sh` `shell` `zsh` | Shell | `#` 注释，常用内建命令算关键字 |
| `sql` | SQL | `--` 与 `/* */` 注释，字符串不认反斜杠转义，关键字不分大小写 |
| `css` `scss` `less` | CSS | `/* */` 注释，`important`、`media` 等几个词算关键字 |
| `html` `xml` `vue` `svg` | 标记语言 | 只分注释、字符串与标点，没有关键字 |
| `go` `golang` | Go | `//` 与 `/* */` 注释，反引号字符串 |
| `rust` `rs` | Rust | 关键字含常用的基本类型名 |
| `java` `kotlin` `kt` | Java | Kotlin 借用 Java 的关键字表 |
| `csharp` `cs` `c#` | C# | `//` 与 `/* */` 注释 |

语言表是固定的，没有注册新语言的入口；要支持别的语言，见[扩展与二次开发](#扩展与二次开发)。认不出的标注（包括代码视图在没写 `lang` 时用的 `plaintext`）返回 `null`，代码原样渲染。

### 词法规格

```ts
interface LangSpec {
  readonly keywords: ReadonlySet<string>; // 关键字
  readonly caseInsensitive?: boolean; // 关键字不分大小写：表里写小写，比对前把词转成小写；缺省区分
  readonly lineComment: readonly string[]; // 行注释的起始串，可以有多种
  readonly blockComment?: readonly [string, string]; // 块注释的起止串
  readonly quotes: readonly string[]; // 字符串的引号字符，起止同字符
  readonly escape: boolean; // 字符串里是否认反斜杠转义
}
```

词法器单趟扫描、从不回溯，耗时随长度线性增长。识别顺序是块注释、行注释、字符串、数字、标识符（是关键字就单独成记号）、标点；相邻的 `plain` 文字合成一个记号，不会一个字符一个 `span`。几个细节：

- 数字认十六进制、小数、指数与下划线分隔。
- 标识符的首字符可以是字母、下划线、美元符，以及任何非 ASCII 字符，中文变量名照样算一个词。
- 未闭合的字符串与注释一路吃到结尾并保持自己的种类：流式输出里半截代码不会因为引号还没配上就整段变色。

### 长度上限

超过 `HIGHLIGHT_MAX_LENGTH` 的代码直接返回 `null`。着色是同步的，超长输入会阻塞主线程，与其卡顿不如不着色。这个常量导出只为可读，不能修改；确实要给超长代码着色，应当放到 worker 里做。

### 在代码视图里的三种取值

| `highlighter` | 行为 |
| --- | --- |
| 不传 | 按需动态导入 `@xihan-ui/code-highlight`。模块不存在时退回纯文本；模块存在但加载或初始化失败时照常抛出，不悄悄吞掉 |
| 一个 `HighlighterPort` | 用你给的实现 |
| `null` | 关闭着色，也不去请求默认模块 |

Web Components 的 `highlighter` 是对象，只能经 property 赋值；它不是响应式字段，元素渲染过一轮之后再赋值，要接着调一次 `requestUpdate()`：

```js
const view = document.querySelector("xh-code-view");
view.highlighter = myHighlighter;
view.requestUpdate();
```

### 流式与 `complete`

代码视图把 `complete` 不为 `true` 的代码当作还在生长，默认不着色：未闭合的代码随时会变，着色是纯计算但有开销，等闭合后着色一次更合理。确需边生长边着色时打开 `highlightWhileStreaming`。所以**静态代码一定要写 `complete`**，否则即使装了这个包也看不到颜色。

与[流式 Markdown](./markdown) 配合时，把块的 `complete` 原样传给代码视图：围栏一闭合它就为 `true`。

```vue
<script setup lang="ts">
import { XhCodeViewCode, XhCodeViewPre, XhCodeViewRoot } from "@xihan-ui/vue";

// 吐到一半的样子：最后一行断在半个表达式上，围栏也还没闭合
const partial = `const stream = await client.chat({
  model: 'demo',
  messages,
  onToken(token) {
    buffer +=`;
</script>

<template>
  <div style="display: grid; gap: 12px">
    <!-- 语言标注也没吐出来：空白、半截、不认识的一律落到 plaintext -->
    <XhCodeViewRoot :code="partial" :complete="false" style="inline-size: 100%;">
      <XhCodeViewPre>
        <XhCodeViewCode />
      </XhCodeViewPre>
    </XhCodeViewRoot>

    <!-- 打开开关：半截代码也按当前词法着色，每来一个字符可能重新分色 -->
    <XhCodeViewRoot
      :code="partial"
      lang="typescript"
      :complete="false"
      highlight-while-streaming
      style="inline-size: 100%;"
    >
      <XhCodeViewPre>
        <XhCodeViewCode />
      </XhCodeViewPre>
    </XhCodeViewRoot>
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhCodeViewCode, XhCodeViewPre, XhCodeViewRoot } from "@xihan-ui/react";

// 吐到一半的样子：最后一行断在半个表达式上，围栏也还没闭合
const partial = `const stream = await client.chat({
  model: 'demo',
  messages,
  onToken(token) {
    buffer +=`;

export default function Demo(): ReactNode {
  return (
    <div style={{ display: "grid", gap: "12px" }}>
      {/* 语言标注也没吐出来：空白、半截、不认识的一律落到 plaintext */}
      <XhCodeViewRoot code={partial} complete={false} style={{ inlineSize: "100%" }}>
        <XhCodeViewPre>
          <XhCodeViewCode />
        </XhCodeViewPre>
      </XhCodeViewRoot>

      {/* 打开开关：半截代码也按当前词法着色，每来一个字符可能重新分色 */}
      <XhCodeViewRoot
        code={partial}
        lang="typescript"
        complete={false}
        highlightWhileStreaming
        style={{ inlineSize: "100%" }}
      >
        <XhCodeViewPre>
          <XhCodeViewCode />
        </XhCodeViewPre>
      </XhCodeViewRoot>
    </div>
  );
}
```

```html
<div style="display: grid; gap: 12px">
  <!-- 语言标注也没吐出来：空白、半截、不认识的一律落到 plaintext -->
  <xh-code-view
    code="const stream = await client.chat({
  model: 'demo',
  messages,
  onToken(token) {
    buffer +="
    complete="false"
    style="inline-size: 100%"
  >
    <div data-xh-part="root">
      <pre data-xh-part="pre"><code data-xh-part="code">const stream = await client.chat({
  model: 'demo',
  messages,
  onToken(token) {
    buffer +=</code></pre>
    </div>
  </xh-code-view>

  <!-- 打开开关：半截代码也按当前词法着色，每来一个字符可能重新分色 -->
  <xh-code-view
    code="const stream = await client.chat({
  model: 'demo',
  messages,
  onToken(token) {
    buffer +="
    code-lang="typescript"
    complete="false"
    highlight-while-streaming
    style="inline-size: 100%"
  >
    <div data-xh-part="root">
      <pre data-xh-part="pre"><code data-xh-part="code">const stream = await client.chat({
  model: 'demo',
  messages,
  onToken(token) {
    buffer +=</code></pre>
    </div>
  </xh-code-view>
</div>
```

### 配色

皮肤按记号的 `data-kind` 上色，每一类先取代码视图自己的变量，没设时退到全局语义令牌：

| 种类 | 组件变量 | 没设时 |
| --- | --- | --- |
| `comment` | `--xh-code-view-comment-fg` | `--xh-fg-muted`，斜体 |
| `string` | `--xh-code-view-string-fg` | `--xh-syntax-string` |
| `number` | `--xh-code-view-number-token-fg` | `--xh-syntax-number` |
| `keyword` | `--xh-code-view-keyword-fg`、`--xh-code-view-keyword-font-weight` | `--xh-syntax-keyword`，半粗 |
| `punctuation` | `--xh-code-view-punctuation-fg` | `--xh-fg-subtle` |

整站换一套代码配色改 `--xh-syntax-*` 这组语义令牌；只改某一处代码视图时在它的祖先上设组件变量。

## 进阶与大型项目建议

- **共用一个实例**。`createHighlighter()` 没有状态，整个应用建一个，交给所有代码视图；不传时组件也只请求一次默认模块。
- **按需加载就够了**。默认走动态导入，打包器通常会把这个包拆成单独的块，首屏用不到代码着色的页面不必为它付出体积。
- **长代码放到 worker**。日志、生成的大文件这类超长文本，要么接受纯文本，要么在 worker 里调用 `tokenizeCode` 算好记号，再用一个直接返回结果的端口交给组件。
- **服务端直出**。默认实现是异步到达的，服务端渲染那一刻还拿不到，首屏 HTML 是纯文本；端口本身是纯函数，要首屏就带颜色，显式传入 `createHighlighter()`。

## 扩展与二次开发

**补一门语言**。语言表没有注册口，但词法器与内置实现都公开了：先认自己的语言，其余交给内置实现。

```ts
import type { LangSpec } from "@xihan-ui/code-highlight";
import { createHighlighter, HIGHLIGHT_MAX_LENGTH, tokenizeCode } from "@xihan-ui/code-highlight";

const YAML: LangSpec = {
  keywords: new Set(["true", "false", "null", "yes", "no"]),
  lineComment: ["#"],
  quotes: ["\"", "'"],
  escape: true,
};

const builtin = createHighlighter();

export const highlighter: ReturnType<typeof createHighlighter> = {
  highlight(code, lang) {
    const id = lang.trim().toLowerCase();
    if (id === "yaml" || id === "yml")
      return code.length === 0 || code.length > HIGHLIGHT_MAX_LENGTH ? null : tokenizeCode(code, YAML);
    return builtin.highlight(code, lang);
  },
};
```

**接入更高精度的着色器**。把它的输出映射成上面这几种记号即可；它需要异步加载语法与主题时，就绪前让组件拿 `null`（显示纯文本），就绪后换上新的端口对象触发重渲：

```ts
import { shallowRef } from "vue";

type Port = ReturnType<typeof import("@xihan-ui/code-highlight").createHighlighter>;

// 先给 null：纯文本，不去加载默认实现
export const highlighter = shallowRef<Port | null>(null);

loadMyHighlighter().then((engine) => {
  highlighter.value = {
    highlight: (code, lang) => engine.ready(lang) ? engine.tokens(code, lang) : null,
  };
});
// 模板里 <XhCodeViewRoot :highlighter="highlighter" …>
```

其中 `loadMyHighlighter` 与 `engine` 代表你接入的着色器。皮肤只认这几种 `kind`，更细的类别（函数名、类型名）映射到最接近的一类，或者合进 `plain`。

## 常见问题

**装了包，代码还是没颜色。** 先看 `complete`：没写就按生长中处理，不着色。再看 `lang`：标注不在支持表里会退回纯文本。

**YAML、Markdown 这类语言没颜色。** 不在语言表里，返回 `null` 是预期行为。

**超长文件没颜色。** 超过 `HIGHLIGHT_MAX_LENGTH` 时直接返回 `null`，避免卡住主线程。

## 延伸阅读

- [代码视图](../components/code-view)：端口的消费方
- [流式 Markdown](./markdown)：代码块从哪里来
- [设计令牌与主题](../guide/theme)：`--xh-syntax-*` 这类语义令牌
