/**
 * Image generation provider interface
 */

import type {
  ImageGenerationRequest,
  ImageGenerationResponse,
  ImageProviderCapabilities,
} from '../../types';

export interface IImageProvider {
  /**
   * Provider name
   */
  readonly name: string;

  /**
   * Provider capabilities
   */
  readonly capabilities: ImageProviderCapabilities;

  /**
   * Generate image from prompt
   */
  generate(request: ImageGenerationRequest): Promise<ImageGenerationResponse>;

  /**
   * Get generation status (for async providers)
   */
  getStatus?(taskId: string): Promise<'pending' | 'completed' | 'failed'>;

  /**
   * Validate provider configuration
   */
  validateConfig(): Promise<boolean>;
}
