var e=`// 拖拽调整行位 | 整行都是拖动源，鼠标或笔按住拖到目标位置松手；触屏要按住行首的把手才能拖动，代价是该小块区域不再随表格滚动；也可以 Tab 进表体后按 Alt + 上下键移动。库只报告新行序，写回归使用者
import type { TableRowMoveDetails } from "@xihan-ui/headless";
import type { CSSProperties, ReactNode } from "react";
import {
  XhTableBody,
  XhTableCaption,
  XhTableCell,
  XhTableColumnHeader,
  XhTableColumnLabel,
  XhTableHeader,
  XhTableRoot,
  XhTableRow,
  XhTableRowDragTrigger,
} from "@xihan-ui/react";
import { useMemo, useState } from "react";

const columns = [
  { id: "step", label: "序号", width: "4rem" },
  { id: "name", label: "环节", width: "10rem" },
  { id: "owner", label: "负责人" },
];

const initial = [
  { id: "s1", name: "需求评审", owner: "赵一" },
  { id: "s2", name: "方案设计", owner: "钱二" },
  { id: "s3", name: "开发实现", owner: "孙三" },
  { id: "s4", name: "测试验收", owner: "李四" },
  { id: "s5", name: "发布上线", owner: "周五" },
];

// 表头没有把手，补一块同宽的空位，列标题才和下面的格子对得上
const spacerStyle: CSSProperties = {
  flex: "none",
  inlineSize: "var(--xh-table-row-drag-size, var(--xh-control-indicator-size))",
};

export default function Demo(): ReactNode {
  const [steps, setSteps] = useState(initial);

  // 行序的主人是这份数组，跟着它走
  const rows = useMemo(() => steps.map(s => ({ id: s.id })), [steps]);

  // details.ids 是已经重排好的整份行序，照它取一遍就是新数组。
  // 平表没有层级，details.parent 恒为 null、index 就是搬完之后的第几行
  function onRowMove(details: TableRowMoveDetails): void {
    setSteps((prev) => {
      const byId = new Map(prev.map(s => [s.id, s]));
      return details.ids.flatMap(id => byId.get(id) ?? []);
    });
  }

  return (
    <div style={{ width: "100%", maxWidth: "560px", display: "grid", gap: "12px" }}>
      <XhTableRoot columns={columns} rows={rows} rowReorderable onRowMove={onRowMove}>
        <XhTableCaption>
          鼠标按住任意一行拖动换位，手机上按住行首的抓手拖；也可以 Tab 进表体，用 Alt + 上下键挪
        </XhTableCaption>
        <XhTableHeader>
          <XhTableRow>
            <span aria-hidden="true" style={spacerStyle} />
            <XhTableColumnHeader value="step"><XhTableColumnLabel>序号</XhTableColumnLabel></XhTableColumnHeader>
            <XhTableColumnHeader value="name"><XhTableColumnLabel>环节</XhTableColumnLabel></XhTableColumnHeader>
            <XhTableColumnHeader value="owner"><XhTableColumnLabel>负责人</XhTableColumnLabel></XhTableColumnHeader>
          </XhTableRow>
        </XhTableHeader>
        <XhTableBody>
          {steps.map((s, i) => (
            <XhTableRow key={s.id} value={s.id}>
              {/* 把手排在所有格子之前；它对读屏隐藏也不占 Tab 位，键盘换位走表体上的 Alt + 上下键 */}
              <XhTableRowDragTrigger />
              <XhTableCell value="step">{i + 1}</XhTableCell>
              <XhTableCell value="name">{s.name}</XhTableCell>
              <XhTableCell value="owner">{s.owner}</XhTableCell>
            </XhTableRow>
          ))}
        </XhTableBody>
      </XhTableRoot>
      <span data-demo-output>{\`当前顺序：\${steps.map(s => s.name).join(" → ")}\`}</span>
    </div>
  );
}
`;export{e as default};