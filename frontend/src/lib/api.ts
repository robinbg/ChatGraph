/**
 * API Client
 */

import axios from 'axios';
import type {
  Conversation,
  ConversationGraph,
  CreateConversationRequest,
  CreateNodeRequest,
  RegenerateNodeRequest,
  NodeWithParents,
  Model,
} from '../types';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Conversations
export async function createConversation(
  request: CreateConversationRequest
): Promise<Conversation> {
  const { data } = await api.post('/conversations', request);
  return data.conversation;
}

export async function getConversations(): Promise<Conversation[]> {
  const { data } = await api.get('/conversations');
  return data.conversations;
}

export async function getConversation(id: string): Promise<Conversation> {
  const { data } = await api.get(`/conversations/${id}`);
  return data.conversation;
}

export async function getConversationGraph(id: string): Promise<ConversationGraph> {
  const { data } = await api.get(`/conversations/${id}/graph`);
  return data;
}

export async function updateConversationTitle(
  id: string,
  title: string
): Promise<Conversation> {
  const { data } = await api.patch(`/conversations/${id}`, { title });
  return data.conversation;
}

export async function deleteConversation(id: string): Promise<void> {
  await api.delete(`/conversations/${id}`);
}

// Nodes
export async function createNode(
  request: CreateNodeRequest
): Promise<{ userNode: NodeWithParents; assistantNode?: NodeWithParents }> {
  const { data } = await api.post('/nodes', request);
  return data;
}

export async function regenerateNode(
  request: RegenerateNodeRequest
): Promise<NodeWithParents> {
  const { data } = await api.post(`/nodes/${request.nodeId}/regenerate`, {
    model: request.model,
  });
  return data.node;
}

export async function deleteNode(id: string): Promise<void> {
  await api.delete(`/nodes/${id}`);
}

// Models
export async function getAvailableModels(): Promise<Model[]> {
  const { data } = await api.get('/models');
  return data.models;
}
