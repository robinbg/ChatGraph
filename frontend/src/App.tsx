/**
 * Main App Component
 */

import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Loader2, MessageSquare } from 'lucide-react';
import { Toolbar } from './components/Toolbar';
import { ConversationGraph } from './components/ConversationGraph';
import { NodeCreationPanel } from './components/NodeCreationPanel';
import { useGraphStore } from './store/useGraphStore';
import { getConversationGraph, createConversation, createNode } from './lib/api';

function App() {
  const [conversationId, setConversationId] = useState<string | null>(null);
  const { setCurrentGraph, startNodeCreation } = useGraphStore();

  // Fetch conversation graph
  const { data: graphData, isLoading, error } = useQuery({
    queryKey: ['conversation-graph', conversationId],
    queryFn: () => getConversationGraph(conversationId!),
    enabled: !!conversationId,
    refetchInterval: false,
  });

  // Update global state when graph data changes
  useEffect(() => {
    if (graphData) {
      setCurrentGraph(graphData);
    }
  }, [graphData, setCurrentGraph]);

  // Initialize with a new conversation if none exists
  useEffect(() => {
    if (!conversationId) {
      const initConversation = async () => {
        try {
          const conv = await createConversation({ title: 'Welcome Conversation' });

          // Create initial node
          await createNode({
            conversationId: conv.id,
            role: 'user',
            content: 'Hello! Please introduce yourself and explain how this conversation graph works.',
            parentIds: [],
            model: 'gpt-4o',
          });

          setConversationId(conv.id);
        } catch (error) {
          console.error('Failed to initialize conversation:', error);
        }
      };

      initConversation();
    }
  }, [conversationId]);

  const handleNewConversation = () => {
    setConversationId(null);
  };

  return (
    <div className="w-full h-screen flex flex-col bg-gray-50">
      <Toolbar
        conversationId={conversationId}
        onConversationChange={setConversationId}
        onNewConversation={handleNewConversation}
      />

      <div className="flex-1 relative">
        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center bg-gray-100">
            <div className="text-center">
              <Loader2 className="w-12 h-12 animate-spin text-blue-600 mx-auto mb-4" />
              <p className="text-gray-600">Loading conversation graph...</p>
            </div>
          </div>
        )}

        {error && (
          <div className="absolute inset-0 flex items-center justify-center bg-gray-100">
            <div className="text-center max-w-md">
              <div className="text-red-600 text-6xl mb-4">⚠️</div>
              <h2 className="text-xl font-bold text-gray-900 mb-2">
                Error Loading Graph
              </h2>
              <p className="text-gray-600 mb-4">
                {(error as Error).message || 'Unknown error occurred'}
              </p>
              <button
                onClick={handleNewConversation}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Create New Conversation
              </button>
            </div>
          </div>
        )}

        {graphData && !isLoading && (
          <>
            {graphData.nodes.length === 0 ? (
              <div className="absolute inset-0 flex items-center justify-center bg-gray-100">
                <div className="text-center max-w-md">
                  <MessageSquare className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                  <h2 className="text-xl font-bold text-gray-900 mb-2">
                    Empty Conversation
                  </h2>
                  <p className="text-gray-600 mb-4">
                    Start by asking a question to begin your conversation graph.
                  </p>
                  <button
                    onClick={() => startNodeCreation([])}
                    className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-semibold"
                  >
                    Ask First Question
                  </button>
                </div>
              </div>
            ) : (
              <ConversationGraph graphData={graphData} />
            )}
          </>
        )}
      </div>

      <NodeCreationPanel />
    </div>
  );
}

export default App;
