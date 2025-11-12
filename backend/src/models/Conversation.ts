import { query } from '../database/db';
import { Conversation } from '../types';

export class ConversationModel {
  // Create a new conversation
  static async create(title: string = 'New Conversation'): Promise<Conversation> {
    const result = await query(
      'INSERT INTO conversations (title) VALUES ($1) RETURNING *',
      [title]
    );
    return result.rows[0];
  }

  // Get conversation by ID
  static async getById(conversationId: string): Promise<Conversation | null> {
    const result = await query(
      'SELECT * FROM conversations WHERE id = $1',
      [conversationId]
    );
    return result.rows[0] || null;
  }

  // Get all conversations
  static async getAll(): Promise<Conversation[]> {
    const result = await query(
      'SELECT * FROM conversations ORDER BY updated_at DESC'
    );
    return result.rows;
  }

  // Update conversation title
  static async updateTitle(conversationId: string, title: string): Promise<void> {
    await query(
      'UPDATE conversations SET title = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
      [title, conversationId]
    );
  }

  // Delete conversation (cascade will delete nodes and relationships)
  static async delete(conversationId: string): Promise<void> {
    await query(
      'DELETE FROM conversations WHERE id = $1',
      [conversationId]
    );
  }
}
