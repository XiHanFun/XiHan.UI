var e=`<!-- 数据写法 | 只给 collection、不写结构时按标准结构铺：叶子是链接，带 children 的是可展开的分支，给了 icon 的入口在文字前带图标 -->
<xh-side-nav id="side-nav-collection" default-value="user-list"></xh-side-nav>

<script type="module">
  import { HomeIcon, ShoppingCartIcon, UsersIcon } from "@xihan-ui/icons";

  const nav = document.getElementById("side-nav-collection");
  nav.collection = [
    { value: "dashboard", label: "工作台", href: "#/dashboard", icon: HomeIcon },
    {
      value: "user",
      label: "用户管理",
      icon: UsersIcon,
      children: [
        { value: "user-list", label: "用户列表", href: "#/user/list" },
        { value: "user-role", label: "角色权限", href: "#/user/role" },
      ],
    },
    {
      value: "order",
      label: "订单管理",
      icon: ShoppingCartIcon,
      children: [
        { value: "order-list", label: "订单列表", href: "#/order/list" },
        { value: "order-refund", label: "退款处理", href: "#/order/refund" },
      ],
    },
  ];
  nav.defaultExpandedValue = ["user"];
<\/script>
`;export{e as default};