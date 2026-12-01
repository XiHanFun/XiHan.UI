var e=`// 受控 | 传入 expandedValue / selection 后由宿主决定，组件只发事件不落内部值，宿主写回后才变化；这里分支的选中意图不写回，选中集合里只有叶子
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
        {\`展开：\${expanded.length ? expanded.join("、") : "（无）"} · 选中：\${
          selected.length ? selected.join("、") : "（无）"
        }\`}
      </span>
    </div>
  );
}
`;export{e as default};