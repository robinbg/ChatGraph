/**
 * Context Reconstruction Service
 *
 * This is the core algorithm for rebuilding conversation context from the DAG.
 * Supports both single-parent and multi-parent (merged) nodes.
 */

import { query } from '../db';
import {
  MessageContext,
  ReconstructedContext,
  Node,
  ContextWindowExceededError,
} from '../types';

interface AncestorNode {
  node_id: string;
  role: string;
  content: string;
  model: string | null;
  depth: number;
  path: string[];
}

/**
 * Estimate token count (simple heuristic: 1 token ≈ 4 characters)
 * In production, use a proper tokenizer like tiktoken
 */
function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}

/**
 * Reconstruct context for a single-parent node (standard branching)
 */
async function reconstructSingleContext(
  nodeId: string
): Promise<MessageContext[]> {
  // Use the PostgreSQL function we defined in schema
  const result = await query<AncestorNode>(
    'SELECT * FROM get_node_ancestors($1) ORDER BY depth DESC',
    [nodeId]
  );

  // Convert to message format (oldest first)
  const messages: MessageContext[] = result.rows.map((row) => ({
    role: row.role as 'user' | 'assistant' | 'system',
    content: row.content,
    model: row.model || undefined,
  }));

  return messages;
}

/**
 * Reconstruct context for a multi-parent node (merging)
 * Strategy: Fetch each branch separately and combine with separators
 */
async function reconstructMultiContext(
  parentIds: string[]
): Promise<MessageContext[]> {
  const branches: MessageContext[][] = [];

  // Fetch each branch's context
  for (let i = 0; i < parentIds.length; i++) {
    const branchMessages = await reconstructSingleContext(parentIds[i]);
    branches.push(branchMessages);
  }

  // Construct merged context with clear branch separators
  const messages: MessageContext[] = [];

  // Add system message explaining the multi-context structure
  messages.push({
    role: 'system',
    content: `You are receiving context from ${parentIds.length} different conversation branches. Each branch is separated by markers. Please synthesize information from all branches when responding.`,
  });

  // Add each branch with separators
  for (let i = 0; i < branches.length; i++) {
    messages.push({
      role: 'system',
      content: `--- Branch ${i + 1} of ${parentIds.length} ---`,
    });

    messages.push(...branches[i]);

    messages.push({
      role: 'system',
      content: `--- End of Branch ${i + 1} ---`,
    });
  }

  messages.push({
    role: 'system',
    content: `--- All branches provided above. Please respond to the following user message considering all branch contexts. ---`,
  });

  return messages;
}

/**
 * Main context reconstruction function
 * Handles both single and multi-parent scenarios
 */
export async function reconstructContext(
  nodeId: string,
  maxTokens: number = parseInt(process.env.MAX_CONTEXT_TOKENS || '8000')
): Promise<ReconstructedContext> {
  // First, get the node's parents
  const parentsResult = await query<{ parent_id: string; parent_order: number }>(
    `SELECT parent_id, parent_order
     FROM node_parents
     WHERE node_id = $1
     ORDER BY parent_order`,
    [nodeId]
  );

  const parentIds = parentsResult.rows.map((r) => r.parent_id);

  let messages: MessageContext[];

  if (parentIds.length === 0) {
    // Root node - no context
    messages = [];
  } else if (parentIds.length === 1) {
    // Single parent - standard branching
    messages = await reconstructSingleContext(parentIds[0]);
  } else {
    // Multiple parents - merging scenario
    messages = await reconstructMultiContext(parentIds);
  }

  // Calculate total tokens
  let totalTokens = 0;
  for (const msg of messages) {
    totalTokens += estimateTokens(msg.content);
  }

  // Handle token limit (V1.0: simple truncation strategy)
  let truncated = false;
  if (totalTokens > maxTokens) {
    truncated = true;

    // Simple strategy: keep system messages and truncate from the beginning
    const systemMessages = messages.filter((m) => m.role === 'system');
    const nonSystemMessages = messages.filter((m) => m.role !== 'system');

    // Keep last N messages that fit within limit
    let currentTokens = systemMessages.reduce(
      (sum, m) => sum + estimateTokens(m.content),
      0
    );

    const truncatedMessages: MessageContext[] = [...systemMessages];

    for (let i = nonSystemMessages.length - 1; i >= 0; i--) {
      const msgTokens = estimateTokens(nonSystemMessages[i].content);
      if (currentTokens + msgTokens <= maxTokens) {
        truncatedMessages.unshift(nonSystemMessages[i]);
        currentTokens += msgTokens;
      } else {
        break;
      }
    }

    messages = truncatedMessages;
    totalTokens = currentTokens;
  }

  return {
    messages,
    totalTokens,
    truncated,
  };
}

/**
 * Reconstruct context for creating a new node with multiple parents
 * This is used when the user initiates a merge
 */
export async function reconstructMergedContext(
  parentIds: string[],
  maxTokens: number = parseInt(process.env.MAX_CONTEXT_TOKENS || '8000')
): Promise<ReconstructedContext> {
  if (parentIds.length === 0) {
    return {
      messages: [],
      totalTokens: 0,
      truncated: false,
    };
  }

  if (parentIds.length === 1) {
    return reconstructContext(parentIds[0], maxTokens);
  }

  // Multi-parent scenario
  const messages = await reconstructMultiContext(parentIds);

  let totalTokens = 0;
  for (const msg of messages) {
    totalTokens += estimateTokens(msg.content);
  }

  let truncated = false;
  if (totalTokens > maxTokens) {
    truncated = true;
    // For now, throw an error. V1.5 will implement smarter summarization
    throw new ContextWindowExceededError(totalTokens, maxTokens);
  }

  return {
    messages,
    totalTokens,
    truncated,
  };
}
