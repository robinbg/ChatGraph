// Frontend types (mirror backend types)

export type NodeRole = 'user' | 'assistant' | 'system';

export interface GenerationParameters {
  temperature?: number;
  maxTokens?: number;
  topP?: number;
  topK?: number;
  frequencyPenalty?: number;
  presencePenalty?: number;
  stopSequences?: string[];
}

export interface Node {
  id: string;
  conversationId: string;
  role: NodeRole;
  content: string;
  model?: string;
  parameters?: GenerationParameters;
  tokenCount?: number;
  createdAt: string;
  generationTimeMs?: number;
  positionX?: number;
  positionY?: number;
}

export interface NodeWithParents extends Node {
  parentIds: string[];
}

export interface GraphNode extends NodeWithParents {
  children: string[];
}

export interface Conversation {
  id: string;
  title?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Edge {
  source: string;
  target: string;
  order: number;
}

export interface ConversationGraph {
  conversation: Conversation;
  nodes: GraphNode[];
  edges: Edge[];
}

export interface Model {
  provider: string;
  modelId: string;
  displayName: string;
  contextWindow: number;
}

// API request types
export interface CreateConversationRequest {
  title?: string;
}

export interface CreateNodeRequest {
  conversationId: string;
  role: NodeRole;
  content: string;
  parentIds: string[];
  model?: string;
  parameters?: GenerationParameters;
}

export interface RegenerateNodeRequest {
  nodeId: string;
  model?: string;
}

// UI State types
export interface UIState {
  selectedNodeIds: Set<string>;
  hoveredNodeId: string | null;
  isCreatingNode: boolean;
  createNodeParentIds: string[];
  isMergeMode: boolean;
}
