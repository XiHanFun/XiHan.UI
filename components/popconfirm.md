来源：https://ui.docs.xihanfun.com/components/popconfirm

# Popconfirm 弹出确认

贴着触发器的一句确认：比对话框轻，但仍能拦住一次误操作。

<div class="xh-resource-links">
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/engine/headless/src/popconfirm" target="_blank" rel="noreferrer">Headless</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/blob/dev/ui/packages/design/styles/css/popconfirm.css" target="_blank" rel="noreferrer">Styles</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/adapters/vue/src/components/popconfirm" target="_blank" rel="noreferrer">Vue</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/adapters/react/src/components/popconfirm" target="_blank" rel="noreferrer">React</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/blob/dev/ui/packages/adapters/web-components/src/elements/popconfirm.ts" target="_blank" rel="noreferrer">Web Components</a>
</div>

## 用法

点击触发器就地询问，确认与取消都收起浮层；展开时焦点先落在取消上

```vue
<script setup lang="ts">
import {
  XhPopconfirmArrow,
  XhPopconfirmCancelTrigger,
  XhPopconfirmConfirmTrigger,
  XhPopconfirmContent,
  XhPopconfirmDescription,
  XhPopconfirmPositioner,
  XhPopconfirmRoot,
  XhPopconfirmTitle,
  XhPopconfirmTrigger,
} from "@xihan-ui/vue";
import { ref } from "vue";

const answer = ref("还没答复");
</script>

<template>
  <div style="display: flex; align-items: center; gap: 16px">
    <XhPopconfirmRoot @confirm="answer = '已删除'" @cancel-press="answer = '已取消'">
      <XhPopconfirmTrigger>删除这条记录</XhPopconfirmTrigger>
      <XhPopconfirmPositioner>
        <XhPopconfirmContent>
          <XhPopconfirmTitle>删除后不可恢复</XhPopconfirmTitle>
          <XhPopconfirmDescription>
            这条记录连同它的附件一起清掉。
          </XhPopconfirmDescription>
          <XhPopconfirmCancelTrigger>取消</XhPopconfirmCancelTrigger>
          <XhPopconfirmConfirmTrigger>删除</XhPopconfirmConfirmTrigger>
          <XhPopconfirmArrow />
        </XhPopconfirmContent>
      </XhPopconfirmPositioner>
    </XhPopconfirmRoot>
    <span>{{ answer }}</span>
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhPopconfirmArrow,
  XhPopconfirmCancelTrigger,
  XhPopconfirmConfirmTrigger,
  XhPopconfirmContent,
  XhPopconfirmDescription,
  XhPopconfirmPositioner,
  XhPopconfirmRoot,
  XhPopconfirmTitle,
  XhPopconfirmTrigger,
} from "@xihan-ui/react";
import { useState } from "react";

export default function Demo(): ReactNode {
  const [answer, setAnswer] = useState("还没答复");

  return (
    <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
      <XhPopconfirmRoot onConfirm={() => setAnswer("已删除")} onCancelPress={() => setAnswer("已取消")}>
        <XhPopconfirmTrigger>删除这条记录</XhPopconfirmTrigger>
        <XhPopconfirmPositioner>
          <XhPopconfirmContent>
            <XhPopconfirmTitle>删除后不可恢复</XhPopconfirmTitle>
            <XhPopconfirmDescription>
              这条记录连同它的附件一起清掉。
            </XhPopconfirmDescription>
            <XhPopconfirmCancelTrigger>取消</XhPopconfirmCancelTrigger>
            <XhPopconfirmConfirmTrigger>删除</XhPopconfirmConfirmTrigger>
            <XhPopconfirmArrow />
          </XhPopconfirmContent>
        </XhPopconfirmPositioner>
      </XhPopconfirmRoot>
      <span>{answer}</span>
    </div>
  );
}
```

```html
<div style="display: flex; align-items: center; gap: 16px">
  <xh-popconfirm id="popconfirm-basic">
    <div data-xh-part="root">
      <button data-xh-part="trigger">删除这条记录</button>
      <div data-xh-part="positioner">
        <div data-xh-part="content">
          <h2 data-xh-part="title">删除后不可恢复</h2>
          <p data-xh-part="description">这条记录连同它的附件一起清掉。</p>
          <button data-xh-part="cancel-trigger">取消</button>
          <button data-xh-part="confirm-trigger">删除</button>
          <div data-xh-part="arrow"></div>
        </div>
      </div>
    </div>
  </xh-popconfirm>
  <span id="popconfirm-basic-answer">还没答复</span>
</div>

<script type="module">
  // 两颗按钮各派一个事件，答复写到旁边
  const host = document.getElementById("popconfirm-basic");
  const answer = document.getElementById("popconfirm-basic-answer");
  host.addEventListener("confirm", () => {
    answer.textContent = "已删除";
  });
  host.addEventListener("cancel-press", () => {
    answer.textContent = "已取消";
  });
</script>
```

## 组件结构

加粗的是必需部件。

`data-scope="popconfirm"`：**`root`** · **`trigger`** · `positioner` · **`content`** · `title` · `description` · **`confirm-trigger`** · **`cancel-trigger`** · `arrow`

**标准结构**：作者不写结构时，Vue、React 与 Web Components 照同一个结构函数铺出部件（Web Components 只写 `root` 时也照铺）。

依次铺触发器、标题、说明、取消与确认两颗钮、箭头。触发器取 `trigger-text`（React 是 `trigger`）或 `trigger` 插槽，标题与说明取 `title`、`description` 或同名插槽，给了才铺；取消钮排在确认钮之前，展开时焦点先落在退路上；两颗钮的文字取 `cancelText` / `confirmText`，缺省取语言包里 `translations.popconfirm` 的 `cancel` / `ok`。Web Components 的标题文字写作 `title-text`，宿主上的全局 `title` 会出浏览器原生提示。

## 示例

### 放置位

placement 是首选位，空间不足时引擎自行避让，实际落点写在 data-placement 上

```vue
<script setup lang="ts">
import {
  XhPopconfirmCancelTrigger,
  XhPopconfirmConfirmTrigger,
  XhPopconfirmContent,
  XhPopconfirmDescription,
  XhPopconfirmPositioner,
  XhPopconfirmRoot,
  XhPopconfirmTrigger,
} from "@xihan-ui/vue";

const placements = ["top", "bottom", "left", "right"] as const;
</script>

<template>
  <div style="display: flex; flex-wrap: wrap; gap: 16px">
    <XhPopconfirmRoot
      v-for="placement in placements"
      :key="placement"
      :placement="placement"
    >
      <XhPopconfirmTrigger>{{ placement }}</XhPopconfirmTrigger>
      <XhPopconfirmPositioner>
        <XhPopconfirmContent>
          <XhPopconfirmDescription>
            要把这条移出列表吗？
          </XhPopconfirmDescription>
          <XhPopconfirmCancelTrigger>再想想</XhPopconfirmCancelTrigger>
          <XhPopconfirmConfirmTrigger>移出</XhPopconfirmConfirmTrigger>
        </XhPopconfirmContent>
      </XhPopconfirmPositioner>
    </XhPopconfirmRoot>
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhPopconfirmCancelTrigger,
  XhPopconfirmConfirmTrigger,
  XhPopconfirmContent,
  XhPopconfirmDescription,
  XhPopconfirmPositioner,
  XhPopconfirmRoot,
  XhPopconfirmTrigger,
} from "@xihan-ui/react";

const placements = ["top", "bottom", "left", "right"] as const;

export default function Demo(): ReactNode {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "16px" }}>
      {placements.map(placement => (
        <XhPopconfirmRoot key={placement} placement={placement}>
          <XhPopconfirmTrigger>{placement}</XhPopconfirmTrigger>
          <XhPopconfirmPositioner>
            <XhPopconfirmContent>
              <XhPopconfirmDescription>
                要把这条移出列表吗？
              </XhPopconfirmDescription>
              <XhPopconfirmCancelTrigger>再想想</XhPopconfirmCancelTrigger>
              <XhPopconfirmConfirmTrigger>移出</XhPopconfirmConfirmTrigger>
            </XhPopconfirmContent>
          </XhPopconfirmPositioner>
        </XhPopconfirmRoot>
      ))}
    </div>
  );
}
```

```html
<div style="display: flex; flex-wrap: wrap; gap: 16px">
  <xh-popconfirm placement="top">
    <div data-xh-part="root">
      <button data-xh-part="trigger">top</button>
      <div data-xh-part="positioner">
        <div data-xh-part="content">
          <p data-xh-part="description">要把这条移出列表吗？</p>
          <button data-xh-part="cancel-trigger">再想想</button>
          <button data-xh-part="confirm-trigger">移出</button>
        </div>
      </div>
    </div>
  </xh-popconfirm>

  <xh-popconfirm placement="bottom">
    <div data-xh-part="root">
      <button data-xh-part="trigger">bottom</button>
      <div data-xh-part="positioner">
        <div data-xh-part="content">
          <p data-xh-part="description">要把这条移出列表吗？</p>
          <button data-xh-part="cancel-trigger">再想想</button>
          <button data-xh-part="confirm-trigger">移出</button>
        </div>
      </div>
    </div>
  </xh-popconfirm>

  <xh-popconfirm placement="left">
    <div data-xh-part="root">
      <button data-xh-part="trigger">left</button>
      <div data-xh-part="positioner">
        <div data-xh-part="content">
          <p data-xh-part="description">要把这条移出列表吗？</p>
          <button data-xh-part="cancel-trigger">再想想</button>
          <button data-xh-part="confirm-trigger">移出</button>
        </div>
      </div>
    </div>
  </xh-popconfirm>

  <xh-popconfirm placement="right">
    <div data-xh-part="root">
      <button data-xh-part="trigger">right</button>
      <div data-xh-part="positioner">
        <div data-xh-part="content">
          <p data-xh-part="description">要把这条移出列表吗？</p>
          <button data-xh-part="cancel-trigger">再想想</button>
          <button data-xh-part="confirm-trigger">移出</button>
        </div>
      </div>
    </div>
  </xh-popconfirm>
</div>
```

### 语气与尺寸

在 content 上写 data-tone，确认按钮随之换色，语气是共享的一层，不是本组件的 prop；size 改变面板的内边距与最大宽度，三个档位落在 content 上

```vue
<script setup lang="ts">
import {
  XhPopconfirmCancelTrigger,
  XhPopconfirmConfirmTrigger,
  XhPopconfirmContent,
  XhPopconfirmDescription,
  XhPopconfirmPositioner,
  XhPopconfirmRoot,
  XhPopconfirmTitle,
  XhPopconfirmTrigger,
} from "@xihan-ui/vue";

const tones = ["brand", "danger", "warning"] as const;
const sizes = ["sm", "md", "lg"] as const;
</script>

<template>
  <div style="display: grid; gap: var(--xh-space-4)">
    <div style="display: flex; flex-wrap: wrap; gap: var(--xh-space-4)">
      <XhPopconfirmRoot v-for="tone in tones" :key="tone" size="sm">
        <XhPopconfirmTrigger>{{ tone }}</XhPopconfirmTrigger>
        <XhPopconfirmPositioner>
          <XhPopconfirmContent :data-tone="tone">
            <XhPopconfirmDescription>确定要执行这一步吗？</XhPopconfirmDescription>
            <XhPopconfirmCancelTrigger>取消</XhPopconfirmCancelTrigger>
            <XhPopconfirmConfirmTrigger>确定</XhPopconfirmConfirmTrigger>
          </XhPopconfirmContent>
        </XhPopconfirmPositioner>
      </XhPopconfirmRoot>
    </div>

    <div style="display: flex; flex-wrap: wrap; gap: var(--xh-space-4)">
      <XhPopconfirmRoot v-for="size in sizes" :key="size" :size="size">
        <XhPopconfirmTrigger>{{ size }}</XhPopconfirmTrigger>
        <XhPopconfirmPositioner>
          <XhPopconfirmContent>
            <XhPopconfirmTitle>停用这个账号</XhPopconfirmTitle>
            <XhPopconfirmDescription>
              停用后该账号无法登录，已建立的会话会在下次刷新时失效。
            </XhPopconfirmDescription>
            <XhPopconfirmCancelTrigger>取消</XhPopconfirmCancelTrigger>
            <XhPopconfirmConfirmTrigger>停用</XhPopconfirmConfirmTrigger>
          </XhPopconfirmContent>
        </XhPopconfirmPositioner>
      </XhPopconfirmRoot>
    </div>
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhPopconfirmCancelTrigger,
  XhPopconfirmConfirmTrigger,
  XhPopconfirmContent,
  XhPopconfirmDescription,
  XhPopconfirmPositioner,
  XhPopconfirmRoot,
  XhPopconfirmTitle,
  XhPopconfirmTrigger,
} from "@xihan-ui/react";

const tones = ["brand", "danger", "warning"] as const;
const sizes = ["sm", "md", "lg"] as const;

export default function Demo(): ReactNode {
  return (
    <div style={{ display: "grid", gap: "var(--xh-space-4)" }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--xh-space-4)" }}>
        {tones.map(tone => (
          <XhPopconfirmRoot key={tone} size="sm">
            <XhPopconfirmTrigger>{tone}</XhPopconfirmTrigger>
            <XhPopconfirmPositioner>
              <XhPopconfirmContent data-tone={tone}>
                <XhPopconfirmDescription>确定要执行这一步吗？</XhPopconfirmDescription>
                <XhPopconfirmCancelTrigger>取消</XhPopconfirmCancelTrigger>
                <XhPopconfirmConfirmTrigger>确定</XhPopconfirmConfirmTrigger>
              </XhPopconfirmContent>
            </XhPopconfirmPositioner>
          </XhPopconfirmRoot>
        ))}
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--xh-space-4)" }}>
        {sizes.map(size => (
          <XhPopconfirmRoot key={size} size={size}>
            <XhPopconfirmTrigger>{size}</XhPopconfirmTrigger>
            <XhPopconfirmPositioner>
              <XhPopconfirmContent>
                <XhPopconfirmTitle>停用这个账号</XhPopconfirmTitle>
                <XhPopconfirmDescription>
                  停用后该账号无法登录，已建立的会话会在下次刷新时失效。
                </XhPopconfirmDescription>
                <XhPopconfirmCancelTrigger>取消</XhPopconfirmCancelTrigger>
                <XhPopconfirmConfirmTrigger>停用</XhPopconfirmConfirmTrigger>
              </XhPopconfirmContent>
            </XhPopconfirmPositioner>
          </XhPopconfirmRoot>
        ))}
      </div>
    </div>
  );
}
```

```html
<div style="display: grid; gap: var(--xh-space-4)">
  <div style="display: flex; flex-wrap: wrap; gap: var(--xh-space-4)">
    <xh-popconfirm size="sm">
      <div data-xh-part="root">
        <button data-xh-part="trigger">brand</button>
        <div data-xh-part="positioner">
          <div data-xh-part="content" data-tone="brand">
            <p data-xh-part="description">确定要执行这一步吗？</p>
            <button data-xh-part="cancel-trigger">取消</button>
            <button data-xh-part="confirm-trigger">确定</button>
          </div>
        </div>
      </div>
    </xh-popconfirm>

    <xh-popconfirm size="sm">
      <div data-xh-part="root">
        <button data-xh-part="trigger">danger</button>
        <div data-xh-part="positioner">
          <div data-xh-part="content" data-tone="danger">
            <p data-xh-part="description">确定要执行这一步吗？</p>
            <button data-xh-part="cancel-trigger">取消</button>
            <button data-xh-part="confirm-trigger">确定</button>
          </div>
        </div>
      </div>
    </xh-popconfirm>

    <xh-popconfirm size="sm">
      <div data-xh-part="root">
        <button data-xh-part="trigger">warning</button>
        <div data-xh-part="positioner">
          <div data-xh-part="content" data-tone="warning">
            <p data-xh-part="description">确定要执行这一步吗？</p>
            <button data-xh-part="cancel-trigger">取消</button>
            <button data-xh-part="confirm-trigger">确定</button>
          </div>
        </div>
      </div>
    </xh-popconfirm>
  </div>

  <div style="display: flex; flex-wrap: wrap; gap: var(--xh-space-4)">
    <xh-popconfirm size="sm">
      <div data-xh-part="root">
        <button data-xh-part="trigger">sm</button>
        <div data-xh-part="positioner">
          <div data-xh-part="content">
            <h2 data-xh-part="title">停用这个账号</h2>
            <p data-xh-part="description">
              停用后该账号无法登录，已建立的会话会在下次刷新时失效。
            </p>
            <button data-xh-part="cancel-trigger">取消</button>
            <button data-xh-part="confirm-trigger">停用</button>
          </div>
        </div>
      </div>
    </xh-popconfirm>

    <xh-popconfirm size="md">
      <div data-xh-part="root">
        <button data-xh-part="trigger">md</button>
        <div data-xh-part="positioner">
          <div data-xh-part="content">
            <h2 data-xh-part="title">停用这个账号</h2>
            <p data-xh-part="description">
              停用后该账号无法登录，已建立的会话会在下次刷新时失效。
            </p>
            <button data-xh-part="cancel-trigger">取消</button>
            <button data-xh-part="confirm-trigger">停用</button>
          </div>
        </div>
      </div>
    </xh-popconfirm>

    <xh-popconfirm size="lg">
      <div data-xh-part="root">
        <button data-xh-part="trigger">lg</button>
        <div data-xh-part="positioner">
          <div data-xh-part="content">
            <h2 data-xh-part="title">停用这个账号</h2>
            <p data-xh-part="description">
              停用后该账号无法登录，已建立的会话会在下次刷新时失效。
            </p>
            <button data-xh-part="cancel-trigger">取消</button>
            <button data-xh-part="confirm-trigger">停用</button>
          </div>
        </div>
      </div>
    </xh-popconfirm>
  </div>
</div>
```

### 异步确认

确认回调返回 Promise 即挂起确认门：浮层等待兑现后再收起、确认按钮显示加载且再次点击无效，拒绝（reject）时保持打开；不必再手动受控拦截收起

```vue
<script setup lang="ts">
import {
  XhPopconfirmCancelTrigger,
  XhPopconfirmConfirmTrigger,
  XhPopconfirmContent,
  XhPopconfirmDescription,
  XhPopconfirmPositioner,
  XhPopconfirmRoot,
  XhPopconfirmTitle,
  XhPopconfirmTrigger,
} from "@xihan-ui/vue";
import { ref } from "vue";

const result = ref("尚未提交");

// 返回 Promise：兑现浮层才收；这里用定时器模拟服务端往返
function onConfirm() {
  result.value = "提交中…";
  return new Promise<void>((resolve) => {
    window.setTimeout(() => {
      result.value = "已提交";
      resolve();
    }, 900);
  });
}
</script>

<template>
  <div style="display: flex; align-items: center; gap: 16px">
    <XhPopconfirmRoot v-slot="{ pending }" :on-confirm="onConfirm">
      <XhPopconfirmTrigger>提交审核</XhPopconfirmTrigger>
      <XhPopconfirmPositioner>
        <XhPopconfirmContent>
          <XhPopconfirmTitle>提交后不能再改</XhPopconfirmTitle>
          <XhPopconfirmDescription>
            这份稿件会立刻进入审核队列。
          </XhPopconfirmDescription>
          <XhPopconfirmCancelTrigger>再看看</XhPopconfirmCancelTrigger>
          <XhPopconfirmConfirmTrigger>
            {{ pending ? "提交中…" : "提交" }}
          </XhPopconfirmConfirmTrigger>
        </XhPopconfirmContent>
      </XhPopconfirmPositioner>
    </XhPopconfirmRoot>
    <span>{{ result }}</span>
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhPopconfirmCancelTrigger,
  XhPopconfirmConfirmTrigger,
  XhPopconfirmContent,
  XhPopconfirmDescription,
  XhPopconfirmPositioner,
  XhPopconfirmRoot,
  XhPopconfirmTitle,
  XhPopconfirmTrigger,
} from "@xihan-ui/react";
import { useState } from "react";

export default function Demo(): ReactNode {
  const [result, setResult] = useState("尚未提交");

  // 返回 Promise：兑现浮层才收；这里用定时器模拟服务端往返
  function onConfirm(): Promise<void> {
    setResult("提交中…");
    return new Promise<void>((resolve) => {
      window.setTimeout(() => {
        setResult("已提交");
        resolve();
      }, 900);
    });
  }

  return (
    <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
      <XhPopconfirmRoot onConfirm={onConfirm}>
        {({ pending }) => (
          <>
            <XhPopconfirmTrigger>提交审核</XhPopconfirmTrigger>
            <XhPopconfirmPositioner>
              <XhPopconfirmContent>
                <XhPopconfirmTitle>提交后不能再改</XhPopconfirmTitle>
                <XhPopconfirmDescription>
                  这份稿件会立刻进入审核队列。
                </XhPopconfirmDescription>
                <XhPopconfirmCancelTrigger>再看看</XhPopconfirmCancelTrigger>
                <XhPopconfirmConfirmTrigger>
                  {pending ? "提交中…" : "提交"}
                </XhPopconfirmConfirmTrigger>
              </XhPopconfirmContent>
            </XhPopconfirmPositioner>
          </>
        )}
      </XhPopconfirmRoot>
      <span>{result}</span>
    </div>
  );
}
```

```html
<div style="display: flex; align-items: center; gap: 16px">
  <xh-popconfirm id="popconfirm-async">
    <div data-xh-part="root">
      <button data-xh-part="trigger">提交审核</button>
      <div data-xh-part="positioner">
        <div data-xh-part="content">
          <h2 data-xh-part="title">提交后不能再改</h2>
          <p data-xh-part="description">这份稿件会立刻进入审核队列。</p>
          <button data-xh-part="cancel-trigger">再看看</button>
          <button data-xh-part="confirm-trigger" id="popconfirm-async-confirm">提交</button>
        </div>
      </div>
    </div>
  </xh-popconfirm>
  <span id="popconfirm-async-result">尚未提交</span>
</div>

<script type="module">
  // 异步门走 confirmAction 属性：事件拿不到监听函数的返回值
  const host = document.getElementById("popconfirm-async");
  const button = document.getElementById("popconfirm-async-confirm");
  const result = document.getElementById("popconfirm-async-result");

  host.confirmAction = () => {
    result.textContent = "提交中…";
    button.textContent = "提交中…";
    return new Promise((resolve) => {
      setTimeout(() => {
        result.textContent = "已提交";
        button.textContent = "提交";
        resolve();
      }, 900);
    });
  };
</script>
```

### props 写法

不写结构时按标准结构铺：触发器、标题、说明与确认文字几个属性写出一个弹出确认；取消钮的文字缺省取语言包

```vue
<script setup lang="ts">
import { XhPopconfirmRoot } from "@xihan-ui/vue";
import { ref } from "vue";

const answer = ref("还没答复");
</script>

<template>
  <XhPopconfirmRoot
    trigger-text="删除这条记录"
    title="删除后不可恢复"
    description="这条记录连同它的附件一起清掉。"
    confirm-text="删除"
    @confirm="answer = '已删除'"
    @cancel-press="answer = '已取消'"
  />
  <span data-demo-output>答复：{{ answer }}</span>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhPopconfirmRoot } from "@xihan-ui/react";
import { useState } from "react";

export default function Demo(): ReactNode {
  const [answer, setAnswer] = useState("还没答复");
  return (
    <>
      <XhPopconfirmRoot
        trigger="删除这条记录"
        title="删除后不可恢复"
        description="这条记录连同它的附件一起清掉。"
        confirmText="删除"
        onConfirm={() => setAnswer("已删除")}
        onCancelPress={() => setAnswer("已取消")}
      />
      <span data-demo-output>{`答复：${answer}`}</span>
    </>
  );
}
```

```html
<xh-popconfirm
  id="popconfirm-props"
  trigger-text="删除这条记录"
  title-text="删除后不可恢复"
  description="这条记录连同它的附件一起清掉。"
  confirm-text="删除"
></xh-popconfirm>
<span data-demo-output>答复：<span id="popconfirm-props-answer">还没答复</span></span>

<script type="module">
  // 两颗按钮各派一个事件，答复写进输出栏
  const host = document.getElementById("popconfirm-props");
  const answer = document.getElementById("popconfirm-props-answer");
  host.addEventListener("confirm", () => {
    answer.textContent = "已删除";
  });
  host.addEventListener("cancel-press", () => {
    answer.textContent = "已取消";
  });
</script>
```

## 设计指引

### 何时使用

- 影响范围小、但做了就撤不回的删除或清空，且触发器就在近处。

### 何时不用

- 后果严重且不可逆时，使用[对话框](./dialog)，让用户读到完整说明。
- 操作可以撤销时，直接执行并配一条带“撤销”的轻提示（[通知](./notification)的轻提示预设），体验优于事前确认。

### 相近组件

- [对话框](./dialog)：居中浮起，缺省模态，陷住焦点、锁住滚动，`role="alertdialog"` 时点外面关不掉，正文能放完整说明，而弹出确认是贴着触发器的非模态气泡，点外面或按 Escape 即收起；后果严重、要让用户读完说明再决定时选它。
- [气泡卡片](./popover)：弹出确认跑的就是它的状态机，开合、定位与焦点规则相同，但气泡卡片的内容任意，可以开 `modal`，有关闭钮，而弹出确认固定为标题、说明与确定、取消两颗钮，确认可以挂起异步动作；浮层里要放的不止一句确认时选它。
- [审批](./approval)：常驻在会话里的人工闸门，只有批准与拒绝两个出口（Escape 判为拒绝），能超时按拒绝收口，能带勾选式的授权范围与拒绝理由，而弹出确认由用户自己点开，点外面收起什么也不判；确认请求来自 Agent、要明确留下判定时选它。

### 特性

- 确认回调的 thenable 在 `then` 读取失败时与拒绝同样处理：保持打开，经 `actionError` 与 `confirm-error` 原样暴露 `cause`。
- 挂起期间重复确认、触发器切换、`setOpen(false)` 与层外交互都不会关闭。取消仍可立即终止组件的等待并收起；它不假装取消业务 Promise，迟到的兑现或拒绝一律丢弃。
- 受控宿主把 `open` 写为 `false` 属于事实状态，会终止当前确认事务；此后重新写为 `true` 是新会话，旧 thenable 的结算不会关闭它或写入错误。
- `lazyMount` / `unmountOnExit` 的挂卸规则与[气泡卡片](./popover)相同。
- `crossOffset`、`flip` 与 `boundary` 原样交给定位引擎，不写就留给引擎缺省。
- 位置、尺寸、语气三轴；语气由作者写在 content 的 `data-tone` 上，确认钮随之换色，取消钮不参与。
- 内容与箭头的表面与[气泡卡片](./popover)同源：实体底、1px 描边与一层浮层投影，内衬与尺寸档同气泡卡片；强制色模式由系统色接管边界。
- 标题、说明与末行操作按固定节奏排布，长文案可在可用宽度内断行；标题 14px / medium，说明 14px 次级色、与标题相距 4px，末行两颗钮与上面的文字相距 16px、彼此相距 8px。确认是本浮层的主要动作，显式 solid 实心；取消是中性次要出口，outline 描边；触发器是中性描边的文字钮。三者与[按钮](./button)同一套按压反馈、粗指针命中区与焦点环，触屏按住期间也投影 `data-pressed`。
- 挂起时确认钮的在途表现与[进行中的按钮](./button#特性)相同。

### 组合

- 触发器使用[按钮](./button)；放入[表格](./table)的行操作、[菜单](./menu)的条目旁。

### 最佳实践

- 标题直接询问该操作（“删除这条记录？”），描述说明后果。
- 确认按钮写动作名，破坏性操作使用危险语气。

### 反模式

- 每个操作都确认：用户会条件反射地点击确认，确认失去意义。
- 确认框内未说明要删除的是哪一条。

## API 参考

### 产物

| 层 | 值 |
| --- | --- |
| 自定义元素 | `<xh-popconfirm>` |
| Vue / React 组件 | `XhPopconfirmArrow` `XhPopconfirmCancelTrigger` `XhPopconfirmConfirmTrigger` `XhPopconfirmContent` `XhPopconfirmDescription` `XhPopconfirmPositioner` `XhPopconfirmRoot` `XhPopconfirmTitle` `XhPopconfirmTrigger` |
| Vue 组合式函数 | `usePopconfirm` |
| 状态机 | 无，`connect` 直接由 props 算属性 |
| 皮肤 | `@xihan-ui/styles/popconfirm.css` |

### Props

| 属性 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `boundary` | `Element \| VirtualAnchor \| null` |  | 碰撞边界：浮层只在这块区域与视口的交集里摆，翻面、贴边挪位与可用空间都以交集为界。 收元素或带 getBoundingClientRect() 的对象；缺省只受视口与裁剪祖先约束。 |
| `closeOnEscape` | `boolean` |  |  |
| `closeOnInteractOutside` | `boolean` |  |  |
| `crossOffset` | `number` |  | 交叉轴上再挪多少，缺省 0。正值往交叉轴的结束方向挪：落在上下两侧时往行内结束方向（RTL 下向左）， 落在左右两侧时往下；先于翻面与贴边挪位，箭头仍对着触发器中心。 |
| `defaultOpen` | `boolean` |  |  |
| `dir` | `Direction` |  | 文字方向，默认 ltr。只改写浮层在行内轴上 start 与 end 的落点。 |
| `disabled` | `boolean` |  | 浮层不可打开：触发器转原生 disabled，点按与命令式 setOpen(true) 都不展开；展开途中转为禁用即收起。 与 Tooltip、HoverCard 的 disabled 同名同义：关掉的是浮层这件事。受控写回 open 仍按宿主的意思来。 |
| `flip` | `boolean` |  | 空间不足时翻到对侧，默认 true；false 时守着 placement 那一侧，交叉轴贴边挪位照旧。 |
| `initialFocus` | `string` |  | 展开后先聚焦到 content 内匹配该选择器的元素；没给、或选择器不匹配时按 Tab 序列落到第一个可聚焦元素。 模态与非模态都生效：浮层展开时焦点总会进入 content。 |
| `lazyMount` | `boolean` |  | 第一次打开时才挂载 content 里的内容，默认 false。页面上 Popover 很多（表格每行一个）时， 收起态每个实例背着的整份内容是挂载开销的大头。positioner 与 content 节点照旧常驻，trigger 的 aria-controls 始终指得到它。 |
| `offset` | `number` |  | 浮层与锚点的间距（px），默认 8。 |
| `onCancelPress` | `() => void` |  | 点击了取消按钮，随后浮层收起；挂起中的确认结果随之作废。Escape 与层外交互只发 onOpenChange，不发该回调。 |
| `onConfirm` | `() => void \| PromiseLike<unknown>` |  | 点击了确认按钮。返回 thenable 即挂起确认门：浮层等待它兑现才收起、 确认按钮转圈且再次点击无效，拒绝则留在原地并报告确认错误。同步返回照常立即收起。 |
| `onConfirmError` | `(details: PopconfirmConfirmErrorDetails) => void` |  | 确认回调同步抛出或 thenable 拒绝；details.cause 是未经包装的原始原因。 |
| `onExitComplete` | `() => void` |  | 退场动画播完（或没有退场动画），且本层资源全部释放后通知；卸载和退场途中重开不通知。 |
| `onOpenChange` | `(details: PopoverOpenChangeDetails) => void` |  | open 变化意图；受控时是唯一出口，非受控时随内部转移一并通知。 |
| `open` | `boolean` |  |  |
| `parts` | `TitleDescriptionParts` |  | 作者实际渲染了哪些部件，由适配器统计；省略即按都在场处理（服务端直出与挂载前）。 title 不在场时 content 不写 aria-labelledby，名字由作者在 content 上写 aria-label； description 不在场、或渲染了但读不出一句话（判断同 `hasNamingContent`）时不写 aria-describedby。 |
| `placement` | `Placement` |  | 浮层相对锚点的首选落点，默认 bottom（居中对着锚点），空间不足时由定位引擎避让。 |
| `restoreFocus` | `boolean` |  | 收起时把焦点归还给 trigger（给了元素锚点时归还给它），默认 true。 Tab 与层外交互收起时焦点已经去了别处，一向不抢回，与这个开关无关。 |
| `size` | `Size` |  | 尺寸：sm / md / lg，决定面板的内边距档位。 |
| `translations` | `Partial<PopconfirmTranslations>` |  | 标准结构里两颗钮的缺省文字；手写部件时按钮文字是作者写在节点里的内容，不读它。 |
| `unmountOnExit` | `boolean` |  | 收起动画播完后卸载 content 里的内容，默认 false；下次打开重新挂载，内容里的组件状态与输入随之丢掉。 |

### 事件

自定义元素将载荷放在 `detail`；Vue 使用同名 emit；React 用 `on` 加驼峰事件名的回调（如 `open-change` 对应 `onOpenChange`），参数即载荷。

| 事件 | 载荷 | 说明 |
| --- | --- | --- |
| `open-change` | `PopoverOpenChangeDetails` | open 状态变化；detail 为 `{ open: boolean }` |
| `confirm` | — | 点击了确认按钮；随后浮层收起。异步门经 confirmAction 属性： 事件拿不到监听函数的返回值，给元素赋 `confirmAction = () =&gt; thenable` 即挂起确认门 （浮层等兑现才收、确认按钮转圈，拒绝留在原地），confirm 事件照发只作通知 |
| `confirm-error` | `PopconfirmConfirmErrorDetails` | 确认动作同步抛出或 thenable 拒绝；detail 为 `{ cause }`，保留原始原因 |
| `cancel-press` | — | 点击了取消按钮；随后浮层收起。Escape 与层外交互只发 open-change |
| `exit-complete` | — | 退场动画播完、本层资源全部释放；卸载和退场途中重开不派发 |

### 插槽

仅列出带载荷的插槽。

| Vue 组件 | 插槽 | 载荷 | 说明 |
| --- | --- | --- | --- |
| `XhPopconfirmRoot` | `default` | `PopconfirmRootSlotProps` |  |
| `XhPopconfirmRoot` | `trigger` | — | 触发按钮的内容，压过 trigger-text。 |
| `XhPopconfirmRoot` | `title` | — | 标题，压过 title。 |
| `XhPopconfirmRoot` | `description` | — | 说明，压过 description。 |

### React 适配器 props

只列各组件自己声明的那些：继承自 `ComponentPropsWithRef` 的 DOM 属性不在其中，根组件上与上面 Props 表同名的也不重复列。Vue 的对应物是上面的插槽表。

| React 组件 | 属性 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `XhPopconfirmPositioner` | `container` | `() => Element \| null` |  | 浮层挂载的容器；未提供时按全局配置，再未提供时挂载到 body。 |
| `XhPopconfirmRoot` | `trigger` | `ReactNode` |  | 触发按钮的内容。 |
| `XhPopconfirmRoot` | `title` | `ReactNode` |  | 标题：直接问这次操作。 |
| `XhPopconfirmRoot` | `description` | `ReactNode` |  | 说明：讲后果。 |
| `XhPopconfirmRoot` | `confirmText` | `string` |  | 确认钮的文字，缺省取语言包。 |
| `XhPopconfirmRoot` | `cancelText` | `string` |  | 取消钮的文字，缺省取语言包。 |
| `XhPopconfirmRoot` | `children` | `SlotChildren<PopconfirmRootSlotProps>` |  |  |

### 状态

公开状态写入 `data-state`。

| 部件 | 取值 |
| --- | --- |
| `root` | 'open' \| 'closed' |
| `trigger` | 'open' \| 'closed' |
| `positioner` | 'open' \| 'closed' |
| `content` | 'open' \| 'closed' |

### connect API

`getXxxProps()` 返回对应部件的宿主属性。

| 成员 | 类型 | 说明 |
| --- | --- | --- |
| `open` | `boolean` |  |
| `pending` | `boolean` | 异步确认进行中：确认按钮转圈、再次点击无效。 |
| `actionError` | `PopconfirmConfirmErrorDetails \| null` | 最近一次有效确认动作的错误；新确认或取消时清空。 |
| `setOpen` | `(next: boolean) => void` |  |
| `confirm` | `() => void` | 发出确认意图并请求收起；异步确认挂起期间再次调用无效。 |
| `cancel` | `() => void` | 发出取消意图并请求收起。 |
| `getRootProps` | `() => T['element']` |  |
| `getTriggerProps` | `() => T['button']` |  |
| `getPositionerProps` | `() => T['element']` |  |
| `getContentProps` | `() => T['element']` |  |
| `getTitleProps` | `() => T['element']` |  |
| `getDescriptionProps` | `() => T['element']` |  |
| `getConfirmTriggerProps` | `() => T['button']` |  |
| `getCancelTriggerProps` | `() => T['button']` |  |
| `getArrowProps` | `() => T['element']` |  |
| `isContentMounted` | `(present: boolean) => boolean` | content 里的内容此刻该不该挂载。`present` 是适配器的退场闸门：打开中或收起动画还没播完为真。 缺省恒为真；lazyMount 下没打开过为假；unmountOnExit 下闸门落下（退场播完）即为假。 positioner 与 content 节点不受它管，一向常驻。 |

## 无障碍

### 交互模式

WAI-ARIA APG 没有与之对应的组件模式，语义以 [WAI-ARIA 1.2 的`dialog` 角色](https://www.w3.org/TR/wai-aria-1.2/#dialog)为准。各部件实际的角色与属性见下方「ARIA」一节。什么是 APG 模式见[无障碍与 WAI-ARIA](../concepts/accessibility)，本库怎么在真实浏览器里核对见[无障碍与键盘规格](../guide/a11y)。

### 键盘

| 按键 | 生效条件 | 行为 |
| --- | --- | --- |
| `Enter` / `Space` | focus in trigger | 切换开合，展开时把焦点移入 content |
| `Enter` / `Space` | focus in confirm-trigger | 发确认意图；同步成功或 thenable 兑现后收起 |
| `Enter` / `Space` | focus in cancel-trigger | 终止组件等待，发取消意图并收起浮层 |
| `Escape` | open and not pending | 收起浮层并把焦点还给 trigger；不发确认也不发取消 |
| `Enter` / `Space` | held in trigger / confirm-trigger / cancel-trigger | 按住期间该按钮投影 data-pressed，与指针 :active 同一副按压面；抬起、失焦或浮层收起撤下 |

### ARIA

以下属性由 `connect` 生成。

| 部件 | 属性 | 值 |
| --- | --- | --- |
| `trigger` | `aria-controls` | `content` 部件的 id |
| `trigger` | `aria-expanded` | 'true' \| 'false' |
| `trigger` | `aria-haspopup` | 'dialog' |
| `content` | `aria-describedby` | `description` 部件的 id（条件成立时才出现） |
| `content` | `aria-hidden` | 'true'（条件成立时才出现） |
| `content` | `aria-labelledby` | `title` 部件的 id（条件成立时才出现） |
| `content` | `role` | 'dialog' |
| `confirm-trigger` | `aria-busy` | 'true'（条件成立时才出现） |
| `confirm-trigger` | `aria-disabled` | 'true'（条件成立时才出现） |
| `arrow` | `aria-hidden` | 'true' |

- 浮层是非模态 `dialog`：不捕获焦点、不锁定滚动、不隐藏页面其他内容。
- 展开后焦点进入浮层；破坏性操作想先落在确认钮上时，用 `initialFocus` 指向它。

## 样式参考

### 皮肤

`@xihan-ui/styles/popconfirm.css` 按 `[data-scope="popconfirm"][data-part="root"]` 部件选择器书写，发布产物以挂载类 `.xh-scope-popconfirm` 代替其中的 data-scope（特异性相同），位于 `xihan.components` 层。覆盖样式使用 `xihan.overrides`，部件选择器照常可用。

`forced-colors: active` 下另有一套规则：颜色交给系统，边框与状态标记改用系统色关键字。

### 数据属性

由 `connect` 生成；条件不成立时不输出无值属性。

| 部件 | 属性 | 值 |
| --- | --- | --- |
| `root` | `data-state` | 'open' \| 'closed' |
| `trigger` | `data-disabled` | ''（条件成立时才出现） |
| `trigger` | `data-pressed` | ''（条件成立时才出现） |
| `trigger` | `data-state` | 'open' \| 'closed' |
| `trigger` | `data-xh-action-control` | '' |
| `trigger` | `data-xh-action-display` | 'always' |
| `trigger` | `data-xh-action-profile` | 'text' |
| `trigger` | `data-xh-action-size` | 'md' |
| `trigger` | `data-xh-action-variant` | 'outline' |
| `positioner` | `data-hidden` | ''（条件成立时才出现） |
| `positioner` | `data-placement` | 定位引擎算出的实际落位 |
| `positioner` | `data-positioned` | ''（条件成立时才出现） |
| `positioner` | `data-state` | 'open' \| 'closed' |
| `content` | `data-instant` | ''（条件成立时才出现） |
| `content` | `data-placement` | 定位引擎算出的实际落位 |
| `content` | `data-size` | props.size |
| `content` | `data-state` | 'open' \| 'closed' |
| `content` | `data-xh-material` | 'frosted' |
| `confirm-trigger` | `data-loading` | ''（条件成立时才出现） |
| `confirm-trigger` | `data-pressed` | ''（条件成立时才出现） |
| `confirm-trigger` | `data-xh-action-control` | '' |
| `confirm-trigger` | `data-xh-action-display` | 'always' |
| `confirm-trigger` | `data-xh-action-profile` | 'text' |
| `confirm-trigger` | `data-xh-action-size` | 'sm' |
| `confirm-trigger` | `data-xh-action-variant` | 'solid' |
| `confirm-trigger` | `data-xh-ink-surface` | '' |
| `confirm-trigger` | `data-xh-loading-ring` | 'overlay' |
| `cancel-trigger` | `data-pressed` | ''（条件成立时才出现） |
| `cancel-trigger` | `data-xh-action-control` | '' |
| `cancel-trigger` | `data-xh-action-display` | 'always' |
| `cancel-trigger` | `data-xh-action-profile` | 'text' |
| `cancel-trigger` | `data-xh-action-size` | 'sm' |
| `cancel-trigger` | `data-xh-action-variant` | 'outline' |
| `arrow` | `data-placement` | 定位引擎算出的实际落位 |

<!-- xh-component-tokens:start -->
### CSS 变量

本组件公开覆盖槽由独立皮肤的实际消费位生成；默认来源、作用部件和状态均与 CSS 同源。

| 变量 | 部件 | CSS 属性 | 状态 | 默认来源 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `--xh-popconfirm-action-font-weight` | `cancel-trigger`<br>`confirm-trigger` | `font-weight` | `default` | `--xh-text-label-weight` | popconfirm 的 cancel-trigger、confirm-trigger 部件 font-weight 覆盖槽。 |
| `--xh-popconfirm-action-mt` | `cancel-trigger`<br>`confirm-trigger` | `margin-block-start` | `default` | `--xh-space-3` | popconfirm 的 cancel-trigger、confirm-trigger 部件 margin-block-start 覆盖槽。 |
| `--xh-popconfirm-action-px` | `cancel-trigger`<br>`confirm-trigger` | `padding-inline` | `default` | `--xh-_action-profile-padding-inline` | popconfirm 的 cancel-trigger、confirm-trigger 部件 padding-inline 覆盖槽。 |
| `--xh-popconfirm-action-radius` | `cancel-trigger`<br>`confirm-trigger` | `border-radius` | `default` | `--xh-shape-control` | popconfirm 的 cancel-trigger、confirm-trigger 部件 border-radius 覆盖槽。 |
| `--xh-popconfirm-action-shadow` | `cancel-trigger`<br>`confirm-trigger` | `box-shadow` | `default` | `none` | popconfirm 的 cancel-trigger、confirm-trigger 部件 box-shadow 覆盖槽。 |
| `--xh-popconfirm-arrow-size` | `arrow` | `--xh-_overlay-arrow-size` | `default` | `--xh-overlay-arrow-size` | popconfirm 的 arrow 部件 --xh-_overlay-arrow-size 覆盖槽。 |
| `--xh-popconfirm-backdrop` | `content` | `-webkit-backdrop-filter`<br>`backdrop-filter` | `xh-material=frosted` | `--xh-_material-backdrop` | popconfirm 的 content 部件 -webkit-backdrop-filter、backdrop-filter 覆盖槽。 |
| `--xh-popconfirm-bg` | `arrow`<br>`content` | `background` | `default`<br>`not([data-xh-action-control])`<br>`xh-material=frosted` | `--xh-_material-bg`<br>`--xh-material-frosted-bg` | popconfirm 的 arrow、content 部件 background 覆盖槽。 |
| `--xh-popconfirm-border` | `arrow`<br>`content` | `border` | `default`<br>`not([data-xh-action-control])`<br>`xh-material=frosted` | `--xh-_material-border`<br>`--xh-material-frosted-border` | popconfirm 的 arrow、content 部件 border 覆盖槽。 |
| `--xh-popconfirm-cancel-bg` | `cancel-trigger` | `--xh-ink-surface`<br>`background-color` | `default`<br>`focus-visible`<br>`xh-ink-surface` | `transparent` | popconfirm 的 cancel-trigger 部件 --xh-ink-surface、background-color 覆盖槽。 |
| `--xh-popconfirm-cancel-bg-focus` | `cancel-trigger` | `background-color` | `focus-visible` | `--xh-popconfirm-cancel-bg` | popconfirm 的 cancel-trigger 部件 background-color 覆盖槽。 |
| `--xh-popconfirm-cancel-bg-hover` | `cancel-trigger` | `background-color` | `disabled`<br>`hover`<br>`loading`<br>`not([data-disabled])`<br>`not([data-loading])` | `--xh-bg-subtle` | popconfirm 的 cancel-trigger 部件 background-color 覆盖槽。 |
| `--xh-popconfirm-cancel-bg-pressed` | `cancel-trigger` | `background-color` | `disabled`<br>`is(:active, [data-pressed])`<br>`loading`<br>`not([data-disabled])`<br>`not([data-loading])`<br>`pressed` | `--xh-bg-subtle-hover` | popconfirm 的 cancel-trigger 部件 background-color 覆盖槽。 |
| `--xh-popconfirm-cancel-border` | `cancel-trigger` | `border`<br>`border-color` | `default`<br>`focus-visible` | `--xh-border-control` | popconfirm 的 cancel-trigger 部件 border、border-color 覆盖槽。 |
| `--xh-popconfirm-cancel-border-hover` | `cancel-trigger` | `border-color` | `disabled`<br>`hover`<br>`is(:active, [data-pressed])`<br>`loading`<br>`not([data-disabled])`<br>`not([data-loading])`<br>`pressed` | `--xh-border-control-hover` | popconfirm 的 cancel-trigger 部件 border-color 覆盖槽。 |
| `--xh-popconfirm-cancel-fg` | `cancel-trigger` | `color` | `default`<br>`disabled`<br>`focus-visible`<br>`hover`<br>`is(:active, [data-pressed])`<br>`loading`<br>`not([data-disabled])`<br>`not([data-loading])`<br>`pressed` | `--xh-fg-default` | popconfirm 的 cancel-trigger 部件 color 覆盖槽。 |
| `--xh-popconfirm-cancel-fg-focus` | `cancel-trigger` | `color` | `focus-visible` | `--xh-popconfirm-cancel-fg` | popconfirm 的 cancel-trigger 部件 color 覆盖槽。 |
| `--xh-popconfirm-column-gap` | `content` | `column-gap` | `default` | `--xh-popconfirm-gap` | popconfirm 的 content 部件 column-gap 覆盖槽。 |
| `--xh-popconfirm-confirm-bg` | `confirm-trigger` | `--xh-ink-surface`<br>`background-color` | `default`<br>`focus-visible`<br>`loading`<br>`xh-ink-surface` | `--xh-_action-variant-bg-focus-visible`<br>`--xh-_action-variant-bg-loading`<br>`--xh-_action-variant-bg-rest` | popconfirm 的 confirm-trigger 部件 --xh-ink-surface、background-color 覆盖槽。 |
| `--xh-popconfirm-confirm-fg` | `confirm-trigger` | `border`<br>`border-color`<br>`color` | `@media (prefers-reduced-motion: reduce)`<br>`@media print`<br>`default`<br>`disabled`<br>`focus-visible`<br>`hover`<br>`is(:active, [data-pressed])`<br>`loading`<br>`motion=reduce`<br>`not([data-disabled])`<br>`not([data-loading])`<br>`pressed`<br>`where([data-motion='reduce'])`<br>`xh-loading-ring`<br>`xh-loading-ring=overlay` | `--xh-_action-variant-fg-focus-visible`<br>`--xh-_action-variant-fg-hover`<br>`--xh-_action-variant-fg-loading`<br>`--xh-_action-variant-fg-pressed`<br>`--xh-_action-variant-fg-rest` | popconfirm 的 confirm-trigger 部件 border、border-color、color 覆盖槽。 |
| `--xh-popconfirm-confirm-shadow` | `confirm-trigger` | `box-shadow` | `default` | `--xh-popconfirm-action-shadow` | popconfirm 的 confirm-trigger 部件 box-shadow 覆盖槽。 |
| `--xh-popconfirm-description-fg` | `description` | `color` | `default` | `--xh-fg-muted` | popconfirm 的 description 部件 color 覆盖槽。 |
| `--xh-popconfirm-description-font-size` | `description` | `font-size` | `default` | `--xh-text-body-size` | popconfirm 的 description 部件 font-size 覆盖槽。 |
| `--xh-popconfirm-fg` | `content` | `color` | `not([data-xh-action-control])`<br>`xh-material=frosted` | `--xh-_material-fg` | popconfirm 的 content 部件 color 覆盖槽。 |
| `--xh-popconfirm-gap` | `content` | `column-gap`<br>`gap` | `default` | `--xh-space-1`<br>`--xh-space-2` | popconfirm 的 content 部件 column-gap、gap 覆盖槽。 |
| `--xh-popconfirm-icon-size` | `cancel-trigger`<br>`confirm-trigger`<br>`content`<br>`trigger` | `--xh-icon-size` | `default` | `--xh-_action-profile-glyph-size`<br>`--xh-glyph-size-md` | popconfirm 的 cancel-trigger、confirm-trigger、content、trigger 部件 --xh-icon-size 覆盖槽。 |
| `--xh-popconfirm-layer` | `positioner` | `z-index` | `default` | `--xh-_layer` | popconfirm 的 positioner 部件 z-index 覆盖槽。 |
| `--xh-popconfirm-loading-duration` | `confirm-trigger` | `animation` | `xh-loading-ring` | `--xh-motion-loop-spin` | popconfirm 的 confirm-trigger 部件 animation 覆盖槽。 |
| `--xh-popconfirm-max-h` | `content` | `max-block-size` | `default` | `--xh-overlay-max-h` | popconfirm 的 content 部件 max-block-size 覆盖槽。 |
| `--xh-popconfirm-max-w` | `content` | `max-inline-size` | `default` | `--xh-_popconfirm-max-w` | popconfirm 的 content 部件 max-inline-size 覆盖槽。 |
| `--xh-popconfirm-px` | `content` | `padding-inline` | `default` | `--xh-_popconfirm-px` | popconfirm 的 content 部件 padding-inline 覆盖槽。 |
| `--xh-popconfirm-py` | `content` | `padding-block` | `default` | `--xh-_popconfirm-py` | popconfirm 的 content 部件 padding-block 覆盖槽。 |
| `--xh-popconfirm-radius` | `content` | `border-radius` | `default` | `--xh-shape-overlay` | popconfirm 的 content 部件 border-radius 覆盖槽。 |
| `--xh-popconfirm-shadow` | `content` | `box-shadow` | `not([data-xh-action-control])`<br>`xh-material=frosted` | `--xh-_material-shadow` | popconfirm 的 content 部件 box-shadow 覆盖槽。 |
| `--xh-popconfirm-title-fg` | `title` | `color` | `default` | `--xh-material-frosted-fg` | popconfirm 的 title 部件 color 覆盖槽。 |
| `--xh-popconfirm-title-font-size` | `title` | `font-size` | `default` | `--xh-text-label-size` | popconfirm 的 title 部件 font-size 覆盖槽。 |
| `--xh-popconfirm-title-font-weight` | `title` | `font-weight` | `default` | `--xh-font-weight-medium` | popconfirm 的 title 部件 font-weight 覆盖槽。 |
<!-- xh-component-tokens:end -->

### 动效

动效角色：按压 · 状态 · 出现 · 循环（见[动效规范](../design/motion#角色)）。

可覆盖的动效槽：`--xh-popconfirm-loading-duration`。

共享关键帧 `xh-overlay-pop-in` · `xh-pop-out` 由 `family/motion.css` 提供，皮肤 `@import` 它，单独引入仍成立；状态切换走 `transition`，属性由 `transition-*` 分项给定。时长与缓动读[动效令牌](../guide/motion)，改令牌即改全局节奏。

皮肤之外还有一段：退场由适配器的退场闸门把关，动画播完才真收起。

系统开启减弱动效时由令牌层统一收敛，皮肤不另作判断。

### RTL

皮肤用逻辑属性排布（`inline-start` 一族），`dir="rtl"` 下自动镜像。
