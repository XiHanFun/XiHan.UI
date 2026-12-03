来源：https://ui.docs.xihanfun.com/practice/performance

# 性能

组件库带来的性能成本集中在四处：首屏要下载的脚本与样式、第一次打开浮层时的加载、长列表的 DOM 数量、动效。这一页逐项给出做法和一个能量化的检查方法，改完以后自己量一遍，不凭感觉判断。

> 图：代码按进页面的时机分三类：首屏同步加载的要压体积，第一次用到才加载的看网络面板，只在开发期存在的确认产物里没有

本页的体积只说量级：具体数字随版本、打包器与用到的组件变化，以自己项目里量出的为准。

## 脚本体积：摇树与子入口

**做法**：

- 从各包主入口按名字导入（`import { XhButton } from "@xihan-ui/vue"`），不写 `import * as`，也不在入口里把整个包注册成全局组件。
- 只在用到时引子入口：语言包在 `/locale`，命令式服务的自定义元素版在 `@xihan-ui/web-components/services`，漏引探测在 `@xihan-ui/core/skin-check`。
- 自定义元素用到的元素清楚时逐个注册，不调全量注册：

```ts
import { defineXhElement, XhDialogElement, XhTableElement } from "@xihan-ui/web-components/define";

defineXhElement("xh-dialog", XhDialogElement);
defineXhElement("xh-table", XhTableElement);
```

**为什么有效**：适配器与引擎各包的 `package.json` 都声明 `"sideEffects": false`，打包器可以放心删掉没被引用的导出；令牌包只把 `tokens.css` 标成有副作用。摇树的原理见 [ES 模块与打包](/concepts/es-modules)。

**怎么量**：`vite build` 结束时逐个列出产物文件及 gzip 后的体积，改动前后各跑一次对比 JS 那几行；想看每个模块占多少，用打包器的产物分析插件。库自己在仓库里为「只用 `XhButton`」「只用 `XhDialogRoot`」这类场景各立了一条 gzip 预算，逐条上限写在 `ui/.size-limit.json`，在 `ui/` 下跑 `pnpm size` 比对，超出即失败，见[测试与质量门禁 · 体积棘轮](../guide/testing#体积棘轮)。

## 样式体积：全量与按需

**做法**：页面少、原型阶段用全量的 `@xihan-ui/styles`；正式项目用 Vite 插件按用到的组件注入：

```ts
// vite.config.ts
import { XiHanUIStyles } from "@xihan-ui/styles/vite";

export default defineConfig({
  plugins: [vue(), XiHanUIStyles({ include: ["notification"] })],
});
```

```ts
// 应用入口：代替 import "@xihan-ui/styles"
import "virtual:xihan-ui/styles";
```

| 写法 | 体积量级（gzip） | 适合 | 代价 |
| --- | --- | --- | --- |
| 全量 `@xihan-ui/styles` | 百 kB 量级 | 原型、内部工具、用到的组件多且不固定 | 没用到的皮肤也下载 |
| 插件按需注入 | 一个用到几样组件的页面是几十 kB | 正式项目 | 扫描范围外的组件要 `include`；只支持 Vite |
| 手引单份皮肤 | 同按需 | 不用 Vite 的项目 | 层序声明必须最先引，漏引要靠[漏引探测](../installation#开发模式下查漏引)发现 |

有层的 `index.css` 与无层的 `index.unlayered.css` 内容相同，体积相当；两者的取舍只看宿主有没有无层的 reset，与性能无关，见[安装与接入 · 宿主有无层 reset 时改用无层版](../installation#宿主有无层-reset-时改用无层版)。

**怎么量**：`vite build` 的产物清单里那一行 `.css` 的 gzip 体积；运行时打开开发者工具的覆盖率面板（Coverage），看样式表里没被用到的比例。库在仓库里给每份皮肤单独登记了体积基线（`ui/.size-limit.css.json`），主门禁逐份比对，防止某份皮肤悄悄变大。

## 第一次用到时才加载的块

**做法**：下面这几块不进首屏，打包器把它们切成单独的文件，第一次用到时才下载：

| 按需块 | 什么时候取 | 想提前时 |
| --- | --- | --- |
| 浮层的消解层、焦点域、滚动锁、背景失活、Portal 视觉桥 | 浮层挂载后文档上第一次有交互（指针移入、按键、聚焦）就在后台取；挂载时就开着的浮层立即取 | 应用启动时调一次适配器导出的 `preloadOverlay()` |
| 定位引擎本体 | 浮层第一次挂定位时 | `@xihan-ui/position` 的 `loadPositionEngine()` |
| 浮层里的自绘滚动条 | 浮层第一次打开时 | 随浮层一起 |
| 虚拟化内核 | 选择器、表格的标准结构写了 `virtual` 时 | — |
| 代码视图的着色器 | 装了 `@xihan-ui/code-highlight` 且代码视图没给 `highlighter` 时 | — |

没到时打开浮层，展开态当场生效，状态、ARIA 与事件照常，资源到了再接上；加载失败不缓存，下一次打开重新取。细节见[行为原语 · 浮层第一次打开时才加载](../guide/behavior#浮层第一次打开时才加载)与[浮层定位 · 延迟引擎](../guide/position#延迟引擎)。

**代价**：按需块还没到时第一次打开浮层，内容晚一拍露出（对话框、抽屉这类不靠落位藏面板的，等按需块到了才露出）。对首次打开速度敏感的页面在启动时 `preloadOverlay()`，测试里也这样做，之后打开就是同步的。

**怎么量**：`vite build` 的产物清单里能看到单独的 `overlay-kit-*.js` 这类文件；开发者工具网络面板里清空记录、第一次打开对话框，看它这时才被请求。

## 长列表：虚拟滚动

**做法**：几百条以上的列表只渲染可视区里的那几条。

- 选择器、表格用标准结构时写一个 `virtual` 开关：

```vue
<script setup lang="ts">
import { XhSelectRoot } from "@xihan-ui/vue";

const options = Array.from({ length: 10000 }, (_, index) => ({ value: `option-${index + 1}`, label: `选项 ${index + 1}` }));
</script>

<template>
  <XhSelectRoot :collection="options" virtual label="长列表" placeholder="请选择" />
</template>
```

- 自己的列表用 [Virtualizer 虚拟滚动](../components/virtualizer)：`root` 要有确定的高度，条目的主轴尺寸用 `estimateSize` 预估，动态高度的条目渲染后再量。

**代价**：浏览器的页内查找（Ctrl/Cmd + F）只找得到已渲染的条目；条目高度差异大时滚动条长度会随测量微调。键盘导航仍跨完整的集合；虚拟化的条目只是定位外壳，读屏要的 `aria-setsize` / `aria-posinset` 由住在里面的组件按完整集合给出，自己写条目时记得带上。

**怎么量**：滚动过程中在控制台执行 `document.querySelectorAll("[data-scope='virtualizer'][data-part='item']").length`，数量应稳定在一屏左右，不随列表长度增长；开发者工具的性能面板录一段滚动，看有没有长任务。

## 动效与减弱动效

**做法**：动效时长与缓动只经令牌给出，读者或系统要求减弱动效时整体降级：

- 系统开了「减弱动态效果」，`prefers-reduced-motion` 生效；产品自己的设置项写 `visual.setPreference({ motion: "reduce" })`，`<html>` 上的 `data-motion="reduce"` 让 CSS 动效降级。
- JS 驱动的动画（贴底与平滑滚动、数字动画、走马灯自动播放、背景画面）经 `resolveMotionPreference` 读同一个偏好；根控制器接上 `motionSink` 后，CSS 与 JS 动效一起停，写法见[动效 · 减弱动效](../guide/motion#减弱动效)。

**代价**：根控制器接 `motionSink` 需要多装 `@xihan-ui/motion`；局部子树写 `data-motion="reduce"` 只降级那棵子树的 CSS，不改全局 JS 动效。

**怎么量**：开发者工具的渲染面板（Rendering）里模拟 `prefers-reduced-motion: reduce`，打开关闭浮层、切换标签，确认移动、展开、滑入这类动效几乎瞬时完成，进场只剩短暂的淡入；性能面板录一段交互，看动画帧率与有没有掉帧。库在仓库里另有视觉样板的性能预算（帧间隔、长任务、模糊材质的面积与 DOM 资源留存），见[测试与质量门禁](../guide/testing)。

## 诊断开销

**做法**：开发期的检查只留在开发期：

- 漏引探测由 Vite 插件在开发服务器里挂上，构建产物里不带；手引皮肤时把 `startSkinCheck()` 包在 `import.meta.env.DEV` 判断里动态导入。
- 诊断通道的阈值缺省按构建区分：开发 `warn` 并输出到控制台，生产 `silent`，投递直接丢弃。是不是开发构建读的是 `import.meta.env.DEV`，打包器没提供这个值时按生产处理。
- 生产要收集时显式 `setDiagnosticsLevel("error")` 再挂订阅，只收错误级。

**代价**：漏引探测每种组件读一次计算样式，会触发一次样式重算，所以只在开发期开；生产打开收集后每条投递都要过订阅者，上报频率由自己控制。

**怎么量**：构建后在产物里搜漏引探测的提示文字，例如 `grep -c "皮肤没引" dist/assets/*.js`，结果应为 0；生产页面的控制台不应出现 `[xh:` 前缀的输出。

## 相关

- [大型项目的组织 · 按需引入](./large-project#按需引入)
- [诊断通道](../guide/diagnostics)
- [浮层定位](../guide/position)
- [Virtualizer 虚拟滚动](../components/virtualizer)
