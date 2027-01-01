来源：https://ui.docs.xihanfun.com/components/dialog

# Dialog 对话框

浮在页面之上的一层，通常需要用户处理完成后才能回到页面。

<div class="xh-resource-links">
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/engine/headless/src/dialog" target="_blank" rel="noreferrer">Headless</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/blob/dev/ui/packages/design/styles/css/dialog.css" target="_blank" rel="noreferrer">Styles</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/adapters/vue/src/components/dialog" target="_blank" rel="noreferrer">Vue</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/adapters/react/src/components/dialog" target="_blank" rel="noreferrer">React</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/blob/dev/ui/packages/adapters/web-components/src/elements/dialog.ts" target="_blank" rel="noreferrer">Web Components</a>
</div>

## 用法

不写结构时按标准结构铺：标题、说明与触发器文字三项写出一个确认对话框；确认动作返回 Promise 时等它落定才收起，期间确定钮转圈

```vue
<script setup lang="ts">
import { XhDialogRoot } from "@xihan-ui/vue";
import { ref } from "vue";

const archived = ref(false);

function archive(): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(() => {
      archived.value = true;
      resolve();
    }, 1200);
  });
}
</script>

<template>
  <XhDialogRoot
    trigger-text="归档这个项目"
    title="归档项目"
    description="归档后项目转为只读，随时可以恢复。"
    confirm-text="确认归档"
    @confirm="archive"
  />
  <span data-demo-output>项目状态：{{ archived ? "已归档" : "未归档" }}</span>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhDialogRoot } from "@xihan-ui/react";
import { useState } from "react";

export default function Demo(): ReactNode {
  const [archived, setArchived] = useState(false);

  function archive(): Promise<void> {
    return new Promise((resolve) => {
      setTimeout(() => {
        setArchived(true);
        resolve();
      }, 1200);
    });
  }

  return (
    <>
      <XhDialogRoot
        trigger="归档这个项目"
        title="归档项目"
        description="归档后项目转为只读，随时可以恢复。"
        confirmText="确认归档"
        onConfirm={archive}
      />
      <span data-demo-output>{`项目状态：${archived ? "已归档" : "未归档"}`}</span>
    </>
  );
}
```

```html
<xh-dialog
  id="dialog-props"
  trigger-text="归档这个项目"
  title-text="归档项目"
  description="归档后项目转为只读，随时可以恢复。"
  confirm-text="确认归档"
></xh-dialog>
<span data-demo-output>项目状态：<span id="dialog-props-state">未归档</span></span>

<script type="module">
  const dialog = document.getElementById("dialog-props");
  const state = document.getElementById("dialog-props-state");

  // 事件拿不到监听函数的返回值：异步动作交给 confirmAction，元素等它兑现才收起
  dialog.confirmAction = () => new Promise((resolve) => {
    setTimeout(() => {
      state.textContent = "已归档";
      resolve();
    }, 1200);
  });
</script>
```

## 组件结构

加粗的是必需部件。

`data-scope="dialog"`：`trigger` · `backdrop` · `positioner` · **`content`** · `header` · `drag-trigger` · `indicator` · `title` · `description` · `body` · `footer` · `confirm-trigger` · `cancel-trigger` · `close-trigger`

**标准结构**：作者不写结构时，Vue、React 与 Web Components 照同一个结构函数铺出部件。

- 页头取 `title`、`description`，触发器取触发器文字（Vue 是 `trigger-text`，React 是 `trigger`，Web Components 是 `title-text`、`description`、`trigger-text` 三个属性）；没给触发器文字也没写触发器插槽时不铺触发器，开合交给受控的 `open`。
- 页脚铺取消与确定两颗钮；`actions` 换成只有确定（`alert`）或不铺（`none`），`confirmText` / `cancelText` 改字，缺省取语言包里 `translations.dialog` 的 `ok` / `cancel`。
- 正文与整段页脚经 `body`、`footer` 插槽给出（React 是同名属性，Web Components 是 `slot="body"` / `slot="footer"` 的节点）。一个组件加三个 prop 就是一个确认对话框。

标准结构不铺的部件：`drag-trigger` · `indicator`。

## 示例

### 受控

传入 open 后由宿主决定，组件自身不再修改状态；Esc、点击遮罩、按关闭按钮都只回写 open

```vue
<script setup lang="ts">
import {
  XhButton,
  XhDialogCloseTrigger,
  XhDialogContent,
  XhDialogDescription,
  XhDialogRoot,
  XhDialogTitle,
} from "@xihan-ui/vue";
import { ref } from "vue";

const open = ref(false);
</script>

<template>
  <XhButton variant="solid" @click="open = true">打开</XhButton>
  <span data-demo-output>当前：{{ open ? "展开" : "收起" }}</span>

  <XhDialogRoot v-model:open="open" :translations="{ close: '关闭' }">
    <XhDialogContent>
      <XhDialogTitle>受控对话框</XhDialogTitle>
      <XhDialogDescription>
        这里没有 trigger，开合完全由外面那颗按钮与 open 决定。
      </XhDialogDescription>
      <XhDialogCloseTrigger />
    </XhDialogContent>
  </XhDialogRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhButton,
  XhDialogCloseTrigger,
  XhDialogContent,
  XhDialogDescription,
  XhDialogRoot,
  XhDialogTitle,
} from "@xihan-ui/react";
import { useState } from "react";

export default function Demo(): ReactNode {
  const [open, setOpen] = useState(false);

  return (
    <>
      <XhButton variant="solid" onClick={() => setOpen(true)}>打开</XhButton>
      <span data-demo-output>{`当前：${open ? "展开" : "收起"}`}</span>

      <XhDialogRoot
        open={open}
        onOpenChange={details => setOpen(details.open)}
        translations={{ close: "关闭" }}
      >
        <XhDialogContent>
          <XhDialogTitle>受控对话框</XhDialogTitle>
          <XhDialogDescription>
            这里没有 trigger，开合完全由外面那颗按钮与 open 决定。
          </XhDialogDescription>
          <XhDialogCloseTrigger />
        </XhDialogContent>
      </XhDialogRoot>
    </>
  );
}
```

```html
<xh-button variant="solid">
  <button data-xh-part="root" id="dialog-controlled-open">打开</button>
</xh-button>
<span data-demo-output>当前：<span id="dialog-controlled-state">收起</span></span>

<xh-dialog id="dialog-controlled" open="false">
  <div data-xh-part="backdrop"></div>
  <div data-xh-part="positioner">
    <div data-xh-part="content">
      <h2 data-xh-part="title">受控对话框</h2>
      <p data-xh-part="description">
        这里没有 trigger，开合完全由外面那颗按钮与 open 决定。
      </p>
      <button data-xh-part="close-trigger" aria-label="关闭"></button>
    </div>
  </div>
</xh-dialog>

<script type="module">
  // 开合状态存在宿主这一侧，组件只按 open 显示
  const dialog = document.getElementById("dialog-controlled");
  const opener = document.getElementById("dialog-controlled-open");
  const state = document.getElementById("dialog-controlled-state");

  function render(open) {
    dialog.open = open;
    state.textContent = open ? "展开" : "收起";
  }

  opener.addEventListener("click", () => render(true));
  dialog.addEventListener("open-change", (event) => render(event.detail.open));
</script>
```

### 警示对话框

role=alertdialog 交给读屏更强的语气；关闭 Esc 与点击遮罩后，只剩内部两个按钮可以离开

```vue
<script setup lang="ts">
import {
  XhButton,
  XhDialogContent,
  XhDialogDescription,
  XhDialogRoot,
  XhDialogTitle,
  XhDialogTrigger,
} from "@xihan-ui/vue";
</script>

<template>
  <XhDialogRoot
    v-slot="{ setOpen }"
    role="alertdialog"
    :close-on-escape="false"
    :close-on-interact-outside="false"
  >
    <XhDialogTrigger>删除这台设备</XhDialogTrigger>
    <XhDialogContent>
      <XhDialogTitle>删除后不可恢复</XhDialogTitle>
      <XhDialogDescription>
        设备上的离线数据会一并清除，请确认这是你要的结果。
      </XhDialogDescription>
      <div style="display: flex; justify-content: flex-end; gap: 8px">
        <XhButton variant="outline" @click="setOpen(false)">再想想</XhButton>
        <XhButton variant="solid" @click="setOpen(false)">确认删除</XhButton>
      </div>
    </XhDialogContent>
  </XhDialogRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhButton,
  XhDialogContent,
  XhDialogDescription,
  XhDialogRoot,
  XhDialogTitle,
  XhDialogTrigger,
} from "@xihan-ui/react";

export default function Demo(): ReactNode {
  return (
    <XhDialogRoot
      role="alertdialog"
      closeOnEscape={false}
      closeOnInteractOutside={false}
    >
      {({ setOpen }) => (
        <>
          <XhDialogTrigger>删除这台设备</XhDialogTrigger>
          <XhDialogContent>
            <XhDialogTitle>删除后不可恢复</XhDialogTitle>
            <XhDialogDescription>
              设备上的离线数据会一并清除，请确认这是你要的结果。
            </XhDialogDescription>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px" }}>
              <XhButton variant="outline" onClick={() => setOpen(false)}>再想想</XhButton>
              <XhButton variant="solid" onClick={() => setOpen(false)}>确认删除</XhButton>
            </div>
          </XhDialogContent>
        </>
      )}
    </XhDialogRoot>
  );
}
```

```html
<!-- alertdialog 一律不许点遮罩关闭，再关掉 Esc 就只剩里面两颗按钮这一条出路 -->
<xh-dialog id="dialog-alert" dialog-role="alertdialog" close-on-escape="false">
  <button data-xh-part="trigger">删除这台设备</button>
  <div data-xh-part="backdrop"></div>
  <div data-xh-part="positioner">
    <div data-xh-part="content">
      <h2 data-xh-part="title">删除后不可恢复</h2>
      <p data-xh-part="description">
        设备上的离线数据会一并清除，请确认这是你要的结果。
      </p>
      <div style="display: flex; justify-content: flex-end; gap: 8px">
        <xh-button variant="outline">
          <button data-xh-part="root" data-dismiss>再想想</button>
        </xh-button>
        <xh-button variant="solid">
          <button data-xh-part="root" data-dismiss>确认删除</button>
        </xh-button>
      </div>
      <!-- 关闭部件不出现在版面上，只作两颗按钮的关闭出口 -->
      <button data-xh-part="close-trigger" hidden aria-label="关闭"></button>
    </div>
  </div>
</xh-dialog>

<script type="module">
  // 两颗按钮把关闭转交给已接线的关闭部件
  const dialog = document.getElementById("dialog-alert");
  const close = dialog.querySelector('[data-xh-part="close-trigger"]');
  for (const button of dialog.querySelectorAll("[data-dismiss]")) {
    button.addEventListener("click", () => close.click());
  }
</script>
```

### 尺寸

size 写为 content 的 data-size，只改变面板的最大宽度；三档各自一个对话框，打开后才可见宽窄差异

```vue
<script setup lang="ts">
import {
  XhButton,
  XhDialogCloseTrigger,
  XhDialogContent,
  XhDialogDescription,
  XhDialogRoot,
  XhDialogTitle,
  XhDialogTrigger,
} from "@xihan-ui/vue";

// 中间档不传 size，缺省即中档
const sizes = [
  { key: "sm", size: "sm", label: "sm 窄" },
  { key: "md", size: undefined, label: "缺省" },
  { key: "lg", size: "lg", label: "lg 宽" },
];
</script>

<template>
  <div style="display: flex; flex-wrap: wrap; gap: 12px">
    <XhDialogRoot
      v-for="s in sizes"
      :key="s.key"
      v-slot="{ setOpen }"
      :size="s.size"
      :translations="{ close: '关闭' }"
    >
      <XhDialogTrigger>{{ s.label }}</XhDialogTrigger>
      <XhDialogContent>
        <XhDialogTitle>{{ s.label }}对话框</XhDialogTitle>
        <XhDialogDescription>
          内边距与字号三档一致，只有宽度上限不同。
        </XhDialogDescription>
        <div style="display: flex; justify-content: flex-end">
          <XhButton variant="solid" @click="setOpen(false)">知道了</XhButton>
        </div>
        <XhDialogCloseTrigger />
      </XhDialogContent>
    </XhDialogRoot>
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhButton,
  XhDialogCloseTrigger,
  XhDialogContent,
  XhDialogDescription,
  XhDialogRoot,
  XhDialogTitle,
  XhDialogTrigger,
} from "@xihan-ui/react";

// 中间档不传 size，缺省即中档
const sizes = [
  { key: "sm", size: "sm", label: "sm 窄" },
  { key: "md", size: undefined, label: "缺省" },
  { key: "lg", size: "lg", label: "lg 宽" },
] as const;

export default function Demo(): ReactNode {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "12px" }}>
      {sizes.map(s => (
        <XhDialogRoot key={s.key} size={s.size} translations={{ close: "关闭" }}>
          {({ setOpen }) => (
            <>
              <XhDialogTrigger>{s.label}</XhDialogTrigger>
              <XhDialogContent>
                <XhDialogTitle>{`${s.label}对话框`}</XhDialogTitle>
                <XhDialogDescription>
                  内边距与字号三档一致，只有宽度上限不同。
                </XhDialogDescription>
                <div style={{ display: "flex", justifyContent: "flex-end" }}>
                  <XhButton variant="solid" onClick={() => setOpen(false)}>知道了</XhButton>
                </div>
                <XhDialogCloseTrigger />
              </XhDialogContent>
            </>
          )}
        </XhDialogRoot>
      ))}
    </div>
  );
}
```

```html
<div id="dialog-size" style="display: flex; flex-wrap: wrap; gap: 12px">
  <xh-dialog size="sm">
    <button data-xh-part="trigger">sm 窄</button>
    <div data-xh-part="backdrop"></div>
    <div data-xh-part="positioner">
      <div data-xh-part="content">
        <h2 data-xh-part="title">sm 窄对话框</h2>
        <p data-xh-part="description">内边距与字号三档一致，只有宽度上限不同。</p>
        <div style="display: flex; justify-content: flex-end">
          <xh-button variant="solid">
            <button data-xh-part="root" data-dismiss>知道了</button>
          </xh-button>
        </div>
        <button data-xh-part="close-trigger" aria-label="关闭"></button>
      </div>
    </div>
  </xh-dialog>

  <!-- 中间档不写 size，缺省即中档 -->
  <xh-dialog>
    <button data-xh-part="trigger">缺省</button>
    <div data-xh-part="backdrop"></div>
    <div data-xh-part="positioner">
      <div data-xh-part="content">
        <h2 data-xh-part="title">缺省对话框</h2>
        <p data-xh-part="description">内边距与字号三档一致，只有宽度上限不同。</p>
        <div style="display: flex; justify-content: flex-end">
          <xh-button variant="solid">
            <button data-xh-part="root" data-dismiss>知道了</button>
          </xh-button>
        </div>
        <button data-xh-part="close-trigger" aria-label="关闭"></button>
      </div>
    </div>
  </xh-dialog>

  <xh-dialog size="lg">
    <button data-xh-part="trigger">lg 宽</button>
    <div data-xh-part="backdrop"></div>
    <div data-xh-part="positioner">
      <div data-xh-part="content">
        <h2 data-xh-part="title">lg 宽对话框</h2>
        <p data-xh-part="description">内边距与字号三档一致，只有宽度上限不同。</p>
        <div style="display: flex; justify-content: flex-end">
          <xh-button variant="solid">
            <button data-xh-part="root" data-dismiss>知道了</button>
          </xh-button>
        </div>
        <button data-xh-part="close-trigger" aria-label="关闭"></button>
      </div>
    </div>
  </xh-dialog>
</div>

<script type="module">
  // 每个对话框里的按钮把关闭转交给自己那份关闭部件
  const stage = document.getElementById("dialog-size");
  for (const dialog of stage.querySelectorAll("xh-dialog")) {
    const close = dialog.querySelector('[data-xh-part="close-trigger"]');
    for (const button of dialog.querySelectorAll("[data-dismiss]")) {
      button.addEventListener("click", () => close.click());
    }
  }
</script>
```

### 头尾固定、正文滚动

header / body / footer 把面板切为三段：头与尾固定在原处，只有正文一段滚动

```vue
<script setup lang="ts">
import {
  XhButton,
  XhDialogBody,
  XhDialogCloseTrigger,
  XhDialogContent,
  XhDialogDescription,
  XhDialogFooter,
  XhDialogHeader,
  XhDialogRoot,
  XhDialogTitle,
  XhDialogTrigger,
} from "@xihan-ui/vue";

const clauses = Array.from({ length: 16 }, (_, i) => `第 ${i + 1} 条 条款正文`);
</script>

<template>
  <XhDialogRoot v-slot="{ setOpen }" :translations="{ close: '关闭' }">
    <XhDialogTrigger>阅读服务条款</XhDialogTrigger>
    <XhDialogContent>
      <XhDialogHeader>
        <XhDialogTitle>服务条款</XhDialogTitle>
        <XhDialogDescription>
          写了 body 那一段，面板自己封顶、正文自己滚，头尾不跟着走。
        </XhDialogDescription>
      </XhDialogHeader>
      <XhDialogBody>
        <p v-for="c in clauses" :key="c" style="margin: 0 0 8px">{{ c }}</p>
      </XhDialogBody>
      <XhDialogFooter>
        <XhButton variant="ghost" @click="setOpen(false)">再看看</XhButton>
        <XhButton variant="solid" @click="setOpen(false)">同意</XhButton>
      </XhDialogFooter>
      <XhDialogCloseTrigger />
    </XhDialogContent>
  </XhDialogRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhButton,
  XhDialogBody,
  XhDialogCloseTrigger,
  XhDialogContent,
  XhDialogDescription,
  XhDialogFooter,
  XhDialogHeader,
  XhDialogRoot,
  XhDialogTitle,
  XhDialogTrigger,
} from "@xihan-ui/react";

const clauses = Array.from({ length: 16 }, (_, i) => `第 ${i + 1} 条 条款正文`);

export default function Demo(): ReactNode {
  return (
    <XhDialogRoot translations={{ close: "关闭" }}>
      {({ setOpen }) => (
        <>
          <XhDialogTrigger>阅读服务条款</XhDialogTrigger>
          <XhDialogContent>
            <XhDialogHeader>
              <XhDialogTitle>服务条款</XhDialogTitle>
              <XhDialogDescription>
                写了 body 那一段，面板自己封顶、正文自己滚，头尾不跟着走。
              </XhDialogDescription>
            </XhDialogHeader>
            <XhDialogBody>
              {clauses.map(c => (
                <p key={c} style={{ margin: "0 0 8px" }}>{c}</p>
              ))}
            </XhDialogBody>
            <XhDialogFooter>
              <XhButton variant="ghost" onClick={() => setOpen(false)}>再看看</XhButton>
              <XhButton variant="solid" onClick={() => setOpen(false)}>同意</XhButton>
            </XhDialogFooter>
            <XhDialogCloseTrigger />
          </XhDialogContent>
        </>
      )}
    </XhDialogRoot>
  );
}
```

```html
<xh-dialog id="dialog-scroll">
  <button data-xh-part="trigger">阅读服务条款</button>
  <div data-xh-part="backdrop"></div>
  <div data-xh-part="positioner">
    <div data-xh-part="content">
      <header data-xh-part="header">
        <h2 data-xh-part="title">服务条款</h2>
        <p data-xh-part="description">
          写了 body 那一段，面板自己封顶、正文自己滚，头尾不跟着走。
        </p>
      </header>
      <div data-xh-part="body">
        <p style="margin: 0 0 8px">第 1 条 条款正文</p>
        <p style="margin: 0 0 8px">第 2 条 条款正文</p>
        <p style="margin: 0 0 8px">第 3 条 条款正文</p>
        <p style="margin: 0 0 8px">第 4 条 条款正文</p>
        <p style="margin: 0 0 8px">第 5 条 条款正文</p>
        <p style="margin: 0 0 8px">第 6 条 条款正文</p>
        <p style="margin: 0 0 8px">第 7 条 条款正文</p>
        <p style="margin: 0 0 8px">第 8 条 条款正文</p>
        <p style="margin: 0 0 8px">第 9 条 条款正文</p>
        <p style="margin: 0 0 8px">第 10 条 条款正文</p>
        <p style="margin: 0 0 8px">第 11 条 条款正文</p>
        <p style="margin: 0 0 8px">第 12 条 条款正文</p>
        <p style="margin: 0 0 8px">第 13 条 条款正文</p>
        <p style="margin: 0 0 8px">第 14 条 条款正文</p>
        <p style="margin: 0 0 8px">第 15 条 条款正文</p>
        <p style="margin: 0 0 8px">第 16 条 条款正文</p>
      </div>
      <footer data-xh-part="footer">
        <xh-button variant="ghost">
          <button data-xh-part="root" data-dismiss>再看看</button>
        </xh-button>
        <xh-button variant="solid">
          <button data-xh-part="root" data-dismiss>同意</button>
        </xh-button>
      </footer>
      <button data-xh-part="close-trigger" aria-label="关闭"></button>
    </div>
  </div>
</xh-dialog>

<script type="module">
  // 底部两个按钮把关闭转交给已接线的关闭部件
  const dialog = document.getElementById("dialog-scroll");
  const close = dialog.querySelector('[data-xh-part="close-trigger"]');
  for (const button of dialog.querySelectorAll("[data-dismiss]")) {
    button.addEventListener("click", () => close.click());
  }
</script>
```

### 异步确认

提交期间按钮显示加载，Esc 与点击遮罩两条出口一并封闭，落定之后才把 open 写回 false

```vue
<script setup lang="ts">
import {
  XhButton,
  XhButtonIndicator,
  XhButtonLabel,
  XhDialogContent,
  XhDialogDescription,
  XhDialogRoot,
  XhDialogTitle,
  XhDialogTrigger,
} from "@xihan-ui/vue";
import { ref } from "vue";

const open = ref(false);
const submitting = ref(false);
const archived = ref(false);

function submit() {
  submitting.value = true;
  setTimeout(() => {
    submitting.value = false;
    archived.value = true;
    open.value = false;
  }, 1200);
}
</script>

<template>
  <XhDialogRoot
    v-model:open="open"
    :close-on-escape="!submitting"
    :close-on-interact-outside="!submitting"
  >
    <XhDialogTrigger>归档这个项目</XhDialogTrigger>
    <XhDialogContent>
      <XhDialogTitle>归档项目</XhDialogTitle>
      <XhDialogDescription>
        {{ submitting ? "正在归档，先别走开。" : "归档后项目转为只读，随时可以恢复。" }}
      </XhDialogDescription>
      <div style="display: flex; justify-content: flex-end; gap: 8px">
        <XhButton variant="ghost" :disabled="submitting" @click="open = false">
          取消
        </XhButton>
        <XhButton variant="solid" :loading="submitting" @click="submit">
          <XhButtonIndicator />
          <XhButtonLabel>{{ submitting ? "归档中" : "确认归档" }}</XhButtonLabel>
        </XhButton>
      </div>
    </XhDialogContent>
  </XhDialogRoot>
  <span data-demo-output>项目状态：{{ archived ? "已归档" : "未归档" }}</span>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhButton,
  XhButtonIndicator,
  XhButtonLabel,
  XhDialogContent,
  XhDialogDescription,
  XhDialogRoot,
  XhDialogTitle,
  XhDialogTrigger,
} from "@xihan-ui/react";
import { useState } from "react";

export default function Demo(): ReactNode {
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [archived, setArchived] = useState(false);

  function submit(): void {
    setSubmitting(true);
    setTimeout(() => {
      setSubmitting(false);
      setArchived(true);
      setOpen(false);
    }, 1200);
  }

  return (
    <>
      <XhDialogRoot
        open={open}
        onOpenChange={details => setOpen(details.open)}
        closeOnEscape={!submitting}
        closeOnInteractOutside={!submitting}
      >
        <XhDialogTrigger>归档这个项目</XhDialogTrigger>
        <XhDialogContent>
          <XhDialogTitle>归档项目</XhDialogTitle>
          <XhDialogDescription>
            {submitting ? "正在归档，先别走开。" : "归档后项目转为只读，随时可以恢复。"}
          </XhDialogDescription>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px" }}>
            <XhButton variant="ghost" disabled={submitting} onClick={() => setOpen(false)}>
              取消
            </XhButton>
            <XhButton variant="solid" loading={submitting} onClick={submit}>
              <XhButtonIndicator />
              <XhButtonLabel>{submitting ? "归档中" : "确认归档"}</XhButtonLabel>
            </XhButton>
          </div>
        </XhDialogContent>
      </XhDialogRoot>
      <span data-demo-output>{`项目状态：${archived ? "已归档" : "未归档"}`}</span>
    </>
  );
}
```

```html
<xh-dialog id="dialog-async" open="false">
  <button data-xh-part="trigger">归档这个项目</button>
  <div data-xh-part="backdrop"></div>
  <div data-xh-part="positioner">
    <div data-xh-part="content">
      <h2 data-xh-part="title">归档项目</h2>
      <p data-xh-part="description">归档后项目转为只读，随时可以恢复。</p>
      <div style="display: flex; justify-content: flex-end; gap: 8px">
        <xh-button variant="ghost" id="dialog-async-cancel">
          <button data-xh-part="root">取消</button>
        </xh-button>
        <xh-button variant="solid" id="dialog-async-submit">
          <button data-xh-part="root">
            <span data-xh-part="indicator"></span>
            <span data-xh-part="label">确认归档</span>
          </button>
        </xh-button>
      </div>
    </div>
  </div>
</xh-dialog>
<span data-demo-output>项目状态：<span id="dialog-async-state">未归档</span></span>

<script type="module">
  const dialog = document.getElementById("dialog-async");
  // 标题与描述的 id 由元素改写成 aria 引用的目标，取节点只能按角色查
  const text = dialog.querySelector('[data-xh-part="description"]');
  const cancel = document.getElementById("dialog-async-cancel");
  const submit = document.getElementById("dialog-async-submit");
  const label = submit.querySelector('[data-xh-part="label"]');
  const state = document.getElementById("dialog-async-state");

  let submitting = false;

  // 提交态一并写进正文与两颗按钮
  function render() {
    text.textContent = submitting
      ? "正在归档，先别走开。"
      : "归档后项目转为只读，随时可以恢复。";
    cancel.disabled = submitting;
    submit.loading = submitting;
    label.textContent = submitting ? "归档中" : "确认归档";
  }

  // open 握在宿主这一侧：提交期间 Esc 与点遮罩照常发意图，不写回就关不掉
  dialog.addEventListener("open-change", (event) => {
    if (submitting) return;
    dialog.open = event.detail.open;
  });

  cancel.addEventListener("click", () => {
    dialog.open = false;
  });

  submit.addEventListener("click", () => {
    submitting = true;
    render();
    setTimeout(() => {
      submitting = false;
      render();
      state.textContent = "已归档";
      dialog.open = false;
    }, 1200);
  });

  render();
</script>
```

### 可拖动

draggable 让标题栏成为拖动区，面板始终夹在视口内；标题栏里的拖动把手让键盘也能挪：方向键挪一步，Enter 回到居中

```vue
<script setup lang="ts">
import {
  XhButton,
  XhDialogCloseTrigger,
  XhDialogContent,
  XhDialogDescription,
  XhDialogDragTrigger,
  XhDialogHeader,
  XhDialogRoot,
  XhDialogTitle,
  XhDialogTrigger,
} from "@xihan-ui/vue";
</script>

<template>
  <XhDialogRoot v-slot="{ setOpen }" draggable :translations="{ close: '关闭', dragTrigger: '移动对话框' }">
    <XhDialogTrigger>打开可拖动的对话框</XhDialogTrigger>
    <XhDialogContent>
      <XhDialogHeader>
        <XhDialogDragTrigger />
        <XhDialogTitle>拖住标题栏挪窗口</XhDialogTitle>
        <XhDialogDescription>每次打开都从正中开始；拖出视口的那一截会被夹回来。</XhDialogDescription>
      </XhDialogHeader>
      <div style="display: flex; justify-content: flex-end">
        <XhButton variant="solid" @click="setOpen(false)">关闭</XhButton>
      </div>
      <XhDialogCloseTrigger />
    </XhDialogContent>
  </XhDialogRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhButton,
  XhDialogCloseTrigger,
  XhDialogContent,
  XhDialogDescription,
  XhDialogDragTrigger,
  XhDialogHeader,
  XhDialogRoot,
  XhDialogTitle,
  XhDialogTrigger,
} from "@xihan-ui/react";

export default function Demo(): ReactNode {
  return (
    <XhDialogRoot draggable translations={{ close: "关闭", dragTrigger: "移动对话框" }}>
      {({ setOpen }) => (
        <>
          <XhDialogTrigger>打开可拖动的对话框</XhDialogTrigger>
          <XhDialogContent>
            <XhDialogHeader>
              <XhDialogDragTrigger />
              <XhDialogTitle>拖住标题栏挪窗口</XhDialogTitle>
              <XhDialogDescription>每次打开都从正中开始；拖出视口的那一截会被夹回来。</XhDialogDescription>
            </XhDialogHeader>
            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <XhButton variant="solid" onClick={() => setOpen(false)}>关闭</XhButton>
            </div>
            <XhDialogCloseTrigger />
          </XhDialogContent>
        </>
      )}
    </XhDialogRoot>
  );
}
```

```html
<xh-dialog id="dialog-draggable" panel-draggable>
  <button data-xh-part="trigger">打开可拖动的对话框</button>
  <div data-xh-part="backdrop"></div>
  <div data-xh-part="positioner">
    <div data-xh-part="content">
      <header data-xh-part="header">
        <button data-xh-part="drag-trigger"></button>
        <h2 data-xh-part="title">拖住标题栏挪窗口</h2>
        <p data-xh-part="description">每次打开都从正中开始；拖出视口的那一截会被夹回来。</p>
      </header>
      <div style="display: flex; justify-content: flex-end">
        <xh-button variant="solid">
          <button data-xh-part="root" data-dismiss>关闭</button>
        </xh-button>
      </div>
      <button data-xh-part="close-trigger"></button>
    </div>
  </div>
</xh-dialog>

<script type="module">
  // 文案是对象，只能走 property；页脚按钮借关闭钮收起
  const dialog = document.getElementById("dialog-draggable");
  dialog.translations = { close: "关闭", dragTrigger: "移动对话框" };
  const close = dialog.querySelector('[data-xh-part="close-trigger"]');
  for (const button of dialog.querySelectorAll("[data-dismiss]")) {
    button.addEventListener("click", () => close.click());
  }
</script>
```

### 命令式服务

createDialogService 的 confirm 与单按钮预设：一行调用弹出，onOk 返回 Promise 时确认按钮自动 pending 并阻止关闭；多次调用排队依次弹出

```vue
<script setup lang="ts">
import type { DialogService } from "@xihan-ui/vue";
import { createDialogService, XhButton } from "@xihan-ui/vue";
import { onBeforeUnmount, ref } from "vue";

let modal: DialogService | undefined;
function use(): DialogService {
  modal ??= createDialogService();
  return modal;
}
onBeforeUnmount(() => modal?.dispose());

const lastAnswer = ref("（还没问过）");

async function remove(): Promise<void> {
  const ok = await use().confirm({
    title: "删除工作区",
    content: "删除后 30 天内还能恢复。",
    tone: "danger",
    okText: "删除",
    onOk: () => new Promise(r => setTimeout(r, 900)),
  });
  lastAnswer.value = ok ? "已删除" : "取消了";
}
</script>

<template>
  <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 8px">
    <XhButton variant="solid" tone="danger" @click="remove()">删除工作区</XhButton>
    <XhButton
      variant="outline"
      @click="use().error({ title: '同步失败', content: '稍后重试。' })"
    >
      error 告知框
    </XhButton>
  </div>
  <span data-demo-output>上次答复：{{ lastAnswer }}</span>
</template>
```

```tsx
import type { DialogService } from "@xihan-ui/react";
import type { ReactNode } from "react";
import { createDialogService, XhButton } from "@xihan-ui/react";
import { useEffect, useRef, useState } from "react";

export default function Demo(): ReactNode {
  const modal = useRef<DialogService>(undefined);
  function use(): DialogService {
    modal.current ??= createDialogService();
    return modal.current;
  }
  useEffect(() => () => modal.current?.dispose(), []);

  const [lastAnswer, setLastAnswer] = useState("（还没问过）");

  async function remove(): Promise<void> {
    const ok = await use().confirm({
      title: "删除工作区",
      content: "删除后 30 天内还能恢复。",
      tone: "danger",
      okText: "删除",
      onOk: () => new Promise(r => setTimeout(r, 900)),
    });
    setLastAnswer(ok ? "已删除" : "取消了");
  }

  return (
    <>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px" }}>
        <XhButton variant="solid" tone="danger" onClick={() => remove()}>删除工作区</XhButton>
        <XhButton
          variant="outline"
          onClick={() => use().error({ title: "同步失败", content: "稍后重试。" })}
        >
          error 告知框
        </XhButton>
      </div>
      <span data-demo-output>{`上次答复：${lastAnswer}`}</span>
    </>
  );
}
```

```html
<div style="display: flex; flex-wrap: wrap; align-items: center; gap: 8px">
  <xh-button id="dialog-service-remove" variant="solid" tone="danger">
    <button data-xh-part="root">删除工作区</button>
  </xh-button>
  <xh-button id="dialog-service-error" variant="outline">
    <button data-xh-part="root">error 告知框</button>
  </xh-button>
</div>
<span id="dialog-service-answer" data-demo-output>上次答复：（还没问过）</span>

<script type="module">
  import { createDialogService } from "@xihan-ui/web-components/services";

  // 服务自带宿主，建一次，句柄在模块作用域随处可调
  const modal = createDialogService();
  const answer = document.getElementById("dialog-service-answer");

  document.getElementById("dialog-service-remove").addEventListener("click", async () => {
    const ok = await modal.confirm({
      title: "删除工作区",
      content: "删除后 30 天内还能恢复。",
      tone: "danger",
      okText: "删除",
      onOk: () => new Promise(resolve => setTimeout(resolve, 900)),
    });
    answer.textContent = `上次答复：${ok ? "已删除" : "取消了"}`;
  });
  document.getElementById("dialog-service-error").addEventListener("click", () => {
    void modal.error({ title: "同步失败", content: "稍后重试。" });
  });
</script>
```

### 手写部件

不传 open 即为非受控；Esc 或点击遮罩关闭，关闭后焦点回到触发按钮

```vue
<script setup lang="ts">
import {
  XhButton,
  XhDialogCloseTrigger,
  XhDialogContent,
  XhDialogDescription,
  XhDialogRoot,
  XhDialogTitle,
  XhDialogTrigger,
} from "@xihan-ui/vue";
</script>

<template>
  <XhDialogRoot v-slot="{ setOpen }" :translations="{ close: '关闭' }">
    <XhDialogTrigger>打开对话框</XhDialogTrigger>
    <XhDialogContent>
      <XhDialogTitle>确认发布</XhDialogTitle>
      <XhDialogDescription>
        发布后这篇文档对所有人可见，之后仍可撤回。
      </XhDialogDescription>
      <div style="display: flex; justify-content: flex-end; gap: 8px">
        <XhButton variant="ghost" @click="setOpen(false)">取消</XhButton>
        <XhButton variant="solid" @click="setOpen(false)">发布</XhButton>
      </div>
      <XhDialogCloseTrigger />
    </XhDialogContent>
  </XhDialogRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhButton,
  XhDialogCloseTrigger,
  XhDialogContent,
  XhDialogDescription,
  XhDialogRoot,
  XhDialogTitle,
  XhDialogTrigger,
} from "@xihan-ui/react";

export default function Demo(): ReactNode {
  return (
    // 带载荷的默认插槽写成函数式 children，setOpen 从载荷里取
    <XhDialogRoot translations={{ close: "关闭" }}>
      {({ setOpen }) => (
        <>
          <XhDialogTrigger>打开对话框</XhDialogTrigger>
          <XhDialogContent>
            <XhDialogTitle>确认发布</XhDialogTitle>
            <XhDialogDescription>
              发布后这篇文档对所有人可见，之后仍可撤回。
            </XhDialogDescription>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px" }}>
              <XhButton variant="ghost" onClick={() => setOpen(false)}>取消</XhButton>
              <XhButton variant="solid" onClick={() => setOpen(false)}>发布</XhButton>
            </div>
            <XhDialogCloseTrigger />
          </XhDialogContent>
        </>
      )}
    </XhDialogRoot>
  );
}
```

```html
<xh-dialog id="dialog-basic">
  <button data-xh-part="trigger">打开对话框</button>
  <div data-xh-part="backdrop"></div>
  <div data-xh-part="positioner">
    <div data-xh-part="content">
      <h2 data-xh-part="title">确认发布</h2>
      <p data-xh-part="description">
        发布后这篇文档对所有人可见，之后仍可撤回。
      </p>
      <div style="display: flex; justify-content: flex-end; gap: 8px">
        <xh-button variant="ghost">
          <button data-xh-part="root" data-dismiss>取消</button>
        </xh-button>
        <xh-button variant="solid">
          <button data-xh-part="root" data-dismiss>发布</button>
        </xh-button>
      </div>
      <button data-xh-part="close-trigger" aria-label="关闭"></button>
    </div>
  </div>
</xh-dialog>

<script type="module">
  // 底部两个按钮把关闭转交给已接线的关闭部件
  const dialog = document.getElementById("dialog-basic");
  const close = dialog.querySelector('[data-xh-part="close-trigger"]');
  for (const button of dialog.querySelectorAll("[data-dismiss]")) {
    button.addEventListener("click", () => close.click());
  }
</script>
```

### 全屏

fullscreen 让面板铺满视口：头尾定在原处，正文吃掉剩下的高度；内容多到值得占满一屏时用，比如编辑一份长表单

```vue
<script setup lang="ts">
import {
  XhButton,
  XhDialogBody,
  XhDialogCloseTrigger,
  XhDialogContent,
  XhDialogFooter,
  XhDialogHeader,
  XhDialogRoot,
  XhDialogTitle,
  XhDialogTrigger,
} from "@xihan-ui/vue";
</script>

<template>
  <XhDialogRoot v-slot="{ setOpen }" fullscreen :translations="{ close: '关闭' }">
    <XhDialogTrigger>全屏编辑</XhDialogTrigger>
    <XhDialogContent>
      <XhDialogHeader>
        <XhDialogTitle>编辑季度报表</XhDialogTitle>
      </XhDialogHeader>
      <XhDialogBody>
        <p>正文占满头尾之间的全部高度，内容超出时在这一段里滚动。</p>
      </XhDialogBody>
      <XhDialogFooter>
        <XhButton @click="setOpen(false)">取消</XhButton>
        <XhButton variant="solid" @click="setOpen(false)">保存</XhButton>
      </XhDialogFooter>
      <XhDialogCloseTrigger />
    </XhDialogContent>
  </XhDialogRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhButton,
  XhDialogBody,
  XhDialogCloseTrigger,
  XhDialogContent,
  XhDialogFooter,
  XhDialogHeader,
  XhDialogRoot,
  XhDialogTitle,
  XhDialogTrigger,
} from "@xihan-ui/react";

export default function Demo(): ReactNode {
  return (
    <XhDialogRoot fullscreen translations={{ close: "关闭" }}>
      {({ setOpen }) => (
        <>
          <XhDialogTrigger>全屏编辑</XhDialogTrigger>
          <XhDialogContent>
            <XhDialogHeader>
              <XhDialogTitle>编辑季度报表</XhDialogTitle>
            </XhDialogHeader>
            <XhDialogBody>
              <p>正文占满头尾之间的全部高度，内容超出时在这一段里滚动。</p>
            </XhDialogBody>
            <XhDialogFooter>
              <XhButton onClick={() => setOpen(false)}>取消</XhButton>
              <XhButton variant="solid" onClick={() => setOpen(false)}>保存</XhButton>
            </XhDialogFooter>
            <XhDialogCloseTrigger />
          </XhDialogContent>
        </>
      )}
    </XhDialogRoot>
  );
}
```

```html
<xh-dialog id="dialog-fullscreen" fullscreen>
  <button data-xh-part="trigger">全屏编辑</button>
  <div data-xh-part="backdrop"></div>
  <!-- 面板靠定位层拉满，全屏时这一层不能省 -->
  <div data-xh-part="positioner">
    <div data-xh-part="content">
      <div data-xh-part="header">
        <h2 data-xh-part="title">编辑季度报表</h2>
      </div>
      <div data-xh-part="body">
        <p>正文占满头尾之间的全部高度，内容超出时在这一段里滚动。</p>
      </div>
      <div data-xh-part="footer">
        <xh-button>
          <button data-xh-part="root" data-dismiss>取消</button>
        </xh-button>
        <xh-button variant="solid">
          <button data-xh-part="root" data-dismiss>保存</button>
        </xh-button>
      </div>
      <button data-xh-part="close-trigger" aria-label="关闭"></button>
    </div>
  </div>
</xh-dialog>

<script type="module">
  // 页脚的两颗按钮把关闭转交给关闭部件
  const dialog = document.getElementById("dialog-fullscreen");
  const close = dialog.querySelector('[data-xh-part="close-trigger"]');
  for (const button of dialog.querySelectorAll("[data-dismiss]"))
    button.addEventListener("click", () => close.click());
</script>
```

## 设计指引

### 何时使用

- 需要用户做出决定且不能忽略（确认删除、填写必要信息）。
- 一段独立的子任务，完成后回到原处。

### 何时不用

- 只提示一条结果时，使用[通知](./notification)的轻提示预设。
- 内容是页面主流程的一部分时，直接展开在页面内。
- 内容很长或是完整表单时，使用[抽屉](./drawer)或单独页面。

### 相近组件

- [抽屉](./drawer)：同样缺省模态、同样是 `dialog` / `alertdialog`，但从屏幕的一边滑出，`resizable` 时能拖动改厚度，`contained` 时挂在局部容器里，而对话框居中浮起，可以拖动、可以全屏；内容较长（完整表单、详情），又要留在当前上下文里时选它。
- [弹出确认](./popconfirm)：贴在触发器旁的非模态气泡，不陷焦点、不锁滚动，只有标题、说明与确定、取消两颗钮，`onConfirm` 返回 thenable 即挂起等待，而对话框居中、缺省模态，正文可以放完整说明；影响有限、触发器就在近处的操作只需就近确认一句时选它。
- [浮动面板](./floating-panel)：非模态，不夺取焦点，能移动、改尺寸、收拢与铺满，层外交互也不收起，位置与尺寸经回调可以保存，而对话框缺省模态，不能改尺寸，也不能收拢；面板要长时间开着、一边看页面一边操作时选它。

### 特性

- `modal` 决定是否锁住下层：非模态不创建遮罩，页面仍可点击、聚焦和滚动；展开期间切换会同步更新这些约束。
- `role` 写成 `alertdialog` 时点外面不关。Web Components 侧的属性是 `dialog-role`：`role` 是 HTML 全局属性，写在宿主上宿主本身就成了对话框，连同里面的触发钮。
- `closeOnEscape` 与 `closeOnInteractOutside` 分别管 Escape 与点外面能否关闭。
- 内容区可以内部滚动。Body 是模态滚动面：滚到头不带动页面，内容高度变化时保留稳定的滚动条空道。
- `draggable` 让面板可以挪走：落在标题栏里的按钮、链接与表单控件照常点。键盘经 `drag-trigger` 挪：它是一块透明的把手，放在 header 里时铺满标题栏。拖动位移与进出场的平移、缩放叠加，拖过的面板从拖到的位置退场。Web Components 侧的属性是 `panel-draggable`：`draggable` 是 HTML 全局属性，写在宿主上会把它变成原生拖放源。
- `fullscreen` 下分了 header / body / footer 三段时头尾定在原处、正文吃掉剩下的高度。面板靠 `positioner` 拉满：Vue / React 的 Content 自带这一层，Web Components 要写 `positioner` 部件。
- 面板是实体面：1px 描边、不透明底、lg 档投影，圆角 10px，不叠渐变与顶光。分三段时头部是一条 48px 的带（紧凑档 44px），横向内衬 20px；正文纵 24 横 20，尾段纵 16 横 20；头下、尾上各一条贴边的 1px 内部分隔线。不分三段时标题行同样落在顶上那条 48px 带的中线上。触发器是中性描边的文字钮，关闭钮是无底（ghost）的图标钮，与[按钮](./button)同一套悬停与按下换底，触屏按住期间也投影 `data-pressed`。关闭钮的叉 12px，距右 16px、落在头部带的中线上。标题取页面级面板标题档（heading-3）、正文色，说明文字为 13px 说明档。
- 关闭时内容立即失活并退出可访问树，内容与遮罩的退场动画全部完成后再释放模态资源，并发出 `onExitComplete` / `exit-complete`。重开撤销旧退出。
- `unmountOnExit` 为 false 时，收起由定位层的内联 `display: none` 隐藏、遮罩不留。Web Components 的作者节点一向常驻；写进 content 里一个 `<template>` 的内容按同一规则挂卸：第一次打开克隆，缺省退场播完撤走，`unmount-on-exit="false"` 时克隆一次之后常驻。
- 确定钮可以挂起异步动作（React 经 `onConfirm`，Web Components 经 `confirmAction`）：挂起期间 Escape 与点外面关不掉，关闭钮随时收得起，挂起中的确认随之作废。手写部件时 `XhDialogConfirmTrigger` / `XhDialogCancelTrigger` 是同一对按钮，组合写法照旧。
- 另有命令式服务，业务代码一次调用即可弹出。服务与声明式组件共用 `Header / Body / Footer` 三段：标题和徽记在 Header，字符串、函数正文及取值表单在 Body，操作按钮在 Footer。长内容只滚动 Body，头尾保留在面板内。徽记只显示图标、颜色随语气，不垫圆底。
- 命令式服务的 `onOk` 返回 `false` 只阻止关闭；同步抛错或 Promise 拒绝会保持对话框打开，设置独立 `service.actionError` 并触发 `onActionError({ cause })`。`cause` 保留原始异常，不直接转成用户提示。
- 失败提示与确定 / 取消钮缺省取语言包里 `translations.dialog` 的 `actionError` / `ok` / `cancel`（服务 `config` 里的语言包，自定义元素侧取宿主所在处的全局配置），个别服务用 `actionErrorText` / `okText` / `cancelText` 覆盖：Vue 支持字符串/ref/getter，React 支持字符串/getter，Web Components 使用字符串，与各端按钮文案合同一致；提示位于 Body 的 `role=alert` 实时区。重试先清理旧异常，关闭或切换请求后旧 Promise 不再写回。
- 服务宿主或函数正文渲染失败会拒绝所属请求，`onActionError` 通知自身失败也会拒绝所属请求；业务需要处理返回 Promise 的拒绝。显式 `target` 必须是当前文档中已经连接的元素，无法展示时不会解析为取消或永久等待。

### 组合

- 内容区放[滚动区域](./scroll-area)；按钮行使用[按钮组](./button-group)；轻量确认场景改用[弹出确认](./popconfirm)。

### 最佳实践

- 标题说明本次要做什么，不写“提示”。
- 确认按钮的文字写具体动作（“删除”），不写“确定”。
- 破坏性操作使用危险语气，并让取消成为默认焦点。

### 反模式

- 在对话框内再打开对话框。
- 内部有未保存的输入却允许点击外部关闭。

## API 参考

### 产物

| 层 | 值 |
| --- | --- |
| 自定义元素 | `<xh-dialog>` |
| Vue / React 组件 | `XhDialogBody` `XhDialogCancelTrigger` `XhDialogCloseTrigger` `XhDialogConfirmTrigger` `XhDialogContent` `XhDialogDescription` `XhDialogDragTrigger` `XhDialogFooter` `XhDialogHeader` `XhDialogIndicator` `XhDialogRoot` `XhDialogTitle` `XhDialogTrigger` |
| Vue 组合式函数 | `useDialog` |
| 状态机 | `dialogMachine` |
| 皮肤 | `@xihan-ui/styles/dialog.css` |

### Props

| 属性 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `open` | `boolean` |  |  |
| `defaultOpen` | `boolean` |  |  |
| `modal` | `boolean` |  |  |
| `role` | `'dialog' \| 'alertdialog'` |  |  |
| `closeOnEscape` | `boolean` |  |  |
| `closeOnInteractOutside` | `boolean` |  |  |
| `restoreFocus` | `boolean` |  |  |
| `initialFocus` | `string` |  | 展开后先聚焦到 content 内匹配该选择器的元素；选择器不匹配时回退为默认聚焦顺序。 |
| `size` | `Size` |  | 尺寸：sm / md / lg。只影响 content 的最大宽度，写在 content 上（本组件没有 root 部件）。 |
| `fullscreen` | `boolean` |  | 全屏：面板铺满视口——定位层只留安全区那一段内衬，面板撑满它；贴住视口的边不取圆角、不画描边与投影， 进退场取全屏面的淡变。宽度档 size 与拖动 draggable 在这一档不生效。写在 positioner 与 content 上。默认 false。 |
| `variant` | `OverlayBackdropVariant` |  | 遮罩形态：opaque / blur / transparent。写在 backdrop 上，只影响该层的底色与模糊。 |
| `draggable` | `boolean` |  | 可拖动：指针按住标题栏（header，没有 header 时是 title）或 drag-trigger 把面板挪走， 键盘在 drag-trigger 上用方向键挪；面板始终夹在视口内。默认 false。每次打开都从居中落点起。 |
| `unmountOnExit` | `boolean` |  | 收起动画播完后卸载内容，默认 true。内容总是第一次打开才挂载；设为 false 时此后收起只隐藏、不卸载， 再打开不重挂：内容里的组件状态、输入与滚动位置都留着，重开也不再付一遍挂载开销。 适合反复开合、内容又重（设置面板、长表单）的浮层。 |
| `parts` | `TitleDescriptionParts` |  | 作者实际渲染了哪些部件，由适配器统计；省略即按都在场处理（服务端直出与挂载前）。 title 不在场时 content 不写 aria-labelledby，名字由作者在 content 上写 aria-label； description 不在场、或渲染了但读不出一句话（判断同 `hasNamingContent`）时不写 aria-describedby。 |
| `translations` | `Partial<DialogTranslations>` |  |  |
| `onOpenChange` | `(details: DialogOpenChangeDetails) => void` |  | open 变化意图回调；受控时是唯一出口，非受控时随内部转移一并通知。 |
| `onExitComplete` | `() => void` |  | 退出动画结束或取消，且本层资源全部释放后通知；卸载和重新打开不通知。 |

### 事件

自定义元素将载荷放在 `detail`；Vue 使用同名 emit；React 用 `on` 加驼峰事件名的回调（如 `open-change` 对应 `onOpenChange`），参数即载荷。

| 事件 | 载荷 | 说明 |
| --- | --- | --- |
| `open-change` | `DialogOpenChangeDetails` | open 状态变化；detail 为 `{ open: boolean }` |
| `confirm` | — | 点了确定钮；随后收起。异步门经 confirmAction 属性：事件拿不到监听函数的返回值， 给元素赋 `confirmAction = () =&gt; thenable` 即挂起确认门，confirm 事件照发只作通知 |
| `confirm-error` | `DialogConfirmErrorDetails` | 确认动作同步抛出或 thenable 拒绝；detail 为 `{ cause }`，保留原始原因 |
| `cancel-press` | — | 点了取消钮；随后收起。Escape、层外交互与关闭钮只发 open-change |
| `exit-complete` | — | 退出完成且本层资源已释放 |

### 插槽

仅列出带载荷的插槽。

| Vue 组件 | 插槽 | 载荷 | 说明 |
| --- | --- | --- | --- |
| `XhDialogRoot` | `default` | `DialogRootSlotProps` |  |
| `XhDialogRoot` | `trigger` | — | 触发按钮的内容，压过 trigger-text。 |
| `XhDialogRoot` | `title` | — | 标题，压过 title。 |
| `XhDialogRoot` | `description` | — | 说明，压过 description。 |
| `XhDialogRoot` | `body` | — | 正文：面板里唯一会滚动的段。 |
| `XhDialogRoot` | `footer` | — | 整段页脚：写了它，取消与确定两颗钮不再代铺。 |

### React 适配器 props

只列各组件自己声明的那些：继承自 `ComponentPropsWithRef` 的 DOM 属性不在其中，根组件上与上面 Props 表同名的也不重复列。Vue 的对应物是上面的插槽表。

| React 组件 | 属性 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `XhDialogContent` | `container` | `() => Element \| null` |  | 浮层挂载的容器；未提供时按全局配置，再未提供时挂载到 body。 |
| `XhDialogRoot` | `trigger` | `ReactNode` |  | 触发按钮的内容。不给时不铺触发器，开合交给受控的 open。 |
| `XhDialogRoot` | `title` | `ReactNode` |  | 标题。 |
| `XhDialogRoot` | `description` | `ReactNode` |  | 标题下的说明。 |
| `XhDialogRoot` | `body` | `ReactNode` |  | 正文：面板里唯一会滚动的段。 |
| `XhDialogRoot` | `footer` | `ReactNode` |  | 整段页脚：给了它，取消与确定两颗钮不再代铺。 |
| `XhDialogRoot` | `actions` | `DialogStructureActions` |  | 页脚铺哪几颗钮：confirm（取消 + 确定，缺省）、alert（只有确定）、none。 |
| `XhDialogRoot` | `confirmText` | `string` |  | 确定钮的文字，缺省取语言包。 |
| `XhDialogRoot` | `cancelText` | `string` |  | 取消钮的文字，缺省取语言包。 |
| `XhDialogRoot` | `onConfirm` | `DialogActionIntents['onConfirm']` |  | 点了确定钮。返回 thenable 即挂起：面板等它兑现才收起、确定钮转圈， 拒绝则保持打开并经 onConfirmError 报告。同步返回照常立即收起。 |
| `XhDialogRoot` | `onConfirmError` | `DialogActionIntents['onConfirmError']` |  | 确认回调同步抛出或 thenable 拒绝；details.cause 是原始原因。 |
| `XhDialogRoot` | `onCancelPress` | `DialogActionIntents['onCancelPress']` |  | 点了取消钮，随后面板收起。Escape、层外交互与关闭钮不发它。 |
| `XhDialogRoot` | `children` | `SlotChildren<DialogRootSlotProps>` |  |  |

### 状态

公开状态写入 `data-state`。

| 部件 | 取值 |
| --- | --- |
| `trigger` | 'open' \| 'closed' |
| `backdrop` | 'open' \| 'closed' |
| `positioner` | 'open' \| 'closed' |
| `content` | 'open' \| 'closed' |

以下名称仅用于内部状态机。

**状态**：`open` · `closed`

**事件**：`OPEN` · `TOGGLE` · `CLOSE` · `CONTROLLED.OPEN` · `CONTROLLED.CLOSE` · `PRESS.START` · `PRESS.END` · `DRAG.START` · `DRAG.NUDGE` · `DRAG.RESET` · `GESTURE.MOVE` · `GESTURE.END`

**判据**：`isOpenControlled` · `canDrag`

### connect API

`getXxxProps()` 返回对应部件的宿主属性。

| 成员 | 类型 | 说明 |
| --- | --- | --- |
| `open` | `boolean` |  |
| `offset` | `DialogOffset` | 当前的拖动位移。 |
| `dragging` | `boolean` | 正在被指针拖动。 |
| `pending` | `boolean` | 异步确认进行中：确认钮转圈、再次点击无效，Escape 与层外交互不收起面板。 |
| `actionError` | `DialogConfirmErrorDetails \| null` | 最近一次确认动作的错误；新确认或取消时清空。 |
| `setOpen` | `(next: boolean) => void` | 确认异步挂起期间，收起只能经取消钮或关闭钮：程序与触发器的 setOpen(false) 无效。 |
| `confirm` | `() => void` | 发出确认意图，确认落定后收起；异步确认挂起期间再次调用无效。 |
| `cancel` | `() => void` | 发出取消意图并收起；挂起中的确认作废。 |
| `getTriggerProps` | `() => T['button']` |  |
| `getBackdropProps` | `() => T['element']` |  |
| `getPositionerProps` | `() => T['element']` |  |
| `getContentProps` | `() => T['element']` |  |
| `getHeaderProps` | `() => T['element']` |  |
| `getDragTriggerProps` | `() => T['button']` | 拖动把手：键盘挪动面板的入口；放在 header 里时铺满标题栏。 |
| `getIndicatorProps` | `() => T['element']` |  |
| `getTitleProps` | `() => T['element']` |  |
| `getDescriptionProps` | `() => T['element']` |  |
| `getBodyProps` | `() => T['element']` |  |
| `getFooterProps` | `() => T['element']` |  |
| `getConfirmTriggerProps` | `() => T['button']` | 确认钮：页脚的主动作，solid；异步确认挂起时转圈。 |
| `getCancelTriggerProps` | `() => T['button']` | 取消钮：页脚的次要出口，outline。 |
| `getCloseTriggerProps` | `() => T['button']` |  |
| `isContentMounted` | `(present: boolean) => boolean` | 浮层此刻该不该挂载。`present` 是适配器的退场闸门：打开中或收起动画还没播完为真。 没打开过恒为假；unmountOnExit 为 false 时打开过之后恒为真，闸门落下的那段由适配器隐藏而不卸载。 |

## 无障碍

### 交互模式

键盘约定参照 WAI-ARIA APG 的[模态对话框（Modal Dialog）模式](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/#keyboardinteraction)。各部件实际的角色与属性见下方「ARIA」一节。什么是 APG 模式见[无障碍与 WAI-ARIA](../concepts/accessibility)，本库怎么在真实浏览器里核对见[无障碍与键盘规格](../guide/a11y)。

### 键盘

| 按键 | 生效条件 | 行为 |
| --- | --- | --- |
| `Enter` / `Space` | focus in trigger | 打开对话框并把焦点移入 content |
| `Escape` | open | 关闭并把焦点还给 trigger |
| `Tab` | open | 在 content 内向后循环焦点 |
| `Shift+Tab` | open | 在 content 内向前循环焦点 |
| `Enter` / `Space` | held in trigger / close-trigger | 按住期间该按钮投影 data-pressed，与指针 :active 同一副按压面；抬起、失焦或面板收起撤下 |
| `ArrowUp` / `ArrowDown` / `ArrowLeft` / `ArrowRight` | focus in drag-trigger, draggable | 按屏幕方向把面板挪一步（10px），夹在视口内；方向是物理键位，RTL 下不对调 |
| `Shift+ArrowUp` / `Shift+ArrowDown` / `Shift+ArrowLeft` / `Shift+ArrowRight` | focus in drag-trigger, draggable | 按大步长挪（50px） |
| `Enter` / `Space` | focus in drag-trigger, draggable | 把面板送回居中落点 |

### ARIA

以下属性由 `connect` 生成。

| 部件 | 属性 | 值 |
| --- | --- | --- |
| `trigger` | `aria-controls` | `content` 部件的 id |
| `trigger` | `aria-expanded` | 'true' \| 'false' |
| `trigger` | `aria-haspopup` | 'dialog' |
| `backdrop` | `aria-hidden` | 'true' |
| `content` | `aria-describedby` | `description` 部件的 id（条件成立时才出现） |
| `content` | `aria-hidden` | 'true'（条件成立时才出现） |
| `content` | `aria-labelledby` | `title` 部件的 id（条件成立时才出现） |
| `content` | `aria-modal` | 'true' \| 'false' |
| `content` | `role` | 'dialog' \| 'alertdialog' |
| `drag-trigger` | `aria-disabled` | 'false' \| 'true' |
| `drag-trigger` | `aria-label` | translations.dragTrigger |
| `indicator` | `aria-hidden` | 'true' |
| `confirm-trigger` | `aria-busy` | 'true'（条件成立时才出现） |
| `confirm-trigger` | `aria-disabled` | 'true'（条件成立时才出现） |
| `close-trigger` | `aria-label` | translations.close |

- 焦点进入时落在 `initialFocus`；没给时落在内容里第一个可聚焦的控件上，越过关闭钮与拖动把手（除它们之外没有可聚焦的才落在关闭钮上），`alertdialog` 落在内容容器本身。关闭后归还触发器。
- `alertdialog` 让读屏用更强的语气念出内容。

## 样式参考

### 皮肤

`@xihan-ui/styles/dialog.css` 按 `[data-scope="dialog"][data-part="trigger"]` 部件选择器书写，发布产物以挂载类 `.xh-scope-dialog` 代替其中的 data-scope（特异性相同），位于 `xihan.components` 层。覆盖样式使用 `xihan.overrides`，部件选择器照常可用。

`forced-colors: active` 下另有一套规则：颜色交给系统，边框与状态标记改用系统色关键字。

### 数据属性

由 `connect` 生成；条件不成立时不输出无值属性。

| 部件 | 属性 | 值 |
| --- | --- | --- |
| `trigger` | `data-pressed` | ''（条件成立时才出现） |
| `trigger` | `data-state` | 'open' \| 'closed' |
| `trigger` | `data-xh-action-control` | '' |
| `trigger` | `data-xh-action-display` | 'always' |
| `trigger` | `data-xh-action-profile` | 'text' |
| `trigger` | `data-xh-action-size` | 'md' |
| `trigger` | `data-xh-action-variant` | 'outline' |
| `backdrop` | `data-instant` | ''（条件成立时才出现） |
| `backdrop` | `data-state` | 'open' \| 'closed' |
| `backdrop` | `data-variant` | props.variant |
| `positioner` | `data-fullscreen` | ''（条件成立时才出现） |
| `positioner` | `data-positioned` | '' |
| `positioner` | `data-state` | 'open' \| 'closed' |
| `content` | `data-draggable` | ''（条件成立时才出现） |
| `content` | `data-dragging` | ''（条件成立时才出现） |
| `content` | `data-fullscreen` | ''（条件成立时才出现） |
| `content` | `data-instant` | ''（条件成立时才出现） |
| `content` | `data-size` | props.size |
| `content` | `data-state` | 'open' \| 'closed' |
| `header` | `data-draggable` | ''（条件成立时才出现） |
| `drag-trigger` | `data-disabled` | ''（条件成立时才出现） |
| `drag-trigger` | `data-dragging` | ''（条件成立时才出现） |
| `indicator` | `data-xh-glyph` | '' |
| `title` | `data-draggable` | ''（条件成立时才出现） |
| `confirm-trigger` | `data-loading` | ''（条件成立时才出现） |
| `confirm-trigger` | `data-pressed` | ''（条件成立时才出现） |
| `confirm-trigger` | `data-xh-action-control` | '' |
| `confirm-trigger` | `data-xh-action-display` | 'always' |
| `confirm-trigger` | `data-xh-action-profile` | 'text' |
| `confirm-trigger` | `data-xh-action-size` | 'md' |
| `confirm-trigger` | `data-xh-action-variant` | 'solid' |
| `confirm-trigger` | `data-xh-ink-surface` | '' |
| `confirm-trigger` | `data-xh-loading-ring` | 'overlay' |
| `cancel-trigger` | `data-pressed` | ''（条件成立时才出现） |
| `cancel-trigger` | `data-xh-action-control` | '' |
| `cancel-trigger` | `data-xh-action-display` | 'always' |
| `cancel-trigger` | `data-xh-action-profile` | 'text' |
| `cancel-trigger` | `data-xh-action-size` | 'md' |
| `cancel-trigger` | `data-xh-action-variant` | 'outline' |
| `close-trigger` | `data-pressed` | ''（条件成立时才出现） |
| `close-trigger` | `data-xh-action-control` | '' |
| `close-trigger` | `data-xh-action-display` | 'always' |
| `close-trigger` | `data-xh-action-profile` | 'icon' |
| `close-trigger` | `data-xh-action-size` | 'sm' |
| `close-trigger` | `data-xh-action-variant` | 'ghost' |
| `close-trigger` | `data-xh-glyph` | '' |

<!-- xh-component-tokens:start -->
### CSS 变量

本组件公开覆盖槽由独立皮肤的实际消费位生成；默认来源、作用部件和状态均与 CSS 同源。

| 变量 | 部件 | CSS 属性 | 状态 | 默认来源 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `--xh-dialog-backdrop-bg` | `backdrop` | `background` | `default` | `--xh-bg-overlay` | dialog 的 backdrop 部件 background 覆盖槽。 |
| `--xh-dialog-backdrop-blur` | `backdrop` | `-webkit-backdrop-filter`<br>`backdrop-filter` | `variant=blur` | `--xh-overlay-backdrop-blur` | dialog 的 backdrop 部件 -webkit-backdrop-filter、backdrop-filter 覆盖槽。 |
| `--xh-dialog-backdrop-filter` | `backdrop`<br>`content` | `-webkit-backdrop-filter`<br>`backdrop-filter` | `default`<br>`variant=blur` | `--xh-dialog-backdrop-blur`<br>`--xh-material-elevated-backdrop` | dialog 的 backdrop、content 部件 -webkit-backdrop-filter、backdrop-filter 覆盖槽。 |
| `--xh-dialog-backdrop-layer` | `backdrop` | `z-index` | `default` | `--xh-_layer` | dialog 的 backdrop 部件 z-index 覆盖槽。 |
| `--xh-dialog-bg` | `content` | `background` | `default` | `--xh-material-elevated-bg` | dialog 的 content 部件 background 覆盖槽。 |
| `--xh-dialog-body-px` | `body` | `padding-inline` | `default` | `--xh-overlay-sheet-px` | dialog 的 body 部件 padding-inline 覆盖槽。 |
| `--xh-dialog-body-py` | `body` | `padding-block` | `default` | `--xh-overlay-sheet-body-py` | dialog 的 body 部件 padding-block 覆盖槽。 |
| `--xh-dialog-border` | `content` | `border` | `default` | `--xh-material-elevated-border` | dialog 的 content 部件 border 覆盖槽。 |
| `--xh-dialog-close-bg-hover` | `close-trigger` | `background-color` | `disabled`<br>`hover`<br>`loading`<br>`not([data-disabled])`<br>`not([data-loading])` | `--xh-_action-variant-bg-hover` | dialog 的 close-trigger 部件 background-color 覆盖槽。 |
| `--xh-dialog-close-bg-pressed` | `close-trigger` | `background-color` | `disabled`<br>`is(:active, [data-pressed])`<br>`loading`<br>`not([data-disabled])`<br>`not([data-loading])`<br>`pressed` | `--xh-_action-variant-bg-pressed` | dialog 的 close-trigger 部件 background-color 覆盖槽。 |
| `--xh-dialog-close-fg` | `close-trigger` | `color` | `default`<br>`focus-visible` | `--xh-fg-muted` | dialog 的 close-trigger 部件 color 覆盖槽。 |
| `--xh-dialog-close-fg-hover` | `close-trigger` | `color` | `disabled`<br>`focus-visible`<br>`hover`<br>`is(:active, [data-pressed])`<br>`loading`<br>`not([data-disabled])`<br>`not([data-loading])`<br>`pressed` | `--xh-_action-variant-fg-focus-visible`<br>`--xh-_action-variant-fg-hover`<br>`--xh-_action-variant-fg-pressed` | dialog 的 close-trigger 部件 color 覆盖槽。 |
| `--xh-dialog-close-radius` | `close-trigger` | `border-radius` | `default` | `--xh-shape-control` | dialog 的 close-trigger 部件 border-radius 覆盖槽。 |
| `--xh-dialog-close-size` | `close-trigger`<br>`content`<br>`title` | `block-size`<br>`inline-size`<br>`inset-block-start`<br>`padding-inline-end` | `default`<br>`has([data-scope='dialog'][data-part='close-trigger'])`<br>`xh-action-profile=icon` | `--xh-_action-profile-visual-size`<br>`--xh-control-h-sm` | dialog 的 close-trigger、content、title 部件 block-size、inline-size、inset-block-start、padding-inline-end 覆盖槽。 |
| `--xh-dialog-content-backdrop-filter` | `content` | `-webkit-backdrop-filter`<br>`backdrop-filter` | `default` | `--xh-dialog-backdrop-filter` | dialog 的 content 部件 -webkit-backdrop-filter、backdrop-filter 覆盖槽。 |
| `--xh-dialog-description-fg` | `description` | `color` | `default` | `--xh-fg-muted` | dialog 的 description 部件 color 覆盖槽。 |
| `--xh-dialog-description-font-size` | `description` | `font-size` | `default` | `--xh-text-secondary-size` | dialog 的 description 部件 font-size 覆盖槽。 |
| `--xh-dialog-drag-trigger-min-h` | `drag-trigger` | `min-block-size` | `default` | `--xh-space-6` | dialog 的 drag-trigger 部件 min-block-size 覆盖槽。 |
| `--xh-dialog-drag-trigger-radius` | `drag-trigger` | `border-radius` | `default` | `--xh-shape-control` | dialog 的 drag-trigger 部件 border-radius 覆盖槽。 |
| `--xh-dialog-fg` | `content` | `color` | `default` | `--xh-material-elevated-fg` | dialog 的 content 部件 color 覆盖槽。 |
| `--xh-dialog-footer-gap` | `footer` | `gap` | `default` | `--xh-control-gap-md` | dialog 的 footer 部件 gap 覆盖槽。 |
| `--xh-dialog-footer-pt` | `footer` | `padding-block-start` | `default` | `--xh-space-2` | dialog 的 footer 部件 padding-block-start 覆盖槽。 |
| `--xh-dialog-footer-px` | `content`<br>`footer` | `padding-inline` | `has([data-scope='dialog'][data-part='body'])` | `--xh-overlay-sheet-px` | dialog 的 content、footer 部件 padding-inline 覆盖槽。 |
| `--xh-dialog-footer-py` | `content`<br>`footer` | `padding-block` | `has([data-scope='dialog'][data-part='body'])` | `--xh-overlay-sheet-footer-py` | dialog 的 content、footer 部件 padding-block 覆盖槽。 |
| `--xh-dialog-gap` | `content` | `gap` | `default` | `--xh-stack-gap-md` | dialog 的 content 部件 gap 覆盖槽。 |
| `--xh-dialog-header-gap` | `header` | `gap` | `default` | `--xh-stack-gap-sm` | dialog 的 header 部件 gap 覆盖槽。 |
| `--xh-dialog-header-pb` | `content`<br>`header` | `padding-block-end` | `default`<br>`has([data-scope='dialog'][data-part='body'])` | `--xh-_dialog-header-pb`<br>`--xh-space-2` | dialog 的 content、header 部件 padding-block-end 覆盖槽。 |
| `--xh-dialog-header-pt` | `content`<br>`header` | `padding-block-start` | `has([data-scope='dialog'][data-part='body'])` | `--xh-_dialog-header-pt` | dialog 的 content、header 部件 padding-block-start 覆盖槽。 |
| `--xh-dialog-header-px` | `content`<br>`header` | `padding-inline` | `has([data-scope='dialog'][data-part='body'])` | `--xh-overlay-sheet-px` | dialog 的 content、header 部件 padding-inline 覆盖槽。 |
| `--xh-dialog-icon-size` | `close-trigger`<br>`content`<br>`trigger` | `--xh-icon-size` | `default` | `--xh-_action-profile-glyph-size`<br>`--xh-glyph-size-md`<br>`--xh-glyph-size-xs` | dialog 的 close-trigger、content、trigger 部件 --xh-icon-size 覆盖槽。 |
| `--xh-dialog-indicator-bg` | `indicator` | `background` | `default` | `transparent` | dialog 的 indicator 部件 background 覆盖槽。 |
| `--xh-dialog-indicator-fg` | `indicator` | `color` | `default` | `--xh-_tone-fg` | dialog 的 indicator 部件 color 覆盖槽。 |
| `--xh-dialog-indicator-mark-size` | `indicator` | `--xh-icon-size` | `default` | `--xh-dialog-indicator-size` | dialog 的 indicator 部件 --xh-icon-size 覆盖槽。 |
| `--xh-dialog-indicator-radius` | `indicator` | `border-radius` | `default` | `--xh-shape-circle` | dialog 的 indicator 部件 border-radius 覆盖槽。 |
| `--xh-dialog-indicator-size` | `indicator` | `--xh-icon-size`<br>`block-size`<br>`inline-size` | `default` | `--xh-glyph-size-md` | dialog 的 indicator 部件 --xh-icon-size、block-size、inline-size 覆盖槽。 |
| `--xh-dialog-layer` | `positioner` | `z-index` | `default` | `--xh-_layer` | dialog 的 positioner 部件 z-index 覆盖槽。 |
| `--xh-dialog-max-w` | `content` | `max-inline-size` | `default` | `--xh-_dialog-max-w` | dialog 的 content 部件 max-inline-size 覆盖槽。 |
| `--xh-dialog-positioner-p` | `positioner` | `padding-block-end`<br>`padding-block-start`<br>`padding-inline` | `default` | `--xh-space-4` | dialog 的 positioner 部件 padding-block-end、padding-block-start、padding-inline 覆盖槽。 |
| `--xh-dialog-px` | `content` | `padding-inline` | `default` | `--xh-overlay-sheet-px` | dialog 的 content 部件 padding-inline 覆盖槽。 |
| `--xh-dialog-py` | `content` | `padding-block-end`<br>`padding-block-start` | `default` | `--xh-_dialog-header-pt`<br>`--xh-overlay-sheet-body-py` | dialog 的 content 部件 padding-block-end、padding-block-start 覆盖槽。 |
| `--xh-dialog-radius` | `content` | `border-radius` | `default` | `--xh-shape-sheet` | dialog 的 content 部件 border-radius 覆盖槽。 |
| `--xh-dialog-separator` | `content`<br>`footer`<br>`header` | `border-block-end`<br>`border-block-start` | `has([data-scope='dialog'][data-part='body'])`<br>`has([data-scope='dialog'][data-part='footer'])` | `--xh-material-elevated-separator` | dialog 的 content、footer、header 部件 border-block-end、border-block-start 覆盖槽。 |
| `--xh-dialog-shadow` | `content` | `box-shadow` | `default` | `--xh-material-elevated-shadow` | dialog 的 content 部件 box-shadow 覆盖槽。 |
| `--xh-dialog-title-fg` | `title` | `color` | `default` | `--xh-fg-default` | dialog 的 title 部件 color 覆盖槽。 |
| `--xh-dialog-title-font-size` | `title` | `font-size` | `default` | `--xh-text-heading-3-size` | dialog 的 title 部件 font-size 覆盖槽。 |
| `--xh-dialog-title-font-weight` | `title` | `font-weight` | `default` | `--xh-text-heading-3-weight` | dialog 的 title 部件 font-weight 覆盖槽。 |
<!-- xh-component-tokens:end -->

### 动效

动效角色：按压 · 状态 · 出现（面板） · 循环（见[动效规范](../design/motion#角色)）。

共享关键帧 `xh-fade-in` · `xh-fade-out` · `xh-sheet-in` · `xh-sheet-out` 由 `family/motion.css` 提供，皮肤 `@import` 它，单独引入仍成立；状态切换走 `transition`，属性由 `transition-*` 分项给定。时长与缓动读[动效令牌](../guide/motion)，改令牌即改全局节奏。

皮肤之外还有一段：退场由适配器的退场闸门把关，动画播完才真收起。

系统开启减弱动效时由令牌层统一收敛，皮肤不另作判断。

### RTL

皮肤用逻辑属性排布（`inline-start` 一族），`dir="rtl"` 下自动镜像。
