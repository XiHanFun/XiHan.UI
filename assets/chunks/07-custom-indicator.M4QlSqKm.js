var e=`// 自定义圆点 | 圆点里放了图标就直接显示图标，不垫圆底；颜色随这一条的语气，大小随 size 换档
import type { ReactNode } from "react";
import { PackageIcon, ReceiptIcon, TruckIcon } from "@xihan-ui/icons";
import {
  XhIcon,
  XhTimelineConnector,
  XhTimelineContent,
  XhTimelineDescription,
  XhTimelineIndicator,
  XhTimelineItem,
  XhTimelineRoot,
  XhTimelineTime,
  XhTimelineTitle,
} from "@xihan-ui/react";

const events = [
  { tone: "success", icon: ReceiptIcon, time: "09-26 10:02", title: "已下单", description: "订单号 A-20931" },
  { tone: "success", icon: PackageIcon, time: "09-26 16:40", title: "已出库", description: "上海仓 · 2 件" },
  { tone: "info", icon: TruckIcon, time: "09-27 08:15", title: "运输中", description: "预计明天送达" },
] as const;

export default function Demo(): ReactNode {
  return (
    <XhTimelineRoot style={{ maxInlineSize: "360px" }}>
      {events.map(e => (
        <XhTimelineItem key={e.title} tone={e.tone}>
          <XhTimelineIndicator><XhIcon icon={e.icon} /></XhTimelineIndicator>
          <XhTimelineConnector />
          <XhTimelineContent>
            <XhTimelineTime>{e.time}</XhTimelineTime>
            <XhTimelineTitle>{e.title}</XhTimelineTitle>
            <XhTimelineDescription>{e.description}</XhTimelineDescription>
          </XhTimelineContent>
        </XhTimelineItem>
      ))}
    </XhTimelineRoot>
  );
}
`;export{e as default};