/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 可选部件在不在场：浮层与提示类组件只引用在场的标题与说明，面板再按正文段与关闭钮排版。

/** 标题与说明两个可选部件在不在场，由适配器统计；某一项省略即按在场处理（服务端直出与挂载前）。 */
export interface TitleDescriptionParts {
  title?: boolean
  description?: boolean
}

/** 面板里的可选部件在不在场：标题与说明之外，再加正文段与角上的关闭钮；某一项省略同样按在场处理。 */
export interface PanelParts extends TitleDescriptionParts {
  /** 正文段：在场时面板分成头、正文、尾三段，由正文自己滚。 */
  body?: boolean
  /** 角上的关闭钮：在场时标题让出那块角。 */
  closeTrigger?: boolean
}
