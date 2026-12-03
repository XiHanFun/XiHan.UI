来源：https://ui.docs.xihanfun.com/guide/ai

# AI 对话内核

`@xihan-ui/chat-stream` 把大模型的流式响应变成一棵可以直接渲染的消息树：读 SSE、把协议帧归一成事件、把事件归约成消息的 parts，再由会话容器管住分支、重试、续写与运行状态。它不碰 DOM、不依赖任何框架（运行时只依赖 `@xihan-ui/core`），Vue、React、Web Components 与原生 JavaScript 用的是同一份。

> 图：SSE 字节流经拆帧、归一、归约变成消息的 parts，会话容器把它们收成快照交给界面；createHttpSseTransport 包住前三步

## 概念

### 一条回复为什么不是一个字符串

早期的对话界面把助手回复当成一段不断变长的文本。现在的模型一轮里会交替产出几种东西：思考过程、正文、工具调用（先流入参、再给结果、中间可能要人批准）、引用来源、附件与结构化数据。把它们拼进一个字符串，界面就只能靠正则去猜哪段是什么。

所以消息由一组 **part** 组成，每个 part 有自己的 `type`。界面按类型分流：正文交给[流式 Markdown](/runtime/markdown)，工具调用交给审批与状态徽标，来源交给[引用来源](/components/citation)，思考过程折叠起来。

### 流式输出的三个难点

| 难点 | 不处理会怎样 | 本包的做法 |
| --- | --- | --- |
| 增量到达 | 每个 token 都整条重算，或增量落错位置（正文和思考交错时尤其容易） | 每个流式块有一个 `BlockKey`，增量按键找回原位 |
| 随时中断 | 停止、断网、超时后消息停在半截，状态不知该记成什么 | 结束方式记在消息的 `status` 上：`complete`、`aborted`、`error`，开着的块统一收尾 |
| 一轮不止一种结果 | 重新生成覆盖掉旧回复，用户想对比、想切回去做不到 | 会话是一棵树，重新生成与编辑重发都留下分支 |

SSE（Server-Sent Events）是浏览器原生支持的服务端单向推送格式：一个长连接的 HTTP 响应，正文按 `data:` 行和空行分帧。它比 WebSocket 简单，经得起普通的 HTTP 代理与鉴权，是流式对话最常见的载体。格式本身见 [MDN：使用服务器发送事件](https://developer.mozilla.org/zh-CN/docs/Web/API/Server-sent_events/Using_server-sent_events)。

### 何时用、何时别用

| 场景 | 建议 |
| --- | --- |
| 后端按 Data Stream v1 协议推 SSE | 直接用 `createHttpSseTransport` + `createThreadStore`，开箱即用 |
| 后端是别的协议（WebSocket、自定义 SSE 帧） | 自己实现一个 `Transport`，会话容器与界面不用改，见下文「扩展与二次开发」 |
| 已经有自己的会话状态管理，只想要解析能力 | 只用 `createSseReader`、`normalizeDataStreamV1` 与 `reduceEvent` 三个纯函数，状态放进自己的 store |
| 一问一答、不需要流式 | 用不着本包，一次 `fetch` 拿完整结果即可 |

## 安装

```bash
pnpm add @xihan-ui/chat-stream
# 渲染正文与代码时再装这两个（按需）
pnpm add @xihan-ui/markdown @xihan-ui/code-highlight
```

## 快速开始

最小的接法只有三步：建传输、建会话容器、订阅快照。

```ts
import { createHttpSseTransport, createThreadStore } from "@xihan-ui/chat-stream";

const transport = createHttpSseTransport({ url: "/api/chat" });
const store = createThreadStore({ transport });

store.subscribe((snapshot) => {
  // snapshot.messages：当前路径上的消息；snapshot.status：idle / submitted / streaming / error
  render(snapshot);
});

store.submit("用一句话介绍你自己");
```

快照在两次发布之间保持同一个对象引用，所以三端都能用各自最自然的方式接进来：

::: code-group

```ts [Vue]
import type { ThreadSnapshot } from "@xihan-ui/chat-stream";
import { createHttpSseTransport, createThreadStore } from "@xihan-ui/chat-stream";
import { onScopeDispose, shallowRef } from "vue";

export function useThread(url: string) {
  const store = createThreadStore({ transport: createHttpSseTransport({ url }) });
  const snapshot = shallowRef<ThreadSnapshot>(store.getSnapshot());
  const off = store.subscribe((next) => {
    snapshot.value = next;
  });
  onScopeDispose(() => {
    off();
    store.dispose();
  });
  return { store, snapshot };
}
```

```tsx [React]
import { createHttpSseTransport, createThreadStore } from "@xihan-ui/chat-stream";
import { useEffect, useState, useSyncExternalStore } from "react";

export function useThread(url: string) {
  const [store] = useState(() => createThreadStore({ transport: createHttpSseTransport({ url }) }));
  const snapshot = useSyncExternalStore(store.subscribe, store.getSnapshot);
  useEffect(() => () => store.dispose(), [store]);
  return { store, snapshot };
}
```

```ts [Web Components]
import { createHttpSseTransport, createThreadStore } from "@xihan-ui/chat-stream";

const store = createThreadStore({ transport: createHttpSseTransport({ url: "/api/chat" }) });
const feed = document.querySelector("xh-message-feed")!;

function render() {
  const { messages, status } = store.getSnapshot();
  feed.setAttribute("status", status); // 消息流的 status 与快照同一套取值
  // 按 messages 增删条目，略
}

store.subscribe(render);
render();
```

:::

下面这个示例的传输是本地模拟的，界面上的重新生成、编辑重发、切换分支、失败重试与截断续写各对应会话容器上的一个方法：

```vue
<script setup lang="ts">
import type { Transport, UIMessage } from "@xihan-ui/chat-stream";
import { asBlockKey, createThreadStore } from "@xihan-ui/chat-stream";
import {
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CopyIcon,
  PencilIcon,
  PlayIcon,
  RefreshIcon,
  RotateRightIcon,
} from "@xihan-ui/icons";
import {
  XhButton,
  XhClipboardRoot,
  XhIcon,
  XhMessageFeedItem,
  XhMessageFeedItemLabel,
  XhMessageFeedList,
  XhMessageFeedPendingIndicator,
  XhMessageFeedRoot,
  XhMessageFeedViewport,
  XhTextFieldControl,
  XhTextFieldInput,
  XhTextFieldLabel,
  XhTextFieldRoot,
  XhToolbarItem,
  XhToolbarRoot,
} from "@xihan-ui/vue";
import { onBeforeUnmount, ref, shallowRef } from "vue";

function textOf(message: UIMessage): string {
  return message.parts.map(part => (part.type === "text" ? part.text : "")).join("");
}
function errorOf(message: UIMessage): string {
  return message.parts.map(part => (part.type === "error" ? part.errorText : "")).join("");
}

// 演示用的传输：按提问拼一段回复逐字吐出。接真实后端时换成 createHttpSseTransport，
// 请求里的 trigger 与 messageId 告诉服务端这一轮是新提问、重新生成、重试、编辑还是续写
const drafts = [
  (q: string) => `关于「${q}」：先确认范围，再列出依赖，最后逐项核对，每一步做完都留一条记录。`,
  (q: string) => `换个角度看「${q}」：把不确定的部分先问清楚，其余照清单推进，卡住就回到第一步。`,
  (q: string) => `简短版：围绕「${q}」，先做最小可行的那一步，再按反馈补齐。`,
];
// 每条回复本该写完的全文：续写从截断处接着吐
const fullText = new Map<string, string>([["a1", "发布前冻结改动、跑完回归，发布后盯住告警。"]]);
let replies = 0;
const failNext = ref(false);

function wait(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    const timer = window.setTimeout(resolve, ms);
    // 取消时不抛：传输按约定自己收手，结束方式由会话容器记为 aborted
    signal.addEventListener("abort", () => {
      window.clearTimeout(timer);
      resolve();
    }, { once: true });
  });
}

const transport: Transport = {
  async* stream(request, signal) {
    await wait(400, signal);
    if (signal.aborted)
      return;
    if (failNext.value) {
      failNext.value = false;
      yield { kind: "error", errorText: "网络中断，这一轮没有完成。", receivedTime: Date.now() };
      return;
    }
    const last = request.messages[request.messages.length - 1]!;
    let text: string;
    if (request.trigger === "continue") {
      text = (fullText.get(last.id) ?? "").slice(textOf(last).length);
    }
    else {
      replies += 1;
      const id = `reply-${replies}`;
      text = drafts[(replies - 1) % drafts.length]!(textOf(last));
      fullText.set(id, text);
      yield { kind: "message-start", messageId: id, role: "assistant", receivedTime: Date.now() };
    }
    const block = asBlockKey("text");
    yield { kind: "text-start", block, receivedTime: Date.now() };
    for (let i = 0; i < text.length; i += 2) {
      await wait(80, signal);
      if (signal.aborted)
        return;
      yield { kind: "text-delta", block, delta: text.slice(i, i + 2), receivedTime: Date.now() };
    }
    yield { kind: "text-end", block, receivedTime: Date.now() };
    yield { kind: "finish", receivedTime: Date.now() };
  },
};

const store = createThreadStore({
  transport,
  messages: [
    { id: "q1", role: "user", parts: [{ type: "text", text: "怎么准备一次发布？" }] },
    { id: "a1", role: "assistant", status: "complete", parts: [{ type: "text", text: "发布前冻结改动、跑完回归，发布后盯住告警。" }] },
  ],
});
const snapshot = shallowRef(store.getSnapshot());
const unsubscribe = store.subscribe((next) => {
  snapshot.value = next;
});
onBeforeUnmount(() => {
  unsubscribe();
  store.dispose();
});

const followUps = ["发布前要冻结哪些改动？", "回滚预案怎么写？"];
let asked = 0;
function ask(): void {
  store.submit(followUps[asked % followUps.length]!);
  asked += 1;
}

// 编辑：改写的那条留在原位，新写法成为同一位置上的另一个分支
const editing = ref<string | null>(null);
const draft = ref("");
function startEdit(message: UIMessage): void {
  editing.value = message.id;
  draft.value = textOf(message);
}
function send(id: string): void {
  if (draft.value.trim() !== "")
    store.edit(id, draft.value.trim());
  editing.value = null;
}

const running = (): boolean => snapshot.value.status === "submitted" || snapshot.value.status === "streaming";
const isLast = (index: number): boolean => index === snapshot.value.messages.length - 1;
</script>

<template>
  <div style="display: grid; gap: 12px; inline-size: 100%">
    <XhMessageFeedRoot :count="snapshot.messages.length" :status="snapshot.status" style="block-size: 360px">
      <XhMessageFeedViewport>
        <XhMessageFeedList>
          <XhMessageFeedItem
            v-for="(message, index) in snapshot.messages"
            :key="message.id"
            :item-id="message.id"
            :item-index="index"
            :item-role="message.role === 'user' ? 'user' : 'assistant'"
            :item-streaming="message.status === 'streaming'"
          >
            <XhMessageFeedItemLabel>{{ message.role === "user" ? "我" : "助手" }}</XhMessageFeedItemLabel>

            <div v-if="editing === message.id" style="display: grid; gap: 8px">
              <XhTextFieldRoot v-model:value="draft">
                <XhTextFieldLabel>改写这条提问</XhTextFieldLabel>
                <XhTextFieldControl>
                  <XhTextFieldInput />
                </XhTextFieldControl>
              </XhTextFieldRoot>
              <div style="display: flex; gap: 8px">
                <XhButton size="sm" @click="send(message.id)">发送</XhButton>
                <XhButton size="sm" variant="ghost" @click="editing = null">取消</XhButton>
              </div>
            </div>
            <template v-else>
              <div>{{ textOf(message) }}</div>
              <div v-if="message.status === 'error'">{{ errorOf(message) }}</div>
              <div v-else-if="message.status === 'aborted'">（已停止）</div>

              <!-- 动作条只在这条写完之后出现：生成中的那条没有可操作的内容 -->
              <XhToolbarRoot
                v-if="message.status !== 'streaming'"
                size="sm"
                :aria-label="message.role === 'user' ? '提问操作' : '回复操作'"
              >
                <!-- 复制交给剪贴板：根的插槽给出 copy 与 copied，按钮仍是工具条的一项，方向键照常走到它 -->
                <XhClipboardRoot v-if="message.role === 'assistant' && textOf(message) !== ''" v-slot="{ copy, copied }" :value="textOf(message)">
                  <XhToolbarItem value="copy" type="button" @click="copy">
                    <XhIcon :icon="copied ? CheckIcon : CopyIcon" /> {{ copied ? "已复制" : "复制" }}
                  </XhToolbarItem>
                </XhClipboardRoot>
                <XhToolbarItem
                  v-if="message.role === 'assistant' && message.status !== 'error'"
                  value="regenerate"
                  type="button"
                  :disabled="running()"
                  @click="store.regenerate(message.id)"
                >
                  <XhIcon :icon="RefreshIcon" /> 重新生成
                </XhToolbarItem>
                <XhToolbarItem
                  v-if="message.role === 'user'"
                  value="edit"
                  type="button"
                  :disabled="running()"
                  @click="startEdit(message)"
                >
                  <XhIcon :icon="PencilIcon" /> 编辑
                </XhToolbarItem>
                <XhToolbarItem
                  v-if="message.status === 'error' && isLast(index)"
                  value="retry"
                  type="button"
                  @click="store.retry()"
                >
                  <XhIcon :icon="RotateRightIcon" /> 重试
                </XhToolbarItem>
                <XhToolbarItem
                  v-if="message.status === 'aborted' && isLast(index)"
                  value="continue"
                  type="button"
                  @click="store.continue(message.id)"
                >
                  <XhIcon :icon="PlayIcon" /> 续写
                </XhToolbarItem>
                <!-- 分支切换：同一位置上有几条候选，就能在它们之间来回换 -->
                <template v-if="(snapshot.branches[message.id]?.count ?? 1) > 1">
                  <XhToolbarItem
                    value="previous"
                    type="button"
                    aria-label="上一个版本"
                    :disabled="running() || snapshot.branches[message.id]!.index === 0"
                    @click="store.selectBranch(message.id, snapshot.branches[message.id]!.index - 1)"
                  >
                    <XhIcon :icon="ChevronLeftIcon" style="scale: var(--xh-direction-sign) 1" />
                  </XhToolbarItem>
                  <span>{{ snapshot.branches[message.id]!.index + 1 }} / {{ snapshot.branches[message.id]!.count }}</span>
                  <XhToolbarItem
                    value="next"
                    type="button"
                    aria-label="下一个版本"
                    :disabled="running() || snapshot.branches[message.id]!.index === snapshot.branches[message.id]!.count - 1"
                    @click="store.selectBranch(message.id, snapshot.branches[message.id]!.index + 1)"
                  >
                    <XhIcon :icon="ChevronRightIcon" style="scale: var(--xh-direction-sign) 1" />
                  </XhToolbarItem>
                </template>
              </XhToolbarRoot>
            </template>
          </XhMessageFeedItem>
        </XhMessageFeedList>
        <XhMessageFeedPendingIndicator />
      </XhMessageFeedViewport>
    </XhMessageFeedRoot>

    <div style="display: flex; flex-wrap: wrap; gap: 8px">
      <XhButton :disabled="running()" @click="ask">追问一句</XhButton>
      <XhButton variant="outline" :disabled="!running()" @click="store.stop()">停止</XhButton>
      <XhButton variant="ghost" :disabled="failNext" @click="failNext = true">
        {{ failNext ? "下一轮会失败" : "让下一轮失败" }}
      </XhButton>
    </div>
  </div>
</template>
```

```tsx
import type { ThreadSnapshot, ThreadStore, Transport, UIMessage } from "@xihan-ui/chat-stream";
import type { ReactNode } from "react";
import { asBlockKey, createThreadStore } from "@xihan-ui/chat-stream";
import {
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CopyIcon,
  PencilIcon,
  PlayIcon,
  RefreshIcon,
  RotateRightIcon,
} from "@xihan-ui/icons";
import {
  XhButton,
  XhClipboardRoot,
  XhIcon,
  XhMessageFeedItem,
  XhMessageFeedItemLabel,
  XhMessageFeedList,
  XhMessageFeedPendingIndicator,
  XhMessageFeedRoot,
  XhMessageFeedViewport,
  XhTextFieldControl,
  XhTextFieldInput,
  XhTextFieldLabel,
  XhTextFieldRoot,
  XhToolbarItem,
  XhToolbarRoot,
} from "@xihan-ui/react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

function textOf(message: UIMessage): string {
  return message.parts.map(part => (part.type === "text" ? part.text : "")).join("");
}
function errorOf(message: UIMessage): string {
  return message.parts.map(part => (part.type === "error" ? part.errorText : "")).join("");
}

// 演示用的传输：按提问拼一段回复逐字吐出。接真实后端时换成 createHttpSseTransport，
// 请求里的 trigger 与 messageId 告诉服务端这一轮是新提问、重新生成、重试、编辑还是续写
const drafts = [
  (q: string) => `关于「${q}」：先确认范围，再列出依赖，最后逐项核对，每一步做完都留一条记录。`,
  (q: string) => `换个角度看「${q}」：把不确定的部分先问清楚，其余照清单推进，卡住就回到第一步。`,
  (q: string) => `简短版：围绕「${q}」，先做最小可行的那一步，再按反馈补齐。`,
];

function wait(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    const timer = window.setTimeout(resolve, ms);
    // 取消时不抛：传输按约定自己收手，结束方式由会话容器记为 aborted
    signal.addEventListener("abort", () => {
      window.clearTimeout(timer);
      resolve();
    }, { once: true });
  });
}

function createDemoTransport(shouldFail: () => boolean): Transport {
  // 每条回复本该写完的全文：续写从截断处接着吐
  const fullText = new Map<string, string>([["a1", "发布前冻结改动、跑完回归，发布后盯住告警。"]]);
  let replies = 0;
  return {
    async* stream(request, signal) {
      await wait(400, signal);
      if (signal.aborted)
        return;
      if (shouldFail()) {
        yield { kind: "error", errorText: "网络中断，这一轮没有完成。", receivedTime: Date.now() };
        return;
      }
      const last = request.messages[request.messages.length - 1]!;
      let text: string;
      if (request.trigger === "continue") {
        text = (fullText.get(last.id) ?? "").slice(textOf(last).length);
      }
      else {
        replies += 1;
        const id = `reply-${replies}`;
        text = drafts[(replies - 1) % drafts.length]!(textOf(last));
        fullText.set(id, text);
        yield { kind: "message-start", messageId: id, role: "assistant", receivedTime: Date.now() };
      }
      const block = asBlockKey("text");
      yield { kind: "text-start", block, receivedTime: Date.now() };
      for (let i = 0; i < text.length; i += 2) {
        await wait(80, signal);
        if (signal.aborted)
          return;
        yield { kind: "text-delta", block, delta: text.slice(i, i + 2), receivedTime: Date.now() };
      }
      yield { kind: "text-end", block, receivedTime: Date.now() };
      yield { kind: "finish", receivedTime: Date.now() };
    },
  };
}

const followUps = ["发布前要冻结哪些改动？", "回滚预案怎么写？"];

function Actions({ store, snapshot, message, index, onEdit }: {
  store: ThreadStore;
  snapshot: ThreadSnapshot;
  message: UIMessage;
  index: number;
  onEdit: () => void;
}): ReactNode {
  const running = snapshot.status === "submitted" || snapshot.status === "streaming";
  const last = index === snapshot.messages.length - 1;
  const branch = snapshot.branches[message.id];
  return (
    <XhToolbarRoot size="sm" aria-label={message.role === "user" ? "提问操作" : "回复操作"}>
      {/* 复制交给剪贴板：根的子函数给出 copy 与 copied，按钮仍是工具条的一项，方向键照常走到它 */}
      {message.role === "assistant" && textOf(message) !== "" && (
        <XhClipboardRoot value={textOf(message)}>
          {({ copy, copied }) => (
            <XhToolbarItem value="copy" type="button" onClick={copy}>
              <XhIcon icon={copied ? CheckIcon : CopyIcon} />
              {copied ? " 已复制" : " 复制"}
            </XhToolbarItem>
          )}
        </XhClipboardRoot>
      )}
      {message.role === "assistant" && message.status !== "error" && (
        <XhToolbarItem value="regenerate" type="button" disabled={running} onClick={() => store.regenerate(message.id)}>
          <XhIcon icon={RefreshIcon} />
          {" 重新生成"}
        </XhToolbarItem>
      )}
      {message.role === "user" && (
        <XhToolbarItem value="edit" type="button" disabled={running} onClick={onEdit}>
          <XhIcon icon={PencilIcon} />
          {" 编辑"}
        </XhToolbarItem>
      )}
      {message.status === "error" && last && (
        <XhToolbarItem value="retry" type="button" onClick={() => store.retry()}>
          <XhIcon icon={RotateRightIcon} />
          {" 重试"}
        </XhToolbarItem>
      )}
      {message.status === "aborted" && last && (
        <XhToolbarItem value="continue" type="button" onClick={() => store.continue(message.id)}>
          <XhIcon icon={PlayIcon} />
          {" 续写"}
        </XhToolbarItem>
      )}
      {/* 分支切换：同一位置上有几条候选，就能在它们之间来回换 */}
      {branch !== undefined && branch.count > 1 && (
        <>
          <XhToolbarItem
            value="previous"
            type="button"
            aria-label="上一个版本"
            disabled={running || branch.index === 0}
            onClick={() => store.selectBranch(message.id, branch.index - 1)}
          >
            <XhIcon icon={ChevronLeftIcon} style={{ scale: "var(--xh-direction-sign) 1" }} />
          </XhToolbarItem>
          <span>{`${branch.index + 1} / ${branch.count}`}</span>
          <XhToolbarItem
            value="next"
            type="button"
            aria-label="下一个版本"
            disabled={running || branch.index === branch.count - 1}
            onClick={() => store.selectBranch(message.id, branch.index + 1)}
          >
            <XhIcon icon={ChevronRightIcon} style={{ scale: "var(--xh-direction-sign) 1" }} />
          </XhToolbarItem>
        </>
      )}
    </XhToolbarRoot>
  );
}

export default function Demo(): ReactNode {
  const [failNext, setFailNext] = useState(false);
  const failRef = useRef(false);
  const [store] = useState(() => createThreadStore({
    transport: createDemoTransport(() => {
      const fail = failRef.current;
      failRef.current = false;
      if (fail)
        setFailNext(false);
      return fail;
    }),
    messages: [
      { id: "q1", role: "user", parts: [{ type: "text", text: "怎么准备一次发布？" }] },
      { id: "a1", role: "assistant", status: "complete", parts: [{ type: "text", text: "发布前冻结改动、跑完回归，发布后盯住告警。" }] },
    ],
  }));
  useEffect(() => () => store.dispose(), [store]);
  const snapshot = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);

  const asked = useRef(0);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const running = snapshot.status === "submitted" || snapshot.status === "streaming";

  // 编辑：改写的那条留在原位，新写法成为同一位置上的另一个分支
  function send(id: string): void {
    if (draft.trim() !== "")
      store.edit(id, draft.trim());
    setEditing(null);
  }

  return (
    <div style={{ display: "grid", gap: "12px", inlineSize: "100%" }}>
      <XhMessageFeedRoot count={snapshot.messages.length} status={snapshot.status} style={{ blockSize: "360px" }}>
        <XhMessageFeedViewport>
          <XhMessageFeedList>
            {snapshot.messages.map((message, index) => (
              <XhMessageFeedItem
                key={message.id}
                itemId={message.id}
                itemIndex={index}
                itemRole={message.role === "user" ? "user" : "assistant"}
                itemStreaming={message.status === "streaming"}
              >
                <XhMessageFeedItemLabel>{message.role === "user" ? "我" : "助手"}</XhMessageFeedItemLabel>
                {editing === message.id
                  ? (
                      <div style={{ display: "grid", gap: "8px" }}>
                        <XhTextFieldRoot value={draft} onValueChange={details => setDraft(details.value)}>
                          <XhTextFieldLabel>改写这条提问</XhTextFieldLabel>
                          <XhTextFieldControl>
                            <XhTextFieldInput />
                          </XhTextFieldControl>
                        </XhTextFieldRoot>
                        <div style={{ display: "flex", gap: "8px" }}>
                          <XhButton size="sm" onClick={() => send(message.id)}>发送</XhButton>
                          <XhButton size="sm" variant="ghost" onClick={() => setEditing(null)}>取消</XhButton>
                        </div>
                      </div>
                    )
                  : (
                      <>
                        <div>{textOf(message)}</div>
                        {message.status === "error" && <div>{errorOf(message)}</div>}
                        {message.status === "aborted" && <div>（已停止）</div>}
                        {/* 动作条只在这条写完之后出现：生成中的那条没有可操作的内容 */}
                        {message.status !== "streaming" && (
                          <Actions
                            store={store}
                            snapshot={snapshot}
                            message={message}
                            index={index}
                            onEdit={() => {
                              setEditing(message.id);
                              setDraft(textOf(message));
                            }}
                          />
                        )}
                      </>
                    )}
              </XhMessageFeedItem>
            ))}
          </XhMessageFeedList>
          <XhMessageFeedPendingIndicator />
        </XhMessageFeedViewport>
      </XhMessageFeedRoot>

      <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
        <XhButton
          disabled={running}
          onClick={() => {
            store.submit(followUps[asked.current % followUps.length]!);
            asked.current += 1;
          }}
        >
          追问一句
        </XhButton>
        <XhButton variant="outline" disabled={!running} onClick={() => store.stop()}>停止</XhButton>
        <XhButton
          variant="ghost"
          disabled={failNext}
          onClick={() => {
            failRef.current = true;
            setFailNext(true);
          }}
        >
          {failNext ? "下一轮会失败" : "让下一轮失败"}
        </XhButton>
      </div>
    </div>
  );
}
```

```html
<div style="display: grid; gap: 12px; inline-size: 100%">
  <xh-message-feed id="message-feed-actions">
    <div data-xh-part="root" style="block-size: 360px">
      <div data-xh-part="viewport">
        <div data-xh-part="list" id="message-feed-actions-list"></div>
        <span data-xh-part="pending-indicator"></span>
      </div>
    </div>
  </xh-message-feed>

  <div style="display: flex; flex-wrap: wrap; gap: 8px">
    <xh-button id="message-feed-actions-ask">
      <button data-xh-part="root">追问一句</button>
    </xh-button>
    <xh-button id="message-feed-actions-stop" variant="outline">
      <button data-xh-part="root">停止</button>
    </xh-button>
    <xh-button id="message-feed-actions-fail" variant="ghost">
      <button data-xh-part="root">让下一轮失败</button>
    </xh-button>
  </div>
</div>

<script type="module">
  import { asBlockKey, createThreadStore } from "@xihan-ui/chat-stream";
  import {
    CheckIcon,
    ChevronLeftIcon,
    ChevronRightIcon,
    CopyIcon,
    PencilIcon,
    PlayIcon,
    RefreshIcon,
    RotateRightIcon,
  } from "@xihan-ui/icons";

  function textOf(message) {
    return message.parts.map(part => (part.type === "text" ? part.text : "")).join("");
  }
  function errorOf(message) {
    return message.parts.map(part => (part.type === "error" ? part.errorText : "")).join("");
  }

  // 演示用的传输：按提问拼一段回复逐字吐出。接真实后端时换成 createHttpSseTransport，
  // 请求里的 trigger 与 messageId 告诉服务端这一轮是新提问、重新生成、重试、编辑还是续写
  const drafts = [
    q => `关于「${q}」：先确认范围，再列出依赖，最后逐项核对，每一步做完都留一条记录。`,
    q => `换个角度看「${q}」：把不确定的部分先问清楚，其余照清单推进，卡住就回到第一步。`,
    q => `简短版：围绕「${q}」，先做最小可行的那一步，再按反馈补齐。`,
  ];
  // 每条回复本该写完的全文：续写从截断处接着吐
  const fullText = new Map([["a1", "发布前冻结改动、跑完回归，发布后盯住告警。"]]);
  let replies = 0;
  let failNext = false;

  function wait(ms, signal) {
    return new Promise((resolve) => {
      const timer = window.setTimeout(resolve, ms);
      // 取消时不抛：传输按约定自己收手，结束方式由会话容器记为 aborted
      signal.addEventListener("abort", () => {
        window.clearTimeout(timer);
        resolve();
      }, { once: true });
    });
  }

  const transport = {
    async* stream(request, signal) {
      await wait(400, signal);
      if (signal.aborted)
        return;
      if (failNext) {
        failNext = false;
        yield { kind: "error", errorText: "网络中断，这一轮没有完成。", receivedTime: Date.now() };
        return;
      }
      const last = request.messages[request.messages.length - 1];
      let text;
      if (request.trigger === "continue") {
        text = (fullText.get(last.id) ?? "").slice(textOf(last).length);
      }
      else {
        replies += 1;
        const id = `reply-${replies}`;
        text = drafts[(replies - 1) % drafts.length](textOf(last));
        fullText.set(id, text);
        yield { kind: "message-start", messageId: id, role: "assistant", receivedTime: Date.now() };
      }
      const block = asBlockKey("text");
      yield { kind: "text-start", block, receivedTime: Date.now() };
      for (let i = 0; i < text.length; i += 2) {
        await wait(80, signal);
        if (signal.aborted)
          return;
        yield { kind: "text-delta", block, delta: text.slice(i, i + 2), receivedTime: Date.now() };
      }
      yield { kind: "text-end", block, receivedTime: Date.now() };
      yield { kind: "finish", receivedTime: Date.now() };
    },
  };

  const store = createThreadStore({
    transport,
    messages: [
      { id: "q1", role: "user", parts: [{ type: "text", text: "怎么准备一次发布？" }] },
      { id: "a1", role: "assistant", status: "complete", parts: [{ type: "text", text: "发布前冻结改动、跑完回归，发布后盯住告警。" }] },
    ],
  });

  const feed = document.getElementById("message-feed-actions");
  const list = document.getElementById("message-feed-actions-list");
  const ask = document.getElementById("message-feed-actions-ask");
  const stop = document.getElementById("message-feed-actions-stop");
  const fail = document.getElementById("message-feed-actions-fail");

  // 正在改写的那条提问：改写的那条留在原位，新写法成为同一位置上的另一个分支
  let editing = null;

  // 图标记录是对象，只能经 icon 属性交给元素，图元铺进 glyph 空壳
  function icon(record) {
    const el = document.createElement("xh-icon");
    el.innerHTML = '<svg data-xh-part="root"><g data-xh-part="glyph"></g></svg>';
    el.icon = record;
    return el;
  }

  // 工具条条目：禁用写 aria-disabled，仍可聚焦、方向键照常走到，点击由这里拦下
  function item(value, content, onClick, disabled = false) {
    const button = document.createElement("button");
    button.type = "button";
    button.setAttribute("data-xh-part", "item");
    button.setAttribute("value", value);
    if (disabled)
      button.setAttribute("aria-disabled", "true");
    button.append(...content);
    button.addEventListener("click", () => {
      if (button.getAttribute("aria-disabled") !== "true")
        onClick();
    });
    return button;
  }

  // 分支切换钮只有图标，名字写在 aria-label 上；左右箭头随书写方向翻转
  function branchItem(value, record, name, onClick, disabled) {
    const glyph = icon(record);
    glyph.firstElementChild.style.scale = "var(--xh-direction-sign) 1";
    const button = item(value, [glyph], onClick, disabled);
    button.setAttribute("aria-label", name);
    return button;
  }

  // 复制交给剪贴板元素，它自带复制钮与「已复制」回落。
  // 两个宿主各接各的角色节点：复制钮归剪贴板管，排在工具条前面，不进工具条的方向键序列
  function clipboard(text) {
    const el = document.createElement("xh-clipboard");
    el.setAttribute("value", text);
    el.setAttribute("size", "sm");
    el.setAttribute("variant", "ghost");
    el.innerHTML = '<div data-xh-part="root"><button data-xh-part="copy-trigger">'
      + '<span data-xh-part="indicator"></span><span data-xh-part="indicator" copied></span>'
      + "</button></div>";
    const [idle, copied] = el.querySelectorAll('[data-xh-part="indicator"]');
    idle.append(icon(CopyIcon), " 复制");
    copied.append(icon(CheckIcon), " 已复制");
    return el;
  }

  function editor(message) {
    const form = document.createElement("div");
    form.style.cssText = "display: grid; gap: 8px";
    form.innerHTML = `<xh-text-field>
      <div data-xh-part="root">
        <label data-xh-part="label">改写这条提问</label>
        <div data-xh-part="control"><input data-xh-part="input" /></div>
      </div>
    </xh-text-field>
    <div style="display: flex; gap: 8px">
      <xh-button size="sm"><button data-xh-part="root">发送</button></xh-button>
      <xh-button size="sm" variant="ghost"><button data-xh-part="root">取消</button></xh-button>
    </div>`;
    let draft = textOf(message);
    const field = form.querySelector("xh-text-field");
    field.setAttribute("default-value", draft);
    field.addEventListener("value-change", (event) => {
      draft = event.detail.value;
    });
    const [send, cancel] = form.querySelectorAll("xh-button");
    send.addEventListener("click", () => {
      editing = null;
      if (draft.trim() !== "")
        store.edit(message.id, draft.trim());
      render();
    });
    cancel.addEventListener("click", () => {
      editing = null;
      render();
    });
    return form;
  }

  function actions(message, { running, last, branch }) {
    const items = [];
    if (message.role === "assistant" && message.status !== "error")
      items.push(item("regenerate", [icon(RefreshIcon), " 重新生成"], () => store.regenerate(message.id), running));
    if (message.role === "user") {
      items.push(item("edit", [icon(PencilIcon), " 编辑"], () => {
        editing = message.id;
        render();
      }, running));
    }
    if (message.status === "error" && last)
      items.push(item("retry", [icon(RotateRightIcon), " 重试"], () => store.retry()));
    if (message.status === "aborted" && last)
      items.push(item("continue", [icon(PlayIcon), " 续写"], () => store.continue(message.id)));
    // 分支切换：同一位置上有几条候选，就能在它们之间来回换
    if ((branch?.count ?? 1) > 1) {
      const position = document.createElement("span");
      position.textContent = `${branch.index + 1} / ${branch.count}`;
      items.push(
        branchItem("previous", ChevronLeftIcon, "上一个版本", () => store.selectBranch(message.id, branch.index - 1), running || branch.index === 0),
        position,
        branchItem("next", ChevronRightIcon, "下一个版本", () => store.selectBranch(message.id, branch.index + 1), running || branch.index === branch.count - 1),
      );
    }

    const row = document.createElement("div");
    row.style.cssText = "display: flex; flex-wrap: wrap; align-items: center; gap: 4px";
    if (message.role === "assistant" && textOf(message) !== "")
      row.append(clipboard(textOf(message)));
    if (items.length > 0) {
      const toolbar = document.createElement("xh-toolbar");
      toolbar.setAttribute("size", "sm");
      const root = document.createElement("div");
      root.setAttribute("data-xh-part", "root");
      root.setAttribute("aria-label", message.role === "user" ? "提问操作" : "回复操作");
      root.append(...items);
      toolbar.append(root);
      row.append(toolbar);
    }
    return row;
  }

  function paint(node, message, state) {
    node.setAttribute("item-role", message.role === "user" ? "user" : "assistant");
    node.toggleAttribute("item-streaming", message.status === "streaming");
    const label = document.createElement("span");
    label.setAttribute("data-xh-part", "item-label");
    label.textContent = message.role === "user" ? "我" : "助手";
    if (editing === message.id) {
      node.replaceChildren(label, editor(message));
      return;
    }
    const content = document.createElement("div");
    content.textContent = textOf(message);
    const parts = [label, content];
    if (message.status === "error" || message.status === "aborted") {
      const note = document.createElement("div");
      note.textContent = message.status === "error" ? errorOf(message) : "（已停止）";
      parts.push(note);
    }
    // 动作条只在这条写完之后出现：生成中的那条没有可操作的内容
    if (message.status !== "streaming")
      parts.push(actions(message, state));
    node.replaceChildren(...parts);
  }

  // 条目按消息 id 留着，只重画快照里变了的那几条：流式输出时别的条目连同焦点原地不动
  const views = new Map();

  function render() {
    // 示例被移出文档就收手：退订并释放会话容器
    if (!feed.isConnected) {
      unsubscribe();
      store.dispose();
      return;
    }
    const snapshot = store.getSnapshot();
    const running = snapshot.status === "submitted" || snapshot.status === "streaming";
    feed.setAttribute("count", String(snapshot.messages.length));
    feed.setAttribute("status", snapshot.status);

    const nodes = snapshot.messages.map((message, index) => {
      const state = { running, last: index === snapshot.messages.length - 1, branch: snapshot.branches[message.id] };
      const key = JSON.stringify([message.status, textOf(message), errorOf(message), state, editing === message.id]);
      let view = views.get(message.id);
      if (!view) {
        view = { node: document.createElement("article"), key: "" };
        view.node.setAttribute("data-xh-part", "item");
        view.node.setAttribute("item-id", message.id);
        views.set(message.id, view);
      }
      view.node.setAttribute("item-index", String(index));
      if (view.key !== key) {
        view.key = key;
        paint(view.node, message, state);
      }
      return view.node;
    });
    // 按快照的顺序落位：已在位的节点不挪，新条目插进去，离开当前路径的摘掉
    nodes.forEach((node, index) => {
      if (list.children[index] !== node)
        list.insertBefore(node, list.children[index] ?? null);
    });
    while (list.children.length > nodes.length)
      list.lastElementChild.remove();
    for (const [id, view] of views) {
      if (!nodes.includes(view.node))
        views.delete(id);
    }

    ask.disabled = running;
    stop.disabled = !running;
    fail.disabled = failNext;
    fail.querySelector("button").textContent = failNext ? "下一轮会失败" : "让下一轮失败";
  }

  const unsubscribe = store.subscribe(render);
  render();

  const followUps = ["发布前要冻结哪些改动？", "回滚预案怎么写？"];
  let asked = 0;
  ask.addEventListener("click", () => {
    store.submit(followUps[asked % followUps.length]);
    asked += 1;
  });
  stop.addEventListener("click", () => store.stop());
  fail.addEventListener("click", () => {
    failNext = true;
    render();
  });
</script>
```

## 详细用法

### 消息模型

```ts
interface UIMessage {
  readonly id: string;
  readonly role: "system" | "user" | "assistant";
  readonly parts: readonly UIMessagePart[];
  readonly metadata?: MessageMetadata;
  /** 父消息 id；第一条为 null；不写时视为数组里的前一条 */
  readonly parentId?: string | null;
  /** 只有助手消息有：streaming / complete / aborted / error */
  readonly status?: MessageStatus;
}
```

全部 part 类型：

| `type` | 类型名 | 字段 | 说明 |
| --- | --- | --- | --- |
| `text` | `TextPart` | `text`、`streaming?` | 正文；`streaming` 为真表示这块还在长 |
| `reasoning` | `ReasoningPart` | `text`、`streaming?`、`startTime?`、`endTime?` | 思考过程；起止时间取收到起止帧的本地毫秒数，可算出「思考了几秒」 |
| `tool` | `ToolPart` | `toolCallId`、`toolName`、`state`、`rawInput`、`input?`、`output?`、`errorText?`、`approval?` | 工具调用，见下文 |
| `file` | `FilePart` | `url`、`mediaType`、`filename?` | 文件；用户消息的附件也用它 |
| `data` | `DataPart` | `name`、`data` | 业务自定义的结构化数据 |
| `source-url` | `SourceUrlPart` | `sourceId`、`url`、`title?`、`anchors?` | 网页来源 |
| `source-document` | `SourceDocumentPart` | `sourceId`、`title?`、`mediaType?`、`anchors?` | 文档来源 |
| `error` | `ErrorPart` | `errorText`、`retryable?` | 这一轮的错误 |
| `step-start` | `StepStartPart` | 无 | 多步运行里一步的起点，可渲染成分隔线 |

工具调用的 `state` 依次是 `input-streaming`（入参还在流，`rawInput` 是累积的 JSON 原文）、`input-available`（入参齐了，`input` 是解析后的值）、`output-available`（有结果）或 `output-error`（失败）。一轮结束时还没拿到结果的工具调用统一记成 `output-error`（不带 `errorText`），界面上不会有永远转圈的徽标。

`approval` 是工具审批状态 `{ approvalId, isAutomatic, status, reason? }`，`status` 的取值是 `pending`、`approved`、`denied`、`expired`。流里的 `tool-approval-request` 帧把它置为 `pending`；用户的决定由宿主经自己的接口回传服务端（例如放进下一次运行的 `body`），会话容器不提供改写审批的方法。审批界面见[审批](/components/approval)。

来源的 `anchors` 是一组 `CitationAnchor { sourceId, quote, offset?: { start, end }, locator? }`，把来源钉到正文里的某段引文上。`SourcePart[]` 可以直接交给[引用来源](/components/citation)组件的 `sources`。Data Stream v1 的来源帧不带锚点，需要锚点时在自己的 `Transport` 里补。

按类型分流时用类型守卫，TypeScript 会顺带收窄类型：

```ts
import { isReasoningPart, isSourcePart, isTextPart, isToolPart } from "@xihan-ui/chat-stream";

for (const part of message.parts) {
  if (isTextPart(part))
    renderMarkdown(part.text, part.streaming);
  else if (isReasoningPart(part))
    renderThinking(part);
  else if (isToolPart(part))
    renderTool(part.toolName, part.state, part.approval);
  else if (isSourcePart(part))
    sources.push(part); // source-url 与 source-document 都命中
}
```

守卫一共七个：`isTextPart`、`isReasoningPart`、`isToolPart`、`isSourcePart`、`isFilePart`、`isDataPart`、`isErrorPart`。`step-start` 没有守卫，直接比 `part.type === "step-start"`。

消息元数据 `MessageMetadata` 的字段：`usage`（`TokenUsage`：`inputTokens`、`outputTokens`、`totalTokens`、`reasoningTokens`、`cachedInputTokens`，都可选）、`cost`（`CostBreakdown`：`currency` 为 ISO 4217 货币代码，`input`、`output`、`total` 可选）、`modelId`、`finishReason`。`finishReason` 为 `length` 表示因长度上限收尾，这样的回复可以续写。

### 传输

`Transport` 是会话容器对接后端的唯一端口：

```ts
interface Transport {
  stream: (req: ChatRequest, signal: AbortSignal) => AsyncIterable<NormalizedEvent>;
}

interface ChatRequest {
  messages: readonly UIMessage[]; // 发给模型的上下文：从根到这一轮的路径
  threadId?: string;
  body?: Record<string, unknown>; // 宿主自定义字段
  trigger?: "submit" | "regenerate" | "retry" | "edit" | "continue";
  messageId?: string; // 重新生成、编辑、续写针对的那条
}
```

内置实现 `createHttpSseTransport(options)` 用 `fetch` 发 POST、读 SSE、按 Data Stream v1 归一：

| 选项 | 缺省 | 说明 |
| --- | --- | --- |
| `url` | 必填 | 接口地址 |
| `headers` | 无 | 返回附加请求头的函数，**每次请求调用一次**，令牌刷新后自然生效 |
| `fetch` | `globalThis.fetch` | 自定义 fetch：加拦截、走代理、写测试替身 |
| `now` | `Date.now` | 时钟，决定事件的 `receivedTime`；测试里换成固定值 |

请求头固定带 `content-type: application/json` 与 `accept: text/event-stream`，再并上 `headers()` 的结果。请求体是：

```json
{ "messages": [], "threadId": "…", "trigger": "submit", "messageId": "…", "...body 的字段": "…" }
```

值为 `undefined` 的字段不会出现在 JSON 里；`body` 最后展开，同名字段会盖掉前面的。模型名、温度、会话 id 这类参数放进 `body`。

`stream()` 不抛异常，错误一律先产出一条事件再结束：

| 情况 | 产出的事件 | 能否重试 |
| --- | --- | --- |
| 调用方取消（`signal` 已中止或 `AbortError`） | `abort`（`reason` 取 `signal.reason`，是字符串时才带） | 不涉及 |
| 网络异常、读流中途出错 | `error` | `retryable: true` |
| HTTP 429 或 5xx | `error`，文案为「AI 流请求失败：HTTP 状态码」 | `retryable: true` |
| 其他非 2xx 状态 | 同上 | `retryable: false` |
| 响应头缺少 `x-vercel-ai-ui-message-stream: v1` | `error`，不读正文 | `retryable: false` |
| 响应没有正文 | `error` | `retryable: false` |

无论怎么结束，响应体都会被取消，不留悬空的连接。这两个协议常量也导出了：`DATA_STREAM_HEADER`（`x-vercel-ai-ui-message-stream`）与 `DATA_STREAM_VERSION`（`v1`），服务端设置响应头时可以复用。

::: tip 服务端要做的事
返回 `content-type: text/event-stream` 与 `x-vercel-ai-ui-message-stream: v1` 两个响应头，正文每帧写一行 `data: <JSON>` 加一个空行，最后写 `data: [DONE]`。帧的完整定义见 [Data Stream 协议说明](https://ai-sdk.dev/docs/ai-sdk-ui/stream-protocol)。服务端接口本身怎么写属于后端话题，见[开发框架站的概念总览](https://framework.docs.xihanfun.com/concepts/)。
:::

### 读 SSE

`createSseReader(body, options?)` 把 `ReadableStream<Uint8Array>` 读成一帧一帧的 `RawFrame { event?, data, id?, receivedTime }`，是一个异步生成器：

- 行尾 `\r\n`、`\n`、`\r` 可以混用；空行分帧。
- 一帧里的多行 `data:` 以换行拼起来；字段冒号后的一个空格会被去掉。
- 以 `:` 开头的注释行（常用作心跳）丢弃；`retry` 与不认识的字段忽略。
- 只有带 `data` 的帧才产出；流结束时没被空行收尾的残帧丢弃。
- 缓冲区超过 8M 个字符仍没有分帧时，发一条诊断警告并丢弃这段，防止异常的服务端撑爆内存。
- 提前 `break` 时会取消底层读取。

选项只有一个 `now`，默认 `Date.now`。

### 协议归一

`normalizeDataStreamV1(frame)` 把一帧变成一条 `NormalizedEvent`，或者返回 `null`（这帧没有对应事件）。全部映射：

| 帧的 `type` | 事件 `kind` | 关键字段 |
| --- | --- | --- |
| `start` | `message-start` | `messageId`，`role` 固定为 `assistant` |
| `text-start` / `text-delta` / `text-end` | 同名 | `id` 成为 `block`，`delta` |
| `reasoning-start` / `reasoning-delta` / `reasoning-end` | 同名 | 同上 |
| `tool-input-start` | `tool-input-start` | `toolCallId`、`toolName` |
| `tool-input-delta` | `tool-input-delta` | `inputTextDelta` 成为 `delta` |
| `tool-input-available` | `tool-input-available` | `toolCallId`、`input`，`toolName` 可选 |
| `tool-output-available` | `tool-output` | `output` |
| `tool-output-error` | `tool-error` | `errorText` |
| `tool-approval-request` | `tool-approval-request` | `approvalId`、`isAutomatic` |
| `source-url` / `source-document` | `source` | 原样成为来源 part |
| `file` | `file` | `url`、`mediaType`、`filename` |
| `start-step` | `step-start` | 无 |
| `message-metadata` | `message-metadata` | `messageMetadata` 整体替换消息的元数据 |
| `error` | `error` | `errorText`；`retryable` 留空 |
| `abort` | `abort` | `reason` |
| `finish` | `finish` | 无 |
| `finish-step` | 无（返回 `null`） | 认得，但不需要事件 |
| `data-<名字>` | `data` | `name` 为去掉前缀的名字，`data`，`transient` |
| 数据为 `[DONE]`（常量 `DATA_STREAM_DONE`） | `finish` | 无 |

不认识的 `type` 发一条诊断警告并返回 `null`；不是 JSON、不是对象或缺 `type` 的帧产出一条 `error`（「AI 流数据帧无法解析」，不可重试），而不是让整条流崩掉。

### 归约

`reduceEvent(state, event)` 是一个纯函数：吃一份状态和一条事件，返回新状态，从不修改旧的。`createReduceState(id, role?, from?)` 建初始状态：

| 参数 | 缺省 | 说明 |
| --- | --- | --- |
| `id` | 必填 | 消息 id；之后的 `message-start` 会用服务端给的 id 替换它 |
| `role` | `"assistant"` | 助手消息从 `status: "streaming"` 起步，其他角色没有 `status` |
| `from` | 无 | 传入即续写：parts 原样保留，若最后一块是正文，本轮第一段正文接到它末尾 |

```ts
import type { ChatRequest } from "@xihan-ui/chat-stream";
import { createReduceState, reduceEvent } from "@xihan-ui/chat-stream";

async function runOnce(request: ChatRequest, signal: AbortSignal) {
  let state = createReduceState("draft-1");
  for await (const event of transport.stream(request, signal))
    state = reduceEvent(state, event);
  return state.message; // status 为 complete / aborted / error
}
```

归约规则：

- 正文与思考按 `BlockKey` 开块、追加、收块。增量落在没开过或已收尾的块上时发诊断警告并丢弃，不会写进别的块。
- 工具调用按 `toolCallId` 登记；服务端没流式吐入参、直接发 `tool-input-available` 且带 `toolName` 时补建工具块。
- `source`、`file`、`data`（非瞬态）、`step-start` 依次追加到末尾；瞬态 `data` 不该进归约，会被警告后丢弃。
- `error` 追加一个 `ErrorPart` 并把助手消息记为 `error`；之后的事件照常归约。
- `finish` 收尾所有开着的块，记为 `complete`；`abort` 同样收尾，记为 `aborted`。已经是 `error` 或 `complete` 的消息不会被后来的 `abort` 改写。

`ReduceState` 里的 `openBlocks`（`BlockIndex`）与 `openTools`（`ToolIndex`）是两张只读 `Map`，记着开着的块在 parts 里的下标。`withEntry(map, key, index)` 与 `withoutEntry(map, key)` 是配套的不可变增删工具，自己写归约扩展时可以复用。`asBlockKey(raw)` 把普通字符串标成 `BlockKey`，自己产出事件时用它。

### 会话容器

`createThreadStore(options)` 把上面几步串起来，并维护整棵会话树：

| 选项 | 缺省 | 说明 |
| --- | --- | --- |
| `transport` | 必填 | 任意 `Transport` 实现 |
| `onData` | 无 | 瞬态 `data` 帧（`transient: true`）的回调 `(name, data)`，这类帧不进 parts，适合进度、状态提示 |
| `generateId` | `xh-msg-1`、`xh-msg-2`… | 本地消息 id 生成器；只保证容器内唯一 |
| `frame` | `requestAnimationFrame` | 帧批处理的调度函数 `{ requestFrame, cancelFrame }`，测试里可换成同步或定时器 |
| `messages` | 无 | 起始消息，用来恢复会话，见下文 |

快照 `ThreadSnapshot`：

| 字段 | 说明 |
| --- | --- |
| `messages` | 当前路径：从第一条往下，每个分叉取选中的那一支 |
| `status` | `idle` 空闲、`submitted` 已发出还没收到第一帧、`streaming` 正在收、`error` 这一轮出错 |
| `error` | 出错时的文案 |
| `branches` | 当前路径上每条消息的 `{ index, count }`：在兄弟里排第几（0 起）、兄弟共几条 |

方法：

| 方法 | 作用 | 不合法时 |
| --- | --- | --- |
| `getSnapshot()` | 取当前快照 | — |
| `subscribe(fn)` | 订阅快照变化，返回退订函数 | — |
| `submit(content, extra?)` | 在当前路径末尾追加用户消息并发起运行；进行中的运行先被取消。`content` 是字符串或 parts | parts 里出现 `text`、`file`、`data` 以外的类型时抛错 |
| `regenerate(messageId?, extra?)` | 对同一提问再要一条候选回复，新回复成为分支并被选中；缺省针对路径上最后一条助手消息 | 指向用户消息或不在当前路径上时抛错 |
| `retry(extra?)` | 撤掉失败的助手回复，从它的父消息重新发起；第一帧之前就失败时从最后一条提问重发 | 没有失败的运行时抛错 |
| `edit(messageId, content, extra?)` | 改写用户消息后重发：新内容作为它的兄弟插在同一位置并被选中 | 指向助手消息时抛错 |
| `continue(messageId?, extra?)` | 在被截断的回复上接着写，新产出接在原有 parts 之后 | 不是路径最后一条、或既没被 `stop` 截断也不是 `finishReason: "length"` 时抛错 |
| `selectBranch(messageId, index)` | 在这条消息所在的兄弟里切到第 `index` 条 | 找不到这条消息或下标越界时抛错 |
| `stop()` | 取消当前运行，保留已产出的 parts，这条回复当场记为 `aborted` | — |
| `clear()` | 清空全部消息与错误，取消进行中的运行 | — |
| `getTree()` | 整棵树，按创建先后排，每条带 `parentId` | — |
| `dispose()` | 取消进行中的运行、清掉全部订阅；之后不再通知 | — |

所有发起运行的方法都接受 `extra: { body? }`，`body` 原样并进这一次的请求体，比如这一次换个模型：

```ts
store.regenerate(undefined, { body: { model: "large" } });
```

#### 会话树

> 图：同一 parentId 下的消息互为分支；regenerate 与 edit 新建分支并选中，选中的一支连成 snapshot.messages

- 渲染时直接铺 `snapshot.messages`。`branches[id].count > 1` 时在这条消息旁显示「‹ 2 / 3 ›」这样的切换器，按钮调 `selectBranch(id, index)`。
- 切回某一支时，它下面沿用那一支上次选中的路径，不会回到第一条。
- 重新生成与编辑重发产生分支；重试不产生分支，失败的回复直接撤掉。
- 请求带着 `trigger` 与 `messageId`，服务端据此区分新提问、重新生成、重试、编辑与续写。续写时 `messages` 的最后一条就是要接着写的那条助手消息，服务端这一轮的 `start` 帧会被忽略，不会把它换成另一条。
- 服务端在 `start` 帧里给的 `messageId` 会替换本地生成的 id。**这个 id 必须在会话里唯一**。与已有消息重复时这一轮按失败结束：`status` 变为 `'error'`，`error` 里写明重复的 id，这条回复保留本地生成的 id 并记为失败，之后可以照常 `retry` 或再提问。

#### 恢复与持久化

`getTree()` 导出整棵树，存起来；下次把它交回 `messages` 选项就能原样恢复，每个分叉缺省选中最后创建的那一支。只有线性历史时可以不写 `parentId`，按数组顺序相连：

```ts
const saved = store.getTree();
localStorage.setItem("thread", JSON.stringify(saved));

const restored = createThreadStore({
  transport,
  messages: JSON.parse(localStorage.getItem("thread") ?? "[]"),
});
```

起始消息里 id 重复、或 `parentId` 指向它之后才出现的消息时，创建时直接抛错。

### 帧批处理与打字机

会话容器内部用 `createFrameBatcher` 把一帧之内的多次更新合并成一次通知，状态切换（提交、结束、出错）则立即通知。这个工具也导出了，自己写容器时可以用：

```ts
import { createFrameBatcher } from "@xihan-ui/chat-stream";

const batcher = createFrameBatcher(() => repaint());
batcher.schedule(); // 一帧内调多少次都只执行一次
batcher.flush(); // 立刻执行待处理的那一次
batcher.cancel(); // 丢掉待处理的那一次
```

没有 `requestAnimationFrame` 的环境（Node、部分测试环境）退化为 `setTimeout(fn, 16)`。

`visibleLength(fullLength, elapsedMs, { mode, charsPerSec? })` 是打字机投影：`mode: "off"` 直接返回全文长度；`mode: "fixed"` 按每秒 `charsPerSec` 个字符匀速推进（缺省 `TYPEWRITER_DEFAULT_CHARS_PER_SEC`，即 60），不超过全文长度。网络常常一次吐一大段、又停顿很久，用它把显示速度抹平：

```ts
import { visibleLength } from "@xihan-ui/chat-stream";

const shown = text.slice(0, visibleLength(text.length, performance.now() - startedAt, { mode: "fixed", charsPerSec: 80 }));
```

时间原点由调用方持有，每帧调用一次即可。

### 与其他包的配合

| 渲染什么 | 用什么 |
| --- | --- |
| 正文 `TextPart` | [流式 Markdown](/runtime/markdown) 切块，[流式正文](/components/markdown-stream)组件渲染 |
| 代码块 | [代码视图](/components/code-view)，着色见[代码着色](/runtime/code-highlight) |
| 消息列表与贴底 | [消息流](/components/message-feed) |
| 输入框 | [提示输入框](/components/prompt-input) |
| 来源与行内引用 | [引用来源](/components/citation) |
| 工具审批 | [审批](/components/approval) |
| 只向下追加的输出 | [日志](/components/log) |

## 进阶与大型项目建议

- **一个会话一个容器**。多会话的应用按会话 id 建容器，切走时 `getTree()` 存档、`dispose()` 释放，切回时用 `messages` 恢复；不要让两个界面共用一个容器又各自 `submit`。
- **鉴权放在 `headers` 函数里**。它每次请求都会调用，令牌刷新后不用重建传输；统一的超时、重试、埋点放进自定义的 `fetch`。
- **id 以服务端为准**。需要把消息写进数据库时，让服务端在 `start` 帧下发持久化 id，前端的 `generateId` 只管草稿阶段。
- **按消息记忆化渲染**。快照每帧都换，但只有正在生成的那条消息的对象会变，其余消息仍是原来的引用，列表项按 `message.id` 做 key 并按引用比较，就只会重渲最后一条。
- **每条消息一个 Markdown 渲染器**。`createStreamRenderer` 有内部缓存，按消息 id 各建一个，并把 `idPrefix` 设成消息 id，脚注锚点才不会串。
- **服务端渲染**。容器本身不碰 DOM，但运行依赖 `fetch` 与帧调度，应在客户端创建；服务端只渲染存档里的历史消息。渲染方式的取舍见[CSR 与 SSR](/concepts/rendering)与[服务端渲染实践](/practice/ssr)。
- **测试**。给 `createHttpSseTransport` 注入 `fetch` 与 `now`，给容器注入同步的 `frame`，整条链路可以在 Node 里确定性地跑。更简单的做法是直接写一个产出固定事件的 `Transport`。

## 扩展与二次开发

### 换一种传输

只要能产出 `NormalizedEvent`，什么协议都行。下面是一个 WebSocket 版本的骨架，服务端每条消息就是一个 Data Stream v1 帧：

```ts
import type { NormalizedEvent, Transport } from "@xihan-ui/chat-stream";
import { normalizeDataStreamV1 } from "@xihan-ui/chat-stream";

export function createWebSocketTransport(url: string): Transport {
  return {
    async* stream(request, signal) {
      const socket = new WebSocket(url);
      const queue: Array<NormalizedEvent | null> = [];
      let wake: (() => void) | undefined;
      const push = (event: NormalizedEvent | null) => {
        queue.push(event);
        wake?.();
      };
      socket.onopen = () => socket.send(JSON.stringify(request));
      socket.onmessage = message => push(normalizeDataStreamV1({ data: String(message.data), receivedTime: Date.now() }));
      socket.onerror = () => push({ kind: "error", errorText: "连接出错", retryable: true, receivedTime: Date.now() });
      socket.onclose = () => push(null);
      signal.addEventListener("abort", () => socket.close(), { once: true });
      while (true) {
        if (queue.length === 0)
          await new Promise<void>(resolve => (wake = resolve));
        const event = queue.shift();
        if (event === null || event === undefined)
          return;
        yield event;
        if (event.kind === "finish" || event.kind === "abort")
          return;
      }
    },
  };
}
```

要点：取消用 `signal`；出错产出 `error` 事件而不是抛异常；流结束时直接返回。会话容器会在流结束后替消息收尾，所以服务端漏发 `finish` 也不会卡住。

### 接另一种 SSE 协议

帧格式不同、但仍是 SSE 时，复用 `createSseReader`，只换归一函数：

```ts
import type { NormalizedEvent, RawFrame, Transport } from "@xihan-ui/chat-stream";
import { asBlockKey, createSseReader } from "@xihan-ui/chat-stream";

function normalizeMyProtocol(frame: RawFrame): NormalizedEvent | null {
  const at = frame.receivedTime;
  if (frame.event === "delta")
    return { kind: "text-delta", block: asBlockKey("main"), delta: frame.data, receivedTime: at };
  if (frame.event === "begin")
    return { kind: "text-start", block: asBlockKey("main"), receivedTime: at };
  if (frame.event === "end")
    return { kind: "finish", receivedTime: at };
  return null;
}

export const transport: Transport = {
  async* stream(request, signal) {
    const response = await fetch("/api/chat", { method: "POST", body: JSON.stringify(request), signal });
    for await (const frame of createSseReader(response.body!)) {
      const event = normalizeMyProtocol(frame);
      if (event !== null)
        yield event;
    }
  },
};
```

这个最小版本没有处理网络错误；正式使用时照内置传输的做法，把异常转成 `error` 或 `abort` 事件。

### 自定义数据 part

服务端发 `data-<名字>` 帧即可携带任意结构化数据，前端不用改协议：

- 不带 `transient` 的进 parts，成为 `{ type: "data", name, data }`，随消息一起保存，适合图表、卡片、表单这类要留在对话里的内容。
- 带 `transient: true` 的只交给 `onData`，不进消息，适合「正在检索第 3 个文档」这种过程提示。

渲染时按 `isDataPart(part)` 与 `part.name` 分派到自己的组件。

### 包一层自己的 hook

大型项目通常会在会话容器外再包一层：注入统一的传输、把快照接进状态管理、在 `subscribe` 里做持久化或埋点。容器的方法都是普通函数，包装时不需要绑定 `this`。

## 常见问题

**请求成功了，消息里却只有一个错误「AI 流协议版本不符」**
服务端没返回 `x-vercel-ai-ui-message-stream: v1` 响应头。传输在读正文之前就检查它，缺了直接报错。

**`stop()` 之后状态是 `idle`，不是 `error`？**
对。停止不是错误：容器回到 `idle`，被截断的那条助手消息记为 `aborted`，可以 `continue()`。

**`retry()` 和 `regenerate()` 有什么区别？**
`retry()` 用于失败的运行，失败的回复会被撤掉，不留分支；`regenerate()` 用于成功的回复，旧回复保留为另一个分支。

**消息 id 怎么变了？**
服务端在 `start` 帧里下发了自己的 id，容器把本地草稿 id 换成了它。以 `message.id` 做列表 key 时，这一次 key 变化会让该条重建一次，属于预期行为。

**可以不用 HTTP 吗？**
可以，实现一个 `Transport` 即可，见上文「换一种传输」。

**`onData` 收不到数据？**
只有 `transient: true` 的 `data-*` 帧才走 `onData`，其余的进了消息的 parts。

## 延伸阅读

- [流式 Markdown](/runtime/markdown)：正文的增量渲染
- [代码着色](/runtime/code-highlight)：代码块的着色端口
- [消息流](/components/message-feed)、[提示输入框](/components/prompt-input)：合起来就是一个最小对话界面
- [MDN：使用服务器发送事件](https://developer.mozilla.org/zh-CN/docs/Web/API/Server-sent_events/Using_server-sent_events)
- [MDN：AbortController](https://developer.mozilla.org/zh-CN/docs/Web/API/AbortController)
- [MDN：for await...of](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Reference/Statements/for-await...of)
- [WHATWG HTML 标准：Server-sent events](https://html.spec.whatwg.org/multipage/server-sent-events.html)
