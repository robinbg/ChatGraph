import { Router, Request, Response } from 'express';
import { NodeModel } from '../models/Node';
import { ContextService } from '../services/contextService';
import { AIService } from '../services/aiService';
import { CreateNodeRequest, RegenerateRequest, ChatMessage } from '../types';

const router = Router();

/**
 * Create a new node (with branching or merging support)
 * Supports both single parent (branching) and multiple parents (merging)
 */
router.post('/', async (req: Request, res: Response) => {
  try {
    const { conversation_id, parent_ids, content, model }: CreateNodeRequest = req.body;

    // Validation
    if (!conversation_id || !content || !model) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Step 1: Create the user question node
    const userNode = await NodeModel.create(
      conversation_id,
      'user',
      content
    );

    // Step 2: Create relationships with all parent nodes (if any)
    if (parent_ids && parent_ids.length > 0) {
      for (const parentId of parent_ids) {
        await NodeModel.createRelationship(userNode.id, parentId);
      }
    }

    // Step 3: Reconstruct context
    let messages: ChatMessage[];

    if (!parent_ids || parent_ids.length === 0) {
      // Root node - no context
      messages = [];
    } else if (parent_ids.length === 1) {
      // Single parent - standard branching
      messages = await ContextService.reconstructSingleContext(parent_ids[0]);
    } else {
      // Multiple parents - merging
      const branches = await ContextService.reconstructMultipleContexts(parent_ids);
      messages = AIService.buildMergedContext(branches);
    }

    // Add the new user message
    messages.push({
      role: 'user',
      content: content
    });

    // Step 4: Truncate if needed
    messages = AIService.truncateMessages(messages);

    // Step 5: Generate AI response
    const aiResponse = await AIService.generateCompletion(messages, model);

    // Step 6: Create assistant node
    const assistantNode = await NodeModel.create(
      conversation_id,
      'assistant',
      aiResponse,
      model
    );

    // Step 7: Link assistant node to user node
    await NodeModel.createRelationship(assistantNode.id, userNode.id);

    // Return both nodes
    res.status(201).json({
      userNode: {
        ...userNode,
        parent_ids
      },
      assistantNode: {
        ...assistantNode,
        parent_ids: [userNode.id]
      }
    });
  } catch (error) {
    console.error('Error creating node:', error);
    res.status(500).json({ error: 'Failed to create node', details: (error as Error).message });
  }
});

/**
 * Regenerate an assistant node (FR3.1 & FR3.2)
 * Supports both same-model regeneration and model switching
 */
router.post('/regenerate', async (req: Request, res: Response) => {
  try {
    const { node_id, model }: RegenerateRequest = req.body;

    console.log('🔄 Regenerate request:', { node_id, model });

    if (!node_id) {
      return res.status(400).json({ error: 'node_id is required' });
    }

    // Get the assistant node to regenerate
    const assistantNode = await NodeModel.getById(node_id);

    if (!assistantNode) {
      return res.status(404).json({ error: 'Node not found' });
    }

    if (assistantNode.node_type !== 'assistant') {
      return res.status(400).json({ error: 'Can only regenerate assistant nodes' });
    }

    // Find the user question node
    const userNode = await ContextService.findUserQuestionForAssistant(node_id);

    if (!userNode) {
      return res.status(400).json({ error: 'Could not find user question for this assistant node' });
    }

    // Get parent IDs of the user node
    const userParentIds = await NodeModel.getParentIds(userNode.id);

    // Reconstruct context
    let messages: ChatMessage[];

    if (userParentIds.length === 0) {
      // Root node
      messages = [];
    } else if (userParentIds.length === 1) {
      messages = await ContextService.reconstructSingleContext(userParentIds[0]);
    } else {
      // Merged context
      const branches = await ContextService.reconstructMultipleContexts(userParentIds);
      messages = AIService.buildMergedContext(branches);
    }

    // Add the user question
    messages.push({
      role: 'user',
      content: userNode.content
    });

    // Truncate if needed
    messages = AIService.truncateMessages(messages);

    // Use provided model or original model
    const modelToUse = model || assistantNode.model || 'gpt-4o';

    console.log('🤖 Using model:', modelToUse, '(requested:', model, ', original:', assistantNode.model, ')');

    // Generate new response
    const aiResponse = await AIService.generateCompletion(messages, modelToUse);

    // Create new assistant node (sibling to the original)
    const newAssistantNode = await NodeModel.create(
      assistantNode.conversation_id,
      'assistant',
      aiResponse,
      modelToUse
    );

    // Link to the same user node
    await NodeModel.createRelationship(newAssistantNode.id, userNode.id);

    res.status(201).json({
      ...newAssistantNode,
      parent_ids: [userNode.id]
    });
  } catch (error) {
    console.error('Error regenerating node:', error);
    res.status(500).json({ error: 'Failed to regenerate node', details: (error as Error).message });
  }
});

/**
 * Get a specific node with its relationships
 */
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const node = await NodeModel.getById(id);

    if (!node) {
      return res.status(404).json({ error: 'Node not found' });
    }

    const parent_ids = await NodeModel.getParentIds(id);
    const children_ids = await NodeModel.getChildrenIds(id);

    res.json({
      ...node,
      parent_ids,
      children_ids
    });
  } catch (error) {
    console.error('Error fetching node:', error);
    res.status(500).json({ error: 'Failed to fetch node' });
  }
});

export default router;
