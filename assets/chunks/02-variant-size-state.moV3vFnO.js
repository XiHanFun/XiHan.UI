var e=`<!-- 形态、尺寸与状态 | variant 设置按钮外观，size 分小、中、大三档，disabled 标出暂时不可执行的操作 -->
<div style="display: flex; flex-direction: column; align-items: center; gap: var(--xh-space-4)">
  <div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: var(--xh-space-3)">
    <xh-button variant="solid">
      <button data-xh-part="root">主要</button>
    </xh-button>
    <xh-button variant="subtle">
      <button data-xh-part="root">次要</button>
    </xh-button>
    <xh-button variant="outline">
      <button data-xh-part="root">线框</button>
    </xh-button>
    <xh-button variant="ghost">
      <button data-xh-part="root">幽灵</button>
    </xh-button>
    <xh-button variant="dashed">
      <button data-xh-part="root">虚线</button>
    </xh-button>
    <xh-button variant="link">
      <button data-xh-part="root">链接</button>
    </xh-button>
  </div>

  <div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: var(--xh-space-3)">
    <xh-button size="sm">
      <button data-xh-part="root">小尺寸</button>
    </xh-button>
    <xh-button>
      <button data-xh-part="root">中尺寸</button>
    </xh-button>
    <xh-button size="lg">
      <button data-xh-part="root">大尺寸</button>
    </xh-button>
  </div>

  <div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: var(--xh-space-3)">
    <xh-button disabled><button data-xh-part="root">主要操作</button></xh-button>
    <xh-button disabled variant="subtle"><button data-xh-part="root">次要操作</button></xh-button>
    <xh-button disabled variant="outline"><button data-xh-part="root">线框按钮</button></xh-button>
    <xh-button disabled variant="ghost"><button data-xh-part="root">幽灵按钮</button></xh-button>
  </div>
</div>
`;export{e as default};