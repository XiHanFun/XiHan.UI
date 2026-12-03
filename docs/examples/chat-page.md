# 对话页

一条助手回复里同时摆着思考过程、工具调用、流式正文、代码块与批准闸门，外面是消息流与提示输入框。

<XhDemo src="examples/04-chat-page" />

## 这个场景解决什么问题

AI 助手的一条回复不是一个字符串：它可能先想一会儿，调一两个工具，再写一段带代码的正文，最后停下来等你批准一个会改动工作区的操作。界面要同时处理三件事：

- **一条回复里的几种内容各有各的状态。** 思考有起止时刻，工具调用有阶段，正文在流式生长，代码块要等闭合才着色，批准要等用户决定。
- **列表要跟着长。** 新内容出现时自动滚到底，用户往上翻看历史时又不能被拉回去。
- **输入框要知道这一轮还在不在跑。** 生成期间发送键变成停止，输入框仍可编辑。

这一页只摆界面：回复的内容写死在示例里，提示输入框收下的话追加成新的一条用户消息，不接真实模型。真实的流式数据从哪里来，见[AI 对话内核](../guide/ai)。

- **适合**：助手、客服、代码问答这类分条的会话界面。
- **不适合**：不分条、只往下追加的输出（构建日志、命令回显），用[日志](../components/log)，它和消息流一样粘底，但不承担会话语义。

## 用到的组件

| 区域 | 组件 | 在这一屏做什么 |
| --- | --- | --- |
| 列表 | [消息流](../components/message-feed) | `count` 由宿主声明总条数；每条消息是一个 `XhMessageFeedItem`，`item-role` 标出是谁说的；`XhMessageFeedScrollToEndTrigger` 是「回到底部」 |
| 消息头 | [头像](../components/avatar) · [标签](../components/tag) | 放在 `XhMessageFeedItemLabel` 里，标签标出「已完成」 |
| 回复 | [思考过程](../components/reasoning) | 给了 `start-time` 与 `end-time`，名字位按文案模板写成「想了几秒」 |
| 回复 | [工具调用](../components/tool-call) | `phase="output-available"`，状态文案随阶段换 |
| 回复 | [流式正文](../components/markdown-stream) | `blocks` 来自 `@xihan-ui/markdown` 的 `createStreamRenderer` |
| 回复 | [代码视图](../components/code-view) | 文件名与语言标签在头部，标了 `complete` 才按闭合的代码着色 |
| 回复 | [审批](../components/approval) | 两条授权范围，第一条必选；`decision` 报出批准还是拒绝 |
| 输入 | [提示输入框](../components/prompt-input) | `submit` 交出这句话；生成期间由 `loading` 把提交键换成停止 |

## 布局结构

<ExamplesChatPageLayoutDiagram caption="外层是消息流的部件，条目里全是作者内容；助手那一条的回复容器里五件东西竖着排、同一档间距，最下面是提示输入框" />

- **一条消息是一个容器，里面爱放几件放几件。** [消息流](../components/message-feed)只管集合语义、粘底跟随与那一个播报区；气泡、头像、时间、回复内部的结构全由你写。
- **五件东西共用一个间距档。** 思考过程、工具调用、正文、代码块、闸门竖着排，彼此的空隙是同一个值——这一档不统一，一条回复就会看着像五张卡片拼起来的。
- **列表占满剩余高度。** 外层定高、竖向 flex，消息流 `flex: 1; min-block-size: 0`，提示输入框贴在底部；滚动发生在消息流的视口里。
- **两侧排布按 `data-role` 写。** 条目根上带 `data-role`（取自 `item-role`），助手与用户两侧的排布差异按它写，不必给两套组件。

## 关键交互

- **粘底跟随。** 内容增高时自动到底；用户往上滚即解除跟随，滚回底部阈值内自动恢复。离开底部时「回到底部」露面，放一个 `XhMessageFeedUnreadCount` 进去还能显示期间新增的条数。
- **闸门不藏进折叠里。** [审批](../components/approval)常驻在回复末尾：必选范围没勾满就批不了，勾选与判定是原子的，批准的载荷带着那一刻勾选的范围，不存在「已批准但范围还没同步」的窗口。
- **状态由数据说了算。** 思考过程给了起止时刻就自己显示「想了几秒」，[工具调用](../components/tool-call)按阶段换状态文案，[代码视图](../components/code-view)没标 `complete` 时按行数预撑高度、默认不着色——组件不猜，宿主给什么它显示什么。
- **发送键原位变停止。** 给[提示输入框](../components/prompt-input)设 `loading`，提交键换成停止身份、所有提交路径被拦截，按下发出 `stop`；输入框仍可编辑，用户还要能改下一句。
- **键盘在条目之间走。** 消息流是 `role=feed`，每条是 `role=article`，带 `aria-posinset` 与 `aria-setsize`；总数取 `count`，不从 DOM 数，分批加载时也报得准。

## 大型项目里怎么拆

真实项目里，回复的内容来自[AI 对话内核](../guide/ai)（`@xihan-ui/chat-stream`）：会话容器把流式响应归约成一条条 `UIMessage`，每条消息由若干 part 组成。拆分的方式是**一种 part 一个渲染组件**，再由一个 `MessageParts` 组件按类型分流：

| part 类型 | 渲染到 |
| --- | --- |
| `text` | [流式正文](../components/markdown-stream)，`blocks` 由[流式 Markdown](../runtime/markdown) 切出 |
| `reasoning` | [思考过程](../components/reasoning)，起止时刻直接取 part 上的 `startTime` / `endTime` |
| `tool` | [工具调用](../components/tool-call)；带 `approval` 的再接一个[审批](../components/approval) |
| `source-url` · `source-document` | [引用来源](../components/citation) |
| `step-start` | 一道分隔线 |

- **每条消息一个 Markdown 渲染器。** `createStreamRenderer` 有内部缓存，一个实例只喂同一条消息的全文；按消息 id 各建一个，并把 `idPrefix` 设成消息 id，脚注锚点才不会在几条消息之间串。
- **按消息记忆化渲染。** 快照每帧都换，但只有正在生成的那条消息对象会变，其余消息仍是原来的引用；列表项按消息 id 做 key 并按引用比较，就只会重渲最后一条。
- **运行态只在一处。** 会话容器的运行状态同时决定提示输入框的 `loading`、消息流的 `status`（`submitted` 时列表后的等待圆点呼吸）与「已完成」这类标签，不要各自维护一份。
- **批准结果由宿主回传。** 用户在审批里的决定经你自己的接口送回服务端，会话容器不提供改写审批的方法。

更多建议（多会话、鉴权、服务端渲染、测试）见[AI 对话内核的进阶与大型项目建议](../guide/ai#进阶与大型项目建议)。

## 可替换的部分

| 想换什么 | 怎么换 |
| --- | --- |
| 数据来源 | 示例写死的内容换成会话容器的快照；传输层、协议与鉴权都在[AI 对话内核](../guide/ai)里换，界面不动 |
| 代码着色 | 装上 `@xihan-ui/code-highlight` 后代码视图自动着色；换别的着色实现时交给 `highlighter`，见[代码着色](../runtime/code-highlight) |
| 消息气泡与排布 | 条目里的结构全是作者内容，按 `data-role` 写两侧差异；头像、时间、动作条随意放 |
| 输入框 | 提交键、附件按钮与提交档位（`submit-key`）都可以换；有附件时把 `allow-empty-submit` 置真 |
| 文案 | 思考过程的「想了几秒」、输入框的可访问名都走 `translations`，接全局语言包即可 |
| 外观 | 间距、圆角、颜色都取令牌；换[主题](../guide/theme)时整页一起变 |

## 常见问题

::: details 示例里的提交键为什么没有变成停止？
示例不接模型，没有「生成中」这一段，所以从不设 `loading`。接上会话容器后，把运行状态交给 `loading`，并在 `stop` 事件里中止这一轮。
:::

::: details 消息上万条时能接虚拟滚动吗？
消息流不与[虚拟滚动](../components/virtualizer)组合：键盘遍历要求条目都在活动 DOM 里。长会话配合[无限滚动](../components/infinite-scroll)分批加载，并自行截断历史；总数照样由 `count` 声明。
:::

::: details 流式正文闪烁、或者已经写完的段落被重排？
同一个渲染器只喂同一条消息的全文，每次传入的是累积到此刻的整段文字，不是增量；消息结束时传 `ended: true`，见[流式 Markdown](../runtime/markdown)。
:::

## 相关

- [AI 对话内核](../guide/ai)
- [消息流](../components/message-feed) · [提示输入框](../components/prompt-input) · [审批](../components/approval)
- [流式 Markdown](../runtime/markdown) · [代码着色](../runtime/code-highlight)
