import { Router, Request, Response } from 'express';
import { ConversationModel } from '../models/Conversation';
import { NodeModel } from '../models/Node';

const router = Router();

// Get all conversations
router.get('/', async (req: Request, res: Response) => {
  try {
    const conversations = await ConversationModel.getAll();
    res.json(conversations);
  } catch (error) {
    console.error('Error fetching conversations:', error);
    res.status(500).json({ error: 'Failed to fetch conversations' });
  }
});

// Create a new conversation
router.post('/', async (req: Request, res: Response) => {
  try {
    const { title } = req.body;
    const conversation = await ConversationModel.create(title || 'New Conversation');
    res.status(201).json(conversation);
  } catch (error) {
    console.error('Error creating conversation:', error);
    res.status(500).json({ error: 'Failed to create conversation' });
  }
});

// Get a specific conversation with its graph structure
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const conversation = await ConversationModel.getById(id);

    if (!conversation) {
      return res.status(404).json({ error: 'Conversation not found' });
    }

    const graph = await NodeModel.getGraphStructure(id);

    res.json({
      conversation,
      graph
    });
  } catch (error) {
    console.error('Error fetching conversation:', error);
    res.status(500).json({ error: 'Failed to fetch conversation' });
  }
});

// Update conversation title
router.patch('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { title } = req.body;

    await ConversationModel.updateTitle(id, title);
    res.json({ success: true });
  } catch (error) {
    console.error('Error updating conversation:', error);
    res.status(500).json({ error: 'Failed to update conversation' });
  }
});

// Delete conversation
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    await ConversationModel.delete(id);
    res.json({ success: true });
  } catch (error) {
    console.error('Error deleting conversation:', error);
    res.status(500).json({ error: 'Failed to delete conversation' });
  }
});

export default router;
