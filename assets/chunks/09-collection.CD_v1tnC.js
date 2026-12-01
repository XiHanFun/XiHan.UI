var e=`// 数据写法 | 只给 collection、不写结构时按标准结构铺：一组一格，dt 标签与 dd 取值照数据成对，span 让一格横跨几列
import type { DescriptionsNode } from "@xihan-ui/headless";
import type { ReactNode } from "react";
import { XhDescriptionsRoot } from "@xihan-ui/react";

const order: DescriptionsNode[] = [
  { label: "订单号", content: "XH-20260810-0042" },
  { label: "下单时间", content: "2026-08-10 09:31" },
  { label: "支付方式", content: "余额支付" },
  { label: "商品件数", content: 3 },
  { label: "收货地址", content: "浙江省杭州市余杭区文一西路 969 号", span: 2 },
];

export default function Demo(): ReactNode {
  return <XhDescriptionsRoot collection={order} columns={2} style={{ maxInlineSize: 560 }} />;
}
`;export{e as default};