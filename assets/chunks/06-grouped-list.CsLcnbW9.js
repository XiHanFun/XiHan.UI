var e=`// 列表分组 | 条目写 group，本侧可见的条目按它摆进同名分组；组名写在分组全选格里，点一下勾中或取消整组，焦点在条目上时 Ctrl+Shift+A 同理
import type { TransferItem } from "@xihan-ui/headless";
import type { ReactNode } from "react";
import {
  XhTransferGroup,
  XhTransferGroupLabel,
  XhTransferGroupSelectAllTrigger,
  XhTransferItem,
  XhTransferItemCheckbox,
  XhTransferItemText,
  XhTransferList,
  XhTransferPanelCount,
  XhTransferPanelHeader,
  XhTransferPanelTitle,
  XhTransferRoot,
  XhTransferSearch,
  XhTransferSourcePanel,
  XhTransferTargetPanel,
  XhTransferToSourceTrigger,
  XhTransferToTargetTrigger,
} from "@xihan-ui/react";
import { useState } from "react";

const groups = [
  { key: "read", label: "读取" },
  { key: "write", label: "写入" },
  { key: "admin", label: "管理" },
];

const permissions = [
  { value: "list", label: "查看列表", group: "read" },
  { value: "detail", label: "查看详情", group: "read" },
  { value: "export", label: "导出数据", group: "read" },
  { value: "create", label: "新建", group: "write" },
  { value: "update", label: "编辑", group: "write" },
  { value: "remove", label: "删除", group: "write" },
  { value: "grant", label: "授权", group: "admin" },
  { value: "audit", label: "审计", group: "admin" },
];

// 面板插槽给的是本侧看得见的条目，条目自己带着 group
function inGroup(list: readonly TransferItem[], group: string): TransferItem[] {
  return list.filter(item => item.group === group);
}

export default function Demo(): ReactNode {
  const [value, setValue] = useState<string[]>(["list"]);

  return (
    <div style={{ inlineSize: "100%", maxInlineSize: "520px" }}>
      <XhTransferRoot
        value={value}
        collection={permissions}
        searchable
        onValueChange={details => setValue(details.value)}
      >
        <XhTransferSourcePanel>
          {({ items }) => (
            <>
              <XhTransferPanelHeader>
                <XhTransferPanelTitle>可授予</XhTransferPanelTitle>
                <XhTransferPanelCount />
              </XhTransferPanelHeader>
              <XhTransferSearch placeholder="搜索" />
              <XhTransferList>
                {groups.map(g => (
                  <XhTransferGroup key={g.key} value={g.key}>
                    <XhTransferGroupSelectAllTrigger>
                      <XhTransferGroupLabel>{g.label}</XhTransferGroupLabel>
                    </XhTransferGroupSelectAllTrigger>
                    {inGroup(items, g.key).map(item => (
                      <XhTransferItem key={item.value} value={item.value}>
                        <XhTransferItemCheckbox />
                        <XhTransferItemText>{item.label}</XhTransferItemText>
                      </XhTransferItem>
                    ))}
                  </XhTransferGroup>
                ))}
              </XhTransferList>
            </>
          )}
        </XhTransferSourcePanel>

        <XhTransferToTargetTrigger />
        <XhTransferToSourceTrigger />

        <XhTransferTargetPanel>
          {({ items }) => (
            <>
              <XhTransferPanelHeader>
                <XhTransferPanelTitle>已授予</XhTransferPanelTitle>
                <XhTransferPanelCount />
              </XhTransferPanelHeader>
              <XhTransferSearch placeholder="搜索" />
              <XhTransferList>
                {groups.map(g => (
                  <XhTransferGroup key={g.key} value={g.key}>
                    <XhTransferGroupSelectAllTrigger>
                      <XhTransferGroupLabel>{g.label}</XhTransferGroupLabel>
                    </XhTransferGroupSelectAllTrigger>
                    {inGroup(items, g.key).map(item => (
                      <XhTransferItem key={item.value} value={item.value}>
                        <XhTransferItemCheckbox />
                        <XhTransferItemText>{item.label}</XhTransferItemText>
                      </XhTransferItem>
                    ))}
                  </XhTransferGroup>
                ))}
              </XhTransferList>
            </>
          )}
        </XhTransferTargetPanel>
      </XhTransferRoot>
    </div>
  );
}
`;export{e as default};