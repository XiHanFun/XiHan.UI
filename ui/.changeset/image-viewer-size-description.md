---
'@xihan-ui/headless': patch
'@xihan-ui/react': patch
'@xihan-ui/web-components': patch
---

**修正** ImageViewer 的 `size` 说明三端一致：翻页钮与关闭钮随它取控件高（28 / 32 / 36px 圆形，紧凑档各低 4px），工具条按钮不随它变；React 与 Web Components 里原先写的 32 / 40 / 48px 与「关闭钮低一档」都不对。
