var e=`<!-- 加载 | 点击后进入 loading：保留按钮标签，完成前阻止重复操作 -->
<xh-button id="button-loading-trigger">
  <button data-xh-part="root">
    <span data-xh-part="indicator"></span>
    <span data-xh-part="label">保存</span>
  </button>
</xh-button>

<script type="module">
  const button = document.getElementById("button-loading-trigger");
  button.addEventListener("click", async () => {
    button.loading = true;
    await new Promise((resolve) => setTimeout(resolve, 1200));
    button.loading = false;
  });
<\/script>
`;export{e as default};