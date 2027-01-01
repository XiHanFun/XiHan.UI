# @xihan-ui/designer-kit

## 6.4.0

### Patch Changes

- @xihan-ui/core@6.4.0
  - @xihan-ui/expression@6.4.0
  - @xihan-ui/pointer@6.4.0
  - @xihan-ui/viz@6.4.0

## 6.3.5

### Patch Changes

- @xihan-ui/core@6.3.5
  - @xihan-ui/expression@6.3.5
  - @xihan-ui/pointer@6.3.5
  - @xihan-ui/viz@6.3.5

## 6.3.4

### Patch Changes

- @xihan-ui/core@6.3.4
  - @xihan-ui/expression@6.3.4
  - @xihan-ui/pointer@6.3.4
  - @xihan-ui/viz@6.3.4

## 6.3.3

### Patch Changes

- Updated dependencies [33366c3]
  - @xihan-ui/core@6.3.3
  - @xihan-ui/expression@6.3.3
  - @xihan-ui/pointer@6.3.3
  - @xihan-ui/viz@6.3.3

## 6.3.2

### Patch Changes

- Updated dependencies [e6e77fe]
- Updated dependencies [ed33419]
  - @xihan-ui/core@6.3.2
  - @xihan-ui/expression@6.3.2
  - @xihan-ui/pointer@6.3.2
  - @xihan-ui/viz@6.3.2

## 6.3.1

### Patch Changes

- @xihan-ui/core@6.3.1
  - @xihan-ui/expression@6.3.1
  - @xihan-ui/pointer@6.3.1
  - @xihan-ui/viz@6.3.1

## 6.3.0

### Minor Changes

- 2686556: **调整** 设计器属性面板排得更紧凑：标题在控件左边，数字、开关与颜色占半行、相邻两条并排（X 与 Y、宽与高各占一行），没有错误时不再留空行；条件树一条筛选条件占两行；JSON 框空着时两行高；头部的标题与操作排在一行。属性描述可以用 `span` 指定占半行还是整行；复合编辑器用新的 `createPropertyFieldGrid` 排出同样的字段区。标题列的上限与控件列的下限在 `--xh-designer-properties-label-max`、`--xh-designer-properties-control-min` 上调。

### Patch Changes

- @xihan-ui/core@6.3.0
  - @xihan-ui/expression@6.3.0
  - @xihan-ui/pointer@6.3.0
  - @xihan-ui/viz@6.3.0

## 6.2.1

### Patch Changes

- @xihan-ui/core@6.2.1
  - @xihan-ui/expression@6.2.1
  - @xihan-ui/pointer@6.2.1
  - @xihan-ui/viz@6.2.1

## 6.2.0

### Patch Changes

- 36bc7d3: **修复** `dataFieldsFromJsonSchema` 把 `oneOf` / `anyOf` 里只在一支必填的字段也标成必填：「刷卡或转账」二选一时卡号与账号会同时必填，只写 `required` 表示「至少给一个」时第一支被当成必填。现在每一支都必填的才算必填，节点自己写的照算。
- Updated dependencies [25bcb84]
- Updated dependencies [53e6b85]
- Updated dependencies [0783dbb]
  - @xihan-ui/core@6.2.0
  - @xihan-ui/expression@6.2.0
  - @xihan-ui/pointer@6.2.0
  - @xihan-ui/viz@6.2.0

## 6.1.1

### Patch Changes

- @xihan-ui/core@6.1.1
  - @xihan-ui/expression@6.1.1
  - @xihan-ui/pointer@6.1.1
  - @xihan-ui/viz@6.1.1

## 6.1.0

### Patch Changes

- Updated dependencies [86f9bda]
- Updated dependencies [0e376ac]
- Updated dependencies [c822c5d]
- Updated dependencies [9382d26]
- Updated dependencies [2afe5b9]
  - @xihan-ui/core@6.1.0
  - @xihan-ui/pointer@6.1.0
  - @xihan-ui/expression@6.1.0
  - @xihan-ui/viz@6.1.0

## 6.0.1

### Patch Changes

- @xihan-ui/core@6.0.1
- @xihan-ui/pointer@6.0.1
- @xihan-ui/viz@6.0.1
- @xihan-ui/expression@6.0.1

## 6.0.0

### Patch Changes

- Updated dependencies [9f50e33]
- Updated dependencies [dee22c1]
- Updated dependencies [811bb32]
- Updated dependencies [5537b56]
- Updated dependencies [5ba3d59]
- Updated dependencies [48040b7]
- Updated dependencies [1fc27fc]
- Updated dependencies [cea471e]
- Updated dependencies [1025f14]
- Updated dependencies [d67a674]
- Updated dependencies [a1e6505]
- Updated dependencies [e2518f7]
- Updated dependencies [f0612bb]
- Updated dependencies [7660490]
- Updated dependencies [4d9bfdf]
- Updated dependencies [2a3dd33]
- Updated dependencies [b343f29]
- Updated dependencies [e1edb3a]
- Updated dependencies [62a14c1]
- Updated dependencies [1ccf30a]
- Updated dependencies [3b4d4a6]
- Updated dependencies [57e60da]
  - @xihan-ui/core@6.0.0
  - @xihan-ui/pointer@6.0.0
  - @xihan-ui/viz@6.0.0
  - @xihan-ui/expression@6.0.0

## 5.7.1

### Patch Changes

- @xihan-ui/core@5.7.1
- @xihan-ui/pointer@5.7.1
- @xihan-ui/viz@5.7.1
- @xihan-ui/expression@5.7.1

## 5.7.0

### Patch Changes

- @xihan-ui/core@5.7.0
- @xihan-ui/pointer@5.7.0
- @xihan-ui/viz@5.7.0
- @xihan-ui/expression@5.7.0

## 5.6.0

### Patch Changes

- @xihan-ui/core@5.6.0
- @xihan-ui/pointer@5.6.0
- @xihan-ui/viz@5.6.0
- @xihan-ui/expression@5.6.0

## 5.5.2

### Patch Changes

- @xihan-ui/core@5.5.2
- @xihan-ui/pointer@5.5.2
- @xihan-ui/viz@5.5.2
- @xihan-ui/expression@5.5.2

## 5.5.1

### Patch Changes

- @xihan-ui/core@5.5.1
- @xihan-ui/pointer@5.5.1
- @xihan-ui/viz@5.5.1
- @xihan-ui/expression@5.5.1

## 5.5.0

### Patch Changes

- Updated dependencies [57ea77d]
- Updated dependencies [6c4a1ef]
- Updated dependencies [fed475a]
- Updated dependencies [d25f9a5]
  - @xihan-ui/core@5.5.0
  - @xihan-ui/pointer@5.5.0
  - @xihan-ui/viz@5.5.0
  - @xihan-ui/expression@5.5.0

## 5.4.1

### Patch Changes

- @xihan-ui/core@5.4.1
- @xihan-ui/pointer@5.4.1
- @xihan-ui/viz@5.4.1
- @xihan-ui/expression@5.4.1

## 5.4.0

### Patch Changes

- @xihan-ui/core@5.4.0
- @xihan-ui/pointer@5.4.0
- @xihan-ui/viz@5.4.0
- @xihan-ui/expression@5.4.0

## 5.3.0

### Patch Changes

- Updated dependencies [409e204]
- Updated dependencies [16b693f]
- Updated dependencies [35c0b95]
  - @xihan-ui/core@5.3.0
  - @xihan-ui/pointer@5.3.0
  - @xihan-ui/viz@5.3.0
  - @xihan-ui/expression@5.3.0

## 5.2.0

### Patch Changes

- Updated dependencies [a7f81af]
- Updated dependencies [dc1ce08]
- Updated dependencies [f922b2f]
- Updated dependencies [fb9d04b]
- Updated dependencies [4331267]
  - @xihan-ui/core@5.2.0
  - @xihan-ui/pointer@5.2.0
  - @xihan-ui/viz@5.2.0
  - @xihan-ui/expression@5.2.0

## 5.1.0

### Patch Changes

- Updated dependencies [eba48ba]
  - @xihan-ui/core@5.1.0
  - @xihan-ui/pointer@5.1.0
  - @xihan-ui/viz@5.1.0
  - @xihan-ui/expression@5.1.0

## 5.0.0

### Minor Changes

- d8f7e56: 首次发布：画布式设计器的公共内核。撤销重做历史栈（可列出步骤、跳到某一步）、按 JSON 路径的编辑操作、文档内唯一 id、剪贴板数据、可绑定字段树、视口平移缩放、对齐吸附与参考线、多选对齐与等距分布、框选、旋转与命中、变换控制柄、网格布局、合并单元格的表格、标尺、长度单位与纸张预设，以及属性描述与结构校验、设计器扩展的登记与装卸。都写成与文档形状无关的纯函数，各设计器只需提供自己的文档模型与编辑操作。用法见文档站「设计器内核」。

### Patch Changes

- Updated dependencies [7afc700]
- Updated dependencies [12026b1]
- Updated dependencies [0597fe4]
- Updated dependencies [b2d035f]
- Updated dependencies [8e5cb14]
- Updated dependencies [b1cec7e]
- Updated dependencies [a2eff7c]
- Updated dependencies [618b354]
- Updated dependencies [6c6a669]
- Updated dependencies [2f1f032]
- Updated dependencies [88a9bfa]
- Updated dependencies [6c7b077]
- Updated dependencies [b977c24]
- Updated dependencies [e97f80a]
- Updated dependencies [26c5a1f]
- Updated dependencies [bd8c498]
- Updated dependencies [0ad19a5]
- Updated dependencies [ee8a148]
- Updated dependencies [9e56caf]
- Updated dependencies [9553398]
- Updated dependencies [2dd6d2f]
- Updated dependencies [89fa2e4]
- Updated dependencies [e5bef70]
- Updated dependencies [fc568ed]
- Updated dependencies [a4b5d20]
- Updated dependencies [c151baf]
- Updated dependencies [3170011]
- Updated dependencies [d8f7e56]
- Updated dependencies [def27eb]
- Updated dependencies [8e8108e]
- Updated dependencies [2b8f101]
- Updated dependencies [1c1616d]
- Updated dependencies [dd04e26]
- Updated dependencies [85f6ab9]
- Updated dependencies [1ac7d41]
- Updated dependencies [d4f17ae]
- Updated dependencies [545df81]
- Updated dependencies [14807fb]
- Updated dependencies [2a07e44]
- Updated dependencies [7c012a8]
- Updated dependencies [7114660]
- Updated dependencies [543b66f]
- Updated dependencies [8c15a6f]
- Updated dependencies [c833fbd]
  - @xihan-ui/core@5.0.0
  - @xihan-ui/viz@5.0.0
  - @xihan-ui/expression@5.0.0
  - @xihan-ui/pointer@5.0.0
