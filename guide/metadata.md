来源：https://ui.docs.xihanfun.com/guide/metadata

# 框架元数据

框架名称、版本、版权、地址与运行时信息集中在 `@xihan-ui/core/metadata` 这个子入口里：静态的那部分是一个冻结的常量对象，版本从 core 的 package.json 派生；运行时的那部分由适配器启动时登记。要在页面「关于」里显示版本、在错误报告里带上运行环境、在开发服务器的终端里打一条启动横幅，都从这里取。

> 图：静态部分构建时就定了，运行时部分等适配器启动时登记；浏览器与终端各有一条输出

## 元数据对象

```ts
import { XIHAN_UI_METADATA } from "@xihan-ui/core/metadata";

XIHAN_UI_METADATA.name; // "XiHan.UI"
XIHAN_UI_METADATA.displayName; // "曦寒视图组件"
XIHAN_UI_METADATA.description; // 一句话的框架描述
XIHAN_UI_METADATA.version; // 与 package.json 同源，即整套库的版本
XIHAN_UI_METADATA.majorVersion; // 主版本号（数字）
XIHAN_UI_METADATA.minorVersion; // 次版本号
XIHAN_UI_METADATA.patchVersion; // 修订版本号
XIHAN_UI_METADATA.prerelease; // 预发布标识（如 "rc.1"），正式版为 null
XIHAN_UI_METADATA.copyright; // 版权信息
XIHAN_UI_METADATA.author; // 作者
XIHAN_UI_METADATA.organization; // 组织名
XIHAN_UI_METADATA.organizationUrl; // 组织网址
XIHAN_UI_METADATA.repositoryUrl; // 仓库地址
XIHAN_UI_METADATA.documentationUrl; // 文档地址
XIHAN_UI_METADATA.license; // 许可证名
XIHAN_UI_METADATA.licenseUrl; // 许可证全文地址
XIHAN_UI_METADATA.keywords; // 关键词
XIHAN_UI_METADATA.supportedPlatforms; // 支持的浏览器引擎（Chrome / Edge / Firefox / Safari）
XIHAN_UI_METADATA.adapters; // 渲染适配器（react / vue / web-components）
```

对象与里面的数组一律 `Object.freeze`：这是集中维护点，消费方改不动。

标志与寄语不在这个对象里，是两个独立导出：

```ts
import { XIHAN_UI_LOGO, XIHAN_UI_SEND_WORD } from "@xihan-ui/core/metadata";
```

对象被整体引用时，打包器摇不掉其中的字段，并进去就会随浏览器产物发给每个访问者。单独导出后没人引用就整体消失：这两样面向开发者，用在下文的终端横幅里。

## 版本信息

版本不在元数据里手写。`XIHAN_UI_VERSION` 从 core 的 package.json 读出版本号并拆开，`XIHAN_UI_METADATA` 里的 `version`、`majorVersion`、`minorVersion`、`patchVersion`、`prerelease` 都取自它。改版本只改 package.json 一处。

```ts
import { XIHAN_UI_VERSION } from "@xihan-ui/core/metadata";

XIHAN_UI_VERSION;
// { version: string, major: number, minor: number, patch: number, prerelease: string | null }
```

版本号按 `主.次.修订[-预发布]` 拆，拆不动时三个数字退成 `0`、`prerelease` 为 `null`，`version` 仍是原样的字符串。全部库包锁步同版，core 的版本就是整套库的版本，见[版本与兼容性政策](./versioning)。

## 运行时信息

```ts
import { getRuntimeHost, getRuntimeInfo } from "@xihan-ui/core/metadata";

getRuntimeInfo();
// { mode: "development" | "production", ssr: boolean, host: { name, version } | null }

getRuntimeHost(); // 只取 host 那一项
```

- `mode` 读 `import.meta.env.DEV`：为 `true` 时是 `development`，读不到（打包器没注入）或为假时是 `production`。
- `ssr` 表示当前没有 `document` 或 `window`，即服务端渲染或纯 Node 环境。
- `host` 是适配器自己登记的运行时宿主，名字是适配器名，版本是适配器包的版本。Vue 与 React 适配器在第一个组件创建状态机时登记，Web Components 适配器在第一次调 `defineXhElements()` 或 `defineXhElement()` 时登记；只用 `customElements.define` 手动注册元素时不登记。还没有适配器启动时为 `null`。
- 登记不分开发与生产构建；同一个适配器只登记一次，一页里启动了几个适配器时 `host` 是最后登记的那一个。`mode`、`ssr` 每次调用现取。

### 锁步版本检查

适配器登记宿主时，开发构建里顺带核对自己的版本与 core 的版本：不一致就经[诊断通道](./diagnostics)报一条 `core.version-mismatch`（级别 warn），`detail` 带 `name`、`version` 与 `coreVersion`。混装两个版本会类型对不上甚至运行时出错，看到这条就把所有 `@xihan-ui/*` 统一到同一版本。生产构建不做这项检查。

登记与检查用到的三个函数也一并导出，给自己写的适配器或宿主用：

| 函数 | 说明 |
| --- | --- |
| `startRuntimeHost(name, version, { banner? })` | 适配器启动时调一次：登记宿主；开发构建里再核对锁步版本，`banner` 为真时顺带按[浏览器控制台](#浏览器控制台默认不输出)的开关输出摘要。同一个 `name` 重复调用是空操作 |
| `registerRuntimeHost(name, version)` | 只登记宿主，后登记的覆盖先登记的 |
| `checkLockstepVersion(name, version, coreVersion)` | 只核对版本，不一致时报 `core.version-mismatch` |

## 输出

```ts
import { getMetadataDetails, getMetadataSummary, printMetadataDetails, printMetadataSummary } from "@xihan-ui/core/metadata";

const summary = getMetadataSummary();
// XiHan.UI 曦寒视图组件 v<当前版本>
// <框架描述>
//
// 宿主:vue v<当前版本>

const details = getMetadataDetails();
// 摘要之外再补作者、组织、仓库、文档、许可证（组织与许可证后面括着网址）与环境：
// 环境: development · 客户端

printMetadataSummary(); // 开发构建里输出到控制台，生产构建静默
printMetadataDetails();
```

还没有适配器启动时，宿主那一行是「宿主:未登记(适配器尚未启动)」。两个 `get*` 返回纯文本，可以直接放进错误报告或「关于」对话框；两个 `print*` 用 `console.info` 输出，只在开发构建里出声。

### 浏览器控制台默认不输出

适配器启动时也可以向浏览器控制台输出一次摘要，但默认关闭：控制台是网站访问者也看得到的位置，横幅面向开发者。需要时在适配器启动之前打开开关，它只影响之后的启动，手动 `print*` 不受影响：

```ts
import { isMetadataAutoPrint, setMetadataAutoPrint } from "@xihan-ui/core/metadata";

setMetadataAutoPrint(true);
isMetadataAutoPrint(); // true
```

打开后，Vue 与 React 适配器在第一个组件创建状态机时、Web Components 适配器在 `defineXhElements()` 时输出，整个页面只输出一次，生产构建静默。输出的只有摘要，标志与寄语属于终端横幅。自己写的宿主要在同样的时机输出，调 `printMetadataBannerOnce()`，它遵守同一个开关与「每页一次」。

### 开发者终端的启动横幅

浏览器里的代码够不着开发服务器进程的标准输出，启动横幅由跑在 Node 里的 Vite 插件打印，从 `@xihan-ui/core/vite` 子入口取：

```ts
// vite.config.ts
import { xihanUIBanner } from "@xihan-ui/core/vite";
import { defineConfig } from "vite";

export default defineConfig({ plugins: [xihanUIBanner()] });
```

```text
   _  __ ______  _____    _   __        ← 标志逐字符横向渐变上色
  | |/ //  _/ / / /   |  / | / /
  |   / / // /_/ / /| | /  |/ /
 /   |_/ // __  / ___ |/ /|  /
/_/|_/___/_/ /_/_/  |_/_/ |_/

XiHan.UI 曦寒视图组件 v<当前版本>
<框架描述>                               ← 描述与寄语调暗
碧落降恩承淑颜，共挚崎缘挽曦寒。
迁般故事终成忆，谨此葳蕤换思短。
              —— 致她
```

- 只在开发服务器（`vite serve`）里打印，生产构建不打。
- 横幅排在 Vite 打印本地地址之后（打印那一段时会清屏）；中间件模式没有那一段，改为端口就绪时打印。
- 经 `server.config.logger` 输出，因此受 `--silent` 与 `logLevel` 控制。
- 横幅不报运行时宿主：宿主要等适配器在浏览器里启动才登记，终端里恒是「未登记」。

选项：

| 选项 | 说明 |
| --- | --- |
| `enabled` | 打不打，缺省 `true` |
| `color` | 上不上色，缺省按终端判断：`NO_COLOR` 或 `--no-color` 一票否决；`FORCE_COLOR` 或 `--color` 强制上色；Windows 与 CI 上色；其余看标准输出是不是终端、`TERM` 不是 `dumb`。这套判据与 Vite 自己上色用的 picocolors 一致，横幅才与周围那几行同进同退 |

同一入口另导出两个与 Vite 无关的函数，任何 Node 脚本都能调，选项同上：`getXiHanUIBanner(options?)` 只返回文本，`printXiHanUIBanner(options?)` 输出到标准输出。在 `vite.config.ts` 顶层直接调 `printXiHanUIBanner()` 会被 Vite 的清屏冲掉，那种场合用 `xihanUIBanner()`。这一份不从 core 的主入口导出，浏览器产物里不包含它。

## 相关

- [版本与兼容性政策](./versioning)：同版发布与版本承诺
- [诊断通道](./diagnostics)：`core.version-mismatch` 与其它诊断码
- [安装与接入](../installation)：三个适配器的接入方式
