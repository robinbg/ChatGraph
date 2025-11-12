import { query } from '../database/db';
import { Node } from '../types';

export class NodeModel {
  // Create a new node
  static async create(
    conversationId: string,
    nodeType: 'user' | 'assistant',
    content: string,
    model?: string,
    metadata?: any
  ): Promise<Node> {
    const result = await query(
      `INSERT INTO nodes (conversation_id, node_type, content, model, metadata)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [conversationId, nodeType, content, model, metadata || {}]
    );
    return result.rows[0];
  }

  // Get node by ID
  static async getById(nodeId: string): Promise<Node | null> {
    const result = await query(
      'SELECT * FROM nodes WHERE id = $1',
      [nodeId]
    );
    return result.rows[0] || null;
  }

  // Get all nodes for a conversation
  static async getByConversationId(conversationId: string): Promise<Node[]> {
    const result = await query(
      'SELECT * FROM nodes WHERE conversation_id = $1 ORDER BY created_at ASC',
      [conversationId]
    );
    return result.rows;
  }

  // Create parent-child relationship
  static async createRelationship(childId: string, parentId: string): Promise<void> {
    await query(
      `INSERT INTO node_relationships (child_node_id, parent_node_id)
       VALUES ($1, $2)
       ON CONFLICT (child_node_id, parent_node_id) DO NOTHING`,
      [childId, parentId]
    );
  }

  // Get all parent IDs for a node
  static async getParentIds(nodeId: string): Promise<string[]> {
    const result = await query(
      'SELECT parent_node_id FROM node_relationships WHERE child_node_id = $1',
      [nodeId]
    );
    return result.rows.map(row => row.parent_node_id);
  }

  // Get all children IDs for a node
  static async getChildrenIds(nodeId: string): Promise<string[]> {
    const result = await query(
      'SELECT child_node_id FROM node_relationships WHERE parent_node_id = $1',
      [nodeId]
    );
    return result.rows.map(row => row.child_node_id);
  }

  // Recursively get all ancestor nodes (context) for a single parent
  static async getAncestors(nodeId: string): Promise<Node[]> {
    const result = await query(
      `WITH RECURSIVE ancestors AS (
        -- Base case: start with the given node
        SELECT n.*, 0 as depth
        FROM nodes n
        WHERE n.id = $1

        UNION ALL

        -- Recursive case: find parents
        SELECT n.*, a.depth + 1
        FROM nodes n
        INNER JOIN node_relationships nr ON n.id = nr.parent_node_id
        INNER JOIN ancestors a ON nr.child_node_id = a.id
      )
      SELECT DISTINCT id, conversation_id, node_type, content, model, created_at, metadata, depth
      FROM ancestors
      ORDER BY depth DESC`,
      [nodeId]
    );
    return result.rows;
  }

  // Get full graph structure for a conversation
  static async getGraphStructure(conversationId: string) {
    const nodes = await this.getByConversationId(conversationId);

    const relationships = await query(
      `SELECT nr.* FROM node_relationships nr
       INNER JOIN nodes n ON nr.child_node_id = n.id
       WHERE n.conversation_id = $1`,
      [conversationId]
    );

    // Attach parent and children IDs to each node
    const nodesWithRelations = nodes.map(node => {
      const parents = relationships.rows
        .filter(r => r.child_node_id === node.id)
        .map(r => r.parent_node_id);

      const children = relationships.rows
        .filter(r => r.parent_node_id === node.id)
        .map(r => r.child_node_id);

      return {
        ...node,
        parent_ids: parents,
        children_ids: children
      };
    });

    return {
      nodes: nodesWithRelations,
      edges: relationships.rows.map(r => ({
        id: r.id,
        source: r.parent_node_id,
        target: r.child_node_id
      }))
    };
  }
}
