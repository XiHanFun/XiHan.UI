var e=`<!-- 为通知配声 | withNotificationSound 包一层现成服务，调用点无需修改；loading 不发声，转为 success 时才发声 -->
<div style="display: flex; flex-wrap: wrap; gap: 8px">
  <xh-button id="sound-toast-upload" variant="solid">
    <button data-xh-part="root">上传（静默转成功才响）</button>
  </xh-button>
  <xh-button id="sound-toast-success" variant="outline">
    <button data-xh-part="root">success</button>
  </xh-button>
  <xh-button id="sound-toast-warning" variant="outline">
    <button data-xh-part="root">warning</button>
  </xh-button>
  <xh-button id="sound-toast-danger" variant="outline">
    <button data-xh-part="root">danger</button>
  </xh-button>
</div>

<script type="module">
  import { createNotificationService } from "@xihan-ui/web-components/services";
  import { withNotificationSound } from "@xihan-ui/web-components/sound";

  // 包一层现成的服务，调用点照旧
  const toast = withNotificationSound(createNotificationService({ preset: "toast", placement: "top" }));

  document.getElementById("sound-toast-upload").addEventListener("click", () => {
    const id = toast.loading("上传中");
    setTimeout(() => toast.update(id, { loading: false, tone: "success", title: "上传完成" }), 1200);
  });
  document.getElementById("sound-toast-success").addEventListener("click", () => toast.success("已保存"));
  document.getElementById("sound-toast-warning").addEventListener("click", () => toast.warning("磁盘快满了"));
  document.getElementById("sound-toast-danger").addEventListener("click", () => toast.danger("同步失败，稍后自动重试"));
<\/script>
`;export{e as default};