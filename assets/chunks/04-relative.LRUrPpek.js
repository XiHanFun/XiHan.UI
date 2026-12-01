var e=`// 相对时间 | 一分钟以内是「现在」，其余按分、时、天取整，过去说「几分钟前」、将来说「几分钟后」，离现在三十天及以上退回绝对日期；用词由 Intl 按 locale 给出，未提供时跟随浏览器语言
import type { CSSProperties, ReactNode } from "react";
import { XhTimestamp } from "@xihan-ui/react";
import { Fragment } from "react";

// 参照时刻给定后产出完全确定，不给则取当前时刻
const now = "2026-08-11T12:00:00";

const moments = [
  "2026-08-11T11:59:40",
  "2026-08-11T11:30:00",
  "2026-08-11T09:00:00",
  "2026-08-09T12:00:00",
  // 将来的时刻
  "2026-08-11T12:30:00",
  // 超过三十天，没有档位可用，改报绝对日期
  "2026-01-01T00:00:00",
];

const grid: CSSProperties = {
  display: "grid",
  gridTemplateColumns: "auto auto",
  gap: "8px 24px",
  justifyContent: "start",
};

export default function Demo(): ReactNode {
  return (
    <div style={grid}>
      {moments.map(moment => (
        <Fragment key={moment}>
          <XhTimestamp value={moment} display="relative" now={now} locale="en-US" />
          <XhTimestamp value={moment} display="relative" now={now} locale="zh-CN" />
        </Fragment>
      ))}
    </div>
  );
}
`;export{e as default};