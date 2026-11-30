---
'@xihan-ui/headless': patch
'@xihan-ui/vue': patch
'@xihan-ui/react': patch
'@xihan-ui/web-components': patch
---

Menu 持有焦点的条目离开 DOM 时，与 ContextMenu 同一套重挑：指针打开的菜单（本次意图为 none）也就地落到首个可停留条目上，不再留空；此前没有锚点时收到的离场通知按误报处理，不再凭空补一个锚点。
