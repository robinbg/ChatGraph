/**
 * Global state management using Zustand
 */

import { create } from 'zustand';
import type { ConversationGraph, GraphNode } from '../types';

interface GraphStore {
  // Current conversation
  currentGraph: ConversationGraph | null;
  setCurrentGraph: (graph: ConversationGraph | null) => void;

  // UI state
  selectedNodeIds: Set<string>;
  setSelectedNodeIds: (ids: Set<string>) => void;
  toggleNodeSelection: (id: string) => void;
  clearSelection: () => void;

  hoveredNodeId: string | null;
  setHoveredNodeId: (id: string | null) => void;

  // Merge mode
  isMergeMode: boolean;
  setMergeMode: (enabled: boolean) => void;

  // Node creation
  isCreatingNode: boolean;
  createNodeParentIds: string[];
  startNodeCreation: (parentIds: string[]) => void;
  cancelNodeCreation: () => void;

  // Helper functions
  getNode: (id: string) => GraphNode | undefined;
  getAncestors: (id: string) => GraphNode[];
  getDescendants: (id: string) => GraphNode[];
}

export const useGraphStore = create<GraphStore>((set, get) => ({
  // State
  currentGraph: null,
  selectedNodeIds: new Set(),
  hoveredNodeId: null,
  isMergeMode: false,
  isCreatingNode: false,
  createNodeParentIds: [],

  // Actions
  setCurrentGraph: (graph) => set({ currentGraph: graph }),

  setSelectedNodeIds: (ids) => set({ selectedNodeIds: ids }),

  toggleNodeSelection: (id) =>
    set((state) => {
      const newSet = new Set(state.selectedNodeIds);
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      return { selectedNodeIds: newSet };
    }),

  clearSelection: () => set({ selectedNodeIds: new Set() }),

  setHoveredNodeId: (id) => set({ hoveredNodeId: id }),

  setMergeMode: (enabled) =>
    set({
      isMergeMode: enabled,
      selectedNodeIds: enabled ? new Set() : new Set(),
    }),

  startNodeCreation: (parentIds) =>
    set({
      isCreatingNode: true,
      createNodeParentIds: parentIds,
    }),

  cancelNodeCreation: () =>
    set({
      isCreatingNode: false,
      createNodeParentIds: [],
    }),

  // Helpers
  getNode: (id) => {
    const graph = get().currentGraph;
    return graph?.nodes.find((n) => n.id === id);
  },

  getAncestors: (id) => {
    const graph = get().currentGraph;
    if (!graph) return [];

    const ancestors: GraphNode[] = [];
    const visited = new Set<string>();

    function traverse(nodeId: string) {
      if (visited.has(nodeId)) return;
      visited.add(nodeId);

      const node = graph.nodes.find((n) => n.id === nodeId);
      if (!node) return;

      for (const parentId of node.parentIds) {
        const parent = graph.nodes.find((n) => n.id === parentId);
        if (parent) {
          ancestors.push(parent);
          traverse(parentId);
        }
      }
    }

    traverse(id);
    return ancestors;
  },

  getDescendants: (id) => {
    const graph = get().currentGraph;
    if (!graph) return [];

    const descendants: GraphNode[] = [];
    const visited = new Set<string>();

    function traverse(nodeId: string) {
      if (visited.has(nodeId)) return;
      visited.add(nodeId);

      const node = graph.nodes.find((n) => n.id === nodeId);
      if (!node) return;

      for (const childId of node.children) {
        const child = graph.nodes.find((n) => n.id === childId);
        if (child) {
          descendants.push(child);
          traverse(childId);
        }
      }
    }

    traverse(id);
    return descendants;
  },
}));
