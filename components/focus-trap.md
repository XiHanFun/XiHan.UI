来源：https://ui.docs.xihanfun.com/components/focus-trap

# FocusTrap 焦点圈定

激活期间焦点留在区域里：Tab 走到两端回绕，焦点被拉到外面时拉回来，停用时还给激活前的持有者。

<div class="xh-resource-links">
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/engine/headless/src/focus-trap" target="_blank" rel="noreferrer">Headless</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/blob/dev/ui/packages/design/styles/css/focus-trap.css" target="_blank" rel="noreferrer">Styles</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/adapters/vue/src/components/focus-trap" target="_blank" rel="noreferrer">Vue</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/adapters/react/src/components/focus-trap" target="_blank" rel="noreferrer">React</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/blob/dev/ui/packages/adapters/web-components/src/elements/focus-trap.ts" target="_blank" rel="noreferrer">Web Components</a>
</div>

## 用法

打开后焦点进到区域里，Tab 在三颗按钮之间回绕；完成后停用，焦点回到打开它的按钮

```vue
<script setup lang="ts">
import { XhButton, XhFocusTrap } from "@xihan-ui/vue";
import { ref } from "vue";

const editing = ref(false);
</script>

<template>
  <XhButton v-if="!editing" @click="editing = true">编辑</XhButton>
  <XhFocusTrap v-else class="demo-trap">
    <XhButton>加粗</XhButton>
    <XhButton>斜体</XhButton>
    <XhButton tone="neutral" @click="editing = false">完成</XhButton>
  </XhFocusTrap>
</template>

<style scoped>
.demo-trap {
  display: flex;
  gap: var(--xh-space-2);
}
</style>
```

```tsx
import type { ReactNode } from "react";
import { XhButton, XhFocusTrap } from "@xihan-ui/react";
import { useState } from "react";

export default function Demo(): ReactNode {
  const [editing, setEditing] = useState(false);
  if (!editing)
    return <XhButton onClick={() => setEditing(true)}>编辑</XhButton>;
  return (
    <XhFocusTrap style={{ display: "flex", gap: "var(--xh-space-2)" }}>
      <XhButton>加粗</XhButton>
      <XhButton>斜体</XhButton>
      <XhButton tone="neutral" onClick={() => setEditing(false)}>完成</XhButton>
    </XhFocusTrap>
  );
}
```

```html
<xh-button id="focus-trap-basic-open"><button data-xh-part="root">编辑</button></xh-button>
<xh-focus-trap id="focus-trap-basic" active="false" hidden>
  <div data-xh-part="root" style="display: flex; gap: var(--xh-space-2)">
    <xh-button><button data-xh-part="root">加粗</button></xh-button>
    <xh-button><button data-xh-part="root">斜体</button></xh-button>
    <xh-button tone="neutral" id="focus-trap-basic-done"><button data-xh-part="root">完成</button></xh-button>
  </div>
</xh-focus-trap>
<script type="module">
  const open = document.getElementById("focus-trap-basic-open");
  const trap = document.getElementById("focus-trap-basic");
  const done = document.getElementById("focus-trap-basic-done");
  open.addEventListener("click", () => {
    open.hidden = true;
    trap.hidden = false;
    trap.active = true;
  });
  done.addEventListener("click", () => {
    trap.active = false;
    trap.hidden = true;
    open.hidden = false;
  });
</script>
```

## 组件结构

加粗的是必需部件。

`data-scope="focus-trap"`：**`root`**

## 示例

### 不回绕

loop 为 false 时 Tab 停在最后一个、Shift+Tab 停在第一个，焦点仍出不去；autoFocus 为 false 时激活不挪焦点，等焦点进来再陷住

```vue
<script setup lang="ts">
import { XhButton, XhFocusTrap } from "@xihan-ui/vue";
</script>

<template>
  <XhFocusTrap :loop="false" :auto-focus="false" class="demo-trap">
    <XhButton tone="neutral">上一步</XhButton>
    <XhButton tone="neutral">下一步</XhButton>
    <XhButton>提交</XhButton>
  </XhFocusTrap>
</template>

<style scoped>
.demo-trap {
  display: flex;
  flex-wrap: wrap;
  gap: var(--xh-space-2);
}
</style>
```

```tsx
import type { ReactNode } from "react";
import { XhButton, XhFocusTrap } from "@xihan-ui/react";

export default function Demo(): ReactNode {
  return (
    <XhFocusTrap loop={false} autoFocus={false} style={{ display: "flex", flexWrap: "wrap", gap: "var(--xh-space-2)" }}>
      <XhButton tone="neutral">上一步</XhButton>
      <XhButton tone="neutral">下一步</XhButton>
      <XhButton>提交</XhButton>
    </XhFocusTrap>
  );
}
```

```html
<xh-focus-trap loop="false" auto-focus="false">
  <div data-xh-part="root" style="display: flex; flex-wrap: wrap; gap: var(--xh-space-2)">
    <xh-button tone="neutral"><button data-xh-part="root">上一步</button></xh-button>
    <xh-button tone="neutral"><button data-xh-part="root">下一步</button></xh-button>
    <xh-button><button data-xh-part="root">提交</button></xh-button>
  </div>
</xh-focus-trap>
```

### 不归还焦点

restoreFocus 为 false 时停用后焦点留在原处，适合停用后紧接着要把焦点交给别处的场合

```vue
<script setup lang="ts">
import { XhButton, XhFocusTrap } from "@xihan-ui/vue";
import { ref } from "vue";

const active = ref(false);
</script>

<template>
  <div class="demo-row">
    <XhButton :disabled="active" @click="active = true">激活</XhButton>
    <XhFocusTrap :active="active" :restore-focus="false" class="demo-row">
      <XhButton tone="neutral">第一项</XhButton>
      <XhButton tone="neutral" @click="active = false">停用</XhButton>
    </XhFocusTrap>
  </div>
  <p data-demo-output>{{ active ? "焦点陷在右边两颗按钮里" : "未激活" }}</p>
</template>

<style scoped>
.demo-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--xh-space-2);
}
</style>
```

```tsx
import type { ReactNode } from "react";
import { XhButton, XhFocusTrap } from "@xihan-ui/react";
import { useState } from "react";

const row = { display: "flex", flexWrap: "wrap", alignItems: "center", gap: "var(--xh-space-2)" } as const;

export default function Demo(): ReactNode {
  const [active, setActive] = useState(false);
  return (
    <>
      <div style={row}>
        <XhButton disabled={active} onClick={() => setActive(true)}>激活</XhButton>
        <XhFocusTrap active={active} restoreFocus={false} style={row}>
          <XhButton tone="neutral">第一项</XhButton>
          <XhButton tone="neutral" onClick={() => setActive(false)}>停用</XhButton>
        </XhFocusTrap>
      </div>
      <p data-demo-output>{active ? "焦点陷在右边两颗按钮里" : "未激活"}</p>
    </>
  );
}
```

```html
<div style="display: flex; flex-wrap: wrap; align-items: center; gap: var(--xh-space-2)">
  <xh-button id="focus-trap-restore-on"><button data-xh-part="root">激活</button></xh-button>
  <xh-focus-trap id="focus-trap-restore" active="false" restore-focus="false">
    <div data-xh-part="root" style="display: flex; gap: var(--xh-space-2)">
      <xh-button tone="neutral"><button data-xh-part="root">第一项</button></xh-button>
      <xh-button tone="neutral" id="focus-trap-restore-off"><button data-xh-part="root">停用</button></xh-button>
    </div>
  </xh-focus-trap>
</div>
<p data-demo-output id="focus-trap-restore-output">未激活</p>
<script type="module">
  const on = document.getElementById("focus-trap-restore-on");
  const trap = document.getElementById("focus-trap-restore");
  const off = document.getElementById("focus-trap-restore-off");
  const output = document.getElementById("focus-trap-restore-output");
  const set = (active) => {
    trap.active = active;
    on.disabled = active;
    output.textContent = active ? "焦点陷在右边两颗按钮里" : "未激活";
  };
  on.addEventListener("click", () => set(true));
  off.addEventListener("click", () => set(false));
</script>
```

## 设计指引

### 何时使用

- 自己搭的浮层、全屏面板或引导步骤，打开期间键盘不该走出去。
- 原地展开的编辑区，编辑期间焦点只在几个输入框和保存、取消之间转。

### 何时不用

- 对话框、抽屉、模态气泡卡片已经陷住焦点，不要再套一层：用[对话框](./dialog)、[抽屉](./drawer)。
- 只想让一组控件用方向键切换：那是集合导航，用[工具栏](./toolbar)或[单选组](./radio-group)。

### 相近组件

- [对话框](./dialog)：模态时同样把焦点圈在面板里，另外还画遮罩、锁住页面滚动、让背景失活、按 Escape 关闭，而焦点圈定只管焦点的进出与归还，不藏背景、不锁滚动、不收 Escape；要一层完整的模态面板时选它。
- [工具栏](./toolbar)：roving tabindex 让一组控件只占一个 Tab 位、方向键在组内移动，Tab 照常走出去，而焦点圈定让 Tab 在区域两端回绕、出不去；只想收拢一组控件的 Tab 序列、不想困住焦点时选它。

### 特性

- 激活时焦点移到第一个可聚焦元素，一个都没有时落到区域本身；`autoFocus` 为 false 时不挪，等焦点进来再陷住。
- `loop` 为 false 时 Tab 停在两端，不回绕。
- 停用或卸载时把焦点还给激活前的持有者；`restoreFocus` 为 false 时不还。
- 开在里面的浮层、压在上面的对话框打开期间它暂停，关掉后接着陷住。
- 不收 Escape：放在对话框里时 Escape 仍然关掉对话框。区域要用 Escape 退出时，作者自己监听并把 `active` 写回 false。

### 最佳实践

- 区域里放一个明确的出口（关闭、完成、取消），陷住焦点的同时要让人能主动离开。
- 打开时如果第一个可聚焦元素不是最该先操作的那个，把焦点交给它之前先调整顺序，不要靠 `tabindex` 正值。

### 反模式

- 不要一直开着：焦点圈定只在一段明确的交互期间激活，交互结束即停用。
- 不要用它代替模态：它不藏背景、不锁滚动，读屏用户仍能用浏览模式读到区域外面的内容。

## API 参考

### 产物

| 层 | 值 |
| --- | --- |
| 自定义元素 | `<xh-focus-trap>` |
| Vue / React 组件 | `XhFocusTrap` |
| Vue 组合式函数 | `useFocusTrap` |
| 状态机 | `focusTrapMachine` |
| 皮肤 | `@xihan-ui/styles/focus-trap.css` |

### Props

| 属性 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `active` | `boolean` |  | 是否陷住焦点，缺省 true。由 true 变 false 时停用，按 restoreFocus 归还焦点。 |
| `loop` | `boolean` |  | Tab 走过最后一个可聚焦元素时回到第一个、Shift+Tab 反之，缺省 true；false 时停在两端。 |
| `autoFocus` | `boolean` |  | 激活时把焦点移进来，缺省 true：落到第一个可聚焦元素，一个都没有时落到根上。 false 时焦点留在原处，等它进来再陷住。 |
| `restoreFocus` | `boolean` |  | 停用或卸载时把焦点还给激活前的持有者，缺省 true。 |

### React 适配器 props

只列各组件自己声明的那些：继承自 `ComponentPropsWithRef` 的 DOM 属性不在其中，根组件上与上面 Props 表同名的也不重复列。Vue 的对应物是上面的插槽表。

| React 组件 | 属性 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `XhFocusTrap` | `children` | `ReactNode` |  |  |

### 状态

公开状态写入 `data-state`。

| 部件 | 取值 |
| --- | --- |
| `root` | 'active' \| 'inactive' |

以下名称仅用于内部状态机。

**状态**：`inactive` · `active`

**事件**：`ACTIVATE` · `DEACTIVATE`

### connect API

`getXxxProps()` 返回对应部件的宿主属性。

| 成员 | 类型 | 说明 |
| --- | --- | --- |
| `active` | `boolean` | 此刻是否陷住焦点。 |
| `getRootProps` | `() => T['element']` |  |

## 无障碍

### 交互模式

键盘约定参照 WAI-ARIA APG 的[模态对话框（Modal Dialog）模式](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/#keyboardinteraction)。什么是 APG 模式见[无障碍与 WAI-ARIA](../concepts/accessibility)，本库怎么在真实浏览器里核对见[无障碍与键盘规格](../guide/a11y)。

### 键盘

| 按键 | 生效条件 | 行为 |
| --- | --- | --- |
| `Tab` | active | 移到下一个可聚焦元素；在最后一个上时回到第一个，loop 为 false 时停在最后一个 |
| `Shift+Tab` | active | 移到上一个可聚焦元素；在第一个上时回到最后一个，loop 为 false 时停在第一个 |

## 样式参考

### 皮肤

`@xihan-ui/styles/focus-trap.css` 按 `[data-scope="focus-trap"][data-part="root"]` 部件选择器书写，发布产物以挂载类 `.xh-scope-focus-trap` 代替其中的 data-scope（特异性相同），位于 `xihan.components` 层。覆盖样式使用 `xihan.overrides`，部件选择器照常可用。

### 数据属性

由 `connect` 生成；条件不成立时不输出无值属性。

| 部件 | 属性 | 值 |
| --- | --- | --- |
| `root` | `data-state` | 'active' \| 'inactive' |

### 动效

本组件皮肤不含过渡与关键帧，也没有脚本驱动的动效：状态一变，外观立即到位。
