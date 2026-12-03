来源：https://ui.docs.xihanfun.com/practice/large-project

# 大型项目的组织

小项目在入口写几行就能跑，大型项目难在多人、多页面、长期维护：同一个按钮被十几个人各包一层，深色模式在某个弹层里漏了，升级时不知道改动波及哪里。这一页按话题给出组织方式，每一条都写清做法、理由与代价，按自己的项目取舍。

> 图：左列是组件与行为的分层，页面只经包装层加业务语义；右列是整个应用各只有一份的配置、主题、样式与诊断

## 目录与包装层

**做法**：库组件在页面里直接用；只有要加业务语义时才包一层，放进统一的目录。应用级只有一份的东西（全局配置、视觉环境控制器、命令式服务）各占一个模块。

```text
src/
├─ app/
│  ├─ xh-config.ts      # 全局配置：语言包 + 组件级缺省
│  ├─ visual.ts         # 视觉环境控制器，整个应用一台（主题桥）
│  └─ services.ts       # 通知、对话框等命令式服务，各建一次
├─ ui/                  # 包装层：带业务语义的组件
│  ├─ DangerButton.vue
│  └─ AsyncButton.vue
├─ styles/
│  └─ overrides.css     # @layer xihan.overrides 里的覆盖
└─ pages/
```

包装之前先分清目的：

| 目的 | 用什么 |
| --- | --- |
| 全站统一某个外观或开关（按钮都用中性语气、输入框都可清空） | 全局配置的 `defaults`，不包组件 |
| 给业务加语义（危险操作按钮、带权限判断的菜单项） | 包一层 |
| 几个组件拼成一个业务块（带搜索的选择器、确认后才提交的按钮） | 包一层 |

包的时候让调用处写的属性、监听与插槽原样转下去，自己只加业务那部分，库组件写在 DOM 上的挂载类 `xh-scope-*` 与 `data-scope` / `data-part` 也原样留着：发布的皮肤按挂载类选中节点，测试按 `data-part` 定位，React 里给包装组件加 `className` 时要与库给的拼接，不能覆盖。三端各自的包法与示例见[二次开发 · 包装或扩展现有组件](./extending#包装或扩展现有组件)。

**理由**：包装层越薄，库组件的 props、类型与文档越直接可用；业务语义集中在一个目录，评审和升级时一眼看得到改动面。

**代价**：项目里会同时存在库组件与自家组件两种导入来源，需要一条团队约定（什么时候包、包在哪）。包装组件透传的属性在 Vue 里不受模板类型检查，要类型时把对外暴露的几个 prop 写进 `defineProps`，见 [Vue 适配器 · 组件的 props 类型](../adapters/vue#组件的-props-类型)。

## 全局配置与国际化

**做法**：语言包与组件级缺省合成一份配置，放在 `src/app/xh-config.ts`，根出口与命令式服务用同一份。

```ts
// src/app/xh-config.ts
import type { XhConfig } from "@xihan-ui/vue";
import { mergeXhConfig } from "@xihan-ui/vue";
import { enUS, zhCN } from "@xihan-ui/vue/locale";
import { computed, ref } from "vue";

export const language = ref<"zh-CN" | "en-US">("zh-CN");

// 语言包之上叠一层全站统一的外观缺省
const appDefaults: XhConfig = {
  defaults: {
    "text-field": { variant: "subtle", clearable: true },
    "button": { tone: "neutral" },
  },
};

export const xhConfig = computed(() => mergeXhConfig(language.value === "zh-CN" ? zhCN : enUS, appDefaults));
```

```ts
// 根组件里注入；命令式服务也收同一个 computed，切语言时一起换
provideXhConfig(xhConfig);
export const toast = createNotificationService({ preset: "toast", config: xhConfig });
```

React 把同一份对象交给 `XhConfigProvider` 的 `config` 与服务的 `config`；自定义元素侧调 `setXhConfig`，服务跟着它走。`defaults` 只收外观与行为开关，`value`、`default*` 初值、`on*` 回调与文案写在这里不生效，见[全局配置 · 组件级缺省](../runtime/config#组件级缺省)。

**理由**：配置按组件树作用域生效，嵌套的出口逐键合并，所以「整站中文、某个嵌入面板保持英文」只是在那棵子树里再注入一层。服务自带宿主、不在组件树里，漏传就会出现页面是中文、对话框按钮是英文的割裂。

**代价**：Vue 侧要传 ref 或 getter 才能在运行期切语言，传裸对象就固定住了，这是最常见的误用（见[全局配置 · 运行期切语言](../runtime/config#运行期切语言)）。自定义元素侧的 `setXhConfig` 是整份替换，不做深合并。

## 主题桥

**做法**：应用的主题状态只有一个真源：视觉环境控制器。用户设置页、后端下发的租户品牌、系统的减弱动效都经它写到 `<html>` 上；应用自己的样式与别的界面代码读 `--xh-*` 令牌，不另立一套明暗变量。

```ts
// src/app/visual.ts
import { setMotionOverride } from "@xihan-ui/motion";
import {
  brandId,
  createMotionOverrideSink,
  createVisualEnvironmentController,
  registerBrand,
} from "@xihan-ui/tokens/runtime";

export const visual = createVisualEnvironmentController({
  root: document.documentElement,
  storageKey: "app-visual",
  onStorageError: detail => console.warn("视觉偏好没存上", detail),
  // 解析后的 motion 同步给 JS 动画与平滑滚动，只有根控制器能接
  motionSink: createMotionOverrideSink(setMotionOverride),
});

// 租户品牌色由后端下发：注册一次，再切过去
export function applyTenantBrand(id: string, seed: string) {
  registerBrand(id, seed);
  visual.setPreference({ brand: brandId(id) });
}
```

```css
/* 应用自己的样式：取令牌，明暗、品牌、密度切换时自动跟上 */
.app-sidebar {
  background: var(--xh-bg-subtle);
  border-inline-end: var(--xh-stroke-thin) solid var(--xh-border-subtle);
}
```

**理由**：一次 `setPreference` 同步提交同一作用域的八条轴，浮层经 Portal 搬到页面别处也由视觉桥带上所在位置的主题，不会出现「页面深色、弹层浅色」。从种子色派生的品牌梯度沿用基线的明度曲线，库内的对比度保证对任何种子色都成立。控制器、预设品牌与自定义品牌见[设计令牌与主题](../guide/theme#八轴视觉环境运行时)。

**代价**：`registerBrand` 在服务端没有文档可注入，服务端渲染时改用 `brandScaleCss` 随首屏下发，见[服务端渲染](./ssr)。`motionSink` 要多装 `@xihan-ui/motion`。写进 `initial` 的轴压过读者存过的值，读者可选的轴不要放进 `initial`。

## 按需引入

**做法**：脚本从各包主入口按名字导入，交给打包器摇树；样式用 `@xihan-ui/styles/vite` 按用到的组件注入。

```ts
// vite.config.ts
import vue from "@vitejs/plugin-vue";
import { XiHanUIStyles } from "@xihan-ui/styles/vite";
import { defineConfig } from "vite";

export default defineConfig({
  // 命令式服务不是 Xh 前缀的组件名，扫描认不出，经 include 补上
  plugins: [vue(), XiHanUIStyles({ include: ["notification"] })],
});
```

```ts
// 应用入口：代替 import "@xihan-ui/styles"
import "virtual:xihan-ui/styles";
```

插件扫描源码里写到的 `Xh` 前缀导出名与 `xh-` 前缀标签，注入层序、令牌、公共层、家族配方和这些组件的皮肤，组件内部借用的组件一并补齐，先后与全量入口一致。不用 Vite 的项目手引单份皮肤：先引 `@xihan-ui/styles/layers.css` 或 `@xihan-ui/tokens/tokens.css` 定下层序，再引 `@xihan-ui/styles/button.css` 这类单份皮肤，开发期配[漏引探测](#诊断通道与漏引探测)。选项与说明见[安装与接入 · 按用到的组件自动注入](../installation#按用到的组件自动注入)。

**理由**：各包都声明了 `sideEffects`，主入口按名字导入就能摇掉没用到的组件；皮肤按组件注入后，一个只用到几样组件的页面，样式体积只有全量的几分之一。体积怎样量见[性能](./performance)。

**代价**：插件扫的是磁盘上的文件，组件写在扫描范围之外（由别的包渲染、只经命令式服务出现）时要用 `include` 补；TypeScript 要给 `virtual:xihan-ui/styles` 补一条 `declare module`。手引单份皮肤时层序声明必须最先到，否则级联退化为引入顺序。

## 令牌定制与品牌

**做法**：覆盖从粗到细选第一个够用的：

| 粒度 | 写法 | 影响面 |
| --- | --- | --- |
| 语义令牌 | `:root { --xh-shape-control: var(--xh-radius-lg); }` | 所有直接消费它的规则 |
| 组件覆盖槽 | `:root { --xh-button-h: 40px; }` | 这一类组件 |
| 规则 | `@layer xihan.overrides { [data-scope='button'][data-part='root'] { … } }` | 选中的部件 |
| 品牌 | 预设品牌或 `registerBrand(id, 种子色)` | 整套品牌原语梯度，所有带品牌语气的组件 |

覆盖集中写在 `src/styles/overrides.css`，按上表从上到下排。

**理由**：语义令牌与覆盖槽都在令牌体系里，深色、高对比与紧凑密度自动成立；直接写死的规则会绕开令牌，换主题时就不跟了。品牌要替换整套原语梯度，只改 `--xh-bg-brand` 管不到写了 `data-tone='brand'` 的组件，见[设计令牌与主题 · 切换品牌色](../guide/theme#切换品牌色)。

**代价**：令牌与覆盖槽的名字受版本政策约束，取值不受约束，升级后视觉随取值微调。带下划线前缀的 `--xh-_*` 私有槽不是公开接口，不受版本承诺保护。三种粒度的完整说明见[皮肤与样式分层 · 覆盖样式的三种粒度](../guide/styling#覆盖样式的三种粒度)，层的机制见 [CSS 层叠层](/concepts/cascade-layers)。

## 三端混用

**做法**：Vue 或 React 应用里嵌入别的团队交付的自定义元素，或同一页面里几套前端并存时：

- 所有 `@xihan-ui/*` 装同一个版本。混装时开发模式报 `core.version-mismatch`，同一个 `xh-` 标签被两个版本注册时直接抛错。
- 视觉环境与皮肤只认 DOM 上的属性，天然共享：`<html>` 上一套属性，三端的组件一起换。
- 全局配置各端各管各的：Vue 的 `provideXhConfig` 与 React 的 Provider 管到各自组件树，自定义元素沿 DOM 祖先链找 `<xh-config>` 与 `setXhConfig`。混用时每一端都要交一次。
- 浮层的层栈、窗口叠放序按文档共享，诊断通道全页一条：几套适配器的浮层排在同一个栈里，Esc 与外部点击不会串。
- Vue 模板里写 `xh-*` 自定义元素时，它与 Vue 组件的短横线写法同名（`<xh-button>` 会解析成 `XhButton` 组件）。要渲染原生元素就按 [Vue 的要求](https://cn.vuejs.org/guide/extras/web-components.html)用 `compilerOptions.isCustomElement` 声明，声明后这些标签一律当原生元素，引用 Vue 组件改写成 `<XhButton>`。

**理由**：三端吃的是同一份 headless 契约，同一个组件在三端的部件、状态属性与键盘一致，混用不会出现两套行为。

**代价**：配置要在每一端各交一次；混装版本、重复注册会直接报错而不是静默兼容。三端怎么选见[三端怎么选](/concepts/choosing-adapter)。

## 诊断通道与漏引探测

**做法**：开发期打开两样检查，生产期按需收集。

```ts
// 应用入口
import { onDiagnostic, setDiagnosticsLevel } from "@xihan-ui/core";

if (import.meta.env.DEV) {
  // 不用 Vite 插件、手引单份皮肤时才需要；用了插件由它挂
  const { startSkinCheck } = await import("@xihan-ui/core/skin-check");
  startSkinCheck();
}
else {
  // 生产缺省静默；要收集时显式打开并挂自己的上报
  setDiagnosticsLevel("error");
  onDiagnostic(record => reportToMonitoring(record));
}
```

`reportToMonitoring` 换成自己的上报函数。直接 import `@xihan-ui/core` 时要把它写进自己的依赖。

**理由**：库内的契约违约与可疑用法（自定义元素缺必备部件、仅图标的按钮没有可及名、浮层的层号被祖先的层叠上下文困住、皮肤没引）不直接打日志，而是投递到一条全局诊断通道：开发缺省 `warn` 并输出到控制台，生产缺省 `silent`，投递直接丢弃。漏引探测按每种组件只读一次计算样式，报 `styles.missing-skin` 并给出补法。码表与默认行为见[诊断通道](../guide/diagnostics)，漏引探测见[安装与接入 · 开发模式下查漏引](../installation#开发模式下查漏引)。

**代价**：生产打开收集后每条投递都要经过订阅者，上报逻辑自己控制频率；漏引探测要读计算样式，只放在开发期。

## 测试建议

**做法**：

- 查询按角色与可及名（`getByRole("button", { name: "订阅" })`），其次才按部件属性 `[data-scope='dialog'][data-part='content']`。`data-scope` / `data-part` 受版本政策约束，`data-xh-*` 前缀的大多是库内标记，不要拿来写断言。
- 测试初始化时 `await preloadOverlay()`（适配器导出）：浮层的消解层、焦点域等按需块提前到位，之后第一次打开也是同步的，断言不必等。
- 把诊断通道接进用例：每个用例前 `resetDiagnostics()`、`setDiagnosticsLevel("warn")`，订阅后断言没有记录，契约违约就成了失败，写法见[诊断通道 · 在测试中使用](../guide/diagnostics#在测试中使用)。
- jsdom 没有布局与 `matchMedia`：视觉环境按基线解析、减弱动效按不减弱处理，浮层几何、计算样式与动画结束都量不出来。这些放到真实浏览器里测，例如 [Vitest 的浏览器模式](https://vitest.dev/guide/browser/) 或 [Playwright](https://playwright.dev/docs/intro)。

**理由**：角色与名字是读屏用户真正依赖的东西，按它们写断言，换皮肤、调结构都不会误报；部件属性是换皮肤时的契约，同样稳定。

**代价**：真实浏览器的用例更慢，适合放关键流程；纯逻辑与状态仍留在 jsdom 或 Node 里跑。

## 升级节奏

所有 `@xihan-ui/*` 锁步发版、一起升级；哪些名字受约束、各档位怎么判定见[版本与兼容性政策](../guide/versioning)。

## 相关

- [小型项目：一页跑起来](./small-project)
- [服务端渲染](./ssr)
- [性能](./performance)
- [二次开发](./extending)
