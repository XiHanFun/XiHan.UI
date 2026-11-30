---
'@xihan-ui/core': minor
'@xihan-ui/vue': patch
'@xihan-ui/react': patch
'@xihan-ui/web-components': patch
---

**新增** 三个适配器运行时共用的几样小件：`createLazyChunk(load, onLoaded?)`（按需块：只取一次、失败不缓存、首次交互预取不报错）、`createServiceFormResetBridge(getService, getNode)`（宿主表单重置转成机器的 `FORM.RESET`，机器已启动才发）、`createFixedIdGenerator(base)`（基名由宿主给定的 id 生成器），以及 `@xihan-ui/core/metadata` 的 `startRuntimeHost(name, version, { banner? })`（登记宿主、dev 下核对锁步版本，同一适配器只做一次）。浮层滚动条的按需块加载器、表单重置桥的三个回调、宿主登记与锁步核对、id 模板原先三端各写一份，现在都建在这几样上，行为不变。
