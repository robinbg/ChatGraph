export interface Node {
  id: string;
  conversation_id: string;
  node_type: 'user' | 'assistant';
  content: string;
  model?: string;
  created_at: Date;
  metadata?: any;
  parent_ids?: string[];  // Populated from relationships
  children_ids?: string[]; // Populated from relationships
}

export interface Conversation {
  id: string;
  title: string;
  created_at: Date;
  updated_at: Date;
}

export interface NodeRelationship {
  id: string;
  child_node_id: string;
  parent_node_id: string;
  created_at: Date;
}

export interface CreateNodeRequest {
  conversation_id: string;
  parent_ids: string[];  // Array to support merging
  content: string;
  model: string;
}

export interface RegenerateRequest {
  node_id: string;  // The assistant node to regenerate
  model?: string;   // Optional: switch model
}

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export type ModelProvider = 'openai' | 'anthropic';

export interface ModelConfig {
  provider: ModelProvider;
  model: string;
  displayName: string;
}
