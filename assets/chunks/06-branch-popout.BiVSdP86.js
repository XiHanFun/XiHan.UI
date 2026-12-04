var e=`// 侧向弹出 | 子级贴着开关侧向弹出，悬停即开，适合面板里还要往下分好几层的顶栏
import type { ReactNode } from "react";
import { XhNavigationMenuRoot } from "@xihan-ui/react";

const entries = [
  {
    value: "products",
    label: "产品",
    children: [
      { value: "overview", label: "产品概览", href: "#/products" },
      {
        value: "adapters",
        label: "框架适配器",
        children: [
          { value: "vue", label: "Vue", href: "#/products/vue" },
          { value: "react", label: "React", href: "#/products/react" },
          { value: "wc", label: "Web Components", href: "#/products/wc" },
          {
            value: "kits",
            label: "配套集成",
            children: [
              { value: "router", label: "路由集成", href: "#/products/router" },
              { value: "form", label: "表单集成", href: "#/products/form" },
            ],
          },
        ],
      },
      {
        value: "tools",
        label: "开发工具",
        children: [
          { value: "cli", label: "命令行", href: "#/products/cli" },
          { value: "figma", label: "设计插件", href: "#/products/figma" },
        ],
      },
    ],
  },
  {
    value: "docs",
    label: "文档",
    children: [
      { value: "guide", label: "上手指南", href: "#/docs/guide" },
      { value: "components", label: "组件文档", href: "#/docs/components" },
    ],
  },
];

export default function Demo(): ReactNode {
  return (
    <div style={{ inlineSize: "min(640px, 100%)", paddingBlockEnd: "200px" }}>
      <XhNavigationMenuRoot collection={entries} branchPopout />
    </div>
  );
}
`;export{e as default};