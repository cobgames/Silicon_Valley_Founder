
import React from 'react';

export const Logo: React.FC<{ size?: number }> = ({ size = 32 }) => {
  return (
    <svg 
      width={size} 
      height={size} 
      viewBox="0 0 100 100" 
      fill="none" 
      xmlns="http://www.w3.org/2000/svg"
      className="drop-shadow-sm"
    >
      {/* Main Branching Path */}
      <path 
        d="M50 85V60C50 48 40 42 28 36M50 60C50 48 62 42 74 36" 
        stroke="#A8E6CF" 
        strokeWidth="14" 
        strokeLinecap="round" 
        strokeLinejoin="round"
      />
      
      {/* Bottom Circle */}
      <circle cx="50" cy="85" r="7" fill="#A8E6CF" />
      
      {/* Top Left Hollow Circle */}
      <circle cx="22" cy="30" r="12" stroke="#A8E6CF" strokeWidth="8" fill="transparent" />
      
      {/* Top Right Heart */}
      <path 
        d="M78 32C78 28 75 25 71 25C67 25 64 28 64 32C64 40 78 52 78 52C78 52 92 40 92 32C92 28 89 25 85 25C81 25 78 28 78 32Z" 
        fill="#FFB7B2" 
        transform="translate(0, -5)"
      />
    </svg>
  );
};
