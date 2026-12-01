var e=`// 基础用法 | 不传 open 即为非受控；Escape 关闭、Tab 在面板内循环，展开期间页面不可滚动
import type { ReactNode } from "react";
import {
  XhButton,
  XhDrawerCloseTrigger,
  XhDrawerContent,
  XhDrawerDescription,
  XhDrawerRoot,
  XhDrawerTitle,
  XhDrawerTrigger,
} from "@xihan-ui/react";

export default function Demo(): ReactNode {
  return (
    <XhDrawerRoot translations={{ close: "关闭" }}>
      {({ setOpen }) => (
        <>
          <XhDrawerTrigger>打开抽屉</XhDrawerTrigger>
          <XhDrawerContent>
            <XhDrawerTitle>筛选条件</XhDrawerTitle>
            <XhDrawerDescription>
              面板贴住右边，这是 placement 的默认值。
            </XhDrawerDescription>
            <XhButton variant="solid" onClick={() => setOpen(false)}>应用并关闭</XhButton>
            <XhDrawerCloseTrigger />
          </XhDrawerContent>
        </>
      )}
    </XhDrawerRoot>
  );
}
`;export{e as default};