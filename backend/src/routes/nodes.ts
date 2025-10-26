/**
 * Node API Routes
 */

import { Router, Request, Response } from 'express';
import * as nodeService from '../services/nodes';
import { CreateNodeRequest, RegenerateNodeRequest } from '../types';

const router = Router();

/**
 * POST /api/nodes
 * Create a new node (and optionally generate assistant response)
 */
router.post('/', async (req: Request, res: Response) => {
  try {
    const request = req.body as CreateNodeRequest;
    const { userNode, assistantNode } = await nodeService.createNode(request);

    res.status(201).json({ userNode, assistantNode });
  } catch (error: any) {
    console.error('Error creating node:', error);
    const statusCode = error.statusCode || 500;
    res.status(statusCode).json({ error: error.message, code: error.code });
  }
});

/**
 * POST /api/nodes/:id/regenerate
 * Regenerate an assistant node
 */
router.post('/:id/regenerate', async (req: Request, res: Response) => {
  try {
    const request: RegenerateNodeRequest = {
      nodeId: req.params.id,
      model: req.body.model,
    };

    const node = await nodeService.regenerateNode(request);
    res.json({ node });
  } catch (error: any) {
    console.error('Error regenerating node:', error);
    const statusCode = error.statusCode || 500;
    res.status(statusCode).json({ error: error.message, code: error.code });
  }
});

/**
 * GET /api/nodes/:id
 * Get a specific node
 */
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const node = await nodeService.getNodeWithParents(req.params.id);
    res.json({ node });
  } catch (error: any) {
    const statusCode = error.statusCode || 500;
    res.status(statusCode).json({ error: error.message });
  }
});

/**
 * DELETE /api/nodes/:id
 * Soft delete a node
 */
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    await nodeService.deleteNode(req.params.id);
    res.status(204).send();
  } catch (error: any) {
    const statusCode = error.statusCode || 500;
    res.status(statusCode).json({ error: error.message });
  }
});

export default router;
