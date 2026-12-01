var e=`// 外部触发的输入会话 | 输入部件平时收起，按添加后才显示并聚焦；输入时提供候选，点选经根插槽的 addValue 落下标签，到 atMax 时添加按钮转为禁用，失焦按 blur-behavior 收尾
import type { ReactNode } from "react";
import { PlusIcon } from "@xihan-ui/icons";
import {
  XhButton,
  XhIcon,
  XhTagsInputControl,
  XhTagsInputInput,
  XhTagsInputItem,
  XhTagsInputItemDeleteTrigger,
  XhTagsInputItemPreview,
  XhTagsInputItemText,
  XhTagsInputLabel,
  XhTagsInputRoot,
} from "@xihan-ui/react";
import { useEffect, useRef, useState } from "react";

const domains = ["@qq.com", "@163.com", "@gmail.com"];

// 候选：拿已经打出来的前缀拼几个完整地址
function options(text: string): string[] {
  const prefix = text.split("@")[0] ?? "";
  return prefix ? domains.map(domain => prefix + domain) : [];
}

export default function Demo(): ReactNode {
  const [mails, setMails] = useState<string[]>(["hi@xihan.dev"]);
  const [typing, setTyping] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  // 输入框由外部按钮开合，露面后焦点要自己送进去
  useEffect(() => {
    if (typing) {
      input.current?.focus();
    }
  }, [typing]);

  return (
    <XhTagsInputRoot
      value={mails}
      onValueChange={details => setMails(details.value)}
      maxTags={4}
      blurBehavior="add"
      placeholder="打前缀选后缀"
    >
      {({ value, inputValue, addValue, setInputValue, atMax }) => (
        <>
          <XhTagsInputLabel>通知邮箱（最多 4 个）</XhTagsInputLabel>
          <XhTagsInputControl>
            {value.map(t => (
              <XhTagsInputItem key={t} value={t}>
                <XhTagsInputItemPreview>
                  <XhTagsInputItemText>{t}</XhTagsInputItemText>
                  <XhTagsInputItemDeleteTrigger />
                </XhTagsInputItemPreview>
              </XhTagsInputItem>
            ))}
            {typing
              ? <XhTagsInputInput ref={input} onBlur={() => setTyping(false)} />
              : (
                  <XhButton
                    size="sm"
                    variant="outline"
                    disabled={atMax}
                    onClick={() => setTyping(true)}
                  >
                    <XhIcon icon={PlusIcon} />
                    添加
                  </XhButton>
                )}
          </XhTagsInputControl>

          {/* 候选面板是作者自己的节点：按下不放焦点，点完把框里的半截文本清掉 */}
          {typing && options(inputValue).length > 0 && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
              {options(inputValue).map(opt => (
                <XhButton
                  key={opt}
                  size="sm"
                  variant="outline"
                  onMouseDown={event => event.preventDefault()}
                  onClick={() => {
                    addValue(opt);
                    setInputValue("");
                  }}
                >
                  {opt}
                </XhButton>
              ))}
            </div>
          )}
        </>
      )}
    </XhTagsInputRoot>
  );
}
`;export{e as default};