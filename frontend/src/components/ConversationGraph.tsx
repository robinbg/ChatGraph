import React, { useCallback, useState, useEffect } from 'react';
import ReactFlow, {
  Node as FlowNode,
  Edge as FlowEdge,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  addEdge,
  Connection,
  MarkerType,
  NodeTypes,
} from 'reactflow';
import 'reactflow/dist/style.css';
import { Node, GraphStructure, ModelConfig } from '../types';
import { nodeApi } from '../services/api';
import UserNode from './nodes/UserNode';
import AssistantNode from './nodes/AssistantNode';
import CreateNodeModal from './CreateNodeModal';

interface ConversationGraphProps {
  conversationId: string;
  graph: GraphStructure;
  models: ModelConfig[];
  onGraphUpdate: () => void;
}

const nodeTypes: NodeTypes = {
  userNode: UserNode,
  assistantNode: AssistantNode,
};

const ConversationGraph: React.FC<ConversationGraphProps> = ({
  conversationId,
  graph,
  models,
  onGraphUpdate,
}) => {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [selectedNodeIds, setSelectedNodeIds] = useState<string[]>([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [modalParentIds, setModalParentIds] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Convert backend nodes to ReactFlow nodes
  useEffect(() => {
    const flowNodes: FlowNode[] = graph.nodes.map((node, index) => {
      const isUser = node.node_type === 'user';

      return {
        id: node.id,
        type: isUser ? 'userNode' : 'assistantNode',
        position: { x: index * 250, y: 0 }, // Simple horizontal layout for MVP
        data: {
          node,
          models,
          onBranch: () => handleBranch(node.id),
          onRegenerate: () => handleRegenerate(node.id),
          onSwitchModel: (model: string) => handleSwitchModel(node.id, model),
          onSelect: () => handleNodeSelect(node.id),
          isSelected: selectedNodeIds.includes(node.id),
        },
      };
    });

    const flowEdges: FlowEdge[] = graph.edges.map((edge) => ({
      id: edge.id,
      source: edge.source,
      target: edge.target,
      type: 'smoothstep',
      markerEnd: {
        type: MarkerType.ArrowClosed,
      },
      animated: false,
    }));

    setNodes(flowNodes);
    setEdges(flowEdges);
  }, [graph, selectedNodeIds]);

  const handleNodeSelect = (nodeId: string) => {
    setSelectedNodeIds((prev) => {
      if (prev.includes(nodeId)) {
        return prev.filter((id) => id !== nodeId);
      } else {
        return [...prev, nodeId];
      }
    });
  };

  const handleBranch = (parentId: string) => {
    setModalParentIds([parentId]);
    setShowCreateModal(true);
  };

  const handleRegenerate = async (nodeId: string) => {
    try {
      setIsLoading(true);
      await nodeApi.regenerate({ node_id: nodeId });
      onGraphUpdate();
    } catch (error) {
      console.error('Failed to regenerate:', error);
      alert('Failed to regenerate node');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSwitchModel = async (nodeId: string, model: string) => {
    try {
      setIsLoading(true);
      await nodeApi.regenerate({ node_id: nodeId, model });
      onGraphUpdate();
    } catch (error) {
      console.error('Failed to switch model:', error);
      alert('Failed to switch model');
    } finally {
      setIsLoading(false);
    }
  };

  const handleMerge = () => {
    if (selectedNodeIds.length < 2) {
      alert('Please select at least 2 nodes to merge');
      return;
    }
    setModalParentIds(selectedNodeIds);
    setShowCreateModal(true);
  };

  const handleCreateNode = async (content: string, model: string) => {
    try {
      setIsLoading(true);
      await nodeApi.create({
        conversation_id: conversationId,
        parent_ids: modalParentIds,
        content,
        model,
      });
      setShowCreateModal(false);
      setSelectedNodeIds([]);
      onGraphUpdate();
    } catch (error) {
      console.error('Failed to create node:', error);
      alert('Failed to create node');
    } finally {
      setIsLoading(false);
    }
  };

  const onConnect = useCallback(
    (params: Connection) => setEdges((eds) => addEdge(params, eds)),
    [setEdges]
  );

  // Check if graph is empty
  const isEmpty = graph.nodes.length === 0;

  return (
    <div style={{ width: '100%', height: '100%', position: 'relative' }}>
      {isLoading && (
        <div className="absolute top-4 right-4 z-10 bg-blue-500 text-white px-4 py-2 rounded shadow">
          Loading...
        </div>
      )}

      {!isEmpty && (
        <div className="absolute top-4 left-4 z-10 flex gap-2">
          <button
            onClick={handleMerge}
            disabled={selectedNodeIds.length < 2}
            className={`px-4 py-2 rounded shadow ${
              selectedNodeIds.length >= 2
                ? 'bg-purple-500 hover:bg-purple-600 text-white'
                : 'bg-gray-300 text-gray-500 cursor-not-allowed'
            }`}
          >
            Merge Selected ({selectedNodeIds.length})
          </button>

          {selectedNodeIds.length > 0 && (
            <button
              onClick={() => setSelectedNodeIds([])}
              className="px-4 py-2 bg-gray-500 hover:bg-gray-600 text-white rounded shadow"
            >
              Clear Selection
            </button>
          )}
        </div>
      )}

      {isEmpty ? (
        // Empty state - show input to start conversation
        <div className="flex items-center justify-center h-full bg-gray-50">
          <div className="text-center max-w-2xl w-full px-6">
            <h2 className="text-2xl font-bold text-gray-700 mb-4">Start Your Conversation</h2>
            <p className="text-gray-500 mb-6">Enter your first message to begin exploring with the conversation graph</p>
            <button
              onClick={() => {
                setModalParentIds([]);
                setShowCreateModal(true);
              }}
              className="px-6 py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-lg font-medium"
            >
              Start Conversation
            </button>
          </div>
        </div>
      ) : (
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          nodeTypes={nodeTypes}
          fitView
        >
          <Background />
          <Controls />
          <MiniMap />
        </ReactFlow>
      )}

      {showCreateModal && (
        <CreateNodeModal
          models={models}
          parentCount={modalParentIds.length}
          onSubmit={handleCreateNode}
          onClose={() => setShowCreateModal(false)}
        />
      )}
    </div>
  );
};

export default ConversationGraph;
