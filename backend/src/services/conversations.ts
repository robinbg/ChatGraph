/**
 * Conversation Service
 *
 * Business logic for managing conversations
 */

import { v4 as uuidv4 } from 'uuid';
import { query } from '../db';
import { Conversation, ConversationNotFoundError } from '../types';

/**
 * Create a new conversation
 */
export async function createConversation(
  title?: string
): Promise<Conversation> {
  const id = uuidv4();

  const result = await query<Conversation>(
    `INSERT INTO conversations (id, title)
     VALUES ($1, $2)
     RETURNING *`,
    [id, title || 'New Conversation']
  );

  return {
    ...result.rows[0],
    createdAt: new Date(result.rows[0].createdAt),
    updatedAt: new Date(result.rows[0].updatedAt),
  };
}

/**
 * Get a conversation by ID
 */
export async function getConversation(id: string): Promise<Conversation> {
  const result = await query<Conversation>(
    'SELECT * FROM conversations WHERE id = $1',
    [id]
  );

  if (result.rows.length === 0) {
    throw new ConversationNotFoundError(id);
  }

  return {
    ...result.rows[0],
    createdAt: new Date(result.rows[0].createdAt),
    updatedAt: new Date(result.rows[0].updatedAt),
  };
}

/**
 * Get all conversations (ordered by most recent)
 */
export async function getAllConversations(): Promise<Conversation[]> {
  const result = await query<Conversation>(
    'SELECT * FROM conversations ORDER BY updated_at DESC'
  );

  return result.rows.map((row) => ({
    ...row,
    createdAt: new Date(row.createdAt),
    updatedAt: new Date(row.updatedAt),
  }));
}

/**
 * Update conversation title
 */
export async function updateConversationTitle(
  id: string,
  title: string
): Promise<Conversation> {
  const result = await query<Conversation>(
    `UPDATE conversations
     SET title = $1, updated_at = CURRENT_TIMESTAMP
     WHERE id = $2
     RETURNING *`,
    [title, id]
  );

  if (result.rows.length === 0) {
    throw new ConversationNotFoundError(id);
  }

  return {
    ...result.rows[0],
    createdAt: new Date(result.rows[0].createdAt),
    updatedAt: new Date(result.rows[0].updatedAt),
  };
}

/**
 * Delete a conversation
 */
export async function deleteConversation(id: string): Promise<void> {
  const result = await query(
    'DELETE FROM conversations WHERE id = $1',
    [id]
  );

  if (result.rowCount === 0) {
    throw new ConversationNotFoundError(id);
  }
}
