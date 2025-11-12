import React from 'react';
import { Handle, Position } from 'reactflow';
import { User, Plus } from 'lucide-react';
import { Node } from '../../types';

interface UserNodeProps {
  data: {
    node: Node;
    onBranch: () => void;
    onSelect: () => void;
    isSelected: boolean;
  };
}

const UserNode: React.FC<UserNodeProps> = ({ data }) => {
  const { node, onBranch, onSelect, isSelected } = data;

  return (
    <div
      className={`bg-white border-2 rounded-lg shadow-lg p-4 min-w-[250px] max-w-[350px] ${
        isSelected ? 'border-blue-500' : 'border-blue-300'
      }`}
      onClick={(e) => {
        if (e.ctrlKey || e.metaKey) {
          onSelect();
        }
      }}
    >
      <Handle type="target" position={Position.Left} />

      <div className="flex items-center gap-2 mb-2">
        <User size={16} className="text-blue-600" />
        <span className="font-semibold text-sm text-blue-600">User</span>
      </div>

      <div className="text-sm text-gray-800 whitespace-pre-wrap break-words mb-3">
        {node.content}
      </div>

      <div className="flex justify-end">
        <button
          onClick={(e) => {
            e.stopPropagation();
            onBranch();
          }}
          className="flex items-center gap-1 px-2 py-1 bg-blue-500 hover:bg-blue-600 text-white text-xs rounded"
        >
          <Plus size={14} />
          Branch
        </button>
      </div>

      <Handle type="source" position={Position.Right} />
    </div>
  );
};

export default UserNode;
