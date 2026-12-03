来源：https://ui.docs.xihanfun.com/runtime/

# 服务与运行时

组件册收录的是有解剖、有部件、可以放在页面上的组件。另有一类能力不是组件，却同样由本库对外提供：应用级配置、一次调用就弹出的对话框、把流式文本转换成块的内核、模板里写公式与条件用的表达式语言、结构化的富文本模型、把 SVG 导出成文件的工具、画布式设计器共用的编辑内核与零件、把表格写成 Excel 文件的写出器。它们没有 `data-part`，不进组件册，收在本册。

## 概念

本册各页按「能力从哪里来」分三类：随适配器一起装的、`@xihan-ui/core` 的子入口、要单独安装的包。

> 图：服务与运行时各页对应的包：随适配器自带、core 子入口与单独安装三类

| 本册 | 内容 | 对应的包 |
| --- | --- | --- |
| [全局配置](./config) | 应用级注入一次，语言、文案、尺寸档与组件级缺省的默认值 | `@xihan-ui/vue` / `@xihan-ui/react` / `@xihan-ui/web-components` |
| [命令式服务](./services) | `confirm()`、`toast.success()` 这类一次调用即出结果的入口 | `@xihan-ui/vue` / `@xihan-ui/react` / `@xihan-ui/web-components/services` |
| [流式 Markdown](./markdown) | 传入截至当前的全文，返回一组带稳定 key、已消毒的块 | `@xihan-ui/markdown` |
| [代码着色](./code-highlight) | 零依赖的粗粒度词法着色，也是一个可替换的端口 | `@xihan-ui/code-highlight` |
| [受限表达式](./expression) | 公式与条件解析成可序列化的语法树，静态检查后按十进制确定性求值 | `@xihan-ui/expression` |
| [富文本模型](./rich-text) | 结构化的富文本 JSON：HTML 白名单解析、结构检查、转义写出与按模型生成 DOM | `@xihan-ui/core/rich-text` |
| [SVG 导出](./svg-export) | 把页面上的 SVG 克隆成能单独打开的一份、序列化，并按倍率与底色栅格化成 PNG | `@xihan-ui/core/svg-export` |
| [设计器内核](./designer-kit) | 撤销重做历史栈、按路径的编辑操作、视口平移缩放、对齐吸附与参考线、对齐分布与框选、文档内唯一 id | `@xihan-ui/designer-kit` |
| [设计器零件](./designer-shell) | 属性面板、标尺与参考线、变换覆盖层、物料面板与拖放、问题列表、小地图、外框与设置对话框，只出 Web Components | `@xihan-ui/designer-shell` |
| [表格导出](./xlsx) | 带类型的单元格、数字与日期格式、合并单元格与冻结窗格，零依赖写成 xlsx | `@xihan-ui/xlsx` |

### 不在组件册中的原因

组件册每一页固定给出解剖、部件、状态机、connect API 与键盘规格，因为组件的契约就是这几项。本册各项都不适用：全局配置是一个注入函数，命令式服务返回一个句柄，Markdown 渲染器、表达式求值、设计器内核与 xlsx 写出产出的是数据而不是 DOM。放进组件册只会让那一册的页内结构失去意义。设计器零件虽然是元素，却只出 Web Components、自己生成内部结构，也不走三端组件的契约，同样收在本册。

但能力清单应当完整：按「确认框」「消息提示」「Markdown 渲染」「代码高亮」这类名字找不到对应组件时，答案多半在本册。

## 快速开始

随适配器自带的两项不用另装，从适配器入口直接导入：

```ts
import { createNotificationService, provideXhConfig } from "@xihan-ui/vue";
```

core 子入口随 `@xihan-ui/core` 一起装好（适配器已依赖它），按子路径导入：

```ts
import { serializeSvg, standaloneSvg } from "@xihan-ui/core/svg-export";
```

其余各包按需安装，例如：

```bash
pnpm add @xihan-ui/markdown @xihan-ui/code-highlight
```

各包的具体导出见对应页面。

## 怎么选

| 想做的事 | 去哪一页 |
| --- | --- |
| 整站中文、统一控件尺寸、给某个组件定一组缺省 props | [全局配置](./config) |
| 删除前确认、保存后提示、路由切换时的顶部进度条 | [命令式服务](./services) |
| 渲染 AI 逐字输出的 Markdown | [流式 Markdown](./markdown)，配合[流式正文](../components/markdown-stream)组件 |
| 给代码块上色，或换成自己的着色器 | [代码着色](./code-highlight)，配合[代码视图](../components/code-view)组件 |
| 让用户在模板或表单里写公式与条件 | [受限表达式](./expression) |
| 存储与回显富文本，不直接存 HTML | [富文本模型](./rich-text) |
| 把图表导出成 SVG 或 PNG 文件 | [SVG 导出](./svg-export) |
| 自己做一个画布式设计器 | [设计器内核](./designer-kit)与[设计器零件](./designer-shell) |
| 把表格数据下载成 Excel | [表格导出](./xlsx) |

## 进阶与大型项目建议

- **单独安装的包按需引入**。这几个包都不进适配器的依赖，没用到就不会出现在产物里；用到时尽量在需要的路由或组件里动态导入，首屏不为它们付体积。
- **应用级的东西集中在一处**。全局配置、命令式服务的实例、着色器、渲染器工厂这类全应用共用的对象，放在同一个启动模块里建好再导出，不在页面里各建一份。
- **纯数据的能力可以下放到 worker 或服务端**。Markdown 渲染、表达式求值、xlsx 写出都不碰 DOM，数据量大时可以挪到 worker 或服务端执行。

## 扩展与二次开发

本册的能力大多以「端口」或「控制器」的形态开放：代码视图只认着色端口，命令式服务的控制器在 headless 里公开，流式正文只认块列表，设计器零件只吃 schema 与数据。要换实现或画进自己的外壳时，按各页的「扩展与二次开发」一节接入，组件侧不用改。

要写和库内元素同一形态的自定义元素（比如自己的设计器），用 `@xihan-ui/web-components/authoring` 公开的基类与工具，见[编写自己的元素](../adapters/authoring)。

## 常见问题

**找不到「消息框」「Markdown 组件」。** 消息框是[命令式服务](./services)里的对话框与通知；Markdown 分成两半，渲染内核在[流式 Markdown](./markdown)，铺到页面上的是组件册里的[流式正文](../components/markdown-stream)。

**为什么代码着色要单独装。** 它是代码视图的可选 peer：不需要颜色的项目不必为它付出体积，需要更高精度的项目可以换成自己的实现，见[代码着色](./code-highlight)。

## 延伸阅读

- [组件总览](../components/)
- [编写自己的元素](../adapters/authoring)
- [大型项目实践](../practice/large-project)
