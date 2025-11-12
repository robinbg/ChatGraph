import { Router, Request, Response } from 'express';
import { getAvailableModelsForFrontend } from '../services/aiService';

const router = Router();

// Get available models
router.get('/', async (req: Request, res: Response) => {
  res.json(getAvailableModelsForFrontend());
});

export default router;
