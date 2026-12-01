var e=`// 基础用法 | 不写部件时按 collection 铺开整套结构：带 children 的节点渲染为 branch、其余渲染为 item，文本与禁用都查询数据；label 提供标题，clearable 带上清空按钮（手写部件不使用它），产出的 DOM 与手写全套部件完全一致；Web Components 只写一个空的 root
import type { ReactNode } from "react";
import { XhTreeSelectRoot } from "@xihan-ui/react";
import { useState } from "react";

const files = [
  {
    value: "docs",
    label: "docs",
    children: [
      { value: "guide", label: "guide.md" },
      { value: "api", label: "api.md", disabled: true },
    ],
  },
  {
    value: "assets",
    label: "assets",
    children: [{ value: "logo", label: "logo.svg" }],
  },
  { value: "readme", label: "README.md" },
];

export default function Demo(): ReactNode {
  const [doc, setDoc] = useState<string[]>(["guide"]);

  return (
    <>
      <XhTreeSelectRoot
        value={doc}
        onValueChange={details => setDoc(details.value)}
        collection={files}
        defaultExpandedValue={["docs"]}
        translations={{ clearTrigger: "清空所选" }}
        label="文档"
        placeholder="选一个文件"
        clearable
      />
      <p data-demo-output>{\`已选：\${doc.length ? doc.join("、") : "（无）"}\`}</p>
    </>
  );
}
`;export{e as default};