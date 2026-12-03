---
'@xihan-ui/pointer': patch
---

**修复** `PinchChange.rotate` 的类型说明原写「逆时针为正」，与实际相反：角度按视口坐标（y 轴向下）取，屏幕上顺时针为正，与 CSS `rotate` 同向。行为未变。
