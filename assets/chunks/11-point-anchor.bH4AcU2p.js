var e=`<!-- 落在指针位置 | anchor 交一个只给得出矩形的虚拟锚点，浮层就固定在刚点击的位置；再点一次更换落点，不用再摆一颗看不见的触发器 -->
<div style="inline-size: 100%; display: grid; gap: 12px">
  <div
    id="popover-point-area"
    style="
      display: grid;
      place-items: center;
      block-size: 200px;
      border: var(--xh-stroke-thin) dashed var(--xh-border-default);
      border-radius: var(--xh-shape-surface);
      color: var(--xh-fg-muted);
      cursor: crosshair;
    "
  >
    在这块区域里点一下
  </div>

  <xh-popover
    id="popover-point"
    open="false"
    placement="bottom-start"
    offset="8"
    close-on-interact-outside="false"
  >
    <div data-xh-part="positioner">
      <div data-xh-part="content">
        <h3 data-xh-part="title">这一点</h3>
        <p data-xh-part="description">
          落点 <span id="popover-point-readout">0 / 0</span>，按 Escape 收起。
        </p>
        <button data-xh-part="close-trigger"></button>
        <div data-xh-part="arrow"></div>
      </div>
    </div>
  </xh-popover>
</div>

<script type="module">
  const popover = document.getElementById("popover-point");
  // 文案是对象，只走 property
  popover.translations = { close: "关闭" };

  const readout = document.getElementById("popover-point-readout");

  // 虚拟锚点：每次定位现读矩形；换一个对象，浮层即按新落点重挂
  document
    .getElementById("popover-point-area")
    .addEventListener("click", (event) => {
      const { clientX: x, clientY: y } = event;
      readout.textContent = \`\${x} / \${y}\`;
      popover.anchor = { getBoundingClientRect: () => new DOMRect(x, y, 0, 0) };
      popover.open = true;
    });

  // 受控：Escape 与关闭按钮只发意图，写回 open 才真的收起
  popover.addEventListener("open-change", (event) => {
    popover.open = event.detail.open;
  });
<\/script>
`;export{e as default};