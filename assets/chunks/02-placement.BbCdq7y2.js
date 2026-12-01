var e=`<!-- 落位 | notification 的 placement 决定堆叠缺省贴视口的哪个角，单条通知自带 placement 即覆盖它；placements 报告当前有条目的位置，一个位置一个堆叠 -->
<xh-notification id="notification-placement" placement="top-end" duration="8000">
  <div data-xh-part="root">
    <xh-button size="sm" variant="outline" data-default>
      <button data-xh-part="root">按缺省落位</button>
    </xh-button>
    <xh-button size="sm" variant="outline" data-spot="top-start" data-label="左上">
      <button data-xh-part="root">弹到左上</button>
    </xh-button>
    <xh-button size="sm" variant="outline" data-spot="bottom" data-label="正下">
      <button data-xh-part="root">弹到正下</button>
    </xh-button>
    <span data-demo-output>眼下有条目的位置：<span id="notification-placement-list">（无）</span></span>

    <!-- 一个位置一摞，group 自带 placement 声明自己是哪一个 -->
    <div data-xh-part="group" placement="top-start"></div>
    <div data-xh-part="group" placement="top-end"></div>
    <div data-xh-part="group" placement="bottom"></div>
  </div>
</xh-notification>

<template id="notification-placement-template">
  <xh-notification-item>
    <div data-xh-part="item">
      <span data-xh-part="item-indicator"></span>
      <div data-xh-part="item-content">
        <div data-xh-part="item-title"></div>
        <div data-xh-part="item-description"></div>
      </div>
      <button data-xh-part="item-close-trigger"></button>
    </div>
  </xh-notification-item>
</template>

<script type="module">
  const notification = document.getElementById("notification-placement");
  const groups = [...notification.querySelectorAll('[data-xh-part="group"]')];
  const template = document.getElementById("notification-placement-template");
  const list = document.getElementById("notification-placement-list");
  const translations = { close: "关闭" };

  // 每一摞各按自己的位置取条目，各排各的队
  function render() {
    for (const group of groups) {
      const items = notification.getItemsByPlacement(group.getAttribute("placement"));
      const alive = new Set(items.map((item) => item.id));
      for (const node of [...group.children]) {
        if (!alive.has(node.itemId)) {
          node.remove();
        }
      }
      for (const item of items) {
        let node = [...group.children].find((el) => el.itemId === item.id);
        if (!node) {
          node = document.importNode(template.content.firstElementChild, true);
          node.itemId = item.id;
          node.translations = translations;
          group.append(node);
        }
        node.titleText = item.title;
        node.description = item.description;
        node.tone = item.tone;
        node.loading = item.loading;
        node.duration = item.duration;
        node.closable = item.closable;
      }
    }
    list.textContent = notification.placements.join("、") || "（无）";
  }

  notification.addEventListener("items-change", render);

  // 不写 placement 就落在 notification 的缺省位
  notification.querySelector("[data-default]").addEventListener("click", () => {
    notification.create({
      title: "落在缺省位",
      description: "没写 placement，取 notification 的 top-end",
    });
  });

  for (const button of notification.querySelectorAll("[data-spot]")) {
    button.addEventListener("click", () => {
      notification.create({
        placement: button.dataset.spot,
        title: \`落在\${button.dataset.label}\`,
        description: "每个位置各排各的队，互不挤占",
      });
    });
  }
<\/script>
`;export{e as default};