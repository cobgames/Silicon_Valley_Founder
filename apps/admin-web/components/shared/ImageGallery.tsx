import React, { useState } from 'react';
import type { ImageVersion } from '../../types';

interface Props {
  images: ImageVersion[];
  promptVersion: number;
}

export const ImageGallery: React.FC<Props> = ({ images, promptVersion }) => {
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  if (images.length === 0) return null;

  const currentImage = lightboxIdx !== null ? images[lightboxIdx] : null;

  return (
    <>
      <div style={{ fontSize: 11, color: '#64748b', marginBottom: 6 }}>
        Generated Images for Prompt v{promptVersion} ({images.length})
      </div>
      <div className="admin-image-gallery">
        {images.map((iv, idx) => (
          <div
            key={`${iv.promptVersion}.${iv.imageIndex}`}
            className="admin-image-thumb"
            onClick={() => setLightboxIdx(idx)}
          >
            {iv.imageBase64 ? (
              <img
                src={`data:image/png;base64,${iv.imageBase64}`}
                alt={`v${iv.promptVersion}.${iv.imageIndex}`}
              />
            ) : (
              <div style={{
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                height: '100%', color: '#475569', fontSize: 11,
              }}>
                No image
              </div>
            )}
            <div style={{
              position: 'absolute', bottom: 4, left: 4,
              fontSize: 10, fontWeight: 700, fontFamily: 'monospace',
              color: '#94a3b8', background: 'rgba(15,17,23,0.8)',
              padding: '1px 4px', borderRadius: 3,
            }}>
              v{iv.promptVersion}.{iv.imageIndex}
            </div>
          </div>
        ))}
      </div>

      {/* Lightbox overlay */}
      {currentImage && lightboxIdx !== null && (
        <div
          style={{
            position: 'fixed', inset: 0, zIndex: 9999,
            background: 'rgba(0,0,0,0.85)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer',
          }}
          onClick={() => setLightboxIdx(null)}
        >
          <div
            style={{ position: 'relative', maxWidth: '90vw', maxHeight: '90vh' }}
            onClick={(e) => e.stopPropagation()}
          >
            {currentImage.imageBase64 && (
              <img
                src={`data:image/png;base64,${currentImage.imageBase64}`}
                alt="Full size"
                style={{ maxWidth: '90vw', maxHeight: '85vh', borderRadius: 8 }}
              />
            )}
            <div style={{
              position: 'absolute', bottom: -30, left: 0, right: 0,
              textAlign: 'center', color: '#94a3b8', fontSize: 12,
            }}>
              v{currentImage.promptVersion}.{currentImage.imageIndex}
              {' — '}{currentImage.model}
              {currentImage.seed != null && ` — seed: ${currentImage.seed}`}
              {' — '}{new Date(currentImage.timestamp).toLocaleString()}
            </div>

            {/* Nav arrows */}
            {images.length > 1 && (
              <>
                <button
                  style={{
                    position: 'absolute', left: -50, top: '50%', transform: 'translateY(-50%)',
                    background: 'rgba(255,255,255,0.1)', border: 'none', color: '#e2e8f0',
                    fontSize: 24, width: 40, height: 40, borderRadius: 20, cursor: 'pointer',
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    setLightboxIdx((lightboxIdx - 1 + images.length) % images.length);
                  }}
                >
                  ‹
                </button>
                <button
                  style={{
                    position: 'absolute', right: -50, top: '50%', transform: 'translateY(-50%)',
                    background: 'rgba(255,255,255,0.1)', border: 'none', color: '#e2e8f0',
                    fontSize: 24, width: 40, height: 40, borderRadius: 20, cursor: 'pointer',
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    setLightboxIdx((lightboxIdx + 1) % images.length);
                  }}
                >
                  ›
                </button>
              </>
            )}

            {/* Close button */}
            <button
              style={{
                position: 'absolute', top: -40, right: 0,
                background: 'none', border: 'none', color: '#94a3b8',
                fontSize: 18, cursor: 'pointer',
              }}
              onClick={() => setLightboxIdx(null)}
            >
              ✕
            </button>
          </div>
        </div>
      )}
    </>
  );
};
