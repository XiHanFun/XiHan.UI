var e=`<!-- 元素配声 | 按下时发声，默认放在 click 上，提供字符串即指定声音；键盘按 Enter 同样发声，禁用态不发声 -->
<div style="display: flex; flex-wrap: wrap; gap: 8px">
  <xh-button id="sound-press-default" variant="solid">
    <button data-xh-part="root">默认 click</button>
  </xh-button>
  <xh-button id="sound-press-send" variant="outline">
    <button data-xh-part="root">发送</button>
  </xh-button>
  <xh-button id="sound-press-volume" variant="outline">
    <button data-xh-part="root">指定音量</button>
  </xh-button>
  <xh-button id="sound-press-disabled" disabled variant="outline">
    <button data-xh-part="root">禁用不响</button>
  </xh-button>
</div>

<script type="module">
  import { bindSoundOnPress } from "@xihan-ui/web-components/sound";

  // 挂在元素宿主上：里面按钮的 click 冒泡上来就响，返回值是撤销函数
  bindSoundOnPress(document.getElementById("sound-press-default"));
  bindSoundOnPress(document.getElementById("sound-press-send"), "send");
  bindSoundOnPress(document.getElementById("sound-press-volume"), { sound: "toggle-on", volume: 0.6 });
  bindSoundOnPress(document.getElementById("sound-press-disabled"));
<\/script>
`;export{e as default};