'use client';

import React from 'react';

interface LoadingAnimationProps {
  size?: 'small' | 'medium' | 'large';
  color?: string;
}

const LoadingAnimation: React.FC<LoadingAnimationProps> = ({ 
  size = 'large', 
  color = '#ffffff' 
}) => {
  const sizeClasses = {
    small: { wrapper: 'w-16 h-4', dot: 'w-2 h-2', pixelSize: 8 },
    medium: { wrapper: 'w-20 h-5', dot: 'w-3 h-3', pixelSize: 12 },
    large: { wrapper: 'w-24 h-6', dot: 'w-4 h-4', pixelSize: 16 }
  };

  const currentSize = sizeClasses[size];

  return (
    <div className={`${currentSize.wrapper} flex gap-1.5 items-center justify-center`}>
      <style jsx>{`
        .loader {
          display: flex;
          gap: 0.6em;
          list-style: none;
        }

        .dots {
          width: ${currentSize.pixelSize}px;
          height: ${currentSize.pixelSize}px;
          border-radius: 50%;
          background: ${color};
        }

        #dot-1 {
          animation: loader-1 0.6s infinite ease-in-out;
        }

        @keyframes loader-1 {
          50% {
            opacity: 0;
            transform: translateY(-0.3em);
          }
        }

        #dot-2 {
          animation: loader-2 0.6s 0.3s infinite ease-in-out;
        }

        @keyframes loader-2 {
          50% {
            opacity: 0;
            transform: translateY(-0.3em);
          }
        }

        #dot-3 {
          animation: loader-3 0.6s 0.6s infinite ease-in-out;
        }

        @keyframes loader-3 {
          50% {
            opacity: 0;
            transform: translateY(-0.3em);
          }
        }
      `}</style>
      
      <div className="loader">
        <li className="dots" id="dot-1"></li>
        <li className="dots" id="dot-2"></li>
        <li className="dots" id="dot-3"></li>
      </div>
    </div>
  );
};

export default LoadingAnimation; 