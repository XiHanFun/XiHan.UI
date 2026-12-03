来源：https://ui.docs.xihanfun.com/guide/pointer

# 指针原语

`@xihan-ui/pointer` 收纳指针交互中容易出错的公共几何与生命周期。自研实现，零运行时依赖，分为以下几层：

| 层 | 内容 |
| --- | --- |
| 指针会话 | 一根指针从按下到抬起的跟手、过滤、松手速度与收尾 |
| 多指会话与双指几何 | 同时跟住多根指针，以及两指的间距、中点、连线角度与相对起始那一刻的缩放 / 位移 / 转角 |
| 拖放几何 | 排序落点投影、跨列表插入、让位位移、激活阈值、边缘自动滚动 |
| 尺寸调整几何 | 八向边推动，带吸附步进、宽高比、上下限与容器夹取 |
| 滚轮换算 | 按行、按页计量的滚动量折成像素 |

拖放、尺寸调整与滚轮换算是纯函数：不涉及 DOM、不持有状态，输入几何、输出几何，因此可以在无 DOM 的用例中直接断言。

## 概念

跟手交互看似简单，正确实现需要同时满足四点：

- 监听挂在文档上，而不是按下的元素上。挂在元素上时，指针一旦滑出即中断，滑块拖到一半停住、面板中途脱落。
- 必须处理 `pointercancel`。系统随时可能收回指针（移动端被浏览器判定为页面滚动、笔离开数位板、来电打断）。不处理时状态永远停在拖动中，元素持续跟随指针。
- 多指同时按下时，第二根手指不应劫持正在进行的会话。不识别 `pointerId` 时，触屏上双指触碰会使拖拽目标瞬移到另一根手指下。
- 拆卸路径必须完整移除监听。拖动中组件被卸载而监听仍挂在文档上时，后续每次指针移动都在向已销毁的状态机发送事件。

四条中遗漏任何一条，症状都是偶发、只在真机上出现、难以复现。会话一次性正确实现这四条，需要跟手的组件直接调用。会话只管「指针此刻在哪、怎么结束的」，是否在拖、拖的是谁由组件的状态机决定（见[状态机运行时](./machine)），这与[无头组件](/concepts/headless)的分层一致：行为与几何在底层，业务含义在上层。

> 图：一次拖动里组件、会话与文档之间的往来，会话挂在拖动态的 effect 上

## 指针会话

```ts
import { createPointerSession, resolveSessionDoc } from "@xihan-ui/pointer";

const session = createPointerSession({
  doc: resolveSessionDoc(trackEl),
  onMove: ({ point }) => {
    // point.clientX / point.clientY
  },
  onEnd: ({ reason, velocity }) => {
    // reason: 'pointerup' | 'pointercancel'
    // velocity: { x, y }，像素每秒
  },
});

session.dispose(); // 移除监听，重复调用是安全的
```

日常使用不涉及这一层：需要跟手的组件内部已经接入。

| 选项 | 必填 | 说明 |
| --- | --- | --- |
| `doc` | 是 | 会话跟随的文档。传 `null` 时会话退化为空操作，`dispose` 照常可调用 |
| `pointerId` | 否 | 只跟随该指针，其他指针的事件全部过滤。不传则不过滤 |
| `onMove` | 是 | 指针移动 |
| `onEnd` | 是 | 指针抬起或被系统收回。两种情形合计只回送一次 |

两个回调收到的字段：

| 字段 | 回调 | 说明 |
| --- | --- | --- |
| `point` | 两者 | `{ clientX, clientY }`，视口坐标 |
| `pointerId` | 两者 | 这次事件的指针 |
| `pressure` | 两者 | 浏览器给的压感，原样回送；无压感设备一般为 0.5 |
| `event` | 两者 | 原始 `PointerEvent` |
| `reason` | `onEnd` | `'pointerup'` 抬起，`'pointercancel'` 被系统收回 |
| `velocity` | `onEnd` | 松手速度：抬起前最近 80ms 内的移动按首尾位移除以时间差，像素每秒；这段时间里不足两个采样（停住再抬起）或被系统收回时为 `{ x: 0, y: 0 }` |

`onEnd` 之后会话不再回调，但监听仍挂着，直到 `dispose()`：拆卸统一走 `dispose`，不靠结束回调自己摘。松手速度给惯性滑动、甩动关闭这类手势用：拿它交给[动效原语](./motion)里的弹簧或投射函数，算出松手后该滑多远。

### 跟随的文档

`resolveSessionDoc(el)` 的解析顺序：元素自身的文档 → 全局 `document` → `null`。

按元素解析而不是直接取全局，是因为组件可能渲染在 iframe 或另一个文档中，跟错文档的表现是指针一移动即中断。元素尚未就位（首帧尚未布局）时退回全局；没有全局（无 DOM 的纯逻辑测试）时返回 `null`，此时会话不做任何事，状态照常转移，只是没有指针可跟随。

### 在状态机里接

在状态机中的接法是把会话挂进拖动态的效应，效应拆卸时 `dispose`：状态一离开拖动态，监听自动移除：

<!-- eslint-skip -->

```ts
effects: {
  trackPointer: ({ send, refs }) => {
    const session = createPointerSession({
      doc: resolveSessionDoc(refs.get('getTrackEl')()),
      onMove: ({ point }) => send({ type: 'DRAG.MOVE', point }),
      onEnd: () => send({ type: 'DRAG.END' }),
    })
    return () => session.dispose()
  },
},
```

签名板（Signature Pad）多传一个 `pointerId`：起笔指针的 id 在效应挂载前已记入 refs，笔画因此不会被第二根手指接管；起笔时没拿到 `pointerId`（程序化派发的事件）就不过滤。

### 使用的组件

单指会话的用户：`slider` · `switch` · `splitter` · `scrollbar` · `color-picker` · `image-cropper` · `floating-panel` · `float-button` · `dialog` · `signature-pad` · `sortable` · `resizable` · `table`，以及 `@xihan-ui/designer-shell` 的拖动、标尺、小地图与变换框。多指会话的用户：`carousel` · `image-viewer` · `tabs` · `tree`。

## 多指会话与双指几何

`createMultiPointerSession` 同时跟随多根指针：`add()` 记录新按下的指针，`onChange` 在任何一根移动或抬起时回送当前全部触点（按落下先后排序，抬起一根时回送少了那根之后的样子），最后一根离开才触发 `onEnd`。

| 成员 | 说明 |
| --- | --- |
| `add(point)` | 记下一根新按下的指针 `{ pointerId, clientX, clientY }`；按下不由会话接管，哪几根算数由调用方决定 |
| `points()` | 当前跟着的触点，按落下先后 |
| `dispose()` | 移除监听 |
| `onEnd({ reason, velocity })` | 最后一根离开；`velocity` 是最后抬起那根手指的松手速度，算法与单指会话相同 |

```ts
import type { PinchSnapshot } from "@xihan-ui/pointer";
import { createMultiPointerSession, pinchChange, pinchSnapshot, resolveSessionDoc } from "@xihan-ui/pointer";

let start: PinchSnapshot | null = null; // 双指起始那一刻的快照

const session = createMultiPointerSession({
  doc: resolveSessionDoc(el),
  onChange: (points) => {
    if (points.length < 2) {
      start = null; // 退回单指时丢掉基准，下次凑齐两指重新记录
      return;
    }
    const now = pinchSnapshot(points[0], points[1]);
    start ??= now;
    const { scale, translate, rotate } = pinchChange(start, now);
  },
  onEnd: ({ reason }) => {
    start = null;
    // reason 为 'pointercancel' 时应恢复原状，'pointerup' 才是落定
  },
});

// 按下不由会话接管：哪几根指针算数由调用方决定，在自己的 pointerdown 里交给会话
el.addEventListener("pointerdown", (event) => {
  session.add({ pointerId: event.pointerId, clientX: event.clientX, clientY: event.clientY });
});
```

`pinchSnapshot(a, b)` 记录两指此刻的间距、中点与连线角度；`pinchChange(start, now)` 由起始快照与当前快照算出相对起始时刻的缩放、位移与转角。相对起始计算而不是相对上一帧，是因为逐帧累乘会累积浮点误差。触点数变化时应重新记录基准：从双指退回单指时不重新记录，剩余手指会沿用上一段的缩放基准继续，画面会跳动。

| 调用 | 结果 |
| --- | --- |
| `pinchSnapshot((100, 100), (200, 100))` | `{ distance: 100, center: { x: 150, y: 100 }, angle: 0 }` |
| `pinchSnapshot((80, 120), (230, 120))` | `{ distance: 150, center: { x: 155, y: 120 }, angle: 0 }` |
| 两者的 `pinchChange` | `{ scale: 1.5, translate: { x: 5, y: 20 }, rotate: 0 }` |
| 连线从水平转到竖直向下 | `rotate: π/2`（约 1.5708） |

角度按视口坐标（y 轴向下）取 `atan2`，所以屏幕上顺时针转为正，与 CSS `rotate` 的正方向一致；转角归一到 (−π, π]，转过半圈以上不会突然跳回。起始间距为 0（两指落在同一点）时 `scale` 恒为 1。

`onEnd` 的 `reason` 需分开处理：被系统收回时应恢复原状，抬起才是落定提交。会话本身可以重复使用：最后一根手指抬起只是本场结束，不是会话作废，因此可以挂在根级效应上常驻。

走马灯（Carousel）只把第一根手指交给会话（单指划动，划动中第二根落下不计入）；图片查看器（Image Viewer）用双指缩放，两指整体平移时只改偏移不改缩放。

## 拖放几何

以下纯函数，`sortable` / `table` / `tree` / `tabs` 的重排都建立在其上：

| 导出 | 签名 | 用途 |
| --- | --- | --- |
| `projectSortable` | `({ rects, from, delta, axis }) => { to, offsets }` | 此刻的落点下标与每一项的位移（被拖项是跟手位移，其余是让位） |
| `sortableOffsets` | `({ rects, from, to, dragDelta? }) => DndDelta[]` | 只取位移；键盘拖拽不给 `dragDelta`，被拖项直接落到目标槽位 |
| `projectInsertion` | `({ rects, point, axis, direction? }) => number` | 别的列表中的一项被拖入时的插入下标 |
| `insertionOffsets` | `({ rects, index, axis, size, gap, box, direction? }) => DndDelta[]` | 插入点及其后各项的让位 |
| `insertionSlot` | 同上 `=> DndDelta` | 拖入项落进的那一格的左上角 |
| `shouldActivate` | `(delta, { distance? }) => boolean` | 本次位移是否足以开始拖动，`DEFAULT_ACTIVATION_DISTANCE` 为 5 |
| `edgeScrollDelta` | `({ bounds, point, threshold?, speed? }) => DndDelta` | 拖到容器边缘时这一帧该滚多少，`DEFAULT_EDGE_THRESHOLD` 48、`DEFAULT_EDGE_SPEED` 12 |
| `moveItem` | `(list, from, to) => T[]` | 先移除后插入的下标折算，返回新数组 |

`axis` 可取 `'horizontal'`、`'vertical'` 或 `'both'`（换行网格，落点按最近中心判）；跨列表插入只取前两种。`direction` 只在目标列表不足两项、判不出排布方向时用，缺省 1，水平反向排布为 -1。

三条判据：

- 落点按被拖项的中心是否越过其他项的中心判定，不按矩形相交。项高不一致时相交判据会在边界反复跳动；沿轴扫描遇到未越过的即停止，落点因此连续，不会从第 0 位跳到第 5 位。
- 几何一律取按下时刻的快照。让位之后布局已变化，用变形后的几何再计算会自激振荡。拖动中版面滚动产生的漂移由调用方换算回快照坐标。
- 激活阈值用直线距离而不是分轴比较。斜向拖动 4px + 4px 的实际位移是 5.7px，分轴比较会判定为未移动。

下面的例子是四个 200 × 40 的项竖排、间距 8（起点 0、48、96、144）：

| 调用 | 结果 |
| --- | --- |
| `projectSortable({ rects, from: 0, delta: { x: 0, y: 60 }, axis: 'vertical' })` | `to: 1`，位移 `[(0, 60), (0, -48), 0, 0]` |
| 同上但 `delta.y` 为 20 | `to: 0`，只有被拖项跟手 `(0, 20)` |
| `sortableOffsets({ rects, from: 0, to: 2 })` | `[(0, 96), (0, -48), (0, -48), 0]` |
| `projectInsertion({ rects, point: { x: 100, y: 70 }, axis: 'vertical' })` | `2`：中心在 y 70 之前的有两项 |
| `insertionOffsets({ …, index: 2, size: 200 × 40, gap: 8 })` | `[0, 0, (0, 48), (0, 48)]` |
| `insertionSlot({ …, index: 2 })` / `index: 4` | `(0, 96)` / `(0, 192)` |
| `shouldActivate({ x: 4, y: 4 })` / `({ x: 3, y: 3 })` | `true` / `false` |
| `shouldActivate({ x: 1, y: 0 }, { distance: 0 })` | `true`：滑块、取色区这类点哪儿到哪儿的部件传 0 |
| `edgeScrollDelta`，容器高 400，指针 y 390 / 376 / 450 | `y: 9.5` / `6` / `12`：速度随入侵深度线性上升，出了容器按贴死边缘算 |
| `moveItem(['a', 'b', 'c', 'd'], 0, 2)` | `['b', 'c', 'a', 'd']` |
| `moveItem(['a', 'b'], 0, 5)` | `['a', 'b']`：越界原样返回一份拷贝 |

## 尺寸调整几何

`resizeRect({ rect, edge, delta, constraints? })` 计算推动某条边之后的矩形，`edge` 为 `n`、`s`、`e`、`w` 与四个角 `ne`、`nw`、`se`、`sw`。`clampSize`、`snapSize`、`applyAspectRatio` 是它使用的三条约束，也单独导出。可调尺寸（Resizable）与浮动面板（Floating Panel）用 `resizeRect`，表格（Table）的列宽用其中的 `clampSize`。

| 约束 | 说明 |
| --- | --- |
| `minWidth` / `minHeight` / `maxWidth` / `maxHeight` | 上下限；先夹上限、后夹下限，上限比下限还小时以下限为准 |
| `aspectRatio` | 宽 ÷ 高；四条边各按自己那一轴算出另一轴，四个角一律以宽为准 |
| `step` | 吸附步进：宽高各自落到最近的整数倍 |
| `bounds` | 容器矩形，越界就把尺寸收回来 |

两条硬规则：

- 西边与北边移动的是矩形的起点，因此位置随之变化；尺寸先经过约束，起点再按实际收缩量回算：顶到下限之后对边才不会继续漂移。
- 约束次序是吸附 → 宽高比 → 上下限 → 容器，夹取优先于比例。顶到容器或上下限时比例会被打破，因为边界是硬约束而比例是意图；反之（保比例、越界）会把矩形推到容器外。

| 调用 | 结果 |
| --- | --- |
| 200 × 100 的矩形推东边 37，`step: 10` | 宽 240（237 吸附到 240） |
| 同一矩形（x 100）推西边 180，`minWidth: 80` | `{ x: 220, width: 80 }`：起点按实际收缩量回算 |
| 160 × 90 推东南角 40，`aspectRatio: 16 / 9` | 200 × 112.5 |
| 推东边 500，`bounds` 宽 400 | 宽 400 |
| `clampSize({ width: 10, height: 999 }, { minWidth: 50, maxHeight: 300 })` | `{ width: 50, height: 300 }` |
| `snapSize({ width: 123, height: 47 }, 8)` | `{ width: 120, height: 48 }` |
| `applyAspectRatio({ width: 160, height: 1 }, 16 / 9, 'width')` | `{ width: 160, height: 90 }` |

## 滚轮换算

`WheelEvent` 的 `deltaMode` 为 1 或 2 时，滚动量按行或按页计量，浏览器不给像素值。`wheelPixels(event, { line?, page? })` 按一行 16 像素、一页 400 像素（都可指定）换算，返回 `{ x, y }`；按像素计量时原样返回，其他 `deltaMode` 也按像素处理。滚动的是某个容器时，`page` 可以传它的可见长度。

| 调用 | 结果 |
| --- | --- |
| `wheelPixels({ deltaX: 0, deltaY: 3, deltaMode: 1 })` | `{ x: 0, y: 48 }` |
| `wheelPixels({ deltaX: 0, deltaY: 1, deltaMode: 2 }, { page: 600 })` | `{ x: 0, y: 600 }` |
| `wheelPixels({ deltaX: 5, deltaY: 120, deltaMode: 0 })` | `{ x: 5, y: 120 }` |

`tabs` 的滚轮滚动、关系图与直角坐标图的滚轮缩放，以及 `@xihan-ui/designer-kit` 的视口缩放都使用它。

## 本包不负责的部分

- 不涉及 DOM，不改样式，不调用 `setPointerCapture`
- 不换算业务坐标（轨道百分比、裁剪框、面板位置由各组件计算）
- 不做时序类手势识别（轻点、长按、双击都不在这一层）
- 不持有拖动状态：是否在拖、拖的是谁、松手后写回何处，全在组件的状态机中

这些留给调用方，是因为同一段跟手在不同组件中含义完全不同：滑块需要轨道上的比例，面板需要相对起点的位移，签名板需要压感曲线。本包只保证指针当前位置与几何计算两件事正确。

## 大型项目建议

- 业务里的拖动交互（看板换列、画布上拖节点）统一经 `createPointerSession`，不要在各处手写 `pointermove` 监听：取消、多指与拆卸这三条最容易在某一处漏掉。
- 会话挂在状态机拖动态的 effect 或组件卸载钩子上，确保离开拖动态、组件卸载、路由切换都会 `dispose`。
- `pointercancel` 与 `pointerup` 分开写：收回时把位置退回按下前，抬起才提交。把两者当成同一件事处理，移动端一滚动就会误提交。
- 拖放计算全程用按下时刻的矩形快照；容器在拖动中滚动时，把滚动量换算进 `delta`，不要每帧重量项矩形。
- 自己的拖动交互要和库内组件手感一致时，激活阈值、边缘滚动的阈值与速度直接用导出的缺省常量，不另定数字。

## 扩展与二次开发

### 给自建拖动加激活阈值与边缘滚动

```ts
import { createPointerSession, edgeScrollDelta, resolveSessionDoc, shouldActivate } from "@xihan-ui/pointer";

function onPointerDown(down: PointerEvent) {
  let dragging = false;
  const session = createPointerSession({
    doc: resolveSessionDoc(card),
    pointerId: down.pointerId,
    onMove: ({ point }) => {
      const delta = { x: point.clientX - down.clientX, y: point.clientY - down.clientY };
      dragging ||= shouldActivate(delta);
      if (!dragging)
        return;
      moveCard(delta);
      const scroll = edgeScrollDelta({ bounds: board.getBoundingClientRect(), point: { x: point.clientX, y: point.clientY } });
      board.scrollBy(scroll.x, scroll.y);
    },
    onEnd: ({ reason }) => {
      session.dispose();
      if (reason === "pointercancel")
        resetCard();
      else if (dragging)
        commitCard();
    },
  });
}
```

### 自建可排序列表

按下时量一次各项矩形，移动时用 `projectSortable` 算落点与位移、写到各项的 `translate`，松手时用 `moveItem` 生成新顺序交回数据源；键盘移动用 `sortableOffsets({ rects, from, to })` 共用同一套让位。换位动画可以交给 core 的 `trackReorder`，见[列表与展开动效](./behavior#列表与展开动效)。

### 在纯逻辑测试里驱动

`createPointerSession({ doc: null, … })` 与 `createMultiPointerSession({ doc: null, … })` 是空操作，状态机的转移照常可测；几何函数不依赖 DOM，直接喂数字断言。真实的指针时序（取消、多指、跨 iframe）仍要在浏览器测试里验证。

## 常见问题

**拖到一半松手后元素还粘在指针上。** 没有处理 `pointercancel`，或结束后没有 `dispose`。会话收到取消也会回调 `onEnd`，按 `reason` 退回原样。

**双指触碰时拖动目标跳到另一根手指下。** 会话没有传起始的 `pointerId`。

**在 iframe 里一拖就断。** 会话跟错了文档：用 `resolveSessionDoc(元素)`，不要直接用全局 `document`。

**斜着轻拖没有反应。** 位移没超过激活阈值 5px；需要按下即拖的部件给 `shouldActivate` 传 `{ distance: 0 }`。

## 相关

- [行为原语](./behavior)：层栈、焦点与列表动效
- [动效原语](./motion)：松手速度接惯性与弹簧
- [状态机运行时](./machine)：会话挂在 effect 上的生命周期
