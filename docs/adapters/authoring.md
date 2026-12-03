# 编写自己的元素

`@xihan-ui/web-components/authoring` 公开库内元素所用的那套基础件，供设计器等第三方编写同样形态的 Light DOM 元素：自研的响应式基类、属性转换器、按 key 复用生成节点、事件派发、元素注册、读取全局配置与文案的控制器，以及元素自己当配置作用域时用的接口与变更通知。这个子入口不含库内的元素类，Node 下可以安全 import。

库内元素的形态（Light DOM 行为宿主、attribute 与 property、事件、生命周期）见 [Web Components 适配器](./web-components)；自定义元素这项平台能力本身见 [MDN · 使用自定义元素](https://developer.mozilla.org/zh-CN/docs/Web/API/Web_components/Using_custom_elements)，Web Components 端的整体思路见[概念 · Web Components](/concepts/web-components)。

## 写自己的元素，还是包裹现成的

<AdapterAuthoringChoiceDiagram caption="先看库里有没有这份交互；没有时再分通用行为与产品专属形态" />

- **包裹现成的**：库里已有这份交互（按钮、对话框、选择器、表单控件），只是要固定一种组合或一组缺省。统一缺省写进全局配置的 `defaults`（`setXhConfig` 或 `<xh-config>`，见[全局配置 · 组件级缺省](/runtime/config#组件级缺省)）；固定的组合在模板里拼好 `xh-*` 的 Light DOM，或者在自己的元素里生成它们，写法见下文[在自己的元素里组合库内元素](#在自己的元素里组合库内元素)。键盘、焦点、ARIA 与浮层都由库内元素负责，不用重写。
- **通用的组件行为**：库里没有，但它是任何产品都会用到的交互。这类行为应进 headless 契约，Vue、React、Web Components 三端一起有，而不是只在一个自定义元素里实现一遍，见[实践 · 二次开发](/practice/extending)与[概念 · Headless 组件](/concepts/headless)。
- **产品专属的形态**：设计器画布、业务看板这类只在一个产品里有意义的元素，用本页的基础件写。[设计器零件](/runtime/designer-shell)就是这样写成的。

## 一个完整的最小示例

步骤列表：步骤数组经 property 传入，当前步骤与紧凑模式写成 attribute，点某一步派发 `step-select`，无障碍名称跟着全局配置的语言走。

```ts
import type { KeyedChildren, PropertyValues } from "@xihan-ui/web-components/authoring";
import {
  BOOLEAN_CONVERTER,
  createGeneratedElement,
  emitEvent,
  reconcile,
  registerElement,
  setAttributes,
  setText,
  STRING_CONVERTER,
  XhConfigController,
  XhReactiveElement,
} from "@xihan-ui/web-components/authoring";

export interface Step {
  id: string;
  label: string;
}

export class XhStepList extends XhReactiveElement {
  static override properties = {
    steps: { attribute: false },
    current: { converter: STRING_CONVERTER },
    compact: { converter: BOOLEAN_CONVERTER },
  };

  declare steps: Step[] | undefined;
  declare current: string | undefined;
  declare compact: boolean | undefined;

  private readonly config = new XhConfigController(this);
  private readonly keys: KeyedChildren = new WeakMap();

  constructor() {
    super();
    this.addEventListener("click", (event) => {
      const button = (event.target as Element).closest<HTMLElement>("[data-step-id]");
      const id = button?.dataset.stepId;
      if (button?.parentElement === this && id !== undefined)
        emitEvent(this, "step-select", { id });
    });
  }

  protected override update(changed: PropertyValues): void {
    super.update(changed);
    const t = this.config.translations("xh-step-list", { label: "Steps" });
    setAttributes(this, { "role": "group", "aria-label": t.label });
    reconcile(this, this.steps ?? [], this.keys, step => step.id, (step, reuse) => {
      const node = reuse ?? createGeneratedElement(this.ownerDocument, "button", { type: "button" });
      setAttributes(node, {
        "data-step-id": step.id,
        "aria-current": step.id === this.current ? "step" : undefined,
        "data-compact": this.compact,
      });
      setText(node, step.label);
      return node;
    });
  }
}

registerElement("xh-step-list", XhStepList);

declare global {
  interface HTMLElementTagNameMap {
    "xh-step-list": XhStepList;
  }
}
```

```html
<xh-step-list current="pay" compact></xh-step-list>
```

```ts
const list = document.querySelector("xh-step-list")!;
list.steps = [
  { id: "cart", label: "购物车" },
  { id: "pay", label: "支付" },
  { id: "done", label: "完成" },
];
list.addEventListener("step-select", (event) => {
  list.current = (event as CustomEvent<{ id: string }>).detail.id;
});
```

逐段看：

- `static properties` 声明响应式字段。`steps` 是数组，`attribute: false` 只经 property 赋值；`current` 与 `compact` 观察同名的小写 attribute，分别经字符串与布尔三态转换器转成字段。
- 字段用 `declare` 只声明类型。按 ES 标准语义生成的类字段（TypeScript 目标为 ES2022 及以上时的缺省）会在实例上定义自有属性，盖住基类装在原型上的访问器，写入就不再排更新。缺省值在读的时候给（`this.steps ?? []`），与库内元素一样把 `undefined` 当作没给。
- `XhConfigController` 在字段初始化里挂上：元素连上文档后订阅所在子树的配置，`setXhConfig` 或祖先 `<xh-config>` 一变就请求更新；`translations` 每轮现读，切语言即重画。
- `update` 先调 `super.update(changed)`，再按 key 生成按钮：已有的复用、缺的新建、多的移除。生成的节点带 `data-xh-gen` 标记，作者写在元素里的节点不动。`setAttributes` 与 `setText` 值没变时不写，重画不产生多余的 DOM 变更。
- 事件在构造函数里委托到宿主上，生成的按钮换了也不用重新绑；`emitEvent` 按库内元素的约定派发冒泡的 `CustomEvent`。
- `registerElement` 注册标签，同一构造器重复注册不报错；`HTMLElementTagNameMap` 的声明合并让 `document.querySelector("xh-step-list")` 直接得到 `XhStepList` 类型。

## 一轮更新怎么走

<AdapterAuthoringUpdateDiagram caption="写入合并成一轮，控制器与 update 依次跑完，updateComplete 兑现" />

- 首轮更新要等元素连上文档；在那之前 `updateComplete` 不会兑现。首轮的 `changed` 里旧值一律记为 `undefined`。
- 判等固定是 `Object.is`：原地改数组（`list.steps.push(...)`）不会排更新，要赋一个新数组。
- 属性只从 attribute 单向转成字段，不回写 attribute。
- 元素升级前就赋在实例上的值（比如先建元素、赋值，再注册标签）在连上文档时经访问器写回：先写声明过的字段，再按赋值次序写子类手写的带 set 的访问器。
- 控制器（`addController`）跟着宿主走：`hostConnected`、`hostUpdate`、`hostUpdated`、`hostDisconnected`。元素已经连上后才挂的控制器当场补一次 `hostConnected`。

## 属性声明

`static properties` 的每一条只认三个键：

| 键 | 说明 |
| --- | --- |
| `attribute` | `false` 不观察 attribute；字符串指定 attribute 名；缺省为字段名转小写，不转短横线（`maxCount` 观察 `maxcount`） |
| `converter` | attribute 字符串转字段值，写成 `{ fromAttribute }` 对象或直接写函数；配了就盖过 `type` |
| `type` | 没配 `converter` 时的内建转换：`Boolean`（有这个 attribute 即真）、`Number`、`Object` / `Array`（按 JSON 读，读不出为 `null`），其余原样取字符串 |

- 布尔属性写 `converter: BOOLEAN_CONVERTER`，不写 `type: Boolean`：后者按 HTML 原生规矩，`compact="false"` 也是真。
- 其余键（`reflect`、`hasChanged`、`noAccessor`、`state`）没有实现：类型上是 `never`，写了编译期报错，定稿时也抛错，不静默忽略。
- 原型上已有同名成员（自己写的 getter / setter 或方法）时定稿抛错，因为访问器会把它整块盖掉：给字段改名，或删掉那条声明。
- 只支持字符串键，symbol 键定稿时抛错。
- 声明在浏览器读 `observedAttributes`（即 `customElements.define` 时）定稿，子类继承并可覆盖父类的声明。

## 在自己的元素里组合库内元素

自己的元素里要用库内元素时，按需注册用到的那几个，再用 `createAuthoredElement` 搭出它们的 Light DOM：库内元素把这些节点当作者写的结构，照常发现部件、接线。用 `createGeneratedElement` 建的节点带生成标记，会被库内元素当作自己生成的节点收走，搭库内元素的结构时不要用它。

```ts
import type { PropertyValues } from "@xihan-ui/web-components/authoring";
import {
  createAuthoredElement,
  emitEvent,
  registerElement,
  setText,
  XhConfigController,
  XhReactiveElement,
} from "@xihan-ui/web-components/authoring";
import { defineXhElement, XhButtonElement } from "@xihan-ui/web-components/define";

defineXhElement("xh-button", XhButtonElement);

class XhSaveBar extends XhReactiveElement {
  private readonly config = new XhConfigController(this);
  private readonly text = createAuthoredElement(this.ownerDocument, "span");

  protected override firstUpdated(changed: PropertyValues): void {
    super.firstUpdated(changed);
    const doc = this.ownerDocument;
    const save = createAuthoredElement(doc, "xh-button", { variant: "solid" }, [
      createAuthoredElement(doc, "button", { "data-xh-part": "root", "type": "button" }, [this.text]),
    ]);
    save.addEventListener("click", () => emitEvent(this, "save"));
    this.append(save);
  }

  protected override update(changed: PropertyValues): void {
    super.update(changed);
    setText(this.text, this.config.translations("xh-save-bar", { save: "Save" }).save);
  }
}

registerElement("xh-save-bar", XhSaveBar);
```

- `defineXhElement(tag, ctor)` 只注册用到的元素，其余元素类随摇树去掉，见 [Web Components 适配器 · 引入与注册](./web-components#引入与注册)。
- 库内元素需要哪些部件以组件页的「组件结构」为准；有标准结构的元素可以只建宿主，由它自己生成内部结构。
- 只是在页面里复用一段固定组合时，模板里直接写 `xh-*` 的 Light DOM 更省事，不必为它写元素。

## 导出一览

| 导出 | 说明 |
| --- | --- |
| `XhReactiveElement` | 响应式基类。渲染根就是元素自身（Light DOM），不做 shadow DOM、样式与模板渲染；生命周期 `update(changed)`（覆盖时先调 `super.update(changed)`）、`firstUpdated`、`updated`，另有 `requestUpdate()`、`updateComplete`、`addController` / `removeController` |
| `BOOLEAN_CONVERTER` | 布尔三态，与库内元素同一个：没写这个 attribute 为 `undefined`（交给缺省值），写 `"false"` 为 `false`，其余写法（空串、`"true"` 与别的值）为 `true`。缺省为真的开关因此写得出「关」，移除 attribute 回到缺省 |
| `STRING_CONVERTER` / `NUMBER_CONVERTER` | 没写这个 attribute 为 `undefined`。字符串写了什么就是什么，空串也是值；数字的空串、空白与读不出数（`NaN`）的写法当没写，`Infinity` 照收 |
| `STRING_LIST_CONVERTER` / `NUMBER_LIST_CONVERTER` | 逗号分隔的列表。字符串列表逐项去空白、丢空项，空串是空列表（值集合写 `value=""` 即受控且一项不选），条目里要带逗号就经 property 赋数组；数字列表逐项读数，丢掉空项与读不出数的项，一个都不剩当没写 |
| `reconcile(parent, items, keys, keyOf, make, mark?)` | 按 key 把一组生成节点排进父节点：已有的复用、缺的新建、多的移除，次序与输入一致；作者写在父节点里的节点不动。给了 `mark` 时只认、只摘生成标记等于它的节点，同一父节点里另一套生成逻辑写的节点不动 |
| `createGeneratedElement(doc, tag, attributes?, children?)` | 建一个带生成标记（`GEN_ATTR`，即 `data-xh-gen`）的 HTML 节点，按属性表写上属性、依次放入子节点（字符串作为文本）。SVG 节点用 `createElementNS(SVG_NS, tag)` 建好后自己加 `GEN_ATTR` |
| `generatedChildren(parent, mark?)` | 父节点里生成的直接子节点，按文档序；给了 `mark` 时只取生成标记等于它的 |
| `createAuthoredElement(doc, tag, attributes?, children?)` | 同 `createGeneratedElement`，但不带生成标记，节点就像作者手写的：用代码搭库内元素的 Light DOM 结构时用它 |
| `setAttributes(element, attributes)` / `setText(element, text)` | 按属性表更新属性、改写文本，值没变时不写。属性表 `ElementAttributes` 里 `false` 与 `undefined` 删除该属性，`true` 写成空串。库内元素监听子树里角色节点的增删与声明属性的改写来重新接线，每轮都重写同样的值会白白触发重新接线 |
| `emitEvent(target, type, detail?, options?)` | 派发 `CustomEvent`：缺省冒泡并穿过 shadow 边界、不可取消；与原生事件同名、冒泡会被祖先误认的（如 `submit`）传 `{ bubbles: false }`，要能取消传 `{ cancelable: true }`。不给 `detail` 时为 `null`；返回 `false` 表示被 `preventDefault` |
| `registerElement(tag, ctor)` | 注册元素：同一构造器重复注册不报错，标签被别的构造器占用时抛错，没有 `customElements` 的环境跳过；不写任何全局登记表 |
| `XhConfigController` | 元素连上文档后订阅所在子树的配置，连上时与配置变化时都请求更新；`config`、`locale` 现解析，`translations(component, defaults, own?)` 按 defaults < 配置里那一桶 < 元素自己的顺序叠加，值为 `undefined` 的键视为没给 |
| `XhConfigScope` / `XhConfig` | 配置作用域的接口与配置的类型，见下文[元素自己当配置作用域](#元素自己当配置作用域) |
| `notifyXhConfigChange(root?)` | 通知配置订阅者重画；不给 `root` 时通知整页 |

类型导出另有 `KeyedChildren`、`ElementAttributes`、`EmitEventOptions`、`PropertyDeclaration`、`PropertyDeclarations`、`PropertyValues`、`AttributeConverter`、`ComplexAttributeConverter`、`ReactiveController`、`ReactiveControllerHost` 与 `XhConfigControllerHost`。

## 文案与语言包

第三方元素的文案与内建组件走同一条路：元素自带语言包，形状与内建语言包相同，应用合并后交给全局配置，或用 `<xh-config>` 只作用于一棵子树。

```ts
import { mergeXhConfig, setXhConfig } from "@xihan-ui/web-components";
import { zhCN } from "@xihan-ui/web-components/locale";

const stepListZhCN = { translations: { "xh-step-list": { label: "步骤" } } };

setXhConfig(mergeXhConfig(zhCN, stepListZhCN));
```

文案桶的类型用声明合并补进 `XhTranslationOverrides`，写错键或值类型会被类型检查拦下：

```ts
declare module "@xihan-ui/web-components" {
  interface XhTranslationOverrides {
    "xh-step-list"?: { label?: string };
  }
}
```

## 元素自己当配置作用域

元素带一个 `xhConfig` 字段就是一层配置作用域（`<xh-config>` 也是这样认的），子树里的元素沿逻辑祖先链逐层并入它，比如设计器单独设语言。改了 `xhConfig` 就调 `notifyXhConfigChange(this)`：子树里已渲染的元素（含搬进 Portal 的浮层内容）照新配置重画，不调则照旧。

```ts
import type { XhConfig, XhConfigScope } from "@xihan-ui/web-components/authoring";
import { notifyXhConfigChange, XhReactiveElement } from "@xihan-ui/web-components/authoring";

class XhMyDesigner extends XhReactiveElement implements XhConfigScope {
  xhConfig: XhConfig = {};

  setLanguage(pack: XhConfig): void {
    this.xhConfig = pack;
    notifyXhConfigChange(this);
  }
}
```

同一个作用域要对子树里不同节点给不同配置时，再实现 `xhConfigFor(node)`，没实现就读 `xhConfig`。

## 相关

- [Web Components 适配器](./web-components)
- [三端共同约定](./)
- [全局配置 · 自定义元素侧](/runtime/config#自定义元素侧)
- [设计器零件](/runtime/designer-shell)
- [实践 · 二次开发](/practice/extending)
