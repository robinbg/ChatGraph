/**
 * Models API Routes
 */

import { Router, Request, Response } from 'express';
import { getAvailableModels } from '../services/llm';

const router = Router();

/**
 * GET /api/models
 * Get list of available LLM models
 */
router.get('/', async (req: Request, res: Response) => {
  try {
    const models = getAvailableModels();
    res.json({ models });
  } catch (error: any) {
    console.error('Error fetching models:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
