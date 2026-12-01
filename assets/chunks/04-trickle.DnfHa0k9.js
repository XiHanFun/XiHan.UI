var e=`// 关闭爬升 | trickle 为 false 时进度条停在起步值 startValue 不动，向前推进全部由宿主收尾
import type { ReactNode } from "react";
import {
  XhButton,
  XhLoadingBarRange,
  XhLoadingBarRoot,
  XhLoadingBarTrack,
} from "@xihan-ui/react";
import { useState } from "react";

export default function Demo(): ReactNode {
  const [loading, setLoading] = useState(false);

  return (
    <>
      <XhLoadingBarRoot loading={loading} trickle={false} startValue={30} height={6}>
        <XhLoadingBarTrack>
          <XhLoadingBarRange />
        </XhLoadingBarTrack>
      </XhLoadingBarRoot>

      <XhButton variant="solid" onClick={() => setLoading(true)}>开始加载</XhButton>
      <XhButton variant="outline" onClick={() => setLoading(false)}>结束加载</XhButton>
      <span>开始后停在 30%，按「结束加载」才冲到 100 并淡出</span>
    </>
  );
}
`;export{e as default};