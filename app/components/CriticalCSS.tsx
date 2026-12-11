'use client';

import { useEffect } from 'react';

export default function CriticalCSS() {
  useEffect(() => {
    // Inline critical CSS for immediate rendering
    const style = document.createElement('style');
    style.textContent = `
      /* Critical above-the-fold styles */
      .hero-critical {
        position: relative;
        width: 100%;
        min-height: 100%;
        background: #000000;
        display: flex;
        align-items: center;
        justify-content: center;
        overflow: hidden;
      }
      
      .video-critical {
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        object-fit: cover;
        z-index: 0;
      }
      
      .overlay-critical {
        position: absolute;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.6);
        z-index: 1;
      }
      
      .content-critical {
        position: relative;
        z-index: 2;
        text-align: center;
        color: white;
        padding: 2rem;
      }
      
      .title-critical {
        font-size: clamp(3rem, 8vw, 8rem);
        font-weight: 700;
        margin-bottom: 1rem;
        background: linear-gradient(90deg, #00B2FF, #543EFF, #FF00E5, #00B2FF, #543EFF);
        background-clip: text;
        -webkit-background-clip: text;
        -webkit-text-fill-color: transparent;
        line-height: 1.1;
      }
      
      .subtitle-critical {
        font-size: clamp(2rem, 5vw, 4rem);
        font-weight: 700;
        margin-bottom: 2rem;
        color: #7dd3fc;
        line-height: 1.2;
      }
      
      .logo-critical {
        width: clamp(200px, 25vw, 400px);
        height: auto;
        border-radius: 50%;
        margin: 2rem auto;
        display: block;
        content-visibility: auto;
        contain-intrinsic-size: 400px;
        will-change: transform;
      }
      
      /* LCP Logo specific optimizations */
      img[alt*="Logo"] {
        content-visibility: auto !important;
        contain-intrinsic-size: auto !important;
        image-rendering: -webkit-optimize-contrast;
        image-rendering: optimize-contrast;
        image-rendering: crisp-edges;
      }
      
      .cta-critical {
        background: linear-gradient(90deg, #2C7EF8, #A146E6, #F63689);
        color: white;
        padding: 1rem 2rem;
        border-radius: 2rem;
        font-weight: 600;
        text-decoration: none;
        display: inline-block;
        margin: 1rem;
        border: none;
        cursor: pointer;
      }
      
      /* Hide non-critical content until after LCP */
      .non-critical {
        display: none;
      }
      
      /* Force immediate visibility */
      .force-visible {
        opacity: 1 !important;
        transform: none !important;
        animation: none !important;
      }
    `;
    
    document.head.appendChild(style);
    
    // Apply critical classes to hero elements
    const heroSection = document.querySelector('[data-hero]');
    if (heroSection) {
      heroSection.classList.add('hero-critical');
    }
    
    // Force visibility of critical elements
    const criticalElements = document.querySelectorAll('[data-critical]');
    criticalElements.forEach(el => {
      el.classList.add('force-visible');
    });
    
    return () => {
      if (style.parentNode) {
        style.parentNode.removeChild(style);
      }
    };
  }, []);

  return null;
}
