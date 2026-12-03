来源：https://ui.docs.xihanfun.com/examples/admin-shell

# 后台壳

一副控制台外壳：头、侧栏、正文、脚四段各就各位，导航、面包屑、页头、工具栏、通知徽标与账户菜单在同一屏里。

```vue
<script setup lang="ts">
import type { MenuNode, SideNavNode } from "@xihan-ui/headless";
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
} from "@xihan-ui/vue";
import { ref } from "vue";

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
};

// 布局只管侧栏宽度，导航收不收成图标栏看它自己的 collapsed：两边绑同一个值
const collapsed = ref(false);

const current = ref<string | null>("order-list");
const lastCommand = ref("（无）");
</script>

<template>
  <XhLayoutRoot v-model:sider-collapsed="collapsed" split class="shell">
    <XhLayoutHeader class="shell__header">
      <XhLayoutSiderTrigger>菜单</XhLayoutSiderTrigger>
      <strong class="shell__brand">曦寒控制台</strong>

      <div class="shell__header-end">
        <XhTooltipRoot>
          <XhTooltipTrigger>帮助</XhTooltipTrigger>
          <XhTooltipPositioner>
            <XhTooltipContent>
              这一屏的每件东西都是库里的组件
              <XhTooltipArrow />
            </XhTooltipContent>
          </XhTooltipPositioner>
        </XhTooltipRoot>

        <XhBadge :count="3" tone="danger" label="3 条未读通知">
          <XhButton variant="outline" size="sm">通知</XhButton>
        </XhBadge>

        <XhSeparator orientation="vertical" />

        <!-- 触发器是作者写的内容，菜单只接管展开与键盘 -->
        <XhMenuRoot :collection="account" @item-select="lastCommand = `账户 · ${$event.value}`">
          <template #trigger>
            <XhAvatarRoot src="/images/demo-avatar.svg" alt="曦寒">
              <XhAvatarImage />
              <XhAvatarFallback>曦</XhAvatarFallback>
            </XhAvatarRoot>
          </template>
        </XhMenuRoot>
      </div>
    </XhLayoutHeader>

    <XhLayoutSider>
      <XhSideNavRoot
        v-model:value="current"
        :collection="nav"
        :collapsed="collapsed"
        :default-expanded-value="['order']"
      >
        <XhSideNavList>
          <XhSideNavItem>
            <XhSideNavLink value="dashboard">
              <XhIcon :icon="icons.dashboard" aria-hidden="true" />
              <XhSideNavLinkText>工作台</XhSideNavLinkText>
            </XhSideNavLink>
          </XhSideNavItem>
          <XhSideNavBranch v-for="branch in branches" :key="branch.value" :value="branch.value">
            <XhSideNavBranchTrigger>
              <XhIcon :icon="icons[branch.value]" aria-hidden="true" />
              <XhSideNavBranchText>{{ branch.label }}</XhSideNavBranchText>
              <XhSideNavBranchIndicator />
            </XhSideNavBranchTrigger>
            <XhSideNavBranchContent>
              <XhSideNavItem v-for="leaf in branch.children" :key="leaf.value">
                <XhSideNavLink :value="leaf.value">
                  <XhSideNavLinkText>{{ leaf.label }}</XhSideNavLinkText>
                </XhSideNavLink>
              </XhSideNavItem>
            </XhSideNavBranchContent>
          </XhSideNavBranch>
        </XhSideNavList>
        <XhSideNavTooltip />
      </XhSideNavRoot>
    </XhLayoutSider>

    <XhLayoutContent class="shell__content">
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
        <XhToolbarItem value="today" @click="lastCommand = '今日'">
          今日
        </XhToolbarItem>
        <XhToolbarItem value="week" @click="lastCommand = '本周'">
          本周
        </XhToolbarItem>
        <XhToolbarSeparator />
        <XhToolbarItem value="refresh" @click="lastCommand = '刷新'">
          刷新
        </XhToolbarItem>
      </XhToolbarRoot>

      <div class="shell__cards">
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

    <XhLayoutFooter class="shell__footer">
      <span>曦寒视图组件</span>
      <XhTagRoot size="sm">
        <XhTagLabel>预览环境</XhTagLabel>
      </XhTagRoot>
    </XhLayoutFooter>
  </XhLayoutRoot>

  <p data-demo-output>当前导航：{{ current ?? "（无）" }} · 最近操作：{{ lastCommand }}</p>
</template>

<style scoped>
.shell {
  block-size: 460px;
  inline-size: 100%;
  border-radius: var(--xh-radius-lg);
  overflow: hidden;
}

.shell__header,
.shell__footer {
  display: flex;
  align-items: center;
  gap: var(--xh-space-3);
}

.shell__brand {
  font-size: var(--xh-font-size-lg);
  font-weight: var(--xh-font-weight-semibold);
}

/* 头部右半区推到行尾，中间那段留白由它撑开 */
.shell__header-end {
  display: flex;
  align-items: center;
  gap: var(--xh-space-3);
  margin-inline-start: auto;
  block-size: var(--xh-control-h-md);
}

.shell__content {
  display: flex;
  flex-direction: column;
  gap: var(--xh-space-4);
  padding: var(--xh-space-5);
  overflow: auto;
}

.shell__cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: var(--xh-space-4);
}
</style>
```

```tsx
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
              onItemSelect={details => setLastCommand(`账户 · ${details.value}`)}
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

      <p data-demo-output>{`当前导航：${current ?? "（无）"} · 最近操作：${lastCommand}`}</p>
    </>
  );
}
```

```html
<style>
  #admin-shell [data-shell="root"] {
    block-size: 460px;
    inline-size: 100%;
    border-radius: var(--xh-radius-lg);
    overflow: hidden;
  }

  #admin-shell [data-shell="header"],
  #admin-shell [data-shell="footer"] {
    display: flex;
    align-items: center;
    gap: var(--xh-space-3);
  }

  #admin-shell [data-shell="brand"] {
    font-size: var(--xh-font-size-lg);
    font-weight: var(--xh-font-weight-semibold);
  }

  /* 头部右半区推到行尾，中间那段留白由它撑开 */
  #admin-shell [data-shell="header-end"] {
    display: flex;
    align-items: center;
    gap: var(--xh-space-3);
    margin-inline-start: auto;
    block-size: var(--xh-control-h-md);
  }

  /* 账户触发器只摆头像，按钮自己的边框与底色去掉 */
  #admin-shell [data-shell="account"] {
    display: flex;
    padding: 0;
    border: none;
    background: none;
  }

  #admin-shell [data-shell="content"] {
    display: flex;
    flex-direction: column;
    gap: var(--xh-space-4);
    padding: var(--xh-space-5);
    overflow: auto;
  }

  #admin-shell [data-shell="cards"] {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
    gap: var(--xh-space-4);
  }
</style>

<xh-layout id="admin-shell" split>
  <div data-xh-part="root" data-shell="root">
    <div data-xh-part="header" data-shell="header">
      <button data-xh-part="sider-trigger">菜单</button>
      <strong data-shell="brand">曦寒控制台</strong>

      <div data-shell="header-end">
        <xh-tooltip>
          <button data-xh-part="trigger">帮助</button>
          <div data-xh-part="positioner">
            <div data-xh-part="content">
              这一屏的每件东西都是库里的组件
              <div data-xh-part="arrow"></div>
            </div>
          </div>
        </xh-tooltip>

        <xh-badge count="3" tone="danger" label="3 条未读通知">
          <span data-xh-part="root">
            <xh-button variant="outline" size="sm">
              <button data-xh-part="root">通知</button>
            </xh-button>
            <span data-xh-part="indicator"></span>
          </span>
        </xh-badge>

        <xh-separator orientation="vertical" style="display: contents">
          <div data-xh-part="root"></div>
        </xh-separator>

        <!-- 触发器是作者写的内容，菜单只接管展开与键盘 -->
        <xh-menu id="admin-shell-account">
          <button data-xh-part="trigger" data-shell="account">
            <xh-avatar src="/images/demo-avatar.svg" alt="曦寒">
              <span data-xh-part="root">
                <img data-xh-part="image" />
                <span data-xh-part="fallback">曦</span>
              </span>
            </xh-avatar>
          </button>
          <div data-xh-part="positioner">
            <div data-xh-part="content">
              <div data-xh-part="item" value="profile">个人资料</div>
              <div data-xh-part="item" value="preference">偏好设置</div>
              <div data-xh-part="separator"></div>
              <div data-xh-part="item" value="signout">退出登录</div>
            </div>
          </div>
        </xh-menu>
      </div>
    </div>

    <div data-xh-part="sider">
      <xh-side-nav id="admin-shell-nav" default-value="order-list">
        <nav data-xh-part="root">
          <ul data-xh-part="list">
            <li data-xh-part="item">
              <a data-xh-part="link" value="dashboard">
                <svg aria-hidden="true" width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 10.5L12 3.5L20.5 10.5V20.5H3.5Z"/><path d="M9.5 20.5V14h5v6.5"/></svg>
                <span data-xh-part="link-text">工作台</span>
              </a>
            </li>
            <li data-xh-part="branch" value="order">
              <button data-xh-part="branch-trigger">
                <svg aria-hidden="true" width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h2.2L8 14h10.5"/><path d="M6.18 7.5H21L18.5 14"/><circle cx="9.5" cy="19.5" r="1.5"/><circle cx="17" cy="19.5" r="1.5"/></svg>
                <span data-xh-part="branch-text">订单</span>
                <span data-xh-part="branch-indicator"></span>
              </button>
              <ul data-xh-part="branch-content">
                <li data-xh-part="item">
                  <a data-xh-part="link" value="order-list">
                    <span data-xh-part="link-text">订单列表</span>
                  </a>
                </li>
                <li data-xh-part="item">
                  <a data-xh-part="link" value="order-refund">
                    <span data-xh-part="link-text">退款处理</span>
                  </a>
                </li>
              </ul>
            </li>
            <li data-xh-part="branch" value="user">
              <button data-xh-part="branch-trigger">
                <svg aria-hidden="true" width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.5"/><path d="M15 20v-1.5a3.5 3.5 0 0 0-3.5-3.5h-5A3.5 3.5 0 0 0 3 18.5V20"/><path d="M16 4.62a3.5 3.5 0 0 1 0 6.76"/><path d="M21 20v-1.5a3.5 3.5 0 0 0-2.63-3.39"/></svg>
                <span data-xh-part="branch-text">用户</span>
                <span data-xh-part="branch-indicator"></span>
              </button>
              <ul data-xh-part="branch-content">
                <li data-xh-part="item">
                  <a data-xh-part="link" value="user-list">
                    <span data-xh-part="link-text">用户列表</span>
                  </a>
                </li>
                <li data-xh-part="item">
                  <a data-xh-part="link" value="user-role">
                    <span data-xh-part="link-text">角色权限</span>
                  </a>
                </li>
              </ul>
            </li>
          </ul>
          <div data-xh-part="tooltip-positioner">
            <div data-xh-part="tooltip"></div>
          </div>
        </nav>
      </xh-side-nav>
    </div>

    <div data-xh-part="content" data-shell="content">
      <xh-breadcrumb>
        <nav data-xh-part="root">
          <ol data-xh-part="list">
            <li data-xh-part="item">
              <a data-xh-part="link" href="#/dashboard">工作台</a>
            </li>
            <li data-xh-part="separator">/</li>
            <li data-xh-part="item">
              <a data-xh-part="link" href="#/order">订单</a>
            </li>
            <li data-xh-part="separator">/</li>
            <li data-xh-part="item">
              <a data-xh-part="link" href="#/order/list" current>订单列表</a>
            </li>
          </ol>
        </nav>
      </xh-breadcrumb>

      <xh-page-header>
        <div data-xh-part="root">
          <div data-xh-part="title">订单列表</div>
          <div data-xh-part="extra">
            <xh-button variant="ghost" size="sm">
              <button data-xh-part="root">导出</button>
            </xh-button>
            <xh-button variant="solid" size="sm">
              <button data-xh-part="root">新建订单</button>
            </xh-button>
          </div>
        </div>
      </xh-page-header>

      <xh-toolbar id="admin-shell-toolbar">
        <div data-xh-part="root">
          <button type="button" data-xh-part="item" value="today">今日</button>
          <button type="button" data-xh-part="item" value="week">本周</button>
          <div data-xh-part="separator"></div>
          <button type="button" data-xh-part="item" value="refresh">刷新</button>
        </div>
      </xh-toolbar>

      <div data-shell="cards">
        <xh-card variant="subtle">
          <div data-xh-part="root">
            <div data-xh-part="header">
              <div data-xh-part="title">待发货</div>
            </div>
            <div data-xh-part="content">
              <xh-statistic>
                <div data-xh-part="root">
                  <span data-xh-part="label">较昨日 +12</span>
                  <span data-xh-part="value">128</span>
                </div>
              </xh-statistic>
            </div>
          </div>
        </xh-card>

        <xh-card variant="subtle">
          <div data-xh-part="root">
            <div data-xh-part="header">
              <div data-xh-part="title">待退款</div>
            </div>
            <div data-xh-part="content">
              <xh-statistic>
                <div data-xh-part="root">
                  <span data-xh-part="label">需人工复核</span>
                  <span data-xh-part="value">6</span>
                </div>
              </xh-statistic>
            </div>
          </div>
        </xh-card>
      </div>
    </div>

    <div data-xh-part="footer" data-shell="footer">
      <span>曦寒视图组件</span>
      <xh-tag size="sm">
        <span data-xh-part="root">
          <span data-xh-part="label">预览环境</span>
        </span>
      </xh-tag>
    </div>
  </div>
</xh-layout>

<p data-demo-output>
  当前导航：<span id="admin-shell-nav-value">order-list</span> · 最近操作：<span id="admin-shell-command">（无）</span>
</p>

<script type="module">
  const layout = document.getElementById("admin-shell");
  const nav = document.getElementById("admin-shell-nav");
  const navValue = document.getElementById("admin-shell-nav-value");
  const command = document.getElementById("admin-shell-command");

  // 入口树是 href 与层级的事实源，数组只能走 property
  nav.collection = [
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

  // 展开集合归宿主，元素只发意图
  nav.expandedValue = ["order"];
  nav.addEventListener("expanded-value-change", (event) => {
    nav.expandedValue = event.detail.value;
  });
  nav.addEventListener("value-change", (event) => {
    navValue.textContent = event.detail.value ?? "（无）";
  });

  // 布局只管侧栏宽度，导航收不收成图标栏看它自己的 collapsed：跟着布局的折叠态走
  layout.addEventListener("sider-collapsed-change", (event) => {
    nav.collapsed = event.detail.collapsed;
  });

  // 点击归条目自己，工具条只接管方向键与焦点
  const toolbar = document.getElementById("admin-shell-toolbar");
  for (const item of toolbar.querySelectorAll('[data-xh-part="item"]')) {
    item.addEventListener("click", () => {
      command.textContent = item.textContent.trim();
    });
  }

  const account = document.getElementById("admin-shell-account");
  account.addEventListener("item-select", (event) => {
    command.textContent = `账户 · ${event.detail.value}`;
  });
</script>
```

## 这个场景解决什么问题

中后台应用的每一页都套在同一副外壳里：顶部一条头（品牌、通知、账户），左边一列导航，中间是正文，底部一行脚注。外壳要解决三件事：

- **骨架稳定。** 四段的位置与尺寸不随页面内容变化；侧栏能折叠，折起来以后导航里的展开状态、滚动位置都还在。
- **当前位置清楚。** 侧栏高亮当前页，面包屑给出层级，页头写出标题与这一页的主操作，三处说的是同一件事。
- **头部不乱。** 头部右侧挤着帮助、通知、账户，几件东西高度不一、间距各异时最容易显得凌乱。

单页工具、营销页、文档站这类不需要常驻导航的界面用不上这副外壳；局部的分栏排布用[弹性布局](../components/flex)或[栅格](../components/grid)，可拖动的分栏用[分栏](../components/splitter)。

## 用到的组件

| 区域 | 组件 | 在这一屏做什么 |
| --- | --- | --- |
| 骨架 | [布局](../components/layout) | 根上开 `split` 画出四段之间的分隔线；`XhLayoutSiderTrigger` 收放侧栏，折叠态用 `v-model:sider-collapsed` 接出来 |
| 侧栏 | [侧栏导航](../components/side-nav) | `collection` 给出三条入口，`v-model:value` 是当前项，`default-expanded-value` 让「订单」一开始就展开；`collapsed` 绑布局的折叠态，入口各配一个图标，`XhSideNavTooltip` 在图标栏里补出名称 |
| 头部 | [文字提示](../components/tooltip) | 「帮助」悬停或聚焦时补一句说明 |
| 头部 | [徽标](../components/badge) · [按钮](../components/button) | 徽标包住「通知」按钮，`count` 是未读数，`label` 给读屏念出完整的一句 |
| 头部 | [分隔线](../components/separator) | 竖向的一道，把通知与账户隔开 |
| 头部 | [菜单](../components/menu) · [头像](../components/avatar) | 头像放进菜单的 `trigger` 插槽当触发器，`item-select` 报出选了哪一条 |
| 正文 | [面包屑](../components/breadcrumb) | 最后一级标 `current` |
| 正文 | [页头](../components/page-header) | 标题加右侧两颗操作按钮 |
| 正文 | [工具栏](../components/toolbar) | 今日、本周、刷新三个条目，中间夹一道工具栏分隔 |
| 正文 | [卡片](../components/card) · [统计数值](../components/statistic) | 两张 `subtle` 卡片各放一个统计数值 |
| 脚部 | [标签](../components/tag) | 标出「预览环境」 |

## 布局结构

[布局](../components/layout)的根是一张三行两列的网格：头与脚各横贯一整行，侧栏与正文并排占中间一行。四段都可以不写，缺哪一段，对应的行或列就没有条目、宽高自动收成 0，不必为「少写一段」另写样式。

> 图：头与脚横贯两列，侧栏与正文并排；头部右半区整体推到行尾，正文区从上到下是面包屑、页头、工具栏与卡片

- **头部只有一条基线。** 右半区整体推到行尾，中间那段留白由 `margin-inline-start: auto` 撑开；分隔线是[分隔线](../components/separator)组件，不是一段 `border`。
- **一屏里只出现一种间距节奏。** 头部、正文、卡片之间的空隙全部取自同一组间距令牌（`--xh-space-*`），圆角与描边同理；写死的像素只剩这一屏自己的高度与卡片的换行下限。
- **颜色一处都不写死。** 卡片描边、脚注文字、工具栏底色都走[设计令牌](../guide/theme)，切深色模式时整屏一起翻面。
- **正文区自己滚。** 外壳定高，正文区 `overflow: auto`，头、侧栏、脚不随正文滚走。

## 关键交互

- **侧栏折叠改宽度，不改可见性。** 点「菜单」时侧栏换到折叠宽度，侧栏导航跟着收成一列图标，悬停或聚焦图标时旁侧显示名称；节点留在原处，导航的展开状态与滚动位置都保留。布局只管宽度，所以示例把同一个折叠值同时交给布局的 `v-model:sider-collapsed` 与导航的 `collapsed`。
- **导航状态落在叶子上。** [侧栏导航](../components/side-nav)选中的是叶子节点，通往它的展开分支落一层中性面；展开集合与选中值是两份状态，收起「订单」不会把选中丢掉。上下方向键在可见行之间移动，左右方向键收起与展开分支。
- **工具栏只占一个 Tab 位。** 进入工具栏后用方向键在条目之间移动，再按 Tab 就离开整条工具栏。
- **账户菜单只接管展开与键盘。** 触发器是作者写的头像，菜单负责打开、方向键遍历、Esc 关闭与焦点归还；`separatorBefore` 在「退出登录」上方画出分隔。
- **示例底部那行是回显。** 当前导航值与最近一次操作写在 `data-demo-output` 里，方便看清事件是否发出。

## 大型项目里怎么拆

一个应用只该有一份外壳。把布局、侧栏导航与头部收成一个 `AppShell` 组件，页面只往它的正文插槽里放内容，导航数据与当前项由路由决定：

```vue
<!-- AppShell.vue：全站一份外壳，页面只往默认插槽里放正文 -->
<script setup lang="ts">
import type { SideNavNode } from "@xihan-ui/headless";
import {
  XhLayoutContent,
  XhLayoutHeader,
  XhLayoutRoot,
  XhLayoutSider,
  XhLayoutSiderTrigger,
  XhSideNavRoot,
} from "@xihan-ui/vue";
import { ref } from "vue";

defineProps<{ nav: SideNavNode[] }>();

// 当前项跟着路由走：父组件把当前路径换算成 value 传进来
const current = defineModel<string | null>("current", { default: null });
const collapsed = ref(false);
</script>

<template>
  <XhLayoutRoot
    v-model:sider-collapsed="collapsed"
    split
    sider-breakpoint="lg"
    sider-presentation="sheet"
  >
    <XhLayoutHeader>
      <XhLayoutSiderTrigger>菜单</XhLayoutSiderTrigger>
      <slot name="header" />
    </XhLayoutHeader>
    <XhLayoutSider>
      <XhSideNavRoot v-model:value="current" :collection="nav" :collapsed="collapsed" />
    </XhLayoutSider>
    <XhLayoutContent>
      <slot />
    </XhLayoutContent>
  </XhLayoutRoot>
</template>
```

- **侧栏导航用标准结构。** 只给 `collection` 不写子节点时，导航按标准结构铺出整棵树（见[collection 是否铺开结构](../guide/anatomy#collection-是否铺开结构)）；示例里手写部件只是为了把结构摊开给你看。
- **折叠态同时交给侧栏导航。** 布局只管侧栏的宽度，导航要不要收成图标栏由它自己的 `collapsed` 决定；两者绑同一个值，折起来才是一列图标而不是被裁掉的半截文字。图标栏要给每条入口配 `icon`。
- **路由接在导航上。** `href` 是你写的，组件不接管跳转；接客户端路由时给 `XhSideNavLink` 加 `asChild`，把路由链接放进去，写法见[侧栏导航的接路由](../components/side-nav#接路由)。
- **头部右侧也收成组件。** 通知徽标与账户菜单通常要读登录信息与未读数，收成 `HeaderActions` 一类组件放进 `header` 插槽，外壳本身不碰业务数据。
- **面包屑由路由表推出。** 每条路由登记标题与父级，面包屑与页头标题从同一份路由元信息生成，避免三处各写一遍。

## 可替换的部分

| 想换什么 | 怎么换 |
| --- | --- |
| 侧栏宽度 | `sider-width`、`sider-collapsed-width` 接任意 CSS 长度；不写时取侧栏令牌 |
| 侧栏放在右边 | `sider-placement="end"`，两列对调 |
| 窄屏行为 | `sider-breakpoint` 在指定断点以下按折叠宽显示；再加 `sider-presentation="sheet"`，窄屏时侧栏移出画外、展开时覆盖在正文之上，点遮罩或按 Esc 收起 |
| 头部与侧栏吸附 | `header-fixed`、`sider-fixed`；滚动容器放在布局根外层 |
| 颜色、圆角、间距 | 换[主题与品牌色](../guide/theme)或覆盖令牌；只改这一副外壳时覆盖布局的组件槽（如 `--xh-layout-header-h`、`--xh-layout-sider-p`） |
| 账户菜单的触发器 | `trigger` 插槽里放什么都行：头像、名字加箭头、一颗按钮 |
| 正文 | 两张卡片是占位，换成[表格](../components/table)、图表或[空状态](../components/empty-state)都不影响外壳 |

## 常见问题

::: details 侧栏折起来后文字被截成半截？
布局折叠只改侧栏宽度，侧栏导航不会自己变成图标栏。把同一个折叠值交给 `XhSideNavRoot` 的 `collapsed`，并给入口配 `icon`，见上面的 `AppShell`。
:::

::: details 侧栏导航右边缘被裁掉一截？
侧栏里放了侧栏导航时，侧栏的内衬缺省归零：导航自带一圈内衬，宽度又与侧栏同取侧栏令牌，再叠一圈内衬就会比侧栏宽出一截。要给侧栏留白时写 `--xh-layout-sider-p`，不要直接给侧栏写 `padding`。
:::

::: details 窄屏时侧栏要做成模态抽屉？
覆盖档（`sheet`）是骨架中的一段，不锁焦点、不把背后的内容标为惰性。需要模态导航时，窄屏改用[抽屉](../components/drawer)装导航。
:::

## 相关

- [布局](../components/layout) · [侧栏导航](../components/side-nav) · [菜单](../components/menu)
- [表单页](./form-page) · [数据页](./data-page)：放进这副外壳正文区的两类页面
- [设计令牌与主题](../guide/theme)
