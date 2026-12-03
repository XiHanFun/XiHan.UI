来源：https://ui.docs.xihanfun.com/design/dark

# 暗黑模式

深色不是把浅色反相。皮肤从头到尾只写语义令牌，`data-theme="dark"` 换掉的是语义层的取值：面往中性色阶的暗端走、品牌往亮端走、投影换成加浓的纯黑。切主题时没有一行组件 CSS 需要改。主题与皮肤的关系见[主题与皮肤](/concepts/theming)。

> 图：皮肤只认语义名，data-theme 只换语义层指向原语的哪一档；页面底与面往暗端走，字与品牌往亮端走

## 一条轴，八条轴

明暗只是视觉环境八条轴里的一条。它们由同一个控制器维护、投影成根元素上的一组属性，Portal 出去的浮层由 Core 桥接同一组值：

```html
<html data-theme="dark" data-brand="xihan" data-density="compact" data-contrast="more" data-motion="reduce" data-transparency="reduce" data-material="liquid" dir="rtl">
```

| 轴 | 取值 | 管什么 |
| --- | --- | --- |
| `data-theme` | `light` / `dark`（偏好可写 `system`，跟 `prefers-color-scheme`） | 整套语义取值 |
| `data-brand` | 注册过的品牌 id，缺省 `xihan` | 换整套品牌原语梯度 |
| `data-density` | `comfortable` / `compact` | 控件高度、内衬、间隙与指示符；不缩字号与控件内图标 |
| `dir` | `ltr` / `rtl` | 逻辑属性驱动的布局镜像 |
| `data-contrast` | `default` / `more`（偏好可写 `system`） | 加强边界：每条边界对画布与面都不低于 4.5:1 |
| `data-motion` | `default` / `reduce`（偏好可写 `system`） | 局部关闭位移与缩放动效 |
| `data-transparency` | `default` / `reduce`（偏好可写 `system`） | 主题开出的透景材质切回实体面 |
| `data-material` | `standard` / `liquid` | 浮在内容之上的导航层部件换成液态面 |

**规则**：主题与对比度可以分别落在不同层级，每一层采用最近的 `data-theme` 与 `data-contrast`。

**为什么**：深色侧栏配浅色正文、只给一张图表区开高对比，都是真实需求。对比度用一组独立开关实现，`data-theme` 的取值块不碰它，所以子主题不会撤销祖先的高对比；深色取值块里声明了 `color-scheme: dark`，嵌套深色区域的滚动条与原生控件也跟着走。

**取舍**：根上写 `data-theme="system"` 时有一条纯 CSS 路径，系统切到深色就整块换值，不跑任何 JS；但它只管明暗，品牌、密度这些轴仍要由控制器写。接法见指南的[设计令牌与主题](/guide/theme)。

## 语义角色怎么翻

<XhTokenTable
  :names="['--xh-bg-page', '--xh-bg-surface', '--xh-bg-surface-raised', '--xh-bg-subtle', '--xh-bg-subtle-hover', '--xh-bg-subtle-active', '--xh-bg-brand', '--xh-bg-brand-hover', '--xh-bg-brand-active', '--xh-bg-brand-subtle', '--xh-fg-default', '--xh-fg-muted', '--xh-fg-subtle', '--xh-fg-disabled', '--xh-fg-on-brand', '--xh-border-default', '--xh-border-subtle', '--xh-border-strong', '--xh-border-control', '--xh-ring-focus']"
  value-label="浅色"
  :modes="['dark']"
  :notes="{
    '--xh-bg-page': '页面底始终比面低一档：浅色是冷灰底上放白面，深色是色阶最暗的一档',
    '--xh-bg-surface': '面',
    '--xh-bg-surface-raised': '深色档取半档 750，与淡底差一道明度，抬起面上取淡底的部件静态时才有身形',
    '--xh-bg-subtle': '墨色兑透明：浅色档墨色是纯黑、深色档是纯白，交互阶梯在深色档自然往亮端走',
    '--xh-bg-brand': '深底上品牌往亮端走才有对比',
    '--xh-bg-brand-subtle': '品牌兑面 12%：深色档兑 canvas（950）会比面还暗，兑面才比面亮一档',
    '--xh-fg-default': '层级同向，比值逐条核',
    '--xh-fg-on-brand': '深色档品牌实心底是 brand 500，白字够不着 4.5:1，改深字',
    '--xh-border-default': '墨色兑透明：深色档按最深的页面底（neutral 950）求比例，压在哪种面上都不比原中性色淡',
    '--xh-border-control': '控件边界与装饰边同一档，高对比档才单独加深',
    '--xh-ring-focus': '对画布、面与品牌淡底按下档都 ≥ 3:1',
  }"
/>

下面这几块画的是当前主题的取值，切换文档站右上角的明暗看它们翻转：

<XhTokenSwatches prefix="--xh-bg-" :steps="['page', 'surface', 'surface-raised', 'subtle', 'subtle-hover', 'subtle-active', 'brand', 'brand-subtle']" compact />
<XhTokenSwatches prefix="--xh-fg-" :steps="['default', 'muted', 'subtle', 'disabled', 'brand']" compact />
<XhTokenSwatches prefix="--xh-border-" :steps="['subtle', 'default', 'strong', 'control-hover']" compact />

**规则**：深色档的层级与浅色同向：页面底最低、面高一档、抬起的面再高一档；字与品牌往亮端走，对比度逐条与浅色档用同一套门槛核。

**为什么不反相**：反相会把阴影变成光晕、把品牌色变成补色，也会让「面比页面高」变成「面比页面低」。逐个角色重新指向原语，才能保住每一对前景与背景的对比度和层级方向。

**取舍**：深色档的边与淡底不直接取某一档中性色，而是把墨色（深色档是纯白）按比例兑透明，比例由构建期对页面底、画布、面与模态面逐个求出，取最重的那个。这样同一支描边压在哪种面上都不会比原中性色淡；代价是这些令牌的值是 `color-mix()` 表达式，不再是一个色阶名。

**在代码里**：取值来自 `@xihan-ui/tokens` 的 `semantic.dark.json`，墨色比例由 `build/ink.mjs` 求出；`contrast.spec.ts` 对两套主题逐对核文字、控件边界与焦点环。

## 深色档的几条特殊规则

- **投影用纯黑，加浓并补一道细线。** 中性色阶最暗的一档比页面底还亮，拿它当投影压不出深度。raised 在末尾补一道只画上沿的 inset 高光，lifted、floating 与 sheet 补一圈 1px 浅色细线，细节见[阴影与材质](/design/shadow)。
- **浮层面同样成立。** frosted 浮层在深色档仍是实体 surface 底 + 1px 描边 + md 档三层投影，三层分别是 50%、45%、40% 黑；边界由描边承担，不靠黑影分层。
- **状态色往亮端走。** 六族语气的实心底、淡底、文字与描边在深色档各有一套取值，`--xh-tone-*` 的槽名不变。
- **遮罩换成纯黑。** 模态遮罩 `--xh-bg-overlay` 浅色是 neutral 900 兑 40% 透明，深色换成 60% 的纯黑：深色页面本身已经很暗，同样的淡灰遮罩压不出层次。

## 高对比档

**规则**：`data-contrast="more"` 把每条边界换成一档不透明的中性色，对画布与面都不低于 4.5:1：

| 令牌 | 浅色 | 深色 |
| --- | --- | --- |
| `--xh-border-control` | neutral 600 | neutral 400 |
| `--xh-border-default` | neutral 550 | neutral 400 |
| `--xh-border-subtle` | neutral 500 | neutral 450 |
| `--xh-border-strong` | neutral 600 | neutral 300 |

同时 sheet 材质与 Tooltip 去掉投影、soft 材质去掉顶光、液态面退回实体面。

**为什么**：常规档的装饰边与控件边浅色只有 1.26:1、深色不到 2:1，靠描边加淡底一起分层；需要高对比的使用者往往看不清这种层次，边界必须单独可读。

**取舍**：高对比档整页的线会变重，信息密集的表格看起来更「格子化」，这是有意的；只想加重某一块时，把 `data-contrast="more"` 写在那一块的容器上。

**在代码里**：`contrast.spec.ts` 对两套主题的高对比档逐支核边界不低于 4.5:1，并断言它确实比常规档更重。

## 强制色与打印

- **强制色另起一套。** 面改由 `Canvas` 与 `CanvasText`，选中改由 `Highlight` 与 `HighlightText`，按钮边改由 `ButtonText`；不靠颜色的通道（对号、指示条、展开箭头转向）在这一档承担全部语义。兜底字形与焦点环在这一档改取系统色，见[图标](/design/icons)。
- **打印取消海拔与材质效果。** 纸上没有屏幕光源，投影与高光只会变成脏灰或无意义的亮边：四个海拔角色置 `none`，各材质换成实体底与描边、关闭滤镜；选中与强调改由描边与加粗表达。只重映射语义角色，不动原语。

**在代码里**：`check-forced-colors` 与 `check-forced-glyphs` 核强制色下的面、边与字形，`check-print-surface` 核打印时纯交互节点收起、投影由令牌层取消。

## 怎么接

- 首屏由服务端直接输出已解析的环境属性（`toVisualEnvironmentAttrs`），客户端接管前不闪。
- 用 `createVisualEnvironmentController` 或框架的 `XhConfigProvider`、`provideXhConfig`、`<xh-config>` 维护状态；局部区域用带 `parent` 的子控制器，只覆盖自己关心的轴。
- 自定义节点想跟着主题走，只写语义令牌与 `--xh-tone-*`，不写原语：原语在两套主题下是同一个值。

## 相关

- [色彩](/design/colors) · [阴影与材质](/design/shadow) · [主题设计器](/design/theme-designer)
- 指南：[设计令牌与主题](/guide/theme) · [无障碍与键盘规格](/guide/a11y)
