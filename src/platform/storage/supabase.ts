/**
 * Supabase 存储实现
 */

import { createClient, SupabaseClient } from '@supabase/supabase-js';
import type { IStorage } from '../types';

export class SupabaseStorage implements IStorage {
  private client: SupabaseClient;
  private bucketName: string;

  constructor(url: string, anonKey: string, bucketName: string = 'game-assets') {
    this.client = createClient(url, anonKey);
    this.bucketName = bucketName;
  }

  async upload(file: Buffer | Blob, path: string): Promise<string> {
    const { data, error } = await this.client.storage
      .from(this.bucketName)
      .upload(path, file, {
        cacheControl: '3600',
        upsert: true,
      });

    if (error) throw new Error(`Failed to upload file: ${error.message}`);
    return data.path;
  }

  async download(path: string): Promise<Blob> {
    const { data, error } = await this.client.storage
      .from(this.bucketName)
      .download(path);

    if (error) throw new Error(`Failed to download file: ${error.message}`);
    return data;
  }

  async delete(path: string): Promise<void> {
    const { error } = await this.client.storage
      .from(this.bucketName)
      .remove([path]);

    if (error) throw new Error(`Failed to delete file: ${error.message}`);
  }

  async getUrl(path: string): Promise<string> {
    const { data } = this.client.storage
      .from(this.bucketName)
      .getPublicUrl(path);

    return data.publicUrl;
  }

  async list(prefix: string): Promise<string[]> {
    const { data, error } = await this.client.storage
      .from(this.bucketName)
      .list(prefix);

    if (error) throw new Error(`Failed to list files: ${error.message}`);
    return data.map((file) => `${prefix}/${file.name}`);
  }
}
