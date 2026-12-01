import React from 'react';

interface BrandLogoProps {
  /** Rendered height in px */
  height?: number;
  className?: string;
}

/** The official navy + orange "bunch&co" wordmark (public/logo.png). */
export const BrandLogo: React.FC<BrandLogoProps> = ({ height = 22, className = '' }) => (
  <img
    src="/logo.png"
    alt="bunch & co"
    height={height}
    style={{ height, width: 'auto' }}
    className={`select-none ${className}`}
    draggable={false}
  />
);
