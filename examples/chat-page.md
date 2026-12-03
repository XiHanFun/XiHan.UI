来源：https://ui.docs.xihanfun.com/examples/chat-page

# 对话页

一条助手回复里同时摆着思考过程、工具调用、流式正文、代码块与批准闸门，外面是消息流与提示输入框。

```vue
<script setup lang="ts">
import type { ApprovalScope, MarkdownBlock } from "@xihan-ui/headless";
import { createStreamRenderer } from "@xihan-ui/markdown";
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
  XhApprovalResult,
  XhApprovalRoot,
  XhApprovalTitle,
  XhAvatarFallback,
  XhAvatarRoot,
  XhCodeViewCode,
  XhCodeViewFileName,
  XhCodeViewHeader,
  XhCodeViewLangLabel,
  XhCodeViewPre,
  XhCodeViewRoot,
  XhMarkdownStreamContent,
  XhMarkdownStreamRoot,
  XhMessageFeedItem,
  XhMessageFeedItemLabel,
  XhMessageFeedList,
  XhMessageFeedRoot,
  XhMessageFeedScrollToEndTrigger,
  XhMessageFeedViewport,
  XhPromptInputInput,
  XhPromptInputRoot,
  XhPromptInputSubmitTrigger,
  XhReasoningContent,
  XhReasoningIndicator,
  XhReasoningLabel,
  XhReasoningRoot,
  XhReasoningTrigger,
  XhTagLabel,
  XhTagRoot,
  XhToolCallContent,
  XhToolCallIndicator,
  XhToolCallLabel,
  XhToolCallOutput,
  XhToolCallRoot,
  XhToolCallStatus,
  XhToolCallTrigger,
} from "@xihan-ui/vue";
import { ref, shallowRef } from "vue";

const answer = `按你给的约束，改动落在**一个文件**里：

- 事件仍从内核发出，视图不新增状态
- 退场那一档交给动效令牌，组件里不写时长
`;

// 渲染器有状态，一个实例只喂同一条消息的全文
const renderer = createStreamRenderer();
const blocks = shallowRef<readonly MarkdownBlock[]>(
  renderer.render(answer, { ended: true }) as readonly MarkdownBlock[],
);

const patch = `export function onClose(reason: CloseReason) {
  if (reason === "escape") return restoreFocus()
  return dismiss()
}`;

const scopes: ApprovalScope[] = [
  { value: "read", label: "读 src/ 下的文件", required: true },
  { value: "write", label: "把这段改动写回去" },
];

const decision = ref("");
const asked = ref<string[]>([]);

// 提示输入框收下的话直接追加到问题列表，不接真实模型
function onSubmit({ value }: { value: string }): void {
  asked.value = [...asked.value, value];
}
</script>

<template>
  <div class="chat-page">
    <XhMessageFeedRoot :count="2 + asked.length" class="chat-page__feed">
      <XhMessageFeedViewport>
        <XhMessageFeedList>
          <XhMessageFeedItem item-id="q1" :item-index="0" item-role="user">
            <XhMessageFeedItemLabel>
              <span class="chat-page__who">
                <XhAvatarRoot size="sm">
                  <XhAvatarFallback>我</XhAvatarFallback>
                </XhAvatarRoot>
                我
              </span>
            </XhMessageFeedItemLabel>
            <p class="chat-page__text">关掉浮层时焦点要还给触发器，这条改动动了哪些地方？</p>
          </XhMessageFeedItem>

          <XhMessageFeedItem item-id="a1" :item-index="1" item-role="assistant">
            <XhMessageFeedItemLabel>
              <span class="chat-page__who">
                <XhAvatarRoot size="sm">
                  <XhAvatarFallback>曦</XhAvatarFallback>
                </XhAvatarRoot>
                助手
                <XhTagRoot size="sm" variant="subtle">
                  <XhTagLabel>已完成</XhTagLabel>
                </XhTagRoot>
              </span>
            </XhMessageFeedItemLabel>

            <div class="chat-page__answer">
              <!-- 想完了：给了起止时刻，名字位自己写成「想了几秒」 -->
              <XhReasoningRoot
                :start-time="0"
                :end-time="2400"
                :translations="{ label: '思考过程', thoughtFor: '想了 {seconds} 秒' }"
              >
                <XhReasoningTrigger>
                  <XhReasoningIndicator />
                  <XhReasoningLabel />
                </XhReasoningTrigger>
                <XhReasoningContent>
                  先确认约束：只读一次文件、不改公开面。再看还焦点这条走的是哪个通路。
                </XhReasoningContent>
              </XhReasoningRoot>

              <XhToolCallRoot phase="output-available">
                <XhToolCallTrigger>
                  <XhToolCallIndicator>&rsaquo;</XhToolCallIndicator>
                  <XhToolCallLabel>grep</XhToolCallLabel>
                  <XhToolCallStatus />
                </XhToolCallTrigger>
                <XhToolCallContent>
                  <XhToolCallOutput>命中 3 处：dialog、drawer、popover 各一处还焦点。</XhToolCallOutput>
                </XhToolCallContent>
              </XhToolCallRoot>

              <XhMarkdownStreamRoot :blocks="blocks">
                <XhMarkdownStreamContent />
              </XhMarkdownStreamRoot>

              <XhCodeViewRoot :code="patch" lang="typescript" file-name="on-close.ts" complete>
                <XhCodeViewHeader>
                  <XhCodeViewFileName />
                  <XhCodeViewLangLabel />
                </XhCodeViewHeader>
                <XhCodeViewPre>
                  <XhCodeViewCode />
                </XhCodeViewPre>
              </XhCodeViewRoot>

              <!-- 闸门常驻在回复末尾：必选项没勾满就批不了 -->
              <XhApprovalRoot
                v-slot="{ status }"
                :scopes="scopes"
                tone="warning"
                @decision="decision = $event.decision === 'approved' ? '已批准' : '已拒绝'"
              >
                <XhApprovalTitle>要动你的工作区</XhApprovalTitle>
                <XhApprovalDescription>写回前先确认这两条范围。</XhApprovalDescription>
                <XhApprovalGroup>
                  <XhApprovalItem
                    v-for="scope in scopes"
                    :key="scope.value"
                    :scope-value="scope.value"
                    :scope-label="scope.label"
                    :scope-required="scope.required"
                  >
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
            </div>
          </XhMessageFeedItem>

          <XhMessageFeedItem
            v-for="(question, index) in asked"
            :key="question"
            :item-id="`q${index + 2}`"
            :item-index="index + 2"
            item-role="user"
          >
            <XhMessageFeedItemLabel>
              <span class="chat-page__who">
                <XhAvatarRoot size="sm">
                  <XhAvatarFallback>我</XhAvatarFallback>
                </XhAvatarRoot>
                我
              </span>
            </XhMessageFeedItemLabel>
            <p class="chat-page__text">{{ question }}</p>
          </XhMessageFeedItem>
        </XhMessageFeedList>
      </XhMessageFeedViewport>
      <XhMessageFeedScrollToEndTrigger />
    </XhMessageFeedRoot>

    <XhPromptInputRoot :translations="{ input: '接着问点什么' }" @submit="onSubmit">
      <XhPromptInputInput rows="1" placeholder="接着问点什么…" />
      <XhPromptInputSubmitTrigger />
    </XhPromptInputRoot>
  </div>

  <p data-demo-output>批准闸门：{{ decision || "（未决定）" }}</p>
</template>

<style scoped>
.chat-page {
  display: flex;
  flex-direction: column;
  gap: var(--xh-space-3);
  inline-size: 100%;
  block-size: 520px;
}

.chat-page__feed {
  flex: 1;
  min-block-size: 0;
}

.chat-page__who {
  display: inline-flex;
  align-items: center;
  gap: var(--xh-space-2);
}

.chat-page__text {
  margin: 0;
}

/* 一条回复里的五件东西竖着排，节奏由同一个间距档定 */
.chat-page__answer {
  display: flex;
  flex-direction: column;
  gap: var(--xh-space-3);
}
</style>
```

```tsx
import type { ApprovalScope, MarkdownBlock, PromptInputSubmitDetails } from "@xihan-ui/headless";
import type { CSSProperties, ReactNode } from "react";
import { createStreamRenderer } from "@xihan-ui/markdown";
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
  XhApprovalResult,
  XhApprovalRoot,
  XhApprovalTitle,
  XhAvatarFallback,
  XhAvatarRoot,
  XhCodeViewCode,
  XhCodeViewFileName,
  XhCodeViewHeader,
  XhCodeViewLangLabel,
  XhCodeViewPre,
  XhCodeViewRoot,
  XhMarkdownStreamContent,
  XhMarkdownStreamRoot,
  XhMessageFeedItem,
  XhMessageFeedItemLabel,
  XhMessageFeedList,
  XhMessageFeedRoot,
  XhMessageFeedScrollToEndTrigger,
  XhMessageFeedViewport,
  XhPromptInputInput,
  XhPromptInputRoot,
  XhPromptInputSubmitTrigger,
  XhReasoningContent,
  XhReasoningIndicator,
  XhReasoningLabel,
  XhReasoningRoot,
  XhReasoningTrigger,
  XhTagLabel,
  XhTagRoot,
  XhToolCallContent,
  XhToolCallIndicator,
  XhToolCallLabel,
  XhToolCallOutput,
  XhToolCallRoot,
  XhToolCallStatus,
  XhToolCallTrigger,
} from "@xihan-ui/react";
import { useState } from "react";

const answer = `按你给的约束，改动落在**一个文件**里：

- 事件仍从内核发出，视图不新增状态
- 退场那一档交给动效令牌，组件里不写时长
`;

// 渲染器有状态，一个实例只喂同一条消息的全文
const renderer = createStreamRenderer();
const blocks = renderer.render(answer, { ended: true }) as readonly MarkdownBlock[];

const patch = `export function onClose(reason: CloseReason) {
  if (reason === "escape") return restoreFocus()
  return dismiss()
}`;

const scopes: ApprovalScope[] = [
  { value: "read", label: "读 src/ 下的文件", required: true },
  { value: "write", label: "把这段改动写回去" },
];

const pageStyle: CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: "var(--xh-space-3)",
  inlineSize: "100%",
  blockSize: "520px",
};

const feedStyle: CSSProperties = { flex: 1, minBlockSize: 0 };

const whoStyle: CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  gap: "var(--xh-space-2)",
};

const textStyle: CSSProperties = { margin: 0 };

// 一条回复里的五件东西竖着排，节奏由同一个间距档定
const answerStyle: CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: "var(--xh-space-3)",
};

export default function Demo(): ReactNode {
  const [decision, setDecision] = useState("");
  const [asked, setAsked] = useState<string[]>([]);

  // 提示输入框收下的话直接追加到问题列表，不接真实模型
  function onSubmit({ value }: PromptInputSubmitDetails): void {
    setAsked(prev => [...prev, value]);
  }

  return (
    <>
      <div style={pageStyle}>
        <XhMessageFeedRoot count={2 + asked.length} style={feedStyle}>
          <XhMessageFeedViewport>
            <XhMessageFeedList>
              <XhMessageFeedItem itemId="q1" itemIndex={0} itemRole="user">
                <XhMessageFeedItemLabel>
                  <span style={whoStyle}>
                    <XhAvatarRoot size="sm">
                      <XhAvatarFallback>我</XhAvatarFallback>
                    </XhAvatarRoot>
                    我
                  </span>
                </XhMessageFeedItemLabel>
                <p style={textStyle}>关掉浮层时焦点要还给触发器，这条改动动了哪些地方？</p>
              </XhMessageFeedItem>

              <XhMessageFeedItem itemId="a1" itemIndex={1} itemRole="assistant">
                <XhMessageFeedItemLabel>
                  <span style={whoStyle}>
                    <XhAvatarRoot size="sm">
                      <XhAvatarFallback>曦</XhAvatarFallback>
                    </XhAvatarRoot>
                    助手
                    <XhTagRoot size="sm" variant="subtle">
                      <XhTagLabel>已完成</XhTagLabel>
                    </XhTagRoot>
                  </span>
                </XhMessageFeedItemLabel>

                <div style={answerStyle}>
                  {/* 想完了：给了起止时刻，名字位自己写成「想了几秒」 */}
                  <XhReasoningRoot
                    startTime={0}
                    endTime={2400}
                    translations={{ label: "思考过程", thoughtFor: "想了 {seconds} 秒" }}
                  >
                    <XhReasoningTrigger>
                      <XhReasoningIndicator />
                      <XhReasoningLabel />
                    </XhReasoningTrigger>
                    <XhReasoningContent>
                      先确认约束：只读一次文件、不改公开面。再看还焦点这条走的是哪个通路。
                    </XhReasoningContent>
                  </XhReasoningRoot>

                  <XhToolCallRoot phase="output-available">
                    <XhToolCallTrigger>
                      <XhToolCallIndicator>&rsaquo;</XhToolCallIndicator>
                      <XhToolCallLabel>grep</XhToolCallLabel>
                      <XhToolCallStatus />
                    </XhToolCallTrigger>
                    <XhToolCallContent>
                      <XhToolCallOutput>命中 3 处：dialog、drawer、popover 各一处还焦点。</XhToolCallOutput>
                    </XhToolCallContent>
                  </XhToolCallRoot>

                  <XhMarkdownStreamRoot blocks={blocks}>
                    <XhMarkdownStreamContent />
                  </XhMarkdownStreamRoot>

                  <XhCodeViewRoot code={patch} lang="typescript" fileName="on-close.ts" complete>
                    <XhCodeViewHeader>
                      <XhCodeViewFileName />
                      <XhCodeViewLangLabel />
                    </XhCodeViewHeader>
                    <XhCodeViewPre>
                      <XhCodeViewCode />
                    </XhCodeViewPre>
                  </XhCodeViewRoot>

                  {/* 闸门常驻在回复末尾：必选项没勾满就批不了 */}
                  <XhApprovalRoot
                    scopes={scopes}
                    tone="warning"
                    onDecision={details => setDecision(details.decision === "approved" ? "已批准" : "已拒绝")}
                  >
                    {({ status }) => (
                      <>
                        <XhApprovalTitle>要动你的工作区</XhApprovalTitle>
                        <XhApprovalDescription>写回前先确认这两条范围。</XhApprovalDescription>
                        <XhApprovalGroup>
                          {scopes.map(scope => (
                            <XhApprovalItem
                              key={scope.value}
                              scopeValue={scope.value}
                              scopeLabel={scope.label}
                              scopeRequired={scope.required}
                            >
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
                </div>
              </XhMessageFeedItem>

              {asked.map((question, index) => (
                <XhMessageFeedItem
                  key={question}
                  itemId={`q${index + 2}`}
                  itemIndex={index + 2}
                  itemRole="user"
                >
                  <XhMessageFeedItemLabel>
                    <span style={whoStyle}>
                      <XhAvatarRoot size="sm">
                        <XhAvatarFallback>我</XhAvatarFallback>
                      </XhAvatarRoot>
                      我
                    </span>
                  </XhMessageFeedItemLabel>
                  <p style={textStyle}>{question}</p>
                </XhMessageFeedItem>
              ))}
            </XhMessageFeedList>
          </XhMessageFeedViewport>
          <XhMessageFeedScrollToEndTrigger />
        </XhMessageFeedRoot>

        <XhPromptInputRoot translations={{ input: "接着问点什么" }} onSubmit={onSubmit}>
          <XhPromptInputInput rows={1} placeholder="接着问点什么…" />
          <XhPromptInputSubmitTrigger />
        </XhPromptInputRoot>
      </div>

      <p data-demo-output>{`批准闸门：${decision || "（未决定）"}`}</p>
    </>
  );
}
```

```html
<div
  id="chat-page"
  style="
    display: flex;
    flex-direction: column;
    gap: var(--xh-space-3);
    inline-size: 100%;
    block-size: 520px;
  "
>
  <xh-message-feed id="chat-page-feed" count="2" style="flex: 1; min-block-size: 0">
    <!-- 宿主是消息流那一格，滚动发生在它里面：根节点得撑满这一格，视口才有可滚的余量 -->
    <div data-xh-part="root" style="block-size: 100%">
      <div data-xh-part="viewport">
        <div data-xh-part="list">
          <article data-xh-part="item" item-id="q1" item-index="0" item-role="user">
            <span data-xh-part="item-label">
              <span style="display: inline-flex; align-items: center; gap: var(--xh-space-2)">
                <xh-avatar size="sm">
                  <span data-xh-part="root">
                    <span data-xh-part="fallback">我</span>
                  </span>
                </xh-avatar>
                我
              </span>
            </span>
            <p style="margin: 0">关掉浮层时焦点要还给触发器，这条改动动了哪些地方？</p>
          </article>

          <article data-xh-part="item" item-id="a1" item-index="1" item-role="assistant">
            <span data-xh-part="item-label">
              <span style="display: inline-flex; align-items: center; gap: var(--xh-space-2)">
                <xh-avatar size="sm">
                  <span data-xh-part="root">
                    <span data-xh-part="fallback">曦</span>
                  </span>
                </xh-avatar>
                助手
                <xh-tag size="sm" variant="subtle">
                  <span data-xh-part="root">
                    <span data-xh-part="label">已完成</span>
                  </span>
                </xh-tag>
              </span>
            </span>

            <!-- 一条回复里的五件东西竖着排，节奏由同一个间距档定 -->
            <div style="display: flex; flex-direction: column; gap: var(--xh-space-3)">
              <!-- 想完了：给了起止时刻，名字位自己写成「想了几秒」 -->
              <xh-reasoning id="chat-page-reasoning" start-time="0" end-time="2400">
                <div data-xh-part="root">
                  <button data-xh-part="trigger">
                    <span data-xh-part="indicator"></span>
                    <span data-xh-part="label">思考过程</span>
                  </button>
                  <div data-xh-part="content">
                    先确认约束：只读一次文件、不改公开面。再看还焦点这条走的是哪个通路。
                  </div>
                </div>
              </xh-reasoning>

              <xh-tool-call phase="output-available">
                <div data-xh-part="root">
                  <button data-xh-part="trigger">
                    <span data-xh-part="indicator"></span>
                    <span data-xh-part="label">grep</span>
                    <span data-xh-part="status"></span>
                  </button>
                  <div data-xh-part="content">
                    <div data-xh-part="output">
                      命中 3 处：dialog、drawer、popover 各一处还焦点。
                    </div>
                  </div>
                </div>
              </xh-tool-call>

              <xh-markdown-stream id="chat-page-stream" style="inline-size: 100%">
                <div data-xh-part="root">
                  <div data-xh-part="content"></div>
                </div>
              </xh-markdown-stream>

              <xh-code-view
                id="chat-page-code"
                code-lang="typescript"
                file-name="on-close.ts"
                complete
                style="inline-size: 100%"
              >
                <div data-xh-part="root">
                  <div data-xh-part="header">
                    <span data-xh-part="file-name">on-close.ts</span>
                    <span data-xh-part="lang-label">typescript</span>
                  </div>
                  <!-- 行由元素铺；这里写的原文是 JS 到达之前的样子 -->
                  <pre data-xh-part="pre"><code data-xh-part="code">export function onClose(reason: CloseReason) {
  if (reason === "escape") return restoreFocus()
  return dismiss()
}</code></pre>
                </div>
              </xh-code-view>

              <!-- 闸门常驻在回复末尾：必选项没勾满就批不了 -->
              <xh-approval id="chat-page-approval" tone="warning">
                <div data-xh-part="root">
                  <h3 data-xh-part="title">要动你的工作区</h3>
                  <p data-xh-part="description">写回前先确认这两条范围。</p>
                  <div data-xh-part="group">
                    <div
                      data-xh-part="item"
                      scope-value="read"
                      scope-label="读 src/ 下的文件"
                      scope-required
                    >
                      <span data-xh-part="item-indicator" scope-value="read"></span>
                      <span data-xh-part="item-text" scope-value="read">读 src/ 下的文件</span>
                    </div>
                    <div data-xh-part="item" scope-value="write" scope-label="把这段改动写回去">
                      <span data-xh-part="item-indicator" scope-value="write"></span>
                      <span data-xh-part="item-text" scope-value="write">把这段改动写回去</span>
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
            </div>
          </article>
        </div>
      </div>
      <button data-xh-part="scroll-to-end-trigger"></button>
    </div>
  </xh-message-feed>

  <xh-prompt-input id="chat-page-input">
    <div data-xh-part="root">
      <textarea data-xh-part="input" rows="1" placeholder="接着问点什么…"></textarea>
      <button data-xh-part="submit-trigger"></button>
    </div>
  </xh-prompt-input>
</div>

<p id="chat-page-note" data-demo-output>批准闸门：（未决定）</p>

<script type="module">
  const stage = document.getElementById("chat-page");
  const feed = stage.querySelector("#chat-page-feed");
  // 角色节点的 id 归元素所有（可及关系靠它接线），作者要认这些节点只能按部件名取
  const list = feed.querySelector('[data-xh-part="list"]');
  const reasoning = stage.querySelector("#chat-page-reasoning");
  const stream = stage.querySelector("#chat-page-stream");
  const codeView = stage.querySelector("#chat-page-code");
  const approval = stage.querySelector("#chat-page-approval");
  const result = approval.querySelector('[data-xh-part="result"]');
  const input = stage.querySelector("#chat-page-input");
  const note = document.getElementById("chat-page-note");

  // 文案是对象，只走 property；{seconds} 由元素代入
  reasoning.translations = { label: "思考过程", thoughtFor: "想了 {seconds} 秒" };
  // 状态文案由元素算好，作者把它写进名字位
  reasoning.querySelector('[data-xh-part="label"]').textContent = reasoning.statusText;

  // 正文是一串已渲好的块，只走 property；真实应用里这份数组来自
  // @xihan-ui/markdown 的 createStreamRenderer().render(全文)，这份示例没有打包器，直接写它的产出
  stream.blocks = [
    {
      key: "0:a",
      kind: "markdown",
      html: "<p>按你给的约束，改动落在<strong>一个文件</strong>里：</p>",
      complete: true,
    },
    {
      key: "1:b",
      kind: "markdown",
      html: "<ul>\n<li>事件仍从内核发出，视图不新增状态</li>\n<li>退场那一档交给动效令牌，组件里不写时长</li>\n</ul>",
      complete: true,
    },
  ];

  codeView.code = `export function onClose(reason: CloseReason) {
  if (reason === "escape") return restoreFocus()
  return dismiss()
}`;

  // 授权项是数组，只走 property
  approval.scopes = [
    { value: "read", label: "读 src/ 下的文件", required: true },
    { value: "write", label: "把这段改动写回去" },
  ];

  approval.addEventListener("decision", (event) => {
    const decided = event.detail.decision === "approved" ? "已批准" : "已拒绝";
    result.textContent = decided;
    note.textContent = `批准闸门：${decided}`;
  });

  input.translations = { input: "接着问点什么" };

  // 提示输入框收下的话直接追加成一条消息，不接真实模型
  let count = 2;
  input.addEventListener("submit", (event) => {
    const item = document.createElement("article");
    item.setAttribute("data-xh-part", "item");
    item.setAttribute("item-id", `q${count}`);
    item.setAttribute("item-index", String(count));
    item.setAttribute("item-role", "user");

    const label = document.createElement("span");
    label.setAttribute("data-xh-part", "item-label");
    label.innerHTML = `<span style="display: inline-flex; align-items: center; gap: var(--xh-space-2)">
      <xh-avatar size="sm"><span data-xh-part="root"><span data-xh-part="fallback">我</span></span></xh-avatar>
      我
    </span>`;
    const text = document.createElement("p");
    text.style.margin = "0";
    text.textContent = event.detail.value;

    item.append(label, text);
    list.append(item);
    count += 1;
    feed.setAttribute("count", String(count));
  });
</script>
```

## 这个场景解决什么问题

AI 助手的一条回复不是一个字符串：它可能先想一会儿，调一两个工具，再写一段带代码的正文，最后停下来等你批准一个会改动工作区的操作。界面要同时处理三件事：

- **一条回复里的几种内容各有各的状态。** 思考有起止时刻，工具调用有阶段，正文在流式生长，代码块要等闭合才着色，批准要等用户决定。
- **列表要跟着长。** 新内容出现时自动滚到底，用户往上翻看历史时又不能被拉回去。
- **输入框要知道这一轮还在不在跑。** 生成期间发送键变成停止，输入框仍可编辑。

这一页只摆界面：回复的内容写死在示例里，提示输入框收下的话追加成新的一条用户消息，不接真实模型。真实的流式数据从哪里来，见[AI 对话内核](../guide/ai)。

- **适合**：助手、客服、代码问答这类分条的会话界面。
- **不适合**：不分条、只往下追加的输出（构建日志、命令回显），用[日志](../components/log)，它和消息流一样粘底，但不承担会话语义。

## 用到的组件

| 区域 | 组件 | 在这一屏做什么 |
| --- | --- | --- |
| 列表 | [消息流](../components/message-feed) | `count` 由宿主声明总条数；每条消息是一个 `XhMessageFeedItem`，`item-role` 标出是谁说的；`XhMessageFeedScrollToEndTrigger` 是「回到底部」 |
| 消息头 | [头像](../components/avatar) · [标签](../components/tag) | 放在 `XhMessageFeedItemLabel` 里，标签标出「已完成」 |
| 回复 | [思考过程](../components/reasoning) | 给了 `start-time` 与 `end-time`，名字位按文案模板写成「想了几秒」 |
| 回复 | [工具调用](../components/tool-call) | `phase="output-available"`，状态文案随阶段换 |
| 回复 | [流式正文](../components/markdown-stream) | `blocks` 来自 `@xihan-ui/markdown` 的 `createStreamRenderer` |
| 回复 | [代码视图](../components/code-view) | 文件名与语言标签在头部，标了 `complete` 才按闭合的代码着色 |
| 回复 | [审批](../components/approval) | 两条授权范围，第一条必选；`decision` 报出批准还是拒绝 |
| 输入 | [提示输入框](../components/prompt-input) | `submit` 交出这句话；生成期间由 `loading` 把提交键换成停止 |

## 布局结构

> 图：外层是消息流的部件，条目里全是作者内容；助手那一条的回复容器里五件东西竖着排、同一档间距，最下面是提示输入框

- **一条消息是一个容器，里面爱放几件放几件。** [消息流](../components/message-feed)只管集合语义、粘底跟随与那一个播报区；气泡、头像、时间、回复内部的结构全由你写。
- **五件东西共用一个间距档。** 思考过程、工具调用、正文、代码块、闸门竖着排，彼此的空隙是同一个值——这一档不统一，一条回复就会看着像五张卡片拼起来的。
- **列表占满剩余高度。** 外层定高、竖向 flex，消息流 `flex: 1; min-block-size: 0`，提示输入框贴在底部；滚动发生在消息流的视口里。
- **两侧排布按 `data-role` 写。** 条目根上带 `data-role`（取自 `item-role`），助手与用户两侧的排布差异按它写，不必给两套组件。

## 关键交互

- **粘底跟随。** 内容增高时自动到底；用户往上滚即解除跟随，滚回底部阈值内自动恢复。离开底部时「回到底部」露面，放一个 `XhMessageFeedUnreadCount` 进去还能显示期间新增的条数。
- **闸门不藏进折叠里。** [审批](../components/approval)常驻在回复末尾：必选范围没勾满就批不了，勾选与判定是原子的，批准的载荷带着那一刻勾选的范围，不存在「已批准但范围还没同步」的窗口。
- **状态由数据说了算。** 思考过程给了起止时刻就自己显示「想了几秒」，[工具调用](../components/tool-call)按阶段换状态文案，[代码视图](../components/code-view)没标 `complete` 时按行数预撑高度、默认不着色——组件不猜，宿主给什么它显示什么。
- **发送键原位变停止。** 给[提示输入框](../components/prompt-input)设 `loading`，提交键换成停止身份、所有提交路径被拦截，按下发出 `stop`；输入框仍可编辑，用户还要能改下一句。
- **键盘在条目之间走。** 消息流是 `role=feed`，每条是 `role=article`，带 `aria-posinset` 与 `aria-setsize`；总数取 `count`，不从 DOM 数，分批加载时也报得准。

## 大型项目里怎么拆

真实项目里，回复的内容来自[AI 对话内核](../guide/ai)（`@xihan-ui/chat-stream`）：会话容器把流式响应归约成一条条 `UIMessage`，每条消息由若干 part 组成。拆分的方式是**一种 part 一个渲染组件**，再由一个 `MessageParts` 组件按类型分流：

| part 类型 | 渲染到 |
| --- | --- |
| `text` | [流式正文](../components/markdown-stream)，`blocks` 由[流式 Markdown](../runtime/markdown) 切出 |
| `reasoning` | [思考过程](../components/reasoning)，起止时刻直接取 part 上的 `startTime` / `endTime` |
| `tool` | [工具调用](../components/tool-call)；带 `approval` 的再接一个[审批](../components/approval) |
| `source-url` · `source-document` | [引用来源](../components/citation) |
| `step-start` | 一道分隔线 |

- **每条消息一个 Markdown 渲染器。** `createStreamRenderer` 有内部缓存，一个实例只喂同一条消息的全文；按消息 id 各建一个，并把 `idPrefix` 设成消息 id，脚注锚点才不会在几条消息之间串。
- **按消息记忆化渲染。** 快照每帧都换，但只有正在生成的那条消息对象会变，其余消息仍是原来的引用；列表项按消息 id 做 key 并按引用比较，就只会重渲最后一条。
- **运行态只在一处。** 会话容器的运行状态同时决定提示输入框的 `loading`、消息流的 `status`（`submitted` 时列表后的等待圆点呼吸）与「已完成」这类标签，不要各自维护一份。
- **批准结果由宿主回传。** 用户在审批里的决定经你自己的接口送回服务端，会话容器不提供改写审批的方法。

更多建议（多会话、鉴权、服务端渲染、测试）见[AI 对话内核的进阶与大型项目建议](../guide/ai#进阶与大型项目建议)。

## 可替换的部分

| 想换什么 | 怎么换 |
| --- | --- |
| 数据来源 | 示例写死的内容换成会话容器的快照；传输层、协议与鉴权都在[AI 对话内核](../guide/ai)里换，界面不动 |
| 代码着色 | 装上 `@xihan-ui/code-highlight` 后代码视图自动着色；换别的着色实现时交给 `highlighter`，见[代码着色](../runtime/code-highlight) |
| 消息气泡与排布 | 条目里的结构全是作者内容，按 `data-role` 写两侧差异；头像、时间、动作条随意放 |
| 输入框 | 提交键、附件按钮与提交档位（`submit-key`）都可以换；有附件时把 `allow-empty-submit` 置真 |
| 文案 | 思考过程的「想了几秒」、输入框的可访问名都走 `translations`，接全局语言包即可 |
| 外观 | 间距、圆角、颜色都取令牌；换[主题](../guide/theme)时整页一起变 |

## 常见问题

::: details 示例里的提交键为什么没有变成停止？
示例不接模型，没有「生成中」这一段，所以从不设 `loading`。接上会话容器后，把运行状态交给 `loading`，并在 `stop` 事件里中止这一轮。
:::

::: details 消息上万条时能接虚拟滚动吗？
消息流不与[虚拟滚动](../components/virtualizer)组合：键盘遍历要求条目都在活动 DOM 里。长会话配合[无限滚动](../components/infinite-scroll)分批加载，并自行截断历史；总数照样由 `count` 声明。
:::

::: details 流式正文闪烁、或者已经写完的段落被重排？
同一个渲染器只喂同一条消息的全文，每次传入的是累积到此刻的整段文字，不是增量；消息结束时传 `ended: true`，见[流式 Markdown](../runtime/markdown)。
:::

## 相关

- [AI 对话内核](../guide/ai)
- [消息流](../components/message-feed) · [提示输入框](../components/prompt-input) · [审批](../components/approval)
- [流式 Markdown](../runtime/markdown) · [代码着色](../runtime/code-highlight)
