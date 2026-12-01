var e=`<!-- 点击查看大图 | 写上 preview，图片就是一颗打开大图预览的按钮：点击或聚焦后按 Enter / Space 打开，预览层里可以缩放、旋转与翻转，关上后焦点回到图片 -->
<!-- 预览层由元素自己生成：遮罩、大图、工具条与关闭钮都不用写 -->
<xh-image src="/images/image-cropper-landscape.svg" alt="清晨的山谷与湖泊" preview>
  <div data-xh-part="root" style="--xh-image-w: 200px; --xh-image-ratio: 3 / 2">
    <img data-xh-part="image" />
    <div data-xh-part="fallback">加载中</div>
  </div>
</xh-image>
`;export{e as default};