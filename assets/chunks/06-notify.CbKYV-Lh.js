var e=`<!-- 每一拍与到期 | tick 每过一个 interval 触发一次，complete 只在到达终点时触发一次；到期的一拍不再触发 tick -->
<xh-timer id="timer-notify" countdown start-value="5000">
  <div data-xh-part="root">
    <div data-xh-part="display">
      <span data-xh-part="item" unit="minutes"></span>
      <span data-xh-part="separator">:</span>
      <span data-xh-part="item" unit="seconds"></span>
    </div>
    <button data-xh-part="control" id="timer-notify-control"></button>
  </div>
</xh-timer>

<p id="timer-notify-log">已经跳了 0 拍</p>

<script type="module">
  const timer = document.getElementById("timer-notify");
  const log = document.getElementById("timer-notify-log");
  const control = document.getElementById("timer-notify-control");
  let ticks = 0;
  let done = false;

  // 起停钮的字归作者写：与读屏名取同一张表，元素换 data-action 时照着换字
  const labels = { start: "开始", pause: "暂停", resume: "继续", reset: "重置" };
  timer.translations = labels;
  const paintControl = () => {
    const text = labels[control.dataset.action] ?? "";
    if (control.textContent !== text) control.textContent = text;
  };
  new MutationObserver(paintControl).observe(control, {
    attributes: true,
    attributeFilter: ["data-action"],
  });
  paintControl();

  const paint = () => {
    log.textContent = \`已经跳了 \${ticks} 拍\${done ? "，到点了" : ""}\`;
  };

  timer.addEventListener("tick", () => {
    ticks += 1;
    paint();
  });

  timer.addEventListener("complete", () => {
    done = true;
    paint();
  });

  // 按钮本身归组件管起停，这里只把计数一起归零
  control.addEventListener("click", () => {
    ticks = 0;
    done = false;
    paint();
  });
<\/script>
`;export{e as default};