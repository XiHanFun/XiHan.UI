import type { Component } from "vue";
import { defineXiHanTheme } from "@xihanfun/vitepress-theme";
import { defineAsyncComponent, h } from "vue";
import XhComponentCard from "./XhComponentCard.vue";
import XhDemo from "./XhDemo.vue";
import XhFrameworkSwitch from "./XhFrameworkSwitch.vue";
import XhThemeDesigner from "./XhThemeDesigner.vue";
import XhTokenBrowser from "./XhTokenBrowser.vue";
import XhTokenSwatches from "./XhTokenSwatches.vue";
import XhTokenTable from "./XhTokenTable.vue";
import XhTokenValue from "./XhTokenValue.vue";
// 示例舞台隔离必须排在皮肤之前：两者选择器同权，同权时后来者胜，皮肤在后才盖得住隔离。
import "./demo-isolation.css";
// 组件默认皮肤：用无层版本。VitePress 自带无层的 button 重置，CSS 级联里无层
// 声明胜过任何有层声明，皮肤若带 @layer 外壳会被整体压掉（见「安装与接入」）。
import "@xihan-ui/styles/index.unlayered.css";
import "./overrides.css";
import "./diagrams/kit/diagram.css";

// 正文配图：diagrams/ 下每个 *Diagram.vue 是一张图，页面里直接写 <XxxDiagram caption="…" />。
// 不用 eager：图按页取，主题块里只留加载器
const diagramModules = import.meta.glob<{ default: Component }>("./diagrams/*Diagram.vue");

export default defineXiHanTheme({
  // 每页正文上方一条取 Markdown 的直链，指向构建期落在同路径的 .md
  pageMarkdown: true,
  slots: {
    // 框架切换器排在站点标题之后，全站一份、所有示例跟着它走
    "nav-bar-content-before": () => h(XhFrameworkSwitch),
    "sidebar-nav-before": () => h(
      "div",
      { class: "xh-framework-mobile" },
      h(XhFrameworkSwitch),
    ),
  },
  enhanceApp(ctx) {
    // 组件页由生成器产出，示例统一写成 <XhDemo src="..." />，这里全局注册
    ctx.app.component("XhComponentCard", XhComponentCard);
    ctx.app.component("XhDemo", XhDemo);
    // 设计一册的色板与令牌表直接读令牌产物，页面里只写前缀或名字
    ctx.app.component("XhTokenSwatches", XhTokenSwatches);
    ctx.app.component("XhTokenTable", XhTokenTable);
    ctx.app.component("XhTokenValue", XhTokenValue);
    // 主题设计器页挂整台工作台
    ctx.app.component("XhThemeDesigner", XhThemeDesigner);
    // 令牌浏览器页挂整张令牌表
    ctx.app.component("XhTokenBrowser", XhTokenBrowser);
    // 配图按文件名注册，组件名就是文件名
    for (const [path, load] of Object.entries(diagramModules)) {
      const name = path.slice(path.lastIndexOf("/") + 1, -".vue".length);
      ctx.app.component(name, defineAsyncComponent(load));
    }
  },
});

// 深浅模式桥接：VitePress 切主题是给 html 加 .dark 类，而组件令牌认的是
// [data-theme]，两者不通的话暗色页面里的组件还在用浅色令牌（白底深字）。
if (typeof window !== "undefined") {
  const root = document.documentElement;
  const syncTheme = (): void => {
    root.dataset.theme = root.classList.contains("dark") ? "dark" : "light";
  };
  syncTheme();
  new MutationObserver(syncTheme).observe(root, {
    attributes: true,
    attributeFilter: ["class"],
  });
}
