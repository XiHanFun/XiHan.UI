var e=`<!-- 语气、尺寸与状态 | tone 落在触发按钮的展开态上，size 改变触发按钮的高度、内边距与字号；disabled 把触发器整个关停，点击与键盘都不再改变开合，已展开的内容维持原样 -->
<div style="display: grid; gap: var(--xh-space-6); width: 100%">
  <div
    style="
      display: grid;
      gap: var(--xh-space-4);
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      align-items: start;
    "
  >
    <xh-collapsible tone="brand" default-open>
      <div data-xh-part="root">
        <button data-xh-part="trigger">brand</button>
        <div data-xh-part="content">收起后触发按钮保持默认颜色。</div>
      </div>
    </xh-collapsible>

    <xh-collapsible tone="neutral" default-open>
      <div data-xh-part="root">
        <button data-xh-part="trigger">neutral</button>
        <div data-xh-part="content">收起后触发按钮保持默认颜色。</div>
      </div>
    </xh-collapsible>

    <xh-collapsible tone="success" default-open>
      <div data-xh-part="root">
        <button data-xh-part="trigger">success</button>
        <div data-xh-part="content">收起后触发按钮保持默认颜色。</div>
      </div>
    </xh-collapsible>

    <xh-collapsible tone="warning" default-open>
      <div data-xh-part="root">
        <button data-xh-part="trigger">warning</button>
        <div data-xh-part="content">收起后触发按钮保持默认颜色。</div>
      </div>
    </xh-collapsible>

    <xh-collapsible tone="danger" default-open>
      <div data-xh-part="root">
        <button data-xh-part="trigger">danger</button>
        <div data-xh-part="content">收起后触发按钮保持默认颜色。</div>
      </div>
    </xh-collapsible>

    <xh-collapsible tone="info" default-open>
      <div data-xh-part="root">
        <button data-xh-part="trigger">info</button>
        <div data-xh-part="content">收起后触发按钮保持默认颜色。</div>
      </div>
    </xh-collapsible>
  </div>

  <div
    style="
      display: grid;
      gap: var(--xh-space-4);
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      align-items: start;
    "
  >
    <xh-collapsible size="sm" default-open>
      <div data-xh-part="root">
        <button data-xh-part="trigger">小号 sm</button>
        <div data-xh-part="content">按钮最矮，字号也最小。</div>
      </div>
    </xh-collapsible>

    <xh-collapsible default-open>
      <div data-xh-part="root">
        <button data-xh-part="trigger">缺省档</button>
        <div data-xh-part="content">不写 size 就是这一档。</div>
      </div>
    </xh-collapsible>

    <xh-collapsible size="lg" default-open>
      <div data-xh-part="root">
        <button data-xh-part="trigger">大号 lg</button>
        <div data-xh-part="content">按钮最高，字号也最大。</div>
      </div>
    </xh-collapsible>
  </div>

  <div style="max-width: 420px; display: grid; gap: var(--xh-space-3)">
    <xh-collapsible disabled>
      <div data-xh-part="root">
        <button data-xh-part="trigger">收起且禁用</button>
        <div data-xh-part="content">点不开。</div>
      </div>
    </xh-collapsible>

    <xh-collapsible default-open disabled>
      <div data-xh-part="root">
        <button data-xh-part="trigger">展开且禁用</button>
        <div data-xh-part="content">内容停在展开态，收不上。</div>
      </div>
    </xh-collapsible>
  </div>
</div>
`;export{e as default};