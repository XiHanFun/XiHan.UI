var e=`<!-- 增删标签 | 行尾的新增钮与关闭钮只发意图，标签序由数据源持有；条目上的 closable 让「概览」固定不可关 -->
<xh-tabs id="tabs-editable" value="overview" closable addable>
  <div data-xh-part="root" style="inline-size: 420px; max-inline-size: 100%">
    <div data-xh-part="list" aria-label="草稿">
      <button data-xh-part="trigger" value="overview">概览</button>
      <button data-xh-part="close-trigger" value="overview"></button>
      <button data-xh-part="trigger" value="draft-1">草稿 1</button>
      <button data-xh-part="close-trigger" value="draft-1"></button>
      <button data-xh-part="trigger" value="draft-2">草稿 2</button>
      <button data-xh-part="close-trigger" value="draft-2"></button>
      <div data-xh-part="indicator"></div>
    </div>
    <button data-xh-part="add-trigger"></button>

    <div data-xh-part="content" value="overview">概览的正文。</div>
    <div data-xh-part="content" value="draft-1">草稿 1的正文。</div>
    <div data-xh-part="content" value="draft-2">草稿 2的正文。</div>
  </div>
</xh-tabs>

<script type="module">
  // 标签序由页面持有：元素只发 tab-add / tab-close，建不建、删不删、选中挪到哪由这里决定
  const tabs = document.getElementById("tabs-editable");
  const root = tabs.querySelector('[data-xh-part="root"]');
  const list = tabs.querySelector('[data-xh-part="list"]');
  const indicator = tabs.querySelector('[data-xh-part="indicator"]');
  // 「概览」固定不可关：条目上的 closable 压过整组
  const pinned = new Set(["overview"]);
  const values = () => [...list.querySelectorAll('[data-xh-part="trigger"]')].map((el) => {
    const value = el.getAttribute("value");
    return pinned.has(value) ? { value, closable: false } : { value };
  });
  let next = 3;
  tabs.collection = values();

  tabs.addEventListener("value-change", (event) => {
    tabs.value = event.detail.value;
  });
  // 关掉的是选中标签时，选中挪到原位置上的下一枚（没有就是上一枚）
  tabs.addEventListener("tab-close", (event) => {
    const { value, values: rest } = event.detail;
    const index = tabs.collection.findIndex((node) => node.value === value);
    tabs.querySelectorAll(\`[value="\${value}"]\`).forEach((el) => el.remove());
    tabs.collection = values();
    if (tabs.value === value) tabs.value = rest[Math.min(index, rest.length - 1)] ?? "";
  });
  // 新建的标签追加到末尾并选中它：焦点留在新增钮上，Shift+Tab 回到这枚新标签
  tabs.addEventListener("tab-add", () => {
    const value = \`draft-\${next}\`;
    const label = \`草稿 \${next}\`;
    next += 1;
    const trigger = document.createElement("button");
    trigger.dataset.xhPart = "trigger";
    trigger.setAttribute("value", value);
    trigger.textContent = label;
    const close = document.createElement("button");
    close.dataset.xhPart = "close-trigger";
    close.setAttribute("value", value);
    list.insertBefore(trigger, indicator);
    list.insertBefore(close, indicator);
    const content = document.createElement("div");
    content.dataset.xhPart = "content";
    content.setAttribute("value", value);
    content.textContent = \`\${label}的正文。\`;
    root.append(content);
    tabs.collection = values();
    tabs.value = value;
  });
<\/script>
`;export{e as default};