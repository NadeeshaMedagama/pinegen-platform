'use client';

import React from 'react';

interface DotsLoaderProps {
  size?: 'small' | 'medium' | 'large';
  color?: string;
  className?: string;
}

const DotsLoader: React.FC<DotsLoaderProps> = ({ 
  size = 'medium', 
  color = '#ffffff',
  className = ''
}) => {
  const sizeClasses = {
    small: { wrapper: 'w-12 h-4', pixelSize: 6 },
    medium: { wrapper: 'w-16 h-5', pixelSize: 8 },
    large: { wrapper: 'w-20 h-6', pixelSize: 10 }
  };

  const currentSize = sizeClasses[size];

  return (
    <div className={`${currentSize.wrapper} flex gap-1 items-center justify-center ${className}`}>
      <style jsx>{`
        .loader {
          display: flex;
          gap: 0.4em;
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

export default DotsLoader; 