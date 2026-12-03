来源：https://ui.docs.xihanfun.com/components/button

# Button 按钮

用于触发即时操作。

<div class="xh-resource-links">
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/engine/headless/src/button" target="_blank" rel="noreferrer">Headless</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/blob/dev/ui/packages/design/styles/css/button.css" target="_blank" rel="noreferrer">Styles</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/adapters/vue/src/components/button" target="_blank" rel="noreferrer">Vue</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/adapters/react/src/components/button" target="_blank" rel="noreferrer">React</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/blob/dev/ui/packages/adapters/web-components/src/elements/button.ts" target="_blank" rel="noreferrer">Web Components</a>
</div>

## 用法

触发一次操作

```vue
<script setup lang="ts">
import { XhButton } from "@xihan-ui/vue";
</script>

<template>
  <XhButton>按钮</XhButton>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhButton } from "@xihan-ui/react";

export default function Demo(): ReactNode {
  return (
    <XhButton>按钮</XhButton>
  );
}
```

```html
<xh-button>
  <button data-xh-part="root">按钮</button>
</xh-button>
```

## 组件结构

加粗的是必需部件。

`data-scope="button"`：**`root`** · `label` · `indicator` · `prefix` · `suffix`

## 示例

### 形态、尺寸与状态

variant 设置按钮外观，size 分小、中、大三档，disabled 标出暂时不可执行的操作

```vue
<script setup lang="ts">
import { XhButton } from "@xihan-ui/vue";
</script>

<template>
  <div style="display: flex; flex-direction: column; align-items: center; gap: var(--xh-space-4)">
    <div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: var(--xh-space-3)">
      <XhButton variant="solid">主要</XhButton>
      <XhButton variant="subtle">次要</XhButton>
      <XhButton variant="outline">线框</XhButton>
      <XhButton variant="ghost">幽灵</XhButton>
      <XhButton variant="dashed">虚线</XhButton>
      <XhButton variant="link">链接</XhButton>
    </div>

    <div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: var(--xh-space-3)">
      <XhButton size="sm">小尺寸</XhButton>
      <XhButton>中尺寸</XhButton>
      <XhButton size="lg">大尺寸</XhButton>
    </div>

    <div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: var(--xh-space-3)">
      <XhButton disabled>主要操作</XhButton>
      <XhButton disabled variant="subtle">次要操作</XhButton>
      <XhButton disabled variant="outline">线框按钮</XhButton>
      <XhButton disabled variant="ghost">幽灵按钮</XhButton>
    </div>
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhButton } from "@xihan-ui/react";

const row = {
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  justifyContent: "center",
  gap: "var(--xh-space-3)",
} as const;

export default function Demo(): ReactNode {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "var(--xh-space-4)" }}>
      <div style={row}>
        <XhButton variant="solid">主要</XhButton>
        <XhButton variant="subtle">次要</XhButton>
        <XhButton variant="outline">线框</XhButton>
        <XhButton variant="ghost">幽灵</XhButton>
        <XhButton variant="dashed">虚线</XhButton>
        <XhButton variant="link">链接</XhButton>
      </div>

      <div style={row}>
        <XhButton size="sm">小尺寸</XhButton>
        <XhButton>中尺寸</XhButton>
        <XhButton size="lg">大尺寸</XhButton>
      </div>

      <div style={row}>
        <XhButton disabled>主要操作</XhButton>
        <XhButton disabled variant="subtle">次要操作</XhButton>
        <XhButton disabled variant="outline">线框按钮</XhButton>
        <XhButton disabled variant="ghost">幽灵按钮</XhButton>
      </div>
    </div>
  );
}
```

```html
<div style="display: flex; flex-direction: column; align-items: center; gap: var(--xh-space-4)">
  <div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: var(--xh-space-3)">
    <xh-button variant="solid">
      <button data-xh-part="root">主要</button>
    </xh-button>
    <xh-button variant="subtle">
      <button data-xh-part="root">次要</button>
    </xh-button>
    <xh-button variant="outline">
      <button data-xh-part="root">线框</button>
    </xh-button>
    <xh-button variant="ghost">
      <button data-xh-part="root">幽灵</button>
    </xh-button>
    <xh-button variant="dashed">
      <button data-xh-part="root">虚线</button>
    </xh-button>
    <xh-button variant="link">
      <button data-xh-part="root">链接</button>
    </xh-button>
  </div>

  <div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: var(--xh-space-3)">
    <xh-button size="sm">
      <button data-xh-part="root">小尺寸</button>
    </xh-button>
    <xh-button>
      <button data-xh-part="root">中尺寸</button>
    </xh-button>
    <xh-button size="lg">
      <button data-xh-part="root">大尺寸</button>
    </xh-button>
  </div>

  <div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: var(--xh-space-3)">
    <xh-button disabled><button data-xh-part="root">主要操作</button></xh-button>
    <xh-button disabled variant="subtle"><button data-xh-part="root">次要操作</button></xh-button>
    <xh-button disabled variant="outline"><button data-xh-part="root">线框按钮</button></xh-button>
    <xh-button disabled variant="ghost"><button data-xh-part="root">幽灵按钮</button></xh-button>
  </div>
</div>
```

### 图标

在文字前后放置图标

```vue
<script setup lang="ts">
import { ArrowRightIcon, PlusIcon } from "@xihan-ui/icons";
import { XhButton, XhButtonLabel, XhButtonPrefix, XhButtonSuffix, XhIcon } from "@xihan-ui/vue";
</script>

<template>
  <XhButton>
    <XhButtonPrefix><XhIcon :icon="PlusIcon" /></XhButtonPrefix>
    <XhButtonLabel>新建项目</XhButtonLabel>
  </XhButton>
  <XhButton variant="subtle">
    <XhButtonLabel>下一步</XhButtonLabel>
    <XhButtonSuffix><XhIcon :icon="ArrowRightIcon" /></XhButtonSuffix>
  </XhButton>
</template>
```

```tsx
import type { ReactNode } from "react";
import { ArrowRightIcon, PlusIcon } from "@xihan-ui/icons";
import { XhButton, XhButtonLabel, XhButtonPrefix, XhButtonSuffix, XhIcon } from "@xihan-ui/react";

export default function Demo(): ReactNode {
  return (
    <>
      <XhButton>
        <XhButtonPrefix><XhIcon icon={PlusIcon} /></XhButtonPrefix>
        <XhButtonLabel>新建项目</XhButtonLabel>
      </XhButton>
      <XhButton variant="subtle">
        <XhButtonLabel>下一步</XhButtonLabel>
        <XhButtonSuffix><XhIcon icon={ArrowRightIcon} /></XhButtonSuffix>
      </XhButton>
    </>
  );
}
```

```html
<xh-button>
  <button data-xh-part="root">
    <span data-xh-part="prefix">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <path d="M12 5V19"></path><path d="M5 12H19"></path>
      </svg>
    </span>
    <span data-xh-part="label">新建项目</span>
  </button>
</xh-button>
<xh-button variant="subtle">
  <button data-xh-part="root">
    <span data-xh-part="label">下一步</span>
    <span data-xh-part="suffix">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <path d="M4 12H20"></path><path d="M14 6L20 12L14 18"></path>
      </svg>
    </span>
  </button>
</xh-button>
```

### 仅图标

紧凑的图标操作

```vue
<script setup lang="ts">
import { HeartIcon, SearchIcon } from "@xihan-ui/icons";
import { XhButton, XhIcon } from "@xihan-ui/vue";
</script>

<template>
  <XhButton icon-only aria-label="搜索"><XhIcon :icon="SearchIcon" /></XhButton>
  <XhButton icon-only variant="subtle" aria-label="收藏"><XhIcon :icon="HeartIcon" /></XhButton>
  <XhButton icon-only variant="outline" aria-label="搜索"><XhIcon :icon="SearchIcon" /></XhButton>
  <XhButton icon-only variant="ghost" aria-label="收藏"><XhIcon :icon="HeartIcon" /></XhButton>
</template>
```

```tsx
import type { ReactNode } from "react";
import { HeartIcon, SearchIcon } from "@xihan-ui/icons";
import { XhButton, XhIcon } from "@xihan-ui/react";

export default function Demo(): ReactNode {
  return (
    <>
      <XhButton iconOnly aria-label="搜索"><XhIcon icon={SearchIcon} /></XhButton>
      <XhButton iconOnly variant="subtle" aria-label="收藏"><XhIcon icon={HeartIcon} /></XhButton>
      <XhButton iconOnly variant="outline" aria-label="搜索"><XhIcon icon={SearchIcon} /></XhButton>
      <XhButton iconOnly variant="ghost" aria-label="收藏"><XhIcon icon={HeartIcon} /></XhButton>
    </>
  );
}
```

```html
<xh-button icon-only>
  <button data-xh-part="root" aria-label="搜索">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
      <circle cx="10.5" cy="10.5" r="6.5"></circle><path d="M15.5 15.5L20.5 20.5"></path>
    </svg>
  </button>
</xh-button>
<xh-button icon-only variant="subtle">
  <button data-xh-part="root" aria-label="收藏">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
      <path d="M12 20.5C10.5 18.5 3 13.5 3 8.5C3 5.46 5.46 3 8.5 3C10.6 3 11.4 4.2 12 6.2C12.6 4.2 13.4 3 15.5 3C18.54 3 21 5.46 21 8.5C21 13.5 13.5 18.5 12 20.5Z"></path>
    </svg>
  </button>
</xh-button>
<xh-button icon-only variant="outline">
  <button data-xh-part="root" aria-label="搜索">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
      <circle cx="10.5" cy="10.5" r="6.5"></circle><path d="M15.5 15.5L20.5 20.5"></path>
    </svg>
  </button>
</xh-button>
<xh-button icon-only variant="ghost">
  <button data-xh-part="root" aria-label="收藏">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
      <path d="M12 20.5C10.5 18.5 3 13.5 3 8.5C3 5.46 5.46 3 8.5 3C10.6 3 11.4 4.2 12 6.2C12.6 4.2 13.4 3 15.5 3C18.54 3 21 5.46 21 8.5C21 13.5 13.5 18.5 12 20.5Z"></path>
    </svg>
  </button>
</xh-button>
```

### 加载

点击后进入 loading：保留按钮标签，完成前阻止重复操作

```vue
<script setup lang="ts">
import { XhButton, XhButtonIndicator, XhButtonLabel } from "@xihan-ui/vue";
import { ref } from "vue";

const loading = ref(false);

async function save() {
  loading.value = true;
  await new Promise(resolve => setTimeout(resolve, 1200));
  loading.value = false;
}
</script>

<template>
  <XhButton :loading="loading" @click="save">
    <XhButtonIndicator />
    <XhButtonLabel>保存</XhButtonLabel>
  </XhButton>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhButton, XhButtonIndicator, XhButtonLabel } from "@xihan-ui/react";
import { useState } from "react";

export default function Demo(): ReactNode {
  const [loading, setLoading] = useState(false);

  async function save(): Promise<void> {
    setLoading(true);
    await new Promise(resolve => setTimeout(resolve, 1200));
    setLoading(false);
  }

  return (
    <XhButton loading={loading} onClick={save}>
      <XhButtonIndicator />
      <XhButtonLabel>保存</XhButtonLabel>
    </XhButton>
  );
}
```

```html
<xh-button id="button-loading-trigger">
  <button data-xh-part="root">
    <span data-xh-part="indicator"></span>
    <span data-xh-part="label">保存</span>
  </button>
</xh-button>

<script type="module">
  const button = document.getElementById("button-loading-trigger");
  button.addEventListener("click", async () => {
    button.loading = true;
    await new Promise((resolve) => setTimeout(resolve, 1200));
    button.loading = false;
  });
</script>
```

### 全宽

占满容器宽度

```vue
<script setup lang="ts">
import { XhButton } from "@xihan-ui/vue";
</script>

<template>
  <XhButton full-width>继续</XhButton>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhButton } from "@xihan-ui/react";

export default function Demo(): ReactNode {
  return <XhButton fullWidth>继续</XhButton>;
}
```

```html
<xh-button full-width>
  <button data-xh-part="root">继续</button>
</xh-button>
```

### 链接

保留原生导航能力

```vue
<script setup lang="ts">
import { XhButton } from "@xihan-ui/vue";
</script>

<template>
  <XhButton as="a" href="/introduction">了解更多</XhButton>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhButton } from "@xihan-ui/react";

export default function Demo(): ReactNode {
  return <XhButton as="a" href="/introduction">了解更多</XhButton>;
}
```

```html
<xh-button as="a">
  <a data-xh-part="root" href="/introduction">了解更多</a>
</xh-button>
```

## 设计指引

### 何时使用

- 提交表单或执行命令。
- 打开菜单、对话框等浮层。
- 需要明确主次关系的一组操作。

### 何时不用

- 导航到其他地址时，将按钮渲染为链接。
- 表达持续的开关状态时，使用[切换按钮](./toggle)。
- 在多个选项中选择时，使用[切换按钮组](./toggle-group)或[单选组](./radio-group)。

### 相近组件

- [切换按钮](./toggle)：按一下翻转并保留按下态，状态经 `aria-pressed` 报给读屏，可以受控（`pressed` / `onPressedChange`），而按钮每按一次只触发一次动作、自身不记状态；按钮要反映某项功能此刻开着还是关着时选它。
- [下载触发器](./download-trigger)：同样落成一颗原生按钮，点下后把文本、Blob 或取数函数的结果存成本地文件，取数期间 `aria-busy` 并拦住重复触发，结果经 `onDownloadComplete` / `onDownloadError` 报回；动作就是导出文件时选它。
- [剪贴板](./clipboard)：复制钮之外还带一个只读输入框与 `role="status"` 的复制回执，状态在 `idle`、`copying`、`copied` 之间走；动作是复制一段文本时选它。
- [浮动按钮](./float-button)：固定在视口一角、不随内容滚走，点开能展开一组动作，还可以拖到别处，而按钮跟着内容流排版；入口要在长页面里始终够得着时选它。

### 特性

- 形态（`variant`）、语气（`tone`）与三种尺寸（`size`）三轴组合。
- 支持文字、图标（`iconOnly`）、图标加文字与全宽（`fullWidth`）按钮。
- `loading` 保留焦点并阻止重复操作。在途时钮宽不变：进入在途片刻之后，加载环在钮正中淡入、原有内容同刻淡出留位；转瞬即逝的请求什么都不闪，退出在途时两者交叉淡回。在途期间不再随悬停与按下换面；减弱动效下环不转，改以静止的点线圆环表达在途。
- `as="a"` 保留原生链接能力。
- 应用设为 `data-material="liquid"` 时，实心按钮在细指针悬停的一刻有一道光沿描边扫过一次；光只走描边、不进面，文字对比不受影响。粗指针、减弱动效与强制色下不播。

### 组合

- 使用 `prefix` 与 `suffix` 放置图标。
- 放一个空的 `indicator`，在途时由库在钮正中画加载环；也可以往里放自己的图形，按同一节拍淡入淡出并转。
- 使用[按钮组](./button-group)组合相关操作。

### 最佳实践

- 每个视图只保留一个主要操作。
- 图标按钮必须有可及名：根上写 `aria-label`，或在按钮里放一段[视觉隐藏](./visually-hidden)的文字；开发期挂载后两样都没有会报 `button.missing-name`。
- 加载时保留原有标签，避免按钮宽度变化。

### 反模式

- 不要在按钮中嵌套可聚焦元素。

## API 参考

### 产物

| 层 | 值 |
| --- | --- |
| 自定义元素 | `<xh-button>` |
| Vue / React 组件 | `XhButton` `XhButtonIndicator` `XhButtonLabel` `XhButtonPrefix` `XhButtonSuffix` |
| 状态机 | `buttonMachine` |
| 皮肤 | `@xihan-ui/styles/button.css` |

### Props

| 属性 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `type` | `'button' \| 'submit' \| 'reset'` |  |  |
| `disabled` | `boolean` |  |  |
| `loading` | `boolean` |  | 加载态：用 aria-disabled + 拦截事件表达，保留焦点。 |
| `variant` | `ButtonVariant` |  | 形态：solid / subtle / outline / ghost / dashed / link，默认 solid——只有 Button 缺省品牌实心，其余触发器缺省中性。 dashed 与 outline 同一套面、描边改虚线；link 是不铺面的文字钮，悬停与按下加下划线。 |
| `tone` | `Tone` |  | 颜色：brand / neutral / success / warning / danger / info。 |
| `size` | `Size` |  |  |
| `iconOnly` | `boolean` |  | 仅图标：左右内边距清零、宽高相等。宽度跟随当前尺寸档的高度， 不必把档位写进行内样式。图标按钮没有可见文字，作者须自行提供可及名： 根上写 aria-label / aria-labelledby，或在按钮里放一段视觉隐藏的文字。 |
| `fullWidth` | `boolean` |  | 撑满行宽：表单末尾的提交按钮与移动端常用。 |
| `as` | `ButtonElement` |  | 渲染的标签，默认 button。 写为 a 时不再产出 type 与原生 disabled（两者在链接上无效），禁用改由 aria-disabled 表达， 点击仍被拦截。href 由作者自行提供。 |

### React 适配器 props

只列各组件自己声明的那些：继承自 `ComponentPropsWithRef` 的 DOM 属性不在其中，根组件上与上面 Props 表同名的也不重复列。Vue 的对应物是上面的插槽表。

| React 组件 | 属性 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `XhButton` | `href` | `ComponentPropsWithRef<'a'>['href']` |  |  |
| `XhButton` | `target` | `ComponentPropsWithRef<'a'>['target']` |  |  |
| `XhButton` | `rel` | `ComponentPropsWithRef<'a'>['rel']` |  |  |
| `XhButton` | `download` | `ComponentPropsWithRef<'a'>['download']` |  | 写为 a 时让浏览器把链接当下载处理；给字符串即建议的文件名。 |

### 状态

以下名称仅用于内部状态机。

**状态**：`idle`

**事件**：`PRESS.START` · `PRESS.END`

**判据**：`canPress`

### connect API

`getXxxProps()` 返回对应部件的宿主属性。

| 成员 | 类型 | 说明 |
| --- | --- | --- |
| `disabled` | `boolean` |  |
| `loading` | `boolean` |  |
| `getRootProps` | `() => T['button']` |  |
| `getLabelProps` | `() => T['element']` |  |
| `getIndicatorProps` | `() => T['element']` |  |
| `getPrefixProps` | `() => T['element']` |  |
| `getSuffixProps` | `() => T['element']` |  |

## 无障碍

### 交互模式

键盘约定参照 WAI-ARIA APG 的[按钮（Button）模式](https://www.w3.org/WAI/ARIA/apg/patterns/button/#keyboardinteraction)。各部件实际的角色与属性见下方「ARIA」一节。什么是 APG 模式见[无障碍与 WAI-ARIA](../concepts/accessibility)，本库怎么在真实浏览器里核对见[无障碍与键盘规格](../guide/a11y)。

### 键盘

| 按键 | 生效条件 | 行为 |
| --- | --- | --- |
| `Enter` / `Space` | focus in root, interactive | 激活按钮（原生行为） |
| `Enter` / `Space` | held in root, interactive | 按住期间投影 data-pressed，与指针 :active 同一副按压面；抬起或失焦撤下 |

### ARIA

以下属性由 `connect` 生成。

| 部件 | 属性 | 值 |
| --- | --- | --- |
| `root` | `aria-busy` | 'true'（条件成立时才出现） |
| `root` | `aria-disabled` | 'true'（条件成立时才出现） |
| `indicator` | `aria-hidden` | 'true' |
| `prefix` | `aria-hidden` | 'true' |
| `suffix` | `aria-hidden` | 'true' |

## 样式参考

### 皮肤

`@xihan-ui/styles/button.css` 按 `[data-scope="button"][data-part="root"]` 部件选择器书写，发布产物以挂载类 `.xh-scope-button` 代替其中的 data-scope（特异性相同），位于 `xihan.components` 层。覆盖样式使用 `xihan.overrides`，部件选择器照常可用。

### 数据属性

由 `connect` 生成；条件不成立时不输出无值属性。

| 部件 | 属性 | 值 |
| --- | --- | --- |
| `root` | `data-disabled` | ''（条件成立时才出现） |
| `root` | `data-full-width` | ''（条件成立时才出现） |
| `root` | `data-icon-only` | ''（条件成立时才出现） |
| `root` | `data-loading` | ''（条件成立时才出现） |
| `root` | `data-pressed` | ''（条件成立时才出现） |
| `root` | `data-size` | 'sm' \| 'md' \| 'lg'（条件成立时才出现） |
| `root` | `data-tone` | props.tone |
| `root` | `data-variant` | 'outline' \| 'subtle' \| 'ghost' \| 'solid' \| 'dashed' \| 'link' |
| `root` | `data-xh-action-control` | '' |
| `root` | `data-xh-action-display` | 'always' |
| `root` | `data-xh-action-profile` | 'icon' \| 'text' |
| `root` | `data-xh-action-size` | 'sm' \| 'md' \| 'lg'（条件成立时才出现） |
| `root` | `data-xh-action-variant` | 'outline' \| 'subtle' \| 'ghost' \| 'solid' \| 'dashed' \| 'link' |
| `root` | `data-xh-ink-surface` | ''（条件成立时才出现） |
| `indicator` | `data-loading` | ''（条件成立时才出现） |
| `indicator` | `data-xh-loading-ring` | 'overlay' |

<!-- xh-component-tokens:start -->
### CSS 变量

本组件公开覆盖槽由独立皮肤的实际消费位生成；默认来源、作用部件和状态均与 CSS 同源。

| 变量 | 部件 | CSS 属性 | 状态 | 默认来源 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `--xh-button-bg` | `root` | `--xh-ink-surface`<br>`background-color` | `default`<br>`focus-visible`<br>`loading`<br>`xh-ink-surface` | `--xh-_action-variant-bg-focus-visible`<br>`--xh-_action-variant-bg-loading`<br>`--xh-_action-variant-bg-rest` | button 的 root 部件 --xh-ink-surface、background-color 覆盖槽。 |
| `--xh-button-bg-hover` | `root` | `background-color` | `disabled`<br>`hover`<br>`loading`<br>`not([data-disabled])`<br>`not([data-loading])` | `--xh-_action-variant-bg-hover` | button 的 root 部件 background-color 覆盖槽。 |
| `--xh-button-bg-pressed` | `root` | `background-color` | `disabled`<br>`is(:active, [data-pressed])`<br>`loading`<br>`not([data-disabled])`<br>`not([data-loading])`<br>`pressed` | `--xh-_action-variant-bg-pressed` | button 的 root 部件 background-color 覆盖槽。 |
| `--xh-button-fg` | `root` | `color` | `default`<br>`disabled`<br>`focus-visible`<br>`hover`<br>`is(:active, [data-pressed])`<br>`loading`<br>`not([data-disabled])`<br>`not([data-loading])`<br>`pressed` | `--xh-_action-variant-fg-focus-visible`<br>`--xh-_action-variant-fg-hover`<br>`--xh-_action-variant-fg-loading`<br>`--xh-_action-variant-fg-pressed`<br>`--xh-_action-variant-fg-rest` | button 的 root 部件 color 覆盖槽。 |
| `--xh-button-font-size` | `root` | `font-size` | `default` | `--xh-_action-profile-font-size` | button 的 root 部件 font-size 覆盖槽。 |
| `--xh-button-font-weight` | `root` | `font-weight` | `default` | `--xh-text-label-weight` | button 的 root 部件 font-weight 覆盖槽。 |
| `--xh-button-gap` | `root` | `gap` | `default` | `--xh-_action-profile-gap` | button 的 root 部件 gap 覆盖槽。 |
| `--xh-button-glint-duration` | `root` | `animation` | `@media (hover: hover) and (pointer: fine) and (forced-colors: none)`<br>`disabled`<br>`hover`<br>`loading`<br>`material=liquid`<br>`not([data-disabled])`<br>`not([data-loading])`<br>`where([data-material='liquid'])`<br>`xh-action-variant=solid` | `--xh-motion-duration-glint` | button 的 root 部件 animation 覆盖槽。 |
| `--xh-button-h` | `root` | `block-size`<br>`inline-size`<br>`min-inline-size` | `default`<br>`icon-only`<br>`xh-action-profile=icon` | `--xh-_action-profile-visual-size` | button 的 root 部件 block-size、inline-size、min-inline-size 覆盖槽。 |
| `--xh-button-icon-size` | `root` | `--xh-icon-size` | `default` | `--xh-_action-profile-glyph-size` | button 的 root 部件 --xh-icon-size 覆盖槽。 |
| `--xh-button-px` | `root` | `padding-inline` | `default` | `--xh-_button-group-px` | button 的 root 部件 padding-inline 覆盖槽。 |
| `--xh-button-radius` | `root` | `border-radius` | `default` | `--xh-_button-radius` | button 的 root 部件 border-radius 覆盖槽。 |
| `--xh-button-shadow` | `root` | `box-shadow` | `default` | `none` | button 的 root 部件 box-shadow 覆盖槽。 |
| `--xh-button-shadow-hover` | `root` | `box-shadow` | `disabled`<br>`hover`<br>`loading`<br>`not([data-disabled])`<br>`not([data-loading])` | `none` | button 的 root 部件 box-shadow 覆盖槽。 |
| `--xh-button-spin-duration` | `indicator` | `animation` | `default` | `--xh-motion-loop-spin` | button 的 indicator 部件 animation 覆盖槽。 |
<!-- xh-component-tokens:end -->

### 动效

动效角色：按压 · 状态 · 循环（见[动效规范](../design/motion#角色)）。

可覆盖的动效槽：`--xh-button-glint-duration` · `--xh-button-spin-duration`。

共享关键帧 `xh-spin` 由 `family/motion.css` 提供，皮肤 `@import` 它，单独引入仍成立；`opacity` 走 `transition` 过渡。时长与缓动读[动效令牌](../guide/motion)，改令牌即改全局节奏。

`prefers-reduced-motion: reduce` 下本组件另有降级规则。

### 响应式

皮肤另按输入能力分档：`hover: hover`：同一份皮肤在触屏与带指针的设备上不一样，与视口宽度无关。

### RTL

皮肤用逻辑属性排布（`inline-start` 一族），`dir="rtl"` 下自动镜像；另有按 `dir` 分支的规则。
