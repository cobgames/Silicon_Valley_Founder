/**
 * Supabase 数据库实现
 */

import { createClient, SupabaseClient } from '@supabase/supabase-js';
import type {
  IDatabase,
  User,
  CreateUserDto,
  UpdateUserDto,
  Game,
  CreateGameDto,
  UpdateGameDto,
  GameFilters,
  Content,
  CreateContentDto,
} from '../types';

export class SupabaseDatabase implements IDatabase {
  private client: SupabaseClient;

  constructor(url: string, anonKey: string) {
    this.client = createClient(url, anonKey);
  }

  // ============================================================================
  // 用户管理
  // ============================================================================

  async getUser(id: string): Promise<User> {
    const { data, error } = await this.client
      .from('users')
      .select('*')
      .eq('id', id)
      .single();

    if (error) throw new Error(`Failed to get user: ${error.message}`);
    return data as User;
  }

  async getUserByEmail(email: string): Promise<User | null> {
    const { data, error } = await this.client
      .from('users')
      .select('*')
      .eq('email', email)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null; // Not found
      throw new Error(`Failed to get user by email: ${error.message}`);
    }
    return data as User;
  }

  async createUser(data: CreateUserDto): Promise<User> {
    const { data: user, error } = await this.client
      .from('users')
      .insert({
        email: data.email,
        username: data.username,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) throw new Error(`Failed to create user: ${error.message}`);
    return user as User;
  }

  async updateUser(id: string, data: UpdateUserDto): Promise<User> {
    const { data: user, error } = await this.client
      .from('users')
      .update({
        ...data,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();

    if (error) throw new Error(`Failed to update user: ${error.message}`);
    return user as User;
  }

  async deleteUser(id: string): Promise<void> {
    const { error } = await this.client.from('users').delete().eq('id', id);

    if (error) throw new Error(`Failed to delete user: ${error.message}`);
  }

  // ============================================================================
  // 游戏管理
  // ============================================================================

  async getGame(id: string): Promise<Game> {
    const { data, error } = await this.client
      .from('games')
      .select('*')
      .eq('id', id)
      .single();

    if (error) throw new Error(`Failed to get game: ${error.message}`);
    return data as Game;
  }

  async listGames(filters: GameFilters): Promise<Game[]> {
    let query = this.client.from('games').select('*');

    if (filters.user_id) {
      query = query.eq('user_id', filters.user_id);
    }
    if (filters.project_id) {
      query = query.eq('project_id', filters.project_id);
    }
    if (filters.is_public !== undefined) {
      query = query.eq('is_public', filters.is_public);
    }
    if (filters.limit) {
      query = query.limit(filters.limit);
    }
    if (filters.offset) {
      query = query.range(filters.offset, filters.offset + (filters.limit || 10) - 1);
    }

    const { data, error } = await query;

    if (error) throw new Error(`Failed to list games: ${error.message}`);
    return data as Game[];
  }

  async createGame(data: CreateGameDto): Promise<Game> {
    const { data: game, error } = await this.client
      .from('games')
      .insert({
        user_id: data.user_id,
        project_id: data.project_id,
        name: data.name,
        description: data.description,
        config: data.config,
        is_public: data.is_public ?? false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) throw new Error(`Failed to create game: ${error.message}`);
    return game as Game;
  }

  async updateGame(id: string, data: UpdateGameDto): Promise<Game> {
    const { data: game, error } = await this.client
      .from('games')
      .update({
        ...data,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();

    if (error) throw new Error(`Failed to update game: ${error.message}`);
    return game as Game;
  }

  async deleteGame(id: string): Promise<void> {
    const { error } = await this.client.from('games').delete().eq('id', id);

    if (error) throw new Error(`Failed to delete game: ${error.message}`);
  }

  // ============================================================================
  // 内容管理
  // ============================================================================

  async getContent(id: string): Promise<Content> {
    const { data, error } = await this.client
      .from('content')
      .select('*')
      .eq('id', id)
      .single();

    if (error) throw new Error(`Failed to get content: ${error.message}`);
    return data as Content;
  }

  async listContent(game_id: string): Promise<Content[]> {
    const { data, error } = await this.client
      .from('content')
      .select('*')
      .eq('game_id', game_id);

    if (error) throw new Error(`Failed to list content: ${error.message}`);
    return data as Content[];
  }

  async createContent(data: CreateContentDto): Promise<Content> {
    const { data: content, error } = await this.client
      .from('content')
      .insert({
        game_id: data.game_id,
        type: data.type,
        data: data.data,
        created_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) throw new Error(`Failed to create content: ${error.message}`);
    return content as Content;
  }

  async deleteContent(id: string): Promise<void> {
    const { error } = await this.client.from('content').delete().eq('id', id);

    if (error) throw new Error(`Failed to delete content: ${error.message}`);
  }
}
