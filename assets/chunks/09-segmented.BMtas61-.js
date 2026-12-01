var e=`<!-- 分段形态 | variant="segmented" 把一排短选项画成一条轨道，选中段由滑块标出，换段时滑块滑过去；缺省横排；加 fullWidth 使整组占满一行，各段等分剩余空间，长短不一的文字也能对齐 -->
<!-- 滑块写在段之前：它绝对定位，靠文档序让段压在它上面；轨道里不排可见标题，label 只作可及名 -->
<!-- 段不要用原生 button：单选只认 Space 选中，按钮会把 Enter 也翻成点击 -->
<div style="display: flex; flex-direction: column; align-items: flex-start; gap: var(--xh-space-6)">
  <xh-radio-group variant="segmented" default-value="week">
    <div data-xh-part="root">
      <span data-xh-part="label">时间粒度</span>
      <span data-xh-part="thumb"></span>
      <div data-xh-part="item" value="day">
        <span data-xh-part="item-text">日</span>
      </div>
      <div data-xh-part="item" value="week">
        <span data-xh-part="item-text">周</span>
      </div>
      <div data-xh-part="item" value="month">
        <span data-xh-part="item-text">月</span>
      </div>
    </div>
  </xh-radio-group>

  <div style="inline-size: 420px">
    <xh-radio-group variant="segmented" full-width default-value="auto">
      <div data-xh-part="root">
        <span data-xh-part="label">执行方式</span>
        <span data-xh-part="thumb"></span>
        <div data-xh-part="item" value="auto">
          <span data-xh-part="item-text">自动</span>
        </div>
        <div data-xh-part="item" value="manual">
          <span data-xh-part="item-text">手动</span>
        </div>
        <div data-xh-part="item" value="scheduled">
          <span data-xh-part="item-text">按计划执行</span>
        </div>
      </div>
    </xh-radio-group>
  </div>
</div>
`;export{e as default};