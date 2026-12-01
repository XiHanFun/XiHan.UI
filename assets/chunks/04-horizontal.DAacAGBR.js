var e=`// 横向列表 | orientation="horizontal" 把主轴换为行内轴：位移改写进行首侧，条目宽度由作者编写，gap 由内核直接计入位移
import type { CSSProperties, ReactNode } from "react";
import {
  XhVirtualizerContent,
  XhVirtualizerItem,
  XhVirtualizerRoot,
  XhVirtualizerViewport,
} from "@xihan-ui/react";

const cardStyle: CSSProperties = {
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  inlineSize: "120px",
  blockSize: "68px",
  border: "var(--xh-stroke-thin) solid var(--xh-border-subtle)",
  borderRadius: "var(--xh-shape-surface)",
};

export default function Demo(): ReactNode {
  return (
    <XhVirtualizerRoot
      count={500}
      estimateSize={120}
      gap={8}
      orientation="horizontal"
      style={{ blockSize: "96px", inlineSize: "100%", maxInlineSize: "420px" }}
    >
      {({ virtualItems }) => (
        <XhVirtualizerViewport>
          <XhVirtualizerContent>
            {virtualItems.map(item => (
              <XhVirtualizerItem key={item.key} value={item.index} style={cardStyle}>
                {\`第 \${item.index + 1} 张\`}
              </XhVirtualizerItem>
            ))}
          </XhVirtualizerContent>
        </XhVirtualizerViewport>
      )}
    </XhVirtualizerRoot>
  );
}
`;export{e as default};