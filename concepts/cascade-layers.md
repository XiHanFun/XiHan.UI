来源：https://ui.docs.xihanfun.com/concepts/cascade-layers

# CSS 层叠层

两条 CSS 规则给同一个元素设了同一个属性，浏览器按「层叠」规则决定听谁的。层叠层（`@layer`）给层叠加了一个维度：把规则分进有名字的层，层与层之间的先后由声明顺序决定，不再靠堆选择器的特异性。本库的全部皮肤都放在层里，理解它就知道「我的样式为什么压不过组件」或「为什么一引别的 CSS 组件就变裸了」。

## 是什么

### 层叠按什么定胜负

同一元素、同一属性有多条声明时，浏览器依次比较下面几项，前一项分出胜负就不再往下看：

| 顺序 | 比较什么 | 说明 |
| --- | --- | --- |
| 来源与重要性 | 浏览器默认样式、用户样式、页面作者样式；是否带 `!important` | 页面作者的普通声明压过浏览器默认样式 |
| 元素上的 `style` 属性 | 是否直接写在元素上 | 行内样式压过样式表里的规则 |
| 层 | 规则在哪个层里 | 本页的主题 |
| 特异性 | 选择器的权重 | 如 `.a .b` 的 (0,2,0) 压过 `.a` 的 (0,1,0) |
| 出现顺序 | 谁写在后面 | 以上全部相同时，后写的胜 |

层排在特异性之前：**只要层分出了胜负，选择器写得再具体也没用**。

### 声明层

```css
/* 先用一条语句声明层的先后，后面的层压过前面的层 */
@layer reset, components, overrides;

/* 再往层里放规则，可以分多处、多个文件写 */
@layer components {
  .card { padding: 16px; }
}

@layer overrides {
  .card { padding: 24px; }
}
```

几条要点：

- **层序由层名第一次出现的位置决定**。上面第一行把三个层的先后一次定下；之后再往 `components` 里加规则，不会改变它的位置。
- **层可以嵌套**：`@layer xihan.components` 是 `xihan` 层里的 `components` 子层。子层在父层内部排序，父层作为整体与其他层排序。
- **导入时可以直接放进层**：`@import url("vendor.css") layer(vendor);` 把整份第三方样式放进 `vendor` 层。
- **没有放进任何层的规则是「无层样式」**，它压过所有层里的规则（普通声明时）。

### !important 让层序反过来

带 `!important` 的声明整体压过普通声明，而且在层之间的先后是反过来的：先声明的层里的 `!important` 更强，无层样式里的 `!important` 反而最弱。这样设计是为了让底层（例如 reset）能用 `!important` 守住少数不允许上层改的值。

## 解决什么问题

- **特异性战争**：没有层时，想压过一条规则只能写更具体的选择器或加 `!important`，越写越长、越难维护。有了层，后面的层天然压过前面的层，选择器可以写得很短。
- **第三方样式与应用样式的边界**：把组件库、reset、工具类各放一层，谁压过谁由一条声明决定，不受引入顺序与选择器写法影响。
- **库作者可以放心写选择器**：库的规则在层里，应用写的任何无层规则都压得过它，不必担心库的选择器太具体、应用改不动。

## 优缺点

| 好处 | 代价 |
| --- | --- |
| 先后关系集中声明，一眼看清 | 多了一个维度，排查「为什么不生效」时要先看层 |
| 选择器可以保持简单 | 无层样式压过一切有层样式，一条无层的 reset 就能把有层的组件皮肤清空 |
| 第三方样式与应用样式隔离清楚 | `!important` 的反转规则违反直觉 |
| 浏览器原生支持，没有运行时 | 层序声明必须先于样式出现，引入顺序错了会退化 |

## 适用场景

- 组件库、设计系统发布的样式：放进层，让使用者的样式默认压过它。
- 应用里同时有 reset、第三方组件、自己的组件与工具类：各放一层，在入口声明一次先后。
- 引入一份不受控的第三方 CSS：用 `@import … layer()` 把它关进一个低优先级的层。

## 本库怎么落地

### 五个层

全部皮肤与令牌分在 `xihan` 下的五个子层里，层序由 `@xihan-ui/styles` 的 `layers.css` 声明：

```css
@layer xihan.reset, xihan.tokens, xihan.motion, xihan.components, xihan.overrides;
```

| 层 | 放什么 |
| --- | --- |
| `xihan.reset` | 库自己的基线，只作用于库的节点，不碰宿主页面的其他元素 |
| `xihan.tokens` | 设计令牌的取值（来自 `@xihan-ui/tokens/tokens.css`） |
| `xihan.motion` | 关键帧动画 |
| `xihan.components` | 全部组件皮肤 |
| `xihan.overrides` | 留给使用者，压过以上全部 |

> 图：以应用声明 theme, base, xihan, components, utilities 为例：普通声明里后声明的层更强，!important 则反过来

### 层序声明总在最前

层序声明必须先于任何层里的规则出现，否则层序退化为引入顺序。本库在三处各放了一份逐字相同的声明：`layers.css`、令牌产物 `tokens.css` 的开头、全量入口 `index.css` 的开头。先引哪一份，层序都成立。`check-layer-order` 门禁核对这几份没有漂移、声明排在一切样式规则之前。

用全量入口时只需一行 `import "@xihan-ui/styles";`。按组件引入时，先引 `layers.css` 或 `tokens.css` 之一，再引单份皮肤，见[安装与接入 · 按组件引入](/installation#按组件引入)。

### 皮肤的特异性

- 组件皮肤以 `[data-scope='button'][data-part='root']` 打头（发布产物里换成等价的挂载类 `.xh-scope-button[data-part='root']`），特异性是 (0,2,0)，带状态的规则再往上加。
- `xihan.reset` 层的每条选择器都包在 `:where()` 里，特异性为 (0,0,0)，任何规则都压得过它。
- 皮肤里不写 `!important`，所以 `!important` 的反转规则不会给使用者带来意外。

特异性的细节在无层版里才起决定作用，见下文。

### 覆盖库的样式

用有层的全量入口 `index.css` 时，有三种覆盖方式，按推荐顺序：

1. **改令牌**：颜色、尺寸、圆角等先看有没有对应的语义令牌或组件令牌，改一个 CSS 变量即可，不碰选择器。见[主题与皮肤](/concepts/theming)。
2. **写普通的无层 CSS**：应用自己没用层时，你写的任何规则都是无层样式，天然压过皮肤，选择器多简单都行。
3. **写进 `xihan.overrides`**：应用自己的样式也放在层里（例如用了 Tailwind v4）时，写进这个层，或任何排在 `xihan` 之后声明的层。

```css
/* 无层：直接压过皮肤 */
.toolbar [data-scope='button'][data-part='root'] {
  min-inline-size: 96px;
}

/* 应用样式也在层里时 */
@layer xihan.overrides {
  [data-scope='switch'][data-part='root'][data-disabled] {
    cursor: not-allowed;
  }
}
```

### 有层版与无层版

「无层样式压过一切有层样式」也有反面：宿主应用里只要有一条无层的 reset 或 normalize，例如 `button { padding: 0; background: none; }`，它就会压过皮肤里所有按钮的内边距与底色，组件渲染成裸元素。不少脚手架、文档站主题与部分工具的预检样式都是无层的。

为此本库另发一份无层版 `index.unlayered.css`：去掉皮肤外面的层壳，规则改按特异性与出现顺序竞争。皮肤的 (0,2,0) 压得过宿主按标签写的 (0,0,1) reset。

| | `index.css`（缺省） | `index.unlayered.css` |
| --- | --- | --- |
| 皮肤在哪 | `xihan.*` 层里 | 无层 |
| 宿主的无层 reset | 会把组件清空 | 压不过皮肤 |
| 应用怎么覆盖 | 无层规则、或 `xihan.overrides` | 写不低于 `[data-scope][data-part]` 的特异性，排在皮肤之后 |
| 适合 | 宿主没有无层 reset，或宿主样式也都在层里 | 宿主带无层 reset、normalize 或主题基础样式 |

层只能往里套、不能往外拆：`@import … layer()` 能把无层样式关进一个层，却没有办法把已经在层里的样式拿出来，所以无层版由库直接提供。怎么判断该用哪份、Nuxt 模块里怎么切换，见[安装与接入 · 宿主有无层 reset 时改用无层版](/installation#宿主有无层-reset-时改用无层版)。

本文档站引的就是无层版（VitePress 主题自带无层的按钮重置），所以层序在本站示例里不成立，层相关的表现请在自己的项目里验证。

### 与自带层的工具共存

Tailwind CSS v4 这类工具自己也用层（预检样式在 `base`，工具类在 `utilities`）。在最先加载的样式表开头写一条层序声明，把库排在预检之后、工具类之前：

```css
@layer theme, base, xihan, components, utilities;
```

这样预检清不掉皮肤，给组件加的工具类又能压过皮肤。完整做法见[常见问题 · 与 Tailwind CSS 共存](/faq#与-tailwind-css-共存)。

## 怎么取舍

| 你的项目 | 引哪份 | 覆盖写在哪 |
| --- | --- | --- |
| 没有全局 reset，或 reset 也在层里 | `index.css` | 普通 CSS 即可 |
| 样式全在层里（如 Tailwind v4） | `index.css`，并在入口声明层序 | `xihan.overrides` 或排在 `xihan` 之后的层 |
| 带无层的 reset、normalize 或主题基础样式 | `index.unlayered.css` | 不低于 `[data-scope][data-part]` 的特异性 |
| 只要令牌，皮肤自己写 | `@xihan-ui/tokens/tokens.css` | 自己的皮肤怎么排都行 |

选择建议：

- **缺省用 `index.css`**，引入后先看一眼组件是否正常；出现「没有内边距、没有底色」的裸组件，多半是宿主有无层 reset，改用无层版。
- **覆盖优先改令牌**，其次写普通 CSS；只有应用自己的样式也在层里时才需要 `xihan.overrides`。
- **不要用 `!important` 或堆特异性去压皮肤**：在有层版里两者都多余，在无层版里写到与皮肤同档、排在其后就够了。

## 常见误区

- **以为后 `@import` 的样式表一定更强**：层的先后看层名第一次出现的位置。层序声明放在最前，之后的引入顺序就不影响层之间的胜负。
- **在有层版里靠提高特异性压皮肤**：层先于特异性比较，排在前面的层里选择器写得再长也赢不了。改用无层规则或 `xihan.overrides`。
- **带着无层的 reset 引有层版**：组件看起来像没引皮肤。不是皮肤坏了，是 reset 压过了整个层。
- **按组件引入时漏了层序声明**：层序退化成引入顺序，先引的皮肤可能被后引的 reset 压掉。先引 `layers.css` 或 `tokens.css`。
- **在 `xihan.overrides` 里写 `!important` 以为更保险**：`!important` 在层之间是反过来的，越晚声明的层里的 `!important` 越弱；本库皮肤不写 `!important`，普通声明已经足够。
- **拿本文档站的示例验证层序**：本站用的是无层版。

## 延伸阅读

- [MDN · @layer](https://developer.mozilla.org/zh-CN/docs/Web/CSS/Reference/At-rules/@layer)
- [MDN 学习区 · 层叠层](https://developer.mozilla.org/zh-CN/docs/Learn_web_development/Core/Styling_basics/Cascade_layers)
- [MDN · 层叠简介](https://developer.mozilla.org/zh-CN/docs/Web/CSS/Guides/Cascade/Introduction)、[MDN · 优先级](https://developer.mozilla.org/zh-CN/docs/Web/CSS/Guides/Cascade/Specificity)、[MDN · :where()](https://developer.mozilla.org/zh-CN/docs/Web/CSS/Reference/Selectors/:where)
- [MDN · @import](https://developer.mozilla.org/zh-CN/docs/Web/CSS/Reference/At-rules/@import)
- [CSS Cascading and Inheritance Level 5（W3C 规范）](https://www.w3.org/TR/css-cascade-5/)
