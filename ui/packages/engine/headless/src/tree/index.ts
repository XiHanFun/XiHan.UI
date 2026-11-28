/*
 * Copyright (c) 2021-Present XiHanFun and contributors.
 * Licensed under the MIT License. See LICENSE in the project root for license information.
 */

// 导出 tree 模块的公共接口。

export { expandableBranches } from '../shared/collection/expand-all'
export { treeAnatomy, treeBranchQuery, treeItemQuery } from './tree.anatomy'
export { connectTree } from './tree.connect'
export { isSelfOrDescendant, isTreeDropAllowed, treeMoveCommand, treeMoveIntentFromKey, treeMoveOf } from './tree.drag'
export { treeKeyboard } from './tree.keyboard'
export { flattenTree, indexTree, treeMachine } from './tree.machine'
export { treeMeta } from './tree.meta'
export { treeStructure } from './tree.structure'
export type { TreeStructureOptions } from './tree.structure'
export type { TreeApi, TreeBranchLoadDetails, TreeBranchLoadErrorDetails, TreeBranchLoadSnapshot, TreeBranchLoadStartDetails, TreeBranchLoadStatus, TreeCheckedChangeDetails, TreeExpandedValueChangeDetails, TreeFilter, TreeFocusModel, TreeLoadChildrenRequest, TreeNode, TreeNodeMeta, TreeNodeMoveDetails, TreeNodeProps, TreePressedPart, TreeRefs, TreeSchema, TreeSelectionChangeDetails, TreeSelectionMode, TreeTranslations, TreeVisibleNode } from './tree.types'
