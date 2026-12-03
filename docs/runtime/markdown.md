# 流式 Markdown

`@xihan-ui/markdown` 解决一个具体问题：AI 逐 token 输出 Markdown，需要边接收边渲染，且不能每帧重建整段 DOM，重建一次，用户的选区和滚动位置就丢了。它是框架无关的渲染内核：传入截至当前的全文，返回一组带稳定 key、已消毒的块，由[流式正文](../components/markdown-stream)组件或你自己的模板铺到页面上。

## 概念

增量的做法是「冻结前缀」。文本只会往后长，尾部留出前瞻余量之后，前面的块内容不会再变，就把它们冻结进缓存；每次调用只解析冻结边界之后的那一截。流式期间末尾留两块不冻结，流结束后留一块。

<RuntimeMarkdownFreezeDiagram caption="一次 render：冻结的块从缓存原样拿，尾部的块每次重算，还在生长的最后一块 key 恒为 live" />

由此有三条对外的保证：

- **`key` 稳定**。生长中的块恒为 `LIVE_BLOCK_KEY`（值是 `'live'`），定型块由下标与内容摘要拼成。框架据此复用同一份 DOM 只改内容，列表里必须用它作 key，用下标会失去这一保证。
- **`render` 幂等**。同一份全文调用多少次结果都相同，已冻结的块不重渲，所以不需要自己做增量 diff，每帧整份传入即可。
- **`html` 已消毒**。消毒在解析器内部完成，产出可以直接插进 DOM，见[安全](#安全)。

例外只有两种。引用定义写在引用它的块后面时，只把用到那个标签的冻结块就地重渲，key 不变；传入的全文不是上一轮的延长（换了一整段、或者喂了另一条消息），或者上一轮已经 `ended` 而文本又变了，整个缓存连同定义表作废重来。

## 安装

```bash
pnpm add @xihan-ui/markdown
```

它不依赖任何适配器，Vue、React、Web Components 与服务端都能用。

## 快速开始

```ts
import { createStreamRenderer } from "@xihan-ui/markdown";

// 一条消息一个渲染器
const renderer = createStreamRenderer({ idPrefix: `${messageId}-` });

// 每收到一批增量，把截至当前的全文整份传入
let blocks = renderer.render(fullTextSoFar);

// 流结束时告诉它
blocks = renderer.render(fullText, { ended: true });

// 消息被移除时释放缓存
renderer.dispose();
```

块列表交给流式正文组件：

::: code-group

```vue [Vue]
<script setup lang="ts">
import type { MarkdownBlock } from "@xihan-ui/headless";
import { createStreamRenderer } from "@xihan-ui/markdown";
import { XhMarkdownStreamContent, XhMarkdownStreamRoot } from "@xihan-ui/vue";
import { shallowRef } from "vue";

const renderer = createStreamRenderer();
const blocks = shallowRef<readonly MarkdownBlock[]>([]);
const streaming = shallowRef(true);

function onDelta(fullText: string, ended: boolean) {
  blocks.value = renderer.render(fullText, { ended }) as readonly MarkdownBlock[];
  streaming.value = !ended;
}
</script>

<template>
  <XhMarkdownStreamRoot :blocks="blocks" :streaming="streaming">
    <XhMarkdownStreamContent />
  </XhMarkdownStreamRoot>
</template>
```

```tsx [React]
import type { MarkdownBlock } from "@xihan-ui/headless";
import { createStreamRenderer } from "@xihan-ui/markdown";
import { XhMarkdownStreamContent, XhMarkdownStreamRoot } from "@xihan-ui/react";
import { useState } from "react";

export function Answer({ fullText, ended }: { fullText: string; ended: boolean }) {
  const [renderer] = useState(() => createStreamRenderer());
  const blocks = renderer.render(fullText, { ended }) as readonly MarkdownBlock[];
  return (
    <XhMarkdownStreamRoot blocks={blocks} streaming={!ended}>
      <XhMarkdownStreamContent />
    </XhMarkdownStreamRoot>
  );
}
```

```ts [Web Components]
import type { XhMarkdownStreamElement } from "@xihan-ui/web-components/define";
import { createStreamRenderer } from "@xihan-ui/markdown";

// <xh-markdown-stream id="answer"><div data-xh-part="root"><div data-xh-part="content"></div></div></xh-markdown-stream>
const stream = document.getElementById("answer") as XhMarkdownStreamElement;
const renderer = createStreamRenderer();

function onDelta(fullText: string, ended: boolean) {
  stream.blocks = renderer.render(fullText, { ended });
  stream.streaming = !ended;
}
```

:::

React 里在渲染期调用 `render` 是安全的，因为它幂等，同一份全文得到同一组块。

<XhDemo src="markdown-stream/02-streaming" />

## 详细用法

### 导出一览

| 导出 | 签名 | 说明 |
| --- | --- | --- |
| `createStreamRenderer` | `(options?) => StreamRenderer` | 建一个有状态的渲染器，一个实例只喂同一条消息 |
| `LIVE_BLOCK_KEY` | `'live'` | 生长块的固定 key |
| `blockKind` | `(blockSrc) => 'markdown' \| 'code' \| 'math'` | 看单块原文判断种类：围栏开头是 `code`，`$$` 开头是 `math`，其余是 `markdown` |
| `fenceLang` | `(blockSrc) => string \| undefined` | 取围栏的语言标注：只取第一个词，过白名单（字母、数字、`_ + # . -`，最长 24 个字符），转成小写；不匹配返回 `undefined` |
| `isFenceClosed` | `(blockSrc) => boolean` | 围栏块是否已经闭合；不是围栏块返回 `false` |

类型另有 `RenderedBlock`、`RenderedInline`、`RenderOpts`、`StreamRenderer`、`StreamRendererOptions`。后三个辅助函数只看你给的那一块原文，适合在渲染器之外先判断一段文本（比如消息预览里要不要显示「代码」字样）。

### 渲染器

`createStreamRenderer(options)` 的选项：

| 选项 | 缺省 | 说明 |
| --- | --- | --- |
| `bareLinks` | `true` | 正文里裸写的 `http(s)://` 与 `www.` 地址是否成为链接（GFM 扩展自动链接）。CommonMark 本身不认它们，要严格按 CommonMark 渲染时关掉 |
| `idPrefix` | `"md-"` | 脚注锚点 id 的前缀。同一页上有几段正文带脚注时各传一个（例如消息 id），否则脚注与回链会串到别的消息上 |

返回的 `StreamRenderer`：

| 成员 | 说明 |
| --- | --- |
| `render(fullText, opts?)` | 传入截至当前的全文，返回块列表；`\r\n` 与 `\r` 先统一成 `\n` |
| `opts.ended` | 流是否结束。为真时最后一块也按定型处理：不再做未闭合补全，拿到自己的稳定 key |
| `dispose()` | 清空缓存；之后再调 `render` 一律返回空数组 |

### 块

```ts
interface RenderedBlock {
  readonly key: string; // 稳定 key
  readonly kind: "markdown" | "code" | "math" | "html";
  readonly html: string; // 已消毒，可直接插进 DOM
  readonly complete: boolean; // 该块是否已闭合
  readonly lang?: string; // 围栏语言标注，仅 code 块有
  readonly source?: string; // 块正文的原始文本，仅 code 与 math 两种块有
  readonly inlines?: readonly RenderedInline[]; // 行内挂点，没有时缺席
}
```

| 种类 | 什么时候出现 | `html` | `source` |
| --- | --- | --- | --- |
| `markdown` | 标题、段落、列表、引用、表格、分隔线、缩进代码块、脚注定义等 | 这一块的完整 HTML | 无 |
| `code` | 围栏代码块 | 降级用的 `<pre><code class="language-…">` | 剥掉起止围栏后的代码 |
| `math` | `$$` 起头的公式块 | 降级用的段落，内容是 TeX 原文 | 剥掉 `$$` 后的公式 |

类型里还有 `'html'`，渲染器不会产出它：原生 HTML 一律当文本转义，见[安全](#安全)。

`complete` 用于决策。生长块是 `false`，其余都是 `true`；生长块是围栏代码块时，围栏一闭合就变成 `true`，不必等整个流结束。昂贵的渲染（如[代码着色](./code-highlight)）等它为 `true` 再执行，[代码视图](../components/code-view)的 `complete` 与 `highlightWhileStreaming` 两个 prop 即为此保留。

### 生长块的容错

流式中一行还没写完时，生长块的最后一行先按「写完了」渲染，不把原始符号露给读者：

| 写到一半 | 先显示成 |
| --- | --- |
| `**粗`、`*斜`、`~~删` | 补上收尾符，按加粗、斜体、删除线显示 |
| `` `code `` | 补上同样长度的反引号 |
| `你好 **`（开符号后还没有字） | 先不显示这个符号 |
| `[文字` 或 `[文字](半截地址` | 只显示文字，地址写完再成链接 |
| `![`、`[@`、`[^` 起头的图片、引用、脚注 | 整段先不显示 |
| 行尾孤零零的 `$` 或 `$$` | 先不显示 |

只改生长中那一块的最后一行、只影响这一帧；代码块与公式块原样不动，块定型或流结束后按原文严格解析。公式不做补全：金额里的美元符号补成公式反而更糟。

### 未传 `ended` 的后果

不传等同于仍在生长：最后一块按未闭合处理，key 为 `LIVE_BLOCK_KEY`，还套着上面的容错。流结束时必须传 `{ ended: true }`，否则最后一段永远停在生长态，key 也无法确定。

### GFM 扩展与行内挂点

除 CommonMark 外，渲染器认这些 GFM 扩展：删除线、表格、任务列表（`<li data-task>` 里放一个禁用的复选框）、脚注（角标按首次引用编号，链到文末定义）、裸地址自动成链。

<XhDemo src="markdown-stream/06-gfm" />

正文里还有两种行内挂点，记在块的 `inlines` 里：

| 写法 | 挂点 | 字段 |
| --- | --- | --- |
| `[@来源]`、`[@甲; @乙]` | `{ kind: 'citation', sourceIds }` | 来源 id 按书写顺序 |
| `$…$`、行内写的 `$$…$$` | `{ kind: 'math', source, display }` | `source` 是未经转义的 TeX 原文，`display` 区分行内与块级写法 |

`html` 里每个挂点是一个带 `data-md-inline="<下标>"` 的 `span`，下标对应 `inlines` 这张表；占位节点里放着降级内容（引用写来源 id，公式写 TeX 原文），不接管时照常显示。流式正文组件的 `citation` 与 `math` 插槽就是把角标与公式渲进这些占位节点。

<XhDemo src="markdown-stream/07-inline-slots" />

## 安全

消毒位于解析器内部，而不是渲染后再清洗一次：

- **原生 HTML 不透传**。块级与行内的原生 HTML 都当文本转义，`<script>` 显示成字面的 `<script>`。
- **链接与图片地址走协议白名单**。只放行 `http`、`https`、`mailto`、`tel` 以及没有协议的相对路径与锚点；`javascript:` 这类地址不生成链接，原文按文本显示。校验前先去掉不可见字符，并对规范化前后两种写法都检查。
- **语言标注走白名单**。`fenceLang` 不匹配时返回 `undefined`，不会把奇怪的字符写进 `class`。
- **脚注 id 带前缀**。不同消息的脚注各自用 `idPrefix` 隔开，不会互相跳转。

所以把 `html` 交给 `v-html`、`dangerouslySetInnerHTML` 或 `innerHTML` 是安全的，这正是消毒位于解析器内部的意义。还要自己留意的一点：图片照常输出 `<img>`，远程地址会被浏览器加载。不想让模型输出触发对外请求时，用内容安全策略的 `img-src` 限制图片来源，或在块插槽里接管含图片的块。

## 这是一个子集，不是 CommonMark 实现

当前对官方 652 条用例的一致率是 489/652（75.0%），逐节数字在包内的 `tests/commonmark-baseline.json`。

这个数字不是目标，是事实的记录。本包服务于 AI 聊天输出，不是通用 Markdown 渲染，因此不追求满分。包内的测试逐节比对通过数与基线，要求逐字相等：掉了是回归，涨了要重记基线。

### 按设计不通过的

| 节 | 条数 | 原因 |
| --- | --- | --- |
| HTML blocks | 0/44 | 原生 HTML 块不透传 |
| Raw HTML | 7/20 | 行内原生 HTML 不透传，通过的那几条是畸形 HTML，规范本身也要求转义 |

不透传 HTML 是安全约束的代价，也是本包最重要的一条约束，不会为了通过率修改。把这两节摘掉之后的一致率是 482/588（82.0%）。内容来源可信且确实需要透传 HTML 时，本包不适用：换用通用 Markdown 渲染器并自行接入消毒。

### 已知缺口

| 缺口 | 波及 | 说明 |
| --- | --- | --- |
| 列表项内容缩进的判定 | `List items` 35/48、`Lists` 19/26 | 延续行要缩进到标记后内容起始列才属于该项；当前按剥除最多 N 个空格近似，相差一列无法区分 |
| 标题中的换行 | `Link reference definitions` 19/27 | 跨行标题的换行被丢弃，规范要求原样保留在 `title` 属性中 |
| 制表符在列表与引用中的展开 | `Tabs` 6/11 | 行首缩进已按 4 列制表位计算，列表项内容缩进与引用标记后的制表符尚未使用同一套换算 |

缩进代码块已实现，`Indented code blocks` 一节 12/12 全过。它不打断段落：段落续行随手缩进几格仍是这一段的正文，不会突然变成代码块。

## 与组件的配合

渲染块列表首推[流式正文](../components/markdown-stream)组件：把 `render` 的结果交给 `XhMarkdownStreamRoot` 的 `blocks`，组件按 key 铺开、按种类分流，流式光标、完成播报与行内引用、公式的插槽也由它提供。一条助手消息的正文就是它的块列表，典型接法是配合[消息流](../components/message-feed)：

```vue
<XhMessageFeedItem :item-id="message.id" :item-index="index" item-role="assistant">
  <XhMarkdownStreamRoot :blocks="blocks">
    <XhMarkdownStreamContent />
  </XhMarkdownStreamRoot>
</XhMessageFeedItem>
```

不分条、只向下追加的输出（命令回显、构建日志）配合[日志](../components/log)，贴底机制相同。

代码块的 `html` 是一份降级产物，组件不会按它渲染，没人接管时把 `source` 当正文显示。换成代码视图只需一次转交：`source` 交给[代码视图](../components/code-view)的 `code`，`lang` 与 `complete` 原样传入，行号、指定行高亮、超长折叠与闭合后着色都由它负责。用流式正文组件时在它的 `block` 插槽里接管代码块，见[流式正文 · 代码块交给代码视图](../components/markdown-stream#代码块交给代码视图)。

```vue
<XhCodeViewRoot :code="block.source" :lang="block.lang" :complete="block.complete" line-numbers>
  <XhCodeViewPre><XhCodeViewCode /></XhCodeViewPre>
</XhCodeViewRoot>
```

### 自己渲染时

不经组件、自己铺块时，用块的 `key` 作列表 key，`markdown` 块的 `html` 可以直接插入，`code` 与 `math` 块按 `source` 交给各自的渲染：

```vue
<template v-for="block in blocks" :key="block.key">
  <MyCode v-if="block.kind === 'code'" :code="block.source" :lang="block.lang" :complete="block.complete" />
  <MyMath v-else-if="block.kind === 'math'" :tex="block.source" />
  <div v-else v-html="block.html" />
</template>
```

## 进阶与大型项目建议

- **一条消息一个渲染器**。渲染器是有状态的，按消息 id 存在一张表里，消息删除或会话切换时 `dispose()`。拿同一个实例轮流喂不同消息虽然不会出错（不是延长就整份重来），但每次都白扔缓存。
- **每条消息各给一个 `idPrefix`**。同一页有多段带脚注的正文时，这是脚注不串台的唯一办法。
- **按帧合批再调用 `render`**。模型吐字的频率远高于屏幕刷新，每个 token 调一次没有意义。用 AI 对话包的帧合批器把一帧内的增量攒成一次，见[AI 对话](../guide/ai)。
- **历史消息只渲一次**。已经结束的消息用 `{ ended: true }` 渲一次，把块列表存下来，不必每次重新渲染；长会话再配合消息流的虚拟化。
- **Vue 用 `shallowRef` 放块列表**。块是只读的不可变对象，深层响应式只会白白给每个块套代理。
- **内容安全策略**。即使 `html` 已消毒，页面仍建议设置 CSP，限制图片与脚本来源，作为第二道防线。

## 扩展与二次开发

解析、切块、冻结缓存一概不对外，也不开语法插件口。中间态暴露后，消费方迟早会绕过缓存直接修改块，增量渲染的保证随之失效。定制在块这一层进行：

- **按种类分流**。`kind` 与 `complete` 足以决定每一块交给谁渲染：代码块交代码视图，公式块交你选的公式引擎，其余铺 `html`。
- **行内挂点**。引用角标与行内公式按 `inlines` 与 `[data-md-inline]` 占位节点替换，不用自己解析正文。
- **给块加属性**。要让外链在新标签页打开这类调整，在铺好 `markdown` 块之后处理 DOM（给 `a[href^="http"]` 加 `target` 与 `rel`），不要改 `html` 字符串：自己拼接字符串会绕开消毒。
- **额外语法**。渲染器不认的写法（比如自定义的提示框标记）留在 `markdown` 块里，原样显示为文本；需要时在块插槽里识别这一块并自己渲染。

## 常见问题

**最后一段一直有流式光标、key 是 `live`。** 流结束时没传 `{ ended: true }`。

**点脚注跳到了另一条消息。** 每条消息给不同的 `idPrefix`。

**模型输出的 HTML 显示成了文本。** 按设计如此，原生 HTML 不透传。

**同一段代码出现了两次。** 自己渲染时既插入了代码块的 `html`，又交给了代码视图。代码块只按 `source` 渲染一次。

**代码块没有语言。** 围栏后的标注不在白名单里（含空格以外的特殊字符、超过 24 个字符），`lang` 为 `undefined`，交给代码视图时按纯文本处理。

## 延伸阅读

- [流式正文](../components/markdown-stream)：块列表的渲染组件
- [代码视图](../components/code-view)与[代码着色](./code-highlight)：代码块的去处
- [AI 对话](../guide/ai)：从网络流到块列表的完整链路
- [CommonMark 规范](https://spec.commonmark.org/)与 [GitHub Flavored Markdown 规范](https://github.github.com/gfm/)
- [内容安全策略（MDN）](https://developer.mozilla.org/zh-CN/docs/Web/HTTP/Guides/CSP)
