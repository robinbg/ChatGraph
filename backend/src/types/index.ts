// Core domain types for Conversation Graph

export type NodeRole = 'user' | 'assistant' | 'system';

export type ModelProvider = 'openai' | 'anthropic' | 'together' | 'cohere';

export interface ModelConfig {
  provider: ModelProvider;
  modelId: string;  // e.g., 'gpt-4o', 'claude-3-sonnet-20240229'
  displayName: string;  // e.g., 'GPT-4o', 'Claude 3 Sonnet'
}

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
  createdAt: Date;
  generationTimeMs?: number;
  positionX?: number;
  positionY?: number;
  deletedAt?: Date;
}

export interface NodeParent {
  nodeId: string;
  parentId: string;
  parentOrder: number;
}

export interface Conversation {
  id: string;
  title?: string;
  createdAt: Date;
  updatedAt: Date;
}

// API Request/Response types

export interface CreateConversationRequest {
  title?: string;
}

export interface CreateConversationResponse {
  conversation: Conversation;
}

export interface CreateNodeRequest {
  conversationId: string;
  role: NodeRole;
  content: string;
  parentIds: string[];  // Support multiple parents for merging
  model?: string;
  parameters?: GenerationParameters;
}

export interface CreateNodeResponse {
  userNode: NodeWithParents;
  assistantNode?: NodeWithParents;  // Only for user messages that trigger generation
}

export interface RegenerateNodeRequest {
  nodeId: string;  // The assistant node to regenerate
  model?: string;  // Optional: use different model
}

export interface RegenerateNodeResponse {
  node: NodeWithParents;
}

export interface NodeWithParents extends Node {
  parentIds: string[];
}

export interface GraphNode extends NodeWithParents {
  children: string[];  // Computed from database
}

export interface GetConversationGraphResponse {
  conversation: Conversation;
  nodes: GraphNode[];
  edges: Array<{
    source: string;
    target: string;
    order: number;
  }>;
}

// Context reconstruction types

export interface MessageContext {
  role: NodeRole;
  content: string;
  model?: string;
}

export interface ReconstructedContext {
  messages: MessageContext[];
  totalTokens: number;
  truncated: boolean;
  branches?: Array<{
    branchId: number;
    messages: MessageContext[];
  }>;
}

// LLM API types

export interface LLMRequest {
  model: string;
  messages: Array<{
    role: string;
    content: string;
  }>;
  parameters?: GenerationParameters;
}

export interface LLMResponse {
  content: string;
  model: string;
  tokenCount: number;
  generationTimeMs: number;
}

// Error types

export class ConversationGraphError extends Error {
  constructor(
    message: string,
    public code: string,
    public statusCode: number = 500
  ) {
    super(message);
    this.name = 'ConversationGraphError';
  }
}

export class NodeNotFoundError extends ConversationGraphError {
  constructor(nodeId: string) {
    super(`Node not found: ${nodeId}`, 'NODE_NOT_FOUND', 404);
  }
}

export class ConversationNotFoundError extends ConversationGraphError {
  constructor(conversationId: string) {
    super(`Conversation not found: ${conversationId}`, 'CONVERSATION_NOT_FOUND', 404);
  }
}

export class ContextWindowExceededError extends ConversationGraphError {
  constructor(tokenCount: number, limit: number) {
    super(
      `Context window exceeded: ${tokenCount} tokens (limit: ${limit})`,
      'CONTEXT_WINDOW_EXCEEDED',
      400
    );
  }
}

export class CycleDetectedError extends ConversationGraphError {
  constructor() {
    super('Cycle detected in conversation graph', 'CYCLE_DETECTED', 400);
  }
}
