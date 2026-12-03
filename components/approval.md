来源：https://ui.docs.xihanfun.com/components/approval

# Approval 审批 `alpha`

危险操作执行前的人工闸门：批准或拒绝，超时按拒绝处理，可附带勾选式的授权范围。

<div class="xh-resource-links">
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/engine/headless/src/approval" target="_blank" rel="noreferrer">Headless</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/blob/dev/ui/packages/design/styles/css/approval.css" target="_blank" rel="noreferrer">Styles</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/adapters/vue/src/components/approval" target="_blank" rel="noreferrer">Vue</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/adapters/react/src/components/approval" target="_blank" rel="noreferrer">React</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/blob/dev/ui/packages/adapters/web-components/src/elements/approval.ts" target="_blank" rel="noreferrer">Web Components</a>
</div>

## 用法

勾选与判定是原子的：批准的载荷带着批准的项，不存在已批准但范围尚未同步的窗口

```vue
<script setup lang="ts">
import type { ApprovalScope } from "@xihan-ui/headless";
import {
  XhApprovalApproveTrigger,
  XhApprovalDenyTrigger,
  XhApprovalDescription,
  XhApprovalFooter,
  XhApprovalGroup,
  XhApprovalItem,
  XhApprovalItemIndicator,
  XhApprovalItemText,
  XhApprovalLiveRegion,
  XhApprovalPendingIndicator,
  XhApprovalResult,
  XhApprovalRoot,
  XhApprovalTitle,
} from "@xihan-ui/vue";
import { ref } from "vue";

const scopes: ApprovalScope[] = [
  { value: "read", label: "读取 src/ 下的文件", required: true },
  { value: "write", label: "写回改动" },
];

const decided = ref("");
</script>

<template>
  <!-- 必选项没勾满就批不了；拒绝这条路不受它影响 -->
  <XhApprovalRoot
    v-slot="{ status }"
    :scopes="scopes"
    tone="warning"
    @decision="decided = `${$event.decision}（来源 ${$event.source}，范围 ${$event.scopes.join('、') || '无'}）`"
  >
    <!-- 待决时右上角的呼吸点，判过即收 -->
    <XhApprovalPendingIndicator />
    <XhApprovalTitle>要动你的工作区</XhApprovalTitle>
    <XhApprovalDescription>它想读一遍 src/ 并写回改动。</XhApprovalDescription>
    <XhApprovalGroup>
      <XhApprovalItem
        v-for="scope in scopes"
        :key="scope.value"
        :scope-value="scope.value"
        :scope-label="scope.label"
        :scope-required="scope.required"
      >
        <!-- 勾由皮肤画：指示符留空即可，不必手打记号 -->
        <XhApprovalItemIndicator :scope-value="scope.value" />
        <XhApprovalItemText :scope-value="scope.value">{{ scope.label }}</XhApprovalItemText>
      </XhApprovalItem>
    </XhApprovalGroup>
    <XhApprovalResult>{{ status === "approved" ? "已批准" : "已拒绝" }}</XhApprovalResult>
    <XhApprovalFooter>
      <XhApprovalApproveTrigger>批准</XhApprovalApproveTrigger>
      <XhApprovalDenyTrigger>拒绝</XhApprovalDenyTrigger>
    </XhApprovalFooter>
    <XhApprovalLiveRegion />
  </XhApprovalRoot>
  <p data-demo-output>判定：{{ decided || "（未判定）" }}</p>
</template>
```

```tsx
import type { ApprovalScope } from "@xihan-ui/headless";
import type { ReactNode } from "react";
import {
  XhApprovalApproveTrigger,
  XhApprovalDenyTrigger,
  XhApprovalDescription,
  XhApprovalFooter,
  XhApprovalGroup,
  XhApprovalItem,
  XhApprovalItemIndicator,
  XhApprovalItemText,
  XhApprovalLiveRegion,
  XhApprovalPendingIndicator,
  XhApprovalResult,
  XhApprovalRoot,
  XhApprovalTitle,
} from "@xihan-ui/react";
import { useState } from "react";

const scopes: ApprovalScope[] = [
  { value: "read", label: "读取 src/ 下的文件", required: true },
  { value: "write", label: "写回改动" },
];

export default function Demo(): ReactNode {
  const [decided, setDecided] = useState("");

  return (
    <>
      {/* 必选项没勾满就批不了；拒绝这条路不受它影响 */}
      <XhApprovalRoot
        scopes={scopes}
        tone="warning"
        onDecision={details => setDecided(
          `${details.decision}（来源 ${details.source}，范围 ${details.scopes.join("、") || "无"}）`,
        )}
      >
        {({ status }) => (
          <>
            {/* 待决时右上角的呼吸点，判过即收 */}
            <XhApprovalPendingIndicator />
            <XhApprovalTitle>要动你的工作区</XhApprovalTitle>
            <XhApprovalDescription>它想读一遍 src/ 并写回改动。</XhApprovalDescription>
            <XhApprovalGroup>
              {scopes.map(scope => (
                <XhApprovalItem
                  key={scope.value}
                  scopeValue={scope.value}
                  scopeLabel={scope.label}
                  scopeRequired={scope.required}
                >
                  {/* 勾由皮肤画：指示符留空即可，不必手打记号 */}
                  <XhApprovalItemIndicator scopeValue={scope.value} />
                  <XhApprovalItemText scopeValue={scope.value}>{scope.label}</XhApprovalItemText>
                </XhApprovalItem>
              ))}
            </XhApprovalGroup>
            <XhApprovalResult>{status === "approved" ? "已批准" : "已拒绝"}</XhApprovalResult>
            <XhApprovalFooter>
              <XhApprovalApproveTrigger>批准</XhApprovalApproveTrigger>
              <XhApprovalDenyTrigger>拒绝</XhApprovalDenyTrigger>
            </XhApprovalFooter>
            <XhApprovalLiveRegion />
          </>
        )}
      </XhApprovalRoot>
      <p data-demo-output>{`判定：${decided || "（未判定）"}`}</p>
    </>
  );
}
```

```html
<!-- 必选项没勾满就批不了；拒绝这条路不受它影响 -->
<xh-approval id="approval-basic" tone="warning">
  <div data-xh-part="root">
    <!-- 待决时右上角的呼吸点，判过即收 -->
    <span data-xh-part="pending-indicator"></span>
    <h3 data-xh-part="title">要动你的工作区</h3>
    <p data-xh-part="description">它想读一遍 src/ 并写回改动。</p>
    <div data-xh-part="group">
      <div data-xh-part="item" scope-value="read" scope-label="读取 src/ 下的文件" scope-required>
        <!-- 勾由皮肤画：指示符留空即可，不必手打记号 -->
        <span data-xh-part="item-indicator" scope-value="read"></span>
        <span data-xh-part="item-text" scope-value="read">读取 src/ 下的文件</span>
      </div>
      <div data-xh-part="item" scope-value="write" scope-label="写回改动">
        <span data-xh-part="item-indicator" scope-value="write"></span>
        <span data-xh-part="item-text" scope-value="write">写回改动</span>
      </div>
    </div>
    <!-- 升级前先自己收起：属性由连接层接管，判定落定后自动撤掉 -->
    <div data-xh-part="result" hidden></div>
    <div data-xh-part="footer">
      <button data-xh-part="approve-trigger">批准</button>
      <button data-xh-part="deny-trigger">拒绝</button>
    </div>
    <div data-xh-part="live-region"></div>
  </div>
</xh-approval>
<p id="approval-basic-decision" data-demo-output>判定：（未判定）</p>

<script type="module">
  // 授权项是数组，只走 property
  const gate = document.getElementById("approval-basic");
  const result = gate.querySelector('[data-xh-part="result"]');
  const line = document.getElementById("approval-basic-decision");
  gate.scopes = [
    { value: "read", label: "读取 src/ 下的文件", required: true },
    { value: "write", label: "写回改动" },
  ];
  gate.addEventListener("decision", (event) => {
    const { decision, source, scopes } = event.detail;
    result.textContent = decision === "approved" ? "已批准" : "已拒绝";
    line.textContent = `判定：${decision}（来源 ${source}，范围 ${scopes.join("、") || "无"}）`;
  });
</script>
```

## 组件结构

加粗的是必需部件。

`data-scope="approval"`：**`root`** · `pending-indicator` · `title` · `description` · `live-region` · `group` · `item` · `item-indicator` · `item-text` · `note` · `timer` · `result` · `footer` · **`approve-trigger`** · **`deny-trigger`**

## 示例

### 超时按拒绝收口

默认不提供超时值：替宿主制定安全策略比不制定更危险。到期落为拒绝，expired 只是显示态

```vue
<script setup lang="ts">
import type { ApprovalStatus } from "@xihan-ui/headless";
import {
  XhApprovalApproveTrigger,
  XhApprovalDenyTrigger,
  XhApprovalDescription,
  XhApprovalFooter,
  XhApprovalResult,
  XhApprovalRoot,
  XhApprovalTimer,
  XhApprovalTitle,
} from "@xihan-ui/vue";
import { onBeforeUnmount, onMounted, ref } from "vue";

const left = ref(10);
const decided = ref("");

function resultText(status: ApprovalStatus) {
  if (status === "approved")
    return "已批准";
  return status === "expired" ? "超时未答，按拒绝处理" : "已拒绝";
}

let timer = 0;
function tick() {
  left.value = Math.max(0, left.value - 1);
  if (left.value > 0)
    timer = window.setTimeout(tick, 1000);
}
// 倒计时挂载后才起：<script setup> 顶层在服务端渲染时也执行，那里没有 window
onMounted(() => {
  timer = window.setTimeout(tick, 1000);
});

onBeforeUnmount(() => window.clearTimeout(timer));
</script>

<template>
  <XhApprovalRoot
    v-slot="{ status }"
    :timeout="10000"
    tone="danger"
    @decision="decided = `${$event.decision}（来源 ${$event.source}）`"
  >
    <XhApprovalTitle>要执行一条删除命令</XhApprovalTitle>
    <XhApprovalDescription>没人答的话，到点按拒绝处理。</XhApprovalDescription>
    <!-- 剩余时间对读屏隐藏：逐秒跳字进活区会不停打断 -->
    <XhApprovalTimer>还剩 {{ left }} 秒</XhApprovalTimer>
    <XhApprovalResult>{{ resultText(status) }}</XhApprovalResult>
    <XhApprovalFooter>
      <XhApprovalApproveTrigger>批准</XhApprovalApproveTrigger>
      <XhApprovalDenyTrigger>拒绝</XhApprovalDenyTrigger>
    </XhApprovalFooter>
  </XhApprovalRoot>
  <p data-demo-output>判定：{{ decided || "（未判定）" }}</p>
</template>
```

```tsx
import type { ApprovalStatus } from "@xihan-ui/headless";
import type { ReactNode } from "react";
import {
  XhApprovalApproveTrigger,
  XhApprovalDenyTrigger,
  XhApprovalDescription,
  XhApprovalFooter,
  XhApprovalResult,
  XhApprovalRoot,
  XhApprovalTimer,
  XhApprovalTitle,
} from "@xihan-ui/react";
import { useEffect, useState } from "react";

function resultText(status: ApprovalStatus): string {
  if (status === "approved") {
    return "已批准";
  }
  return status === "expired" ? "超时未答，按拒绝处理" : "已拒绝";
}

export default function Demo(): ReactNode {
  const [left, setLeft] = useState(10);
  const [decided, setDecided] = useState("");

  // 倒计时挂载后才起：效应只在浏览器里跑，服务端渲染那一遍没有 window。数到 0 就不再续下一拍
  useEffect(() => {
    if (left <= 0) {
      return;
    }
    const timer = window.setTimeout(setLeft, 1000, left - 1);
    return () => window.clearTimeout(timer);
  }, [left]);

  return (
    <>
      <XhApprovalRoot
        timeout={10000}
        tone="danger"
        onDecision={details => setDecided(`${details.decision}（来源 ${details.source}）`)}
      >
        {({ status }) => (
          <>
            <XhApprovalTitle>要执行一条删除命令</XhApprovalTitle>
            <XhApprovalDescription>没人答的话，到点按拒绝处理。</XhApprovalDescription>
            {/* 剩余时间对读屏隐藏：逐秒跳字进活区会不停打断 */}
            <XhApprovalTimer>{`还剩 ${left} 秒`}</XhApprovalTimer>
            <XhApprovalResult>{resultText(status)}</XhApprovalResult>
            <XhApprovalFooter>
              <XhApprovalApproveTrigger>批准</XhApprovalApproveTrigger>
              <XhApprovalDenyTrigger>拒绝</XhApprovalDenyTrigger>
            </XhApprovalFooter>
          </>
        )}
      </XhApprovalRoot>
      <p data-demo-output>{`判定：${decided || "（未判定）"}`}</p>
    </>
  );
}
```

```html
<xh-approval id="approval-timeout" timeout="10000" tone="danger">
  <div data-xh-part="root">
    <h3 data-xh-part="title">要执行一条删除命令</h3>
    <p data-xh-part="description">没人答的话，到点按拒绝处理。</p>
    <!-- 剩余时间对读屏隐藏：逐秒跳字进活区会不停打断 -->
    <div data-xh-part="timer">还剩 10 秒</div>
    <!-- 升级前先自己收起：属性由连接层接管，判定落定后自动撤掉 -->
    <div data-xh-part="result" hidden></div>
    <div data-xh-part="footer">
      <button data-xh-part="approve-trigger">批准</button>
      <button data-xh-part="deny-trigger">拒绝</button>
    </div>
  </div>
</xh-approval>
<p id="approval-timeout-decision" data-demo-output>判定：（未判定）</p>

<script type="module">
  const gate = document.getElementById("approval-timeout");
  const timer = gate.querySelector('[data-xh-part="timer"]');
  const result = gate.querySelector('[data-xh-part="result"]');
  const line = document.getElementById("approval-timeout-decision");

  let left = 10;
  const tick = () => {
    if (!gate.isConnected) return;
    left = Math.max(0, left - 1);
    timer.textContent = `还剩 ${left} 秒`;
    if (left > 0) setTimeout(tick, 1000);
  };
  setTimeout(tick, 1000);

  gate.addEventListener("decision", (event) => {
    const { decision, source } = event.detail;
    if (decision === "approved") result.textContent = "已批准";
    else result.textContent = source === "timeout" ? "超时未答，按拒绝处理" : "已拒绝";
    line.textContent = `判定：${decision}（来源 ${source}）`;
  });
</script>
```

### 附加备注

备注与勾选同批取快照，随判定载荷一起发出；留空时不带该字段，它不参与必选项是否勾满的判断

```vue
<script setup lang="ts">
import {
  XhApprovalApproveTrigger,
  XhApprovalDenyTrigger,
  XhApprovalDescription,
  XhApprovalFooter,
  XhApprovalNote,
  XhApprovalRoot,
  XhApprovalTitle,
} from "@xihan-ui/vue";
import { ref } from "vue";

const decided = ref("");

const translations = { notePlaceholder: "补充一句（可不填）", note: "备注" };
</script>

<template>
  <XhApprovalRoot
    :translations="translations"
    @decision="decided = `${$event.decision}（备注 ${$event.note ?? '无'}）`"
  >
    <XhApprovalTitle>要把这批改动推上去</XhApprovalTitle>
    <XhApprovalDescription>推之前可以留一句话，随判定一起交给宿主。</XhApprovalDescription>
    <XhApprovalNote />
    <XhApprovalFooter>
      <XhApprovalApproveTrigger>批准</XhApprovalApproveTrigger>
      <XhApprovalDenyTrigger>拒绝</XhApprovalDenyTrigger>
    </XhApprovalFooter>
  </XhApprovalRoot>
  <p data-demo-output>判定：{{ decided || "（未判定）" }}</p>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhApprovalApproveTrigger,
  XhApprovalDenyTrigger,
  XhApprovalDescription,
  XhApprovalFooter,
  XhApprovalNote,
  XhApprovalRoot,
  XhApprovalTitle,
} from "@xihan-ui/react";
import { useState } from "react";

const translations = { notePlaceholder: "补充一句（可不填）", note: "备注" };

export default function Demo(): ReactNode {
  const [decided, setDecided] = useState("");

  return (
    <>
      <XhApprovalRoot
        translations={translations}
        onDecision={details => setDecided(`${details.decision}（备注 ${details.note ?? "无"}）`)}
      >
        <XhApprovalTitle>要把这批改动推上去</XhApprovalTitle>
        <XhApprovalDescription>推之前可以留一句话，随判定一起交给宿主。</XhApprovalDescription>
        <XhApprovalNote />
        <XhApprovalFooter>
          <XhApprovalApproveTrigger>批准</XhApprovalApproveTrigger>
          <XhApprovalDenyTrigger>拒绝</XhApprovalDenyTrigger>
        </XhApprovalFooter>
      </XhApprovalRoot>
      <p data-demo-output>{`判定：${decided || "（未判定）"}`}</p>
    </>
  );
}
```

```html
<xh-approval id="approval-note">
  <div data-xh-part="root">
    <h3 data-xh-part="title">要把这批改动推上去</h3>
    <p data-xh-part="description">推之前可以留一句话，随判定一起交给宿主。</p>
    <input data-xh-part="note" />
    <div data-xh-part="footer">
      <button data-xh-part="approve-trigger">批准</button>
      <button data-xh-part="deny-trigger">拒绝</button>
    </div>
  </div>
</xh-approval>
<p id="approval-note-decision" data-demo-output>判定：（未判定）</p>

<script type="module">
  // 文案是对象，只走 property
  const gate = document.getElementById("approval-note");
  const line = document.getElementById("approval-note-decision");
  gate.translations = { notePlaceholder: "补充一句（可不填）", note: "备注" };
  gate.addEventListener("decision", (event) => {
    const { decision, note } = event.detail;
    line.textContent = `判定：${decision}（备注 ${note ?? "无"}）`;
  });
</script>
```

### 形态与尺寸

variant 改变该闸门与正文分开的方式，size 改变标题、条目与按钮的几何档；判定链不变

```vue
<script setup lang="ts">
import type { ApprovalScope } from "@xihan-ui/headless";
import {
  XhApprovalApproveTrigger,
  XhApprovalDenyTrigger,
  XhApprovalFooter,
  XhApprovalGroup,
  XhApprovalItem,
  XhApprovalItemIndicator,
  XhApprovalItemText,
  XhApprovalRoot,
  XhApprovalTitle,
} from "@xihan-ui/vue";

const scopes: ApprovalScope[] = [{ value: "write", label: "写回改动" }];

const rows = [
  { variant: "outline", size: "md", label: "描边（缺省）" },
  { variant: "subtle", size: "md", label: "弱底分区" },
  { variant: "ghost", size: "md", label: "无壳内联" },
  { variant: "outline", size: "sm", label: "小档" },
  { variant: "outline", size: "lg", label: "大档" },
];
</script>

<template>
  <div style="display: flex; flex-direction: column; gap: 12px">
    <XhApprovalRoot
      v-for="row in rows"
      :key="row.label"
      :scopes="scopes"
      :variant="row.variant"
      :size="row.size"
    >
      <XhApprovalTitle>{{ row.label }}</XhApprovalTitle>
      <XhApprovalGroup>
        <XhApprovalItem scope-value="write" scope-label="写回改动">
          <XhApprovalItemIndicator scope-value="write" />
          <XhApprovalItemText scope-value="write">写回改动</XhApprovalItemText>
        </XhApprovalItem>
      </XhApprovalGroup>
      <XhApprovalFooter>
        <XhApprovalApproveTrigger>批准</XhApprovalApproveTrigger>
        <XhApprovalDenyTrigger>拒绝</XhApprovalDenyTrigger>
      </XhApprovalFooter>
    </XhApprovalRoot>
  </div>
</template>
```

```tsx
import type { ApprovalScope } from "@xihan-ui/headless";
import type { ReactNode } from "react";
import {
  XhApprovalApproveTrigger,
  XhApprovalDenyTrigger,
  XhApprovalFooter,
  XhApprovalGroup,
  XhApprovalItem,
  XhApprovalItemIndicator,
  XhApprovalItemText,
  XhApprovalRoot,
  XhApprovalTitle,
} from "@xihan-ui/react";

const scopes: ApprovalScope[] = [{ value: "write", label: "写回改动" }];

const rows = [
  { variant: "outline", size: "md", label: "描边（缺省）" },
  { variant: "subtle", size: "md", label: "弱底分区" },
  { variant: "ghost", size: "md", label: "无壳内联" },
  { variant: "outline", size: "sm", label: "小档" },
  { variant: "outline", size: "lg", label: "大档" },
] as const;

export default function Demo(): ReactNode {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
      {rows.map(row => (
        <XhApprovalRoot key={row.label} scopes={scopes} variant={row.variant} size={row.size}>
          <XhApprovalTitle>{row.label}</XhApprovalTitle>
          <XhApprovalGroup>
            <XhApprovalItem scopeValue="write" scopeLabel="写回改动">
              <XhApprovalItemIndicator scopeValue="write" />
              <XhApprovalItemText scopeValue="write">写回改动</XhApprovalItemText>
            </XhApprovalItem>
          </XhApprovalGroup>
          <XhApprovalFooter>
            <XhApprovalApproveTrigger>批准</XhApprovalApproveTrigger>
            <XhApprovalDenyTrigger>拒绝</XhApprovalDenyTrigger>
          </XhApprovalFooter>
        </XhApprovalRoot>
      ))}
    </div>
  );
}
```

```html
<div style="display: flex; flex-direction: column; gap: 12px">
  <xh-approval class="approval-axes" variant="outline">
    <div data-xh-part="root">
      <h3 data-xh-part="title">描边（缺省）</h3>
      <div data-xh-part="group">
        <div data-xh-part="item" scope-value="write" scope-label="写回改动">
          <span data-xh-part="item-indicator" scope-value="write"></span>
          <span data-xh-part="item-text" scope-value="write">写回改动</span>
        </div>
      </div>
      <div data-xh-part="footer">
        <button data-xh-part="approve-trigger">批准</button>
        <button data-xh-part="deny-trigger">拒绝</button>
      </div>
    </div>
  </xh-approval>

  <xh-approval class="approval-axes" variant="subtle">
    <div data-xh-part="root">
      <h3 data-xh-part="title">弱底分区</h3>
      <div data-xh-part="group">
        <div data-xh-part="item" scope-value="write" scope-label="写回改动">
          <span data-xh-part="item-indicator" scope-value="write"></span>
          <span data-xh-part="item-text" scope-value="write">写回改动</span>
        </div>
      </div>
      <div data-xh-part="footer">
        <button data-xh-part="approve-trigger">批准</button>
        <button data-xh-part="deny-trigger">拒绝</button>
      </div>
    </div>
  </xh-approval>

  <xh-approval class="approval-axes" variant="ghost">
    <div data-xh-part="root">
      <h3 data-xh-part="title">无壳内联</h3>
      <div data-xh-part="group">
        <div data-xh-part="item" scope-value="write" scope-label="写回改动">
          <span data-xh-part="item-indicator" scope-value="write"></span>
          <span data-xh-part="item-text" scope-value="write">写回改动</span>
        </div>
      </div>
      <div data-xh-part="footer">
        <button data-xh-part="approve-trigger">批准</button>
        <button data-xh-part="deny-trigger">拒绝</button>
      </div>
    </div>
  </xh-approval>

  <xh-approval class="approval-axes" variant="outline" size="sm">
    <div data-xh-part="root">
      <h3 data-xh-part="title">小档</h3>
      <div data-xh-part="group">
        <div data-xh-part="item" scope-value="write" scope-label="写回改动">
          <span data-xh-part="item-indicator" scope-value="write"></span>
          <span data-xh-part="item-text" scope-value="write">写回改动</span>
        </div>
      </div>
      <div data-xh-part="footer">
        <button data-xh-part="approve-trigger">批准</button>
        <button data-xh-part="deny-trigger">拒绝</button>
      </div>
    </div>
  </xh-approval>

  <xh-approval class="approval-axes" variant="outline" size="lg">
    <div data-xh-part="root">
      <h3 data-xh-part="title">大档</h3>
      <div data-xh-part="group">
        <div data-xh-part="item" scope-value="write" scope-label="写回改动">
          <span data-xh-part="item-indicator" scope-value="write"></span>
          <span data-xh-part="item-text" scope-value="write">写回改动</span>
        </div>
      </div>
      <div data-xh-part="footer">
        <button data-xh-part="approve-trigger">批准</button>
        <button data-xh-part="deny-trigger">拒绝</button>
      </div>
    </div>
  </xh-approval>
</div>

<script type="module">
  // 授权项是数组，只走 property：五档共用同一份
  for (const gate of document.querySelectorAll(".approval-axes"))
    gate.scopes = [{ value: "write", label: "写回改动" }];
</script>
```

### 拒绝要写理由

requireReason 让用户拒绝时必须写明理由：备注空着就按拒绝或 Escape，焦点落到备注框并标为无效，写上理由再按才拒绝；超时照常按拒绝收口

```vue
<script setup lang="ts">
import {
  XhApprovalApproveTrigger,
  XhApprovalDenyTrigger,
  XhApprovalDescription,
  XhApprovalFooter,
  XhApprovalNote,
  XhApprovalRoot,
  XhApprovalTitle,
} from "@xihan-ui/vue";
import { ref } from "vue";

const decided = ref("");

const translations = { reason: "拒绝理由（必填）", notePlaceholder: "说明为什么不让它做" };
</script>

<template>
  <XhApprovalRoot
    require-reason
    :translations="translations"
    @decision="decided = `${$event.decision}（理由 ${$event.note ?? '无'}）`"
  >
    <XhApprovalTitle>要删除远端分支 release/2.1</XhApprovalTitle>
    <XhApprovalDescription>拒绝时写一句理由，Agent 会据此换个做法。</XhApprovalDescription>
    <XhApprovalNote />
    <XhApprovalFooter>
      <XhApprovalApproveTrigger>批准</XhApprovalApproveTrigger>
      <XhApprovalDenyTrigger>拒绝</XhApprovalDenyTrigger>
    </XhApprovalFooter>
  </XhApprovalRoot>
  <p data-demo-output>判定：{{ decided || "（未判定）" }}</p>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhApprovalApproveTrigger,
  XhApprovalDenyTrigger,
  XhApprovalDescription,
  XhApprovalFooter,
  XhApprovalNote,
  XhApprovalRoot,
  XhApprovalTitle,
} from "@xihan-ui/react";
import { useState } from "react";

const translations = { reason: "拒绝理由（必填）", notePlaceholder: "说明为什么不让它做" };

export default function Demo(): ReactNode {
  const [decided, setDecided] = useState("");

  return (
    <>
      <XhApprovalRoot
        requireReason
        translations={translations}
        onDecision={details => setDecided(`${details.decision}（理由 ${details.note ?? "无"}）`)}
      >
        <XhApprovalTitle>要删除远端分支 release/2.1</XhApprovalTitle>
        <XhApprovalDescription>拒绝时写一句理由，Agent 会据此换个做法。</XhApprovalDescription>
        <XhApprovalNote />
        <XhApprovalFooter>
          <XhApprovalApproveTrigger>批准</XhApprovalApproveTrigger>
          <XhApprovalDenyTrigger>拒绝</XhApprovalDenyTrigger>
        </XhApprovalFooter>
      </XhApprovalRoot>
      <p data-demo-output>{`判定：${decided || "（未判定）"}`}</p>
    </>
  );
}
```

```html
<xh-approval id="approval-reason" require-reason>
  <div data-xh-part="root">
    <h3 data-xh-part="title">要删除远端分支 release/2.1</h3>
    <p data-xh-part="description">拒绝时写一句理由，Agent 会据此换个做法。</p>
    <input data-xh-part="note" />
    <div data-xh-part="footer">
      <button data-xh-part="approve-trigger">批准</button>
      <button data-xh-part="deny-trigger">拒绝</button>
    </div>
  </div>
</xh-approval>
<p id="approval-reason-decision" data-demo-output>判定：（未判定）</p>

<script type="module">
  // 文案是对象，只走 property
  const gate = document.getElementById("approval-reason");
  const line = document.getElementById("approval-reason-decision");
  gate.translations = { reason: "拒绝理由（必填）", notePlaceholder: "说明为什么不让它做" };
  gate.addEventListener("decision", (event) => {
    const { decision, note } = event.detail;
    line.textContent = `判定：${decision}（理由 ${note ?? "无"}）`;
  });
</script>
```

### 批量处理

闸门是单发的，批量是宿主的编排：每条请求一个闸门、判定受控，上面一行放全部批准与全部拒绝；全部批准只收必选项已勾满的那几条（canApproveScopes），没勾满的留着逐条处理

```vue
<script setup lang="ts">
import type { ApprovalDecisionDetails, ApprovalScope, ApprovalStatus } from "@xihan-ui/headless";
import { canApproveScopes } from "@xihan-ui/headless";
import {
  XhApprovalApproveTrigger,
  XhApprovalDenyTrigger,
  XhApprovalDescription,
  XhApprovalFooter,
  XhApprovalGroup,
  XhApprovalItem,
  XhApprovalItemIndicator,
  XhApprovalItemText,
  XhApprovalResult,
  XhApprovalRoot,
  XhApprovalTitle,
  XhButton,
} from "@xihan-ui/vue";
import { computed, ref } from "vue";

interface Request {
  id: string;
  title: string;
  detail: string;
  scopes: ApprovalScope[];
  granted: string[];
  status: ApprovalStatus;
}

const requests = ref<Request[]>([
  { id: "r1", title: "读取 package.json", detail: "只读，不改任何文件。", scopes: [], granted: [], status: "pending" },
  {
    id: "r2",
    title: "运行 pnpm install",
    detail: "会改写 node_modules 与锁文件。",
    scopes: [{ value: "network", label: "访问网络下载依赖", required: true }],
    granted: [],
    status: "pending",
  },
  { id: "r3", title: "写入 src/config.ts", detail: "把超时从 5 秒改成 30 秒。", scopes: [], granted: [], status: "pending" },
]);

const pending = computed(() => requests.value.filter(request => request.status === "pending"));
// 必选项没勾满的批不了：批量批准跳过它们，留给用户逐条处理
const approvable = computed(() => pending.value.filter(request => canApproveScopes(request.scopes, request.granted)));

// 判定受控：闸门报出意图，宿主写回才落定
function decide(request: Request, details: ApprovalDecisionDetails): void {
  request.status = details.decision;
}

function approveAll(): void {
  for (const request of approvable.value)
    request.status = "approved";
}

function denyAll(): void {
  for (const request of pending.value)
    request.status = "denied";
}
</script>

<template>
  <div style="display: grid; gap: 12px; inline-size: 100%">
    <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 8px">
      <XhButton size="sm" :disabled="approvable.length === 0" @click="approveAll">全部批准（{{ approvable.length }}）</XhButton>
      <XhButton size="sm" variant="outline" :disabled="pending.length === 0" @click="denyAll">全部拒绝</XhButton>
    </div>
    <XhApprovalRoot
      v-for="request in requests"
      :key="request.id"
      v-model:granted-scopes="request.granted"
      :request-id="request.id"
      :status="request.status"
      :scopes="request.scopes"
      @decision="decide(request, $event)"
    >
      <XhApprovalTitle>{{ request.title }}</XhApprovalTitle>
      <XhApprovalDescription>{{ request.detail }}</XhApprovalDescription>
      <XhApprovalGroup v-if="request.scopes.length > 0">
        <XhApprovalItem
          v-for="scope in request.scopes"
          :key="scope.value"
          :scope-value="scope.value"
          :scope-label="scope.label"
          :scope-required="scope.required"
        >
          <XhApprovalItemIndicator :scope-value="scope.value" />
          <XhApprovalItemText :scope-value="scope.value">{{ scope.label }}</XhApprovalItemText>
        </XhApprovalItem>
      </XhApprovalGroup>
      <XhApprovalResult>{{ request.status === "approved" ? "已批准" : "已拒绝" }}</XhApprovalResult>
      <XhApprovalFooter>
        <XhApprovalApproveTrigger>批准</XhApprovalApproveTrigger>
        <XhApprovalDenyTrigger>拒绝</XhApprovalDenyTrigger>
      </XhApprovalFooter>
    </XhApprovalRoot>
  </div>
  <span data-demo-output>{{ pending.length }} 项待决</span>
</template>
```

```tsx
import type { ApprovalScope, ApprovalStatus } from "@xihan-ui/headless";
import type { ReactNode } from "react";
import { canApproveScopes } from "@xihan-ui/headless";
import {
  XhApprovalApproveTrigger,
  XhApprovalDenyTrigger,
  XhApprovalDescription,
  XhApprovalFooter,
  XhApprovalGroup,
  XhApprovalItem,
  XhApprovalItemIndicator,
  XhApprovalItemText,
  XhApprovalResult,
  XhApprovalRoot,
  XhApprovalTitle,
  XhButton,
} from "@xihan-ui/react";
import { useState } from "react";

interface Request {
  id: string;
  title: string;
  detail: string;
  scopes: ApprovalScope[];
  granted: string[];
  status: ApprovalStatus;
}

const initial: Request[] = [
  { id: "r1", title: "读取 package.json", detail: "只读，不改任何文件。", scopes: [], granted: [], status: "pending" },
  {
    id: "r2",
    title: "运行 pnpm install",
    detail: "会改写 node_modules 与锁文件。",
    scopes: [{ value: "network", label: "访问网络下载依赖", required: true }],
    granted: [],
    status: "pending",
  },
  { id: "r3", title: "写入 src/config.ts", detail: "把超时从 5 秒改成 30 秒。", scopes: [], granted: [], status: "pending" },
];

export default function Demo(): ReactNode {
  const [requests, setRequests] = useState(initial);
  const update = (id: string, patch: Partial<Request>): void =>
    setRequests(list => list.map(request => (request.id === id ? { ...request, ...patch } : request)));

  const pending = requests.filter(request => request.status === "pending");
  // 必选项没勾满的批不了：批量批准跳过它们，留给用户逐条处理
  const approvable = pending.filter(request => canApproveScopes(request.scopes, request.granted));

  function settleAll(ids: string[], status: ApprovalStatus): void {
    setRequests(list => list.map(request => (ids.includes(request.id) ? { ...request, status } : request)));
  }

  return (
    <>
      <div style={{ display: "grid", gap: "12px", inlineSize: "100%" }}>
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px" }}>
          <XhButton size="sm" disabled={approvable.length === 0} onClick={() => settleAll(approvable.map(request => request.id), "approved")}>
            {`全部批准（${approvable.length}）`}
          </XhButton>
          <XhButton size="sm" variant="outline" disabled={pending.length === 0} onClick={() => settleAll(pending.map(request => request.id), "denied")}>
            全部拒绝
          </XhButton>
        </div>
        {requests.map(request => (
          // 判定受控：闸门报出意图，宿主写回才落定
          <XhApprovalRoot
            key={request.id}
            requestId={request.id}
            status={request.status}
            scopes={request.scopes}
            grantedScopes={request.granted}
            onGrantedScopesChange={details => update(request.id, { granted: details.value })}
            onDecision={details => update(request.id, { status: details.decision })}
          >
            <XhApprovalTitle>{request.title}</XhApprovalTitle>
            <XhApprovalDescription>{request.detail}</XhApprovalDescription>
            {request.scopes.length > 0 && (
              <XhApprovalGroup>
                {request.scopes.map(scope => (
                  <XhApprovalItem key={scope.value} scopeValue={scope.value} scopeLabel={scope.label} scopeRequired={scope.required}>
                    <XhApprovalItemIndicator scopeValue={scope.value} />
                    <XhApprovalItemText scopeValue={scope.value}>{scope.label}</XhApprovalItemText>
                  </XhApprovalItem>
                ))}
              </XhApprovalGroup>
            )}
            <XhApprovalResult>{request.status === "approved" ? "已批准" : "已拒绝"}</XhApprovalResult>
            <XhApprovalFooter>
              <XhApprovalApproveTrigger>批准</XhApprovalApproveTrigger>
              <XhApprovalDenyTrigger>拒绝</XhApprovalDenyTrigger>
            </XhApprovalFooter>
          </XhApprovalRoot>
        ))}
      </div>
      <span data-demo-output>{`${pending.length} 项待决`}</span>
    </>
  );
}
```

```html
<div id="approval-batch" style="display: grid; gap: 12px; inline-size: 100%">
  <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 8px">
    <xh-button size="sm"><button data-xh-part="root" id="approval-batch-approve">全部批准（2）</button></xh-button>
    <xh-button size="sm" variant="outline"><button data-xh-part="root" id="approval-batch-deny">全部拒绝</button></xh-button>
  </div>
  <xh-approval request-id="r1" status="pending">
    <div data-xh-part="root">
      <h3 data-xh-part="title">读取 package.json</h3>
      <p data-xh-part="description">只读，不改任何文件。</p>
      <div data-xh-part="result" hidden></div>
      <div data-xh-part="footer">
        <button data-xh-part="approve-trigger">批准</button>
        <button data-xh-part="deny-trigger">拒绝</button>
      </div>
    </div>
  </xh-approval>
  <xh-approval request-id="r2" status="pending">
    <div data-xh-part="root">
      <h3 data-xh-part="title">运行 pnpm install</h3>
      <p data-xh-part="description">会改写 node_modules 与锁文件。</p>
      <div data-xh-part="group">
        <div data-xh-part="item" scope-value="network" scope-label="访问网络下载依赖" scope-required>
          <span data-xh-part="item-indicator" scope-value="network"></span>
          <span data-xh-part="item-text" scope-value="network">访问网络下载依赖</span>
        </div>
      </div>
      <div data-xh-part="result" hidden></div>
      <div data-xh-part="footer">
        <button data-xh-part="approve-trigger">批准</button>
        <button data-xh-part="deny-trigger">拒绝</button>
      </div>
    </div>
  </xh-approval>
  <xh-approval request-id="r3" status="pending">
    <div data-xh-part="root">
      <h3 data-xh-part="title">写入 src/config.ts</h3>
      <p data-xh-part="description">把超时从 5 秒改成 30 秒。</p>
      <div data-xh-part="result" hidden></div>
      <div data-xh-part="footer">
        <button data-xh-part="approve-trigger">批准</button>
        <button data-xh-part="deny-trigger">拒绝</button>
      </div>
    </div>
  </xh-approval>
</div>
<span id="approval-batch-count" data-demo-output>3 项待决</span>

<script type="module">
  const board = document.getElementById("approval-batch");
  const gates = [...board.querySelectorAll("xh-approval")];
  const count = document.getElementById("approval-batch-count");
  const approveAll = document.getElementById("approval-batch-approve");
  const denyAll = document.getElementById("approval-batch-deny");

  // 每条请求的必选项与已勾选的授权项，由宿主记着
  const required = { r2: ["network"] };
  const granted = new Map(gates.map(gate => [gate.getAttribute("request-id"), []]));
  const canApprove = id => (required[id] ?? []).every(value => granted.get(id).includes(value));

  function settle(gate, status) {
    gate.setAttribute("status", status);
    gate.querySelector('[data-xh-part="result"]').textContent = status === "approved" ? "已批准" : "已拒绝";
  }

  function refresh() {
    const pending = gates.filter(gate => gate.getAttribute("status") === "pending");
    // 必选项没勾满的批不了：批量批准跳过它们，留给用户逐条处理
    const approvable = pending.filter(gate => canApprove(gate.getAttribute("request-id")));
    count.textContent = `${pending.length} 项待决`;
    approveAll.textContent = `全部批准（${approvable.length}）`;
    approveAll.disabled = approvable.length === 0;
    denyAll.disabled = pending.length === 0;
    return { pending, approvable };
  }

  for (const gate of gates) {
    const id = gate.getAttribute("request-id");
    // 判定受控：闸门报出意图，宿主写回才落定
    gate.addEventListener("decision", (event) => {
      settle(gate, event.detail.decision);
      refresh();
    });
    gate.addEventListener("granted-scopes-change", (event) => {
      granted.set(id, event.detail.value);
      refresh();
    });
  }
  approveAll.addEventListener("click", () => {
    for (const gate of refresh().approvable)
      settle(gate, "approved");
    refresh();
  });
  denyAll.addEventListener("click", () => {
    for (const gate of refresh().pending)
      settle(gate, "denied");
    refresh();
  });
  refresh();
</script>
```

## 设计指引

### 何时使用

- Agent 执行写文件、发请求、付费等实际操作前需要用户确认。
- 授权带范围：批准的同时需要说明批准了哪些项。

### 何时不用

- 只需要一句确认时，使用[弹出确认](./popconfirm)。
- 判定结果不影响任何执行时，它不是闸门，应使用提示。

### 相近组件

- [弹出确认](./popconfirm)：用户自己点开的一次就近确认，非模态气泡，点外面或按 Escape 即收起、什么也不判，而审批常驻在会话里，只有批准与拒绝两个出口（Escape 判为拒绝），能超时按拒绝收口，能带勾选式授权范围与拒绝理由；用户自己发起、影响有限的操作只需确认一句时选它。
- [澄清问卷](./question-flow)：执行前一次一题地问几道选择题，可以跳过、可以回到上一题，答完一起提交，而审批只判一件事：批准或拒绝；需求还有几处含糊、要先问清再执行时选它。

### 特性

- 超时一律按拒绝处理，由状态机结构保证，不依赖调用方遵守约定：判定的取值只有批准与拒绝，`expired` 只是显示状态；通往批准的转移只有一条；到期事件只在待决状态有转移，迟到的定时事件静默丢弃。
- 不提供默认超时值，由宿主决定安全策略。时长非有限数或非正数时不启动计时器，停留在待决状态；既不按 0ms 立即到期，也不视为无限期放行。
- 拒绝路径始终可达：状态机层的拒绝不受必选项和任何闸门限制，超时、卸载兜底与宿主的 `deny()` 入口都能落地。拒绝按钮与 Escape 另有一道挂起闸门：判定在途时与批准按钮一起锁定，避免等待宿主响应期间产生第二条判定。
- 勾选与判定是原子的：批准的载荷携带已勾选的授权项，不存在已批准但范围未同步的窗口。
- 备注（`note`）与勾选同批快照，随判定载荷一起发出；为空时不携带该字段。备注不参与必选项是否勾满的判断。
- `requireReason` 让用户拒绝时必须写明理由：备注空着（或只有空白）就按拒绝钮或 Escape，不发判定，焦点移到备注框并标为无效；写上理由再按即拒绝，理由随载荷的 `note` 发出。它只拦人手按的这两条路：超时、卸载兜底与宿主的 `deny()` 不是用户的判定，照常落地；没渲染备注框时也照常拒绝——写不了理由的地方不能拦住拒绝。
- `requestId` 变化即重新进入待决并按新时长重启计时；不为上一轮补发拒绝，旧结果由宿主自行作废。重入时勾选与备注回到各自默认值。
- 判定落定后 `result` 部件才显示，语气随判定变化：批准取成功档，拒绝与超时取危险档。它对读屏隐藏，同一句话由播报区读出一次。
- 两个按钮位于 `actions` 行内，间距与对齐由库统一处理，使用者不需要另写容器。
- 待决时 `pending-indicator` 在右上角显示一颗呼吸的圆点，颜色随语气、缺省取警示色，判定落定即收起；它不占作者排的版面。减弱动效下圆点静止。

### 组合

- 放入[工具调用](./tool-call)的 `approval` 部件位：该位置常驻于开关与详情之间，不会被折叠隐藏。
- 需要弹窗时每个闸门一个[对话框](./dialog)：`role="alertdialog"`、关闭 `closeOnEscape`，并把 `initialFocus` 设为本组件导出的 `APPROVAL_DENY_SELECTOR`。浮层只保留批准与拒绝两个出口，Escape 仍冒泡到闸门并判为拒绝。
- 剩余时间的显示交给[计时器](./timer)，判定权仍由本组件持有。不要把倒计时直接渲染为 `timer` 节点：两套解剖打在同一节点上会互相覆盖，应让 `timer` 作为外层容器。
- 需要连续询问多件事时，使用[步骤条](./steps)或[走马灯](./carousel)串联多个闸门。本组件是单发闸门，`data-state` 的四个值互斥，不表达序号。
- 批量处理（一轮里 Agent 提了好几条请求）：每条请求一个闸门，`status` 受控，上面一行放“全部批准 / 全部拒绝”，由宿主直接写各闸门的 `status`。全部批准只收必选项已勾满的那几条，用 `canApproveScopes(scopes, grantedScopes)` 判，没勾满的留给用户逐条处理；受控写回不再派发 `decision`，批量的判定记录由宿主自己写。批量不做成组件内建：哪几条能一起批、批量是否也要理由，都是宿主的安全策略。
- 需要提供“稍后再说”入口时，该入口由宿主实现，不属于闸门。常见做法是在 `onDecision` 之外另留延后路径，或按上一条把闸门放进对话框；浮层内仍只有批准与拒绝两个出口。

### 最佳实践

- 判定落定后两个按钮都会禁用，浮层不再有出口，宿主必须在判定回调中关闭浮层。
- 卸载即拒绝（`denyOnUnmount`）默认关闭。启用前确认列表换 key、路由切换、热更新等任何一次重新挂载都会替用户发出判定。

### 反模式

- 把超时做成到点自动放行。
- 用可关闭的浮层承载闸门：关闭窗口既不是批准也不是拒绝，闸门会悬空。

## API 参考

### 产物

| 层 | 值 |
| --- | --- |
| 自定义元素 | `<xh-approval>` |
| Vue / React 组件 | `XhApprovalApproveTrigger` `XhApprovalDenyTrigger` `XhApprovalDescription` `XhApprovalFooter` `XhApprovalGroup` `XhApprovalItem` `XhApprovalItemIndicator` `XhApprovalItemText` `XhApprovalLiveRegion` `XhApprovalNote` `XhApprovalPendingIndicator` `XhApprovalResult` `XhApprovalRoot` `XhApprovalTimer` `XhApprovalTitle` |
| Vue 组合式函数 | `useApproval` |
| 状态机 | `approvalMachine` |
| 皮肤 | `@xihan-ui/styles/approval.css` |

### Props

| 属性 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `requestId` | `string` |  | 本轮请求的身份。变化即重新进入待决，并按新时长重新计时。 |
| `status` | `ApprovalStatus` |  | 提供即受控。 |
| `defaultStatus` | `ApprovalStatus` |  |  |
| `timeout` | `number` |  | 超时无人应答时按拒绝收口。默认不提供默认值：替宿主决定安全策略比不决定更危险。 非有限值或非正数同样不启动计时器，既不按 0ms 立即到期，也不视为无限期放行。 |
| `scopes` | `readonly ApprovalScope[]` |  |  |
| `grantedScopes` | `readonly string[]` |  |  |
| `defaultGrantedScopes` | `readonly string[]` |  |  |
| `note` | `string` |  | 附在判定上的一段自由文本。提供即受控。 它只随判定载荷发出，不参与必选项是否全部勾选的判断。 |
| `defaultNote` | `string` |  |  |
| `requireReason` | `boolean` |  | 用户拒绝时必须写明理由（备注非空）。备注空着时按拒绝钮或 Escape 不发判定， 而是把焦点移到备注框并标为无效。只管人手按的这两条路：超时、卸载兜底与宿主的 deny() 不是用户的判定，照常落地；没渲染备注框时也照常拒绝——写不了理由就不能拦住拒绝。 |
| `loading` | `boolean` |  | 判定在途：只阻止重复批准，不阻止拒绝。 |
| `denyOnEscape` | `boolean` |  | Escape 判为拒绝，默认开启。 |
| `denyOnUnmount` | `boolean` |  | 卸载时若仍待决则按拒绝派发一次，默认关闭。 机制成立不等于默认值成立：列表更换 key、路由切换、热更新的任何一次重挂， 都会替用户发出未做过的判定。 |
| `live` | `'polite' \| 'assertive'` |  | 播报档位，默认 polite。 |
| `variant` | `ControlVariant` |  | 形态：outline 描边、subtle 底色分区、ghost 无壳内联。默认 outline。 |
| `tone` | `Tone` |  |  |
| `size` | `Size` |  |  |
| `parts` | `TitleDescriptionParts` |  | 作者实际渲染了哪些部件，由适配器统计；省略即按都在场处理（服务端直出与挂载前）。 title 不在场时不写 aria-labelledby；description 不在场、或渲染了但读不出一句话（判断同 `hasNamingContent`）时不写 aria-describedby。 |
| `translations` | `Partial<ApprovalTranslations>` |  |  |
| `onDecision` | `(details: ApprovalDecisionDetails) => void` |  |  |
| `onGrantedScopesChange` | `(details: ApprovalScopesChangeDetails) => void` |  |  |
| `onNoteChange` | `(details: ApprovalNoteChangeDetails) => void` |  |  |

### ApprovalScope

`scopes` 的元素。

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `value` | `string` | 是 |  |
| `label` | `string` |  |  |
| `required` | `boolean` |  | 必选项：未全部勾选时不能批准。 |
| `disabled` | `boolean` |  |  |

### 事件

自定义元素将载荷放在 `detail`；Vue 使用同名 emit；React 用 `on` 加驼峰事件名的回调（如 `open-change` 对应 `onOpenChange`），参数即载荷。

| 事件 | 载荷 | 说明 |
| --- | --- | --- |
| `decision` | `ApprovalDecisionDetails` | 判定落定；detail 为 `{ requestId, decision, source, scopes }` |
| `granted-scopes-change` | `ApprovalScopesChangeDetails` | 勾选的授权项变化；detail 为 `{ value: string[] }` |
| `note-change` | `ApprovalNoteChangeDetails` | 备注变化；detail 为 `{ value: string }` |

### 插槽

仅列出带载荷的插槽。

| Vue 组件 | 插槽 | 载荷 | 说明 |
| --- | --- | --- | --- |
| `XhApprovalItem` | `default` | `ApprovalScopeSlotProps` |  |
| `XhApprovalRoot` | `default` | `ApprovalRootSlotProps` |  |

### React 适配器 props

只列各组件自己声明的那些：继承自 `ComponentPropsWithRef` 的 DOM 属性不在其中，根组件上与上面 Props 表同名的也不重复列。Vue 的对应物是上面的插槽表。

| React 组件 | 属性 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `XhApprovalItem` | `scopeValue` | `string` | 是 | 该项授权范围的取值。 |
| `XhApprovalItem` | `scopeLabel` | `string` |  |  |
| `XhApprovalItem` | `scopeRequired` | `boolean` |  | 必选项：未全部勾选时无法批准。 |
| `XhApprovalItem` | `scopeDisabled` | `boolean` |  |  |
| `XhApprovalItem` | `children` | `SlotChildren<ApprovalScopeSlotProps>` |  |  |
| `XhApprovalItemIndicator` | `scopeValue` | `string` | 是 |  |
| `XhApprovalItemText` | `scopeValue` | `string` | 是 |  |
| `XhApprovalRoot` | `children` | `SlotChildren<ApprovalRootSlotProps>` |  |  |

### 状态

公开状态写入 `data-state`。

| 部件 | 取值 |
| --- | --- |
| `root` | 'pending' \| 'approved' \| 'denied' \| 'expired' |
| `pending-indicator` | 'pending' \| 'approved' \| 'denied' \| 'expired' |
| `item` | 'checked' \| 'unchecked' |
| `item-indicator` | 'checked' \| 'unchecked' |
| `note` | 'pending' \| 'approved' \| 'denied' \| 'expired' |
| `timer` | 'pending' \| 'approved' \| 'denied' \| 'expired' |
| `result` | 'pending' \| 'approved' \| 'denied' \| 'expired' |
| `approve-trigger` | 'pending' \| 'approved' \| 'denied' \| 'expired' |
| `deny-trigger` | 'pending' \| 'approved' \| 'denied' \| 'expired' |

以下名称仅用于内部状态机。

**状态**：`pending` · `approved` · `denied` · `expired`

**事件**：`APPROVE` · `PENDING.RENDERED` · `DENY` · `SCOPE.TOGGLE` · `SCOPE.SET` · `NOTE.SET` · `after.timeout` · `CONTROLLED.PENDING` · `CONTROLLED.APPROVE` · `CONTROLLED.DENY` · `CONTROLLED.EXPIRE` · `REQUEST.RESET` · `PRESS.START` · `PRESS.END` · `REASON.PROMPT`

**判据**：`isStatusControlled` · `canApprove` · `isEditable` · `canApproveControlled` · `canPress`

### connect API

`getXxxProps()` 返回对应部件的宿主属性。

| 成员 | 类型 | 说明 |
| --- | --- | --- |
| `status` | `ApprovalStatus` |  |
| `settled` | `boolean` | 已判定：两个按钮都收起出口。 |
| `loading` | `boolean` |  |
| `grantedScopes` | `string[]` |  |
| `note` | `string` | 备注中的文字；未填写时为空串。 |
| `canApprove` | `boolean` | 必选项是否全部勾选。 |
| `reasonMissing` | `boolean` | 要求写理由而备注还空着：此时用户按拒绝只会把焦点带到备注框。 |
| `announcement` | `string` | 按 status 选出的播报文本；关闭 announce 时作者不渲染该部件即可。 |
| `approve` | `() => void` |  |
| `deny` | `() => void` |  |
| `setGrantedScopes` | `(next: string[]) => void` |  |
| `setNote` | `(next: string) => void` |  |
| `isScopeGranted` | `(value: string) => boolean` |  |
| `getRootProps` | `() => T['element']` |  |
| `getPendingIndicatorProps` | `() => T['element']` | 待决时的呼吸点：判过即收，对读屏隐藏。 |
| `getTitleProps` | `() => T['element']` |  |
| `getDescriptionProps` | `() => T['element']` |  |
| `getLiveRegionProps` | `() => T['element']` |  |
| `getGroupProps` | `() => T['element']` |  |
| `getItemProps` | `(scope: ApprovalScope) => T['element']` |  |
| `getItemIndicatorProps` | `(scope: ApprovalScope) => T['element']` |  |
| `getItemTextProps` | `(scope: ApprovalScope) => T['element']` |  |
| `getNoteProps` | `() => T['input']` |  |
| `getTimerProps` | `() => T['element']` |  |
| `getResultProps` | `() => T['element']` |  |
| `getFooterProps` | `() => T['element']` |  |
| `getApproveTriggerProps` | `() => T['button']` |  |
| `getDenyTriggerProps` | `() => T['button']` |  |

## 无障碍

### 交互模式

键盘约定参照 WAI-ARIA APG 的[复选框（Checkbox）模式](https://www.w3.org/WAI/ARIA/apg/patterns/checkbox/)。各部件实际的角色与属性见下方「ARIA」一节。什么是 APG 模式见[无障碍与 WAI-ARIA](../concepts/accessibility)，本库怎么在真实浏览器里核对见[无障碍与键盘规格](../guide/a11y)。

### 键盘

| 按键 | 生效条件 | 行为 |
| --- | --- | --- |
| `Enter` / `Space` | 焦点在批准按钮上，待决、必选项已勾满、且不在挂起中 | 判为批准，载荷带上已勾选的授权项 |
| `Enter` / `Space` | 焦点在拒绝按钮上，待决且不在挂起中 | 判为拒绝 |
| `Space` | 焦点在授权项上，待决且该项未禁用 | 勾选或取消该项。Enter 刻意不参与，与原生复选框一致 |
| `Enter` / `Space` | 按住批准或拒绝按钮，待决且不在挂起中；批准还要必选项已勾满 | 按住期间该钮投影 data-pressed，与指针 :active 同一副按压面（text 档定尺按钮，按下缩放并换底）；抬起、失焦、判定落定或转入挂起撤下 |
| `Space` | 按住授权项，待决、不在挂起中且该项未禁用 | 按住期间该行投影 data-pressed，与指针 :active 同一副按压面（row 档只换面不缩放）；抬起或失焦撤下。Enter 不是复选框的激活键，不进按压面 |
| `Escape` | 焦点在闸门内，待决、未挂起、且开启 denyOnEscape | 判为拒绝。它不是关闭：本组件不提供不作答的出口 |
| `Enter` / `Space` / `Escape` | 开了 requireReason、备注框在场且还空着，焦点在拒绝按钮上（Escape 则焦点在闸门内） | 不判定，焦点移到备注框并标为无效（aria-invalid）；写上理由后再按即判为拒绝，理由随载荷的 note 发出 |

### ARIA

以下属性由 `connect` 生成。

| 部件 | 属性 | 值 |
| --- | --- | --- |
| `root` | `aria-describedby` | `description` 部件的 id（条件成立时才出现） |
| `root` | `aria-labelledby` | `title` 部件的 id（条件成立时才出现） |
| `root` | `role` | 'group' |
| `pending-indicator` | `aria-hidden` | 'true' |
| `live-region` | `aria-atomic` | 'true' |
| `live-region` | `aria-live` | props.live |
| `group` | `aria-label` | translations.scopes |
| `group` | `role` | 'group' |
| `item` | `aria-checked` | 'true' \| 'false' |
| `item` | `aria-disabled` | 'true' \| 'false' |
| `item` | `aria-required` | 'true' \| 'false' |
| `item` | `role` | 'checkbox' |
| `item-indicator` | `aria-hidden` | 'true' |
| `note` | `aria-invalid` | 'true'（条件成立时才出现） |
| `note` | `aria-label` | translations.reason \| translations.note |
| `note` | `aria-required` | 'true'（条件成立时才出现） |
| `timer` | `aria-hidden` | 'true' |
| `result` | `aria-hidden` | 'true' |
| `approve-trigger` | `aria-busy` | 'true'（条件成立时才出现） |
| `approve-trigger` | `aria-disabled` | 'true' \| 'false' |
| `approve-trigger` | `aria-label` | translations.approve |
| `deny-trigger` | `aria-busy` | 'true'（条件成立时才出现） |
| `deny-trigger` | `aria-disabled` | 'true' \| 'false' |
| `deny-trigger` | `aria-label` | translations.deny |

- 闸门是 `role=group`，由标题命名、由说明描述。
- 待决时批准键使用 `aria-disabled` 而不是原生 `disabled`：保持可聚焦，读屏可以读出不可用的原因。
- 授权项是 `role=checkbox`，各占一个 Tab 停靠点，只响应 `Space`，与原生复选框一致。
- 剩余时间、结果条与待决的呼吸点都对读屏隐藏：逐秒变化的数字进入活动区域会持续打断，判定结果与截止事件由播报区各读出一次。
- 备注取 `translations.note` 作为可访问名称（默认 `Note`），占位文字取 `translations.notePlaceholder`。开了 `requireReason` 时名字换成 `translations.reason`（默认 `Reason for denial`）并带 `aria-required`，缺理由按过拒绝后带 `aria-invalid`。

## 样式参考

### 皮肤

`@xihan-ui/styles/approval.css` 按 `[data-scope="approval"][data-part="root"]` 部件选择器书写，发布产物以挂载类 `.xh-scope-approval` 代替其中的 data-scope（特异性相同），位于 `xihan.components` 层。覆盖样式使用 `xihan.overrides`，部件选择器照常可用。

`forced-colors: active` 下另有一套规则：颜色交给系统，边框与状态标记改用系统色关键字。

### 数据属性

由 `connect` 生成；条件不成立时不输出无值属性。

| 部件 | 属性 | 值 |
| --- | --- | --- |
| `root` | `data-loading` | ''（条件成立时才出现） |
| `root` | `data-size` | props.size |
| `root` | `data-state` | 'pending' \| 'approved' \| 'denied' \| 'expired' |
| `root` | `data-tone` | props.tone |
| `root` | `data-variant` | props.variant |
| `pending-indicator` | `data-state` | 'pending' \| 'approved' \| 'denied' \| 'expired' |
| `live-region` | `data-xh-visually-hidden` | '' |
| `item` | `data-disabled` | ''（条件成立时才出现） |
| `item` | `data-pressed` | ''（条件成立时才出现） |
| `item` | `data-state` | 'checked' \| 'unchecked' |
| `item` | `data-value` | item.value |
| `item` | `data-xh-action-control` | '' |
| `item` | `data-xh-action-display` | 'always' |
| `item` | `data-xh-action-profile` | 'row' |
| `item` | `data-xh-action-size` | 'sm' \| 'md' \| 'lg' |
| `item` | `data-xh-action-variant` | 'ghost' |
| `item-indicator` | `data-state` | 'checked' \| 'unchecked' |
| `item-indicator` | `data-xh-glyph` | '' |
| `item-text` | `data-value` | item.value |
| `note` | `data-invalid` | ''（条件成立时才出现） |
| `note` | `data-state` | 'pending' \| 'approved' \| 'denied' \| 'expired' |
| `timer` | `data-state` | 'pending' \| 'approved' \| 'denied' \| 'expired' |
| `result` | `data-state` | 'pending' \| 'approved' \| 'denied' \| 'expired' |
| `result` | `data-tone` | 'success' \| 'danger'（条件成立时才出现） |
| `footer` | `data-loading` | ''（条件成立时才出现） |
| `footer` | `data-xh-loading-ring` | '' |
| `approve-trigger` | `data-disabled` | ''（条件成立时才出现） |
| `approve-trigger` | `data-loading` | ''（条件成立时才出现） |
| `approve-trigger` | `data-pressed` | ''（条件成立时才出现） |
| `approve-trigger` | `data-state` | 'pending' \| 'approved' \| 'denied' \| 'expired' |
| `approve-trigger` | `data-tone` | props.tone |
| `approve-trigger` | `data-xh-action-control` | '' |
| `approve-trigger` | `data-xh-action-display` | 'always' |
| `approve-trigger` | `data-xh-action-profile` | 'text' |
| `approve-trigger` | `data-xh-action-size` | 'sm' \| 'md' \| 'lg' |
| `approve-trigger` | `data-xh-action-variant` | 'solid' |
| `approve-trigger` | `data-xh-ink-surface` | '' |
| `deny-trigger` | `data-disabled` | ''（条件成立时才出现） |
| `deny-trigger` | `data-loading` | ''（条件成立时才出现） |
| `deny-trigger` | `data-pressed` | ''（条件成立时才出现） |
| `deny-trigger` | `data-state` | 'pending' \| 'approved' \| 'denied' \| 'expired' |
| `deny-trigger` | `data-xh-action-control` | '' |
| `deny-trigger` | `data-xh-action-display` | 'always' |
| `deny-trigger` | `data-xh-action-profile` | 'text' |
| `deny-trigger` | `data-xh-action-size` | 'sm' \| 'md' \| 'lg' |
| `deny-trigger` | `data-xh-action-variant` | 'outline' |

<!-- xh-component-tokens:start -->
### CSS 变量

本组件公开覆盖槽由独立皮肤的实际消费位生成；默认来源、作用部件和状态均与 CSS 同源。

| 变量 | 部件 | CSS 属性 | 状态 | 默认来源 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `--xh-approval-action-font-size` | `approve-trigger`<br>`deny-trigger` | `font-size` | `default` | `--xh-text-label-size` | approval 的 approve-trigger、deny-trigger 部件 font-size 覆盖槽。 |
| `--xh-approval-action-font-weight` | `approve-trigger`<br>`deny-trigger` | `font-weight` | `default` | `--xh-text-label-weight` | approval 的 approve-trigger、deny-trigger 部件 font-weight 覆盖槽。 |
| `--xh-approval-action-h` | `approve-trigger`<br>`deny-trigger` | `block-size`<br>`min-block-size` | `default`<br>`xh-action-profile=row` | `--xh-_approval-action-h` | approval 的 approve-trigger、deny-trigger 部件 block-size、min-block-size 覆盖槽。 |
| `--xh-approval-action-px` | `approve-trigger`<br>`deny-trigger` | `padding-inline` | `default` | `--xh-_approval-action-px` | approval 的 approve-trigger、deny-trigger 部件 padding-inline 覆盖槽。 |
| `--xh-approval-action-radius` | `approve-trigger`<br>`deny-trigger` | `border-radius` | `default` | `--xh-shape-control` | approval 的 approve-trigger、deny-trigger 部件 border-radius 覆盖槽。 |
| `--xh-approval-approve-bg` | `approve-trigger` | `--xh-ink-surface`<br>`background-color` | `default`<br>`focus-visible`<br>`loading`<br>`xh-ink-surface` | `--xh-_action-variant-bg-loading`<br>`--xh-_action-variant-bg-rest` | approval 的 approve-trigger 部件 --xh-ink-surface、background-color 覆盖槽。 |
| `--xh-approval-approve-bg-hover` | `approve-trigger` | `background-color` | `disabled`<br>`hover`<br>`loading`<br>`not([data-disabled])`<br>`not([data-loading])` | `--xh-_action-variant-bg-hover` | approval 的 approve-trigger 部件 background-color 覆盖槽。 |
| `--xh-approval-approve-bg-off` | `approve-trigger` | `--xh-ink-surface`<br>`background-color` | `disabled`<br>`xh-ink-surface` | `--xh-_action-variant-bg-disabled` | approval 的 approve-trigger 部件 --xh-ink-surface、background-color 覆盖槽。 |
| `--xh-approval-approve-fg` | `approve-trigger` | `color` | `default`<br>`disabled`<br>`focus-visible`<br>`hover`<br>`is(:active, [data-pressed])`<br>`loading`<br>`not([data-disabled])`<br>`not([data-loading])`<br>`pressed` | `--xh-_action-variant-fg-hover`<br>`--xh-_action-variant-fg-loading`<br>`--xh-_action-variant-fg-pressed`<br>`--xh-_action-variant-fg-rest` | approval 的 approve-trigger 部件 color 覆盖槽。 |
| `--xh-approval-approve-shadow` | `approve-trigger` | `box-shadow` | `default`<br>`disabled`<br>`hover`<br>`is(:active, [data-pressed])`<br>`loading`<br>`not([data-disabled])`<br>`not([data-loading])`<br>`pressed` | `--xh-_highlight-tone` | approval 的 approve-trigger 部件 box-shadow 覆盖槽。 |
| `--xh-approval-bg` | `root` | `background` | `default`<br>`variant=subtle` | `--xh-bg-subtle`<br>`--xh-bg-surface` | approval 的 root 部件 background 覆盖槽。 |
| `--xh-approval-border` | `root` | `border`<br>`border-color` | `default`<br>`tone` | `--xh-_tone-border-control`<br>`--xh-border-default` | approval 的 root 部件 border、border-color 覆盖槽。 |
| `--xh-approval-border-settled` | `root` | `border-color` | `not([data-state='pending'])`<br>`state=pending` | `--xh-border-default` | approval 的 root 部件 border-color 覆盖槽。 |
| `--xh-approval-deny-bg` | `deny-trigger` | `--xh-ink-surface`<br>`background-color` | `default`<br>`focus-visible`<br>`xh-ink-surface` | `--xh-_action-variant-bg-rest` | approval 的 deny-trigger 部件 --xh-ink-surface、background-color 覆盖槽。 |
| `--xh-approval-deny-bg-hover` | `deny-trigger` | `background-color` | `disabled`<br>`hover`<br>`loading`<br>`not([data-disabled])`<br>`not([data-loading])` | `--xh-_action-variant-bg-hover` | approval 的 deny-trigger 部件 background-color 覆盖槽。 |
| `--xh-approval-deny-bg-off` | `deny-trigger` | `--xh-ink-surface`<br>`background-color` | `disabled`<br>`xh-ink-surface` | `--xh-_action-variant-bg-disabled` | approval 的 deny-trigger 部件 --xh-ink-surface、background-color 覆盖槽。 |
| `--xh-approval-deny-border` | `deny-trigger` | `border`<br>`border-color` | `default`<br>`focus-visible` | `--xh-_action-variant-border-rest` | approval 的 deny-trigger 部件 border、border-color 覆盖槽。 |
| `--xh-approval-deny-border-off` | `deny-trigger` | `border-color` | `disabled` | `--xh-_action-variant-border-disabled` | approval 的 deny-trigger 部件 border-color 覆盖槽。 |
| `--xh-approval-deny-fg` | `deny-trigger` | `color` | `default`<br>`disabled`<br>`focus-visible`<br>`hover`<br>`is(:active, [data-pressed])`<br>`loading`<br>`not([data-disabled])`<br>`not([data-loading])`<br>`pressed` | `--xh-_action-variant-fg-hover`<br>`--xh-_action-variant-fg-pressed`<br>`--xh-_action-variant-fg-rest` | approval 的 deny-trigger 部件 color 覆盖槽。 |
| `--xh-approval-description-fg` | `description` | `color` | `default` | `--xh-fg-muted` | approval 的 description 部件 color 覆盖槽。 |
| `--xh-approval-description-font-size` | `description` | `font-size` | `default` | `--xh-text-secondary-size` | approval 的 description 部件 font-size 覆盖槽。 |
| `--xh-approval-footer-gap` | `footer` | `gap` | `default` | `--xh-space-2` | approval 的 footer 部件 gap 覆盖槽。 |
| `--xh-approval-gap` | `root` | `gap` | `default` | `--xh-_approval-gap` | approval 的 root 部件 gap 覆盖槽。 |
| `--xh-approval-group-gap` | `group` | `gap` | `default` | `--xh-space-1` | approval 的 group 部件 gap 覆盖槽。 |
| `--xh-approval-icon-size` | `root` | `--xh-icon-size` | `default` | `--xh-_approval-icon-size` | approval 的 root 部件 --xh-icon-size 覆盖槽。 |
| `--xh-approval-indicator-bg-checked` | `item-indicator` | `background` | `state=checked` | `--xh-bg-brand` | approval 的 item-indicator 部件 background 覆盖槽。 |
| `--xh-approval-indicator-border` | `item-indicator` | `border` | `default` | `--xh-border-control` | approval 的 item-indicator 部件 border 覆盖槽。 |
| `--xh-approval-indicator-border-checked` | `item-indicator` | `border-color` | `state=checked` | `--xh-bg-brand` | approval 的 item-indicator 部件 border-color 覆盖槽。 |
| `--xh-approval-indicator-fg` | `item-indicator` | `color` | `default` | `--xh-fg-on-brand` | approval 的 item-indicator 部件 color 覆盖槽。 |
| `--xh-approval-indicator-icon-size` | `item-indicator` | `--xh-icon-size` | `default` | `--xh-_approval-indicator-glyph` | approval 的 item-indicator 部件 --xh-icon-size 覆盖槽。 |
| `--xh-approval-indicator-radius` | `item-indicator` | `border-radius` | `default` | `--xh-shape-inset` | approval 的 item-indicator 部件 border-radius 覆盖槽。 |
| `--xh-approval-indicator-size` | `item-indicator` | `--xh-icon-size`<br>`block-size`<br>`inline-size` | `default` | `--xh-control-indicator-size` | approval 的 item-indicator 部件 --xh-icon-size、block-size、inline-size 覆盖槽。 |
| `--xh-approval-item-bg-hover` | `item` | `background-color` | `disabled`<br>`hover`<br>`loading`<br>`not([data-disabled])`<br>`not([data-loading])` | `--xh-_action-variant-bg-hover` | approval 的 item 部件 background-color 覆盖槽。 |
| `--xh-approval-item-font-size` | `item` | `font-size` | `default` | `--xh-_approval-item-font-size` | approval 的 item 部件 font-size 覆盖槽。 |
| `--xh-approval-item-gap` | `item` | `gap` | `default` | `--xh-space-1_5` | approval 的 item 部件 gap 覆盖槽。 |
| `--xh-approval-item-px` | `item` | `padding-inline` | `default` | `--xh-space-2` | approval 的 item 部件 padding-inline 覆盖槽。 |
| `--xh-approval-item-py` | `item` | `padding-block` | `xh-action-profile=row` | `--xh-space-1` | approval 的 item 部件 padding-block 覆盖槽。 |
| `--xh-approval-item-radius` | `item` | `border-radius` | `default` | `--xh-_action-profile-radius` | approval 的 item 部件 border-radius 覆盖槽。 |
| `--xh-approval-item-text-fg` | `item-text` | `color` | `default` | `--xh-fg-muted` | approval 的 item-text 部件 color 覆盖槽。 |
| `--xh-approval-item-text-fg-checked` | `item`<br>`item-text` | `color` | `state=checked` | `--xh-fg-default` | approval 的 item、item-text 部件 color 覆盖槽。 |
| `--xh-approval-loading-duration` | `footer` | `animation` | `xh-loading-ring` | `--xh-motion-loop-spin` | approval 的 footer 部件 animation 覆盖槽。 |
| `--xh-approval-note-bg` | `note` | `background` | `default` | `--xh-bg-field` | approval 的 note 部件 background 覆盖槽。 |
| `--xh-approval-note-bg-disabled` | `note` | `background` | `disabled` | `--xh-bg-subtle` | approval 的 note 部件 background 覆盖槽。 |
| `--xh-approval-note-bg-focus` | `note` | `background` | `focus-within` | `--xh-bg-surface` | approval 的 note 部件 background 覆盖槽。 |
| `--xh-approval-note-bg-invalid` | `note` | `background` | `invalid` | `--xh-bg-field-invalid` | approval 的 note 部件 background 覆盖槽。 |
| `--xh-approval-note-border` | `note` | `border` | `default` | `--xh-border-control` | approval 的 note 部件 border 覆盖槽。 |
| `--xh-approval-note-border-disabled` | `note` | `border-color` | `disabled` | `--xh-border-default` | approval 的 note 部件 border-color 覆盖槽。 |
| `--xh-approval-note-border-focus` | `note` | `border-color`<br>`box-shadow` | `focus-within` | `--xh-border-control-focus` | approval 的 note 部件 border-color、box-shadow 覆盖槽。 |
| `--xh-approval-note-border-hover` | `note` | `border-color` | `hover`<br>`invalid`<br>`not(:disabled, :focus, [data-invalid])` | `--xh-border-strong` | approval 的 note 部件 border-color 覆盖槽。 |
| `--xh-approval-note-border-invalid` | `note` | `border-color` | `invalid` | `--xh-border-invalid` | approval 的 note 部件 border-color 覆盖槽。 |
| `--xh-approval-note-fg` | `note` | `color` | `default` | `--xh-fg-default` | approval 的 note 部件 color 覆盖槽。 |
| `--xh-approval-note-font-size` | `note` | `font-size` | `default` | `--xh-_approval-note-font-size` | approval 的 note 部件 font-size 覆盖槽。 |
| `--xh-approval-note-px` | `note` | `padding-inline` | `default` | `--xh-space-2` | approval 的 note 部件 padding-inline 覆盖槽。 |
| `--xh-approval-note-py` | `note` | `padding-block` | `default` | `--xh-space-1_5` | approval 的 note 部件 padding-block 覆盖槽。 |
| `--xh-approval-note-radius` | `note` | `border-radius` | `default` | `--xh-shape-control` | approval 的 note 部件 border-radius 覆盖槽。 |
| `--xh-approval-p` | `pending-indicator`<br>`root` | `inset-block-start`<br>`inset-inline-end`<br>`padding` | `default` | `--xh-_approval-p` | approval 的 pending-indicator、root 部件 inset-block-start、inset-inline-end、padding 覆盖槽。 |
| `--xh-approval-pending-indicator-bg` | `pending-indicator` | `background` | `default` | `--xh-_tone-soft` | approval 的 pending-indicator 部件 background 覆盖槽。 |
| `--xh-approval-pending-indicator-radius` | `pending-indicator` | `border-radius` | `default` | `--xh-shape-circle` | approval 的 pending-indicator 部件 border-radius 覆盖槽。 |
| `--xh-approval-pending-indicator-size` | `pending-indicator` | `block-size`<br>`inline-size` | `default` | `--xh-space-2` | approval 的 pending-indicator 部件 block-size、inline-size 覆盖槽。 |
| `--xh-approval-radius` | `root` | `border-radius` | `default` | `--xh-shape-surface` | approval 的 root 部件 border-radius 覆盖槽。 |
| `--xh-approval-result-bg` | `result` | `background` | `default` | `--xh-_tone-subtle` | approval 的 result 部件 background 覆盖槽。 |
| `--xh-approval-result-bg-denied` | `result` | `background` | `is([data-state='denied'], [data-state='expired'])`<br>`state=denied`<br>`state=expired` | `--xh-_tone-subtle` | approval 的 result 部件 background 覆盖槽。 |
| `--xh-approval-result-fg` | `result` | `color` | `default` | `--xh-_tone-fg` | approval 的 result 部件 color 覆盖槽。 |
| `--xh-approval-result-fg-denied` | `result` | `color` | `is([data-state='denied'], [data-state='expired'])`<br>`state=denied`<br>`state=expired` | `--xh-_tone-fg` | approval 的 result 部件 color 覆盖槽。 |
| `--xh-approval-result-font-size` | `result` | `font-size` | `default` | `--xh-text-caption-size` | approval 的 result 部件 font-size 覆盖槽。 |
| `--xh-approval-result-font-weight` | `result` | `font-weight` | `default` | `--xh-font-weight-medium` | approval 的 result 部件 font-weight 覆盖槽。 |
| `--xh-approval-result-gap` | `result` | `gap` | `default` | `--xh-space-1` | approval 的 result 部件 gap 覆盖槽。 |
| `--xh-approval-result-h` | `result` | `min-block-size` | `default` | `--xh-chip-h-sm` | approval 的 result 部件 min-block-size 覆盖槽。 |
| `--xh-approval-result-px` | `result` | `padding-inline` | `default` | `--xh-space-1_5` | approval 的 result 部件 padding-inline 覆盖槽。 |
| `--xh-approval-result-py` | `result` | `padding-block` | `default` | `0` | approval 的 result 部件 padding-block 覆盖槽。 |
| `--xh-approval-result-radius` | `result` | `border-radius` | `default` | `--xh-shape-control` | approval 的 result 部件 border-radius 覆盖槽。 |
| `--xh-approval-shadow` | `root` | `box-shadow` | `default` | `none` | approval 的 root 部件 box-shadow 覆盖槽。 |
| `--xh-approval-timer-fg` | `timer` | `color` | `default` | `--xh-fg-muted` | approval 的 timer 部件 color 覆盖槽。 |
| `--xh-approval-timer-font-size` | `timer` | `font-size` | `default` | `--xh-text-caption-size` | approval 的 timer 部件 font-size 覆盖槽。 |
| `--xh-approval-title-fg` | `title` | `color` | `default` | `--xh-fg-default` | approval 的 title 部件 color 覆盖槽。 |
| `--xh-approval-title-font-size` | `title` | `font-size` | `default` | `--xh-text-label-size` | approval 的 title 部件 font-size 覆盖槽。 |
| `--xh-approval-title-font-weight` | `title` | `font-weight` | `default` | `--xh-font-weight-medium` | approval 的 title 部件 font-weight 覆盖槽。 |
<!-- xh-component-tokens:end -->

### 动效

动效角色：按压 · 状态 · 出现 · 列表 · 循环（见[动效规范](../design/motion#角色)）。

可覆盖的动效槽：`--xh-approval-loading-duration`。

共享关键帧 `xh-breathe` · `xh-breathe-halo` · `xh-fade-out` · `xh-item-in` · `xh-pop-in` 由 `family/motion.css` 提供，皮肤 `@import` 它，单独引入仍成立；`background-color` · `border-color` · `color` 走 `transition` 过渡。时长与缓动读[动效令牌](../guide/motion)，改令牌即改全局节奏。

`prefers-reduced-motion: reduce` 下本组件另有降级规则。

### RTL

皮肤用逻辑属性排布（`inline-start` 一族），`dir="rtl"` 下自动镜像。
