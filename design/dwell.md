来源：https://ui.docs.xihanfun.com/design/dwell

# 停留时长

提示延迟、自动播放间隔、轻提示停留、滚动条隐藏延迟这类时间是等待，不是动效：它们决定一件事什么时候发生，不决定变化本身怎么过渡。这一页列出各组件的缺省等待，并讲清它们为什么不走动效令牌、为什么不受减弱动效影响。

## 等待与过渡的分界

一次悬停提示从出现到收起，时间线上交替出现两种时间：

> 图：一次 Tooltip 从悬停到收起：等待打开与保留是停留，由组件属性给；进场与退场是过渡，由动效令牌给

| | 停留时长 | 动效时长 |
| --- | --- | --- |
| 回答什么 | 什么时候开始、什么时候结束 | 变化本身持续多久、走什么曲线 |
| 由谁给 | 组件属性的缺省值（如 `openDelay`、`duration`） | `--xh-motion-duration-*` 与 `--xh-motion-ease-*` 令牌 |
| 减弱动效下 | 不变（自动播放除外） | 去掉位移，只留淡变或直接到位 |
| 典型值 | 几十毫秒到几秒 | 150ms 到 320ms，循环与数据类另计 |

**规则**：停留时长作为组件属性给出缺省值，不经动效令牌，也不受减弱动效影响。

**为什么**：减弱动效去掉的是运动，不是让提示更早消失或更晚出现。一个开了减弱动效的用户，同样需要轻提示停够时间才读得完，同样不希望指针扫过工具栏时每个提示都弹出来。如果把停留时长也挂在 `data-motion="reduce"` 上缩短，读得慢的人反而更吃亏。

**取舍**：

- 停留时长写成令牌，可以在主题里统一调，但它和视觉无关，换肤时不该跟着变；而且同一个组件的不同实例常需要不同的等待（一条警告通知要停得比一条「已保存」更久），属性比令牌更合适。
- 反过来，过渡时长如果写成属性，每个组件各写一个毫秒数，全库的节奏就散了，所以动效只走令牌，组件不写固定毫秒。

唯一的例外是自动播放：持续变化的内容在减弱动效下不自己起播。Carousel 在减弱动效下不自动轮播，用户按播放开关照常播放。

## 悬停与长按

| 组件 | 属性 | 缺省 | 说明 |
| --- | --- | ---: | --- |
| Tooltip | `openDelay` / `closeDelay` | 150 / 100ms | 悬停打开前的等待、离开后的保留；键盘聚焦立即打开，不等这两段 |
| HoverCard | `openDelay` / `closeDelay` | 700 / 300ms | 同 Tooltip；指针离开触发器或卡片都开始计关闭 |
| Menu 子菜单 | `openDelay` / `closeDelay` | 100 / 300ms | 悬停展开子菜单前的等待；指针在安全三角里停滞超过关闭延迟即放弃 |
| SideNav 折叠态弹出 | 无 | 100 / 300ms | 图标栏上悬停顶层分支、弹出子级面板前的等待与离开后的保留；与 Menu 子菜单的缺省同源，内部取值，不作为属性开放 |
| NavigationMenu | `openDelay` / `closeDelay` / `skipDelay` | 200 / 300 / 300ms | 悬停展开前的等待；指针离开整套导航后的保留，从入口划向面板时穿过两者之间的空隙；收起后这段时间内碰到另一个入口直接展开 |
| Pagination 省略位浮层 | `openDelay` / `closeDelay` | 200 / 300ms | 悬停省略位打开页码浮层 |
| ContextMenu | `longPressDelay` | 700ms | 触屏长按打开菜单 |

几个数为什么这样定：

- **打开等待防误触**。指针从页面一侧移到另一侧会扫过很多元素，没有打开等待，路过的每个提示都会闪一下。Tooltip 只有一行字，误开的代价低，等待就短；HoverCard 是一整张卡片，误开会盖住一大块内容，等待就长。
- **关闭保留给指针留路**。指针从触发器移到浮层上需要穿过一段空隙，保留时间让这段路走得过去；HoverCard 的卡片里可能有链接，保留更长。
- **聚焦不等**。键盘用户按 Tab 到达一个元素就是明确的意图，没有「路过」这回事，所以 Tooltip 与 HoverCard 聚焦时立即打开。
- **安全三角**。子菜单展开后，指针斜着移向子菜单时会短暂经过别的菜单项；在指针朝子菜单方向移动的三角区内不切换，停滞超过关闭延迟才放弃。

同一组里的提示共用一个接替窗口 `skipDelay`，缺省 300ms：另一个提示还开着，或刚收起一个不到这么久时，指向下一个不等 `openDelay`、也不播进场，直接接替。横扫一排工具栏按钮时，提示一个个跟上，而不是每个都重新等、重新滑入。`XhTooltipProvider` 把一组提示放进同一组，并给组内提示下发延时的缺省值；没放进 Provider 的提示同属页面级的那一组。

```vue
<script setup lang="ts">
import {
  XhTooltipContent,
  XhTooltipPositioner,
  XhTooltipProvider,
  XhTooltipRoot,
  XhTooltipTrigger,
} from "@xihan-ui/vue";

const tools = [
  { label: "加粗", tip: "加粗（Ctrl+B）" },
  { label: "斜体", tip: "斜体（Ctrl+I）" },
  { label: "下划线", tip: "下划线（Ctrl+U）" },
];
</script>

<template>
  <XhTooltipProvider :open-delay="400" :skip-delay="500">
    <div style="display: flex; gap: 8px">
      <XhTooltipRoot v-for="tool in tools" :key="tool.label">
        <XhTooltipTrigger>{{ tool.label }}</XhTooltipTrigger>
        <XhTooltipPositioner>
          <XhTooltipContent>{{ tool.tip }}</XhTooltipContent>
        </XhTooltipPositioner>
      </XhTooltipRoot>
    </div>
  </XhTooltipProvider>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhTooltipContent,
  XhTooltipPositioner,
  XhTooltipProvider,
  XhTooltipRoot,
  XhTooltipTrigger,
} from "@xihan-ui/react";

const tools = [
  { label: "加粗", tip: "加粗（Ctrl+B）" },
  { label: "斜体", tip: "斜体（Ctrl+I）" },
  { label: "下划线", tip: "下划线（Ctrl+U）" },
];

export default function Demo(): ReactNode {
  return (
    <XhTooltipProvider openDelay={400} skipDelay={500}>
      <div style={{ display: "flex", gap: "8px" }}>
        {tools.map(tool => (
          <XhTooltipRoot key={tool.label}>
            <XhTooltipTrigger>{tool.label}</XhTooltipTrigger>
            <XhTooltipPositioner>
              <XhTooltipContent>{tool.tip}</XhTooltipContent>
            </XhTooltipPositioner>
          </XhTooltipRoot>
        ))}
      </div>
    </XhTooltipProvider>
  );
}
```

```html
<xh-tooltip-provider open-delay="400" skip-delay="500">
  <div style="display: flex; gap: 8px">
    <xh-tooltip>
      <button data-xh-part="trigger">加粗</button>
      <div data-xh-part="positioner">
        <div data-xh-part="content">加粗（Ctrl+B）</div>
      </div>
    </xh-tooltip>
    <xh-tooltip>
      <button data-xh-part="trigger">斜体</button>
      <div data-xh-part="positioner">
        <div data-xh-part="content">斜体（Ctrl+I）</div>
      </div>
    </xh-tooltip>
    <xh-tooltip>
      <button data-xh-part="trigger">下划线</button>
      <div data-xh-part="positioner">
        <div data-xh-part="content">下划线（Ctrl+U）</div>
      </div>
    </xh-tooltip>
  </div>
</xh-tooltip-provider>
```

## 反馈

| 组件 | 属性 | 缺省 | 说明 |
| --- | --- | ---: | --- |
| Notification | `duration` | 5000ms | 停多久自动收起；`loading` 或不大于 0 时不自动收起；悬停、聚焦、`paused`、叠放的一摞被展开与页面闲置时按住计时，恢复后从剩余时间接着走。单条没写取组件属性，都没写取预设的缺省 |
| Notification 轻提示预设 | `duration` | 4000ms | 同上；`preset: 'toast'` 的缺省，页面闲置时按住计时也是这一预设的缺省 |
| Clipboard | `timeout` | 3000ms | 复制成功态保留多久回到初始态；不大于 0 时不回落 |

轻提示与通知卡片上的倒计时条在减弱动效下按秒分段显示，这改变的是画法，停留时长不变。

**取舍**：自动收起的通知方便，但读得慢的人、被打断的人会错过内容。所以计时在悬停与聚焦时暂停，页面闲置时按住；内容重要到不能错过时（需要用户处理的错误、带操作按钮的消息），把 `duration` 设为 0，让它停到用户关掉为止。通知怎么调用见[服务运行时](/runtime/services)。

## 自动播放、自动前进与周期

| 组件 | 属性 | 缺省 | 说明 |
| --- | --- | ---: | --- |
| Carousel | `autoplay` | 4000ms | 写 `true` 取缺省间隔，写数字即间隔；悬停与聚焦暂停，恢复后重新计满一个间隔；减弱动效下不自动起播 |
| QuestionFlow | `autoAdvanceDelay` | 480ms | 单选题选定后自动到下一题前的等待；只前进到下一题，末题不替用户提交 |
| Timer | `interval` | 1000ms | 显示刷新的周期，最小 16ms；到期由另一个精确计时器判定，不受它影响 |
| LoadingBar | `trickleSpeed` | 200ms | 进度自动爬升的节拍；不大于 0 时不爬升 |
| NumberField | `changeDelay` / `changeInterval` | 300 / 50ms | 按住步进按钮多久开始连发、连发的间隔 |

**为什么自动播放是例外**：自己会动的内容对前庭敏感的用户是负担，[WCAG 2.2.2 暂停、停止、隐藏](https://www.w3.org/Translations/WCAG21-zh/#pause-stop-hide)要求自动开始且持续超过五秒的移动内容能被暂停或停止。减弱动效下不自动起播，等于把「开始」的决定交还给用户；用户点了播放，就照常按间隔走。

QuestionFlow 的自动下一题留出一小段等待，让用户看清自己选中了哪一项再翻页；它只往前走一题，最后一题必须由用户自己提交。

## 其他等待

| 组件 | 属性 | 缺省 | 说明 |
| --- | --- | ---: | --- |
| Scrollbar、ScrollArea | `hideDelay` | 600ms | 停止滚动与离开后多久隐藏；`Infinity` 不隐藏 |
| Image | `fallbackDelay` | 0 | 加载多久还没好才显示回退内容；`Infinity` 加载期间不显示 |
| Approval | `timeout` | 无 | 不设就不计时；设了到点无人应答按拒绝收口 |

Approval 不给超时缺省值是刻意的：替宿主决定「多久没人管就放行」或「多久没人管就拒绝」都是安全策略，组件不替宿主做这个决定。

首字母检索（Menu、Select、Listbox、Tree 等集合）在最后一次按键 350ms 后清空已输入的前缀，这是内部取值，不作为属性开放。

## 怎么改缺省

- 改单个实例：写组件属性，如 Tooltip 的 `openDelay`、Notification 单条的 `duration`。
- 改一组提示：用 `XhTooltipProvider`（Web Components 为 `<xh-tooltip-provider>`，属性 `open-delay`、`close-delay`、`skip-delay`），组内没写的提示取组上的值。
- 停留时长不经主题令牌，所以换肤、切暗色、切减弱动效都不会改变它们。

## 与动效的分界

- 停留时长决定何时开始、何时结束，由组件属性给；变化本身的时长与曲线由[动效令牌](/design/motion#令牌)给，组件不写固定毫秒。
- NumberAnimation 的 `duration` 是补间时长，属于动效：减弱动效下直接落到终值。
- Marquee 的 `speed` 是速率，不是停留。

## 相关

- [动效](/design/motion) · [组件家族与模式](/design/patterns)
- 组件：[Tooltip](/components/tooltip) · [Notification](/components/notification) · [Carousel](/components/carousel)
