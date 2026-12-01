var e=`<!-- 语气、尺寸与状态 | tone 决定选中描边与选中徽标用哪族颜色，格子边长随控件行高分三档；禁用整组置灰，只读只阻止落值不阻止焦点，无效把描边转为警示色 -->
<!-- 十二组结构相同，只有 tone / size / 状态不同：由脚本铺出来，免得同一段标记抄十二遍 -->
<div style="display: flex; flex-direction: column; gap: var(--xh-space-6)">
  <div id="swatch-picker-tones" style="display: flex; flex-wrap: wrap; gap: var(--xh-space-6)"></div>
  <div id="swatch-picker-sizes" style="display: flex; flex-wrap: wrap; gap: var(--xh-space-6); align-items: flex-start"></div>
  <div id="swatch-picker-states" style="display: flex; flex-wrap: wrap; gap: var(--xh-space-6)"></div>
</div>

<script type="module">
  const swatches = [
    { value: "#e11d48", label: "玫红" },
    { value: "#f59e0b", label: "琥珀" },
    { value: "#10b981", label: "翠绿" },
    { value: "#3b82f6", label: "天蓝" },
  ];
  function item(value) {
    const el = document.createElement("div");
    el.setAttribute("data-xh-part", "item");
    el.setAttribute("value", value);
    for (const [tag, part] of [["input", "hidden-input"], ["span", "swatch"], ["span", "indicator"]]) {
      const node = document.createElement(tag);
      node.setAttribute("data-xh-part", part);
      el.append(node);
    }
    return el;
  }
  function build(labelText, attrs, initial) {
    const picker = document.createElement("xh-color-swatch-picker");
    for (const [name, value] of Object.entries(attrs))
      picker.setAttribute(name, value);
    if (initial)
      picker.setAttribute("default-value", initial);
    const root = document.createElement("div");
    root.setAttribute("data-xh-part", "root");
    const label = document.createElement("span");
    label.setAttribute("data-xh-part", "label");
    label.textContent = labelText;
    root.append(label, ...swatches.map(s => item(s.value)));
    picker.append(root);
    return picker;
  }
  // 读屏念的名字从数据里查，数据只走 property；升级后再交，免得落在升级前的实例上
  function mount(host, picker) {
    host.append(picker);
    picker.swatches = swatches;
  }
  const tones = document.getElementById("swatch-picker-tones");
  for (const tone of ["brand", "neutral", "success", "warning", "danger", "info"])
    mount(tones, build(tone, { tone, size: "sm" }, "#f59e0b"));
  const sizes = document.getElementById("swatch-picker-sizes");
  for (const size of ["sm", "md", "lg"])
    mount(sizes, build(size, { size }, "#3b82f6"));
  const states = document.getElementById("swatch-picker-states");
  mount(states, build("禁用", { disabled: "" }, "#10b981"));
  mount(states, build("只读", { "read-only": "" }, "#10b981"));
  mount(states, build("必填未选", { invalid: "", required: "" }));
<\/script>
`;export{e as default};