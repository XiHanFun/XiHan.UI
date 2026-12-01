var e=`<!-- 尺寸与状态 | size 适配不同密度的应用侧栏；禁用的入口保留位置与说明，方向键跳过它，点也不落值 -->
<div style="display: flex; flex-direction: column; gap: var(--xh-space-6)">
  <div id="side-nav-sizes" style="display: grid; gap: var(--xh-space-4); grid-template-columns: repeat(auto-fit, minmax(200px, 1fr))">
    <div style="display: grid; gap: var(--xh-space-2)">
      <span style="color: var(--xh-fg-muted); font-size: var(--xh-text-caption-size)">小</span>
      <xh-side-nav class="side-nav-size" size="sm" default-value="user-list">
        <nav data-xh-part="root">
          <ul data-xh-part="list">
            <li data-xh-part="item"><a data-xh-part="link" value="dashboard"><span data-xh-part="link-text">工作台</span></a></li>
            <li data-xh-part="branch" value="user">
              <button data-xh-part="branch-trigger"><span data-xh-part="branch-text">用户管理</span><span data-xh-part="branch-indicator"></span></button>
              <ul data-xh-part="branch-content">
                <li data-xh-part="item"><a data-xh-part="link" value="user-list"><span data-xh-part="link-text">用户列表</span></a></li>
                <li data-xh-part="item"><a data-xh-part="link" value="user-role"><span data-xh-part="link-text">角色权限</span></a></li>
              </ul>
            </li>
          </ul>
        </nav>
      </xh-side-nav>
    </div>

    <div style="display: grid; gap: var(--xh-space-2)">
      <span style="color: var(--xh-fg-muted); font-size: var(--xh-text-caption-size)">中</span>
      <xh-side-nav class="side-nav-size" default-value="user-list">
        <nav data-xh-part="root">
          <ul data-xh-part="list">
            <li data-xh-part="item"><a data-xh-part="link" value="dashboard"><span data-xh-part="link-text">工作台</span></a></li>
            <li data-xh-part="branch" value="user">
              <button data-xh-part="branch-trigger"><span data-xh-part="branch-text">用户管理</span><span data-xh-part="branch-indicator"></span></button>
              <ul data-xh-part="branch-content">
                <li data-xh-part="item"><a data-xh-part="link" value="user-list"><span data-xh-part="link-text">用户列表</span></a></li>
                <li data-xh-part="item"><a data-xh-part="link" value="user-role"><span data-xh-part="link-text">角色权限</span></a></li>
              </ul>
            </li>
          </ul>
        </nav>
      </xh-side-nav>
    </div>

    <div style="display: grid; gap: var(--xh-space-2)">
      <span style="color: var(--xh-fg-muted); font-size: var(--xh-text-caption-size)">大</span>
      <xh-side-nav class="side-nav-size" size="lg" default-value="user-list">
        <nav data-xh-part="root">
          <ul data-xh-part="list">
            <li data-xh-part="item"><a data-xh-part="link" value="dashboard"><span data-xh-part="link-text">工作台</span></a></li>
            <li data-xh-part="branch" value="user">
              <button data-xh-part="branch-trigger"><span data-xh-part="branch-text">用户管理</span><span data-xh-part="branch-indicator"></span></button>
              <ul data-xh-part="branch-content">
                <li data-xh-part="item"><a data-xh-part="link" value="user-list"><span data-xh-part="link-text">用户列表</span></a></li>
                <li data-xh-part="item"><a data-xh-part="link" value="user-role"><span data-xh-part="link-text">角色权限</span></a></li>
              </ul>
            </li>
          </ul>
        </nav>
      </xh-side-nav>
    </div>
  </div>

  <div style="display: grid; gap: var(--xh-space-4); grid-template-columns: repeat(auto-fit, minmax(200px, 1fr))">
    <div style="display: grid; gap: var(--xh-space-2)">
      <span style="color: var(--xh-fg-muted); font-size: var(--xh-text-caption-size)">禁用项</span>
      <xh-side-nav id="side-nav-disabled" default-value="user-list" loop>
        <nav data-xh-part="root">
          <ul data-xh-part="list">
            <li data-xh-part="item">
              <a data-xh-part="link" value="dashboard">
                <span data-xh-part="link-text">工作台</span>
              </a>
            </li>
            <li data-xh-part="branch" value="user">
              <button data-xh-part="branch-trigger">
                <span data-xh-part="branch-text">用户管理</span>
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
            <li data-xh-part="branch" value="order">
              <button data-xh-part="branch-trigger">
                <span data-xh-part="branch-text">订单管理</span>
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
            <li data-xh-part="branch" value="system">
              <button data-xh-part="branch-trigger">
                <span data-xh-part="branch-text">系统设置</span>
                <span data-xh-part="branch-indicator"></span>
              </button>
              <ul data-xh-part="branch-content">
                <li data-xh-part="item">
                  <a data-xh-part="link" value="system-log">
                    <span data-xh-part="link-text">操作日志</span>
                  </a>
                </li>
              </ul>
            </li>
          </ul>
        </nav>
      </xh-side-nav>
    </div>
  </div>
</div>

<script type="module">
  const sizeCollection = [
    { value: "dashboard", label: "工作台", href: "#/dashboard" },
    {
      value: "user",
      label: "用户管理",
      children: [
        { value: "user-list", label: "用户列表", href: "#/user/list" },
        { value: "user-role", label: "角色权限", href: "#/user/role" },
      ],
    },
  ];

  for (const nav of document.querySelectorAll(".side-nav-size")) {
    nav.collection = sizeCollection;
    nav.expandedValue = ["user"];
    nav.addEventListener("expanded-value-change", (event) => {
      nav.expandedValue = event.detail.value;
    });
  }

  const disabledNav = document.getElementById("side-nav-disabled");

  disabledNav.collection = [
    { value: "dashboard", label: "工作台", href: "#/dashboard" },
    {
      value: "user",
      label: "用户管理",
      children: [
        { value: "user-list", label: "用户列表", href: "#/user/list" },
        { value: "user-role", label: "角色权限", href: "#/user/role" },
      ],
    },
    {
      value: "order",
      label: "订单管理",
      children: [
        { value: "order-list", label: "订单列表", href: "#/order/list" },
        // 没开这项权限：方向键跳过它，点也不落值
        { value: "order-refund", label: "退款处理", disabled: true },
      ],
    },
    {
      value: "system",
      label: "系统设置",
      children: [{ value: "system-log", label: "操作日志", href: "#/system/log" }],
    },
  ];

  disabledNav.expandedValue = ["user", "order"];
  disabledNav.addEventListener("expanded-value-change", (event) => {
    disabledNav.expandedValue = event.detail.value;
  });
<\/script>
`;export{e as default};