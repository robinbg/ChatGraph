import { NodeModel } from '../models/Node';
import { ChatMessage, Node } from '../types';

/**
 * Service for reconstructing context from the conversation graph
 * This is critical for FR4.4 - Multi-context inheritance
 */
export class ContextService {
  /**
   * Reconstruct context for a single parent node
   * Returns the full conversation history from root to the given node
   */
  static async reconstructSingleContext(nodeId: string): Promise<ChatMessage[]> {
    const ancestors = await NodeModel.getAncestors(nodeId);

    // Ancestors are returned from deepest to shallowest, reverse for chronological order
    const chronological = ancestors.reverse();

    return chronological.map(node => ({
      role: node.node_type === 'user' ? 'user' : 'assistant',
      content: node.content
    }));
  }

  /**
   * Reconstruct context for multiple parent nodes (for merging)
   * Returns an array of conversation branches
   */
  static async reconstructMultipleContexts(
    parentIds: string[]
  ): Promise<ChatMessage[][]> {
    const branches: ChatMessage[][] = [];

    for (const parentId of parentIds) {
      const context = await this.reconstructSingleContext(parentId);
      branches.push(context);
    }

    return branches;
  }

  /**
   * Get the immediate parent node(s) of a given node
   */
  static async getParentNodes(nodeId: string): Promise<Node[]> {
    const parentIds = await NodeModel.getParentIds(nodeId);
    const parents: Node[] = [];

    for (const parentId of parentIds) {
      const parent = await NodeModel.getById(parentId);
      if (parent) {
        parents.push(parent);
      }
    }

    return parents;
  }

  /**
   * Find the user question node that precedes an assistant node
   * Used for regeneration functionality
   */
  static async findUserQuestionForAssistant(assistantNodeId: string): Promise<Node | null> {
    const parents = await this.getParentNodes(assistantNodeId);

    // The immediate parent should be the user question
    const userNode = parents.find(p => p.node_type === 'user');
    return userNode || null;
  }
}
