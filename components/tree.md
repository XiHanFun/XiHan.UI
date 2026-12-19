来源：https://ui.docs.xihanfun.com/components/tree

# Tree 树

层级数据的展开与选择：分支可展开，节点可选。

<div class="xh-resource-links">
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/engine/headless/src/tree" target="_blank" rel="noreferrer">Headless</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/blob/dev/ui/packages/design/styles/css/tree.css" target="_blank" rel="noreferrer">Styles</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/adapters/vue/src/components/tree" target="_blank" rel="noreferrer">Vue</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/tree/dev/ui/packages/adapters/react/src/components/tree" target="_blank" rel="noreferrer">React</a>
  <a href="https://github.com/XiHanFun/XiHan.UI/blob/dev/ui/packages/adapters/web-components/src/elements/tree.ts" target="_blank" rel="noreferrer">Web Components</a>
</div>

## 用法

collection 是层级元信息的唯一事实源；不写结构时组件照它铺出标题与整棵树，缩进由子层容器自行撑开

```vue
<script setup lang="ts">
import { XhTreeRoot } from "@xihan-ui/vue";

const collection = [
  {
    value: "src",
    label: "src",
    children: [
      {
        value: "components",
        label: "components",
        children: [
          { value: "button", label: "Button.vue" },
          { value: "dialog", label: "Dialog.vue" },
        ],
      },
      { value: "main", label: "main.ts" },
    ],
  },
  {
    value: "docs",
    label: "docs",
    children: [
      { value: "guide", label: "guide.md" },
      { value: "api", label: "api.md" },
    ],
  },
  { value: "readme", label: "README.md" },
];
</script>

<template>
  <XhTreeRoot
    :collection="collection"
    :default-expanded-value="['src']"
    label="项目文件"
    style="inline-size: 100%; max-inline-size: 320px"
  />
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhTreeRoot } from "@xihan-ui/react";

const collection = [
  {
    value: "src",
    label: "src",
    children: [
      {
        value: "components",
        label: "components",
        children: [
          { value: "button", label: "Button.vue" },
          { value: "dialog", label: "Dialog.vue" },
        ],
      },
      { value: "main", label: "main.ts" },
    ],
  },
  {
    value: "docs",
    label: "docs",
    children: [
      { value: "guide", label: "guide.md" },
      { value: "api", label: "api.md" },
    ],
  },
  { value: "readme", label: "README.md" },
];

export default function Demo(): ReactNode {
  return (
    <XhTreeRoot
      collection={collection}
      defaultExpandedValue={["src"]}
      label="项目文件"
      style={{ inlineSize: "100%", maxInlineSize: 320 }}
    />
  );
}
```

```html
<xh-tree id="tree-basic" label="项目文件">
  <div data-xh-part="root" style="inline-size: 100%; max-inline-size: 320px"></div>
</xh-tree>

<script type="module">
  // 只写 root：标题与整棵树由元素照这份树数据生成，层级、显示文本与节点禁用也都查它
  const tree = document.getElementById("tree-basic");
  tree.collection = [
    {
      value: "src",
      label: "src",
      children: [
        {
          value: "components",
          label: "components",
          children: [
            { value: "button", label: "Button.vue" },
            { value: "dialog", label: "Dialog.vue" },
          ],
        },
        { value: "main", label: "main.ts" },
      ],
    },
    {
      value: "docs",
      label: "docs",
      children: [
        { value: "guide", label: "guide.md" },
        { value: "api", label: "api.md" },
      ],
    },
    { value: "readme", label: "README.md" },
  ];
  tree.defaultExpandedValue = ["src"];
</script>
```

## 组件结构

加粗的是必需部件。

`data-scope="tree"`：`root` · `label` · **`tree`** · `item` · `item-indicator` · `item-text` · `item-description` · `item-suffix` · `branch` · `branch-control` · `branch-trigger` · `branch-indicator` · `branch-text` · `branch-description` · `branch-content` · `branch-loading` · `branch-error` · `branch-retry-trigger` · `branch-empty` · `node-drag-trigger` · `empty` · `loading` · `live-region`

**标准结构**：作者不写结构时，Vue、React 与 Web Components 照同一个结构函数铺出部件（Web Components 只写 `root` 时也照铺）。

铺出标题（给了 `label` 时）与整棵树：分支是一行控制行（展开箭头、文字、副文本、选中标记）加一层子层，叶子是文字、副文本与选中标记；收起的分支照样铺出子层，节点按值复用。不铺的部件里，懒分支的在途、失败说明、重试钮与空结果由组件在分支里自己补，手写结构时也一样；其余要用时整棵手写。

标准结构不铺的部件：`item-suffix` · `branch-indicator` · `branch-loading` · `branch-error` · `branch-retry-trigger` · `branch-empty` · `node-drag-trigger` · `empty` · `loading` · `live-region`。

## 示例

### 多选

选择模式缺省是单选，写 multiple 后点击与确认键都变为切换，选中集合形状不变仍是数组；按住 Shift 点击某一项选中锚点到它的一段，按可见序取值，折叠的子节点不会被选入

```vue
<script setup lang="ts">
import {
  XhTreeBranch,
  XhTreeBranchContent,
  XhTreeBranchControl,
  XhTreeBranchText,
  XhTreeBranchTrigger,
  XhTreeItem,
  XhTreeItemIndicator,
  XhTreeItemText,
  XhTreeLabel,
  XhTreeRoot,
  XhTreeTree,
} from "@xihan-ui/vue";
import { ref } from "vue";

const collection = [
  {
    value: "cn",
    label: "华东",
    children: [
      { value: "sh", label: "上海" },
      { value: "hz", label: "杭州" },
      { value: "nj", label: "南京" },
    ],
  },
  {
    value: "north",
    label: "华北",
    children: [
      { value: "bj", label: "北京" },
      { value: "tj", label: "天津" },
    ],
  },
];

const selected = ref<string[]>(["hz"]);
</script>

<template>
  <div style="width: 100%; max-width: 320px; display: grid; gap: 12px">
    <XhTreeRoot
      v-model:selection="selected"
      :collection="collection"
      :default-expanded-value="['cn', 'north']"
      selection-mode="multiple"
    >
      <XhTreeLabel>投放城市</XhTreeLabel>
      <XhTreeTree>
        <XhTreeBranch value="cn">
          <XhTreeBranchControl>
            <XhTreeBranchTrigger />
            <XhTreeBranchText>华东</XhTreeBranchText>
            <XhTreeItemIndicator />
          </XhTreeBranchControl>
          <XhTreeBranchContent>
            <XhTreeItem value="sh">
              <XhTreeItemText>上海</XhTreeItemText>
              <XhTreeItemIndicator />
            </XhTreeItem>
            <XhTreeItem value="hz">
              <XhTreeItemText>杭州</XhTreeItemText>
              <XhTreeItemIndicator />
            </XhTreeItem>
            <XhTreeItem value="nj">
              <XhTreeItemText>南京</XhTreeItemText>
              <XhTreeItemIndicator />
            </XhTreeItem>
          </XhTreeBranchContent>
        </XhTreeBranch>

        <XhTreeBranch value="north">
          <XhTreeBranchControl>
            <XhTreeBranchTrigger />
            <XhTreeBranchText>华北</XhTreeBranchText>
            <XhTreeItemIndicator />
          </XhTreeBranchControl>
          <XhTreeBranchContent>
            <XhTreeItem value="bj">
              <XhTreeItemText>北京</XhTreeItemText>
              <XhTreeItemIndicator />
            </XhTreeItem>
            <XhTreeItem value="tj">
              <XhTreeItemText>天津</XhTreeItemText>
              <XhTreeItemIndicator />
            </XhTreeItem>
          </XhTreeBranchContent>
        </XhTreeBranch>
      </XhTreeTree>
    </XhTreeRoot>
    <span data-demo-output>选中：{{ selected.length ? selected.join("、") : "（无）" }}</span>
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhTreeBranch,
  XhTreeBranchContent,
  XhTreeBranchControl,
  XhTreeBranchText,
  XhTreeBranchTrigger,
  XhTreeItem,
  XhTreeItemIndicator,
  XhTreeItemText,
  XhTreeLabel,
  XhTreeRoot,
  XhTreeTree,
} from "@xihan-ui/react";
import { useState } from "react";

const collection = [
  {
    value: "cn",
    label: "华东",
    children: [
      { value: "sh", label: "上海" },
      { value: "hz", label: "杭州" },
      { value: "nj", label: "南京" },
    ],
  },
  {
    value: "north",
    label: "华北",
    children: [
      { value: "bj", label: "北京" },
      { value: "tj", label: "天津" },
    ],
  },
];

export default function Demo(): ReactNode {
  const [selected, setSelected] = useState<string[]>(["hz"]);

  return (
    <div style={{ width: "100%", maxWidth: "320px", display: "grid", gap: "12px" }}>
      <XhTreeRoot
        selection={selected}
        onSelectionChange={details => setSelected(details.value)}
        collection={collection}
        defaultExpandedValue={["cn", "north"]}
        selectionMode="multiple"
      >
        <XhTreeLabel>投放城市</XhTreeLabel>
        <XhTreeTree>
          <XhTreeBranch value="cn">
            <XhTreeBranchControl>
              <XhTreeBranchTrigger />
              <XhTreeBranchText>华东</XhTreeBranchText>
              <XhTreeItemIndicator />
            </XhTreeBranchControl>
            <XhTreeBranchContent>
              <XhTreeItem value="sh">
                <XhTreeItemText>上海</XhTreeItemText>
                <XhTreeItemIndicator />
              </XhTreeItem>
              <XhTreeItem value="hz">
                <XhTreeItemText>杭州</XhTreeItemText>
                <XhTreeItemIndicator />
              </XhTreeItem>
              <XhTreeItem value="nj">
                <XhTreeItemText>南京</XhTreeItemText>
                <XhTreeItemIndicator />
              </XhTreeItem>
            </XhTreeBranchContent>
          </XhTreeBranch>

          <XhTreeBranch value="north">
            <XhTreeBranchControl>
              <XhTreeBranchTrigger />
              <XhTreeBranchText>华北</XhTreeBranchText>
              <XhTreeItemIndicator />
            </XhTreeBranchControl>
            <XhTreeBranchContent>
              <XhTreeItem value="bj">
                <XhTreeItemText>北京</XhTreeItemText>
                <XhTreeItemIndicator />
              </XhTreeItem>
              <XhTreeItem value="tj">
                <XhTreeItemText>天津</XhTreeItemText>
                <XhTreeItemIndicator />
              </XhTreeItem>
            </XhTreeBranchContent>
          </XhTreeBranch>
        </XhTreeTree>
      </XhTreeRoot>
      <span data-demo-output>{`选中：${selected.length ? selected.join("、") : "（无）"}`}</span>
    </div>
  );
}
```

```html
<div style="width: 100%; max-width: 320px; display: grid; gap: 12px">
  <xh-tree id="tree-multiple" selection-mode="multiple">
    <div data-xh-part="root">
      <span data-xh-part="label">投放城市</span>
      <div data-xh-part="tree">
        <div data-xh-part="branch" value="cn">
          <div data-xh-part="branch-control">
            <span data-xh-part="branch-trigger"></span>
            <span data-xh-part="branch-text">华东</span>
            <span data-xh-part="item-indicator"></span>
          </div>
          <div data-xh-part="branch-content">
            <div data-xh-part="item" value="sh">
              <span data-xh-part="item-text">上海</span>
              <span data-xh-part="item-indicator"></span>
            </div>
            <div data-xh-part="item" value="hz">
              <span data-xh-part="item-text">杭州</span>
              <span data-xh-part="item-indicator"></span>
            </div>
            <div data-xh-part="item" value="nj">
              <span data-xh-part="item-text">南京</span>
              <span data-xh-part="item-indicator"></span>
            </div>
          </div>
        </div>

        <div data-xh-part="branch" value="north">
          <div data-xh-part="branch-control">
            <span data-xh-part="branch-trigger"></span>
            <span data-xh-part="branch-text">华北</span>
            <span data-xh-part="item-indicator"></span>
          </div>
          <div data-xh-part="branch-content">
            <div data-xh-part="item" value="bj">
              <span data-xh-part="item-text">北京</span>
              <span data-xh-part="item-indicator"></span>
            </div>
            <div data-xh-part="item" value="tj">
              <span data-xh-part="item-text">天津</span>
              <span data-xh-part="item-indicator"></span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </xh-tree>
  <span data-demo-output>选中：<span id="tree-multiple-value">hz</span></span>
</div>

<script type="module">
  const tree = document.getElementById("tree-multiple");
  const readout = document.getElementById("tree-multiple-value");

  tree.collection = [
    {
      value: "cn",
      label: "华东",
      children: [
        { value: "sh", label: "上海" },
        { value: "hz", label: "杭州" },
        { value: "nj", label: "南京" },
      ],
    },
    {
      value: "north",
      label: "华北",
      children: [
        { value: "bj", label: "北京" },
        { value: "tj", label: "天津" },
      ],
    },
  ];

  // 展开集合与选中集合都是数组，只走属性；宿主写回它们才动
  tree.expandedValue = ["cn", "north"];
  tree.addEventListener(
    "expanded-value-change",
    (event) => (tree.expandedValue = event.detail.value),
  );

  tree.selection = ["hz"];
  tree.addEventListener("selection-change", (event) => {
    tree.selection = event.detail.value;
    readout.textContent = event.detail.value.join("、") || "（无）";
  });
</script>
```

### 受控

传入 expandedValue / selection 后由宿主决定，组件只发事件不落内部值，宿主写回后才变化；这里分支的选中意图不写回，选中集合里只有叶子

```vue
<script setup lang="ts">
import {
  XhButton,
  XhTreeBranch,
  XhTreeBranchContent,
  XhTreeBranchControl,
  XhTreeBranchText,
  XhTreeBranchTrigger,
  XhTreeItem,
  XhTreeItemIndicator,
  XhTreeItemText,
  XhTreeLabel,
  XhTreeRoot,
  XhTreeTree,
} from "@xihan-ui/vue";
import { ref } from "vue";

const collection = [
  {
    value: "api",
    label: "接口",
    children: [
      { value: "auth", label: "鉴权" },
      { value: "user", label: "用户" },
    ],
  },
  {
    value: "guide",
    label: "指南",
    children: [{ value: "start", label: "快速开始" }],
  },
];

const expanded = ref<string[]>(["api"]);
const selected = ref<string[]>([]);

function onExpandedValueChange(details: { value: string[] }) {
  expanded.value = details.value;
}

// 只有叶子进选中集合：带上分支的那次意图整个不写回，选中照旧
const leaves = new Set(collection.flatMap(group => group.children.map(item => item.value)));

function onSelectionChange(details: { value: string[] }) {
  if (details.value.some(value => !leaves.has(value)))
    return;
  selected.value = details.value;
}
</script>

<template>
  <div style="width: 100%; max-width: 320px; display: grid; gap: 12px">
    <div style="display: flex; gap: 8px">
      <XhButton variant="outline" size="sm" @click="expanded = ['api', 'guide']">全部展开</XhButton>
      <XhButton variant="outline" size="sm" @click="expanded = []">全部收起</XhButton>
    </div>

    <XhTreeRoot
      :collection="collection"
      :expanded-value="expanded"
      :selection="selected"
      @expanded-value-change="onExpandedValueChange"
      @selection-change="onSelectionChange"
    >
      <XhTreeLabel>文档目录</XhTreeLabel>
      <XhTreeTree>
        <XhTreeBranch value="api">
          <XhTreeBranchControl>
            <XhTreeBranchTrigger />
            <XhTreeBranchText>接口</XhTreeBranchText>
            <XhTreeItemIndicator />
          </XhTreeBranchControl>
          <XhTreeBranchContent>
            <XhTreeItem value="auth">
              <XhTreeItemText>鉴权</XhTreeItemText>
              <XhTreeItemIndicator />
            </XhTreeItem>
            <XhTreeItem value="user">
              <XhTreeItemText>用户</XhTreeItemText>
              <XhTreeItemIndicator />
            </XhTreeItem>
          </XhTreeBranchContent>
        </XhTreeBranch>

        <XhTreeBranch value="guide">
          <XhTreeBranchControl>
            <XhTreeBranchTrigger />
            <XhTreeBranchText>指南</XhTreeBranchText>
            <XhTreeItemIndicator />
          </XhTreeBranchControl>
          <XhTreeBranchContent>
            <XhTreeItem value="start">
              <XhTreeItemText>快速开始</XhTreeItemText>
              <XhTreeItemIndicator />
            </XhTreeItem>
          </XhTreeBranchContent>
        </XhTreeBranch>
      </XhTreeTree>
    </XhTreeRoot>

    <span data-demo-output>
      展开：{{ expanded.length ? expanded.join("、") : "（无）" }} · 选中：{{
        selected.length ? selected.join("、") : "（无）"
      }}
    </span>
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhButton,
  XhTreeBranch,
  XhTreeBranchContent,
  XhTreeBranchControl,
  XhTreeBranchText,
  XhTreeBranchTrigger,
  XhTreeItem,
  XhTreeItemIndicator,
  XhTreeItemText,
  XhTreeLabel,
  XhTreeRoot,
  XhTreeTree,
} from "@xihan-ui/react";
import { useState } from "react";

const collection = [
  {
    value: "api",
    label: "接口",
    children: [
      { value: "auth", label: "鉴权" },
      { value: "user", label: "用户" },
    ],
  },
  {
    value: "guide",
    label: "指南",
    children: [{ value: "start", label: "快速开始" }],
  },
];

// 只有叶子进选中集合：带上分支的那次意图整个不写回，选中照旧
const leaves = new Set(collection.flatMap(group => group.children.map(item => item.value)));

export default function Demo(): ReactNode {
  const [expanded, setExpanded] = useState<string[]>(["api"]);
  const [selected, setSelected] = useState<string[]>([]);

  function onExpandedValueChange(details: { value: string[] }): void {
    setExpanded(details.value);
  }

  function onSelectionChange(details: { value: string[] }): void {
    if (details.value.some(value => !leaves.has(value)))
      return;
    setSelected(details.value);
  }

  return (
    <div style={{ width: "100%", maxWidth: "320px", display: "grid", gap: "12px" }}>
      <div style={{ display: "flex", gap: "8px" }}>
        <XhButton variant="outline" size="sm" onClick={() => setExpanded(["api", "guide"])}>全部展开</XhButton>
        <XhButton variant="outline" size="sm" onClick={() => setExpanded([])}>全部收起</XhButton>
      </div>

      <XhTreeRoot
        collection={collection}
        expandedValue={expanded}
        selection={selected}
        onExpandedValueChange={onExpandedValueChange}
        onSelectionChange={onSelectionChange}
      >
        <XhTreeLabel>文档目录</XhTreeLabel>
        <XhTreeTree>
          <XhTreeBranch value="api">
            <XhTreeBranchControl>
              <XhTreeBranchTrigger />
              <XhTreeBranchText>接口</XhTreeBranchText>
              <XhTreeItemIndicator />
            </XhTreeBranchControl>
            <XhTreeBranchContent>
              <XhTreeItem value="auth">
                <XhTreeItemText>鉴权</XhTreeItemText>
                <XhTreeItemIndicator />
              </XhTreeItem>
              <XhTreeItem value="user">
                <XhTreeItemText>用户</XhTreeItemText>
                <XhTreeItemIndicator />
              </XhTreeItem>
            </XhTreeBranchContent>
          </XhTreeBranch>

          <XhTreeBranch value="guide">
            <XhTreeBranchControl>
              <XhTreeBranchTrigger />
              <XhTreeBranchText>指南</XhTreeBranchText>
              <XhTreeItemIndicator />
            </XhTreeBranchControl>
            <XhTreeBranchContent>
              <XhTreeItem value="start">
                <XhTreeItemText>快速开始</XhTreeItemText>
                <XhTreeItemIndicator />
              </XhTreeItem>
            </XhTreeBranchContent>
          </XhTreeBranch>
        </XhTreeTree>
      </XhTreeRoot>

      <span data-demo-output>
        {`展开：${expanded.length ? expanded.join("、") : "（无）"} · 选中：${
          selected.length ? selected.join("、") : "（无）"
        }`}
      </span>
    </div>
  );
}
```

```html
<div style="width: 100%; max-width: 320px; display: grid; gap: 12px">
  <div style="display: flex; gap: 8px">
    <xh-button id="tree-controlled-expand" variant="outline" size="sm">
      <button data-xh-part="root">全部展开</button>
    </xh-button>
    <xh-button id="tree-controlled-collapse" variant="outline" size="sm">
      <button data-xh-part="root">全部收起</button>
    </xh-button>
  </div>

  <xh-tree id="tree-controlled">
    <div data-xh-part="root">
      <span data-xh-part="label">文档目录</span>
      <div data-xh-part="tree">
        <div data-xh-part="branch" value="api">
          <div data-xh-part="branch-control">
            <span data-xh-part="branch-trigger"></span>
            <span data-xh-part="branch-text">接口</span>
            <span data-xh-part="item-indicator"></span>
          </div>
          <div data-xh-part="branch-content">
            <div data-xh-part="item" value="auth">
              <span data-xh-part="item-text">鉴权</span>
              <span data-xh-part="item-indicator"></span>
            </div>
            <div data-xh-part="item" value="user">
              <span data-xh-part="item-text">用户</span>
              <span data-xh-part="item-indicator"></span>
            </div>
          </div>
        </div>

        <div data-xh-part="branch" value="guide">
          <div data-xh-part="branch-control">
            <span data-xh-part="branch-trigger"></span>
            <span data-xh-part="branch-text">指南</span>
            <span data-xh-part="item-indicator"></span>
          </div>
          <div data-xh-part="branch-content">
            <div data-xh-part="item" value="start">
              <span data-xh-part="item-text">快速开始</span>
              <span data-xh-part="item-indicator"></span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </xh-tree>

  <span data-demo-output>展开：<span id="tree-controlled-expanded">api</span> · 选中：<span id="tree-controlled-selected">（无）</span></span>
</div>

<script type="module">
  const tree = document.getElementById("tree-controlled");
  const expandedOut = document.getElementById("tree-controlled-expanded");
  const selectedOut = document.getElementById("tree-controlled-selected");

  const collection = [
    {
      value: "api",
      label: "接口",
      children: [
        { value: "auth", label: "鉴权" },
        { value: "user", label: "用户" },
      ],
    },
    {
      value: "guide",
      label: "指南",
      children: [{ value: "start", label: "快速开始" }],
    },
  ];
  tree.collection = collection;

  // 两份集合都由这段脚本持有：组件只发意图，写回才真的改
  function setExpanded(value) {
    tree.expandedValue = value;
    expandedOut.textContent = value.join("、") || "（无）";
  }

  function setSelected(value) {
    tree.selection = value;
    selectedOut.textContent = value.join("、") || "（无）";
  }

  setExpanded(["api"]);
  setSelected([]);

  tree.addEventListener("expanded-value-change", (event) => setExpanded(event.detail.value));
  // 只有叶子进选中集合：带上分支的那次意图整个不写回，选中照旧
  const leaves = new Set(collection.flatMap((group) => group.children.map((item) => item.value)));
  tree.addEventListener("selection-change", (event) => {
    if (event.detail.value.some((value) => !leaves.has(value))) return;
    setSelected(event.detail.value);
  });

  const button = (id) =>
    document.getElementById(id).querySelector('[data-xh-part="root"]');

  button("tree-controlled-expand").addEventListener("click", () =>
    setExpanded(["api", "guide"]),
  );
  button("tree-controlled-collapse").addEventListener("click", () => setExpanded([]));
</script>
```

### 点击行展开与禁用节点

缺省点行只选中、展开归箭头与左右方向键，expandOnClick 打开后点行同时切换展开态；禁用节点仍可聚焦，只是确认键不响应它

```vue
<script setup lang="ts">
import {
  XhTreeBranch,
  XhTreeBranchContent,
  XhTreeBranchControl,
  XhTreeBranchText,
  XhTreeBranchTrigger,
  XhTreeItem,
  XhTreeItemIndicator,
  XhTreeItemText,
  XhTreeLabel,
  XhTreeRoot,
  XhTreeTree,
} from "@xihan-ui/vue";

const collection = [
  {
    value: "build",
    label: "build",
    children: [
      { value: "vite", label: "vite.config.ts" },
      { value: "lock", label: "pnpm-lock.yaml", disabled: true },
    ],
  },
  // 空数组也算分支：展得开，只是里头没有行
  { value: "dist", label: "dist", children: [] },
  { value: "readme", label: "README.md" },
];
</script>

<template>
  <XhTreeRoot
    :collection="collection"
    :default-expanded-value="['build']"
    expand-on-click
    style="inline-size: 100%; max-inline-size: 320px"
  >
    <XhTreeLabel>构建产物</XhTreeLabel>
    <XhTreeTree>
      <XhTreeBranch value="build">
        <XhTreeBranchControl>
          <XhTreeBranchTrigger />
          <XhTreeBranchText>build</XhTreeBranchText>
          <XhTreeItemIndicator />
        </XhTreeBranchControl>
        <XhTreeBranchContent>
          <XhTreeItem value="vite">
            <XhTreeItemText>vite.config.ts</XhTreeItemText>
            <XhTreeItemIndicator />
          </XhTreeItem>
          <XhTreeItem value="lock">
            <XhTreeItemText>pnpm-lock.yaml（禁用）</XhTreeItemText>
            <XhTreeItemIndicator />
          </XhTreeItem>
        </XhTreeBranchContent>
      </XhTreeBranch>

      <XhTreeBranch value="dist">
        <XhTreeBranchControl>
          <XhTreeBranchTrigger />
          <XhTreeBranchText>dist</XhTreeBranchText>
          <XhTreeItemIndicator />
        </XhTreeBranchControl>
        <XhTreeBranchContent />
      </XhTreeBranch>

      <XhTreeItem value="readme">
        <XhTreeItemText>README.md</XhTreeItemText>
        <XhTreeItemIndicator />
      </XhTreeItem>
    </XhTreeTree>
  </XhTreeRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhTreeBranch,
  XhTreeBranchContent,
  XhTreeBranchControl,
  XhTreeBranchText,
  XhTreeBranchTrigger,
  XhTreeItem,
  XhTreeItemIndicator,
  XhTreeItemText,
  XhTreeLabel,
  XhTreeRoot,
  XhTreeTree,
} from "@xihan-ui/react";

const collection = [
  {
    value: "build",
    label: "build",
    children: [
      { value: "vite", label: "vite.config.ts" },
      { value: "lock", label: "pnpm-lock.yaml", disabled: true },
    ],
  },
  // 空数组也算分支：展得开，只是里头没有行
  { value: "dist", label: "dist", children: [] },
  { value: "readme", label: "README.md" },
];

export default function Demo(): ReactNode {
  return (
    <XhTreeRoot
      collection={collection}
      defaultExpandedValue={["build"]}
      expandOnClick
      style={{ inlineSize: "100%", maxInlineSize: "320px" }}
    >
      <XhTreeLabel>构建产物</XhTreeLabel>
      <XhTreeTree>
        <XhTreeBranch value="build">
          <XhTreeBranchControl>
            <XhTreeBranchTrigger />
            <XhTreeBranchText>build</XhTreeBranchText>
            <XhTreeItemIndicator />
          </XhTreeBranchControl>
          <XhTreeBranchContent>
            <XhTreeItem value="vite">
              <XhTreeItemText>vite.config.ts</XhTreeItemText>
              <XhTreeItemIndicator />
            </XhTreeItem>
            <XhTreeItem value="lock">
              <XhTreeItemText>pnpm-lock.yaml（禁用）</XhTreeItemText>
              <XhTreeItemIndicator />
            </XhTreeItem>
          </XhTreeBranchContent>
        </XhTreeBranch>

        <XhTreeBranch value="dist">
          <XhTreeBranchControl>
            <XhTreeBranchTrigger />
            <XhTreeBranchText>dist</XhTreeBranchText>
            <XhTreeItemIndicator />
          </XhTreeBranchControl>
          <XhTreeBranchContent />
        </XhTreeBranch>

        <XhTreeItem value="readme">
          <XhTreeItemText>README.md</XhTreeItemText>
          <XhTreeItemIndicator />
        </XhTreeItem>
      </XhTreeTree>
    </XhTreeRoot>
  );
}
```

```html
<xh-tree id="tree-expand-on-click" expand-on-click>
  <div data-xh-part="root" style="inline-size: 100%; max-inline-size: 320px">
    <span data-xh-part="label">构建产物</span>
    <div data-xh-part="tree">
      <div data-xh-part="branch" value="build">
        <div data-xh-part="branch-control">
          <span data-xh-part="branch-trigger"></span>
          <span data-xh-part="branch-text">build</span>
          <span data-xh-part="item-indicator"></span>
        </div>
        <div data-xh-part="branch-content">
          <div data-xh-part="item" value="vite">
            <span data-xh-part="item-text">vite.config.ts</span>
            <span data-xh-part="item-indicator"></span>
          </div>
          <div data-xh-part="item" value="lock">
            <span data-xh-part="item-text">pnpm-lock.yaml（禁用）</span>
            <span data-xh-part="item-indicator"></span>
          </div>
        </div>
      </div>

      <div data-xh-part="branch" value="dist">
        <div data-xh-part="branch-control">
          <span data-xh-part="branch-trigger"></span>
          <span data-xh-part="branch-text">dist</span>
          <span data-xh-part="item-indicator"></span>
        </div>
        <div data-xh-part="branch-content"></div>
      </div>

      <div data-xh-part="item" value="readme">
        <span data-xh-part="item-text">README.md</span>
        <span data-xh-part="item-indicator"></span>
      </div>
    </div>
  </div>
</xh-tree>

<script type="module">
  const tree = document.getElementById("tree-expand-on-click");
  tree.collection = [
    {
      value: "build",
      label: "build",
      children: [
        { value: "vite", label: "vite.config.ts" },
        { value: "lock", label: "pnpm-lock.yaml", disabled: true },
      ],
    },
    // 空数组也算分支：展得开，只是里头没有行
    { value: "dist", label: "dist", children: [] },
    { value: "readme", label: "README.md" },
  ];

  tree.expandedValue = ["build"];
  tree.addEventListener(
    "expanded-value-change",
    (event) => (tree.expandedValue = event.detail.value),
  );
</script>
```

### 关键词过滤

filter-text 给检索词：树按它裁到只剩命中的那几枝，祖先保留并自动展开；搜索里的展开单独记，清空检索词即回到原来的展开态

```vue
<script setup lang="ts">
import {
  XhTextFieldClearTrigger,
  XhTextFieldControl,
  XhTextFieldInput,
  XhTextFieldRoot,
  XhTreeBranch,
  XhTreeBranchContent,
  XhTreeBranchControl,
  XhTreeBranchText,
  XhTreeBranchTrigger,
  XhTreeEmpty,
  XhTreeItem,
  XhTreeItemIndicator,
  XhTreeItemText,
  XhTreeLabel,
  XhTreeRoot,
  XhTreeTree,
} from "@xihan-ui/vue";
import { ref } from "vue";

interface City {
  value: string;
  label: string;
}

interface Region {
  value: string;
  label: string;
  children: City[];
}

const source: Region[] = [
  {
    value: "east",
    label: "华东",
    children: [
      { value: "sh", label: "上海" },
      { value: "hz", label: "杭州" },
      { value: "nj", label: "南京" },
    ],
  },
  {
    value: "north",
    label: "华北",
    children: [
      { value: "bj", label: "北京" },
      { value: "tj", label: "天津" },
    ],
  },
  {
    value: "south",
    label: "华南",
    children: [
      { value: "gz", label: "广州" },
      { value: "sz", label: "深圳" },
    ],
  },
];

const keyword = ref("");
</script>

<template>
  <div style="width: 100%; max-width: 320px; display: grid; gap: 12px">
    <XhTextFieldRoot v-model:value="keyword" type="search" placeholder="输入城市名" clearable>
      <XhTextFieldControl>
        <XhTextFieldInput aria-label="城市关键词" />
        <XhTextFieldClearTrigger />
      </XhTextFieldControl>
    </XhTextFieldRoot>

    <!-- 标记照整棵树写：不在搜索结果里的节点由组件收起 -->
    <XhTreeRoot :collection="source" :default-expanded-value="['east']" :filter-text="keyword">
      <XhTreeLabel>投放城市</XhTreeLabel>
      <XhTreeTree>
        <XhTreeBranch v-for="region in source" :key="region.value" :value="region.value">
          <XhTreeBranchControl>
            <XhTreeBranchTrigger />
            <XhTreeBranchText>{{ region.label }}</XhTreeBranchText>
            <XhTreeItemIndicator />
          </XhTreeBranchControl>
          <XhTreeBranchContent>
            <XhTreeItem v-for="city in region.children" :key="city.value" :value="city.value">
              <XhTreeItemText>{{ city.label }}</XhTreeItemText>
              <XhTreeItemIndicator />
            </XhTreeItem>
          </XhTreeBranchContent>
        </XhTreeBranch>
      </XhTreeTree>
      <!-- 空态占位：一枝都没命中时由组件露出来 -->
      <XhTreeEmpty>没有匹配「{{ keyword }}」的城市</XhTreeEmpty>
    </XhTreeRoot>
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhTextFieldClearTrigger,
  XhTextFieldControl,
  XhTextFieldInput,
  XhTextFieldRoot,
  XhTreeBranch,
  XhTreeBranchContent,
  XhTreeBranchControl,
  XhTreeBranchText,
  XhTreeBranchTrigger,
  XhTreeEmpty,
  XhTreeItem,
  XhTreeItemIndicator,
  XhTreeItemText,
  XhTreeLabel,
  XhTreeRoot,
  XhTreeTree,
} from "@xihan-ui/react";
import { useState } from "react";

interface City {
  value: string;
  label: string;
}

interface Region {
  value: string;
  label: string;
  children: City[];
}

const source: Region[] = [
  {
    value: "east",
    label: "华东",
    children: [
      { value: "sh", label: "上海" },
      { value: "hz", label: "杭州" },
      { value: "nj", label: "南京" },
    ],
  },
  {
    value: "north",
    label: "华北",
    children: [
      { value: "bj", label: "北京" },
      { value: "tj", label: "天津" },
    ],
  },
  {
    value: "south",
    label: "华南",
    children: [
      { value: "gz", label: "广州" },
      { value: "sz", label: "深圳" },
    ],
  },
];

export default function Demo(): ReactNode {
  const [keyword, setKeyword] = useState("");

  return (
    <div style={{ width: "100%", maxWidth: "320px", display: "grid", gap: "12px" }}>
      <XhTextFieldRoot
        type="search"
        placeholder="输入城市名"
        clearable
        value={keyword}
        onValueChange={details => setKeyword(details.value)}
      >
        <XhTextFieldControl>
          <XhTextFieldInput aria-label="城市关键词" />
          <XhTextFieldClearTrigger />
        </XhTextFieldControl>
      </XhTextFieldRoot>

      {/* 标记照整棵树写：不在搜索结果里的节点由组件收起 */}
      <XhTreeRoot collection={source} defaultExpandedValue={["east"]} filterText={keyword}>
        <XhTreeLabel>投放城市</XhTreeLabel>
        <XhTreeTree>
          {source.map(region => (
            <XhTreeBranch key={region.value} value={region.value}>
              <XhTreeBranchControl>
                <XhTreeBranchTrigger />
                <XhTreeBranchText>{region.label}</XhTreeBranchText>
                <XhTreeItemIndicator />
              </XhTreeBranchControl>
              <XhTreeBranchContent>
                {region.children.map(city => (
                  <XhTreeItem key={city.value} value={city.value}>
                    <XhTreeItemText>{city.label}</XhTreeItemText>
                    <XhTreeItemIndicator />
                  </XhTreeItem>
                ))}
              </XhTreeBranchContent>
            </XhTreeBranch>
          ))}
        </XhTreeTree>
        {/* 空态占位：一枝都没命中时由组件露出来 */}
        <XhTreeEmpty>{`没有匹配「${keyword}」的城市`}</XhTreeEmpty>
      </XhTreeRoot>
    </div>
  );
}
```

```html
<div style="width: 100%; max-width: 320px; display: grid; gap: 12px">
  <xh-text-field id="tree-filter-keyword" type="search" placeholder="输入城市名" clearable>
    <div data-xh-part="root">
      <div data-xh-part="control">
        <input data-xh-part="input" aria-label="城市关键词" />
        <button data-xh-part="clear-trigger"></button>
      </div>
    </div>
  </xh-text-field>

  <xh-tree id="tree-filter">
    <div data-xh-part="root">
      <span data-xh-part="label">投放城市</span>
      <div data-xh-part="tree">
        <div data-xh-part="branch" value="east">
          <div data-xh-part="branch-control">
            <span data-xh-part="branch-trigger"></span>
            <span data-xh-part="branch-text">华东</span>
            <span data-xh-part="item-indicator"></span>
          </div>
          <div data-xh-part="branch-content">
            <div data-xh-part="item" value="sh">
              <span data-xh-part="item-text">上海</span>
              <span data-xh-part="item-indicator"></span>
            </div>
            <div data-xh-part="item" value="hz">
              <span data-xh-part="item-text">杭州</span>
              <span data-xh-part="item-indicator"></span>
            </div>
            <div data-xh-part="item" value="nj">
              <span data-xh-part="item-text">南京</span>
              <span data-xh-part="item-indicator"></span>
            </div>
          </div>
        </div>
        <div data-xh-part="branch" value="north">
          <div data-xh-part="branch-control">
            <span data-xh-part="branch-trigger"></span>
            <span data-xh-part="branch-text">华北</span>
            <span data-xh-part="item-indicator"></span>
          </div>
          <div data-xh-part="branch-content">
            <div data-xh-part="item" value="bj">
              <span data-xh-part="item-text">北京</span>
              <span data-xh-part="item-indicator"></span>
            </div>
            <div data-xh-part="item" value="tj">
              <span data-xh-part="item-text">天津</span>
              <span data-xh-part="item-indicator"></span>
            </div>
          </div>
        </div>
        <div data-xh-part="branch" value="south">
          <div data-xh-part="branch-control">
            <span data-xh-part="branch-trigger"></span>
            <span data-xh-part="branch-text">华南</span>
            <span data-xh-part="item-indicator"></span>
          </div>
          <div data-xh-part="branch-content">
            <div data-xh-part="item" value="gz">
              <span data-xh-part="item-text">广州</span>
              <span data-xh-part="item-indicator"></span>
            </div>
            <div data-xh-part="item" value="sz">
              <span data-xh-part="item-text">深圳</span>
              <span data-xh-part="item-indicator"></span>
            </div>
          </div>
        </div>
      </div>
      <!-- 空态占位：一枝都没命中时由元素露出来 -->
      <div data-xh-part="empty"></div>
    </div>
  </xh-tree>
</div>

<script type="module">
  const host = document.getElementById("tree-filter");
  const keyword = document.getElementById("tree-filter-keyword");
  const empty = host.querySelector('[data-xh-part="empty"]');

  const source = [
    {
      value: "east",
      label: "华东",
      children: [
        { value: "sh", label: "上海" },
        { value: "hz", label: "杭州" },
        { value: "nj", label: "南京" },
      ],
    },
    {
      value: "north",
      label: "华北",
      children: [
        { value: "bj", label: "北京" },
        { value: "tj", label: "天津" },
      ],
    },
    {
      value: "south",
      label: "华南",
      children: [
        { value: "gz", label: "广州" },
        { value: "sz", label: "深圳" },
      ],
    },
  ];

  // 标记照整棵树写：不在搜索结果里的节点由元素收起
  host.collection = source;
  host.defaultExpandedValue = ["east"];

  keyword.addEventListener("value-change", (event) => {
    host.filterText = event.detail.value;
    empty.textContent = `没有匹配「${event.detail.value.trim()}」的城市`;
  });
</script>
```

### 异步加载子节点

节点写 hasChildren，首次展开时组件调 loadChildren 取子项：在途转圈并报告 aria-busy，取回后由组件暂存，收起再展开不重复请求；运维中心第一次会失败，点重试或在该行按 Enter 再取

```vue
<script setup lang="ts">
import { XhTreeRoot } from "@xihan-ui/vue";

interface Node {
  value: string;
  label?: string;
  hasChildren?: boolean;
}

// hasChildren 标出还没取回子项的部门；没写的是叶子，不用取
const collection: Node[] = [
  { value: "rd", label: "研发中心", hasChildren: true },
  { value: "ops", label: "运维中心", hasChildren: true },
  { value: "biz", label: "业务中心", hasChildren: true },
  { value: "board", label: "董事办" },
];

const staff: Record<string, string[]> = {
  rd: ["赵一", "钱二"],
  ops: ["孙三"],
  biz: ["李四", "周五", "吴六"],
};

const failedOnce = new Set<string>();

// 这里用定时器代替一次请求；收起分支或卸载时 signal 中止它
function loadChildren({ node, signal }: { node: Node; signal: AbortSignal }): Promise<Node[]> {
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => {
      if (node.value === "ops" && !failedOnce.has(node.value)) {
        failedOnce.add(node.value);
        reject(new Error("网络错误"));
        return;
      }
      resolve((staff[node.value] ?? []).map((name, index) => ({ value: `${node.value}-${index}`, label: name })));
    }, 800);
    signal.addEventListener("abort", () => {
      window.clearTimeout(timer);
      reject(signal.reason);
    });
  });
}
</script>

<template>
  <XhTreeRoot
    :collection="collection"
    :load-children="loadChildren"
    label="组织架构"
    style="inline-size: 100%; max-inline-size: 320px"
  />
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhTreeRoot } from "@xihan-ui/react";

interface Node {
  value: string;
  label?: string;
  hasChildren?: boolean;
}

// hasChildren 标出还没取回子项的部门；没写的是叶子，不用取
const collection: Node[] = [
  { value: "rd", label: "研发中心", hasChildren: true },
  { value: "ops", label: "运维中心", hasChildren: true },
  { value: "biz", label: "业务中心", hasChildren: true },
  { value: "board", label: "董事办" },
];

const staff: Record<string, string[]> = {
  rd: ["赵一", "钱二"],
  ops: ["孙三"],
  biz: ["李四", "周五", "吴六"],
};

const failedOnce = new Set<string>();

// 这里用定时器代替一次请求；收起分支或卸载时 signal 中止它
function loadChildren({ node, signal }: { node: Node; signal: AbortSignal }): Promise<Node[]> {
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => {
      if (node.value === "ops" && !failedOnce.has(node.value)) {
        failedOnce.add(node.value);
        reject(new Error("网络错误"));
        return;
      }
      resolve((staff[node.value] ?? []).map((name, index) => ({ value: `${node.value}-${index}`, label: name })));
    }, 800);
    signal.addEventListener("abort", () => {
      window.clearTimeout(timer);
      reject(signal.reason);
    });
  });
}

export default function Demo(): ReactNode {
  return (
    <XhTreeRoot
      collection={collection}
      loadChildren={loadChildren}
      label="组织架构"
      style={{ inlineSize: "100%", maxInlineSize: 320 }}
    />
  );
}
```

```html
<xh-tree id="tree-async" label="组织架构">
  <div data-xh-part="root" style="inline-size: 100%; max-inline-size: 320px"></div>
</xh-tree>

<script type="module">
  const tree = document.getElementById("tree-async");

  // hasChildren 标出还没取回子项的部门；没写的是叶子，不用取
  tree.collection = [
    { value: "rd", label: "研发中心", hasChildren: true },
    { value: "ops", label: "运维中心", hasChildren: true },
    { value: "biz", label: "业务中心", hasChildren: true },
    { value: "board", label: "董事办" },
  ];

  const staff = {
    rd: ["赵一", "钱二"],
    ops: ["孙三"],
    biz: ["李四", "周五", "吴六"],
  };

  const failedOnce = new Set();

  // 这里用定时器代替一次请求；收起分支或卸载时 signal 中止它
  tree.loadChildren = ({ node, signal }) => new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => {
      if (node.value === "ops" && !failedOnce.has(node.value)) {
        failedOnce.add(node.value);
        reject(new Error("网络错误"));
        return;
      }
      resolve((staff[node.value] ?? []).map((name, index) => ({ value: `${node.value}-${index}`, label: name })));
    }, 800);
    signal.addEventListener("abort", () => {
      window.clearTimeout(timer);
      reject(signal.reason);
    });
  });
</script>
```

### 前缀与行尾

行中放置什么由标记决定：文字前放图标、文字后放操作，展开箭头也可以移到行尾

```vue
<script setup lang="ts">
import { FileIcon, FolderIcon } from "@xihan-ui/icons";
import {
  XhButton,
  XhIcon,
  XhTreeBranch,
  XhTreeBranchContent,
  XhTreeBranchControl,
  XhTreeBranchText,
  XhTreeBranchTrigger,
  XhTreeItem,
  XhTreeItemIndicator,
  XhTreeItemText,
  XhTreeLabel,
  XhTreeRoot,
  XhTreeTree,
} from "@xihan-ui/vue";
import { ref } from "vue";

const collection = [
  {
    value: "src",
    label: "src",
    children: [
      { value: "index", label: "index.ts" },
      { value: "app", label: "app.vue" },
    ],
  },
  {
    value: "docs",
    label: "docs",
    children: [{ value: "guide", label: "guide.md" }],
  },
];

const log = ref("（还没动过）");

function rename(label: string): void {
  log.value = `重命名 ${label}`;
}
</script>

<template>
  <div style="width: 100%; max-width: 320px; display: grid; gap: 12px">
    <XhTreeRoot :collection="collection" :default-expanded-value="['src']">
      <XhTreeLabel>工作区</XhTreeLabel>
      <XhTreeTree>
        <XhTreeBranch v-for="dir in collection" :key="dir.value" :value="dir.value">
          <XhTreeBranchControl>
            <XhIcon :icon="FolderIcon" />
            <XhTreeBranchText>{{ dir.label }}</XhTreeBranchText>
            <XhTreeBranchTrigger />
            <XhTreeItemIndicator />
          </XhTreeBranchControl>
          <XhTreeBranchContent>
            <XhTreeItem v-for="file in dir.children" :key="file.value" :value="file.value">
              <XhIcon :icon="FileIcon" />
              <XhTreeItemText>{{ file.label }}</XhTreeItemText>
              <!-- 掐断冒泡，否则点按钮连带把这一行也选上 -->
              <XhButton variant="ghost" size="sm" @click.stop="rename(file.label)">重命名</XhButton>
              <XhTreeItemIndicator />
            </XhTreeItem>
          </XhTreeBranchContent>
        </XhTreeBranch>
      </XhTreeTree>
    </XhTreeRoot>
    <span data-demo-output>{{ log }}</span>
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import { FileIcon, FolderIcon } from "@xihan-ui/icons";
import {
  XhButton,
  XhIcon,
  XhTreeBranch,
  XhTreeBranchContent,
  XhTreeBranchControl,
  XhTreeBranchText,
  XhTreeBranchTrigger,
  XhTreeItem,
  XhTreeItemIndicator,
  XhTreeItemText,
  XhTreeLabel,
  XhTreeRoot,
  XhTreeTree,
} from "@xihan-ui/react";
import { useState } from "react";

const collection = [
  {
    value: "src",
    label: "src",
    children: [
      { value: "index", label: "index.ts" },
      { value: "app", label: "app.vue" },
    ],
  },
  {
    value: "docs",
    label: "docs",
    children: [{ value: "guide", label: "guide.md" }],
  },
];

export default function Demo(): ReactNode {
  const [log, setLog] = useState("（还没动过）");

  function rename(label: string): void {
    setLog(`重命名 ${label}`);
  }

  return (
    <div style={{ width: "100%", maxWidth: "320px", display: "grid", gap: "12px" }}>
      <XhTreeRoot collection={collection} defaultExpandedValue={["src"]}>
        <XhTreeLabel>工作区</XhTreeLabel>
        <XhTreeTree>
          {collection.map(dir => (
            <XhTreeBranch key={dir.value} value={dir.value}>
              <XhTreeBranchControl>
                <XhIcon icon={FolderIcon} />
                <XhTreeBranchText>{dir.label}</XhTreeBranchText>
                <XhTreeBranchTrigger />
                <XhTreeItemIndicator />
              </XhTreeBranchControl>
              <XhTreeBranchContent>
                {dir.children.map(file => (
                  <XhTreeItem key={file.value} value={file.value}>
                    <XhIcon icon={FileIcon} />
                    <XhTreeItemText>{file.label}</XhTreeItemText>
                    {/* 掐断冒泡，否则点按钮连带把这一行也选上 */}
                    <XhButton
                      variant="ghost"
                      size="sm"
                      onClick={(event) => {
                        event.stopPropagation();
                        rename(file.label);
                      }}
                    >
                      重命名
                    </XhButton>
                    <XhTreeItemIndicator />
                  </XhTreeItem>
                ))}
              </XhTreeBranchContent>
            </XhTreeBranch>
          ))}
        </XhTreeTree>
      </XhTreeRoot>
      <span data-demo-output>{log}</span>
    </div>
  );
}
```

```html
<div style="width: 100%; max-width: 320px; display: grid; gap: 12px">
  <xh-tree id="tree-prefix-suffix">
    <div data-xh-part="root">
      <span data-xh-part="label">工作区</span>
      <div data-xh-part="tree">
        <div data-xh-part="branch" value="src">
          <div data-xh-part="branch-control">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="inline-size: var(--xh-icon-size); block-size: var(--xh-icon-size)"><path d="M21.5 18.5a2 2 0 0 1-2 2h-15a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2h4.5l2 3h8.5a2 2 0 0 1 2 2Z"/></svg>
            <span data-xh-part="branch-text">src</span>
            <!-- 指示器不带点击语义，展开态转 90° 全靠皮肤读 data-state -->
            <span data-xh-part="branch-trigger"></span>
            <span data-xh-part="item-indicator"></span>
          </div>
          <div data-xh-part="branch-content">
            <div data-xh-part="item" value="index">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="inline-size: var(--xh-icon-size); block-size: var(--xh-icon-size)"><path d="M14 2.5H6.5a2 2 0 0 0-2 2v15a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V8Z"/><path d="M14 2.5V6a2 2 0 0 0 2 2h3.5"/></svg>
              <span data-xh-part="item-text">index.ts</span>
              <xh-button variant="ghost" size="sm" data-rename="index.ts"><button data-xh-part="root">重命名</button></xh-button>
              <span data-xh-part="item-indicator"></span>
            </div>
            <div data-xh-part="item" value="app">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="inline-size: var(--xh-icon-size); block-size: var(--xh-icon-size)"><path d="M14 2.5H6.5a2 2 0 0 0-2 2v15a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V8Z"/><path d="M14 2.5V6a2 2 0 0 0 2 2h3.5"/></svg>
              <span data-xh-part="item-text">app.vue</span>
              <xh-button variant="ghost" size="sm" data-rename="app.vue"><button data-xh-part="root">重命名</button></xh-button>
              <span data-xh-part="item-indicator"></span>
            </div>
          </div>
        </div>

        <div data-xh-part="branch" value="docs">
          <div data-xh-part="branch-control">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="inline-size: var(--xh-icon-size); block-size: var(--xh-icon-size)"><path d="M21.5 18.5a2 2 0 0 1-2 2h-15a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2h4.5l2 3h8.5a2 2 0 0 1 2 2Z"/></svg>
            <span data-xh-part="branch-text">docs</span>
            <span data-xh-part="branch-trigger"></span>
            <span data-xh-part="item-indicator"></span>
          </div>
          <div data-xh-part="branch-content">
            <div data-xh-part="item" value="guide">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="inline-size: var(--xh-icon-size); block-size: var(--xh-icon-size)"><path d="M14 2.5H6.5a2 2 0 0 0-2 2v15a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V8Z"/><path d="M14 2.5V6a2 2 0 0 0 2 2h3.5"/></svg>
              <span data-xh-part="item-text">guide.md</span>
              <xh-button variant="ghost" size="sm" data-rename="guide.md"><button data-xh-part="root">重命名</button></xh-button>
              <span data-xh-part="item-indicator"></span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </xh-tree>
  <span id="tree-prefix-suffix-log" data-demo-output>（还没动过）</span>
</div>

<script type="module">
  const tree = document.getElementById("tree-prefix-suffix");
  const log = document.getElementById("tree-prefix-suffix-log");

  tree.collection = [
    {
      value: "src",
      label: "src",
      children: [
        { value: "index", label: "index.ts" },
        { value: "app", label: "app.vue" },
      ],
    },
    {
      value: "docs",
      label: "docs",
      children: [{ value: "guide", label: "guide.md" }],
    },
  ];

  tree.expandedValue = ["src"];
  tree.addEventListener(
    "expanded-value-change",
    (event) => (tree.expandedValue = event.detail.value),
  );

  for (const button of tree.querySelectorAll("[data-rename]")) {
    button.addEventListener("click", (event) => {
      // 掐断冒泡，否则点按钮连带把这一行也选上
      event.stopPropagation();
      log.textContent = `重命名 ${button.dataset.rename}`;
    });
  }
</script>
```

### 级联勾选

multiple 加 cascade 内建父子传导：点击分支整枝勾选、子全勾则父勾、部分勾选为半选；勾选框排在行首，半选在方框里画横杠，两态都由组件报告

```vue
<script setup lang="ts">
import {
  XhTreeBranch,
  XhTreeBranchContent,
  XhTreeBranchControl,
  XhTreeBranchText,
  XhTreeBranchTrigger,
  XhTreeItem,
  XhTreeItemIndicator,
  XhTreeItemText,
  XhTreeLabel,
  XhTreeRoot,
  XhTreeTree,
} from "@xihan-ui/vue";
import { ref } from "vue";

const collection = [
  {
    value: "east",
    label: "华东",
    children: [
      { value: "sh", label: "上海" },
      { value: "hz", label: "杭州" },
      { value: "nj", label: "南京" },
    ],
  },
  {
    value: "north",
    label: "华北",
    children: [
      { value: "bj", label: "北京" },
      { value: "tj", label: "天津" },
    ],
  },
];

const selected = ref<string[]>(["hz"]);
</script>

<template>
  <div style="display: grid; gap: 8px; justify-items: start">
    <XhTreeRoot
      v-model:selection="selected"
      :collection="collection"
      :default-expanded-value="['east', 'north']"
      selection-mode="multiple"
      cascade
    >
      <XhTreeLabel>投放城市</XhTreeLabel>
      <XhTreeTree>
        <XhTreeBranch v-for="region in collection" :key="region.value" :value="region.value">
          <XhTreeBranchControl>
            <XhTreeBranchTrigger />
            <XhTreeBranchText>{{ region.label }}</XhTreeBranchText>
            <XhTreeItemIndicator />
          </XhTreeBranchControl>
          <XhTreeBranchContent>
            <XhTreeItem v-for="city in region.children" :key="city.value" :value="city.value">
              <XhTreeItemText>{{ city.label }}</XhTreeItemText>
              <XhTreeItemIndicator />
            </XhTreeItem>
          </XhTreeBranchContent>
        </XhTreeBranch>
      </XhTreeTree>
    </XhTreeRoot>
    <p data-demo-output>选中值（默认只收叶）：{{ selected.length ? selected.join("、") : "（无）" }}</p>
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhTreeBranch,
  XhTreeBranchContent,
  XhTreeBranchControl,
  XhTreeBranchText,
  XhTreeBranchTrigger,
  XhTreeItem,
  XhTreeItemIndicator,
  XhTreeItemText,
  XhTreeLabel,
  XhTreeRoot,
  XhTreeTree,
} from "@xihan-ui/react";
import { useState } from "react";

const collection = [
  {
    value: "east",
    label: "华东",
    children: [
      { value: "sh", label: "上海" },
      { value: "hz", label: "杭州" },
      { value: "nj", label: "南京" },
    ],
  },
  {
    value: "north",
    label: "华北",
    children: [
      { value: "bj", label: "北京" },
      { value: "tj", label: "天津" },
    ],
  },
];

export default function Demo(): ReactNode {
  const [selected, setSelected] = useState<string[]>(["hz"]);

  return (
    <div style={{ display: "grid", gap: "8px", justifyItems: "start" }}>
      <XhTreeRoot
        selection={selected}
        onSelectionChange={details => setSelected(details.value)}
        collection={collection}
        defaultExpandedValue={["east", "north"]}
        selectionMode="multiple"
        cascade
      >
        <XhTreeLabel>投放城市</XhTreeLabel>
        <XhTreeTree>
          {collection.map(region => (
            <XhTreeBranch key={region.value} value={region.value}>
              <XhTreeBranchControl>
                <XhTreeBranchTrigger />
                <XhTreeBranchText>{region.label}</XhTreeBranchText>
                <XhTreeItemIndicator />
              </XhTreeBranchControl>
              <XhTreeBranchContent>
                {region.children.map(city => (
                  <XhTreeItem key={city.value} value={city.value}>
                    <XhTreeItemText>{city.label}</XhTreeItemText>
                    <XhTreeItemIndicator />
                  </XhTreeItem>
                ))}
              </XhTreeBranchContent>
            </XhTreeBranch>
          ))}
        </XhTreeTree>
      </XhTreeRoot>
      <p data-demo-output>{`选中值（默认只收叶）：${selected.length ? selected.join("、") : "（无）"}`}</p>
    </div>
  );
}
```

```html
<div style="display: grid; gap: 8px; justify-items: start">
  <xh-tree id="tree-checkable" selection-mode="multiple" cascade>
    <div data-xh-part="root">
      <span data-xh-part="label">投放城市</span>
      <div data-xh-part="tree">
        <div data-xh-part="branch" value="east">
          <div data-xh-part="branch-control">
            <span data-xh-part="branch-trigger"></span>
            <span data-xh-part="branch-text">华东</span>
            <span data-xh-part="item-indicator"></span>
          </div>
          <div data-xh-part="branch-content">
            <div data-xh-part="item" value="sh">
              <span data-xh-part="item-text">上海</span>
              <span data-xh-part="item-indicator"></span>
            </div>
            <div data-xh-part="item" value="hz">
              <span data-xh-part="item-text">杭州</span>
              <span data-xh-part="item-indicator"></span>
            </div>
            <div data-xh-part="item" value="nj">
              <span data-xh-part="item-text">南京</span>
              <span data-xh-part="item-indicator"></span>
            </div>
          </div>
        </div>

        <div data-xh-part="branch" value="north">
          <div data-xh-part="branch-control">
            <span data-xh-part="branch-trigger"></span>
            <span data-xh-part="branch-text">华北</span>
            <span data-xh-part="item-indicator"></span>
          </div>
          <div data-xh-part="branch-content">
            <div data-xh-part="item" value="bj">
              <span data-xh-part="item-text">北京</span>
              <span data-xh-part="item-indicator"></span>
            </div>
            <div data-xh-part="item" value="tj">
              <span data-xh-part="item-text">天津</span>
              <span data-xh-part="item-indicator"></span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </xh-tree>
  <p data-demo-output>选中值（默认只收叶）：<span id="tree-checkable-value">hz</span></p>
</div>

<script type="module">
  const tree = document.getElementById("tree-checkable");
  const readout = document.getElementById("tree-checkable-value");

  tree.collection = [
    {
      value: "east",
      label: "华东",
      children: [
        { value: "sh", label: "上海" },
        { value: "hz", label: "杭州" },
        { value: "nj", label: "南京" },
      ],
    },
    {
      value: "north",
      label: "华北",
      children: [
        { value: "bj", label: "北京" },
        { value: "tj", label: "天津" },
      ],
    },
  ];

  tree.expandedValue = ["east", "north"];
  tree.addEventListener(
    "expanded-value-change",
    (event) => (tree.expandedValue = event.detail.value),
  );

  tree.selection = ["hz"];
  tree.addEventListener("selection-change", (event) => {
    tree.selection = event.detail.value;
    readout.textContent = event.detail.value.join("、") || "（无）";
  });
</script>
```

### 拖拽移动

整个节点都是拖动源：按住拖到目标位置松手，也可以 Tab 进树后用 Alt + 上下键在同层移动、Alt + 左右键改变层级。三档落点（插在前 / 插在后 / 放进目录）连同指示线、自我后代守卫与读屏播报都归库；树仍不拥有数据，宿主只需按库报告的 value、parent、index 调整数组，外加一条 allowNodeDrop 决定本次是否允许

```vue
<script setup lang="ts">
import { FileIcon } from "@xihan-ui/icons";
import {
  XhIcon,
  XhTreeBranch,
  XhTreeBranchContent,
  XhTreeBranchControl,
  XhTreeBranchText,
  XhTreeBranchTrigger,
  XhTreeItem,
  XhTreeItemIndicator,
  XhTreeItemText,
  XhTreeLabel,
  XhTreeLiveRegion,
  XhTreeRoot,
  XhTreeTree,
} from "@xihan-ui/vue";
import { ref } from "vue";

/** 库报的落点：把 value 搬到 parent 下面的第 index 位；parent 为 null 即根层。 */
interface Move {
  value: string;
  parent: string | null;
  index: number;
}

/** 文件：叶子，收不下东西。 */
interface Doc {
  value: string;
  label: string;
}

/** 目录：装文件的那一层。 */
interface Folder extends Doc {
  children: Doc[];
}

type Entry = Doc | Folder;

const collection = ref<Entry[]>([
  {
    value: "inbox",
    label: "收件箱",
    children: [
      { value: "f1", label: "报价单.pdf" },
      { value: "f2", label: "周报.md" },
      { value: "f3", label: "会议纪要.md" },
    ],
  },
  {
    value: "archive",
    label: "归档",
    children: [{ value: "f4", label: "去年总结.docx" }],
  },
  { value: "trash", label: "回收站", children: [] },
]);

const log = ref("按住任意一行拖走，或 Tab 进树里按 Alt + 方向键搬");

const isFolder = (entry: Entry): entry is Folder => "children" in entry;

// 目录只待在根层（下面那条 allowNodeDrop 保证了这点），找目录就是在根层找
function folderOf(value: string): Folder | undefined {
  return collection.value.filter(isFolder).find(folder => folder.value === value);
}

/** parent 指的那一层：根层是 collection 本身，目录是它的 children。 */
function levelOf(parent: string | null): Entry[] | undefined {
  return parent == null ? collection.value : folderOf(parent)?.children;
}

// 这一次搬家许不许。库自己兜住的是「落进自己的后代」与「落在禁用节点上」，
// 剩下的是这份数据的规矩：只有目录收得下东西，而且只收文件——
// 目录因此永远待在根层，回收站也收不到整个目录。
function allowNodeDrop(move: Move): boolean {
  if (move.parent == null)
    return true;
  return folderOf(move.parent) != null && folderOf(move.value) == null;
}

// 树从不拥有数据：库只说搬到哪个父下面的第几位，改数组这一下归宿主。
// index 已经算过「先摘后插」，照着先摘再插即可。
function onNodeMove(move: Move): void {
  const levels: Entry[][] = [
    collection.value,
    ...collection.value.filter(isFolder).map(folder => folder.children),
  ];
  const from = levels.find(level => level.some(node => node.value === move.value));
  const into = levelOf(move.parent);
  if (!from || !into)
    return;
  const [moved] = from.splice(
    from.findIndex(node => node.value === move.value),
    1,
  );
  if (!moved)
    return;
  into.splice(move.index, 0, moved);
  const where = move.parent == null ? "根层" : (folderOf(move.parent)?.label ?? move.parent);
  log.value = `${moved.label} 搬到了${where}第 ${move.index + 1} 位`;
}
</script>

<template>
  <div style="width: 100%; max-width: 320px; display: grid; gap: 12px">
    <XhTreeRoot
      :collection="collection"
      :default-expanded-value="['inbox', 'archive', 'trash']"
      :allow-node-drop="allowNodeDrop"
      node-reorderable
      @node-move="onNodeMove"
    >
      <XhTreeLabel>邮箱目录</XhTreeLabel>
      <XhTreeTree>
        <template v-for="entry in collection" :key="entry.value">
          <XhTreeBranch v-if="isFolder(entry)" :value="entry.value">
            <XhTreeBranchControl>
              <XhTreeBranchTrigger />
              <XhTreeBranchText>{{ entry.label }}</XhTreeBranchText>
              <span style="margin-inline-start: auto">{{ entry.children.length }}</span>
              <XhTreeItemIndicator />
            </XhTreeBranchControl>
            <XhTreeBranchContent>
              <XhTreeItem v-for="file in entry.children" :key="file.value" :value="file.value">
                <XhIcon :icon="FileIcon" />
                <XhTreeItemText>{{ file.label }}</XhTreeItemText>
                <XhTreeItemIndicator />
              </XhTreeItem>
            </XhTreeBranchContent>
          </XhTreeBranch>
          <!-- 文件退到根层就不在任何目录里了，那一层直接是它自己 -->
          <XhTreeItem v-else :value="entry.value">
            <XhIcon :icon="FileIcon" />
            <XhTreeItemText>{{ entry.label }}</XhTreeItemText>
            <XhTreeItemIndicator />
          </XhTreeItem>
        </template>
      </XhTreeTree>
      <!-- 播报区视觉隐藏，必须在拖动开始之前就在 DOM 上 -->
      <XhTreeLiveRegion />
    </XhTreeRoot>
    <span data-demo-output>{{ log }}</span>
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import { FileIcon } from "@xihan-ui/icons";
import {
  XhIcon,
  XhTreeBranch,
  XhTreeBranchContent,
  XhTreeBranchControl,
  XhTreeBranchText,
  XhTreeBranchTrigger,
  XhTreeItem,
  XhTreeItemIndicator,
  XhTreeItemText,
  XhTreeLabel,
  XhTreeLiveRegion,
  XhTreeRoot,
  XhTreeTree,
} from "@xihan-ui/react";
import { Fragment, useState } from "react";

/** 库报的落点：把 value 搬到 parent 下面的第 index 位；parent 为 null 即根层。 */
interface Move {
  value: string;
  parent: string | null;
  index: number;
}

/** 文件：叶子，收不下东西。 */
interface Doc {
  value: string;
  label: string;
}

/** 目录：装文件的那一层。 */
interface Folder extends Doc {
  children: Doc[];
}

type Entry = Doc | Folder;

const initial: Entry[] = [
  {
    value: "inbox",
    label: "收件箱",
    children: [
      { value: "f1", label: "报价单.pdf" },
      { value: "f2", label: "周报.md" },
      { value: "f3", label: "会议纪要.md" },
    ],
  },
  {
    value: "archive",
    label: "归档",
    children: [{ value: "f4", label: "去年总结.docx" }],
  },
  { value: "trash", label: "回收站", children: [] },
];

const isFolder = (entry: Entry): entry is Folder => "children" in entry;

/** 在整棵树里按 value 找那个节点。 */
function findEntry(entries: Entry[], value: string): Entry | undefined {
  for (const entry of entries) {
    if (entry.value === value)
      return entry;
    if (isFolder(entry)) {
      const hit = entry.children.find(child => child.value === value);
      if (hit)
        return hit;
    }
  }
  return undefined;
}

export default function Demo(): ReactNode {
  const [collection, setCollection] = useState<Entry[]>(initial);
  const [log, setLog] = useState("按住任意一行拖走，或 Tab 进树里按 Alt + 方向键搬");

  // 目录只待在根层（下面那条 allowNodeDrop 保证了这点），找目录就是在根层找
  function folderOf(value: string): Folder | undefined {
    return collection.filter(isFolder).find(folder => folder.value === value);
  }

  // 这一次搬家许不许。库自己兜住的是「落进自己的后代」与「落在禁用节点上」，
  // 剩下的是这份数据的规矩：只有目录收得下东西，而且只收文件——
  // 目录因此永远待在根层，回收站也收不到整个目录。
  function allowNodeDrop(move: Move): boolean {
    if (move.parent == null)
      return true;
    return folderOf(move.parent) != null && folderOf(move.value) == null;
  }

  // 树从不拥有数据：库只说搬到哪个父下面的第几位，改数组这一下归宿主。
  // index 已经算过「先摘后插」，照着先摘再插即可。
  function onNodeMove(move: Move): void {
    const moved = findEntry(collection, move.value);
    if (!moved)
      return;
    setCollection((current) => {
      // 先摘：根层与每个目录里都把它去掉
      const pruned = current
        .filter(entry => entry.value !== move.value)
        .map(entry => (isFolder(entry)
          ? { ...entry, children: entry.children.filter(child => child.value !== move.value) }
          : entry));
      if (move.parent == null) {
        const next = [...pruned];
        next.splice(move.index, 0, moved);
        return next;
      }
      return pruned.map((entry) => {
        if (!isFolder(entry) || entry.value !== move.parent)
          return entry;
        const children = [...entry.children];
        children.splice(move.index, 0, moved);
        return { ...entry, children };
      });
    });
    const where = move.parent == null ? "根层" : (folderOf(move.parent)?.label ?? move.parent);
    setLog(`${moved.label} 搬到了${where}第 ${move.index + 1} 位`);
  }

  return (
    <div style={{ width: "100%", maxWidth: "320px", display: "grid", gap: "12px" }}>
      <XhTreeRoot
        collection={collection}
        defaultExpandedValue={["inbox", "archive", "trash"]}
        allowNodeDrop={allowNodeDrop}
        nodeReorderable
        onNodeMove={onNodeMove}
      >
        <XhTreeLabel>邮箱目录</XhTreeLabel>
        <XhTreeTree>
          {collection.map(entry => (
            <Fragment key={entry.value}>
              {isFolder(entry)
                ? (
                    <XhTreeBranch value={entry.value}>
                      <XhTreeBranchControl>
                        <XhTreeBranchTrigger />
                        <XhTreeBranchText>{entry.label}</XhTreeBranchText>
                        <span style={{ marginInlineStart: "auto" }}>{entry.children.length}</span>
                        <XhTreeItemIndicator />
                      </XhTreeBranchControl>
                      <XhTreeBranchContent>
                        {entry.children.map(file => (
                          <XhTreeItem key={file.value} value={file.value}>
                            <XhIcon icon={FileIcon} />
                            <XhTreeItemText>{file.label}</XhTreeItemText>
                            <XhTreeItemIndicator />
                          </XhTreeItem>
                        ))}
                      </XhTreeBranchContent>
                    </XhTreeBranch>
                  )
                : (
                    // 文件退到根层就不在任何目录里了，那一层直接是它自己
                    <XhTreeItem value={entry.value}>
                      <XhIcon icon={FileIcon} />
                      <XhTreeItemText>{entry.label}</XhTreeItemText>
                      <XhTreeItemIndicator />
                    </XhTreeItem>
                  )}
            </Fragment>
          ))}
        </XhTreeTree>
        {/* 播报区视觉隐藏，必须在拖动开始之前就在 DOM 上 */}
        <XhTreeLiveRegion />
      </XhTreeRoot>
      <span data-demo-output>{log}</span>
    </div>
  );
}
```

```html
<div style="width: 100%; max-width: 320px; display: grid; gap: 12px">
  <!-- 属性名让开 HTML 全局的 draggable：写那个的话浏览器会拿它接管原生拖放 -->
  <xh-tree id="tree-drag-move" node-reorderable>
    <span data-xh-part="label">邮箱目录</span>
    <div data-xh-part="tree">
      <div data-xh-part="branch" value="inbox">
        <div data-xh-part="branch-control">
          <button data-xh-part="branch-trigger"></button>
          <span data-xh-part="branch-text">收件箱</span>
          <span data-xh-part="item-indicator"></span>
        </div>
        <div data-xh-part="branch-content">
          <div data-xh-part="item" value="f1">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="inline-size: var(--xh-icon-size); block-size: var(--xh-icon-size)"><path d="M14 2.5H6.5a2 2 0 0 0-2 2v15a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V8Z"/><path d="M14 2.5V6a2 2 0 0 0 2 2h3.5"/></svg>
            <span data-xh-part="item-text">报价单.pdf</span>
            <span data-xh-part="item-indicator"></span>
          </div>
          <div data-xh-part="item" value="f2">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="inline-size: var(--xh-icon-size); block-size: var(--xh-icon-size)"><path d="M14 2.5H6.5a2 2 0 0 0-2 2v15a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V8Z"/><path d="M14 2.5V6a2 2 0 0 0 2 2h3.5"/></svg>
            <span data-xh-part="item-text">周报.md</span>
            <span data-xh-part="item-indicator"></span>
          </div>
          <div data-xh-part="item" value="f3">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="inline-size: var(--xh-icon-size); block-size: var(--xh-icon-size)"><path d="M14 2.5H6.5a2 2 0 0 0-2 2v15a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V8Z"/><path d="M14 2.5V6a2 2 0 0 0 2 2h3.5"/></svg>
            <span data-xh-part="item-text">会议纪要.md</span>
            <span data-xh-part="item-indicator"></span>
          </div>
        </div>
      </div>
      <div data-xh-part="branch" value="archive">
        <div data-xh-part="branch-control">
          <button data-xh-part="branch-trigger"></button>
          <span data-xh-part="branch-text">归档</span>
          <span data-xh-part="item-indicator"></span>
        </div>
        <div data-xh-part="branch-content">
          <div data-xh-part="item" value="f4">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="inline-size: var(--xh-icon-size); block-size: var(--xh-icon-size)"><path d="M14 2.5H6.5a2 2 0 0 0-2 2v15a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V8Z"/><path d="M14 2.5V6a2 2 0 0 0 2 2h3.5"/></svg>
            <span data-xh-part="item-text">去年总结.docx</span>
            <span data-xh-part="item-indicator"></span>
          </div>
        </div>
      </div>
      <div data-xh-part="branch" value="trash">
        <div data-xh-part="branch-control">
          <button data-xh-part="branch-trigger"></button>
          <span data-xh-part="branch-text">回收站</span>
          <span data-xh-part="item-indicator"></span>
        </div>
        <div data-xh-part="branch-content"></div>
      </div>
    </div>
    <!-- 播报区视觉隐藏，必须在拖动开始之前就在 DOM 上 -->
    <div data-xh-part="live-region"></div>
  </xh-tree>
  <span id="tree-drag-log" data-demo-output>按住任意一行拖走，或 Tab 进树里按 Alt + 方向键搬</span>
</div>

<script type="module">
  const el = document.getElementById("tree-drag-move");
  const log = document.getElementById("tree-drag-log");

  // 层级数据是数组，只走属性
  const collection = [
    {
      value: "inbox",
      label: "收件箱",
      children: [
        { value: "f1", label: "报价单.pdf" },
        { value: "f2", label: "周报.md" },
        { value: "f3", label: "会议纪要.md" },
      ],
    },
    { value: "archive", label: "归档", children: [{ value: "f4", label: "去年总结.docx" }] },
    { value: "trash", label: "回收站", children: [] },
  ];
  el.collection = collection;
  el.defaultExpandedValue = ["inbox", "archive", "trash"];

  const isFolder = (entry) => Array.isArray(entry.children);
  const folderOf = (value) => collection.filter(isFolder).find((f) => f.value === value);
  const levelOf = (parent) => (parent == null ? collection : folderOf(parent)?.children);

  // 这一次搬家许不许。库自己兜住的是「落进自己的后代」与「落在禁用节点上」，
  // 剩下的是这份数据的规矩：只有目录收得下东西，而且只收文件
  el.allowNodeDrop = (move) => {
    if (move.parent == null) return true;
    return folderOf(move.parent) != null && folderOf(move.value) == null;
  };

  // 树从不拥有数据：库只说搬到哪个父下面的第几位，改数组这一下归宿主。
  // index 已经算过「先摘后插」，照着先摘再插即可
  el.addEventListener("node-move", (event) => {
    const move = event.detail;
    const levels = [collection, ...collection.filter(isFolder).map((f) => f.children)];
    const from = levels.find((level) => level.some((node) => node.value === move.value));
    const into = levelOf(move.parent);
    if (!from || !into) return;
    const [moved] = from.splice(
      from.findIndex((node) => node.value === move.value),
      1,
    );
    if (!moved) return;
    into.splice(move.index, 0, moved);
    // 数组是就地改的，把同一份重新赋回去让元素重推层级
    el.collection = [...collection];
    const where = move.parent == null ? "根层" : (folderOf(move.parent)?.label ?? move.parent);
    log.textContent = `${moved.label} 搬到了${where}第 ${move.index + 1} 位`;
  });
</script>
```

### 末端横排

leaf-orientation 按结构判据横排子节点全为叶子的层；要指定哪一层横排就在节点上标注 childrenOrientation，它比树级值优先，标注 vertical 也可覆盖

```vue
<script setup lang="ts">
import {
  XhSwitch,
  XhTreeBranch,
  XhTreeBranchContent,
  XhTreeBranchControl,
  XhTreeBranchText,
  XhTreeBranchTrigger,
  XhTreeItem,
  XhTreeItemIndicator,
  XhTreeItemText,
  XhTreeLabel,
  XhTreeRoot,
  XhTreeTree,
} from "@xihan-ui/vue";
import { ref } from "vue";

const collection = [
  {
    value: "system",
    label: "系统管理",
    children: [
      {
        // 没标：跟着树级开关走
        value: "user",
        label: "用户管理",
        children: [
          { value: "user:add", label: "新增" },
          { value: "user:edit", label: "编辑" },
          { value: "user:del", label: "删除" },
          { value: "user:export", label: "导出" },
        ],
      },
      {
        // 标了横排：开关拨到竖排也照横
        value: "role",
        label: "角色管理",
        childrenOrientation: "horizontal" as const,
        children: [
          { value: "role:add", label: "新增" },
          { value: "role:grant", label: "授权" },
          { value: "role:del", label: "删除" },
        ],
      },
      {
        // 标了竖排：按住树级的横排
        value: "log",
        label: "日志管理",
        childrenOrientation: "vertical" as const,
        children: [
          { value: "log:view", label: "查看" },
          { value: "log:export", label: "导出" },
        ],
      },
    ],
  },
];

const wide = ref(true);
const selection = ref<string[]>(["user:add"]);
</script>

<template>
  <div style="width: 100%; display: grid; gap: 12px; justify-items: start">
    <label style="display: inline-flex; gap: 6px; align-items: center">
      <XhSwitch v-model:checked="wide" />
      按钮那层横排
    </label>

    <XhTreeRoot
      v-model:selection="selection"
      :collection="collection"
      :leaf-orientation="wide ? 'horizontal' : 'vertical'"
      :default-expanded-value="['system', 'user', 'role', 'log']"
      selection-mode="multiple"
      cascade
    >
      <XhTreeLabel>菜单授权</XhTreeLabel>
      <XhTreeTree>
        <XhTreeBranch v-for="dir in collection" :key="dir.value" :value="dir.value">
          <XhTreeBranchControl>
            <XhTreeBranchTrigger />
            <XhTreeBranchText>{{ dir.label }}</XhTreeBranchText>
            <XhTreeItemIndicator />
          </XhTreeBranchControl>
          <XhTreeBranchContent>
            <XhTreeBranch v-for="menu in dir.children" :key="menu.value" :value="menu.value">
              <XhTreeBranchControl>
                <XhTreeBranchTrigger />
                <XhTreeBranchText>{{ menu.label }}</XhTreeBranchText>
                <XhTreeItemIndicator />
              </XhTreeBranchControl>
              <XhTreeBranchContent>
                <XhTreeItem v-for="btn in menu.children" :key="btn.value" :value="btn.value">
                  <XhTreeItemText>{{ btn.label }}</XhTreeItemText>
                  <XhTreeItemIndicator />
                </XhTreeItem>
              </XhTreeBranchContent>
            </XhTreeBranch>
          </XhTreeBranchContent>
        </XhTreeBranch>
      </XhTreeTree>
    </XhTreeRoot>
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhSwitch,
  XhTreeBranch,
  XhTreeBranchContent,
  XhTreeBranchControl,
  XhTreeBranchText,
  XhTreeBranchTrigger,
  XhTreeItem,
  XhTreeItemIndicator,
  XhTreeItemText,
  XhTreeLabel,
  XhTreeRoot,
  XhTreeTree,
} from "@xihan-ui/react";
import { useState } from "react";

const collection = [
  {
    value: "system",
    label: "系统管理",
    children: [
      {
        // 没标：跟着树级开关走
        value: "user",
        label: "用户管理",
        children: [
          { value: "user:add", label: "新增" },
          { value: "user:edit", label: "编辑" },
          { value: "user:del", label: "删除" },
          { value: "user:export", label: "导出" },
        ],
      },
      {
        // 标了横排：开关拨到竖排也照横
        value: "role",
        label: "角色管理",
        childrenOrientation: "horizontal" as const,
        children: [
          { value: "role:add", label: "新增" },
          { value: "role:grant", label: "授权" },
          { value: "role:del", label: "删除" },
        ],
      },
      {
        // 标了竖排：按住树级的横排
        value: "log",
        label: "日志管理",
        childrenOrientation: "vertical" as const,
        children: [
          { value: "log:view", label: "查看" },
          { value: "log:export", label: "导出" },
        ],
      },
    ],
  },
];

export default function Demo(): ReactNode {
  const [wide, setWide] = useState(true);
  const [selection, setSelection] = useState<string[]>(["user:add"]);

  return (
    <div style={{ width: "100%", display: "grid", gap: "12px", justifyItems: "start" }}>
      <label style={{ display: "inline-flex", gap: "6px", alignItems: "center" }}>
        <XhSwitch checked={wide} onCheckedChange={details => setWide(details.checked)} />
        按钮那层横排
      </label>

      <XhTreeRoot
        selection={selection}
        onSelectionChange={details => setSelection(details.value)}
        collection={collection}
        leafOrientation={wide ? "horizontal" : "vertical"}
        defaultExpandedValue={["system", "user", "role", "log"]}
        selectionMode="multiple"
        cascade
      >
        <XhTreeLabel>菜单授权</XhTreeLabel>
        <XhTreeTree>
          {collection.map(dir => (
            <XhTreeBranch key={dir.value} value={dir.value}>
              <XhTreeBranchControl>
                <XhTreeBranchTrigger />
                <XhTreeBranchText>{dir.label}</XhTreeBranchText>
                <XhTreeItemIndicator />
              </XhTreeBranchControl>
              <XhTreeBranchContent>
                {dir.children.map(menu => (
                  <XhTreeBranch key={menu.value} value={menu.value}>
                    <XhTreeBranchControl>
                      <XhTreeBranchTrigger />
                      <XhTreeBranchText>{menu.label}</XhTreeBranchText>
                      <XhTreeItemIndicator />
                    </XhTreeBranchControl>
                    <XhTreeBranchContent>
                      {menu.children.map(btn => (
                        <XhTreeItem key={btn.value} value={btn.value}>
                          <XhTreeItemText>{btn.label}</XhTreeItemText>
                          <XhTreeItemIndicator />
                        </XhTreeItem>
                      ))}
                    </XhTreeBranchContent>
                  </XhTreeBranch>
                ))}
              </XhTreeBranchContent>
            </XhTreeBranch>
          ))}
        </XhTreeTree>
      </XhTreeRoot>
    </div>
  );
}
```

```html
<div style="width: 100%; display: grid; gap: 12px; justify-items: start">
  <label style="display: inline-flex; gap: 6px; align-items: center">
    <xh-switch id="tree-orientation-wide" default-checked>
      <button data-xh-part="root">
        <span data-xh-part="thumb"></span>
      </button>
    </xh-switch>
    按钮那层横排
  </label>

  <xh-tree id="tree-orientation" selection-mode="multiple" cascade leaf-orientation="horizontal">
    <div data-xh-part="root">
      <span data-xh-part="label">菜单授权</span>
      <div data-xh-part="tree">
        <div data-xh-part="branch" value="system">
          <div data-xh-part="branch-control">
            <span data-xh-part="branch-trigger"></span>
            <span data-xh-part="branch-text">系统管理</span>
            <span data-xh-part="item-indicator"></span>
          </div>
          <div data-xh-part="branch-content">
            <div data-xh-part="branch" value="user">
              <div data-xh-part="branch-control">
                <span data-xh-part="branch-trigger"></span>
                <span data-xh-part="branch-text">用户管理</span>
                <span data-xh-part="item-indicator"></span>
              </div>
              <div data-xh-part="branch-content">
                <div data-xh-part="item" value="user:add">
                  <span data-xh-part="item-text">新增</span>
                  <span data-xh-part="item-indicator"></span>
                </div>
                <div data-xh-part="item" value="user:edit">
                  <span data-xh-part="item-text">编辑</span>
                  <span data-xh-part="item-indicator"></span>
                </div>
                <div data-xh-part="item" value="user:del">
                  <span data-xh-part="item-text">删除</span>
                  <span data-xh-part="item-indicator"></span>
                </div>
                <div data-xh-part="item" value="user:export">
                  <span data-xh-part="item-text">导出</span>
                  <span data-xh-part="item-indicator"></span>
                </div>
              </div>
            </div>

            <div data-xh-part="branch" value="role">
              <div data-xh-part="branch-control">
                <span data-xh-part="branch-trigger"></span>
                <span data-xh-part="branch-text">角色管理</span>
                <span data-xh-part="item-indicator"></span>
              </div>
              <div data-xh-part="branch-content">
                <div data-xh-part="item" value="role:add">
                  <span data-xh-part="item-text">新增</span>
                  <span data-xh-part="item-indicator"></span>
                </div>
                <div data-xh-part="item" value="role:grant">
                  <span data-xh-part="item-text">授权</span>
                  <span data-xh-part="item-indicator"></span>
                </div>
                <div data-xh-part="item" value="role:del">
                  <span data-xh-part="item-text">删除</span>
                  <span data-xh-part="item-indicator"></span>
                </div>
              </div>
            </div>

            <div data-xh-part="branch" value="log">
              <div data-xh-part="branch-control">
                <span data-xh-part="branch-trigger"></span>
                <span data-xh-part="branch-text">日志管理</span>
                <span data-xh-part="item-indicator"></span>
              </div>
              <div data-xh-part="branch-content">
                <div data-xh-part="item" value="log:view">
                  <span data-xh-part="item-text">查看</span>
                  <span data-xh-part="item-indicator"></span>
                </div>
                <div data-xh-part="item" value="log:export">
                  <span data-xh-part="item-text">导出</span>
                  <span data-xh-part="item-indicator"></span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </xh-tree>
</div>

<script type="module">
  const tree = document.getElementById("tree-orientation");
  const wide = document.getElementById("tree-orientation-wide");

  tree.collection = [
    {
      value: "system",
      label: "系统管理",
      children: [
        {
          // 没标：跟着树级开关走
          value: "user",
          label: "用户管理",
          children: [
            { value: "user:add", label: "新增" },
            { value: "user:edit", label: "编辑" },
            { value: "user:del", label: "删除" },
            { value: "user:export", label: "导出" },
          ],
        },
        {
          // 标了横排：开关拨到竖排也照横
          value: "role",
          label: "角色管理",
          childrenOrientation: "horizontal",
          children: [
            { value: "role:add", label: "新增" },
            { value: "role:grant", label: "授权" },
            { value: "role:del", label: "删除" },
          ],
        },
        {
          // 标了竖排：按住树级的横排
          value: "log",
          label: "日志管理",
          childrenOrientation: "vertical",
          children: [
            { value: "log:view", label: "查看" },
            { value: "log:export", label: "导出" },
          ],
        },
      ],
    },
  ];

  tree.expandedValue = ["system", "user", "role", "log"];
  tree.addEventListener(
    "expanded-value-change",
    (event) => (tree.expandedValue = event.detail.value),
  );

  tree.selection = ["user:add"];
  tree.addEventListener(
    "selection-change",
    (event) => (tree.selection = event.detail.value),
  );

  wide.addEventListener("checked-change", (event) => {
    tree.setAttribute("leaf-orientation", event.detail.checked ? "horizontal" : "vertical");
  });
</script>
```

### 形态与尺寸

缺省 ghost 不带外框与底色，树直接落在页面上，variant="outline" 换成带框的外观；size 写到 root 的 data-size，行高、字号、展开箭头与对号盒、层级缩进一起随档，缺省即 md

```vue
<script setup lang="ts">
import {
  XhTreeBranch,
  XhTreeBranchContent,
  XhTreeBranchControl,
  XhTreeBranchText,
  XhTreeBranchTrigger,
  XhTreeItem,
  XhTreeItemIndicator,
  XhTreeItemText,
  XhTreeLabel,
  XhTreeRoot,
  XhTreeTree,
} from "@xihan-ui/vue";

const collection = [
  {
    value: "src",
    label: "src",
    children: [
      { value: "main", label: "main.ts" },
      { value: "app", label: "App.vue" },
    ],
  },
  { value: "readme", label: "README.md" },
];

const variants = ["outline", "ghost"] as const;

// 中间档不传 size，缺省即 md
const sizes = [
  { key: "sm", size: "sm", label: "sm" },
  { key: "md", size: undefined, label: "缺省（md）" },
  { key: "lg", size: "lg", label: "lg" },
] as const;
</script>

<template>
  <div style="display: grid; gap: var(--xh-space-8); inline-size: 100%">
    <div style="display: grid; gap: var(--xh-space-4); inline-size: 100%; max-inline-size: 320px">
      <XhTreeRoot
        v-for="variant in variants"
        :key="variant"
        :collection="collection"
        :variant="variant"
        :default-expanded-value="['src']"
      >
        <XhTreeTree>
          <XhTreeBranch value="src">
            <XhTreeBranchControl>
              <XhTreeBranchTrigger />
              <XhTreeBranchText>src</XhTreeBranchText>
              <XhTreeItemIndicator />
            </XhTreeBranchControl>
            <XhTreeBranchContent>
              <XhTreeItem value="main">
                <XhTreeItemText>main.ts</XhTreeItemText>
                <XhTreeItemIndicator />
              </XhTreeItem>
              <XhTreeItem value="app">
                <XhTreeItemText>App.vue</XhTreeItemText>
                <XhTreeItemIndicator />
              </XhTreeItem>
            </XhTreeBranchContent>
          </XhTreeBranch>
          <XhTreeItem value="readme">
            <XhTreeItemText>README.md</XhTreeItemText>
            <XhTreeItemIndicator />
          </XhTreeItem>
        </XhTreeTree>
      </XhTreeRoot>
    </div>

    <div style="display: flex; flex-wrap: wrap; gap: var(--xh-space-4); align-items: flex-start">
      <XhTreeRoot
        v-for="s in sizes"
        :key="s.key"
        :collection="collection"
        :size="s.size"
        :default-expanded-value="['src']"
        :default-selection="['main']"
        style="flex: 1 1 180px; min-width: 180px"
      >
        <XhTreeLabel>{{ s.label }}</XhTreeLabel>
        <XhTreeTree>
          <XhTreeBranch value="src">
            <XhTreeBranchControl>
              <XhTreeBranchTrigger />
              <XhTreeBranchText>src</XhTreeBranchText>
              <XhTreeItemIndicator />
            </XhTreeBranchControl>
            <XhTreeBranchContent>
              <XhTreeItem value="main">
                <XhTreeItemText>main.ts</XhTreeItemText>
                <XhTreeItemIndicator />
              </XhTreeItem>
              <XhTreeItem value="app">
                <XhTreeItemText>App.vue</XhTreeItemText>
                <XhTreeItemIndicator />
              </XhTreeItem>
            </XhTreeBranchContent>
          </XhTreeBranch>
          <XhTreeItem value="readme">
            <XhTreeItemText>README.md</XhTreeItemText>
            <XhTreeItemIndicator />
          </XhTreeItem>
        </XhTreeTree>
      </XhTreeRoot>
    </div>
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhTreeBranch,
  XhTreeBranchContent,
  XhTreeBranchControl,
  XhTreeBranchText,
  XhTreeBranchTrigger,
  XhTreeItem,
  XhTreeItemIndicator,
  XhTreeItemText,
  XhTreeLabel,
  XhTreeRoot,
  XhTreeTree,
} from "@xihan-ui/react";

const collection = [
  {
    value: "src",
    label: "src",
    children: [
      { value: "main", label: "main.ts" },
      { value: "app", label: "App.vue" },
    ],
  },
  { value: "readme", label: "README.md" },
];

const variants = ["outline", "ghost"] as const;

// 中间档不传 size，缺省即 md
const sizes = [
  { key: "sm", size: "sm", label: "sm" },
  { key: "md", size: undefined, label: "缺省（md）" },
  { key: "lg", size: "lg", label: "lg" },
] as const;

function Files(): ReactNode {
  return (
    <XhTreeTree>
      <XhTreeBranch value="src">
        <XhTreeBranchControl>
          <XhTreeBranchTrigger />
          <XhTreeBranchText>src</XhTreeBranchText>
          <XhTreeItemIndicator />
        </XhTreeBranchControl>
        <XhTreeBranchContent>
          <XhTreeItem value="main">
            <XhTreeItemText>main.ts</XhTreeItemText>
            <XhTreeItemIndicator />
          </XhTreeItem>
          <XhTreeItem value="app">
            <XhTreeItemText>App.vue</XhTreeItemText>
            <XhTreeItemIndicator />
          </XhTreeItem>
        </XhTreeBranchContent>
      </XhTreeBranch>
      <XhTreeItem value="readme">
        <XhTreeItemText>README.md</XhTreeItemText>
        <XhTreeItemIndicator />
      </XhTreeItem>
    </XhTreeTree>
  );
}

export default function Demo(): ReactNode {
  return (
    <div style={{ display: "grid", gap: "var(--xh-space-8)", inlineSize: "100%" }}>
      <div style={{ display: "grid", gap: "var(--xh-space-4)", inlineSize: "100%", maxInlineSize: "320px" }}>
        {variants.map(variant => (
          <XhTreeRoot
            key={variant}
            collection={collection}
            variant={variant}
            defaultExpandedValue={["src"]}
          >
            <Files />
          </XhTreeRoot>
        ))}
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--xh-space-4)", alignItems: "flex-start" }}>
        {sizes.map(s => (
          <XhTreeRoot
            key={s.key}
            collection={collection}
            size={s.size}
            defaultExpandedValue={["src"]}
            defaultSelection={["main"]}
            style={{ flex: "1 1 180px", minWidth: "180px" }}
          >
            <XhTreeLabel>{s.label}</XhTreeLabel>
            <Files />
          </XhTreeRoot>
        ))}
      </div>
    </div>
  );
}
```

```html
<div style="display: grid; gap: var(--xh-space-8); inline-size: 100%">
  <div style="display: grid; gap: var(--xh-space-4); inline-size: 100%; max-inline-size: 320px">
    <xh-tree id="tree-variant-outline" variant="outline">
      <div data-xh-part="root">
        <div data-xh-part="tree">
          <div data-xh-part="branch" value="src">
            <div data-xh-part="branch-control">
              <span data-xh-part="branch-trigger"></span>
              <span data-xh-part="branch-text">src</span>
              <span data-xh-part="item-indicator"></span>
            </div>
            <div data-xh-part="branch-content">
              <div data-xh-part="item" value="main">
                <span data-xh-part="item-text">main.ts</span>
                <span data-xh-part="item-indicator"></span>
              </div>
              <div data-xh-part="item" value="app">
                <span data-xh-part="item-text">App.vue</span>
                <span data-xh-part="item-indicator"></span>
              </div>
            </div>
          </div>
          <div data-xh-part="item" value="readme">
            <span data-xh-part="item-text">README.md</span>
            <span data-xh-part="item-indicator"></span>
          </div>
        </div>
      </div>
    </xh-tree>

    <xh-tree id="tree-variant-ghost" variant="ghost">
      <div data-xh-part="root">
        <div data-xh-part="tree">
          <div data-xh-part="branch" value="src">
            <div data-xh-part="branch-control">
              <span data-xh-part="branch-trigger"></span>
              <span data-xh-part="branch-text">src</span>
              <span data-xh-part="item-indicator"></span>
            </div>
            <div data-xh-part="branch-content">
              <div data-xh-part="item" value="main">
                <span data-xh-part="item-text">main.ts</span>
                <span data-xh-part="item-indicator"></span>
              </div>
              <div data-xh-part="item" value="app">
                <span data-xh-part="item-text">App.vue</span>
                <span data-xh-part="item-indicator"></span>
              </div>
            </div>
          </div>
          <div data-xh-part="item" value="readme">
            <span data-xh-part="item-text">README.md</span>
            <span data-xh-part="item-indicator"></span>
          </div>
        </div>
      </div>
    </xh-tree>
  </div>

  <div id="tree-size" style="display: flex; flex-wrap: wrap; gap: var(--xh-space-4); align-items: flex-start">
    <xh-tree size="sm" style="flex: 1 1 180px; min-width: 180px">
      <div data-xh-part="root">
        <span data-xh-part="label">sm</span>
        <div data-xh-part="tree">
          <div data-xh-part="branch" value="src">
            <div data-xh-part="branch-control">
              <span data-xh-part="branch-trigger"></span>
              <span data-xh-part="branch-text">src</span>
              <span data-xh-part="item-indicator"></span>
            </div>
            <div data-xh-part="branch-content">
              <div data-xh-part="item" value="main">
                <span data-xh-part="item-text">main.ts</span>
                <span data-xh-part="item-indicator"></span>
              </div>
              <div data-xh-part="item" value="app">
                <span data-xh-part="item-text">App.vue</span>
                <span data-xh-part="item-indicator"></span>
              </div>
            </div>
          </div>
          <div data-xh-part="item" value="readme">
            <span data-xh-part="item-text">README.md</span>
            <span data-xh-part="item-indicator"></span>
          </div>
        </div>
      </div>
    </xh-tree>

    <!-- 中间档不写 size，缺省即 md -->
    <xh-tree style="flex: 1 1 180px; min-width: 180px">
      <div data-xh-part="root">
        <span data-xh-part="label">缺省（md）</span>
        <div data-xh-part="tree">
          <div data-xh-part="branch" value="src">
            <div data-xh-part="branch-control">
              <span data-xh-part="branch-trigger"></span>
              <span data-xh-part="branch-text">src</span>
              <span data-xh-part="item-indicator"></span>
            </div>
            <div data-xh-part="branch-content">
              <div data-xh-part="item" value="main">
                <span data-xh-part="item-text">main.ts</span>
                <span data-xh-part="item-indicator"></span>
              </div>
              <div data-xh-part="item" value="app">
                <span data-xh-part="item-text">App.vue</span>
                <span data-xh-part="item-indicator"></span>
              </div>
            </div>
          </div>
          <div data-xh-part="item" value="readme">
            <span data-xh-part="item-text">README.md</span>
            <span data-xh-part="item-indicator"></span>
          </div>
        </div>
      </div>
    </xh-tree>

    <xh-tree size="lg" style="flex: 1 1 180px; min-width: 180px">
      <div data-xh-part="root">
        <span data-xh-part="label">lg</span>
        <div data-xh-part="tree">
          <div data-xh-part="branch" value="src">
            <div data-xh-part="branch-control">
              <span data-xh-part="branch-trigger"></span>
              <span data-xh-part="branch-text">src</span>
              <span data-xh-part="item-indicator"></span>
            </div>
            <div data-xh-part="branch-content">
              <div data-xh-part="item" value="main">
                <span data-xh-part="item-text">main.ts</span>
                <span data-xh-part="item-indicator"></span>
              </div>
              <div data-xh-part="item" value="app">
                <span data-xh-part="item-text">App.vue</span>
                <span data-xh-part="item-indicator"></span>
              </div>
            </div>
          </div>
          <div data-xh-part="item" value="readme">
            <span data-xh-part="item-text">README.md</span>
            <span data-xh-part="item-indicator"></span>
          </div>
        </div>
      </div>
    </xh-tree>
  </div>
</div>

<script type="module">
  const collection = [
    {
      value: "src",
      label: "src",
      children: [
        { value: "main", label: "main.ts" },
        { value: "app", label: "App.vue" },
      ],
    },
    { value: "readme", label: "README.md" },
  ];

  // 数据与展开集合都是数组，只走属性
  for (const id of ["tree-variant-outline", "tree-variant-ghost"]) {
    const tree = document.getElementById(id);
    tree.collection = collection;
    tree.expandedValue = ["src"];
    tree.addEventListener(
      "expanded-value-change",
      (event) => (tree.expandedValue = event.detail.value),
    );
  }

  // 尺寸那一行：数据、展开与选中集合同样只走属性
  for (const tree of document.querySelectorAll("#tree-size xh-tree")) {
    tree.collection = collection;
    tree.defaultExpandedValue = ["src"];
    tree.defaultSelection = ["main"];
  }
</script>
```

### 大树虚拟化

完整树数据负责层级与键盘语义，窗口只挂载当前可见行

```vue
<script setup lang="ts">
import {
  XhTreeItem,
  XhTreeItemIndicator,
  XhTreeItemText,
  XhTreeLabel,
  XhTreeRoot,
  XhTreeTree,
  XhVirtualizerContent,
  XhVirtualizerItem,
  XhVirtualizerRoot,
  XhVirtualizerViewport,
} from "@xihan-ui/vue";

const nodes = Array.from({ length: 1000 }, (_, index) => ({
  value: `file-${index + 1}`,
  label: `文件 ${index + 1}.ts`,
}));
</script>

<template>
  <XhVirtualizerRoot v-slot="{ virtualItems, collectionVirtualizer }" :count="nodes.length" :estimate-size="36" :viewport-tab-index="-1" style="inline-size: min(100%, 320px)">
    <XhTreeRoot :collection="nodes" :virtualizer="collectionVirtualizer">
      <XhTreeLabel>项目文件</XhTreeLabel>
      <XhVirtualizerViewport style="block-size: 240px">
        <XhTreeTree style="overflow: visible; max-block-size: none">
          <XhVirtualizerContent>
            <XhVirtualizerItem v-for="virtualItem in virtualItems" :key="virtualItem.key" :value="virtualItem.index" style="block-size: 36px">
              <XhTreeItem :value="nodes[virtualItem.index].value">
                <XhTreeItemText>{{ nodes[virtualItem.index].label }}</XhTreeItemText>
                <XhTreeItemIndicator />
              </XhTreeItem>
            </XhVirtualizerItem>
          </XhVirtualizerContent>
        </XhTreeTree>
      </XhVirtualizerViewport>
    </XhTreeRoot>
  </XhVirtualizerRoot>
</template>
```

```tsx
import type { CSSProperties, ReactNode } from "react";
import {
  XhTreeItem,
  XhTreeItemIndicator,
  XhTreeItemText,
  XhTreeLabel,
  XhTreeRoot,
  XhTreeTree,
  XhVirtualizerContent,
  XhVirtualizerItem,
  XhVirtualizerRoot,
  XhVirtualizerViewport,
} from "@xihan-ui/react";

const nodes = Array.from({ length: 1000 }, (_, index) => ({ value: `file-${index + 1}`, label: `文件 ${index + 1}.ts` }));
const rootStyle: CSSProperties = { inlineSize: "min(100%, 320px)" };
const viewportStyle: CSSProperties = { blockSize: 240 };
const treeStyle: CSSProperties = { overflow: "visible", maxBlockSize: "none" };
const itemStyle: CSSProperties = { blockSize: 36 };

export default function Demo(): ReactNode {
  return (
    <XhVirtualizerRoot count={nodes.length} estimateSize={36} viewportTabIndex={-1} style={rootStyle}>
      {({ virtualItems, collectionVirtualizer }) => (
        <XhTreeRoot collection={nodes} virtualizer={collectionVirtualizer}>
          <XhTreeLabel>项目文件</XhTreeLabel>
          <XhVirtualizerViewport style={viewportStyle}>
            <XhTreeTree style={treeStyle}>
              <XhVirtualizerContent>
                {virtualItems.map(virtualItem => (
                  <XhVirtualizerItem key={virtualItem.key} value={virtualItem.index} style={itemStyle}>
                    <XhTreeItem value={nodes[virtualItem.index]!.value}>
                      <XhTreeItemText>{nodes[virtualItem.index]!.label}</XhTreeItemText>
                      <XhTreeItemIndicator />
                    </XhTreeItem>
                  </XhVirtualizerItem>
                ))}
              </XhVirtualizerContent>
            </XhTreeTree>
          </XhVirtualizerViewport>
        </XhTreeRoot>
      )}
    </XhVirtualizerRoot>
  );
}
```

```html
<xh-tree id="tree-virtualized">
  <div data-xh-part="root">
    <span data-xh-part="label">项目文件</span>
    <div data-xh-part="tree" style="overflow: visible; max-block-size: none">
      <xh-virtualizer id="tree-virtualizer" count="1000" estimate-size="36" viewport-tab-index="-1">
        <div data-xh-part="root"><div data-xh-part="viewport" style="block-size: 240px"><div data-xh-part="content"></div></div></div>
      </xh-virtualizer>
    </div>
  </div>
</xh-tree>

<script type="module">
  const tree = document.getElementById("tree-virtualized");
  const virtualizer = document.getElementById("tree-virtualizer");
  const content = virtualizer.querySelector('[data-xh-part="content"]');
  const nodes = Array.from({ length: 1000 }, (_, index) => ({ value: `file-${index + 1}`, label: `文件 ${index + 1}.ts` }));
  tree.collection = nodes;
  function render(virtualItems) {
    content.replaceChildren(...virtualItems.map((virtualItem) => {
      const shell = document.createElement("div");
      shell.dataset.xhPart = "item";
      shell.setAttribute("value", virtualItem.index);
      shell.style.blockSize = "36px";
      const item = document.createElement("div");
      item.dataset.xhPart = "item";
      item.dataset.xhPartOwner = "tree";
      item.setAttribute("value", nodes[virtualItem.index].value);
      const text = document.createElement("span");
      text.dataset.xhPart = "item-text";
      text.textContent = nodes[virtualItem.index].label;
      const indicator = document.createElement("span");
      indicator.dataset.xhPart = "item-indicator";
      item.append(text, indicator);
      shell.append(item);
      return shell;
    }));
    virtualizer.requestUpdate();
    tree.virtualizer = virtualizer.collectionVirtualizer;
    tree.requestUpdate();
  }
  render(virtualizer.virtualItems);
  virtualizer.addEventListener("range-change", event => render(event.detail.virtualItems));
</script>
```

### 连接线

lines 从父节点的展开箭头引出竖线，每个子节点横出一段接到行首、最后一个子节点拐成直角收住，层级深的时候一眼看得出谁挂在谁下面；只是外观，不改结构与键盘

```vue
<script setup lang="ts">
import {
  XhTreeBranch,
  XhTreeBranchContent,
  XhTreeBranchControl,
  XhTreeBranchText,
  XhTreeBranchTrigger,
  XhTreeItem,
  XhTreeItemIndicator,
  XhTreeItemText,
  XhTreeLabel,
  XhTreeRoot,
  XhTreeTree,
} from "@xihan-ui/vue";

const collection = [
  {
    value: "src",
    label: "src",
    children: [
      {
        value: "components",
        label: "components",
        children: [
          { value: "button", label: "Button.vue" },
          { value: "dialog", label: "Dialog.vue" },
        ],
      },
      { value: "main", label: "main.ts" },
    ],
  },
  {
    value: "docs",
    label: "docs",
    children: [
      { value: "guide", label: "guide.md" },
      { value: "api", label: "api.md" },
    ],
  },
  { value: "readme", label: "README.md" },
];
</script>

<template>
  <XhTreeRoot
    lines
    :collection="collection"
    default-expand-all
    style="inline-size: 100%; max-inline-size: 320px"
  >
    <XhTreeLabel>项目文件</XhTreeLabel>
    <XhTreeTree>
      <XhTreeBranch value="src">
        <XhTreeBranchControl>
          <XhTreeBranchTrigger />
          <XhTreeBranchText>src</XhTreeBranchText>
          <XhTreeItemIndicator />
        </XhTreeBranchControl>
        <XhTreeBranchContent>
          <XhTreeBranch value="components">
            <XhTreeBranchControl>
              <XhTreeBranchTrigger />
              <XhTreeBranchText>components</XhTreeBranchText>
              <XhTreeItemIndicator />
            </XhTreeBranchControl>
            <XhTreeBranchContent>
              <XhTreeItem value="button">
                <XhTreeItemText>Button.vue</XhTreeItemText>
                <XhTreeItemIndicator />
              </XhTreeItem>
              <XhTreeItem value="dialog">
                <XhTreeItemText>Dialog.vue</XhTreeItemText>
                <XhTreeItemIndicator />
              </XhTreeItem>
            </XhTreeBranchContent>
          </XhTreeBranch>
          <XhTreeItem value="main">
            <XhTreeItemText>main.ts</XhTreeItemText>
            <XhTreeItemIndicator />
          </XhTreeItem>
        </XhTreeBranchContent>
      </XhTreeBranch>

      <XhTreeBranch value="docs">
        <XhTreeBranchControl>
          <XhTreeBranchTrigger />
          <XhTreeBranchText>docs</XhTreeBranchText>
          <XhTreeItemIndicator />
        </XhTreeBranchControl>
        <XhTreeBranchContent>
          <XhTreeItem value="guide">
            <XhTreeItemText>guide.md</XhTreeItemText>
            <XhTreeItemIndicator />
          </XhTreeItem>
          <XhTreeItem value="api">
            <XhTreeItemText>api.md</XhTreeItemText>
            <XhTreeItemIndicator />
          </XhTreeItem>
        </XhTreeBranchContent>
      </XhTreeBranch>

      <XhTreeItem value="readme">
        <XhTreeItemText>README.md</XhTreeItemText>
        <XhTreeItemIndicator />
      </XhTreeItem>
    </XhTreeTree>
  </XhTreeRoot>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhTreeBranch,
  XhTreeBranchContent,
  XhTreeBranchControl,
  XhTreeBranchText,
  XhTreeBranchTrigger,
  XhTreeItem,
  XhTreeItemIndicator,
  XhTreeItemText,
  XhTreeLabel,
  XhTreeRoot,
  XhTreeTree,
} from "@xihan-ui/react";

const collection = [
  {
    value: "src",
    label: "src",
    children: [
      {
        value: "components",
        label: "components",
        children: [
          { value: "button", label: "Button.vue" },
          { value: "dialog", label: "Dialog.vue" },
        ],
      },
      { value: "main", label: "main.ts" },
    ],
  },
  {
    value: "docs",
    label: "docs",
    children: [
      { value: "guide", label: "guide.md" },
      { value: "api", label: "api.md" },
    ],
  },
  { value: "readme", label: "README.md" },
];

export default function Demo(): ReactNode {
  return (
    <XhTreeRoot
      lines
      collection={collection}
      defaultExpandAll
      style={{ inlineSize: "100%", maxInlineSize: "320px" }}
    >
      <XhTreeLabel>项目文件</XhTreeLabel>
      <XhTreeTree>
        <XhTreeBranch value="src">
          <XhTreeBranchControl>
            <XhTreeBranchTrigger />
            <XhTreeBranchText>src</XhTreeBranchText>
            <XhTreeItemIndicator />
          </XhTreeBranchControl>
          <XhTreeBranchContent>
            <XhTreeBranch value="components">
              <XhTreeBranchControl>
                <XhTreeBranchTrigger />
                <XhTreeBranchText>components</XhTreeBranchText>
                <XhTreeItemIndicator />
              </XhTreeBranchControl>
              <XhTreeBranchContent>
                <XhTreeItem value="button">
                  <XhTreeItemText>Button.vue</XhTreeItemText>
                  <XhTreeItemIndicator />
                </XhTreeItem>
                <XhTreeItem value="dialog">
                  <XhTreeItemText>Dialog.vue</XhTreeItemText>
                  <XhTreeItemIndicator />
                </XhTreeItem>
              </XhTreeBranchContent>
            </XhTreeBranch>
            <XhTreeItem value="main">
              <XhTreeItemText>main.ts</XhTreeItemText>
              <XhTreeItemIndicator />
            </XhTreeItem>
          </XhTreeBranchContent>
        </XhTreeBranch>

        <XhTreeBranch value="docs">
          <XhTreeBranchControl>
            <XhTreeBranchTrigger />
            <XhTreeBranchText>docs</XhTreeBranchText>
            <XhTreeItemIndicator />
          </XhTreeBranchControl>
          <XhTreeBranchContent>
            <XhTreeItem value="guide">
              <XhTreeItemText>guide.md</XhTreeItemText>
              <XhTreeItemIndicator />
            </XhTreeItem>
            <XhTreeItem value="api">
              <XhTreeItemText>api.md</XhTreeItemText>
              <XhTreeItemIndicator />
            </XhTreeItem>
          </XhTreeBranchContent>
        </XhTreeBranch>

        <XhTreeItem value="readme">
          <XhTreeItemText>README.md</XhTreeItemText>
          <XhTreeItemIndicator />
        </XhTreeItem>
      </XhTreeTree>
    </XhTreeRoot>
  );
}
```

```html
<xh-tree lines default-expand-all id="tree-lines">
  <div data-xh-part="root" style="inline-size: 100%; max-inline-size: 320px">
    <span data-xh-part="label">项目文件</span>
    <div data-xh-part="tree">
      <div data-xh-part="branch" value="src">
        <div data-xh-part="branch-control">
          <span data-xh-part="branch-trigger"></span>
          <span data-xh-part="branch-text">src</span>
          <span data-xh-part="item-indicator"></span>
        </div>
        <div data-xh-part="branch-content">
          <div data-xh-part="branch" value="components">
            <div data-xh-part="branch-control">
              <span data-xh-part="branch-trigger"></span>
              <span data-xh-part="branch-text">components</span>
              <span data-xh-part="item-indicator"></span>
            </div>
            <div data-xh-part="branch-content">
              <div data-xh-part="item" value="button">
                <span data-xh-part="item-text">Button.vue</span>
                <span data-xh-part="item-indicator"></span>
              </div>
              <div data-xh-part="item" value="dialog">
                <span data-xh-part="item-text">Dialog.vue</span>
                <span data-xh-part="item-indicator"></span>
              </div>
            </div>
          </div>
          <div data-xh-part="item" value="main">
            <span data-xh-part="item-text">main.ts</span>
            <span data-xh-part="item-indicator"></span>
          </div>
        </div>
      </div>

      <div data-xh-part="branch" value="docs">
        <div data-xh-part="branch-control">
          <span data-xh-part="branch-trigger"></span>
          <span data-xh-part="branch-text">docs</span>
          <span data-xh-part="item-indicator"></span>
        </div>
        <div data-xh-part="branch-content">
          <div data-xh-part="item" value="guide">
            <span data-xh-part="item-text">guide.md</span>
            <span data-xh-part="item-indicator"></span>
          </div>
          <div data-xh-part="item" value="api">
            <span data-xh-part="item-text">api.md</span>
            <span data-xh-part="item-indicator"></span>
          </div>
        </div>
      </div>

      <div data-xh-part="item" value="readme">
        <span data-xh-part="item-text">README.md</span>
        <span data-xh-part="item-indicator"></span>
      </div>
    </div>
  </div>
</xh-tree>

<script type="module">
  // 层级、显示文本与节点禁用都查这份树数据，标记只管长相；default-expand-all 等这份数据到了才展开
  const tree = document.getElementById("tree-lines");
  tree.collection = [
    {
      value: "src",
      label: "src",
      children: [
        {
          value: "components",
          label: "components",
          children: [
            { value: "button", label: "Button.vue" },
            { value: "dialog", label: "Dialog.vue" },
          ],
        },
        { value: "main", label: "main.ts" },
      ],
    },
    {
      value: "docs",
      label: "docs",
      children: [
        { value: "guide", label: "guide.md" },
        { value: "api", label: "api.md" },
      ],
    },
    { value: "readme", label: "README.md" },
  ];
</script>
```

### 条目说明

一句名称说不清的解释写进说明，叶子与分支都可以带，落在名称下面一行；窄的时候截断，不把树撑宽

```vue
<script setup lang="ts">
import {
  XhTreeBranch,
  XhTreeBranchContent,
  XhTreeBranchControl,
  XhTreeBranchDescription,
  XhTreeBranchText,
  XhTreeBranchTrigger,
  XhTreeItem,
  XhTreeItemDescription,
  XhTreeItemIndicator,
  XhTreeItemText,
  XhTreeLabel,
  XhTreeRoot,
  XhTreeTree,
} from "@xihan-ui/vue";

const collection = [
  {
    value: "order",
    label: "订单",
    description: "一笔订单抬头上的字段",
    children: [
      { value: "no", label: "订单号", description: "系统生成的唯一编号，打印在单据抬头与条码里" },
      { value: "date", label: "下单日期", description: "按下单时所在时区记" },
      { value: "amount", label: "实付金额" },
    ],
  },
];
</script>

<template>
  <div style="width: 100%; max-width: 240px">
    <XhTreeRoot :collection="collection" :default-expanded-value="['order']">
      <XhTreeLabel>字段</XhTreeLabel>
      <XhTreeTree>
        <XhTreeBranch v-for="group in collection" :key="group.value" :value="group.value">
          <XhTreeBranchControl>
            <XhTreeBranchTrigger />
            <XhTreeBranchText>{{ group.label }}</XhTreeBranchText>
            <XhTreeBranchDescription>{{ group.description }}</XhTreeBranchDescription>
          </XhTreeBranchControl>
          <XhTreeBranchContent>
            <XhTreeItem v-for="field in group.children" :key="field.value" :value="field.value">
              <XhTreeItemText>{{ field.label }}</XhTreeItemText>
              <XhTreeItemDescription v-if="field.description">{{ field.description }}</XhTreeItemDescription>
              <XhTreeItemIndicator />
            </XhTreeItem>
          </XhTreeBranchContent>
        </XhTreeBranch>
      </XhTreeTree>
    </XhTreeRoot>
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhTreeBranch,
  XhTreeBranchContent,
  XhTreeBranchControl,
  XhTreeBranchDescription,
  XhTreeBranchText,
  XhTreeBranchTrigger,
  XhTreeItem,
  XhTreeItemDescription,
  XhTreeItemIndicator,
  XhTreeItemText,
  XhTreeLabel,
  XhTreeRoot,
  XhTreeTree,
} from "@xihan-ui/react";

const collection = [
  {
    value: "order",
    label: "订单",
    description: "一笔订单抬头上的字段",
    children: [
      { value: "no", label: "订单号", description: "系统生成的唯一编号，打印在单据抬头与条码里" },
      { value: "date", label: "下单日期", description: "按下单时所在时区记" },
      { value: "amount", label: "实付金额" },
    ],
  },
];

export default function Demo(): ReactNode {
  return (
    <div style={{ width: "100%", maxWidth: "240px" }}>
      <XhTreeRoot collection={collection} defaultExpandedValue={["order"]}>
        <XhTreeLabel>字段</XhTreeLabel>
        <XhTreeTree>
          {collection.map(group => (
            <XhTreeBranch key={group.value} value={group.value}>
              <XhTreeBranchControl>
                <XhTreeBranchTrigger />
                <XhTreeBranchText>{group.label}</XhTreeBranchText>
                <XhTreeBranchDescription>{group.description}</XhTreeBranchDescription>
              </XhTreeBranchControl>
              <XhTreeBranchContent>
                {group.children.map(field => (
                  <XhTreeItem key={field.value} value={field.value}>
                    <XhTreeItemText>{field.label}</XhTreeItemText>
                    {field.description ? <XhTreeItemDescription>{field.description}</XhTreeItemDescription> : null}
                    <XhTreeItemIndicator />
                  </XhTreeItem>
                ))}
              </XhTreeBranchContent>
            </XhTreeBranch>
          ))}
        </XhTreeTree>
      </XhTreeRoot>
    </div>
  );
}
```

```html
<div style="width: 100%; max-width: 240px">
  <xh-tree id="tree-item-description">
    <div data-xh-part="root">
      <span data-xh-part="label">字段</span>
      <div data-xh-part="tree">
        <div data-xh-part="branch" value="order">
          <div data-xh-part="branch-control">
            <span data-xh-part="branch-trigger"></span>
            <span data-xh-part="branch-text">订单</span>
            <span data-xh-part="branch-description">一笔订单抬头上的字段</span>
          </div>
          <div data-xh-part="branch-content">
            <div data-xh-part="item" value="no">
              <span data-xh-part="item-text">订单号</span>
              <span data-xh-part="item-description">系统生成的唯一编号，打印在单据抬头与条码里</span>
              <span data-xh-part="item-indicator"></span>
            </div>
            <div data-xh-part="item" value="date">
              <span data-xh-part="item-text">下单日期</span>
              <span data-xh-part="item-description">按下单时所在时区记</span>
              <span data-xh-part="item-indicator"></span>
            </div>
            <div data-xh-part="item" value="amount">
              <span data-xh-part="item-text">实付金额</span>
              <span data-xh-part="item-indicator"></span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </xh-tree>
</div>

<script type="module">
  const tree = document.getElementById("tree-item-description");

  tree.collection = [
    {
      value: "order",
      label: "订单",
      description: "一笔订单抬头上的字段",
      children: [
        { value: "no", label: "订单号", description: "系统生成的唯一编号，打印在单据抬头与条码里" },
        { value: "date", label: "下单日期", description: "按下单时所在时区记" },
        { value: "amount", label: "实付金额" },
      ],
    },
  ];
  tree.defaultExpandedValue = ["order"];
</script>
```

### 文件管理器式多选

选择模式写 extended：点击换成这一项，按住 Ctrl（macOS 为 ⌘）点击加选或取消，按住 Shift 点击从锚点选一段

```vue
<script setup lang="ts">
import {
  XhTreeBranch,
  XhTreeBranchContent,
  XhTreeBranchControl,
  XhTreeBranchText,
  XhTreeBranchTrigger,
  XhTreeItem,
  XhTreeItemIndicator,
  XhTreeItemText,
  XhTreeLabel,
  XhTreeRoot,
  XhTreeTree,
} from "@xihan-ui/vue";
import { ref } from "vue";

const collection = [
  {
    value: "cn",
    label: "华东",
    children: [
      { value: "sh", label: "上海" },
      { value: "hz", label: "杭州" },
      { value: "nj", label: "南京" },
    ],
  },
  {
    value: "north",
    label: "华北",
    children: [
      { value: "bj", label: "北京" },
      { value: "tj", label: "天津" },
    ],
  },
];

const selected = ref<string[]>([]);
</script>

<template>
  <div style="width: 100%; max-width: 320px; display: grid; gap: 12px">
    <p style="color: var(--xh-fg-muted)">
      点「上海」，再<strong>按住 Ctrl</strong>（macOS 为 ⌘）点「北京」把它加进来；<strong>按住 Shift</strong> 点「南京」，从「北京」到「南京」那一段换成新的选中；不按键直接点，只留这一项。
    </p>
    <XhTreeRoot
      v-model:selection="selected"
      :collection="collection"
      :default-expanded-value="['cn', 'north']"
      selection-mode="extended"
    >
      <XhTreeLabel>投放城市</XhTreeLabel>
      <XhTreeTree>
        <XhTreeBranch value="cn">
          <XhTreeBranchControl>
            <XhTreeBranchTrigger />
            <XhTreeBranchText>华东</XhTreeBranchText>
            <XhTreeItemIndicator />
          </XhTreeBranchControl>
          <XhTreeBranchContent>
            <XhTreeItem value="sh">
              <XhTreeItemText>上海</XhTreeItemText>
              <XhTreeItemIndicator />
            </XhTreeItem>
            <XhTreeItem value="hz">
              <XhTreeItemText>杭州</XhTreeItemText>
              <XhTreeItemIndicator />
            </XhTreeItem>
            <XhTreeItem value="nj">
              <XhTreeItemText>南京</XhTreeItemText>
              <XhTreeItemIndicator />
            </XhTreeItem>
          </XhTreeBranchContent>
        </XhTreeBranch>

        <XhTreeBranch value="north">
          <XhTreeBranchControl>
            <XhTreeBranchTrigger />
            <XhTreeBranchText>华北</XhTreeBranchText>
            <XhTreeItemIndicator />
          </XhTreeBranchControl>
          <XhTreeBranchContent>
            <XhTreeItem value="bj">
              <XhTreeItemText>北京</XhTreeItemText>
              <XhTreeItemIndicator />
            </XhTreeItem>
            <XhTreeItem value="tj">
              <XhTreeItemText>天津</XhTreeItemText>
              <XhTreeItemIndicator />
            </XhTreeItem>
          </XhTreeBranchContent>
        </XhTreeBranch>
      </XhTreeTree>
    </XhTreeRoot>
    <span data-demo-output>选中：{{ selected.length ? selected.join("、") : "（无）" }}</span>
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import {
  XhTreeBranch,
  XhTreeBranchContent,
  XhTreeBranchControl,
  XhTreeBranchText,
  XhTreeBranchTrigger,
  XhTreeItem,
  XhTreeItemIndicator,
  XhTreeItemText,
  XhTreeLabel,
  XhTreeRoot,
  XhTreeTree,
} from "@xihan-ui/react";
import { useState } from "react";

const collection = [
  {
    value: "cn",
    label: "华东",
    children: [
      { value: "sh", label: "上海" },
      { value: "hz", label: "杭州" },
      { value: "nj", label: "南京" },
    ],
  },
  {
    value: "north",
    label: "华北",
    children: [
      { value: "bj", label: "北京" },
      { value: "tj", label: "天津" },
    ],
  },
];

export default function Demo(): ReactNode {
  const [selected, setSelected] = useState<string[]>([]);

  return (
    <div style={{ width: "100%", maxWidth: "320px", display: "grid", gap: "12px" }}>
      <p style={{ color: "var(--xh-fg-muted)" }}>
        点「上海」，再
        <strong>按住 Ctrl</strong>
        （macOS 为 ⌘）点「北京」把它加进来；
        <strong>按住 Shift</strong>
        {" 点「南京」，从「北京」到「南京」那一段换成新的选中；不按键直接点，只留这一项。"}
      </p>
      <XhTreeRoot
        selection={selected}
        onSelectionChange={details => setSelected(details.value)}
        collection={collection}
        defaultExpandedValue={["cn", "north"]}
        selectionMode="extended"
      >
        <XhTreeLabel>投放城市</XhTreeLabel>
        <XhTreeTree>
          <XhTreeBranch value="cn">
            <XhTreeBranchControl>
              <XhTreeBranchTrigger />
              <XhTreeBranchText>华东</XhTreeBranchText>
              <XhTreeItemIndicator />
            </XhTreeBranchControl>
            <XhTreeBranchContent>
              <XhTreeItem value="sh">
                <XhTreeItemText>上海</XhTreeItemText>
                <XhTreeItemIndicator />
              </XhTreeItem>
              <XhTreeItem value="hz">
                <XhTreeItemText>杭州</XhTreeItemText>
                <XhTreeItemIndicator />
              </XhTreeItem>
              <XhTreeItem value="nj">
                <XhTreeItemText>南京</XhTreeItemText>
                <XhTreeItemIndicator />
              </XhTreeItem>
            </XhTreeBranchContent>
          </XhTreeBranch>

          <XhTreeBranch value="north">
            <XhTreeBranchControl>
              <XhTreeBranchTrigger />
              <XhTreeBranchText>华北</XhTreeBranchText>
              <XhTreeItemIndicator />
            </XhTreeBranchControl>
            <XhTreeBranchContent>
              <XhTreeItem value="bj">
                <XhTreeItemText>北京</XhTreeItemText>
                <XhTreeItemIndicator />
              </XhTreeItem>
              <XhTreeItem value="tj">
                <XhTreeItemText>天津</XhTreeItemText>
                <XhTreeItemIndicator />
              </XhTreeItem>
            </XhTreeBranchContent>
          </XhTreeBranch>
        </XhTreeTree>
      </XhTreeRoot>
      <span data-demo-output>{`选中：${selected.length ? selected.join("、") : "（无）"}`}</span>
    </div>
  );
}
```

```html
<div style="width: 100%; max-width: 320px; display: grid; gap: 12px">
  <p style="color: var(--xh-fg-muted)">
    点「上海」，再<strong>按住 Ctrl</strong>（macOS 为 ⌘）点「北京」把它加进来；
    <strong>按住 Shift</strong> 点「南京」，从「北京」到「南京」那一段换成新的选中；不按键直接点，只留这一项。
  </p>
  <xh-tree id="tree-extended" selection-mode="extended">
    <div data-xh-part="root">
      <span data-xh-part="label">投放城市</span>
      <div data-xh-part="tree">
        <div data-xh-part="branch" value="cn">
          <div data-xh-part="branch-control">
            <span data-xh-part="branch-trigger"></span>
            <span data-xh-part="branch-text">华东</span>
            <span data-xh-part="item-indicator"></span>
          </div>
          <div data-xh-part="branch-content">
            <div data-xh-part="item" value="sh">
              <span data-xh-part="item-text">上海</span>
              <span data-xh-part="item-indicator"></span>
            </div>
            <div data-xh-part="item" value="hz">
              <span data-xh-part="item-text">杭州</span>
              <span data-xh-part="item-indicator"></span>
            </div>
            <div data-xh-part="item" value="nj">
              <span data-xh-part="item-text">南京</span>
              <span data-xh-part="item-indicator"></span>
            </div>
          </div>
        </div>

        <div data-xh-part="branch" value="north">
          <div data-xh-part="branch-control">
            <span data-xh-part="branch-trigger"></span>
            <span data-xh-part="branch-text">华北</span>
            <span data-xh-part="item-indicator"></span>
          </div>
          <div data-xh-part="branch-content">
            <div data-xh-part="item" value="bj">
              <span data-xh-part="item-text">北京</span>
              <span data-xh-part="item-indicator"></span>
            </div>
            <div data-xh-part="item" value="tj">
              <span data-xh-part="item-text">天津</span>
              <span data-xh-part="item-indicator"></span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </xh-tree>
  <span data-demo-output>选中：<span id="tree-extended-value">（无）</span></span>
</div>

<script type="module">
  const tree = document.getElementById("tree-extended");
  const readout = document.getElementById("tree-extended-value");

  tree.collection = [
    {
      value: "cn",
      label: "华东",
      children: [
        { value: "sh", label: "上海" },
        { value: "hz", label: "杭州" },
        { value: "nj", label: "南京" },
      ],
    },
    {
      value: "north",
      label: "华北",
      children: [
        { value: "bj", label: "北京" },
        { value: "tj", label: "天津" },
      ],
    },
  ];

  // 展开集合与选中集合都是数组，只走属性；宿主写回它们才动
  tree.expandedValue = ["cn", "north"];
  tree.addEventListener(
    "expanded-value-change",
    (event) => (tree.expandedValue = event.detail.value),
  );

  tree.selection = [];
  tree.addEventListener("selection-change", (event) => {
    tree.selection = event.detail.value;
    readout.textContent = event.detail.value.join("、") || "（无）";
  });
</script>
```

### 勾选与选中分开

checkable 让勾选与选中各管一件事：行首勾选框与空格只改勾选集合（批量操作），点行与确认键选中当前项（看详情）；级联作用在勾选集合上

```vue
<script setup lang="ts">
import { XhTreeRoot } from "@xihan-ui/vue";
import { ref } from "vue";

const collection = [
  {
    value: "identity",
    label: "identity",
    children: [
      { value: "identity:global", label: "global" },
      { value: "identity:guide", label: "guide" },
      { value: "identity:welcome", label: "welcome" },
    ],
  },
  {
    value: "security",
    label: "security",
    children: [
      { value: "security:rules", label: "rules" },
      { value: "security:policies", label: "policies" },
    ],
  },
];

const current = ref<string[]>(["identity:guide"]);
const checked = ref<string[]>([]);
</script>

<template>
  <div style="display: grid; gap: 8px; justify-items: start">
    <XhTreeRoot
      v-model:selection="current"
      v-model:checked="checked"
      :collection="collection"
      :default-expanded-value="['identity', 'security']"
      label="缓存键"
      checkable
      cascade
    />
    <p data-demo-output>
      详情：{{ current[0] ?? "（未选）" }} · 已勾选：{{ checked.length ? checked.join("、") : "（无）" }}
    </p>
  </div>
</template>
```

```tsx
import type { ReactNode } from "react";
import { XhTreeRoot } from "@xihan-ui/react";
import { useState } from "react";

const collection = [
  {
    value: "identity",
    label: "identity",
    children: [
      { value: "identity:global", label: "global" },
      { value: "identity:guide", label: "guide" },
      { value: "identity:welcome", label: "welcome" },
    ],
  },
  {
    value: "security",
    label: "security",
    children: [
      { value: "security:rules", label: "rules" },
      { value: "security:policies", label: "policies" },
    ],
  },
];

export default function Demo(): ReactNode {
  const [current, setCurrent] = useState<string[]>(["identity:guide"]);
  const [checked, setChecked] = useState<string[]>([]);

  return (
    <div style={{ display: "grid", gap: "8px", justifyItems: "start" }}>
      <XhTreeRoot
        selection={current}
        onSelectionChange={details => setCurrent(details.value)}
        checked={checked}
        onCheckedChange={details => setChecked(details.value)}
        collection={collection}
        defaultExpandedValue={["identity", "security"]}
        label="缓存键"
        checkable
        cascade
      />
      <p data-demo-output>
        {`详情：${current[0] ?? "（未选）"} · 已勾选：${checked.length ? checked.join("、") : "（无）"}`}
      </p>
    </div>
  );
}
```

```html
<div style="display: grid; gap: 8px; justify-items: start">
  <xh-tree id="tree-check-detail" label="缓存键" checkable cascade></xh-tree>
  <p data-demo-output>
    详情：<span id="tree-check-detail-current">identity:guide</span> · 已勾选：<span id="tree-check-detail-checked">（无）</span>
  </p>
</div>

<script type="module">
  const tree = document.getElementById("tree-check-detail");
  const current = document.getElementById("tree-check-detail-current");
  const checked = document.getElementById("tree-check-detail-checked");

  tree.collection = [
    {
      value: "identity",
      label: "identity",
      children: [
        { value: "identity:global", label: "global" },
        { value: "identity:guide", label: "guide" },
        { value: "identity:welcome", label: "welcome" },
      ],
    },
    {
      value: "security",
      label: "security",
      children: [
        { value: "security:rules", label: "rules" },
        { value: "security:policies", label: "policies" },
      ],
    },
  ];

  tree.expandedValue = ["identity", "security"];
  tree.addEventListener(
    "expanded-value-change",
    (event) => (tree.expandedValue = event.detail.value),
  );

  tree.selection = ["identity:guide"];
  tree.addEventListener("selection-change", (event) => {
    tree.selection = event.detail.value;
    current.textContent = event.detail.value[0] ?? "（未选）";
  });

  tree.checked = [];
  tree.addEventListener("checked-change", (event) => {
    tree.checked = event.detail.value;
    checked.textContent = event.detail.value.join("、") || "（无）";
  });
</script>
```

## 设计指引

### 何时使用

- 文件目录、组织架构、权限节点等任意深度的层级数据。
- 需要在树上多选并处理父子级联。
- 一边勾选一批节点做批量操作，一边点开某一项看详情（`checkable`）。

### 何时不用

- 树只用于选一个值时，使用[树选择](./tree-select)，它把树收进浮层。
- 层级规整、层数固定且只为选值时，使用[级联选择](./cascader)。
- 数据是扁平的时，使用[列表](./list)或[表格](./table)。

### 相近组件

- [树选择](./tree-select)：同一套节点、展开、级联勾选与懒加载，树收进浮层，选中值回显在触发器上并随表单提交；本组件常驻页面，没有 `name`，还能拖放换位（`nodeReorderable`）。在表单里从树上选一个值时选它。
- [级联选择](./cascader)：层级按列逐层展开、收在浮层里，值是从第一层到末级的整条路径；层数固定的地区、类目选它。
- [JSON 视图](./json-viewer)：从任意 JSON 值自动展开成只读的树，键名与值按类型着色；看接口返回体、配置时选它。
- [表格](./table)：开 `tree` 后按父子行展开（`treegrid`），每行还有多列字段；层级数据带多列属性时选它。

### 特性

- 运行中全部展开 / 收起用 `expandAll()` / `collapseAll()`：Vue 默认插槽与 React 函数式 children 的载荷里有，自定义元素是同名方法；受控时照样调这两个方法，新的展开集合经 `expanded-value-change`（React 是 `onExpandedValueChange`）交出来，写回 `expandedValue` 即可，全部收起也可以直接写空数组。
- 检索（`filterText`）时，手写的整棵树里没命中的节点由连接层带 `hidden` 收起，标准结构只铺留下的那几枝；一枝都没命中时空态露面，要分「没有数据」与「没有命中」读载荷里的 `searching`。与[树选择](./tree-select)的浮层内搜索同一套裁剪。
- 指针多选：`multiple` 下按住 Shift 点击把锚点到这一项那一段并进来（开着 `cascade` 而没开 `checkable` 时不认 Shift，只切换这一项）；`extended` 照文件管理器，点击换成这一项，按住 Ctrl / Cmd 点击切换这一项，按住 Shift 点击选锚点到这一项那一段（同时按 Ctrl / Cmd 则并进）。锚点是最近一次点击或切换的那一项；选中从外面换了（受控时宿主另写了值、`setSelection`、初始的选中），锚点落到多出来的最后一项，清空了就没有锚点。
- 选中与[树形选择器](./tree-select)同一种读法：行不换面。单选与 `extended` 在行尾画对号；`multiple`（含级联）换成行首勾选框，排在展开箭头之后、文字之前，一眼看得出点行是勾上这一项、而不是换掉已选的那一项。分支行也摆 `item-indicator`，级联下的半选在方框里画横杠。开 `checkable` 时行首已是勾选框，选中改由品牌淡底行面表达。
- 拖放换位之后，宿主写回 `collection` 的那一次重排里行从旧位置滑到新位置（换了父被重建的节点按节点值认回）。
- 副文本（`description`）不进连打检索串。
- 大纲里的区域、页、页眉这类能选、能当容器、自己不能挪的行写 `draggable: false`，不必禁用：行上不写 `data-draggable`，它的拖拽把手报禁用。
- 行尾的 `item-suffix` 留给作者放计数、徽标，排在对号之前；行首归展开箭头与拖拽把手，`multiple` 的勾选框紧随其后。
- 占位态照[集合的占位规则](../design/patterns#占位态)；空态与在途占位放在 `root` 内，作为 `tree` 的兄弟。
- 懒分支收起再展开不重复请求。失败与「取回空数组」是两个终态：失败露出说明与重试钮，再次展开不自动重试，点重试钮才重发；空数组露出空结果。取数与树选择、级联选择同一套规则。
- 连接线（`lines`）画在嵌套的子层里：顶层节点没有父节点可连，不画线；虚拟化平铺渲染的行也不画。

### 组合

- 前缀放[图标](./icon)，行尾放[菜单](./menu)；放入[分栏](./splitter)的一侧。
- 大树把 `visibleNodes` 的长度交给 [Virtualizer](./virtualizer)，并把其 `collectionVirtualizer` 回传给根；展开收起后同步更新 `count`。

### 最佳实践

- 大树必须虚拟化或按需加载，一次展开全部会卡顿。
- 级联勾选的策略与后端约定一致。
- 只需要某一层横排时标 `childrenOrientation`，不开启树级 `leafOrientation`：后者按结构判断，其他恰好“子节点全是叶子”的层也会横排，并随数据增减变化。

### 反模式

- 展开状态不持久，用户每次进入都要重新展开。
- 拖放换父没有落点提示。

## API 参考

### 产物

| 层 | 值 |
| --- | --- |
| 自定义元素 | `<xh-tree>` |
| Vue / React 组件 | `XhTreeBranch` `XhTreeBranchContent` `XhTreeBranchControl` `XhTreeBranchDescription` `XhTreeBranchEmpty` `XhTreeBranchError` `XhTreeBranchIndicator` `XhTreeBranchLoading` `XhTreeBranchRetryTrigger` `XhTreeBranchText` `XhTreeBranchTrigger` `XhTreeEmpty` `XhTreeItem` `XhTreeItemDescription` `XhTreeItemIndicator` `XhTreeItemSuffix` `XhTreeItemText` `XhTreeLabel` `XhTreeLiveRegion` `XhTreeLoading` `XhTreeNodeDragTrigger` `XhTreeRoot` `XhTreeTree` |
| Vue 组合式函数 | `useTree` |
| 状态机 | `treeMachine` |
| 皮肤 | `@xihan-ui/styles/tree.css` |

### Props

| 属性 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `labelled` | `boolean` |  | 作者渲染了 label 部件时置真，由适配器统计而不是判断标题文字是否有值。 为假时可聚焦部件不把 label 的 id 写进 aria-labelledby：指向未渲染的 id 是无效引用，作者写在控件上的 aria-label 也会被它压住。 |
| `collection` | `TreeNode[]` |  | 树数据，层级元信息的唯一事实源。默认为空树。 |
| `virtualizer` | `CollectionVirtualizer` |  | 完整 collection 与 Virtualizer 的焦点桥；count 必须等于当前 visibleNodes.length。 |
| `variant` | `ControlVariant` |  | 外框形态：ghost 去掉描边与底色只保留行（默认），outline 带描边与底色，subtle 淡底无描边。 |
| `size` | `Size` |  | 尺寸：sm / md / lg，默认 md。行高、行内内衬、字号、指示符盒（展开箭头、对号、拖拽把手）与层级缩进随档。 |
| `leafOrientation` | `Orientation` |  | 末端层的排布方式，默认 vertical（每行一个）。horizontal 使它们并排铺开。 只作用于子节点全是叶子的层：菜单授权中即按钮层： 一个菜单下十几个按钮，横向排成一行，省去纵向翻找。中间层与整棵树恒为纵向， 它们承载的是层级本身，横向排布会失去层级信息。 这是结构判据，逐层自动识别。需要精确指定哪一层横向排布时，在节点上标注 `childrenOrientation`，它优先于本项。 只影响排布，不改变键盘：方向键在树上是层级操作（左右收展、上下移动可见行）， 这是 treeview 的规范语义，不随排布方向改写。 |
| `expandedValue` | `string[]` |  | 展开集合。提供即受控：cell 直读 prop，写入只发 onExpandedValueChange 不落内部值。 |
| `defaultExpandedValue` | `string[]` |  |  |
| `defaultExpandAll` | `boolean` |  | 非受控的初始展开：展开全部已有子项的分支。挂载时 collection 还是空的（数据晚到），等第一份非空的到了再展开， 之后不再跟随。还没取回子项的懒分支不在其列，不会一挂上就把每个懒分支都请求一遍。 同时给了 defaultExpandedValue 时以它为准；受控（给了 expandedValue）时无效。 |
| `selection` | `string[]` |  | 选中集合。提供即受控，语义同上。 |
| `defaultSelection` | `string[]` |  |  |
| `selectionMode` | `TreeSelectionMode` |  | 选择模式，默认 single；multiple 与 extended 下 tree 带 aria-multiselectable=true。 |
| `checkable` | `boolean` |  | 可勾选：每一行行首一枚勾选框，勾选与选中是两份状态。点行与确认键照 selectionMode 选中（单选即当前项， 用来看详情），只有点勾选框与空格键改勾选集合 checked。默认 false。 不开时 multiple 档的点行本身就是勾选，适合纯勾选清单。 |
| `checked` | `string[]` |  | 勾选集合，checkable 下生效。提供即受控，语义同 selection。 |
| `defaultChecked` | `string[]` |  |  |
| `cascade` | `boolean` |  | 父子级联勾选：勾分支整枝传导、子全勾父勾、部分勾选半选，禁用子树整棵冻结。默认 false（朴素切换）。 checkable 下作用在勾选集合上；否则只在 selectionMode 为 multiple 时作用在选中集合上，single 与 extended 下无效。 |
| `checkedStrategy` | `CascadeStrategy` |  | 级联下对外值的收敛策略，默认 child（只收叶）；parent = 最高整枝，all = 全部勾选节点。 |
| `expandOnClick` | `boolean` |  | 点击分支行（与确认键）是否同时展开 / 收起，默认 false：展开与选中分开，只有 branch-trigger 与左右方向键能改变展开态。 |
| `disabled` | `boolean` |  | 整棵树禁用：所有节点为 aria-disabled，键盘与点击都不再改变展开 / 选中。 |
| `loading` | `boolean` |  | 节点加载中：树报告 aria-busy、隐藏空态占位；还没有节点时显示在途占位，已有节点时行保留上一帧淡下。 |
| `loadingValue` | `string[]` |  | 正在取子节点的分支（节点 value）。在其中的分支报告 aria-busy，展开箭头换成转圈。 取数由作者自己编排时用它；交给 loadChildren 的懒分支由库自己标出在途，不必写在这里。 |
| `loadChildren` | `BranchLoadChildren<TreeNode>` |  | 取回 `hasChildren: true` 分支的直接子项。首次展开自动调用，失败后用 api.retryBranch 或 branch-retry-trigger 显式重试；收起分支会中止在途的那一轮。旧请求的兑现或拒绝不会覆盖更新的一轮， 也不会写回已移除的分支。取回的子项暂存在组件里，不写回 collection。 |
| `lines` | `boolean` |  | 连接线：父节点展开箭头的中线向下引一道竖线，每个子节点横出一段接到行首，最后一个子节点止于行中线，默认 false。只是外观，不改结构与键盘。 |
| `loop` | `boolean` |  | 上下键到达首尾是否回绕，默认 false。 |
| `typeahead` | `boolean` |  | 连打检索，默认开启。关闭后可打印字符一律放行给页面。 |
| `dir` | `Direction` |  | 文字方向，默认 ltr；只对调左右方向键的展开 / 收起语义。 |
| `translations` | `Partial<TreeTranslations>` |  |  |
| `nodeReorderable` | `boolean` |  | 节点可以拖动重排。整个节点都是拖动源，不另设把手。 |
| `allowNodeDrop` | `(details: TreeNodeMoveDetails) => boolean` |  | 本次移动是否允许。收到的是折算后的落点（移到哪个父节点下的第几位）。 未提供时全部允许：落进自身后代与落在禁用节点上两条由库自行拦截。 |
| `filterText` | `string` |  | 检索词：trim 后非空即进入搜索视图——按 filter 把树裁到只剩命中的那几枝，命中的节点连同整棵子树留下， 祖先保留并自动展开。搜索视图里的展开单独记，不改写 expandedValue，清空检索词即回到原来的展开态。 树自己不带输入框，检索词由作者的输入框给。搜索时节点不可拖：裁剪后的位次不是数据里的位次。 |
| `filter` | `TreeFilter` |  | 自定义匹配规则；缺省为标签大小写不敏感包含。 |
| `onNodeMove` | `(details: TreeNodeMoveDetails) => void` |  |  |
| `onExpandedValueChange` | `(details: TreeExpandedValueChangeDetails) => void` |  |  |
| `onSelectionChange` | `(details: TreeSelectionChangeDetails) => void` |  |  |
| `onCheckedChange` | `(details: TreeCheckedChangeDetails) => void` |  | 勾选集合变化（checkable 下点勾选框或按空格）。 |
| `onBranchLoadStart` | `(details: TreeBranchLoadStartDetails) => void` |  | 一轮有效分支请求开始；retry 与首次展开由 reason 区分。 |
| `onBranchLoad` | `(details: TreeBranchLoadDetails) => void` |  | 一轮有效分支请求成功；children 为空仍是成功，不转换为错误。 |
| `onBranchLoadError` | `(details: TreeBranchLoadErrorDetails) => void` |  | 一轮有效分支请求失败；保留 loadChildren 给出的原始 error。 |

### TreeNode

`collection` 的元素。

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `value` | `string` | 是 |  |
| `label` | `string` |  | 展示名，也是连打检索与分支可及名的取字来源；默认回退为 value。 |
| `disabled` | `boolean` |  | 节点禁用：方向键与连打检索跳过它，但它仍可聚焦、仍是导航起点。不向下传导给子节点。 |
| `draggable` | `boolean` |  | 写 false 时这一个节点拖不起来（nodeReorderable 开着时指针按住、Alt + 方向键都不搬它）， 照常能选、能展开、能当别的节点的落点。缺省可拖。不向下传导给子节点。 |
| `tone` | `Tone` |  | 该节点自身的性质：已失效的写 danger、需要留意的写 warning。不写即与其余节点同档， 也不向下传导给子节点——每一层各自声明。只换字色与悬停 / 按下的面，不改字重与缩进， 也不表达选中或校验；选中的标记与禁用都压过它。彩字不是唯一通道，要紧的差别仍要配图标。 |
| `description` | `string` |  | 副文本：叶子写入 item-description、分支写入 branch-description 部件；未提供时本条不铺该部件。 它是第 2 行的说明，跟着条目走 muted 档，不跟语气；放不下一行的解释才用它， 一句话能说清的写进 label。 |
| `children` | `TreeNode[]` |  | 子节点。提供数组即判定为分支，空数组也计入：暂时没有子项的目录仍要报告 aria-expanded。 |
| `hasChildren` | `boolean` |  | 懒分支：写 true 且不给 children 时，这一枝在首次展开时由 loadChildren 取子项。 已提供 children 时它没有额外作用。取回的子项由 headless 暂存，不需要宿主重写整棵 collection。 |
| `childrenOrientation` | `Orientation` |  | 该层子节点的排布方式，由作者在数据上标注。提供后以它为准，`vertical` 也优先于树级的 `leafOrientation`；未提供时才回退为 `leafOrientation` 加子节点全是叶子的结构判据。 标注在哪一层，横向排布就只落在哪一层：菜单授权中标注在按钮的父菜单上，其他目录不受影响， 也不随子节点增减漂移。只影响排布，不改变键盘。 |

### 事件

自定义元素将载荷放在 `detail`；Vue 使用同名 emit；React 用 `on` 加驼峰事件名的回调（如 `open-change` 对应 `onOpenChange`），参数即载荷。

| 事件 | 载荷 | 说明 |
| --- | --- | --- |
| `expanded-value-change` | `TreeExpandedValueChangeDetails` | 展开集合变化；detail 为 `{ value: string[] }` |
| `selection-change` | `TreeSelectionChangeDetails` | 选中集合变化；detail 为 `{ value: string[] }` |
| `checked-change` | `TreeCheckedChangeDetails` | 勾选集合变化（checkable 下）；detail 为 `{ value: string[] }` |
| `node-move` | `TreeNodeMoveDetails` | 节点已移动；detail 为 `{ value, parent, index }`，parent 为 null 即根层，index 是在该层的落位（已经过先移除后插入的修正） |
| `branch-load-start` | `TreeBranchLoadStartDetails` | 分支请求开始；detail 为 `{ value, node, reason }` |
| `branch-load` | `TreeBranchLoadDetails` | 分支请求成功；detail 为 `{ value, node, children }` |
| `branch-load-error` | `TreeBranchLoadErrorDetails` | 分支请求失败；detail 为 `{ value, node, error }` |

### 插槽

仅列出带载荷的插槽。

| Vue 组件 | 插槽 | 载荷 | 说明 |
| --- | --- | --- | --- |
| `XhTreeRoot` | `default` | `TreeRootSlotProps` |  |
| `XhTreeRoot` | `label` | — | 标准结构里标题的内容；手写结构时不用它。 |

### React 适配器 props

只列各组件自己声明的那些：继承自 `ComponentPropsWithRef` 的 DOM 属性不在其中，根组件上与上面 Props 表同名的也不重复列。Vue 的对应物是上面的插槽表。

| React 组件 | 属性 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- | --- |
| `XhTreeBranch` | `value` | `string` | 是 |  |
| `XhTreeItem` | `value` | `string` | 是 |  |
| `XhTreeRoot` | `label` | `ReactNode` |  | 标题：不写 children 时铺进标准结构的 label；手写结构时用 XhTreeLabel。 |
| `XhTreeRoot` | `children` | `SlotChildren<TreeRootSlotProps>` |  |  |

### 状态

公开状态写入 `data-state`。

| 部件 | 取值 |
| --- | --- |
| `branch` | 'open' \| 'closed' |
| `branch-control` | 'open' \| 'closed' |
| `branch-trigger` | 'open' \| 'closed' |
| `branch-indicator` | 'open' \| 'closed' |
| `branch-text` | 'open' \| 'closed' |
| `branch-description` | 'open' \| 'closed' |
| `branch-content` | 'open' \| 'closed' |
| `branch-loading` | 'open' \| 'closed' |
| `branch-error` | 'open' \| 'closed' |
| `branch-retry-trigger` | 'open' \| 'closed' |
| `branch-empty` | 'open' \| 'closed' |

以下名称仅用于内部状态机。

**状态**：`idle`

**事件**：`EXPANDED.SET` · `BRANCH.EXPAND` · `BRANCH.COLLAPSE` · `BRANCH.TOGGLE` · `BRANCH.RETRY` · `SELECTION.SET` · `NODE.SELECT` · `NODE.FOCUS` · `CHECKED.SET` · `NODE.CHECK` · `TREE.BLUR` · `NODE_DRAG.START` · `NODE_DRAG.MOVE` · `NODE_DRAG.END` · `NODE_DRAG.CANCEL` · `NODE.MOVE_BY` · `PRESS.START` · `PRESS.END`

**判据**：`canPress`

### connect API

`getXxxProps()` 返回对应部件的宿主属性。

| 成员 | 类型 | 说明 |
| --- | --- | --- |
| `collection` | `readonly TreeNode[]` | 有效树数据：作者的 collection，懒分支补上已取回的子项（还没取回的补空数组）。 |
| `visibleNodes` | `readonly TreeVisibleNode[]` | 当前可见行序列（收起分支的子树不在其中）。 方向键、Home/End 与连打检索都在它上面移动，不在原始树上移动。 |
| `dropTarget` | `DropTarget \| null` | 当前的落点；松手即落在此处。不合法或未落在任何节点上时为 null。 |
| `announcement` | `string` | 读屏播报文本。渲染进 live-region，不进入视觉版面。 |
| `expandedValue` | `string[]` |  |
| `selection` | `string[]` |  |
| `focusedValue` | `string \| null` | 焦点锚点；焦点不在树内、或它已被收起而不可见时为 null。 |
| `searching` | `boolean` | 是否处于搜索视图：检索词 trim 后非空。空态文案要分「没有数据」与「没有命中」时读它。 |
| `selectionMode` | `TreeSelectionMode` | 生效的选择模式。 |
| `checkable` | `boolean` | 是否可勾选：行首勾选框与选中分开。 |
| `checked` | `string[]` | 勾选集合；不开 checkable 时恒为空数组。 |
| `disabled` | `boolean` |  |
| `translations` | `TreeTranslations` | 生效的文案：内建英文与 translations 合并后的那一份。 |
| `isExpanded` | `(value: string) => boolean` |  |
| `isSelected` | `(value: string) => boolean` |  |
| `isChecked` | `(value: string) => boolean` | checkable 下该节点是否勾上（级联时按整枝聚合）；不开 checkable 恒为 false。 |
| `isIndeterminate` | `(value: string) => boolean` | 级联模式下该分支是否半选（有效叶后代部分勾选）：checkable 下看勾选集合，否则看选中集合；非级联恒为 false。 |
| `branchLoadState` | `(value: string) => TreeBranchLoadSnapshot \| null` | 非懒分支返回 null；懒分支即使尚未请求也返回 idle。 |
| `setExpandedValue` | `(next: string[]) => void` |  |
| `setSelection` | `(next: string[]) => void` |  |
| `setChecked` | `(next: string[]) => void` | 整体改写勾选集合（checkable 下生效）。 |
| `toggleChecked` | `(value: string) => void` | 切换一个节点的勾选，与点它的勾选框同一语义；级联时整枝传导。 |
| `expand` | `(value: string) => void` |  |
| `collapse` | `(value: string) => void` |  |
| `expandAll` | `() => void` | 展开全部已有子项的分支；已展开的保持不动，还没取回子项的懒分支不去取。 |
| `collapseAll` | `() => void` | 收起全部分支。 |
| `retryBranch` | `(value: string) => void` | 失败后重新取该分支；非懒分支与未知 value 不产生副作用。 |
| `select` | `(value: string, options?: { extend?: boolean, additive?: boolean }) => void` | 选中某个节点，与点击同一语义：extend 对应按住 Shift（选锚点到该节点的范围，单选与级联下不认）， additive 对应按住 Ctrl/Cmd（extended 下切换这一项）。 |
| `getRootProps` | `() => T['element']` |  |
| `getLabelProps` | `() => T['element']` |  |
| `getTreeProps` | `() => T['element']` |  |
| `getEmptyProps` | `() => T['element']` | 空态占位：放在 root 中、tree 的兄弟（role=tree 只允许拥有 treeitem 与 group）。 提供 collection 时由连接层按条数收放；节点手写时不写 hidden，是否显示由作者决定。 |
| `getLoadingProps` | `() => T['element']` | 在途占位：与空态占位同一位置，两者不同时显示：加载期间显示它，空态让位。 提供 collection 时由连接层按条数收放；节点手写时只按 loading 收放。 |
| `getNodeDragTriggerProps` | `(props: TreeNodeProps) => T['element']` | 节点拖动把手。触屏路径唯一的入口，不占 Tab 位。 常驻即可：nodeReorderable 关闭或该节点禁用时它声明 data-disabled、也不再让出滚动， 渲染不会出错。按是否可拖动决定是否渲染，会使 DOM 结构随状态变化。 |
| `getLiveRegionProps` | `() => T['element']` | 拖动过程的读屏播报区。视觉隐藏，文本取自 announcement。 它必须在拖动开始之前就在 DOM 上：读屏不播报后插入的节点。 |
| `getItemProps` | `(props: TreeNodeProps) => T['element']` |  |
| `getItemTextProps` | `(props: TreeNodeProps) => T['element']` |  |
| `getItemDescriptionProps` | `(props: TreeNodeProps) => T['element']` |  |
| `getItemSuffixProps` | `(props: TreeNodeProps) => T['element']` |  |
| `getItemIndicatorProps` | `(props: TreeNodeProps) => T['element']` |  |
| `getBranchProps` | `(props: TreeNodeProps) => T['element']` |  |
| `getBranchControlProps` | `(props: TreeNodeProps) => T['element']` |  |
| `getBranchTriggerProps` | `(props: TreeNodeProps) => T['element']` |  |
| `getBranchIndicatorProps` | `(props: TreeNodeProps) => T['element']` |  |
| `getBranchTextProps` | `(props: TreeNodeProps) => T['element']` |  |
| `getBranchDescriptionProps` | `(props: TreeNodeProps) => T['element']` | 分支行的第 2 行副文本，与叶子的 item-description 同一档。 |
| `getBranchContentProps` | `(props: TreeNodeProps) => T['element']` |  |
| `getBranchLoadingProps` | `(props: TreeNodeProps) => T['element']` | 懒分支取数在途：组件或元素在分支里自己补出，展开且在途时露面。 |
| `getBranchErrorProps` | `(props: TreeNodeProps) => T['element']` | 懒分支取数失败的说明：展开且失败时露面。 |
| `getBranchRetryTriggerProps` | `(props: TreeNodeProps) => T['button']` | 懒分支失败后的重试按钮：不占 Tab 位，键盘在分支上按确认键即重试。 |
| `getBranchEmptyProps` | `(props: TreeNodeProps) => T['element']` | 懒分支取回了空数组：展开时露面。 |

## 无障碍

### 交互模式

键盘约定参照 WAI-ARIA APG 的[树视图（Tree View）模式](https://www.w3.org/WAI/ARIA/apg/patterns/treeview/#keyboardinteraction)。各部件实际的角色与属性见下方「ARIA」一节。什么是 APG 模式见[无障碍与 WAI-ARIA](../concepts/accessibility)，本库怎么在真实浏览器里核对见[无障碍与键盘规格](../guide/a11y)。

### 键盘

| 按键 | 生效条件 | 行为 |
| --- | --- | --- |
| `Tab` / `Shift+Tab` | focus outside the tree | 整棵树只占一个 Tab 位：焦点进入锚点节点，无锚点时先落容器再由它转投 |
| `ArrowDown` | focus in tree | 焦点移到下一个可见行（禁用行跳过；loop 默认关，末行不回绕） |
| `ArrowUp` | focus in tree | 焦点移到上一个可见行（禁用行跳过；loop 默认关，首行不回绕） |
| `Home` | focus in tree | 焦点移到首个可见行 |
| `End` | focus in tree | 焦点移到末个可见行（展开着的子树也算行） |
| `ArrowRight` | focus on branch（dir=rtl 时改由 ArrowLeft 承担） | 收起的分支就地展开；已展开则把焦点移到首个子节点；叶子上什么都不做且不吞键 |
| `ArrowLeft` | focus in tree（dir=rtl 时改由 ArrowRight 承担） | 展开的分支就地收起；收起的分支与叶子则把焦点移到父节点；根层的行什么都不做 |
| `Enter` / `Space` | focus on node, 节点未禁用 | 选中焦点节点：selectionMode 为 single 或 extended 时换成这一项，multiple 时切换；焦点在分支上且 expandOnClick 打开时顺带切换展开态。checkable 打开时两键分工：Space 只改勾选，Enter 仍是选中 |
| `Enter` / `Space` | focus on branch, 懒分支取数失败 | 重试该分支，焦点留在分支行；不改变选中值与展开集合 |
| `Ctrl+Space` / `Cmd+Space` | focus on node, selectionMode 为 multiple 或 extended、节点未禁用 | 只切换焦点节点的选中态，其余选中不动，不改展开态 |
| `Enter` / `Space` | held on node, 树未禁用、未加载且节点未禁用 | 按住期间叶子行或分支行（branch-control）投影 data-pressed，与指针 :active 同一副按压面；抬起或失焦撤下。选中与展开语义照旧由这一次按键承担 |
| `*` | focus in tree | 展开与焦点行同一父级的全部分支（已展开与禁用的不动）；同级没有可展开的分支时不吞这个键 |
| `单个可打印字符` | focus in tree, typeahead 未关 | 连打检索在可见行上按 label 首字母搬焦点，不改选中值，也不展开任何分支 |
| `Alt+ArrowUp` / `Alt+ArrowDown` | focus in tree, nodeReorderable 开启 | 把焦点节点在同一层的兄弟里往前 / 往后挪一位，按一下就是一次完整提交，不进拖动态；纵轴与文字方向无关，rtl 下两键不对调；已是同层首位 / 末位就不动，也不回绕；落点节点禁用或 allowNodeDrop 不许就不搬。裸方向键仍是走可见行、确认键仍是选中 |
| `Alt+ArrowLeft` / `Alt+ArrowRight` | focus in tree, nodeReorderable 开启 | 改焦点节点的缩进层级：往里去是认上一个兄弟当父、落进它子层末位，往外去是变成父节点的下一个兄弟；rtl 下两键对调，「往里去」的那个方向恒是缩进。没有上一个兄弟就缩不进去，已在根层就退不出去，两种情形都不动；落点节点禁用或 allowNodeDrop 不许就不搬 |

### ARIA

以下属性由 `connect` 生成。

| 部件 | 属性 | 值 |
| --- | --- | --- |
| `tree` | `aria-busy` | 'true'（条件成立时才出现） |
| `tree` | `aria-disabled` | 'true' \| 'false' |
| `tree` | `aria-labelledby` | `label` 部件的 id（条件成立时才出现） |
| `tree` | `aria-multiselectable` | 'true' \| 'false' |
| `tree` | `aria-orientation` | 'vertical' |
| `tree` | `role` | 'tree' |
| `item` | `aria-checked` | 'true' \| 'mixed' \| 'false'（条件成立时才出现） |
| `item` | `aria-disabled` | 'true' \| 'false' |
| `item` | `aria-level` | 数值（条件成立时才出现） |
| `item` | `aria-posinset` | 数值（条件成立时才出现） |
| `item` | `aria-selected` | 'true' \| 'false' |
| `item` | `aria-setsize` | 数值（条件成立时才出现） |
| `item` | `role` | 'treeitem' |
| `item-indicator` | `aria-hidden` | 'true' |
| `branch` | `aria-busy` | 'true'（条件成立时才出现） |
| `branch` | `aria-checked` | 'true' \| 'mixed' \| 'false'（条件成立时才出现） |
| `branch` | `aria-disabled` | 'true' \| 'false' |
| `branch` | `aria-expanded` | 'true' \| 'false' |
| `branch` | `aria-level` | 数值（条件成立时才出现） |
| `branch` | `aria-posinset` | 数值（条件成立时才出现） |
| `branch` | `aria-selected` | 'true' \| 'false' |
| `branch` | `aria-setsize` | 数值（条件成立时才出现） |
| `branch` | `role` | 'treeitem' |
| `branch-trigger` | `aria-hidden` | 'true' |
| `branch-indicator` | `aria-hidden` | 'true' |
| `branch-content` | `role` | 'group' |
| `branch-loading` | `role` | 'status' |
| `branch-error` | `role` | 'alert' |
| `branch-retry-trigger` | `aria-label` | translations.retry |
| `branch-empty` | `role` | 'status' |
| `node-drag-trigger` | `aria-hidden` | 'true' |
| `live-region` | `aria-atomic` | 'true' |
| `live-region` | `aria-live` | 'polite' |
| `live-region` | `role` | 'status' |

- `checkable` 下勾选框不占 Tab 位，焦点仍在所在的行上；树项用 `aria-checked` 报勾选、`aria-selected` 报选中。

## 样式参考

### 皮肤

`@xihan-ui/styles/tree.css` 按 `[data-scope="tree"][data-part="root"]` 部件选择器书写，发布产物以挂载类 `.xh-scope-tree` 代替其中的 data-scope（特异性相同），位于 `xihan.components` 层。覆盖样式使用 `xihan.overrides`，部件选择器照常可用。

`forced-colors: active` 下另有一套规则：颜色交给系统，边框与状态标记改用系统色关键字。

### 数据属性

由 `connect` 生成；条件不成立时不输出无值属性。

| 部件 | 属性 | 值 |
| --- | --- | --- |
| `root` | `data-disabled` | ''（条件成立时才出现） |
| `root` | `data-loading` | ''（条件成立时才出现） |
| `root` | `data-orientation` | 'vertical' |
| `root` | `data-size` | 'sm' \| 'md' \| 'lg' |
| `root` | `data-variant` | 'outline' \| 'subtle' \| 'ghost' |
| `label` | `data-disabled` | ''（条件成立时才出现） |
| `tree` | `data-disabled` | ''（条件成立时才出现） |
| `tree` | `data-lines` | ''（条件成立时才出现） |
| `tree` | `data-loading` | ''（条件成立时才出现） |
| `tree` | `data-orientation` | 'vertical' |
| `item` | `data-disabled` | ''（条件成立时才出现） |
| `item` | `data-draggable` | ''（条件成立时才出现） |
| `item` | `data-dragging` | ''（条件成立时才出现） |
| `item` | `data-drop` | 'before' \| 'after' \| 'inside' |
| `item` | `data-highlighted` | ''（条件成立时才出现） |
| `item` | `data-indeterminate` | ''（条件成立时才出现） |
| `item` | `data-pressed` | ''（条件成立时才出现） |
| `item` | `data-selected` | ''（条件成立时才出现） |
| `item` | `data-tone` | 'brand' \| 'neutral' \| 'success' \| 'warning' \| 'danger' \| 'info'（条件成立时才出现） |
| `item` | `data-xh-collection-context` | 'page' \| 'overlay' |
| `item` | `data-xh-collection-item` | '' |
| `item` | `data-xh-collection-size` | 'sm' \| 'md' \| 'lg' |
| `item-indicator` | `data-disabled` | ''（条件成立时才出现） |
| `item-indicator` | `data-highlighted` | ''（条件成立时才出现） |
| `item-indicator` | `data-indeterminate` | ''（条件成立时才出现） |
| `item-indicator` | `data-selected` | ''（条件成立时才出现） |
| `item-indicator` | `data-xh-check-mark` | 'checked' \| 'indeterminate' \| 'unchecked'（条件成立时才出现） |
| `item-indicator` | `data-xh-check-mark-profile` | 'box'（条件成立时才出现） |
| `item-indicator` | `data-xh-collection-slot` | 'check' \| 'indicator' |
| `item-text` | `data-disabled` | ''（条件成立时才出现） |
| `item-text` | `data-highlighted` | ''（条件成立时才出现） |
| `item-text` | `data-indeterminate` | ''（条件成立时才出现） |
| `item-text` | `data-selected` | ''（条件成立时才出现） |
| `item-text` | `data-xh-collection-slot` | 'text' |
| `item-description` | `data-disabled` | ''（条件成立时才出现） |
| `item-description` | `data-highlighted` | ''（条件成立时才出现） |
| `item-description` | `data-indeterminate` | ''（条件成立时才出现） |
| `item-description` | `data-selected` | ''（条件成立时才出现） |
| `item-description` | `data-xh-collection-slot` | 'description' |
| `item-suffix` | `data-disabled` | ''（条件成立时才出现） |
| `item-suffix` | `data-highlighted` | ''（条件成立时才出现） |
| `item-suffix` | `data-indeterminate` | ''（条件成立时才出现） |
| `item-suffix` | `data-selected` | ''（条件成立时才出现） |
| `item-suffix` | `data-xh-collection-slot` | 'suffix' |
| `branch` | `data-disabled` | ''（条件成立时才出现） |
| `branch` | `data-empty` | ''（条件成立时才出现） |
| `branch` | `data-error` | ''（条件成立时才出现） |
| `branch` | `data-highlighted` | ''（条件成立时才出现） |
| `branch` | `data-indeterminate` | ''（条件成立时才出现） |
| `branch` | `data-load-state` | 'loading' \| 'idle' \| 'loaded' \| 'error'（条件成立时才出现） |
| `branch` | `data-loading` | ''（条件成立时才出现） |
| `branch` | `data-selected` | ''（条件成立时才出现） |
| `branch` | `data-state` | 'open' \| 'closed' |
| `branch-control` | `data-disabled` | ''（条件成立时才出现） |
| `branch-control` | `data-draggable` | ''（条件成立时才出现） |
| `branch-control` | `data-dragging` | ''（条件成立时才出现） |
| `branch-control` | `data-drop` | 'before' \| 'after' \| 'inside' |
| `branch-control` | `data-highlighted` | ''（条件成立时才出现） |
| `branch-control` | `data-indeterminate` | ''（条件成立时才出现） |
| `branch-control` | `data-pressed` | ''（条件成立时才出现） |
| `branch-control` | `data-selected` | ''（条件成立时才出现） |
| `branch-control` | `data-state` | 'open' \| 'closed' |
| `branch-control` | `data-tone` | 'brand' \| 'neutral' \| 'success' \| 'warning' \| 'danger' \| 'info'（条件成立时才出现） |
| `branch-control` | `data-xh-collection-context` | 'page' \| 'overlay' |
| `branch-control` | `data-xh-collection-item` | '' |
| `branch-control` | `data-xh-collection-size` | 'sm' \| 'md' \| 'lg' |
| `branch-trigger` | `data-disabled` | ''（条件成立时才出现） |
| `branch-trigger` | `data-highlighted` | ''（条件成立时才出现） |
| `branch-trigger` | `data-indeterminate` | ''（条件成立时才出现） |
| `branch-trigger` | `data-selected` | ''（条件成立时才出现） |
| `branch-trigger` | `data-state` | 'open' \| 'closed' |
| `branch-trigger` | `data-xh-collection-slot` | 'prefix' |
| `branch-indicator` | `data-disabled` | ''（条件成立时才出现） |
| `branch-indicator` | `data-highlighted` | ''（条件成立时才出现） |
| `branch-indicator` | `data-indeterminate` | ''（条件成立时才出现） |
| `branch-indicator` | `data-selected` | ''（条件成立时才出现） |
| `branch-indicator` | `data-state` | 'open' \| 'closed' |
| `branch-indicator` | `data-xh-collection-slot` | 'prefix' |
| `branch-text` | `data-disabled` | ''（条件成立时才出现） |
| `branch-text` | `data-highlighted` | ''（条件成立时才出现） |
| `branch-text` | `data-indeterminate` | ''（条件成立时才出现） |
| `branch-text` | `data-selected` | ''（条件成立时才出现） |
| `branch-text` | `data-state` | 'open' \| 'closed' |
| `branch-text` | `data-xh-collection-slot` | 'text' |
| `branch-description` | `data-disabled` | ''（条件成立时才出现） |
| `branch-description` | `data-highlighted` | ''（条件成立时才出现） |
| `branch-description` | `data-indeterminate` | ''（条件成立时才出现） |
| `branch-description` | `data-selected` | ''（条件成立时才出现） |
| `branch-description` | `data-state` | 'open' \| 'closed' |
| `branch-description` | `data-xh-collection-slot` | 'description' |
| `branch-content` | `data-disabled` | ''（条件成立时才出现） |
| `branch-content` | `data-highlighted` | ''（条件成立时才出现） |
| `branch-content` | `data-indeterminate` | ''（条件成立时才出现） |
| `branch-content` | `data-orientation` | 'horizontal' \| 'vertical' |
| `branch-content` | `data-selected` | ''（条件成立时才出现） |
| `branch-content` | `data-state` | 'open' \| 'closed' |
| `branch-loading` | `data-disabled` | ''（条件成立时才出现） |
| `branch-loading` | `data-empty` | ''（条件成立时才出现） |
| `branch-loading` | `data-error` | ''（条件成立时才出现） |
| `branch-loading` | `data-highlighted` | ''（条件成立时才出现） |
| `branch-loading` | `data-indeterminate` | ''（条件成立时才出现） |
| `branch-loading` | `data-load-state` | 'loading' \| 'idle' \| 'loaded' \| 'error'（条件成立时才出现） |
| `branch-loading` | `data-loading` | ''（条件成立时才出现） |
| `branch-loading` | `data-selected` | ''（条件成立时才出现） |
| `branch-loading` | `data-state` | 'open' \| 'closed' |
| `branch-loading` | `data-xh-loading-ring` | '' |
| `branch-error` | `data-disabled` | ''（条件成立时才出现） |
| `branch-error` | `data-empty` | ''（条件成立时才出现） |
| `branch-error` | `data-error` | ''（条件成立时才出现） |
| `branch-error` | `data-highlighted` | ''（条件成立时才出现） |
| `branch-error` | `data-indeterminate` | ''（条件成立时才出现） |
| `branch-error` | `data-load-state` | 'loading' \| 'idle' \| 'loaded' \| 'error'（条件成立时才出现） |
| `branch-error` | `data-selected` | ''（条件成立时才出现） |
| `branch-error` | `data-state` | 'open' \| 'closed' |
| `branch-retry-trigger` | `data-disabled` | ''（条件成立时才出现） |
| `branch-retry-trigger` | `data-empty` | ''（条件成立时才出现） |
| `branch-retry-trigger` | `data-error` | ''（条件成立时才出现） |
| `branch-retry-trigger` | `data-highlighted` | ''（条件成立时才出现） |
| `branch-retry-trigger` | `data-indeterminate` | ''（条件成立时才出现） |
| `branch-retry-trigger` | `data-load-state` | 'loading' \| 'idle' \| 'loaded' \| 'error'（条件成立时才出现） |
| `branch-retry-trigger` | `data-selected` | ''（条件成立时才出现） |
| `branch-retry-trigger` | `data-state` | 'open' \| 'closed' |
| `branch-empty` | `data-disabled` | ''（条件成立时才出现） |
| `branch-empty` | `data-empty` | ''（条件成立时才出现） |
| `branch-empty` | `data-error` | ''（条件成立时才出现） |
| `branch-empty` | `data-highlighted` | ''（条件成立时才出现） |
| `branch-empty` | `data-indeterminate` | ''（条件成立时才出现） |
| `branch-empty` | `data-load-state` | 'loading' \| 'idle' \| 'loaded' \| 'error'（条件成立时才出现） |
| `branch-empty` | `data-selected` | ''（条件成立时才出现） |
| `branch-empty` | `data-state` | 'open' \| 'closed' |
| `node-drag-trigger` | `data-disabled` | ''（条件成立时才出现） |
| `node-drag-trigger` | `data-dragging` | ''（条件成立时才出现） |
| `node-drag-trigger` | `data-xh-collection-slot` | 'prefix' |
| `empty` | `data-disabled` | ''（条件成立时才出现） |
| `empty` | `data-xh-placeholder` | 'empty' |
| `loading` | `data-disabled` | ''（条件成立时才出现） |
| `loading` | `data-loading` | ''（条件成立时才出现） |
| `loading` | `data-xh-loading-ring` | '' |
| `loading` | `data-xh-placeholder` | 'loading' |
| `live-region` | `data-xh-visually-hidden` | '' |

<!-- xh-component-tokens:start -->
### CSS 变量

本组件公开覆盖槽由独立皮肤的实际消费位生成；默认来源、作用部件和状态均与 CSS 同源。

| 变量 | 部件 | CSS 属性 | 状态 | 默认来源 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `--xh-tree-bg` | `root`<br>`tree` | `background` | `default`<br>`variant=subtle` | `--xh-bg-subtle`<br>`--xh-bg-surface` | tree 的 root、tree 部件 background 覆盖槽。 |
| `--xh-tree-border` | `tree` | `border` | `default` | `--xh-border-default` | tree 的 tree 部件 border 覆盖槽。 |
| `--xh-tree-branch-content-gap` | `branch`<br>`branch-content`<br>`branch-control`<br>`item`<br>`tree` | `background`<br>`gap`<br>`inset-block`<br>`row-gap` | `default`<br>`lines`<br>`not(:last-child)`<br>`orientation=horizontal`<br>`orientation=vertical` | `--xh-space-0` | tree 的 branch、branch-content、branch-control、item、tree 部件 background、gap、inset-block、row-gap 覆盖槽。 |
| `--xh-tree-branch-error-fg` | `branch-error` | `background-color` | `default` | `--xh-fg-danger` | tree 的 branch-error 部件 background-color 覆盖槽。 |
| `--xh-tree-branch-gap` | `branch`<br>`branch-content`<br>`branch-control`<br>`item`<br>`tree` | `background`<br>`gap`<br>`inset-block` | `default`<br>`first-child`<br>`lines`<br>`orientation=vertical`<br>`state=open` | `--xh-space-0` | tree 的 branch、branch-content、branch-control、item、tree 部件 background、gap、inset-block 覆盖槽。 |
| `--xh-tree-branch-indicator-fg` | `branch-indicator`<br>`branch-trigger` | `color` | `default` | `--xh-fg-muted` | tree 的 branch-indicator、branch-trigger 部件 color 覆盖槽。 |
| `--xh-tree-branch-loading-fg` | `branch`<br>`branch-control`<br>`branch-indicator`<br>`branch-trigger` | `color` | `loading` | `--xh-fg-brand` | tree 的 branch、branch-control、branch-indicator、branch-trigger 部件 color 覆盖槽。 |
| `--xh-tree-branch-retry-fg` | `branch-retry-trigger` | `color` | `default` | `--xh-fg-brand` | tree 的 branch-retry-trigger 部件 color 覆盖槽。 |
| `--xh-tree-branch-status-fg` | `branch-empty`<br>`branch-error`<br>`branch-loading` | `color` | `is([data-part='branch-loading'], [data-part='branch-empty'], [data-part='branch-error'])` | `--xh-fg-muted` | tree 的 branch-empty、branch-error、branch-loading 部件 color 覆盖槽。 |
| `--xh-tree-branch-status-font-size` | `branch-empty`<br>`branch-error`<br>`branch-loading`<br>`branch-retry-trigger` | `font-size` | `default`<br>`is([data-part='branch-loading'], [data-part='branch-empty'], [data-part='branch-error'])` | `--xh-_tree-font-size` | tree 的 branch-empty、branch-error、branch-loading、branch-retry-trigger 部件 font-size 覆盖槽。 |
| `--xh-tree-branch-status-py` | `branch-empty`<br>`branch-error`<br>`branch-loading` | `padding-block` | `is([data-part='branch-loading'], [data-part='branch-empty'], [data-part='branch-error'])` | `--xh-_tree-row-py` | tree 的 branch-empty、branch-error、branch-loading 部件 padding-block 覆盖槽。 |
| `--xh-tree-drag-fg` | `node-drag-trigger` | `color` | `default` | `--xh-fg-subtle` | tree 的 node-drag-trigger 部件 color 覆盖槽。 |
| `--xh-tree-drag-fg-disabled` | `node-drag-trigger` | `color` | `disabled` | `--xh-fg-disabled` | tree 的 node-drag-trigger 部件 color 覆盖槽。 |
| `--xh-tree-drag-fg-dragging` | `node-drag-trigger` | `color` | `disabled`<br>`dragging`<br>`hover`<br>`not([data-disabled])` | `--xh-fg-default` | tree 的 node-drag-trigger 部件 color 覆盖槽。 |
| `--xh-tree-drag-grip-long` | `node-drag-trigger` | `inline-size` | `empty` | `--xh-space-2` | tree 的 node-drag-trigger 部件 inline-size 覆盖槽。 |
| `--xh-tree-drag-grip-short` | `node-drag-trigger` | `block-size` | `empty` | `--xh-space-1` | tree 的 node-drag-trigger 部件 block-size 覆盖槽。 |
| `--xh-tree-drag-radius` | `node-drag-trigger` | `border-radius` | `default` | `--xh-shape-control` | tree 的 node-drag-trigger 部件 border-radius 覆盖槽。 |
| `--xh-tree-drag-size` | `node-drag-trigger` | `block-size`<br>`inline-size` | `default` | `--xh-_tree-indicator` | tree 的 node-drag-trigger 部件 block-size、inline-size 覆盖槽。 |
| `--xh-tree-dragging-opacity` | `branch-control`<br>`item` | `opacity` | `dragging` | `--xh-state-dragging-opacity` | tree 的 branch-control、item 部件 opacity 覆盖槽。 |
| `--xh-tree-drop-fg` | `branch-control`<br>`item` | `background`<br>`box-shadow` | `disabled`<br>`drop=after`<br>`drop=before`<br>`drop=inside`<br>`is([data-drop='before'], [data-drop='after'])`<br>`not([data-disabled])` | `--xh-bg-brand` | tree 的 branch-control、item 部件 background、box-shadow 覆盖槽。 |
| `--xh-tree-drop-inside-bg` | `branch-control`<br>`item` | `background` | `disabled`<br>`drop=inside`<br>`not([data-disabled])` | `--xh-bg-subtle-hover` | tree 的 branch-control、item 部件 background 覆盖槽。 |
| `--xh-tree-drop-line` | `branch-control`<br>`item` | `block-size`<br>`box-shadow` | `disabled`<br>`drop=after`<br>`drop=before`<br>`drop=inside`<br>`is([data-drop='before'], [data-drop='after'])`<br>`not([data-disabled])` | `--xh-stroke-thick` | tree 的 branch-control、item 部件 block-size、box-shadow 覆盖槽。 |
| `--xh-tree-empty-fg` | `empty` | `--xh-placeholder-fg` | `default` | `--xh-fg-muted` | tree 的 empty 部件 --xh-placeholder-fg 覆盖槽。 |
| `--xh-tree-empty-font-size` | `empty` | `--xh-placeholder-font-size` | `default` | `--xh-_tree-font-size` | tree 的 empty 部件 --xh-placeholder-font-size 覆盖槽。 |
| `--xh-tree-empty-px` | `empty` | `--xh-placeholder-px` | `default` | `--xh-_tree-row-px` | tree 的 empty 部件 --xh-placeholder-px 覆盖槽。 |
| `--xh-tree-empty-py` | `empty` | `--xh-placeholder-py` | `default` | `--xh-space-3` | tree 的 empty 部件 --xh-placeholder-py 覆盖槽。 |
| `--xh-tree-fg` | `tree` | `color` | `default` | `--xh-fg-default` | tree 的 tree 部件 color 覆盖槽。 |
| `--xh-tree-gap` | `root` | `gap` | `default` | `--xh-space-2` | tree 的 root 部件 gap 覆盖槽。 |
| `--xh-tree-icon-size` | `branch-control`<br>`item`<br>`root` | `--xh-icon-size` | `default`<br>`size=lg`<br>`size=sm` | `--xh-_collection-glyph-size`<br>`--xh-glyph-size-lg`<br>`--xh-glyph-size-md`<br>`--xh-glyph-size-sm` | tree 的 branch-control、item、root 部件 --xh-icon-size 覆盖槽。 |
| `--xh-tree-indent` | `branch`<br>`branch-content`<br>`branch-control`<br>`branch-empty`<br>`branch-error`<br>`branch-loading`<br>`branch-retry-trigger`<br>`item`<br>`tree` | `inline-size`<br>`inset-inline-start`<br>`margin-inline-start`<br>`padding-inline`<br>`padding-inline-start` | `default`<br>`is([data-part='branch-loading'], [data-part='branch-empty'], [data-part='branch-error'])`<br>`lines`<br>`not(:last-child)`<br>`orientation=vertical` | `--xh-_tree-indent` | tree 的 branch、branch-content、branch-control、branch-empty、branch-error、branch-loading、branch-retry-trigger、item、tree 部件 inline-size、inset-inline-start、margin-inline-start、padding-inline、padding-inline-start 覆盖槽。 |
| `--xh-tree-indicator-size` | `branch`<br>`branch-content`<br>`branch-control`<br>`branch-description`<br>`branch-indicator`<br>`branch-trigger`<br>`item`<br>`item-description`<br>`item-indicator`<br>`tree` | `--xh-icon-size`<br>`block-size`<br>`inline-size`<br>`inset-inline-start`<br>`padding-inline-start` | `default`<br>`has(> [data-scope='tree'][data-part='branch-trigger']:first-child)`<br>`has(> [data-scope='tree'][data-part='item-indicator'][data-xh-check-mark])`<br>`lines`<br>`not(:last-child)`<br>`orientation=vertical`<br>`xh-check-mark` | `--xh-_tree-indicator` | tree 的 branch、branch-content、branch-control、branch-description、branch-indicator、branch-trigger、item、item-description、item-indicator、tree 部件 --xh-icon-size、block-size、inline-size、inset-inline-start、padding-inline-start 覆盖槽。 |
| `--xh-tree-item-check-fg` | `branch-control`<br>`item` | `color` | `disabled`<br>`error`<br>`highlighted`<br>`hover`<br>`is(:active, [data-pressed])`<br>`is(:focus-visible, [data-highlighted])`<br>`is([aria-selected='true'], [data-selected])`<br>`not([aria-disabled='true'], [data-disabled], [aria-busy='true'], [data-error])`<br>`pressed`<br>`selected`<br>`state=checked`<br>`xh-collection-context=overlay`<br>`xh-collection-context=page`<br>`xh-collection-slot=indicator` | `--xh-fg-brand` | tree 的 branch-control、item 部件 color 覆盖槽。 |
| `--xh-tree-item-checkbox-bg` | `item-indicator` | `background-color` | `xh-check-mark` | `transparent` | tree 的 item-indicator 部件 background-color 覆盖槽。 |
| `--xh-tree-item-checkbox-bg-checked` | `item-indicator` | `background-color`<br>`border-color` | `is([data-xh-check-mark='checked'], [data-xh-check-mark='indeterminate'])`<br>`xh-check-mark=checked`<br>`xh-check-mark=indeterminate` | `--xh-bg-brand` | tree 的 item-indicator 部件 background-color、border-color 覆盖槽。 |
| `--xh-tree-item-checkbox-bg-disabled` | `item-indicator` | `background-color` | `disabled`<br>`xh-check-mark` | `--xh-bg-subtle` | tree 的 item-indicator 部件 background-color 覆盖槽。 |
| `--xh-tree-item-checkbox-border` | `item-indicator` | `border` | `xh-check-mark` | `--xh-border-strong` | tree 的 item-indicator 部件 border 覆盖槽。 |
| `--xh-tree-item-checkbox-border-disabled` | `item-indicator` | `border-color` | `disabled`<br>`xh-check-mark` | `--xh-border-default` | tree 的 item-indicator 部件 border-color 覆盖槽。 |
| `--xh-tree-item-checkbox-border-hover` | `branch-control`<br>`item`<br>`item-indicator` | `border-color` | `@media (hover: hover)`<br>`disabled`<br>`hover`<br>`is([data-scope='tree'][data-part='item'], [data-scope='tree'][data-part='branch-control'])`<br>`not([aria-disabled='true'], [data-disabled])`<br>`not([data-disabled])`<br>`xh-check-mark=unchecked` | `--xh-border-control-hover` | tree 的 branch-control、item、item-indicator 部件 border-color 覆盖槽。 |
| `--xh-tree-item-checkbox-fg` | `item-indicator` | `--xh-check-mark-fg` | `xh-check-mark` | `--xh-fg-on-brand` | tree 的 item-indicator 部件 --xh-check-mark-fg 覆盖槽。 |
| `--xh-tree-item-checkbox-radius` | `item-indicator` | `border-radius` | `xh-check-mark` | `--xh-shape-inset` | tree 的 item-indicator 部件 border-radius 覆盖槽。 |
| `--xh-tree-label-fg` | `label` | `color` | `default` | `--xh-fg-muted` | tree 的 label 部件 color 覆盖槽。 |
| `--xh-tree-label-font-size` | `label` | `font-size` | `default` | `--xh-text-label-size` | tree 的 label 部件 font-size 覆盖槽。 |
| `--xh-tree-label-font-weight` | `label` | `font-weight` | `default` | `--xh-text-label-weight` | tree 的 label 部件 font-weight 覆盖槽。 |
| `--xh-tree-leaf-row-gap` | `branch-content` | `column-gap` | `orientation=horizontal` | `--xh-space-3` | tree 的 branch-content 部件 column-gap 覆盖槽。 |
| `--xh-tree-line-color` | `branch`<br>`branch-content`<br>`branch-control`<br>`item`<br>`tree` | `background`<br>`border-block-end`<br>`border-inline-start` | `last-child`<br>`lines`<br>`not(:last-child)`<br>`orientation=vertical` | `--xh-border-default` | tree 的 branch、branch-content、branch-control、item、tree 部件 background、border-block-end、border-inline-start 覆盖槽。 |
| `--xh-tree-loading-fg` | `loading` | `--xh-placeholder-fg` | `default` | `--xh-fg-muted` | tree 的 loading 部件 --xh-placeholder-fg 覆盖槽。 |
| `--xh-tree-loading-font-size` | `loading` | `--xh-placeholder-font-size` | `default` | `--xh-_tree-font-size` | tree 的 loading 部件 --xh-placeholder-font-size 覆盖槽。 |
| `--xh-tree-loading-gap` | `loading` | `--xh-placeholder-gap` | `default` | `--xh-_tree-row-gap` | tree 的 loading 部件 --xh-placeholder-gap 覆盖槽。 |
| `--xh-tree-loading-px` | `loading` | `--xh-placeholder-px` | `default` | `--xh-_tree-row-px` | tree 的 loading 部件 --xh-placeholder-px 覆盖槽。 |
| `--xh-tree-loading-py` | `loading` | `--xh-placeholder-py` | `default` | `--xh-space-3` | tree 的 loading 部件 --xh-placeholder-py 覆盖槽。 |
| `--xh-tree-max-h` | `tree` | `max-block-size` | `default` | `--xh-viewport-h-lg` | tree 的 tree 部件 max-block-size 覆盖槽。 |
| `--xh-tree-px` | `tree` | `padding-inline` | `default` | `--xh-space-1` | tree 的 tree 部件 padding-inline 覆盖槽。 |
| `--xh-tree-py` | `tree` | `padding-block` | `default` | `--xh-space-1` | tree 的 tree 部件 padding-block 覆盖槽。 |
| `--xh-tree-radius` | `tree` | `border-radius` | `default` | `--xh-shape-surface` | tree 的 tree 部件 border-radius 覆盖槽。 |
| `--xh-tree-row-bg-hover` | `branch-control`<br>`item` | `background-color` | `disabled`<br>`error`<br>`highlighted`<br>`hover`<br>`is(:focus-visible, [data-highlighted])`<br>`is([aria-selected='true'], [data-selected])`<br>`not([aria-disabled='true'], [data-disabled], [aria-busy='true'], [data-error])`<br>`selected`<br>`xh-collection-context=overlay`<br>`xh-collection-context=page` | `--xh-bg-subtle` | tree 的 branch-control、item 部件 background-color 覆盖槽。 |
| `--xh-tree-row-bg-pressed` | `branch-control`<br>`item` | `background-color` | `disabled`<br>`error`<br>`is(:active, [data-pressed])`<br>`is([aria-selected='true'], [data-selected])`<br>`not([aria-disabled='true'], [data-disabled], [aria-busy='true'], [data-error])`<br>`pressed`<br>`selected`<br>`xh-collection-context=overlay`<br>`xh-collection-context=page` | `--xh-bg-subtle-hover` | tree 的 branch-control、item 部件 background-color 覆盖槽。 |
| `--xh-tree-row-fg` | `branch-control`<br>`item` | `color` | `default`<br>`disabled`<br>`error`<br>`highlighted`<br>`hover`<br>`is(:active, [data-pressed])`<br>`is(:focus-visible, [data-highlighted])`<br>`is([aria-selected='true'], [data-selected])`<br>`not([aria-disabled='true'], [data-disabled], [aria-busy='true'], [data-error])`<br>`pressed`<br>`selected`<br>`xh-collection-context=overlay`<br>`xh-collection-context=page` | `--xh-fg-default` | tree 的 branch-control、item 部件 color 覆盖槽。 |
| `--xh-tree-row-fg-selected` | `branch-control`<br>`item` | `color` | `disabled`<br>`error`<br>`highlighted`<br>`hover`<br>`is(:active, [data-pressed])`<br>`is(:focus-visible, [data-highlighted])`<br>`is([aria-selected='true'], [data-selected])`<br>`not([aria-disabled='true'], [data-disabled], [aria-busy='true'], [data-error])`<br>`pressed`<br>`selected`<br>`xh-collection-context=overlay`<br>`xh-collection-context=page` | `--xh-tree-row-fg` | tree 的 branch-control、item 部件 color 覆盖槽。 |
| `--xh-tree-row-font-size` | `branch-control`<br>`item` | `font-size` | `default` | `--xh-_tree-font-size` | tree 的 branch-control、item 部件 font-size 覆盖槽。 |
| `--xh-tree-row-gap` | `branch-control`<br>`branch-description`<br>`item`<br>`item-description` | `gap`<br>`padding-inline-start` | `default`<br>`has(> [data-scope='tree'][data-part='branch-trigger']:first-child)`<br>`has(> [data-scope='tree'][data-part='item-indicator'][data-xh-check-mark])`<br>`orientation=vertical`<br>`xh-check-mark` | `--xh-_tree-row-gap` | tree 的 branch-control、branch-description、item、item-description 部件 gap、padding-inline-start 覆盖槽。 |
| `--xh-tree-row-leading` | `branch-control`<br>`item` | `line-height` | `default` | `--xh-leading-normal` | tree 的 branch-control、item 部件 line-height 覆盖槽。 |
| `--xh-tree-row-loading-opacity` | `branch-control`<br>`item`<br>`tree` | `opacity` | `is([data-scope='tree'][data-part='item'], [data-scope='tree'][data-part='branch-control'])`<br>`loading` | `--xh-state-disabled-opacity` | tree 的 branch-control、item、tree 部件 opacity 覆盖槽。 |
| `--xh-tree-row-px` | `branch`<br>`branch-content`<br>`branch-control`<br>`item`<br>`tree` | `inline-size`<br>`inset-inline-start`<br>`padding-inline`<br>`padding-inline-start` | `default`<br>`lines`<br>`not(:last-child)`<br>`orientation=vertical` | `--xh-_tree-row-px` | tree 的 branch、branch-content、branch-control、item、tree 部件 inline-size、inset-inline-start、padding-inline、padding-inline-start 覆盖槽。 |
| `--xh-tree-row-py` | `branch-control`<br>`item` | `padding-block` | `default` | `--xh-_tree-row-py` | tree 的 branch-control、item 部件 padding-block 覆盖槽。 |
| `--xh-tree-row-radius` | `branch-control`<br>`item` | `border-radius` | `default` | `--xh-shape-inset` | tree 的 branch-control、item 部件 border-radius 覆盖槽。 |
| `--xh-tree-row-selected-font-weight` | `branch-control`<br>`item` | `font-weight` | `disabled`<br>`error`<br>`highlighted`<br>`hover`<br>`is(:active, [data-pressed])`<br>`is(:focus-visible, [data-highlighted])`<br>`is([aria-selected='true'], [data-selected])`<br>`not([aria-disabled='true'], [data-disabled], [aria-busy='true'], [data-error])`<br>`pressed`<br>`selected`<br>`xh-collection-context=overlay`<br>`xh-collection-context=page` | `--xh-font-weight-regular` | tree 的 branch-control、item 部件 font-weight 覆盖槽。 |
| `--xh-tree-tree-gap` | `tree` | `gap` | `default` | `--xh-space-0` | tree 的 tree 部件 gap 覆盖槽。 |
<!-- xh-component-tokens:end -->

### 动效

动效角色：按压 · 状态 · 切换 · 指示与换位 · 披露 · 出现 · 循环（见[动效规范](../design/motion#角色)）。

共享关键帧 `xh-spin` 由 `family/motion.css` 提供，皮肤 `@import` 它，单独引入仍成立；`-webkit-mask-size` · `background-color` · `border-color` · `box-shadow` · `clip-path` · `color` · `mask-size` · `opacity` · `rotate` · `text-decoration-color` · `translate` 走 `transition` 过渡。时长与缓动读[动效令牌](../guide/motion)，改令牌即改全局节奏。

`prefers-reduced-motion: reduce` 下本组件另有降级规则。

### 响应式

皮肤另按输入能力分档：`hover: hover`：同一份皮肤在触屏与带指针的设备上不一样，与视口宽度无关。

### RTL

皮肤用逻辑属性排布（`inline-start` 一族），`dir="rtl"` 下自动镜像；只认物理方向的量乘 `--xh-direction-sign` 换向，按就近的 `dir` 走。
