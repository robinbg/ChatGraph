export interface Node {
  id: string;
  conversation_id: string;
  node_type: 'user' | 'assistant';
  content: string;
  model?: string;
  created_at: string;
  metadata?: any;
  parent_ids?: string[];
  children_ids?: string[];
}

export interface Edge {
  id: string;
  source: string;
  target: string;
}

export interface Conversation {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
}

export interface GraphStructure {
  nodes: Node[];
  edges: Edge[];
}

export interface ConversationDetail {
  conversation: Conversation;
  graph: GraphStructure;
}

export interface ModelConfig {
  provider: string;
  model: string;
  displayName: string;
}

export interface CreateNodeRequest {
  conversation_id: string;
  parent_ids: string[];
  content: string;
  model: string;
}

export interface RegenerateRequest {
  node_id: string;
  model?: string;
}
