/**
 * Text generation provider interface
 */

import type {
  TextGenerationRequest,
  TextGenerationResponse,
  TextProviderCapabilities,
} from '../../types';

export interface ITextProvider {
  /**
   * Provider name
   */
  readonly name: string;

  /**
   * Provider capabilities
   */
  readonly capabilities: TextProviderCapabilities;

  /**
   * Generate text from prompt
   */
  generate(request: TextGenerationRequest): Promise<TextGenerationResponse>;

  /**
   * Generate text with streaming (optional)
   */
  generateStream?(request: TextGenerationRequest): AsyncGenerator<string>;

  /**
   * Validate provider configuration
   */
  validateConfig(): Promise<boolean>;
}
