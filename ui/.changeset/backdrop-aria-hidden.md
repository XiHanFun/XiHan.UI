---
'@xihan-ui/headless': patch
'@xihan-ui/vue': patch
'@xihan-ui/react': patch
'@xihan-ui/web-components': patch
---

Dialog、Drawer、Command 的遮罩与 ImageViewer、Tour 一样自己带 `aria-hidden="true"`：遮罩是纯装饰，从打开的第一帧起就不进可及树，不再等模态层把面板以外的内容藏起时才顺带藏它。三端在受控打开那一帧的属性因此一致。
