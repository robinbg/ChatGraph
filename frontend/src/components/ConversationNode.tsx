/**
 * Custom Node Component for ReactFlow
 */

import { memo } from 'react';
import { Handle, Position, NodeProps } from 'reactflow';
import { MessageSquare, Bot, RotateCw, Copy, Trash2 } from 'lucide-react';
import type { GraphNode } from '../types';
import { useGraphStore } from '../store/useGraphStore';

interface ConversationNodeData extends GraphNode {}

export const ConversationNode = memo(({ data, selected }: NodeProps<ConversationNodeData>) => {
  const { startNodeCreation } = useGraphStore();

  const isUser = data.role === 'user';
  const Icon = isUser ? MessageSquare : Bot;

  const handleBranch = () => {
    startNodeCreation([data.id]);
  };

  return (
    <div
      className={`
        relative rounded-lg shadow-lg
        ${isUser ? 'bg-blue-600' : 'bg-green-600'}
        ${selected ? 'ring-4 ring-blue-400' : ''}
        text-white p-4 min-w-[200px] max-w-[400px]
      `}
    >
      {/* Input handle */}
      <Handle
        type="target"
        position={Position.Top}
        className="!bg-gray-400 !w-3 !h-3"
      />

      {/* Header */}
      <div className="flex items-center gap-2 mb-2">
        <Icon size={16} />
        <span className="font-semibold text-sm">
          {isUser ? 'User' : data.model || 'Assistant'}
        </span>
      </div>

      {/* Content */}
      <div className="text-sm whitespace-pre-wrap break-words mb-3">
        {data.content.length > 200
          ? data.content.substring(0, 200) + '...'
          : data.content}
      </div>

      {/* Metadata */}
      {data.tokenCount && (
        <div className="text-xs opacity-75 mb-2">
          {data.tokenCount} tokens
          {data.generationTimeMs && ` • ${(data.generationTimeMs / 1000).toFixed(2)}s`}
        </div>
      )}

      {/* Actions */}
      <div className="flex gap-2 flex-wrap">
        <button
          onClick={handleBranch}
          className="flex items-center gap-1 px-2 py-1 bg-white/20 hover:bg-white/30 rounded text-xs transition-colors"
          title="Create branch"
        >
          <Copy size={12} />
          Branch
        </button>

        {!isUser && (
          <button
            className="flex items-center gap-1 px-2 py-1 bg-white/20 hover:bg-white/30 rounded text-xs transition-colors"
            title="Regenerate"
          >
            <RotateCw size={12} />
            Regen
          </button>
        )}
      </div>

      {/* Output handle */}
      <Handle
        type="source"
        position={Position.Bottom}
        className="!bg-gray-400 !w-3 !h-3"
      />

      {/* Multi-parent indicator */}
      {data.parentIds.length > 1 && (
        <div className="absolute -top-2 -right-2 bg-purple-600 text-white text-xs px-2 py-1 rounded-full font-bold">
          Merged
        </div>
      )}
    </div>
  );
});

ConversationNode.displayName = 'ConversationNode';
