var e=`<!-- 双侧虚拟化 | 每个面板拥有独立窗口，搬运与搜索仍按该侧完整可见集合计算 -->
<div style="inline-size: 100%; max-inline-size: 640px">
  <xh-transfer id="transfer-virtualized" searchable>
    <div data-xh-part="root">
      <div data-xh-part="source-panel">
        <div data-xh-part="panel-header"><span data-xh-part="panel-title">待选权限</span><span data-xh-part="panel-count"></span><button data-xh-part="select-all-trigger">全选</button></div>
        <input data-xh-part="search" placeholder="搜索待选权限" />
        <div data-xh-part="list"><xh-virtualizer id="transfer-source-virtualizer" estimate-size="36" viewport-tab-index="-1" style="display: contents"><div data-xh-part="root"><div data-xh-part="viewport"><div data-xh-part="content"></div></div></div></xh-virtualizer></div>
        <div data-xh-part="empty">暂无待选权限</div>
      </div>
      <button data-xh-part="to-target-trigger"></button><button data-xh-part="to-source-trigger"></button>
      <div data-xh-part="target-panel">
        <div data-xh-part="panel-header"><span data-xh-part="panel-title">已选权限</span><span data-xh-part="panel-count"></span><button data-xh-part="select-all-trigger">全选</button></div>
        <input data-xh-part="search" placeholder="搜索已选权限" />
        <div data-xh-part="list"><xh-virtualizer id="transfer-target-virtualizer" estimate-size="36" viewport-tab-index="-1" style="display: contents"><div data-xh-part="root"><div data-xh-part="viewport"><div data-xh-part="content"></div></div></div></xh-virtualizer></div>
        <div data-xh-part="empty">暂无已选权限</div>
      </div>
    </div>
  </xh-transfer>
</div>

<script type="module">
  const transfer = document.getElementById("transfer-virtualized");
  const items = Array.from({ length: 500 }, (_, index) => ({ value: \`permission-\${index + 1}\`, label: \`权限 \${index + 1}\` }));
  transfer.collection = items; transfer.value = items.slice(0, 20).map(item => item.value);
  const hosts = { source: document.getElementById("transfer-source-virtualizer"), target: document.getElementById("transfer-target-virtualizer") };

  function createRow({ value, label }) {
    const shell = document.createElement("div"); shell.dataset.xhPart = "item"; shell.style.blockSize = "36px";
    const item = document.createElement("div"); item.dataset.xhPart = "item"; item.dataset.xhPartOwner = "transfer"; item.setAttribute("value", value);
    const checkbox = document.createElement("span"); checkbox.dataset.xhPart = "item-checkbox";
    const text = document.createElement("span"); text.dataset.xhPart = "item-text"; text.textContent = label;
    item.append(checkbox, text); shell.append(item); return shell;
  }

  // 铺窗口里的条目：哪些条目可见问穿梭框要，分侧与搜索都算好了；同一条目沿用原来的节点，焦点才留得住
  function render(side) {
    const host = hosts[side]; const visible = transfer.visibleItems(side); const content = host.querySelector('[data-xh-part="content"]');
    const kept = new Map([...content.children].map(shell => [shell.firstElementChild.getAttribute("value"), shell]));
    const rows = host.virtualItems.map(({ index }) => {
      const shell = kept.get(visible[index].value) ?? createRow(visible[index]);
      shell.setAttribute("value", index); return shell;
    });
    for (const shell of kept.values()) if (!rows.includes(shell)) shell.remove();
    rows.forEach((shell, at) => { if (content.children[at] !== shell) content.insertBefore(shell, content.children[at] ?? null); });
    host.requestUpdate();
    transfer.virtualizers = { source: hosts.source.collectionVirtualizer, target: hosts.target.collectionVirtualizer };
  }

  // 条目换了一批：先把新的条数交给虚拟滚动，窗口算好再铺
  async function sync() {
    for (const side of ["source", "target"]) {
      hosts[side].count = transfer.visibleItems(side).length;
      await hosts[side].updateComplete;
      render(side);
    }
  }

  transfer.updateComplete.then(sync);
  for (const side of ["source", "target"]) hosts[side].addEventListener("range-change", () => render(side));
  transfer.addEventListener("input", sync);
  transfer.addEventListener("value-change", (event) => { transfer.value = event.detail.value; sync(); });
<\/script>
`;export{e as default};