来源：https://ui.docs.xihanfun.com/components/spinner

# Spinner 加载指示器

一个不确定时长的等待标记。

<div class="xh-resource-links">
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/engine/headless/src/spinner" target="_blank" rel="noreferrer">Headless</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/blob/dev/ui/packages/design/styles/css/spinner.css" target="_blank" rel="noreferrer">Styles</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/adapters/vue/src/components/spinner" target="_blank" rel="noreferrer">Vue</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/adapters/react/src/components/spinner" target="_blank" rel="noreferrer">React</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/blob/dev/ui/packages/adapters/web-components/src/elements/spinner.ts" target="_blank" rel="noreferrer">Web Components</a>
</div>

## 用法

root 是 role=status 的活区，旋转图形由皮肤绘制在伪元素上；label 给出该处在等待什么

```vue
<script setup lang="ts">
import { XhSpinner } from "@xihan-ui/vue";
</script>

<template>
  <XhSpinner label="加载中" />
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhSpinner } from "@xihan-ui/react";

export default function Demo(): ReactNode {
  return (
    <XhSpinner label="加载中" />
  );
}
```

```html
<xh-spinner label="加载中">
  <span data-xh-part="root"></span>
</xh-spinner>
```

## 组件结构

加粗的是必需部件。

`data-scope="spinner"`：**`root`** · `label` · `container` · `content` · `mask`

## 示例

### 形态、语气与尺寸

默认渐隐弧，另有 ring 整圈与 dots 三点；tone 只更换圆环起始边一段的颜色，轨道保持中性描边，旋转时才能看出差别；size 只改变直径，默认档 md 不输出 data-size

```vue
<script setup lang="ts">
import { XhSpinner } from "@xihan-ui/vue";

const tones = ["brand", "neutral", "success", "warning", "danger", "info"] as const;
</script>

<template>
  <div style="display: flex; flex-direction: column; gap: var(--xh-space-6)">
    <div style="display: flex; flex-wrap: wrap; align-items: center; gap: var(--xh-space-6)">
      <XhSpinner label="加载中" />
      <XhSpinner variant="ring" label="加载中" />
      <XhSpinner variant="dots" label="加载中" />
    </div>

    <div style="display: flex; flex-wrap: wrap; align-items: center; gap: var(--xh-space-6)">
      <!-- 语气名写在旁边的普通文字上，转圈自身的可及名字仍是"加载中" -->
      <span
        v-for="t in tones"
        :key="t"
        style="display: inline-flex; align-items: center; gap: var(--xh-space-2)"
      >
        <XhSpinner :tone="t" label="加载中" />
        <span style="font-size: var(--xh-text-caption-size); color: var(--xh-fg-muted)">{{ t }}</span>
      </span>
    </div>

    <div style="display: flex; flex-wrap: wrap; align-items: center; gap: var(--xh-space-6)">
      <XhSpinner size="sm" label="加载中" />
      <XhSpinner label="加载中" />
      <XhSpinner size="lg" label="加载中" />
    </div>
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhSpinner } from "@xihan-ui/react";

const tones = ["brand", "neutral", "success", "warning", "danger", "info"] as const;

const rowStyle = { display: "flex", flexWrap: "wrap", alignItems: "center", gap: "var(--xh-space-6)" } as const;

export default function Demo(): ReactNode {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--xh-space-6)" }}>
      <div style={rowStyle}>
        <XhSpinner label="加载中" />
        <XhSpinner variant="ring" label="加载中" />
        <XhSpinner variant="dots" label="加载中" />
      </div>

      <div style={rowStyle}>
        {/* 语气名写在旁边的普通文字上，转圈自身的可及名字仍是"加载中" */}
        {tones.map(t => (
          <span
            key={t}
            style={{ display: "inline-flex", alignItems: "center", gap: "var(--xh-space-2)" }}
          >
            <XhSpinner tone={t} label="加载中" />
            <span style={{ fontSize: "var(--xh-text-caption-size)", color: "var(--xh-fg-muted)" }}>{t}</span>
          </span>
        ))}
      </div>

      <div style={rowStyle}>
        <XhSpinner size="sm" label="加载中" />
        <XhSpinner label="加载中" />
        <XhSpinner size="lg" label="加载中" />
      </div>
    </div>
  );
}
```

```html
<div style="display: flex; flex-direction: column; gap: var(--xh-space-6)">
  <div style="display: flex; flex-wrap: wrap; align-items: center; gap: var(--xh-space-6)">
    <xh-spinner label="加载中">
      <span data-xh-part="root"></span>
    </xh-spinner>
    <xh-spinner variant="ring" label="加载中">
      <span data-xh-part="root"></span>
    </xh-spinner>
    <xh-spinner variant="dots" label="加载中">
      <span data-xh-part="root"></span>
    </xh-spinner>
  </div>

  <div style="display: flex; flex-wrap: wrap; align-items: center; gap: var(--xh-space-6)">
    <!-- 语气名写在旁边的普通文字上，转圈自身的可及名字仍是"加载中" -->
    <span style="display: inline-flex; align-items: center; gap: var(--xh-space-2)">
      <xh-spinner tone="brand" label="加载中">
        <span data-xh-part="root"></span>
      </xh-spinner>
      <span style="font-size: var(--xh-text-caption-size); color: var(--xh-fg-muted)">brand</span>
    </span>
    <span style="display: inline-flex; align-items: center; gap: var(--xh-space-2)">
      <xh-spinner tone="neutral" label="加载中">
        <span data-xh-part="root"></span>
      </xh-spinner>
      <span style="font-size: var(--xh-text-caption-size); color: var(--xh-fg-muted)">neutral</span>
    </span>
    <span style="display: inline-flex; align-items: center; gap: var(--xh-space-2)">
      <xh-spinner tone="success" label="加载中">
        <span data-xh-part="root"></span>
      </xh-spinner>
      <span style="font-size: var(--xh-text-caption-size); color: var(--xh-fg-muted)">success</span>
    </span>
    <span style="display: inline-flex; align-items: center; gap: var(--xh-space-2)">
      <xh-spinner tone="warning" label="加载中">
        <span data-xh-part="root"></span>
      </xh-spinner>
      <span style="font-size: var(--xh-text-caption-size); color: var(--xh-fg-muted)">warning</span>
    </span>
    <span style="display: inline-flex; align-items: center; gap: var(--xh-space-2)">
      <xh-spinner tone="danger" label="加载中">
        <span data-xh-part="root"></span>
      </xh-spinner>
      <span style="font-size: var(--xh-text-caption-size); color: var(--xh-fg-muted)">danger</span>
    </span>
    <span style="display: inline-flex; align-items: center; gap: var(--xh-space-2)">
      <xh-spinner tone="info" label="加载中">
        <span data-xh-part="root"></span>
      </xh-spinner>
      <span style="font-size: var(--xh-text-caption-size); color: var(--xh-fg-muted)">info</span>
    </span>
  </div>

  <div style="display: flex; flex-wrap: wrap; align-items: center; gap: var(--xh-space-6)">
    <xh-spinner size="sm" label="加载中">
      <span data-xh-part="root"></span>
    </xh-spinner>
    <xh-spinner label="加载中">
      <span data-xh-part="root"></span>
    </xh-spinner>
    <xh-spinner size="lg" label="加载中">
      <span data-xh-part="root"></span>
    </xh-spinner>
  </div>
</div>
```

### 可见文案

label 部件未写内容时显示解析后的 label，屏幕上看到的与读屏朗读的因此是同一段文字

```vue
<script setup lang="ts">
import { XhSpinner, XhSpinnerLabel } from "@xihan-ui/vue";
</script>

<template>
  <!-- 文案只写在 label prop 上，部件自己把它显示出来 -->
  <XhSpinner label="正在加载数据">
    <XhSpinnerLabel />
  </XhSpinner>

  <!-- 换语言包同理：label → translations.label → 内置默认值，取第一段有字的 -->
  <XhSpinner :translations="{ label: '正在提交表单' }">
    <XhSpinnerLabel />
  </XhSpinner>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhSpinner, XhSpinnerLabel } from "@xihan-ui/react";

export default function Demo(): ReactNode {
  return (
    <>
      {/* 文案只写在 label prop 上，部件自己把它显示出来 */}
      <XhSpinner label="正在加载数据">
        <XhSpinnerLabel />
      </XhSpinner>

      {/* 换语言包同理：label → translations.label → 内置默认值，取第一段有字的 */}
      <XhSpinner translations={{ label: "正在提交表单" }}>
        <XhSpinnerLabel />
      </XhSpinner>
    </>
  );
}
```

```html
<div id="spinner-label" style="display: flex; align-items: center; gap: 24px">
  <!-- 文案只写在 label 特性上，可见文字从活区的名字取回来 -->
  <xh-spinner label="正在加载数据">
    <span data-xh-part="root">
      <span data-xh-part="label"></span>
    </span>
  </xh-spinner>

  <!-- 换语言包同理：label → translations.label → 内置默认值，取第一段有字的 -->
  <xh-spinner id="spinner-label-i18n">
    <span data-xh-part="root">
      <span data-xh-part="label"></span>
    </span>
  </xh-spinner>
</div>

<script type="module">
  // 文案是对象，只走 property
  document.getElementById("spinner-label-i18n").translations = {
    label: "正在提交表单",
  };

  // 可见文字取元素解析后写在活区上的那个名字，两处于是恒等
  for (const host of document.querySelectorAll("#spinner-label xh-spinner")) {
    await host.updateComplete;
    const root = host.querySelector('[data-xh-part="root"]');
    host.querySelector('[data-xh-part="label"]').textContent =
      root.getAttribute("aria-label");
  }
</script>
```

### 遮罩形态

overlay 包住一块内容：等待时盖一层遮罩、转圈居中，内容报 aria-busy 且点不到；loading 改成 false 即撤下

```vue
<script setup lang="ts">
import { XhButton, XhSpinner } from "@xihan-ui/vue";
import { ref } from "vue";

const loading = ref(true);
</script>

<template>
  <div style="inline-size: 100%; display: grid; gap: var(--xh-space-3); justify-items: start">
    <XhButton variant="outline" size="sm" @click="loading = !loading">
      {{ loading ? "数据回来了" : "重新加载" }}
    </XhButton>

    <!-- 外框接住作者写的样式：遮罩照它的圆角铺满 -->
    <XhSpinner
      overlay
      :loading="loading"
      label="正在刷新报表"
      style="inline-size: 260px; border-radius: var(--xh-shape-surface)"
    >
      <div
        style="
          padding: var(--xh-space-4);
          border: var(--xh-stroke-thin) solid var(--xh-border-default);
          border-radius: var(--xh-shape-surface);
        "
      >
        <p style="margin: 0">本季新增客户 128 家，环比增长 12%。</p>
      </div>
    </XhSpinner>
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhButton, XhSpinner } from "@xihan-ui/react";
import { useState } from "react";

export default function Demo(): ReactNode {
  const [loading, setLoading] = useState(true);
  return (
    <div style={{ inlineSize: "100%", display: "grid", gap: "var(--xh-space-3)", justifyItems: "start" }}>
      <XhButton variant="outline" size="sm" onClick={() => setLoading(!loading)}>
        {loading ? "数据回来了" : "重新加载"}
      </XhButton>

      {/* 外框接住作者写的样式：遮罩照它的圆角铺满 */}
      <XhSpinner
        overlay
        loading={loading}
        label="正在刷新报表"
        style={{ inlineSize: "260px", borderRadius: "var(--xh-shape-surface)" }}
      >
        <div
          style={{
            padding: "var(--xh-space-4)",
            border: "var(--xh-stroke-thin) solid var(--xh-border-default)",
            borderRadius: "var(--xh-shape-surface)",
          }}
        >
          <p style={{ margin: 0 }}>本季新增客户 128 家，环比增长 12%。</p>
        </div>
      </XhSpinner>
    </div>
  );
}
```

```html
<div style="inline-size: 100%; display: grid; gap: var(--xh-space-3); justify-items: start">
  <xh-button variant="outline" size="sm">
    <button data-xh-part="root" id="spinner-overlay-toggle">数据回来了</button>
  </xh-button>

  <!-- 外框接住作者写的样式：遮罩照它的圆角铺满 -->
  <xh-spinner id="spinner-overlay" overlay label="正在刷新报表">
    <div data-xh-part="container" style="inline-size: 260px; border-radius: var(--xh-shape-surface)">
      <div data-xh-part="content">
        <div
          style="
            padding: var(--xh-space-4);
            border: var(--xh-stroke-thin) solid var(--xh-border-default);
            border-radius: var(--xh-shape-surface);
          "
        >
          <p style="margin: 0">本季新增客户 128 家，环比增长 12%。</p>
        </div>
      </div>
      <div data-xh-part="mask">
        <span data-xh-part="root">
          <span data-xh-part="label">正在刷新报表</span>
        </span>
      </div>
    </div>
  </xh-spinner>
</div>

<script type="module">
  const toggle = document.getElementById("spinner-overlay-toggle");
  const spinner = document.getElementById("spinner-overlay");

  toggle.addEventListener("click", () => {
    spinner.loading = spinner.loading === false;
    toggle.textContent = spinner.loading === false ? "重新加载" : "数据回来了";
  });
</script>
```

### 延迟露面

delay 让转圈挂载后等一段时间才出现：快请求在这之前就回来，转圈从头到尾不露面，不会闪一下

```vue
<script setup lang="ts">
import { XhButton, XhSpinner, XhSpinnerLabel } from "@xihan-ui/vue";
import { ref } from "vue";

const loading = ref(false);
const result = ref("（还没查询）");

// 模拟一次耗时不同的请求：转圈只在请求在途时挂着
function query(ms: number): void {
  loading.value = true;
  window.setTimeout(() => {
    loading.value = false;
    result.value = `用时 ${ms} ms，查询完成`;
  }, ms);
}
</script>

<template>
  <div style="display: grid; gap: 12px; justify-items: start">
    <div style="display: flex; gap: 8px">
      <XhButton variant="outline" :disabled="loading" @click="query(200)">快请求（200 ms）</XhButton>
      <XhButton variant="outline" :disabled="loading" @click="query(1500)">慢请求（1.5 s）</XhButton>
    </div>
    <XhSpinner v-if="loading" :delay="400" label="正在查询">
      <XhSpinnerLabel />
    </XhSpinner>
    <span data-demo-output>{{ result }}</span>
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhButton, XhSpinner, XhSpinnerLabel } from "@xihan-ui/react";
import { useState } from "react";

export default function Demo(): ReactNode {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState("（还没查询）");

  // 模拟一次耗时不同的请求：转圈只在请求在途时挂着
  function query(ms: number): void {
    setLoading(true);
    window.setTimeout(() => {
      setLoading(false);
      setResult(`用时 ${ms} ms，查询完成`);
    }, ms);
  }

  return (
    <div style={{ display: "grid", gap: 12, justifyItems: "start" }}>
      <div style={{ display: "flex", gap: 8 }}>
        <XhButton variant="outline" disabled={loading} onClick={() => query(200)}>快请求（200 ms）</XhButton>
        <XhButton variant="outline" disabled={loading} onClick={() => query(1500)}>慢请求（1.5 s）</XhButton>
      </div>
      {loading && (
        <XhSpinner delay={400} label="正在查询">
          <XhSpinnerLabel />
        </XhSpinner>
      )}
      <span data-demo-output>{result}</span>
    </div>
  );
}
```

```html
<div id="spinner-delay" style="display: grid; gap: 12px; justify-items: start">
  <div style="display: flex; gap: 8px">
    <xh-button variant="outline" data-ms="200">
      <button data-xh-part="root">快请求（200 ms）</button>
    </xh-button>
    <xh-button variant="outline" data-ms="1500">
      <button data-xh-part="root">慢请求（1.5 s）</button>
    </xh-button>
  </div>
</div>
<span id="spinner-delay-result" data-demo-output>（还没查询）</span>

<!-- delay 从元素连上文档那一刻算起：每次请求现挂一个，回来就撤掉 -->
<template id="spinner-delay-template">
  <xh-spinner delay="400" label="正在查询">
    <span data-xh-part="root">
      <span data-xh-part="label"></span>
    </span>
  </xh-spinner>
</template>

<script type="module">
  const demo = document.getElementById("spinner-delay");
  const template = document.getElementById("spinner-delay-template");
  const result = document.getElementById("spinner-delay-result");
  const buttons = [...demo.querySelectorAll("xh-button")];

  for (const button of buttons) {
    button.addEventListener("click", () => {
      const ms = Number(button.dataset.ms);
      const spinner = document.importNode(template.content.firstElementChild, true);
      for (const each of buttons) each.disabled = true;
      demo.append(spinner);
      window.setTimeout(() => {
        spinner.remove();
        for (const each of buttons) each.disabled = false;
        result.textContent = `用时 ${ms} ms，查询完成`;
      }, ms);
    });
  }
</script>
```

### 竖排配文

orientation="vertical" 时转圈在上、配文在下居中，适合整块区域的等待

```vue
<script setup lang="ts">
import { XhSpinner, XhSpinnerLabel } from "@xihan-ui/vue";
</script>

<template>
  <XhSpinner orientation="vertical" label="正在加载数据">
    <XhSpinnerLabel />
  </XhSpinner>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhSpinner, XhSpinnerLabel } from "@xihan-ui/react";

export default function Demo(): ReactNode {
  return (
    <XhSpinner orientation="vertical" label="正在加载数据">
      <XhSpinnerLabel />
    </XhSpinner>
  );
}
```

```html
<xh-spinner id="spinner-vertical" orientation="vertical" label="正在加载数据">
  <span data-xh-part="root">
    <span data-xh-part="label"></span>
  </span>
</xh-spinner>

<script type="module">
  // 可见文字取元素解析后写在活区上的那个名字，两处于是恒等
  const host = document.getElementById("spinner-vertical");
  await host.updateComplete;
  host.querySelector('[data-xh-part="label"]').textContent =
    host.querySelector('[data-xh-part="root"]').getAttribute("aria-label");
</script>
```

## 设计指引

### 何时使用

- 时长未知且没有版面可占位。
- 局部区域正在获取数据。

### 何时不用

- 版面可预测时，使用[骨架屏](./skeleton)，它让用户提前看到结构。
- 进度确定时，使用[进度条](./progress)。
- 整页导航时，使用[加载条](./loading-bar)。

### 相近组件

- [骨架屏](./skeleton)：按最终版面画出文本行、圆形、矩形的占位，容器报 `aria-busy`、骨架条对读屏隐藏，加载完原地淡出让给真实内容，而加载指示器只是一个不预示版面的转圈；版面结构可以预知时选它。
- [进度条](./progress)：`role="progressbar"`，能报确定的完成度，`indeterminate` 时是一条往复动画，而加载指示器是 `role="status"` 的转圈，不报数；进度能算出来时选它。
- [加载条](./loading-bar)：贴在页面或容器顶边的细线，不确定进度时自行爬升；整页导航或刷新时选它。
- [按钮](./button)：`loading` 自带在途表现，保留焦点、拦住重复操作，加载环在钮正中淡入、钮宽不变；等待的是一次按钮操作的结果时用按钮自己的 `loading`，不必另放转圈。

### 特性

- 可以配可见文案，也可以只通过 `translations` 提供给读屏。
- 默认使用渐隐弧；也可显式选择整圈轨道或三点。转圈取品牌色，环档是一段 270° 的弧、不画轨道。
- 配文取品牌色正文字号、中等字重；`orientation="vertical"` 时转圈在上、配文在下居中，适合整块区域的等待。
- `delay` 让转圈挂载后等一段时间才露面：请求在这之前回来、转圈被卸掉时它从头到尾不出现，快请求不再闪一下。等待期间整块藏起但保留位置，读屏也读不到。
- `loading` 缺省为真；改成 false 时转圈藏起，改回 true 时重新计 `delay`。
- 打上 `overlay` 即遮罩形态：包住一块内容，等待时在内容上盖一层承载面色的遮罩、转圈居中且缺省竖排；内容报 `aria-busy`，遮罩露面后点不到也聚焦不到。`loading` 改成 false 撤掉遮罩，`delay` 同样作用于遮罩。写了 `label` 时转圈下方显示这段文案。
- `fullscreen` 让遮罩盖满视口，层级与模态层相同；它只挡住指针，页面其余部分的焦点不锁。

### 组合

- 放入[按钮](./button)的 `indicator` 部件；用遮罩形态包住[卡片](./card)或[表格](./table)。

### 最佳实践

- 等待超过几秒时配上文字说明正在做什么。
- 遮罩形态下阻止交互，否则用户会重复点击。

### 反模式

- 一个页面内同时显示多个加载指示器。
- 用它代替可预测版面的骨架屏。

## API 参考

### 产物

| 层 | 值 |
| --- | --- |
| 自定义元素 | `<xh-spinner>` |
| Vue / React 组件 | `XhSpinner` `XhSpinnerLabel` |
| Vue 组合式函数 | `useSpinner` |
| 状态机 | `spinnerMachine` |
| 皮肤 | `@xihan-ui/styles/spinner.css` |

### Props

| 属性 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `delay` | `number` |  | 挂载后等多少毫秒才露面，默认 0 即刻露面。等待期间 root 投影 data-state="hidden"， 皮肤按它把整块藏起、仍占着位置，读屏也读不到；加载在这之前结束、转圈被卸掉时它从头到尾不出现。 露面之后不再回到等待。 |
| `fullscreen` | `boolean` |  | 遮罩形态下盖住整个视口，而不只是 container 里的内容。 |
| `label` | `string` |  | 该处的可及名，写在 root 上。 label 部件显示的应当是同一段文案：aria-label 会覆盖节点中的文字，两者不一致时 读屏朗读的与屏幕上看到的不匹配。 |
| `loading` | `boolean` |  | 是否在等待，默认 true。单独使用时 false 把转圈藏起、位置照留；遮罩形态下 false 撤掉遮罩， 被包住的内容恢复可交互。由 false 变回 true 时重新计 delay。 |
| `orientation` | `Orientation` |  | 转圈与配文的排布：horizontal 并排、适合随文与行内；vertical 转圈在上、配文在下居中，适合整块区域的等待。 缺省单独使用时是 horizontal，遮罩形态下是 vertical。 |
| `overlay` | `boolean` |  | 遮罩形态：包住一块内容，等待时在内容上盖一层遮罩、转圈居中，内容报忙且不可交互。 结构是 container 包住 content 与 mask，root 放在 mask 里。不写时是单独一枚转圈。 |
| `size` | `Size` |  | 直径档位，默认 md；默认档不输出 data-size。 |
| `tone` | `Tone` |  | 语气：brand / neutral / success / warning / danger / info，决定使用哪族颜色 |
| `translations` | `Partial<SpinnerTranslations>` |  |  |
| `variant` | `SpinnerVariant` |  | 形态，默认 arc。 |

### 状态

公开状态写入 `data-state`。

| 部件 | 取值 |
| --- | --- |
| `root` | 'visible' \| 'hidden' |
| `container` | 'visible' \| 'hidden' |
| `content` | 'visible' \| 'hidden' |
| `mask` | 'visible' \| 'hidden' |

以下名称仅用于内部状态机。

**状态**：`idle` · `waiting` · `visible`

**事件**：`REVEAL` · `START` · `STOP`

**判据**：`hasDelay`

### connect API

`getXxxProps()` 返回对应部件的宿主属性。

| 成员 | 类型 | 说明 |
| --- | --- | --- |
| `label` | `string` | 解析后的文案：label → translations.label → en-US 语言包。 |
| `loading` | `boolean` | 是否在等待：loading 不为 false。 |
| `visible` | `boolean` | 已经露面；等待 delay 期间与 loading 为 false 时为 false。 |
| `getRootProps` | `() => T['element']` |  |
| `getLabelProps` | `() => T['element']` |  |
| `getContainerProps` | `() => T['element']` | 遮罩形态的外框：包住内容与遮罩，作为遮罩的定位参照。 |
| `getContentProps` | `() => T['element']` | 被包住的内容：等待期间报 aria-busy，遮罩露面后不可交互。 |
| `getMaskProps` | `() => T['element']` | 盖在内容上的遮罩，转圈放在它里面居中。 |

## 无障碍

### 交互模式

WAI-ARIA APG 没有与之对应的组件模式，语义以 [WAI-ARIA 1.2 的`aria-live` 属性](https://www.w3.org/TR/wai-aria-1.2/#aria-live)为准。各部件实际的角色与属性见下方「ARIA」一节。什么是 APG 模式见[无障碍与 WAI-ARIA](../concepts/accessibility)，本库怎么在真实浏览器里核对见[无障碍与键盘规格](../guide/a11y)。

### 键盘

无键盘交互（不接收焦点，或焦点行为完全由原生元素提供）。

### ARIA

以下属性由 `connect` 生成。

| 部件 | 属性 | 值 |
| --- | --- | --- |
| `root` | `aria-label` | resolveLabel(props) |
| `root` | `aria-live` | 'polite' |
| `root` | `role` | 'status' |
| `content` | `aria-busy` | 'true'（条件成立时才出现） |

## 样式参考

### 皮肤

`@xihan-ui/styles/spinner.css` 按 `[data-scope="spinner"][data-part="root"]` 部件选择器书写，发布产物以挂载类 `.xh-scope-spinner` 代替其中的 data-scope（特异性相同），位于 `xihan.components` 与 `xihan.motion` 层。覆盖样式使用 `xihan.overrides`，部件选择器照常可用。

`forced-colors: active` 下另有一套规则：颜色交给系统，边框与状态标记改用系统色关键字。

### 数据属性

由 `connect` 生成；条件不成立时不输出无值属性。

| 部件 | 属性 | 值 |
| --- | --- | --- |
| `root` | `data-orientation` | 'horizontal' \| 'vertical'（条件成立时才出现） |
| `root` | `data-size` | 'sm' \| 'md' \| 'lg'（条件成立时才出现） |
| `root` | `data-state` | 'visible' \| 'hidden' |
| `root` | `data-tone` | 'brand' \| 'neutral' \| 'success' \| 'warning' \| 'danger' \| 'info'（条件成立时才出现） |
| `root` | `data-variant` | 'arc' \| 'ring' \| 'dots'（条件成立时才出现） |
| `container` | `data-fullscreen` | ''（条件成立时才出现） |
| `container` | `data-state` | 'visible' \| 'hidden' |
| `content` | `data-state` | 'visible' \| 'hidden' |
| `mask` | `data-fullscreen` | ''（条件成立时才出现） |
| `mask` | `data-state` | 'visible' \| 'hidden' |

<!-- xh-component-tokens:start -->
### CSS 变量

本组件公开覆盖槽由独立皮肤的实际消费位生成；默认来源、作用部件和状态均与 CSS 同源。

| 变量 | 部件 | CSS 属性 | 状态 | 默认来源 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `--xh-spinner-duration` | `root` | `animation` | `default`<br>`variant=dots` | `--xh-motion-loop-spin` | spinner 的 root 部件 animation 覆盖槽。 |
| `--xh-spinner-fg` | `root` | `background`<br>`border`<br>`border-color` | `@media (prefers-reduced-motion: reduce)`<br>`@media print`<br>`default`<br>`motion=reduce`<br>`tone`<br>`variant=arc`<br>`variant=dots`<br>`where([data-motion='reduce'])` | `--xh-_tone-soft`<br>`--xh-fg-brand` | spinner 的 root 部件 background、border、border-color 覆盖槽。 |
| `--xh-spinner-gap` | `root` | `gap` | `default`<br>`orientation=vertical` | `--xh-control-gap-md`<br>`--xh-space-1_5` | spinner 的 root 部件 gap 覆盖槽。 |
| `--xh-spinner-label-fg` | `label` | `color` | `default` | `--xh-fg-brand` | spinner 的 label 部件 color 覆盖槽。 |
| `--xh-spinner-label-font-weight` | `label` | `font-weight` | `default` | `--xh-font-weight-medium` | spinner 的 label 部件 font-weight 覆盖槽。 |
| `--xh-spinner-label-size` | `label` | `font-size` | `default` | `--xh-text-body-size` | spinner 的 label 部件 font-size 覆盖槽。 |
| `--xh-spinner-layer` | `mask` | `z-index` | `fullscreen` | `--xh-_layer` | spinner 的 mask 部件 z-index 覆盖槽。 |
| `--xh-spinner-mask-bg` | `mask` | `background` | `default` | `--xh-bg-surface` | spinner 的 mask 部件 background 覆盖槽。 |
| `--xh-spinner-mask-p` | `mask` | `padding` | `default`<br>`fullscreen` | `--xh-space-4` | spinner 的 mask 部件 padding 覆盖槽。 |
| `--xh-spinner-radius` | `root` | `border-radius` | `@media (forced-colors: active)`<br>`default`<br>`tone`<br>`variant=arc`<br>`variant=dots` | `--xh-shape-circle` | spinner 的 root 部件 border-radius 覆盖槽。 |
| `--xh-spinner-size` | `root` | `block-size`<br>`inline-size` | `default` | `--xh-glyph-size-md` | spinner 的 root 部件 block-size、inline-size 覆盖槽。 |
| `--xh-spinner-thickness` | `root` | `-webkit-mask`<br>`border`<br>`mask` | `@media (forced-colors: active)`<br>`default`<br>`tone`<br>`variant=arc`<br>`variant=dots` | `--xh-stroke-thick` | spinner 的 root 部件 -webkit-mask、border、mask 覆盖槽。 |
| `--xh-spinner-track` | `root` | `border-block-start-color` | `default`<br>`tone` | `transparent` | spinner 的 root 部件 border-block-start-color 覆盖槽。 |
<!-- xh-component-tokens:end -->

### 动效

动效角色：状态 · 循环（见[动效规范](../design/motion#角色)）。

可覆盖的动效槽：`--xh-spinner-duration`。

关键帧 `xh-spinner-dots` 随皮肤自带，不引用别处文件里的名字；共享关键帧 `xh-spin` 由 `family/motion.css` 提供，皮肤 `@import` 它，单独引入仍成立；`opacity` · `visibility` 走 `transition` 过渡。时长与缓动读[动效令牌](../guide/motion)，改令牌即改全局节奏。

`prefers-reduced-motion: reduce` 下本组件另有降级规则。

### RTL

只认物理方向的量乘 `--xh-direction-sign` 换向，按就近的 `dir` 走。
