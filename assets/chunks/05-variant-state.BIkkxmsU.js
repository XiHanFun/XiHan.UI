var e=`// 形态与状态 | variant 设置输入框外观，invalid 标记无效输入
import type { ReactNode } from "react";
import { XhComboboxRoot } from "@xihan-ui/react";

const variants = ["outline", "subtle", "ghost"] as const;

const fruits = [
  { value: "apple", label: "苹果" },
  { value: "banana", label: "香蕉" },
  { value: "cherry", label: "樱桃" },
];

export default function Demo(): ReactNode {
  return (
    <div style={{ display: "grid", gap: "var(--xh-space-6)", justifyItems: "start" }}>
      <div style={{ display: "grid", gap: "var(--xh-space-4)", justifyItems: "start" }}>
        {variants.map(v => (
          <XhComboboxRoot
            key={v}
            variant={v}
            collection={fruits}
            clearable
            label={v}
            openOnClick
            placeholder="选择水果"
            style={{ width: "240px" }}
          />
        ))}
      </div>
      <XhComboboxRoot
        collection={fruits}
        invalid
        label="invalid"
        openOnClick
        placeholder="选择水果"
        style={{ width: "240px" }}
      />
    </div>
  );
}
`;export{e as default};