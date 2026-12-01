var e=`// 上限与清空 | maxVisible 限制每个位置同时显示几条，最新的那一条一定留下，超出时移除其余里最旧的；dismissAll 直接清空队列，被移出的卡片由替身在原处淡出
import type { ReactNode } from "react";
import {
  XhButton,
  XhNotificationGroup,
  XhNotificationItem,
  XhNotificationItemCloseTrigger,
  XhNotificationItemContent,
  XhNotificationItemDescription,
  XhNotificationItemIndicator,
  XhNotificationItemTitle,
  XhNotificationRoot,
} from "@xihan-ui/react";
import { useRef } from "react";

const itemTranslations = { close: "关闭" };

export default function Demo(): ReactNode {
  const seq = useRef(0);

  function nextTitle(): string {
    seq.current += 1;
    return \`第 \${seq.current} 条通知\`;
  }

  return (
    <XhNotificationRoot maxVisible={3} gap={12} duration={20000}>
      {({ create, dismiss, dismissAll, count }) => (
        <>
          <XhButton
            variant="solid"
            onClick={() => create({ title: nextTitle(), description: "连按几下看最旧的被挤掉" })}
          >
            连着弹
          </XhButton>
          <XhButton variant="ghost" onClick={() => dismissAll()}>全部清空</XhButton>
          <span data-demo-output>{\`队列：\${count} 条（上限 3）\`}</span>

          <XhNotificationGroup>
            {({ item }) => (
              <XhNotificationItem
                id={item.id}
                title={item.title}
                description={item.description}
                tone={item.tone}
                loading={item.loading}
                duration={item.duration}
                closable={item.closable}
                translations={itemTranslations}
                onStatusChange={({ id, status }) => {
                  if (status === "unmounted") {
                    dismiss(id);
                  }
                }}
              >
                <XhNotificationItemIndicator />
                <XhNotificationItemContent>
                  <XhNotificationItemTitle />
                  <XhNotificationItemDescription />
                </XhNotificationItemContent>
                <XhNotificationItemCloseTrigger />
              </XhNotificationItem>
            )}
          </XhNotificationGroup>
        </>
      )}
    </XhNotificationRoot>
  );
}
`;export{e as default};