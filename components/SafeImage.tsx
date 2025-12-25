
import React, { useState } from 'react';
import { FALLBACK_IMAGE } from '../constants';

interface SafeImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  fallback?: string;
}

export const SafeImage: React.FC<SafeImageProps> = ({ 
  src, 
  fallback = FALLBACK_IMAGE, 
  className, 
  alt, 
  ...props 
}) => {
  const [imgSrc, setImgSrc] = useState(src);
  const [hasError, setHasError] = useState(false);

  const handleError = () => {
    if (!hasError) {
      setImgSrc(fallback);
      setHasError(true);
    }
  };

  return (
    <img
      {...props}
      src={imgSrc}
      alt={alt || ""}
      className={`${className} transition-opacity duration-500`}
      onError={handleError}
    />
  );
};
