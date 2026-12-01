var e=`<!-- 语气、尺寸与状态 | 六种语气更换浮层实心底与其上的文字色，箭头一并随之变化；size 三档只改变浮层的内边距，字号不变，不写即默认档；disabled 只关闭提示本身，被包裹的触发器照常可点击、可聚焦。把指针停在触发器上（或用 Tab 聚焦）查看差别 -->
<div style="display: grid; gap: var(--xh-space-8)">
  <div style="display: flex; flex-wrap: wrap; gap: var(--xh-space-6)">
    <xh-tooltip tone="brand" placement="bottom" open-delay="0">
      <button data-xh-part="trigger">品牌</button>
      <div data-xh-part="positioner">
        <div data-xh-part="content">
          tone = brand
          <div data-xh-part="arrow"></div>
        </div>
      </div>
    </xh-tooltip>

    <xh-tooltip tone="neutral" placement="bottom" open-delay="0">
      <button data-xh-part="trigger">中性</button>
      <div data-xh-part="positioner">
        <div data-xh-part="content">
          tone = neutral
          <div data-xh-part="arrow"></div>
        </div>
      </div>
    </xh-tooltip>

    <xh-tooltip tone="success" placement="bottom" open-delay="0">
      <button data-xh-part="trigger">成功</button>
      <div data-xh-part="positioner">
        <div data-xh-part="content">
          tone = success
          <div data-xh-part="arrow"></div>
        </div>
      </div>
    </xh-tooltip>

    <xh-tooltip tone="warning" placement="bottom" open-delay="0">
      <button data-xh-part="trigger">警告</button>
      <div data-xh-part="positioner">
        <div data-xh-part="content">
          tone = warning
          <div data-xh-part="arrow"></div>
        </div>
      </div>
    </xh-tooltip>

    <xh-tooltip tone="danger" placement="bottom" open-delay="0">
      <button data-xh-part="trigger">危险</button>
      <div data-xh-part="positioner">
        <div data-xh-part="content">
          tone = danger
          <div data-xh-part="arrow"></div>
        </div>
      </div>
    </xh-tooltip>

    <xh-tooltip tone="info" placement="bottom" open-delay="0">
      <button data-xh-part="trigger">信息</button>
      <div data-xh-part="positioner">
        <div data-xh-part="content">
          tone = info
          <div data-xh-part="arrow"></div>
        </div>
      </div>
    </xh-tooltip>
  </div>

  <div style="display: flex; flex-wrap: wrap; gap: var(--xh-space-6)">
    <xh-tooltip size="sm" placement="bottom" open-delay="0">
      <button data-xh-part="trigger">小</button>
      <div data-xh-part="positioner">
        <div data-xh-part="content">
          size = sm
          <div data-xh-part="arrow"></div>
        </div>
      </div>
    </xh-tooltip>

    <xh-tooltip placement="bottom" open-delay="0">
      <button data-xh-part="trigger">缺省</button>
      <div data-xh-part="positioner">
        <div data-xh-part="content">
          size = 未指定
          <div data-xh-part="arrow"></div>
        </div>
      </div>
    </xh-tooltip>

    <xh-tooltip size="lg" placement="bottom" open-delay="0">
      <button data-xh-part="trigger">大</button>
      <div data-xh-part="positioner">
        <div data-xh-part="content">
          size = lg
          <div data-xh-part="arrow"></div>
        </div>
      </div>
    </xh-tooltip>
  </div>

  <div style="display: flex">
    <xh-tooltip id="tooltip-disabled" disabled>
      <button data-xh-part="trigger">点我（提示已关）</button>
      <div data-xh-part="positioner">
        <div data-xh-part="content">这段话不会出现</div>
      </div>
    </xh-tooltip>
    <span data-demo-output>已点 <span id="tooltip-disabled-clicks">0</span> 次</span>
  </div>
</div>

<script type="module">
  // 触发器的点击照常到达，计数跟着走
  const tooltip = document.getElementById("tooltip-disabled");
  const trigger = tooltip.querySelector('[data-xh-part="trigger"]');
  const readout = document.getElementById("tooltip-disabled-clicks");
  let clicks = 0;
  trigger.addEventListener("click", () => {
    clicks += 1;
    readout.textContent = String(clicks);
  });
<\/script>
`;export{e as default};