来源：https://ui.docs.xihanfun.com/concepts/es-modules

# ES 模块与打包

ES 模块（ECMAScript Modules，简称 ESM）是 JavaScript 语言标准里的模块系统：一个文件就是一个模块，用 `export` 交出、用 `import` 取用。打包器沿着这些 `import` 把应用拼成浏览器要下载的文件，并顺手删掉没用到的代码。XiHan.UI 的每个包都只以 ESM 发布，按需引入、延迟加载都建立在它之上。

## 是什么

### 模块与两种格式

没有模块系统时，所有脚本共用一个全局作用域，变量互相覆盖，依赖顺序全靠 `<script>` 标签的先后。模块给每个文件一个独立作用域，文件之间只通过显式的导入导出往来。

JavaScript 世界里常见两种模块格式：

| | ES 模块（ESM） | CommonJS（CJS） |
| --- | --- | --- |
| 出处 | 语言标准 | Node 自己定义的格式 |
| 写法 | `import` / `export` | `require()` / `module.exports` |
| 依赖关系何时确定 | 解析时：`import` 只能写在顶层、路径必须是字面量 | 运行时：`require()` 是普通函数，可以写在条件里 |
| 浏览器原生支持 | 支持，`<script type="module">` | 不支持，要打包 |
| 能否静态删掉没用的导出 | 能 | 很难 |
| 顶层 `await` | 支持 | 不支持 |

ESM 的依赖关系在代码运行之前就能完整画出来，这是 tree-shaking 与代码分割的前提。

### import 与 export

::: code-group

```ts [format.ts]
// 具名导出
export function formatMoney(value: number): string {
  return value.toFixed(2);
}
export const CURRENCY = "CNY";
```

```ts [main.ts]
// 按名导入，只取需要的
import { formatMoney } from "./format";

console.log(formatMoney(12));
```

:::

还有几种常见写法：`export default` 默认导出、`export { x } from "./y"` 转出、`import * as ns from "./y"` 命名空间导入。TypeScript 的 `import type { X } from "y"` 只导入类型，编译后整行消失，不会引入任何运行时代码。

### 动态 import()

`import()` 是一个表达式，运行到它时才去加载模块，返回一个 Promise：

```ts
button.addEventListener("click", async () => {
  const { formatMoney } = await import("./format");
  console.log(formatMoney(12));
});
```

打包器看到 `import()` 会把被导入的模块切成单独的文件（按需块），首屏不下载，第一次执行到这里时才请求。代价是第一次用时要等一次网络。

### 包的入口：package.json 的 exports

一个 npm 包的哪些文件可以被导入、以什么方式导入，由 `package.json` 的 `exports` 字段决定。以本库的 `@xihan-ui/tokens` 为例：

```json
{
  "type": "module",
  "exports": {
    ".": {
      "types": "./dist/index.d.ts",
      "import": "./dist/index.js"
    },
    "./runtime": {
      "types": "./dist/runtime.d.ts",
      "import": "./dist/runtime.js"
    },
    "./tokens.css": "./tokens.css",
    "./tokens.json": "./tokens.json"
  }
}
```

- **子路径**：`"."` 是主入口（`import … from "@xihan-ui/tokens"`），`"./runtime"` 对应 `@xihan-ui/tokens/runtime`。没列出来的路径一律不可导入，Node 与打包器会报 `ERR_PACKAGE_PATH_NOT_EXPORTED`。包作者因此可以自由调整内部文件，而不破坏使用者。
- **条件**：同一个子路径按使用方式给不同文件。`types` 给 TypeScript，`import` 给 `import` 语句，`require` 给 `require()`，`default` 兜底。按书写顺序取第一个匹配的条件。
- **`"type": "module"`**：包里的 `.js` 文件按 ESM 解析。

`main` 与 `module` 是更早的入口字段，有 `exports` 时 Node 以 `exports` 为准。

### 打包器与 tree-shaking

打包器（Vite、Rollup、webpack 等）从应用入口出发，沿 `import` 收集所有模块，输出浏览器要下载的若干文件。[tree-shaking](https://developer.mozilla.org/zh-CN/docs/Glossary/Tree_shaking) 是其中一步：既然 ESM 的导入导出在解析时就确定，打包器就能知道哪些导出从没被用过，把它们删掉。

它要靠两件事成立：

1. 代码是 ESM，并且按名导入；
2. 打包器确信删掉一个模块不会改变程序行为，也就是这个模块「没有副作用」。

模块的副作用指 import 它这件事本身就会改变外界：写全局变量、注册自定义元素、往页面里插样式。打包器不敢删有副作用的模块。`package.json` 的 `sideEffects` 字段就是包作者给打包器的承诺：

| 写法 | 含义 |
| --- | --- |
| `"sideEffects": false` | 这个包所有文件都没有副作用，没被用到的可以放心删 |
| `"sideEffects": ["**/*.css"]` | 只有 CSS 文件有副作用（`import "x.css"` 就是为了把样式插进页面），其余可删 |
| 不写 | 打包器保守处理，认为每个文件都可能有副作用 |

### 按需加载

按需加载是把首屏用不到的代码推迟到真正要用时再下载，手段就是动态 `import()` 加打包器的代码分割。常配合预取：在用户可能要用之前（空闲时、第一次交互时）先在后台把按需块取回来，真用时已经在缓存里。

## 解决什么问题

- **命名冲突与依赖顺序**：每个文件一个作用域，依赖关系写在代码里，不再靠标签顺序。
- **首包体积**：按名导入配合 tree-shaking，没用到的组件不进产物；动态 `import()` 把重的、用得少的能力推迟加载。
- **包的公开面**：`exports` 让包作者明确哪些入口是公开的，内部文件可以随意调整。

## 优缺点

| | 说明 |
| --- | --- |
| 优点 | 语言标准，浏览器与 Node 都原生支持；静态结构利于摇树与分割；`exports` 给包一个清晰的公开面 |
| 缺点 | 只认 CommonJS 的老工具（部分测试运行器的旧配置、`require()` 写的 Node 脚本）需要改造；动态 `import()` 第一次使用有加载延迟；`sideEffects` 写错会导致样式被删或代码删不掉 |

## 适用场景

新项目一律用 ESM。仍在 CommonJS 环境里的代码，可以用动态 `import()` 在 CJS 里加载 ESM 包。按需加载适合首屏用不到、体积又不小的能力：弹出层、富文本、图表、导出 Excel。

## 本库怎么落地

> 图：静态 import 进首屏块，没用到的组件与子入口被摇掉；浮层、定位引擎与代码着色等到第一次要用时才经 import() 下载

### 只出 ESM

全部公开包都是 `"type": "module"`，构建只产出 ESM。JS 入口的 `exports` 只写了 `types` 与 `import` 两个条件，CSS 与 JSON 入口直接给文件路径。没有 `require` 条件，所以在 CommonJS 里 `require("@xihan-ui/vue")` 会报 `ERR_PACKAGE_PATH_NOT_EXPORTED`；包里的 `main` / `module` 字段只是给旧式打包器的别名，同样指向 ESM 文件。Node 版本与浏览器底线见[版本与兼容性政策 · 支持面](/guide/versioning#支持面)。

### 子路径入口

主入口之外，各包把可选的、或只在特定环境用的能力放进子路径。常用的几条：

| 子路径 | 内容 |
| --- | --- |
| `@xihan-ui/web-components/define` | `defineXhElements()` 全量注册、`defineXhElement(tag, ctor)` 按需注册，以及全部元素类 |
| `@xihan-ui/web-components/services` | 自定义元素侧的命令式服务（对话框、通知、顶部进度条） |
| `@xihan-ui/tokens/runtime` | 八轴视觉环境运行时（`createVisualEnvironmentController` 等）、品牌注册与颜色工具 |
| `@xihan-ui/tokens/tokens.css`、`@xihan-ui/tokens/tokens.json` | 令牌产物的 CSS 与机读 JSON |
| `@xihan-ui/vue/locale`、`@xihan-ui/react/locale`、`@xihan-ui/web-components/locale` | 内建语言包，如 `zhCN` |
| `@xihan-ui/vue/plugin`、`@xihan-ui/vue/resolver`、`@xihan-ui/vue/nuxt` | 全量注册插件、unplugin-vue-components 解析器、Nuxt 模块 |
| `@xihan-ui/vue/behavior`、`@xihan-ui/react/behavior` | 滚动锁、悬停意图、贴底、当前断点等行为原语的框架包装 |
| `…/backgrounds`、`…/sound`（三端都有） | 背景层与声音层，不 import 就不会把对应引擎打进包 |
| `@xihan-ui/styles` | 全量皮肤 `index.css`；另有每个组件一份的 `@xihan-ui/styles/<组件>.css`、`index.unlayered.css`、`global.css` |
| `@xihan-ui/styles/vite` | 按用到的组件注入皮肤的 Vite 插件 `XiHanUIStyles`，在构建进程里运行 |
| `@xihan-ui/core/presence`、`@xihan-ui/core/skin-check`、`@xihan-ui/core/date` 等 | 进出场、漏引探测、日期运算等可单独取用的原语 |

全部子路径见[包与依赖关系 · 子路径导出](/npm-package-dependency#子路径导出)。组件没有各自的子路径：`@xihan-ui/vue/button` 不存在，按需引入靠的是 tree-shaking。

### sideEffects 与摇树

JS 包一律声明 `"sideEffects": false`；只有带 CSS 产物的包例外：`@xihan-ui/styles` 写的是 `["**/*.css"]`，`@xihan-ui/tokens` 写的是 `["./tokens.css"]`，`@xihan-ui/designer-shell` 写的是 `["*.css"]`。所以 `import "@xihan-ui/styles"` 这种只为插入样式的导入不会被删，而 JS 模块没用到就删。

与此一致，import 任何 JS 入口都不会顺带做事：自定义元素要显式调用注册函数，主题要显式建控制器。

Vue、React 适配器与无头内核在构建时保留模块结构，每个源文件一份产物，按名导入只会拉进相关的那几个文件：

```ts
// 产物里只有开关与它依赖的模块
import { XhSwitch } from "@xihan-ui/vue";
```

两种写法会让摇树失效，用之前要知道代价：

- `@xihan-ui/vue/plugin` 的 `XiHanUI` 插件引用了全部组件，用它全量注册后产物不再摇树；
- `defineXhElements()` 注册全部自定义元素，全部元素类都会进包；只用几个时改用 `defineXhElement(tag, ctor)`，只有引用到的元素类会进包。

### 延迟加载的能力

下面几样首屏通常用不到，库内部用动态 `import()` 推迟加载，你的打包器会自动把它们切成单独的文件：

| 能力 | 怎么延迟 | 何时取 |
| --- | --- | --- |
| 浮层按需块：消解层、焦点域、滚动锁、背景失活、Portal 视觉桥 | `@xihan-ui/core` 的 `loadOverlayKit()` | 浮层挂载后，页面第一次有交互（指针移入、按键、聚焦、触摸）时在后台预取；最迟在浮层第一次打开时 |
| 定位引擎本体 | `@xihan-ui/position` 的 `createDeferredPositionEngine()`，内部调 `loadPositionEngine()` | 与浮层按需块同时预取；最迟在第一次定位时 |
| 代码着色 | 代码视图经 `import("@xihan-ui/code-highlight")` 取缺省着色器 | 第一次需要着色、又没传自己的 `highlighter` 时；没装这个可选 peer 就渲染纯文本，不报错 |
| 浮层里的自绘滚动条、长列表的虚拟化结构 | 适配器内部的按需块 | 第一次用到时 |

等待按需块的这一瞬间，浮层的展开态、ARIA 与 `data-state` 照常生效，资源到了再接上。想让第一次打开也完全同步，在应用启动时调一次适配器导出的 `preloadOverlay()`，它一并加载浮层按需块、定位引擎与浮层滚动条：

```ts
import { preloadOverlay } from "@xihan-ui/vue";

// 启动后立刻在后台取，之后第一次打开浮层与静态引入一样
void preloadOverlay();
```

React 与自定义元素从各自的主入口导入同名函数。细节见[行为原语 · 浮层第一次打开时才加载](/guide/behavior#浮层第一次打开时才加载)。

### 在自己的代码里延迟加载能力包

能力包（导出 Excel、Markdown 渲染、表达式等）体积不小、又只在某个操作里用到时，用动态 `import()` 引入。类型用 `import type` 单独写，编译后消失，不会把模块拉回首屏：

```ts
import type { XlsxRow } from "@xihan-ui/xlsx";

export async function exportSales(rows: XlsxRow[]): Promise<Blob> {
  const { writeXlsx, xlsxBlob } = await import("@xihan-ui/xlsx");
  const bytes = await writeXlsx({ sheets: [{ name: "销售", rows }] });
  return xlsxBlob(bytes);
}
```

更多体积与加载上的做法见[性能](/practice/performance)。

## 怎么取舍

### 组件怎么引入

| 写法 | 产物里的组件 | 代价 | 建议 |
| --- | --- | --- | --- |
| 从主入口按名导入 | 只有用到的 | 每个文件要写 import（Vue 可交给自动引入） | 默认选这个 |
| Vue 的 `@xihan-ui/vue/plugin` 全量注册 | 全部 | 首包变大，摇树失效 | 原型、内部工具这类不在意首包体积的场景 |
| `defineXhElements()` 全量注册自定义元素 | 全部元素类 | 同上 | 页面上用到的元素多、或者元素由 CMS 内容动态生成时 |
| `defineXhElement(tag, ctor)` 逐个注册 | 只有引用到的 | 要列清每个用到的标签，嵌套的元素也要各自注册 | 只用少数几个元素的页面 |

### 浮层要不要预加载

| 做法 | 首屏 | 第一次打开浮层 | 建议 |
| --- | --- | --- | --- |
| 什么都不做（缺省） | 不含浮层按需块 | 通常已被交互预取；网络慢时晚一拍 | 多数应用 |
| 启动时 `preloadOverlay()` | 不变，但启动后立刻多一次请求 | 与静态引入完全一样 | 首屏就要弹窗（引导、公告），或做端到端测试要求时序确定时 |

### 还在 CommonJS 里

| 做法 | 代价 | 建议 |
| --- | --- | --- |
| 把项目或这个文件改成 ESM | 一次性改造 | 首选：新版构建工具与测试运行器都支持 ESM |
| 在 CJS 文件里用 `await import("@xihan-ui/…")` | 调用处要变成异步 | 只有少数几处用到时 |

## 常见误区

- **找组件的单独路径**：`@xihan-ui/vue/button`、`@xihan-ui/vue/dist/…` 都不在 `exports` 里，导入会报错。从主入口按名导入，摇树会去掉没用到的。
- **`require()` 本库的包**：没有 `require` 条件，CJS 里只能用 `import()`。
- **以为 import 了 define 子入口就注册了元素**：`@xihan-ui/web-components/define` 只导出函数，必须调用 `defineXhElements()` 或 `defineXhElement()`。
- **在自己的包里写 `"sideEffects": false` 却又在模块里 `import` CSS**：部分打包器会把这条样式导入当作无用代码删掉，表现为生产构建里样式全无。把 CSS 文件列进 `sideEffects`。
- **为了按需加载写了 `import()`，却又在文件顶部普通地 `import` 了同一个包**：静态导入会把整个模块拉回首屏，动态导入就白写了。只要类型时用 `import type`。

## 延伸阅读

- [MDN · JavaScript 模块](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Guide/Modules)
- [MDN · import 语句](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Reference/Statements/import)、[MDN · export 语句](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Reference/Statements/export)、[MDN · import()](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Reference/Operators/import)
- [MDN · Tree shaking](https://developer.mozilla.org/zh-CN/docs/Glossary/Tree_shaking)、[MDN · 代码分割](https://developer.mozilla.org/zh-CN/docs/Glossary/Code_splitting)
- [Node.js · Packages（exports、条件导出与子路径）](https://nodejs.org/api/packages.html)
- [Vite · 功能（含动态导入与 CSS）](https://cn.vite.dev/guide/features)
- [ECMAScript 规范 · Modules](https://tc39.es/ecma262/#sec-modules)
