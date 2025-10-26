/**
 * Main Conversation Graph Component
 * Uses ReactFlow for visualization
 */

import { useCallback, useEffect, useMemo } from 'react';
import ReactFlow, {
  Node,
  Edge,
  Controls,
  Background,
  MiniMap,
  useNodesState,
  useEdgesState,
  ConnectionMode,
  Panel,
} from 'reactflow';
import 'reactflow/dist/style.css';

import { ConversationNode } from './ConversationNode';
import { useGraphStore } from '../store/useGraphStore';
import type { GraphNode } from '../types';

const nodeTypes = {
  user: ConversationNode,
  assistant: ConversationNode,
};

interface ConversationGraphProps {
  graphData: {
    nodes: GraphNode[];
    edges: Array<{ source: string; target: string; order: number }>;
  };
}

/**
 * Auto-layout algorithm using Dagre-like approach
 * Simpler version for initial implementation
 */
function layoutNodes(graphNodes: GraphNode[]): Node[] {
  const nodeMap = new Map(graphNodes.map((n) => [n.id, n]));
  const levels = new Map<string, number>();
  const positioned = new Map<string, { x: number; y: number }>();

  // Calculate depth level for each node
  function calculateLevel(nodeId: string, visited = new Set<string>()): number {
    if (levels.has(nodeId)) return levels.get(nodeId)!;
    if (visited.has(nodeId)) return 0; // Cycle detection

    const node = nodeMap.get(nodeId);
    if (!node || node.parentIds.length === 0) {
      levels.set(nodeId, 0);
      return 0;
    }

    visited.add(nodeId);
    const parentLevels = node.parentIds.map((pid) => calculateLevel(pid, visited));
    const level = Math.max(...parentLevels) + 1;
    levels.set(nodeId, level);

    return level;
  }

  // Calculate levels for all nodes
  graphNodes.forEach((node) => calculateLevel(node.id));

  // Group nodes by level
  const nodesByLevel = new Map<number, string[]>();
  levels.forEach((level, nodeId) => {
    if (!nodesByLevel.has(level)) {
      nodesByLevel.set(level, []);
    }
    nodesByLevel.get(level)!.push(nodeId);
  });

  // Position nodes
  const LEVEL_HEIGHT = 200;
  const NODE_WIDTH = 300;
  const HORIZONTAL_SPACING = 100;

  nodesByLevel.forEach((nodeIds, level) => {
    const y = level * LEVEL_HEIGHT;
    const totalWidth = nodeIds.length * NODE_WIDTH + (nodeIds.length - 1) * HORIZONTAL_SPACING;
    let x = -totalWidth / 2;

    nodeIds.forEach((nodeId) => {
      positioned.set(nodeId, { x, y });
      x += NODE_WIDTH + HORIZONTAL_SPACING;
    });
  });

  // Convert to ReactFlow nodes
  return graphNodes.map((node) => {
    const pos = positioned.get(node.id) || { x: 0, y: 0 };

    return {
      id: node.id,
      type: node.role,
      position: pos,
      data: node,
    };
  });
}

export function ConversationGraph({ graphData }: ConversationGraphProps) {
  const { selectedNodeIds, setSelectedNodeIds, hoveredNodeId, setHoveredNodeId } =
    useGraphStore();

  // Layout nodes
  const layoutedNodes = useMemo(() => layoutNodes(graphData.nodes), [graphData.nodes]);

  const [nodes, setNodes, onNodesChange] = useNodesState(layoutedNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  // Update nodes when graph data changes
  useEffect(() => {
    setNodes(layoutedNodes);
  }, [layoutedNodes, setNodes]);

  // Update edges
  useEffect(() => {
    const flowEdges: Edge[] = graphData.edges.map((edge, idx) => ({
      id: `${edge.source}-${edge.target}-${edge.order}`,
      source: edge.source,
      target: edge.target,
      type: 'smoothstep',
      animated: false,
      style: {
        stroke: edge.order > 0 ? '#9333ea' : '#64748b', // Purple for merged edges
        strokeWidth: 2,
      },
    }));

    setEdges(flowEdges);
  }, [graphData.edges, setEdges]);

  // Highlight ancestors on hover
  useEffect(() => {
    if (!hoveredNodeId) {
      setNodes((nds) =>
        nds.map((node) => ({
          ...node,
          style: { ...node.style, opacity: 1 },
        }))
      );
      setEdges((eds) =>
        eds.map((edge) => ({
          ...edge,
          style: { ...edge.style, opacity: 1 },
        }))
      );
      return;
    }

    // Get all ancestors
    const ancestors = new Set<string>();
    const visited = new Set<string>();

    function traverse(nodeId: string) {
      if (visited.has(nodeId)) return;
      visited.add(nodeId);

      const node = graphData.nodes.find((n) => n.id === nodeId);
      if (!node) return;

      node.parentIds.forEach((parentId) => {
        ancestors.add(parentId);
        traverse(parentId);
      });
    }

    ancestors.add(hoveredNodeId);
    traverse(hoveredNodeId);

    // Update node opacity
    setNodes((nds) =>
      nds.map((node) => ({
        ...node,
        style: {
          ...node.style,
          opacity: ancestors.has(node.id) ? 1 : 0.3,
        },
      }))
    );

    // Update edge opacity
    setEdges((eds) =>
      eds.map((edge) => ({
        ...edge,
        style: {
          ...edge.style,
          opacity: ancestors.has(edge.source) && ancestors.has(edge.target) ? 1 : 0.3,
        },
      }))
    );
  }, [hoveredNodeId, graphData.nodes, setNodes, setEdges]);

  const onNodeClick = useCallback(
    (event: React.MouseEvent, node: Node) => {
      if (event.ctrlKey || event.metaKey) {
        // Multi-select
        const newSet = new Set(selectedNodeIds);
        if (newSet.has(node.id)) {
          newSet.delete(node.id);
        } else {
          newSet.add(node.id);
        }
        setSelectedNodeIds(newSet);
      } else {
        // Single select
        setSelectedNodeIds(new Set([node.id]));
      }
    },
    [selectedNodeIds, setSelectedNodeIds]
  );

  const onNodeMouseEnter = useCallback(
    (_event: React.MouseEvent, node: Node) => {
      setHoveredNodeId(node.id);
    },
    [setHoveredNodeId]
  );

  const onNodeMouseLeave = useCallback(() => {
    setHoveredNodeId(null);
  }, [setHoveredNodeId]);

  return (
    <div className="w-full h-full">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeClick={onNodeClick}
        onNodeMouseEnter={onNodeMouseEnter}
        onNodeMouseLeave={onNodeMouseLeave}
        nodeTypes={nodeTypes}
        connectionMode={ConnectionMode.Loose}
        fitView
        minZoom={0.1}
        maxZoom={2}
      >
        <Background />
        <Controls />
        <MiniMap
          nodeColor={(node) => {
            return node.type === 'user' ? '#3b82f6' : '#10b981';
          }}
        />

        <Panel position="top-left" className="bg-white/90 p-3 rounded-lg shadow-lg">
          <div className="text-sm font-semibold mb-2">Graph Info</div>
          <div className="text-xs space-y-1">
            <div>Nodes: {graphData.nodes.length}</div>
            <div>Edges: {graphData.edges.length}</div>
            {selectedNodeIds.size > 0 && (
              <div className="text-blue-600">Selected: {selectedNodeIds.size}</div>
            )}
          </div>
        </Panel>
      </ReactFlow>
    </div>
  );
}
