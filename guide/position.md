来源：https://ui.docs.xihanfun.com/guide/position

# 浮层定位

`@xihan-ui/position` 负责一件事：把浮层放到锚点旁的正确位置，并在页面变化时持续跟随。它是自研实现，零第三方运行时依赖。

默认共享箭头皮肤只作用于 `context-menu`、`hover-card`、`menu`、`menubar`、`popconfirm`、`popover`、`tour`、`tooltip` 自身的 `arrow` 部件。业务或其他组件使用同名 `data-part="arrow"` 不会获得浮层定位、旋转或描边裁剪。

## 概念

定位分三步：量（锚点与浮层此刻的矩形、可用区域）、算（落在哪一侧、坐标多少）、写（把坐标写回浮层）。中间那一步是纯函数 `computePlacement`，不碰 DOM，可以在单测里直接喂数字；量与跟随由引擎负责；写回由组件的 connect 产出内联样式，皮肤只读 `data-placement`、`data-positioned` 这类状态属性。

| 取舍 | 内容 |
| --- | --- |
| 好处 | 计算与 DOM 分开，翻面、贴边、箭头落点都能用数字逐条断言 |
| 好处 | 组件只认一个端口，换定位实现不改组件与皮肤 |
| 代价 | 坐标系（`absolute` / `fixed`）必须在机器、connect 与皮肤三处一致，写岔了不报错，只会整体偏移 |
| 代价 | 坐标要等浮层进入排版后才量得出，展开的第一帧必须先藏住 |

> 图：一次定位：量出矩形与可用区域，纯函数依次决定落点，再回调给组件

## 端口与实现是分开的

定位能力在 `@xihan-ui/core` 中以端口形式声明，`@xihan-ui/position` 只是它的一个实现：

```ts
export interface PositionEnginePort {
  /** 计算并持续更新浮层位置，返回值调用后停止跟随。 */
  attach: (
    anchor: Anchor,
    floating: HTMLElement,
    options: PositionOptions,
    onResult: (result: PositionResult) => void,
  ) => () => void;
}
```

组件只识别这个端口。需要换用其他定位库时，实现一份 `PositionEnginePort` 注入即可，组件与皮肤不需修改。定位判据本身也是引擎无关的：它只断言浮层最终出现在屏幕的位置，更换实现后同样适用。

`@xihan-ui/position` 的导出：

| 导出 | 说明 |
| --- | --- |
| `createPositionEngine()` | 同步引擎，返回 `PositionEnginePort` |
| `createDeferredPositionEngine()` | 延迟引擎，第一次 `attach` 时才加载本体，见[延迟引擎](#延迟引擎) |
| `loadPositionEngine()` | 提前加载引擎本体，返回 `Promise<PositionEnginePort>`；失败不缓存 |
| `computePlacement(input)` | 纯函数：给矩形与选项，算出落点，见[纯函数](#纯函数) |
| `splitPlacement` / `joinPlacement` | placement 与 `{ side, align }` 互转 |
| `intersectEdges` / `isFullyClipped` | 可用区域取交集、判锚点是否被整个挡住 |
| `ComputeInput`、`ComputeOutput`、`PositionBox`、`PositionEdges` | 上述纯函数的类型 |

## 用法

```ts
import { createPositionEngine } from "@xihan-ui/position";

const engine = createPositionEngine();

const stop = engine.attach(
  triggerEl,
  floatingEl,
  { placement: "bottom-start", offset: 8, flip: true, shift: true, strategy: "absolute" },
  ({ x, y, placement, hidden }) => {
    floatingEl.style.left = `${x}px`;
    floatingEl.style.top = `${y}px`;
    floatingEl.dataset.placement = placement;
    floatingEl.hidden = hidden;
  },
);

stop(); // 停止跟随
```

`attach` 当场算一次并回调，之后持续跟随。日常使用不涉及这一层：浮层组件内部已经接入，只需传 `placement` / `offset` 等 props。

## 延迟引擎

`createDeferredPositionEngine()` 实现同一个端口，引擎本体第一次 `attach` 时才 `import()`。库内的浮层组件都用它：浮层关着时用不上定位，引擎不进首屏，使用者的打包器把它切成按需块。加载过一次之后每次 `attach` 都是同步的，与 `createPositionEngine()` 没有区别。

第一次挂还会等 core 的浮层按需块：Portal 视觉桥在那一块里，壳上的密度、方向、主题就位之后再量，浮层不会先在错的位置露一帧。等的这段时间里调用了 `stop()`，或浮层已经不在文档里，就不再挂。在浏览器里创建时顺带登记交互预取（见[浮层第一次打开时才加载](./behavior#浮层第一次打开时才加载)），服务端创建时不登记；要提前取用 `loadPositionEngine()`。加载失败时错误在微任务里抛出，下一次 `attach` 重新取。

## 选项

| 选项 | 默认 | 说明 |
| --- | --- | --- |
| `placement` | `'bottom'` | 12 种：四个方向 × `start` / `center` / `end` |
| `offset` | `8` | 与锚点的间距（px） |
| `crossOffset` | `0` | 交叉轴上再挪多少：落在上下两侧时正值往行内结束方向（RTL 下向左），落在左右两侧时往下；先于翻面与贴边挪位，箭头仍对着锚点中心 |
| `flip` | `true` | 主轴空间不足、且对侧越界更少时翻到对侧 |
| `shift` | `true` | 交叉轴溢出时沿边推回，贴边留 4px 余量 |
| `strategy` | `'absolute'` | 坐标系，见[两套坐标系](#两套坐标系) |
| `dir` | `'ltr'` | 只改写上下两侧的 `start` / `end`：RTL 下 `start` 与锚点右缘齐平；左右两侧的纵向对齐不受方向影响 |
| `arrow` | 不算 | `{ size, padding? }`：要箭头落点就交进箭头在交叉轴上的宽度与让开圆角的余量 |
| `size` | 不算 | `true` 或 `{ padding? }`：结果里多出落定那一侧的可用空间与锚点宽度，`padding` 缺省与贴边余量一致 |
| `boundary` | 只受视口与裁剪祖先约束 | 元素或虚拟锚点：可用区域再与它此刻的矩形取交集 |
| `overlap` | 不开 | `{ minSize }`：翻面后仍放不下、这一侧主轴空间又不到 `minSize` 时，沿主轴挪进可用区域，盖住锚点的一部分；开了 `size` 时可用空间改按可用区域的整条主轴算。菜单与列表不开（盖住触发器，按下后松手会误选），引导步骤开 |

回传的 `PositionResult`：

| 字段 | 说明 |
| --- | --- |
| `x` / `y` | 浮层左上角，`strategy` 那套坐标 |
| `placement` | 最终采用的位置；翻面后与请求的不同，皮肤据 `data-placement`（取值如 `bottom-start`）画箭头、选进退场方向 |
| `hidden` | 锚点被它自己的裁剪祖先整个挡住，浮层应隐藏；与浮层落在哪儿无关 |
| `arrow?` | 箭头中心距浮层起始缘的距离，只给交叉轴那一根：上下两侧给 `x`，左右两侧给 `y`；RTL 下 `x` 已镜像成距右缘 |
| `availableWidth?` / `availableHeight?` | 落定那一侧还剩多少：主轴从可用区域那条边量到锚点，交叉轴按可用区域整条边；负值归零 |
| `anchorWidth?` | 锚点宽度，给「下拉与触发器等宽」用 |

## 两套坐标系

这是浮层最容易出错的位置：

| strategy | 坐标基准 | 被谁裁 |
| --- | --- | --- |
| `absolute` | 包含块的布局坐标 | 任何 `overflow` 祖先 |
| `fixed` | 视口坐标 | 只受改变其包含块的祖先（`transform` / `filter` / `contain` 等）约束 |

引擎对两者的处理不只是切换基准：`fixed` 时会把裁剪祖先链截断到改变包含块的祖先为止。不截断时，浮层会离开裁剪区却仍在躲避一条已不存在的边界，表现为异常翻面或被推回。

库内用引擎落位的浮层都走 `fixed`：浮层经 Portal 搬到落点之后，`fixed` 不受落点之外任何滚动容器的裁剪。引擎的缺省 `absolute` 给自己直接调用、浮层留在原地的场景。

::: warning 坐标系必须三处一致
状态机传给引擎的 `strategy`、`connect` 产出的内联 `position`、皮肤中 `positioner` 规则的 `position`，三处必须写同一个值。任意一处不一致，引擎按一套坐标计算、CSS 按另一套渲染，整族浮层会整体偏移一个 `scrollY`，且没有任何报错。

仓库中有一道门禁（`check-overlay-strategy.mjs`）专门检查这三处。它按解剖自动发现带 `positioner` 部件的组件，新增的浮层组件不用登记就受检；不问引擎要坐标的（对话框、抽屉这类由皮肤 inset 摆放的）、跑别人机器的、坐标全由 connect 写进内联样式的，以及没有 `positioner` 而由皮肤摆放的，各自带理由登记在 `tooling/scripts/lib/overlay-families.mjs` 里，门禁反过来核实这些理由仍然成立。
:::

## 纯函数

`computePlacement(input)` 是引擎的计算核心。`input` 与 `PositionOptions` 大体同名，差别在于矩形已经量好、可用区域已经算好：`anchor` 与 `floating` 是矩形与尺寸，`clip` 是可用区域的四条边，`padding` 是贴边余量（引擎传 4）。计算顺序固定：原始落点 → 翻面 → 贴边挪位 → 盖住锚点 → 箭头 → 可用空间。

下面的例子在 800 × 600 的可用区域里摆一个 200 × 120 的浮层，锚点 80 × 32，`offset` 8，`padding` 4：

```ts
import { computePlacement } from "@xihan-ui/position";

const clip = { top: 0, right: 800, bottom: 600, left: 0 };
const base = {
  anchor: { x: 100, y: 100, width: 80, height: 32 },
  floating: { width: 200, height: 120 },
  clip,
  placement: "bottom-start",
  offset: 8,
  flip: true,
  shift: true,
  padding: 4,
} as const;

computePlacement(base);
// { x: 100, y: 140, placement: 'bottom-start' }
```

| 改动 | 结果 | 说明 |
| --- | --- | --- |
| 锚点移到 `y: 520` | `{ x: 100, y: 392, placement: 'top-start' }` | 下方放不下，翻到上方 |
| 同上，`flip: false` | `{ x: 100, y: 560, placement: 'bottom-start' }` | 守着下方，越出可用区域 |
| 锚点移到 `x: 700` | `{ x: 596, y: 140 }` | 右侧顶边，贴边挪回并留 4px |
| 同上，`shift: false` | `{ x: 700, y: 140 }` | 不挪，越出右边 |
| `dir: 'rtl'` | `{ x: 4, y: 140 }` | `start` 与锚点右缘齐平，左侧越界后挪回 |
| `crossOffset: 10` | `{ x: 110, y: 140 }` | 交叉轴先挪 10 |
| `placement: 'bottom'`，`arrow: { size: 8√2, padding: 8 }`，`size: { padding: 4 }` | `{ x: 40, y: 140, arrow: { x: 100 }, availableWidth: 792, availableHeight: 456, anchorWidth: 80 }` | 箭头对准锚点中心；下方从锚点量到边还剩 456 |

`overlap` 的例子：锚点在 `y: 250`、浮层高 400，上下都放不下，下方主轴空间是 600 − 282 − 8 − 4 = 306。`overlap: { minSize: 300 }` 时 306 够用，仍贴在锚点下方（`y: 290`，越出底边，交给调用方按可用空间限高）；`minSize: 320` 时不够，主轴也钳回可用区域，得到 `y: 196`，盖住锚点的一部分，`placement` 仍报 `bottom-start`。

其余几个：

| 调用 | 结果 |
| --- | --- |
| `splitPlacement('bottom-start')` | `{ side: 'bottom', align: 'start' }` |
| `splitPlacement('top')` | `{ side: 'top', align: 'center' }` |
| `joinPlacement('left', 'center')` | `'left'` |
| `joinPlacement('left', 'end')` | `'left-end'` |
| `intersectEdges(clip, { top: 50, right: 900, bottom: 500, left: -10 })` | `{ top: 50, right: 800, bottom: 500, left: 0 }`；不相交时宽高为负 |
| `isFullyClipped({ x: 10, y: -40, width: 50, height: 30 }, clip)` | `true`：整个在上边之外 |
| `isFullyClipped({ x: 10, y: -20, width: 50, height: 30 }, clip)` | `false`：还露出一截 |
| `isFullyClipped({ x: 0, y: 0, width: 0, height: 0 }, clip)` | `false`：零尺寸锚点按点判，压在边界上算在内 |

## 虚拟锚点

上下文菜单、文本选区这类没有实体元素的锚点，给一个能返回矩形的对象即可：

```ts
const virtual = {
  getBoundingClientRect: () => ({ x: event.clientX, y: event.clientY, width: 0, height: 0 }),
};
engine.attach(virtual, floatingEl, { placement: "bottom-start" }, apply);
```

计算的第一步即把元素锚点与虚拟锚点统一为矩形，之后没有任何区别。虚拟锚点没有节点可观察：窗口与浮层祖先滚动、视口变化时仍会重读它的矩形，但不做尺寸观察与「被挤走」检测，也没有裁剪祖先，`hidden` 只按视口判。矩形在这些时机之外变化时（跟着指针走），由调用方重新 `attach`。输入框里的光标位置可以用 core 的 `caretClientRect` 拼出虚拟锚点，见[光标矩形](./behavior#光标矩形)。

## 浮层组件的定位参数

库内浮层由 Headless 的共享函数把组件 props 转成 `PositionOptions`：

- 坐标系固定为 `fixed`，`dir` 取组件所在处的书写方向。
- 间距缺省 8；带箭头的浮层交进箭头在交叉轴上的宽度 8√2（皮肤画的是边长 8px 的方块转 45°，占的是对角线）与让开浮层圆角的余量 8。
- 锚定浮层（Popover、Popconfirm、Hover Card、Tooltip）多出三个微调属性，原样交给引擎：`crossOffset`、`flip`（`false` 时守着 `placement` 那一侧，交叉轴贴边挪位仍然生效）与 `boundary`（每次定位现读它此刻的矩形）。没写的不交，落回引擎缺省。
- 要按可用空间限高限宽的浮层（下拉列表一类）开 `size`，connect 把可用空间与锚点宽度转成内联自定义属性交给皮肤。

## 落位后显示

浮层的坐标依赖自身尺寸，而尺寸要等元素进入 DOM 参与排版后才能测量：无法先定位再展开，顺序只能是渲染、测量、定位。展开的前几帧坐标仍是兜底的 0，不处理时浮层会先在视口左上角闪现一帧：快机器上这一帧在绘制前闭合，慢机器或开启 devtools 时会被绘制。

因此定位层有一条生命周期契约，落在皮肤基线与连接层两处：

- `reset.css` 给所有 `[data-part='positioner']` 默认 `visibility: hidden`，只有带 `data-positioned` 的才显示。使用 visibility 而不是 display：`display: none` 会让浮层退出排版，引擎无法测量其尺寸。
- 连接层在引擎回报坐标后写入 `data-positioned`：使用引擎坐标的经 `overlayPositioned(position)`，它在 `x` 已有值且 `hidden` 不为真时成立；由皮肤 inset 直接摆放的对话框、抽屉、图片查看器恒带，它们没有尚未测量完成的窗口。
- 判据与展开态无关：收起中的浮层保留坐标播完退场；重开前由各状态机的 `trackPosition` 先清除坐标，因此再次落位前同样隐藏。`(0, 0)` 是合法坐标，判据只判断 `x` 是否存在。
- 锚点被滚出可视区时引擎置 `hidden`：`data-positioned` 随之撤下，连接层另写 `data-hidden`，各皮肤据此隐藏。

未接线的新浮层只会不显示，不会闪现：`check-overlay-positioned` 门禁在构建前即报出。

多面板共用一份坐标的组件（菜单栏、侧栏的折叠弹出）还要逐面板记录：切换时共享份立即归新面板所有，正在收起的面板若从共享份取坐标会当场归零。菜单栏此外遵循原生菜单栏的惯例：首开有进场、末收有退场，相邻切换瞬时切换；且新面板落位前上一面板保持显示（`data-instant` 与交接），否则两者之间的空档快速掠过会形成频闪。

## 跟随

`attach` 之后引擎会持续更新位置，覆盖这些情况：

- 页面滚动、容器滚动
- 视口尺寸变化
- 锚点或浮层自身尺寸变化
- 锚点没改尺寸、只是被别处的布局挤走（以锚点此刻的位置圈出观察区域，交叉比一变即重算）
- 锚点被动画带着走（所在的对话框还在播进场、抽屉还在滑进来）：重算时锚点与上一次不在同一处就逐帧重算，停住为止
- 祖先链上的 `transform` / 缩放容器
- `html`、`body` 或任一祖先上的 CSS `zoom`（整页缩放）：浮层照样贴着锚点，间距随 `zoom` 一起缩放

同一帧里的多个触发合并成一次计算，排在下一帧之前完成：滚动事件在同一帧的绘制之前就派完了，合并后既不掉帧也不多算。静置时不空转，`stop()` 之后不再有任何回调。这两条与各个 placement 的贴边对齐、翻面与避让（各配一条关闭后应当溢出的对照）、缩放容器、CSS `zoom`、裁剪后的 `hidden` 一起，构成在浏览器中运行的定位契约判据。

## 大型项目建议

- 页面主体放在 `transform`、`filter` 或 `contain` 的容器里时（动画过渡的路由容器、虚拟滚动的偏移层），浮层会以它为包含块。用库内浮层不受影响（经 Portal 搬到落点、走 `fixed`）；自己直接调引擎、浮层又留在原地时，先确认包含块再选 `strategy`。
- 限定浮层只在某块区域里摆（分栏布局里的右栏、画布区域），给锚定浮层传 `boundary`，不要靠 `shift` 的余量或 CSS 硬推。
- 下拉列表的高度交给 `size` 回报的可用空间（皮肤已接好），不要在业务样式里写死 `max-height`：翻面后的那一侧可用空间可能更小。
- 不确定一次定位为什么翻面时，把量到的矩形喂给 `computePlacement` 单测复现，比在浏览器里拖窗口稳定。
- 首屏不打开浮层的页面不要从主入口同步引入 `createPositionEngine`，用延迟引擎，让定位本体留在按需块里。

## 扩展与二次开发

### 自己的浮层用引擎落位

自建一个跟随锚点的小面板，接法与库内一致：`fixed`、先藏住、拿到坐标后再显示。

```ts
import { createDeferredPositionEngine } from "@xihan-ui/position";

const engine = createDeferredPositionEngine();
panel.style.position = "fixed";
panel.style.visibility = "hidden";

const stop = engine.attach(button, panel, { placement: "right-start", strategy: "fixed", size: true }, (r) => {
  panel.style.left = `${r.x}px`;
  panel.style.top = `${r.y}px`;
  panel.style.maxHeight = `${r.availableHeight}px`;
  panel.dataset.placement = r.placement;
  panel.style.visibility = r.hidden ? "hidden" : "visible";
});
```

`strategy` 与 `panel.style.position` 写同一个值，这就是[两套坐标系](#两套坐标系)里那条三处一致的规矩在自建场景里的样子。

### 换一个定位实现

实现 `PositionEnginePort`，在 `attach` 里按 `PositionOptions` 算出 `PositionResult` 并持续回调、返回停止函数即可。组件只认端口；要保持与库内行为一致，至少照顾到全部 `placement` 取值、翻面、贴边、`hidden`，以及 `arrow`、`size` 两个按需字段（没要时不给）。浏览器里的定位契约判据只看浮层最终在屏幕上的位置，可以直接拿来验收新的实现。

### 只用计算部分

服务端预排、画布或图表里的标注框没有真实 DOM 浮层，可以只用 `computePlacement`：自己给出 `anchor`、`floating` 尺寸与 `clip`，拿到落点后按自己的坐标系画出来。

## 常见问题

**浮层整体往下偏了一截，偏移量正好是页面滚动距离。** 三处坐标系没对齐：引擎按 `fixed` 算、皮肤按 `absolute` 渲染，或反过来。见[两套坐标系](#两套坐标系)。

**浮层贴着容器边缘反复翻面。** 用了 `absolute`，浮层还在躲一个已经不裁它的祖先；库内浮层走 `fixed` 不会这样，自建时改用 `fixed` 或调整 `boundary`。

**滚动之后浮层消失了。** 锚点被它的滚动容器整个挡住，引擎回报 `hidden`，这是预期行为；锚点重新露出来后浮层自动出现。

**浮层打开时先在左上角闪一下。** 自建浮层没有在拿到坐标之前藏住。见[落位后显示](#落位后显示)。

## 相关

- [组件参考](../components/)：带 `positioner` 部件的组件
- [行为原语](./behavior)：定位之外的层栈、消隐与焦点
- [测试与质量门禁](./testing)：定位契约的验证方式
