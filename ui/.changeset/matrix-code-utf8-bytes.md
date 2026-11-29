---
'@xihan-ui/headless': patch
---

**内部整理** 四种二维码制（QR、Data Matrix、Aztec、PDF417）的编码器各带一份逐字相同的 UTF-8 取字节函数，收进 `matrix-code/bytes.ts` 共用，行为不变。
