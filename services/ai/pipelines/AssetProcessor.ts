/**
 * Asset post-processing service
 * Handles image format conversion, resizing, and optimization
 */

import type {
  PostProcessingOperation,
  PostProcessingOutput,
  ImageFormat,
} from '../storage/types';
import { PostProcessingError } from '../infrastructure/errors';

// ============================================================================
// Post-Processing Configuration
// ============================================================================

export interface ResizeOptions {
  width?: number;
  height?: number;
  fit?: 'cover' | 'contain' | 'fill';
  quality?: number;
}

export interface ConvertOptions {
  format: ImageFormat;
  quality?: number;
}

export interface CompressOptions {
  quality: number;
  maxFileSize?: number;
}

// ============================================================================
// Asset Processor
// ============================================================================

export class AssetProcessor {
  /**
   * Process an image through multiple operations
   */
  async process(
    imageData: Blob | string,
    operations: PostProcessingOperation[]
  ): Promise<PostProcessingOutput> {
    try {
      let currentBlob = this.toBlob(imageData);

      for (const operation of operations) {
        switch (operation.type) {
          case 'resize':
            currentBlob = await this.resize(currentBlob, operation.params);
            break;
          case 'convert':
            currentBlob = await this.convert(currentBlob, operation.params);
            break;
          case 'compress':
            currentBlob = await this.compress(currentBlob, operation.params);
            break;
          case 'crop':
            currentBlob = await this.crop(currentBlob, operation.params);
            break;
        }
      }

      // For now, return a placeholder path
      // TODO: Integrate with AssetStore to save the processed image
      const processedImagePath = `processed_${Date.now()}.webp`;

      return {
        processedImagePath,
      };
    } catch (error) {
      throw new PostProcessingError(
        `Failed to process image: ${error}`,
        error as Error
      );
    }
  }

  /**
   * Resize image
   */
  private async resize(blob: Blob, options: ResizeOptions): Promise<Blob> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const url = URL.createObjectURL(blob);

      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');

          if (!ctx) {
            throw new Error('Failed to get canvas context');
          }

          // Calculate dimensions
          let { width, height } = this.calculateDimensions(
            img.width,
            img.height,
            options
          );

          canvas.width = width;
          canvas.height = height;

          // Draw resized image
          ctx.drawImage(img, 0, 0, width, height);

          // Convert to blob
          canvas.toBlob(
            (result) => {
              URL.revokeObjectURL(url);
              if (result) {
                resolve(result);
              } else {
                reject(new Error('Failed to create blob from canvas'));
              }
            },
            blob.type,
            options.quality || 0.9
          );
        } catch (error) {
          URL.revokeObjectURL(url);
          reject(error);
        }
      };

      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('Failed to load image'));
      };

      img.src = url;
    });
  }

  /**
   * Convert image format
   */
  private async convert(blob: Blob, options: ConvertOptions): Promise<Blob> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const url = URL.createObjectURL(blob);

      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');

          if (!ctx) {
            throw new Error('Failed to get canvas context');
          }

          canvas.width = img.width;
          canvas.height = img.height;

          ctx.drawImage(img, 0, 0);

          const mimeType = this.getMimeType(options.format);

          canvas.toBlob(
            (result) => {
              URL.revokeObjectURL(url);
              if (result) {
                resolve(result);
              } else {
                reject(new Error('Failed to convert image'));
              }
            },
            mimeType,
            options.quality || 0.9
          );
        } catch (error) {
          URL.revokeObjectURL(url);
          reject(error);
        }
      };

      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('Failed to load image'));
      };

      img.src = url;
    });
  }

  /**
   * Compress image
   */
  private async compress(blob: Blob, options: CompressOptions): Promise<Blob> {
    // Use convert with quality setting
    const format = this.getFormatFromMimeType(blob.type);
    return this.convert(blob, {
      format,
      quality: options.quality,
    });
  }

  /**
   * Crop image
   */
  private async crop(
    blob: Blob,
    options: { x: number; y: number; width: number; height: number }
  ): Promise<Blob> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const url = URL.createObjectURL(blob);

      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');

          if (!ctx) {
            throw new Error('Failed to get canvas context');
          }

          canvas.width = options.width;
          canvas.height = options.height;

          ctx.drawImage(
            img,
            options.x,
            options.y,
            options.width,
            options.height,
            0,
            0,
            options.width,
            options.height
          );

          canvas.toBlob(
            (result) => {
              URL.revokeObjectURL(url);
              if (result) {
                resolve(result);
              } else {
                reject(new Error('Failed to crop image'));
              }
            },
            blob.type,
            0.9
          );
        } catch (error) {
          URL.revokeObjectURL(url);
          reject(error);
        }
      };

      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('Failed to load image'));
      };

      img.src = url;
    });
  }

  /**
   * Calculate dimensions based on resize options
   */
  private calculateDimensions(
    originalWidth: number,
    originalHeight: number,
    options: ResizeOptions
  ): { width: number; height: number } {
    const { width, height, fit = 'contain' } = options;

    if (!width && !height) {
      return { width: originalWidth, height: originalHeight };
    }

    if (width && !height) {
      const ratio = width / originalWidth;
      return { width, height: Math.round(originalHeight * ratio) };
    }

    if (!width && height) {
      const ratio = height / originalHeight;
      return { width: Math.round(originalWidth * ratio), height };
    }

    // Both width and height specified
    if (fit === 'fill') {
      return { width: width!, height: height! };
    }

    const widthRatio = width! / originalWidth;
    const heightRatio = height! / originalHeight;

    if (fit === 'contain') {
      const ratio = Math.min(widthRatio, heightRatio);
      return {
        width: Math.round(originalWidth * ratio),
        height: Math.round(originalHeight * ratio),
      };
    }

    // fit === 'cover'
    const ratio = Math.max(widthRatio, heightRatio);
    return {
      width: Math.round(originalWidth * ratio),
      height: Math.round(originalHeight * ratio),
    };
  }

  /**
   * Convert various input types to Blob
   */
  private toBlob(data: Blob | string): Blob {
    if (data instanceof Blob) {
      return data;
    }

    // Assume base64 string
    const base64 = data.replace(/^data:image\/\w+;base64,/, '');
    const byteString = atob(base64);
    const ab = new ArrayBuffer(byteString.length);
    const ia = new Uint8Array(ab);

    for (let i = 0; i < byteString.length; i++) {
      ia[i] = byteString.charCodeAt(i);
    }

    return new Blob([ab], { type: 'image/png' });
  }

  /**
   * Get MIME type from format
   */
  private getMimeType(format: ImageFormat): string {
    const mimeTypes: Record<ImageFormat, string> = {
      png: 'image/png',
      webp: 'image/webp',
      jpg: 'image/jpeg',
    };
    return mimeTypes[format];
  }

  /**
   * Get format from MIME type
   */
  private getFormatFromMimeType(mimeType: string): ImageFormat {
    if (mimeType.includes('webp')) return 'webp';
    if (mimeType.includes('jpeg') || mimeType.includes('jpg')) return 'jpg';
    return 'png';
  }
}
