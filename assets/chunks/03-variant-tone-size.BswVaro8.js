var e=`<!-- 形态、语气与尺寸 | variant 设置正文、辅助、强调与代码样式，链接另用 link 部件；tone 使用语义颜色；size 设置正文大小 -->
<div style="display: grid; gap: var(--xh-space-8)">
  <xh-typography>
    <div data-xh-part="root">
      <p data-xh-part="paragraph">默认正文</p>
      <p data-xh-part="paragraph"><span data-xh-part="text" variant="muted">辅助信息</span></p>
      <p data-xh-part="paragraph"><span data-xh-part="text" variant="strong">重要内容</span></p>
      <p data-xh-part="paragraph"><code data-xh-part="text" variant="code">pnpm add @xihan-ui/web-components</code></p>
      <p data-xh-part="paragraph"><a data-xh-part="link" href="#">查看文档</a></p>
    </div>
  </xh-typography>

  <xh-typography>
    <div data-xh-part="root">
      <p data-xh-part="paragraph">
        <span data-xh-part="text" tone="brand">品牌</span>
      </p>
      <p data-xh-part="paragraph">
        <span data-xh-part="text" tone="success">成功</span>
      </p>
      <p data-xh-part="paragraph">
        <span data-xh-part="text" tone="warning">警告</span>
      </p>
      <p data-xh-part="paragraph">
        <span data-xh-part="text" tone="danger">危险</span>
      </p>
      <p data-xh-part="paragraph">
        <span data-xh-part="text" tone="info">信息</span>
      </p>
    </div>
  </xh-typography>

  <div style="display: flex; flex-direction: column; gap: var(--xh-space-6)">
    <xh-typography size="sm">
      <div data-xh-part="root">
        <p data-xh-part="paragraph">小号正文</p>
      </div>
    </xh-typography>

    <xh-typography>
      <div data-xh-part="root">
        <p data-xh-part="paragraph">默认正文</p>
      </div>
    </xh-typography>

    <xh-typography size="lg">
      <div data-xh-part="root">
        <p data-xh-part="paragraph">大号正文</p>
      </div>
    </xh-typography>
  </div>
</div>
`;export{e as default};