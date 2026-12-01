var e=`<!-- 形态与状态 | 分段形态使用浅色标签带与浮起的选中面；禁用的标签留在原位，保留暂不可用的内容入口 -->
<div style="display: grid; gap: var(--xh-space-6)">
  <xh-tabs default-value="overview" variant="segmented">
    <div data-xh-part="root" style="inline-size: 360px; max-inline-size: 100%">
      <div data-xh-part="list" aria-label="数据视图">
        <button data-xh-part="trigger" value="overview">概览</button>
        <button data-xh-part="trigger" value="analytics">分析</button>
        <button data-xh-part="trigger" value="reports">报告</button>
        <div data-xh-part="indicator"></div>
      </div>
      <div data-xh-part="content" value="overview">查看项目概览。</div>
      <div data-xh-part="content" value="analytics">查看项目分析。</div>
      <div data-xh-part="content" value="reports">查看项目报告。</div>
    </div>
  </xh-tabs>

  <xh-tabs default-value="active">
    <div data-xh-part="root" style="inline-size: 360px; max-inline-size: 100%">
      <div data-xh-part="list" aria-label="标签状态">
        <button data-xh-part="trigger" value="active">当前</button>
        <button data-xh-part="trigger" value="disabled" disabled>不可用</button>
        <button data-xh-part="trigger" value="available">可用</button>
        <div data-xh-part="indicator"></div>
      </div>
      <div data-xh-part="content" value="active">当前标签可以正常切换。</div>
      <div data-xh-part="content" value="disabled">此内容暂不可用。</div>
      <div data-xh-part="content" value="available">此标签可以选择。</div>
    </div>
  </xh-tabs>
</div>
`;export{e as default};