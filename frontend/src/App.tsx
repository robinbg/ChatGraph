import React, { useState, useEffect } from 'react';
import ConversationGraph from './components/ConversationGraph';
import { conversationApi, modelApi, nodeApi } from './services/api';
import { Conversation, ModelConfig, ConversationDetail } from './types';
import { Plus, MessageSquare, Loader } from 'lucide-react';

const App: React.FC = () => {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [currentConversation, setCurrentConversation] = useState<ConversationDetail | null>(null);
  const [models, setModels] = useState<ModelConfig[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showSidebar, setShowSidebar] = useState(true);

  useEffect(() => {
    loadConversations();
    loadModels();
  }, []);

  const loadConversations = async () => {
    try {
      const data = await conversationApi.getAll();
      setConversations(data);
    } catch (error) {
      console.error('Failed to load conversations:', error);
    }
  };

  const loadModels = async () => {
    try {
      const data = await modelApi.getAll();
      setModels(data);
    } catch (error) {
      console.error('Failed to load models:', error);
    }
  };

  const loadConversation = async (id: string) => {
    try {
      setIsLoading(true);
      const data = await conversationApi.getById(id);
      setCurrentConversation(data);
    } catch (error) {
      console.error('Failed to load conversation:', error);
      alert('Failed to load conversation');
    } finally {
      setIsLoading(false);
    }
  };

  const createNewConversation = async () => {
    try {
      const conversation = await conversationApi.create('New Conversation');

      // Don't create initial node - let user start the conversation
      await loadConversations();
      await loadConversation(conversation.id);
    } catch (error) {
      console.error('Failed to create conversation:', error);
      alert('Failed to create conversation');
    }
  };

  const handleGraphUpdate = async () => {
    if (currentConversation) {
      await loadConversation(currentConversation.conversation.id);
    }
  };

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Sidebar */}
      {showSidebar && (
        <div className="w-64 bg-white border-r border-gray-200 flex flex-col">
          <div className="p-4 border-b border-gray-200">
            <h1 className="text-xl font-bold text-gray-800">ChatGraph</h1>
            <p className="text-xs text-gray-500 mt-1">Visual Conversation DAG</p>
          </div>

          <div className="p-4">
            <button
              onClick={createNewConversation}
              className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg"
            >
              <Plus size={16} />
              New Conversation
            </button>
          </div>

          <div className="flex-1 overflow-y-auto">
            <div className="p-2">
              {conversations.map((conv) => (
                <button
                  key={conv.id}
                  onClick={() => loadConversation(conv.id)}
                  className={`w-full text-left p-3 mb-2 rounded-lg hover:bg-gray-100 transition ${
                    currentConversation?.conversation.id === conv.id
                      ? 'bg-blue-50 border border-blue-200'
                      : 'bg-white border border-gray-200'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <MessageSquare size={16} className="text-gray-500" />
                    <span className="text-sm font-medium text-gray-800 truncate">
                      {conv.title}
                    </span>
                  </div>
                  <div className="text-xs text-gray-500 mt-1">
                    {new Date(conv.updated_at).toLocaleDateString()}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {currentConversation ? (
          <>
            <div className="bg-white border-b border-gray-200 p-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-800">
                {currentConversation.conversation.title}
              </h2>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowSidebar(!showSidebar)}
                  className="px-3 py-1 text-sm bg-gray-200 hover:bg-gray-300 rounded"
                >
                  {showSidebar ? 'Hide' : 'Show'} Sidebar
                </button>
              </div>
            </div>

            <div className="flex-1 relative">
              {isLoading ? (
                <div className="absolute inset-0 flex items-center justify-center">
                  <Loader className="animate-spin" size={48} />
                </div>
              ) : (
                <ConversationGraph
                  conversationId={currentConversation.conversation.id}
                  graph={currentConversation.graph}
                  models={models}
                  onGraphUpdate={handleGraphUpdate}
                />
              )}
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <MessageSquare size={64} className="mx-auto text-gray-300 mb-4" />
              <h2 className="text-2xl font-bold text-gray-600 mb-2">
                Welcome to ChatGraph
              </h2>
              <p className="text-gray-500 mb-6">
                Create a new conversation to get started
              </p>
              <button
                onClick={createNewConversation}
                className="px-6 py-3 bg-blue-500 hover:bg-blue-600 text-white rounded-lg flex items-center gap-2 mx-auto"
              >
                <Plus size={20} />
                Create New Conversation
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default App;
