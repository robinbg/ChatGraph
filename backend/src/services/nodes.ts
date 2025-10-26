/**
 * Node Service
 *
 * Business logic for creating, retrieving, and managing nodes in the conversation graph
 */

import { v4 as uuidv4 } from 'uuid';
import { query } from '../db';
import {
  Node,
  NodeWithParents,
  GraphNode,
  CreateNodeRequest,
  RegenerateNodeRequest,
  NodeNotFoundError,
  ConversationNotFoundError,
} from '../types';
import { reconstructContext, reconstructMergedContext } from './contextReconstruction';
import { generateResponse } from './llm';

/**
 * Create a new node in the conversation graph
 */
export async function createNode(
  request: CreateNodeRequest
): Promise<{ userNode: NodeWithParents; assistantNode?: NodeWithParents }> {
  const { conversationId, role, content, parentIds, model, parameters } = request;

  // Verify conversation exists
  const convResult = await query(
    'SELECT id FROM conversations WHERE id = $1',
    [conversationId]
  );

  if (convResult.rows.length === 0) {
    throw new ConversationNotFoundError(conversationId);
  }

  // Create the user node
  const nodeId = uuidv4();

  await query(
    `INSERT INTO nodes (id, conversation_id, role, content, model, parameters)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [nodeId, conversationId, role, content, model, JSON.stringify(parameters)]
  );

  // Create parent relationships
  for (let i = 0; i < parentIds.length; i++) {
    await query(
      `INSERT INTO node_parents (node_id, parent_id, parent_order)
       VALUES ($1, $2, $3)`,
      [nodeId, parentIds[i], i]
    );
  }

  // Fetch the created node with parents
  const userNode = await getNodeWithParents(nodeId);

  // If it's a user message, generate assistant response
  let assistantNode: NodeWithParents | undefined;

  if (role === 'user' && model) {
    // Reconstruct context
    const context =
      parentIds.length <= 1
        ? await reconstructContext(nodeId)
        : await reconstructMergedContext(parentIds);

    // Add the new user message to context
    const messages = [
      ...context.messages,
      { role: 'user' as const, content },
    ];

    // Generate response
    const llmResponse = await generateResponse({
      model,
      messages,
      parameters,
    });

    // Create assistant node
    const assistantNodeId = uuidv4();

    await query(
      `INSERT INTO nodes (id, conversation_id, role, content, model, token_count, generation_time_ms)
       VALUES ($1, $2, 'assistant', $3, $4, $5, $6)`,
      [
        assistantNodeId,
        conversationId,
        llmResponse.content,
        llmResponse.model,
        llmResponse.tokenCount,
        llmResponse.generationTimeMs,
      ]
    );

    // Link assistant node to user node
    await query(
      `INSERT INTO node_parents (node_id, parent_id, parent_order)
       VALUES ($1, $2, 0)`,
      [assistantNodeId, nodeId]
    );

    assistantNode = await getNodeWithParents(assistantNodeId);
  }

  // Update conversation timestamp
  await query(
    'UPDATE conversations SET updated_at = CURRENT_TIMESTAMP WHERE id = $1',
    [conversationId]
  );

  return { userNode, assistantNode };
}

/**
 * Regenerate an assistant node
 */
export async function regenerateNode(
  request: RegenerateNodeRequest
): Promise<NodeWithParents> {
  const { nodeId, model } = request;

  // Get the original node
  const originalNode = await getNodeWithParents(nodeId);

  if (originalNode.role !== 'assistant') {
    throw new Error('Can only regenerate assistant nodes');
  }

  // Get the parent (should be a user node)
  if (originalNode.parentIds.length === 0) {
    throw new Error('Assistant node has no parent');
  }

  const parentId = originalNode.parentIds[0];
  const parentNode = await getNodeWithParents(parentId);

  // Reconstruct context up to the parent
  const context = await reconstructContext(parentId);

  // Use the specified model or the original model
  const targetModel = model || originalNode.model || process.env.DEFAULT_MODEL || 'gpt-4o';

  // Generate new response
  const llmResponse = await generateResponse({
    model: targetModel,
    messages: context.messages,
    parameters: originalNode.parameters,
  });

  // Create new assistant node (sibling to the original)
  const newNodeId = uuidv4();

  await query(
    `INSERT INTO nodes (id, conversation_id, role, content, model, token_count, generation_time_ms)
     VALUES ($1, $2, 'assistant', $3, $4, $5, $6)`,
    [
      newNodeId,
      originalNode.conversationId,
      llmResponse.content,
      llmResponse.model,
      llmResponse.tokenCount,
      llmResponse.generationTimeMs,
    ]
  );

  // Link to same parent as original node
  await query(
    `INSERT INTO node_parents (node_id, parent_id, parent_order)
     VALUES ($1, $2, 0)`,
    [newNodeId, parentId]
  );

  return getNodeWithParents(newNodeId);
}

/**
 * Get a node with its parent IDs
 */
export async function getNodeWithParents(nodeId: string): Promise<NodeWithParents> {
  const nodeResult = await query<Node>(
    'SELECT * FROM nodes WHERE id = $1',
    [nodeId]
  );

  if (nodeResult.rows.length === 0) {
    throw new NodeNotFoundError(nodeId);
  }

  const node = nodeResult.rows[0];

  const parentsResult = await query<{ parent_id: string }>(
    'SELECT parent_id FROM node_parents WHERE node_id = $1 ORDER BY parent_order',
    [nodeId]
  );

  const parentIds = parentsResult.rows.map((r) => r.parent_id);

  return {
    ...node,
    parentIds,
    createdAt: new Date(node.createdAt),
  };
}

/**
 * Get all nodes for a conversation as a graph structure
 */
export async function getConversationGraph(conversationId: string): Promise<{
  nodes: GraphNode[];
  edges: Array<{ source: string; target: string; order: number }>;
}> {
  // Get all nodes for the conversation
  const nodesResult = await query<Node>(
    'SELECT * FROM nodes WHERE conversation_id = $1 AND deleted_at IS NULL ORDER BY created_at',
    [conversationId]
  );

  // Get all edges
  const edgesResult = await query<{
    node_id: string;
    parent_id: string;
    parent_order: number;
  }>(
    `SELECT np.node_id, np.parent_id, np.parent_order
     FROM node_parents np
     INNER JOIN nodes n ON n.id = np.node_id
     WHERE n.conversation_id = $1 AND n.deleted_at IS NULL`,
    [conversationId]
  );

  // Build parent map
  const parentMap = new Map<string, string[]>();
  const childrenMap = new Map<string, string[]>();

  for (const edge of edgesResult.rows) {
    // Parents for each node
    if (!parentMap.has(edge.node_id)) {
      parentMap.set(edge.node_id, []);
    }
    parentMap.get(edge.node_id)!.push(edge.parent_id);

    // Children for each node
    if (!childrenMap.has(edge.parent_id)) {
      childrenMap.set(edge.parent_id, []);
    }
    childrenMap.get(edge.parent_id)!.push(edge.node_id);
  }

  // Build graph nodes
  const graphNodes: GraphNode[] = nodesResult.rows.map((node) => ({
    ...node,
    createdAt: new Date(node.createdAt),
    parentIds: parentMap.get(node.id) || [],
    children: childrenMap.get(node.id) || [],
  }));

  // Build edges
  const edges = edgesResult.rows.map((edge) => ({
    source: edge.parent_id,
    target: edge.node_id,
    order: edge.parent_order,
  }));

  return { nodes: graphNodes, edges };
}

/**
 * Delete a node (soft delete)
 */
export async function deleteNode(nodeId: string): Promise<void> {
  await query(
    'UPDATE nodes SET deleted_at = CURRENT_TIMESTAMP WHERE id = $1',
    [nodeId]
  );
}
