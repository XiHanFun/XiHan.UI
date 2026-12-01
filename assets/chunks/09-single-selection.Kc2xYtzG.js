var e=`// 单选 | selectionMode 设为 single：选中集合最多一个元素，再次点击已选中的行即清空，焦点行按空格同理
import type { ReactNode } from "react";
import {
  XhTableBody,
  XhTableCell,
  XhTableColumnHeader,
  XhTableColumnLabel,
  XhTableHeader,
  XhTableRoot,
  XhTableRow,
  XhTableRowSelectTrigger,
} from "@xihan-ui/react";
import { useState } from "react";

const columns = [
  { id: "plan", label: "套餐", width: "8rem" },
  { id: "price", label: "价格" },
];

const plans = [
  { id: "p1", plan: "入门版", price: "¥ 0 / 月" },
  { id: "p2", plan: "团队版", price: "¥ 99 / 月" },
  { id: "p3", plan: "企业版", price: "¥ 399 / 月" },
];

const rows = plans.map(p => ({ id: p.id }));

export default function Demo(): ReactNode {
  const [selection, setSelection] = useState<string[]>(["p2"]);

  return (
    <div style={{ width: "100%", maxWidth: "480px", display: "grid", gap: "12px" }}>
      <XhTableRoot
        selection={selection}
        columns={columns}
        prefixColumns={["select"]}
        rows={rows}
        selectionMode="single"
        onSelectionChange={details => setSelection(Array.isArray(details.value) ? details.value : [])}
      >
        <XhTableHeader>
          <XhTableRow>
            {/* 前缀列的列 id 由库定，两侧带下划线，与作者自己的列 id 分得开 */}
            {/* 单选下全选把手不生效，表头那一格空着即可 */}
            <XhTableColumnHeader value="__select__" />
            <XhTableColumnHeader value="plan"><XhTableColumnLabel>套餐</XhTableColumnLabel></XhTableColumnHeader>
            <XhTableColumnHeader value="price"><XhTableColumnLabel>价格</XhTableColumnLabel></XhTableColumnHeader>
          </XhTableRow>
        </XhTableHeader>
        <XhTableBody>
          {plans.map(p => (
            <XhTableRow key={p.id} value={p.id}>
              <XhTableCell value="__select__">
                <XhTableRowSelectTrigger />
              </XhTableCell>
              <XhTableCell value="plan">{p.plan}</XhTableCell>
              <XhTableCell value="price">{p.price}</XhTableCell>
            </XhTableRow>
          ))}
        </XhTableBody>
      </XhTableRoot>
      <span data-demo-output>{\`已选：\${selection.length ? selection.join("、") : "（无）"}\`}</span>
    </div>
  );
}
`;export{e as default};