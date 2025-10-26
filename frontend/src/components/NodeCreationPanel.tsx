/**
 * Panel for creating new nodes (branching and merging)
 */

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { X, Send, Loader2 } from 'lucide-react';
import { useGraphStore } from '../store/useGraphStore';
import { createNode, getAvailableModels } from '../lib/api';
import type { Model } from '../types';

export function NodeCreationPanel() {
  const queryClient = useQueryClient();
  const {
    isCreatingNode,
    createNodeParentIds,
    cancelNodeCreation,
    currentGraph,
  } = useGraphStore();

  const [content, setContent] = useState('');
  const [selectedModel, setSelectedModel] = useState('');

  // Fetch available models
  const { data: models } = useQuery({
    queryKey: ['models'],
    queryFn: getAvailableModels,
  });

  // Set default model when models are loaded
  useState(() => {
    if (models && models.length > 0 && !selectedModel) {
      setSelectedModel(models[0].modelId);
    }
  });

  // Create node mutation
  const createNodeMutation = useMutation({
    mutationFn: createNode,
    onSuccess: () => {
      // Refresh the conversation graph
      if (currentGraph) {
        queryClient.invalidateQueries({
          queryKey: ['conversation-graph', currentGraph.conversation.id],
        });
      }
      // Reset form
      setContent('');
      cancelNodeCreation();
    },
    onError: (error: any) => {
      alert(`Error creating node: ${error.message}`);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!content.trim() || !currentGraph || !selectedModel) {
      return;
    }

    createNodeMutation.mutate({
      conversationId: currentGraph.conversation.id,
      role: 'user',
      content: content.trim(),
      parentIds: createNodeParentIds,
      model: selectedModel,
    });
  };

  if (!isCreatingNode) {
    return null;
  }

  const isMerging = createNodeParentIds.length > 1;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-2xl w-full max-w-2xl mx-4">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">
              {isMerging ? 'Merge & Ask' : 'New Question'}
            </h2>
            <p className="text-sm text-gray-600">
              {isMerging
                ? `Merging ${createNodeParentIds.length} branches`
                : 'Branch from selected node'}
            </p>
          </div>
          <button
            onClick={cancelNodeCreation}
            className="text-gray-400 hover:text-gray-600"
          >
            <X size={24} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-4">
          {/* Model selector */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Model
            </label>
            <select
              value={selectedModel}
              onChange={(e) => setSelectedModel(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              {models?.map((model: Model) => (
                <option key={model.modelId} value={model.modelId}>
                  {model.displayName} ({model.provider})
                </option>
              ))}
            </select>
          </div>

          {/* Content input */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Your Question
            </label>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder={
                isMerging
                  ? 'Ask a question that synthesizes the selected branches...'
                  : 'Enter your question...'
              }
              rows={6}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
              autoFocus
            />
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={cancelNodeCreation}
              className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
              disabled={createNodeMutation.isPending}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!content.trim() || createNodeMutation.isPending}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed flex items-center gap-2 transition-colors"
            >
              {createNodeMutation.isPending ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Creating...
                </>
              ) : (
                <>
                  <Send size={16} />
                  Send
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
