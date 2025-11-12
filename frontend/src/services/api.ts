import axios from 'axios';
import {
  Conversation,
  ConversationDetail,
  CreateNodeRequest,
  RegenerateRequest,
  ModelConfig,
  Node
} from '../types';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001/api';

const api = axios.create({
  baseURL: API_BASE_URL,
});

export const conversationApi = {
  getAll: async (): Promise<Conversation[]> => {
    const response = await api.get('/conversations');
    return response.data;
  },

  getById: async (id: string): Promise<ConversationDetail> => {
    const response = await api.get(`/conversations/${id}`);
    return response.data;
  },

  create: async (title?: string): Promise<Conversation> => {
    const response = await api.post('/conversations', { title });
    return response.data;
  },

  updateTitle: async (id: string, title: string): Promise<void> => {
    await api.patch(`/conversations/${id}`, { title });
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`/conversations/${id}`);
  },
};

export const nodeApi = {
  create: async (request: CreateNodeRequest): Promise<{ userNode: Node; assistantNode: Node }> => {
    const response = await api.post('/nodes', request);
    return response.data;
  },

  regenerate: async (request: RegenerateRequest): Promise<Node> => {
    const response = await api.post('/nodes/regenerate', request);
    return response.data;
  },

  getById: async (id: string): Promise<Node> => {
    const response = await api.get(`/nodes/${id}`);
    return response.data;
  },
};

export const modelApi = {
  getAll: async (): Promise<ModelConfig[]> => {
    const response = await api.get('/models');
    return response.data;
  },
};
