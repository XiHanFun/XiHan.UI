var e=`// 后台壳 | 布局四段、侧栏导航、面包屑、页头、工具条、通知角标与账户菜单同框；间距、圆角、颜色一律取令牌
import type { MenuNode, SideNavNode } from "@xihan-ui/headless";
import type { CSSProperties, ReactNode } from "react";
import { HomeIcon, ShoppingCartIcon, UsersIcon } from "@xihan-ui/icons";
import {
  XhAvatarFallback,
  XhAvatarImage,
  XhAvatarRoot,
  XhBadge,
  XhBreadcrumbItem,
  XhBreadcrumbLink,
  XhBreadcrumbList,
  XhBreadcrumbRoot,
  XhBreadcrumbSeparator,
  XhButton,
  XhCardContent,
  XhCardHeader,
  XhCardRoot,
  XhCardTitle,
  XhIcon,
  XhLayoutContent,
  XhLayoutFooter,
  XhLayoutHeader,
  XhLayoutRoot,
  XhLayoutSider,
  XhLayoutSiderTrigger,
  XhMenuRoot,
  XhPageHeaderExtra,
  XhPageHeaderRoot,
  XhPageHeaderTitle,
  XhSeparator,
  XhSideNavBranch,
  XhSideNavBranchContent,
  XhSideNavBranchIndicator,
  XhSideNavBranchText,
  XhSideNavBranchTrigger,
  XhSideNavItem,
  XhSideNavLink,
  XhSideNavLinkText,
  XhSideNavList,
  XhSideNavRoot,
  XhSideNavTooltip,
  XhStatisticLabel,
  XhStatisticRoot,
  XhStatisticValue,
  XhTagLabel,
  XhTagRoot,
  XhToolbarItem,
  XhToolbarRoot,
  XhToolbarSeparator,
  XhTooltipArrow,
  XhTooltipContent,
  XhTooltipPositioner,
  XhTooltipRoot,
  XhTooltipTrigger,
} from "@xihan-ui/react";
import { useState } from "react";

const nav: SideNavNode[] = [
  { value: "dashboard", label: "工作台", href: "#/dashboard" },
  {
    value: "order",
    label: "订单",
    children: [
      { value: "order-list", label: "订单列表", href: "#/order/list" },
      { value: "order-refund", label: "退款处理", href: "#/order/refund" },
    ],
  },
  {
    value: "user",
    label: "用户",
    children: [
      { value: "user-list", label: "用户列表", href: "#/user/list" },
      { value: "user-role", label: "角色权限", href: "#/user/role" },
    ],
  },
];

const account: MenuNode[] = [
  { value: "profile", label: "个人资料" },
  { value: "preference", label: "偏好设置" },
  { value: "signout", label: "退出登录", separatorBefore: true },
];

const branches = nav.filter(node => node.children);

const icons = {
  dashboard: HomeIcon,
  order: ShoppingCartIcon,
  user: UsersIcon,
} as const;

const shellStyle: CSSProperties = {
  blockSize: "460px",
  inlineSize: "100%",
  borderRadius: "var(--xh-radius-lg)",
  overflow: "hidden",
};

const barStyle: CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: "var(--xh-space-3)",
};

const brandStyle: CSSProperties = {
  fontSize: "var(--xh-font-size-lg)",
  fontWeight: "var(--xh-font-weight-semibold)",
};

// 头部右半区推到行尾，中间那段留白由它撑开
const headerEndStyle: CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: "var(--xh-space-3)",
  marginInlineStart: "auto",
  blockSize: "var(--xh-control-h-md)",
};

const contentStyle: CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: "var(--xh-space-4)",
  padding: "var(--xh-space-5)",
  overflow: "auto",
};

const cardsStyle: CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
  gap: "var(--xh-space-4)",
};

export default function Demo(): ReactNode {
  const [current, setCurrent] = useState<string | null>("order-list");
  const [lastCommand, setLastCommand] = useState("（无）");
  // 布局只管侧栏宽度，导航收不收成图标栏看它自己的 collapsed：两边绑同一个值
  const [collapsed, setCollapsed] = useState(false);

  return (
    <>
      <XhLayoutRoot
        split
        siderCollapsed={collapsed}
        onSiderCollapsedChange={details => setCollapsed(details.collapsed)}
        style={shellStyle}
      >
        <XhLayoutHeader style={barStyle}>
          <XhLayoutSiderTrigger>菜单</XhLayoutSiderTrigger>
          <strong style={brandStyle}>曦寒控制台</strong>

          <div style={headerEndStyle}>
            <XhTooltipRoot>
              <XhTooltipTrigger>帮助</XhTooltipTrigger>
              <XhTooltipPositioner>
                <XhTooltipContent>
                  这一屏的每件东西都是库里的组件
                  <XhTooltipArrow />
                </XhTooltipContent>
              </XhTooltipPositioner>
            </XhTooltipRoot>

            <XhBadge count={3} tone="danger" label="3 条未读通知">
              <XhButton variant="outline" size="sm">通知</XhButton>
            </XhBadge>

            <XhSeparator orientation="vertical" />

            {/* 触发器是作者写的内容，菜单只接管展开与键盘 */}
            <XhMenuRoot
              collection={account}
              trigger={(
                <XhAvatarRoot src="/images/demo-avatar.svg" alt="曦寒">
                  <XhAvatarImage />
                  <XhAvatarFallback>曦</XhAvatarFallback>
                </XhAvatarRoot>
              )}
              onItemSelect={details => setLastCommand(\`账户 · \${details.value}\`)}
            />
          </div>
        </XhLayoutHeader>

        <XhLayoutSider>
          <XhSideNavRoot
            value={current}
            collection={nav}
            collapsed={collapsed}
            defaultExpandedValue={["order"]}
            onValueChange={details => setCurrent(details.value)}
          >
            <XhSideNavList>
              <XhSideNavItem>
                <XhSideNavLink value="dashboard">
                  <XhIcon icon={icons.dashboard} aria-hidden="true" />
                  <XhSideNavLinkText>工作台</XhSideNavLinkText>
                </XhSideNavLink>
              </XhSideNavItem>
              {branches.map(branch => (
                <XhSideNavBranch key={branch.value} value={branch.value}>
                  <XhSideNavBranchTrigger>
                    <XhIcon icon={icons[branch.value as keyof typeof icons]} aria-hidden="true" />
                    <XhSideNavBranchText>{branch.label}</XhSideNavBranchText>
                    <XhSideNavBranchIndicator />
                  </XhSideNavBranchTrigger>
                  <XhSideNavBranchContent>
                    {branch.children?.map(leaf => (
                      <XhSideNavItem key={leaf.value}>
                        <XhSideNavLink value={leaf.value}>
                          <XhSideNavLinkText>{leaf.label}</XhSideNavLinkText>
                        </XhSideNavLink>
                      </XhSideNavItem>
                    ))}
                  </XhSideNavBranchContent>
                </XhSideNavBranch>
              ))}
            </XhSideNavList>
            <XhSideNavTooltip />
          </XhSideNavRoot>
        </XhLayoutSider>

        <XhLayoutContent style={contentStyle}>
          <XhBreadcrumbRoot>
            <XhBreadcrumbList>
              <XhBreadcrumbItem>
                <XhBreadcrumbLink href="#/dashboard">工作台</XhBreadcrumbLink>
              </XhBreadcrumbItem>
              <XhBreadcrumbSeparator>/</XhBreadcrumbSeparator>
              <XhBreadcrumbItem>
                <XhBreadcrumbLink href="#/order">订单</XhBreadcrumbLink>
              </XhBreadcrumbItem>
              <XhBreadcrumbSeparator>/</XhBreadcrumbSeparator>
              <XhBreadcrumbItem>
                <XhBreadcrumbLink href="#/order/list" current>订单列表</XhBreadcrumbLink>
              </XhBreadcrumbItem>
            </XhBreadcrumbList>
          </XhBreadcrumbRoot>

          <XhPageHeaderRoot>
            <XhPageHeaderTitle>订单列表</XhPageHeaderTitle>
            <XhPageHeaderExtra>
              <XhButton variant="ghost" size="sm">导出</XhButton>
              <XhButton variant="solid" size="sm">新建订单</XhButton>
            </XhPageHeaderExtra>
          </XhPageHeaderRoot>

          <XhToolbarRoot>
            <XhToolbarItem value="today" onClick={() => setLastCommand("今日")}>
              今日
            </XhToolbarItem>
            <XhToolbarItem value="week" onClick={() => setLastCommand("本周")}>
              本周
            </XhToolbarItem>
            <XhToolbarSeparator />
            <XhToolbarItem value="refresh" onClick={() => setLastCommand("刷新")}>
              刷新
            </XhToolbarItem>
          </XhToolbarRoot>

          <div style={cardsStyle}>
            <XhCardRoot variant="subtle">
              <XhCardHeader>
                <XhCardTitle>待发货</XhCardTitle>
              </XhCardHeader>
              <XhCardContent>
                <XhStatisticRoot>
                  <XhStatisticLabel>较昨日 +12</XhStatisticLabel>
                  <XhStatisticValue>128</XhStatisticValue>
                </XhStatisticRoot>
              </XhCardContent>
            </XhCardRoot>

            <XhCardRoot variant="subtle">
              <XhCardHeader>
                <XhCardTitle>待退款</XhCardTitle>
              </XhCardHeader>
              <XhCardContent>
                <XhStatisticRoot>
                  <XhStatisticLabel>需人工复核</XhStatisticLabel>
                  <XhStatisticValue>6</XhStatisticValue>
                </XhStatisticRoot>
              </XhCardContent>
            </XhCardRoot>
          </div>

        </XhLayoutContent>

        <XhLayoutFooter style={barStyle}>
          <span>曦寒视图组件</span>
          <XhTagRoot size="sm">
            <XhTagLabel>预览环境</XhTagLabel>
          </XhTagRoot>
        </XhLayoutFooter>
      </XhLayoutRoot>

      <p data-demo-output>{\`当前导航：\${current ?? "（无）"} · 最近操作：\${lastCommand}\`}</p>
    </>
  );
}
`;export{e as default};