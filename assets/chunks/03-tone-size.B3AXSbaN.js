var e=`<!-- 语气与尺寸 | tone 决定数值与前后缀使用哪族颜色，标签始终保持弱前景；size 改变标签、数值与前后缀的字号，不传 size 即默认档 -->
<div style="display: flex; flex-direction: column; gap: var(--xh-space-6)">
  <div style="display: flex; flex-wrap: wrap; gap: var(--xh-space-8)">
    <xh-statistic tone="brand">
      <div data-xh-part="root">
        <span data-xh-part="label">brand</span>
        <span data-xh-part="prefix"><svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20V4"/><path d="M6 10L12 4L18 10"/></svg></span>
        <span data-xh-part="value">24.8</span>
        <span data-xh-part="suffix">%</span>
      </div>
    </xh-statistic>

    <xh-statistic tone="neutral">
      <div data-xh-part="root">
        <span data-xh-part="label">neutral</span>
        <span data-xh-part="prefix"><svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20V4"/><path d="M6 10L12 4L18 10"/></svg></span>
        <span data-xh-part="value">24.8</span>
        <span data-xh-part="suffix">%</span>
      </div>
    </xh-statistic>

    <xh-statistic tone="success">
      <div data-xh-part="root">
        <span data-xh-part="label">success</span>
        <span data-xh-part="prefix"><svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20V4"/><path d="M6 10L12 4L18 10"/></svg></span>
        <span data-xh-part="value">24.8</span>
        <span data-xh-part="suffix">%</span>
      </div>
    </xh-statistic>

    <xh-statistic tone="warning">
      <div data-xh-part="root">
        <span data-xh-part="label">warning</span>
        <span data-xh-part="prefix"><svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20V4"/><path d="M6 10L12 4L18 10"/></svg></span>
        <span data-xh-part="value">24.8</span>
        <span data-xh-part="suffix">%</span>
      </div>
    </xh-statistic>

    <xh-statistic tone="danger">
      <div data-xh-part="root">
        <span data-xh-part="label">danger</span>
        <span data-xh-part="prefix"><svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20V4"/><path d="M6 10L12 4L18 10"/></svg></span>
        <span data-xh-part="value">24.8</span>
        <span data-xh-part="suffix">%</span>
      </div>
    </xh-statistic>

    <xh-statistic tone="info">
      <div data-xh-part="root">
        <span data-xh-part="label">info</span>
        <span data-xh-part="prefix"><svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20V4"/><path d="M6 10L12 4L18 10"/></svg></span>
        <span data-xh-part="value">24.8</span>
        <span data-xh-part="suffix">%</span>
      </div>
    </xh-statistic>
  </div>

  <div style="display: flex; flex-wrap: wrap; align-items: flex-start; gap: var(--xh-space-8)">
    <xh-statistic size="sm">
      <div data-xh-part="root">
        <span data-xh-part="label">小</span>
        <span data-xh-part="value">86.7</span>
        <span data-xh-part="suffix">%</span>
      </div>
    </xh-statistic>

    <xh-statistic>
      <div data-xh-part="root">
        <span data-xh-part="label">默认</span>
        <span data-xh-part="value">86.7</span>
        <span data-xh-part="suffix">%</span>
      </div>
    </xh-statistic>

    <xh-statistic size="lg">
      <div data-xh-part="root">
        <span data-xh-part="label">大</span>
        <span data-xh-part="value">86.7</span>
        <span data-xh-part="suffix">%</span>
      </div>
    </xh-statistic>
  </div>
</div>
`;export{e as default};