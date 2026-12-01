var e=`<!-- 语气与尺寸 | tone 为图标区上语气色，与全库同一根轴，绘制什么图标仍由作者放置；size 只改变留白与字号，语义不变，不传即 md -->
<div style="display: flex; flex-direction: column; gap: var(--xh-space-8)">
  <!-- 随页面一起出现的静态结果，不是就地更新的活区，所以关掉播报 -->
  <div style="display: flex; flex-wrap: wrap; align-items: flex-start; gap: var(--xh-space-4)">
    <xh-empty-state tone="success" live="off" size="sm">
      <div data-xh-part="root" style="inline-size: 200px">
        <span data-xh-part="indicator"><svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12.5L9.5 18L20 6"/></svg></span>
        <p data-xh-part="title">全部导入成功</p>
        <p data-xh-part="description">128 条记录已入库。</p>
      </div>
    </xh-empty-state>

    <xh-empty-state tone="warning" live="off" size="sm">
      <div data-xh-part="root" style="inline-size: 200px">
        <span data-xh-part="indicator"><svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4L21 20H3Z"/><path d="M12 10V14"/><path d="M12 17.5h.01"/></svg></span>
        <p data-xh-part="title">部分行被跳过</p>
        <p data-xh-part="description">有 6 行缺少必填字段。</p>
      </div>
    </xh-empty-state>

    <xh-empty-state tone="danger" live="off" size="sm">
      <div data-xh-part="root" style="inline-size: 200px">
        <span data-xh-part="indicator"><svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 6L18 18"/><path d="M18 6L6 18"/></svg></span>
        <p data-xh-part="title">导入没有完成</p>
        <p data-xh-part="description">这次改动已经整体回滚。</p>
      </div>
    </xh-empty-state>

    <xh-empty-state tone="info" live="off" size="sm">
      <div data-xh-part="root" style="inline-size: 200px">
        <span data-xh-part="indicator"><svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11V16.5"/><path d="M12 7.5h.01"/></svg></span>
        <p data-xh-part="title">任务已排队</p>
        <p data-xh-part="description">前面还有 3 个任务在跑。</p>
      </div>
    </xh-empty-state>
  </div>

  <div style="display: flex; flex-wrap: wrap; align-items: flex-start; gap: var(--xh-space-4)">
    <xh-empty-state size="sm">
      <div data-xh-part="root" style="inline-size: 220px">
        <span data-xh-part="indicator">∅</span>
        <p data-xh-part="title">sm</p>
        <p data-xh-part="description">塞进侧栏或卡片里的那一档。</p>
      </div>
    </xh-empty-state>

    <xh-empty-state>
      <div data-xh-part="root" style="inline-size: 220px">
        <span data-xh-part="indicator">∅</span>
        <p data-xh-part="title">md</p>
        <p data-xh-part="description">缺省档，列表与表格用它。</p>
      </div>
    </xh-empty-state>

    <xh-empty-state size="lg">
      <div data-xh-part="root" style="inline-size: 220px">
        <span data-xh-part="indicator">∅</span>
        <p data-xh-part="title">lg</p>
        <p data-xh-part="description">整页只有这一块时用它。</p>
      </div>
    </xh-empty-state>
  </div>
</div>
`;export{e as default};