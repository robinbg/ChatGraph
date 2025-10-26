/**
 * Conversation API Routes
 */

import { Router, Request, Response } from 'express';
import * as conversationService from '../services/conversations';
import { getConversationGraph } from '../services/nodes';
import { CreateConversationRequest } from '../types';

const router = Router();

/**
 * POST /api/conversations
 * Create a new conversation
 */
router.post('/', async (req: Request, res: Response) => {
  try {
    const { title } = req.body as CreateConversationRequest;
    const conversation = await conversationService.createConversation(title);

    res.status(201).json({ conversation });
  } catch (error: any) {
    console.error('Error creating conversation:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/conversations
 * Get all conversations
 */
router.get('/', async (req: Request, res: Response) => {
  try {
    const conversations = await conversationService.getAllConversations();
    res.json({ conversations });
  } catch (error: any) {
    console.error('Error fetching conversations:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/conversations/:id
 * Get a specific conversation
 */
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const conversation = await conversationService.getConversation(req.params.id);
    res.json({ conversation });
  } catch (error: any) {
    const statusCode = error.statusCode || 500;
    res.status(statusCode).json({ error: error.message });
  }
});

/**
 * GET /api/conversations/:id/graph
 * Get the full conversation graph
 */
router.get('/:id/graph', async (req: Request, res: Response) => {
  try {
    const conversation = await conversationService.getConversation(req.params.id);
    const { nodes, edges } = await getConversationGraph(req.params.id);

    res.json({ conversation, nodes, edges });
  } catch (error: any) {
    const statusCode = error.statusCode || 500;
    res.status(statusCode).json({ error: error.message });
  }
});

/**
 * PATCH /api/conversations/:id
 * Update conversation title
 */
router.patch('/:id', async (req: Request, res: Response) => {
  try {
    const { title } = req.body;
    const conversation = await conversationService.updateConversationTitle(
      req.params.id,
      title
    );

    res.json({ conversation });
  } catch (error: any) {
    const statusCode = error.statusCode || 500;
    res.status(statusCode).json({ error: error.message });
  }
});

/**
 * DELETE /api/conversations/:id
 * Delete a conversation
 */
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    await conversationService.deleteConversation(req.params.id);
    res.status(204).send();
  } catch (error: any) {
    const statusCode = error.statusCode || 500;
    res.status(statusCode).json({ error: error.message });
  }
});

export default router;
