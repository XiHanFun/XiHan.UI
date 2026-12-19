/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 设计器零件的登记表：全量注册、按需注册与标签到元素类型的映射都从这张表来。元素不在 import 时注册。

import { registerElement } from '@xihan-ui/web-components/authoring'
import { XhDesignerFieldImportElement } from './fields/field-import-element'
import { XhDesignerFrameElement } from './frame/frame-element'
import { XhDesignerHistoryElement } from './history/history-element'
import { XhDesignerIssuesElement } from './issues/issues-element'
import { XhDesignerJsonEditorElement } from './json-editor/json-editor-element'
import { XhDesignerMinimapElement } from './minimap/minimap-element'
import { XhDesignerOutlineElement } from './outline/outline-element'
import { XhDesignerPaletteElement } from './palette/palette-element'
import { XhDesignerPropertiesElement } from './properties/properties-element'
import { XhDesignerRulerElement } from './ruler/ruler-element'
import { XhDesignerSettingsElement } from './settings/settings-element'
import { XhDesignerTourElement } from './tour/tour-element'
import { XhDesignerTransformElement } from './transform/transform-element'

/** 零件元素类：可以带一个注册它用到的库内元素的静态方法。 */
interface ShellElementClass extends CustomElementConstructor {
  defineDependencies?: () => void
}

/** 标签名 → 元素类。 */
export const DESIGNER_SHELL_ELEMENTS = {
  'xh-designer-properties': XhDesignerPropertiesElement,
  'xh-designer-issues': XhDesignerIssuesElement,
  'xh-designer-minimap': XhDesignerMinimapElement,
  'xh-designer-palette': XhDesignerPaletteElement,
  'xh-designer-outline': XhDesignerOutlineElement,
  'xh-designer-history': XhDesignerHistoryElement,
  'xh-designer-transform': XhDesignerTransformElement,
  'xh-designer-ruler': XhDesignerRulerElement,
  'xh-designer-frame': XhDesignerFrameElement,
  'xh-designer-settings': XhDesignerSettingsElement,
  'xh-designer-field-import': XhDesignerFieldImportElement,
  'xh-designer-json-editor': XhDesignerJsonEditorElement,
  'xh-designer-tour': XhDesignerTourElement,
} as const satisfies Readonly<Record<`xh-designer-${string}`, ShellElementClass>>

/** 标签名 → 元素实例类型。 */
export type DesignerShellTagMap = { [K in keyof typeof DESIGNER_SHELL_ELEMENTS]: InstanceType<(typeof DESIGNER_SHELL_ELEMENTS)[K]> }

/** 先注册这个元素依赖的其它元素，再登记它自己 */
function register(tag: string, ctor: ShellElementClass): void {
  ctor.defineDependencies?.()
  registerElement(tag, ctor)
}

/** 按需注册一个零件（连同它用到的库内元素）；重复注册同一个类不报错，同名注册了别的类时抛错。 */
export function defineDesignerShellElement<K extends keyof DesignerShellTagMap>(tag: K, ctor: (new () => DesignerShellTagMap[K]) & ShellElementClass): void {
  register(tag, ctor)
}

/** 注册全部零件；重复调用不报错。 */
export function defineDesignerShell(): void {
  for (const [tag, ctor] of Object.entries<ShellElementClass>(DESIGNER_SHELL_ELEMENTS))
    register(tag, ctor)
}
