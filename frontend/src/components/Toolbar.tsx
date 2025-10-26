/**
 * Top toolbar for conversation management and actions
 */

import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Plus,
  GitMerge,
  Home,
  Settings,
  Download,
  Upload,
  Trash2,
} from 'lucide-react';
import { useGraphStore } from '../store/useGraphStore';
import { createConversation } from '../lib/api';

interface ToolbarProps {
  conversationId: string | null;
  onConversationChange: (id: string) => void;
  onNewConversation: () => void;
}

export function Toolbar({
  conversationId,
  onConversationChange,
  onNewConversation,
}: ToolbarProps) {
  const queryClient = useQueryClient();
  const {
    isMergeMode,
    setMergeMode,
    selectedNodeIds,
    startNodeCreation,
    clearSelection,
  } = useGraphStore();

  // Create new conversation
  const createConversationMutation = useMutation({
    mutationFn: () => createConversation({ title: 'New Conversation' }),
    onSuccess: (conversation) => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      onConversationChange(conversation.id);
    },
  });

  const handleMergeToggle = () => {
    if (isMergeMode) {
      // Exit merge mode
      setMergeMode(false);
      clearSelection();
    } else {
      // Enter merge mode
      setMergeMode(true);
    }
  };

  const handleMergeSubmit = () => {
    if (selectedNodeIds.size < 2) {
      alert('Please select at least 2 nodes to merge');
      return;
    }

    // Start node creation with multiple parents
    startNodeCreation(Array.from(selectedNodeIds));
    setMergeMode(false);
    clearSelection();
  };

  return (
    <div className="h-16 bg-gray-900 text-white flex items-center justify-between px-4 shadow-lg">
      {/* Left section */}
      <div className="flex items-center gap-4">
        <h1 className="text-xl font-bold flex items-center gap-2">
          <Home size={24} />
          Conversation Graph
        </h1>

        {conversationId && (
          <div className="text-sm text-gray-400">
            ID: {conversationId.substring(0, 8)}...
          </div>
        )}
      </div>

      {/* Center section - Actions */}
      <div className="flex items-center gap-2">
        <button
          onClick={() => createConversationMutation.mutate()}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
        >
          <Plus size={16} />
          New Conversation
        </button>

        {conversationId && (
          <>
            {!isMergeMode ? (
              <button
                onClick={handleMergeToggle}
                className="flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 rounded-lg transition-colors"
              >
                <GitMerge size={16} />
                Merge Nodes
              </button>
            ) : (
              <>
                <button
                  onClick={handleMergeSubmit}
                  disabled={selectedNodeIds.size < 2}
                  className="flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 disabled:bg-gray-600 disabled:cursor-not-allowed rounded-lg transition-colors"
                >
                  <GitMerge size={16} />
                  Merge Selected ({selectedNodeIds.size})
                </button>

                <button
                  onClick={handleMergeToggle}
                  className="px-4 py-2 bg-gray-600 hover:bg-gray-700 rounded-lg transition-colors"
                >
                  Cancel
                </button>
              </>
            )}
          </>
        )}
      </div>

      {/* Right section */}
      <div className="flex items-center gap-2">
        <button
          className="p-2 hover:bg-gray-800 rounded-lg transition-colors"
          title="Settings"
        >
          <Settings size={20} />
        </button>
      </div>
    </div>
  );
}
