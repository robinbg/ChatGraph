import React, { useState } from 'react';
import { Handle, Position } from 'reactflow';
import { Bot, Plus, RefreshCw, Repeat } from 'lucide-react';
import { Node, ModelConfig } from '../../types';

interface AssistantNodeProps {
  data: {
    node: Node;
    models: ModelConfig[];
    onBranch: () => void;
    onRegenerate: () => void;
    onSwitchModel: (model: string) => void;
    onSelect: () => void;
    isSelected: boolean;
  };
}

const AssistantNode: React.FC<AssistantNodeProps> = ({ data }) => {
  const { node, models, onBranch, onRegenerate, onSwitchModel, onSelect, isSelected } = data;
  const [showModelDropdown, setShowModelDropdown] = useState(false);

  // Find display name for the model
  const modelDisplayName = models?.find(m => m.id === node.model)?.displayName || node.model;

  return (
    <div
      className={`bg-white border-2 rounded-lg shadow-lg p-4 min-w-[250px] max-w-[350px] ${
        isSelected ? 'border-green-500' : 'border-green-300'
      }`}
      onClick={(e) => {
        if (e.ctrlKey || e.metaKey) {
          onSelect();
        }
      }}
    >
      <Handle type="target" position={Position.Left} />

      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <Bot size={16} className="text-green-600" />
          <span className="font-semibold text-sm text-green-600">Assistant</span>
        </div>
        {node.model && (
          <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded" title={node.model}>
            {modelDisplayName}
          </span>
        )}
      </div>

      <div className="text-sm text-gray-800 whitespace-pre-wrap break-words mb-3 max-h-[200px] overflow-y-auto">
        {node.content}
      </div>

      <div className="flex justify-end gap-1 relative">
        <button
          onClick={(e) => {
            e.stopPropagation();
            onRegenerate();
          }}
          className="flex items-center gap-1 px-2 py-1 bg-gray-500 hover:bg-gray-600 text-white text-xs rounded"
          title="Regenerate with same model"
        >
          <RefreshCw size={12} />
        </button>
        <div className="relative">
          <button
            onClick={(e) => {
              e.stopPropagation();
              console.log('🔄 Toggle dropdown, current state:', showModelDropdown, 'models:', models?.length);
              setShowModelDropdown(!showModelDropdown);
            }}
            className="flex items-center gap-1 px-2 py-1 bg-orange-500 hover:bg-orange-600 text-white text-xs rounded"
            title="Switch model"
          >
            <Repeat size={12} />
          </button>
          {showModelDropdown && models && models.length > 0 && (
            <div className="absolute bottom-full right-0 mb-1 bg-white border border-gray-300 rounded shadow-lg z-50 min-w-[200px] max-h-[200px] overflow-y-auto">
              {models.map((model) => (
                <button
                  key={model.id}
                  onClick={(e) => {
                    e.stopPropagation();
                    console.log('🔄 Switching to model:', model.id);
                    onSwitchModel(model.id);
                    setShowModelDropdown(false);
                  }}
                  className="w-full text-left px-3 py-2 text-xs hover:bg-orange-50 border-b border-gray-100 last:border-b-0"
                >
                  <div className="font-medium text-gray-800">{model.displayName}</div>
                  <div className="text-gray-500 text-[10px]">{model.id}</div>
                </button>
              ))}
            </div>
          )}
        </div>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onBranch();
          }}
          className="flex items-center gap-1 px-2 py-1 bg-green-500 hover:bg-green-600 text-white text-xs rounded"
        >
          <Plus size={14} />
          Branch
        </button>
      </div>

      <Handle type="source" position={Position.Right} />
    </div>
  );
};

export default AssistantNode;
