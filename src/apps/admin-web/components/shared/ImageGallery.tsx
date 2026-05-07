import React, { useState } from 'react';
import type { ImageVersion } from '../../types';

interface Props {
  images: ImageVersion[];
  promptVersion: number;
  activeImageKey?: string | null;
  onUseAsAsset?: (image: ImageVersion) => void;
  onFinalizeAsAsset?: (image: ImageVersion) => void | Promise<void>;
  finalizingImageKey?: string | null;
  onRevealImagePath?: (image: ImageVersion) => void | Promise<void>;
}

export const ImageGallery: React.FC<Props> = ({
  images,
  promptVersion,
  activeImageKey,
  onUseAsAsset,
  onFinalizeAsAsset,
  finalizingImageKey,
  onRevealImagePath,
}) => {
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
            onClick={(event) => {
              const target = event.target as HTMLElement | null;
              if (target?.closest('[data-image-action="1"]')) return;
              setLightboxIdx(idx);
            }}
          >
            {iv.imageBase64 ? (
              <img
                src={`data:image/png;base64,${iv.imageBase64}`}
                alt={`v${iv.promptVersion}.${iv.imageIndex}`}
              />
            ) : (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  height: '100%',
                  color: '#475569',
                  fontSize: 11,
                }}
              >
                No image
              </div>
            )}
            <div
              style={{
                position: 'absolute',
                bottom: 4,
                left: 4,
                fontSize: 10,
                fontWeight: 700,
                fontFamily: 'monospace',
                color: '#94a3b8',
                background: 'rgba(15,17,23,0.8)',
                padding: '1px 4px',
                borderRadius: 3,
              }}
            >
              v{iv.promptVersion}.{iv.imageIndex}
            </div>
            {activeImageKey === `${iv.promptVersion}.${iv.imageIndex}` && (
              <div
                style={{
                  position: 'absolute',
                  top: 4,
                  left: 4,
                  fontSize: 10,
                  fontWeight: 700,
                  color: '#a7f3d0',
                  background: 'rgba(6, 78, 59, 0.92)',
                  padding: '1px 6px',
                  borderRadius: 4,
                }}
              >
                ACTIVE
              </div>
            )}
            {(onUseAsAsset || onFinalizeAsAsset) && (
              <div
                style={{
                  position: 'absolute',
                  top: 4,
                  right: 4,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 4,
                }}
              >
                {onUseAsAsset && (
                  <button
                    type="button"
                    data-image-action="1"
                    className="admin-btn"
                    style={{
                      fontSize: 10,
                      padding: '2px 6px',
                      minHeight: 'auto',
                      lineHeight: 1.2,
                      background: 'rgba(15, 23, 42, 0.85)',
                    }}
                    onClick={(event) => {
                      event.preventDefault();
                      event.stopPropagation();
                      onUseAsAsset(iv);
                    }}
                  >
                    Use
                  </button>
                )}
                {onFinalizeAsAsset && (
                  <button
                    type="button"
                    data-image-action="1"
                    className="admin-btn"
                    style={{
                      fontSize: 10,
                      padding: '2px 6px',
                      minHeight: 'auto',
                      lineHeight: 1.2,
                      background: 'rgba(30, 41, 59, 0.92)',
                    }}
                    disabled={finalizingImageKey === `${iv.promptVersion}.${iv.imageIndex}`}
                    onClick={async (event) => {
                      event.preventDefault();
                      event.stopPropagation();
                      await onFinalizeAsAsset(iv);
                    }}
                  >
                    {finalizingImageKey === `${iv.promptVersion}.${iv.imageIndex}`
                      ? 'Finalizing…'
                      : 'Finalize'}
                  </button>
                )}
                {onRevealImagePath && iv.originalPath && (
                  <button
                    type="button"
                    data-image-action="1"
                    className="admin-btn"
                    style={{
                      fontSize: 10,
                      padding: '2px 6px',
                      minHeight: 'auto',
                      lineHeight: 1.2,
                      background: 'rgba(51, 65, 85, 0.95)',
                    }}
                    onClick={async (event) => {
                      event.preventDefault();
                      event.stopPropagation();
                      await onRevealImagePath(iv);
                    }}
                  >
                    Path
                  </button>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Lightbox overlay */}
      {currentImage && lightboxIdx !== null && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 9999,
            background: 'rgba(0,0,0,0.85)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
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
            <div
              style={{
                position: 'absolute',
                bottom: -30,
                left: 0,
                right: 0,
                textAlign: 'center',
                color: '#94a3b8',
                fontSize: 12,
              }}
            >
              v{currentImage.promptVersion}.{currentImage.imageIndex}
              {' — '}
              {currentImage.model}
              {currentImage.seed != null && ` — seed: ${currentImage.seed}`}
              {' — '}
              {new Date(currentImage.timestamp).toLocaleString()}
              {currentImage.originalPath ? ` — ${currentImage.originalPath}` : ''}
            </div>

            {/* Nav arrows */}
            {images.length > 1 && (
              <>
                <button
                  type="button"
                  style={{
                    position: 'absolute',
                    left: -50,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'rgba(255,255,255,0.1)',
                    border: 'none',
                    color: '#e2e8f0',
                    fontSize: 24,
                    width: 40,
                    height: 40,
                    borderRadius: 20,
                    cursor: 'pointer',
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    setLightboxIdx((lightboxIdx - 1 + images.length) % images.length);
                  }}
                >
                  ‹
                </button>
                <button
                  type="button"
                  style={{
                    position: 'absolute',
                    right: -50,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'rgba(255,255,255,0.1)',
                    border: 'none',
                    color: '#e2e8f0',
                    fontSize: 24,
                    width: 40,
                    height: 40,
                    borderRadius: 20,
                    cursor: 'pointer',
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
              type="button"
              style={{
                position: 'absolute',
                top: -40,
                right: 0,
                background: 'none',
                border: 'none',
                color: '#94a3b8',
                fontSize: 18,
                cursor: 'pointer',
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
