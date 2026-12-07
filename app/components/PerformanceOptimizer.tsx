'use client';

import { useEffect } from 'react';

export default function PerformanceOptimizer() {
  useEffect(() => {
    // Aggressive LCP optimization
    const optimizeLCP = () => {
      // Force immediate rendering of critical elements
      const criticalElements = document.querySelectorAll('[data-critical]');
      criticalElements.forEach(el => {
        (el as HTMLElement).style.contentVisibility = 'auto';
        (el as HTMLElement).style.containIntrinsicSize = 'auto';
      });

      // Optimize video loading for LCP with highest priority
      const heroVideo = document.querySelector('video');
      if (heroVideo) {
        heroVideo.setAttribute('fetchpriority', 'high');
        heroVideo.setAttribute('loading', 'eager');
        heroVideo.preload = 'auto';
        
        // Force immediate load
        if (heroVideo.readyState === 0) {
          heroVideo.load();
        }
      }

      // CRITICAL: Aggressive LCP logo optimization
      const logoImages = document.querySelectorAll('img[alt*="Logo"], img[src*="logo"]');
      logoImages.forEach(img => {
        const imgEl = img as HTMLImageElement;
        imgEl.setAttribute('fetchpriority', 'high');
        imgEl.loading = 'eager';
        imgEl.decoding = 'sync';
        
        // Force immediate load if not already started
        if (!imgEl.complete && imgEl.naturalWidth === 0) {
          // Create a hidden preload to start download immediately
          const preloadImg = new Image();
          preloadImg.src = imgEl.src;
          preloadImg.onload = () => {
            imgEl.src = imgEl.src; // Trigger redraw
          };
        }
        
        // Optimize container for LCP
        const container = imgEl.closest('[data-critical]');
        if (container) {
          (container as HTMLElement).style.containIntrinsicSize = 'auto';
          (container as HTMLElement).style.contentVisibility = 'auto';
        }
      });

      // Disable all framer-motion animations temporarily for LCP
      const motionElements = document.querySelectorAll('[style*="transform"]');
      motionElements.forEach(el => {
        (el as HTMLElement).style.transform = 'none';
        (el as HTMLElement).style.opacity = '1';
      });

      // Lazy load below-the-fold content
      const observerOptions = {
        rootMargin: '100px 0px',
        threshold: 0.01
      };

      const lazyLoadObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            const element = entry.target as HTMLElement;
            
            // Load lazy content
            if (element.dataset.src) {
              (element as HTMLImageElement).src = element.dataset.src;
              element.removeAttribute('data-src');
            }
            
            // Initialize heavy components
            if (element.classList.contains('lazy-component')) {
              element.classList.add('component-loaded');
            }
            
            lazyLoadObserver.unobserve(element);
          }
        });
      }, observerOptions);

      // Observe lazy elements
      document.querySelectorAll('[data-src], .lazy-component').forEach(el => {
        lazyLoadObserver.observe(el);
      });
    };

    // Run LCP optimization immediately (no delay)
    optimizeLCP();
  }, []);

  useEffect(() => {
    // Preload critical chunks for faster navigation
    const preloadCriticalChunks = () => {
      // Preload route chunks that users are likely to visit
      if ('requestIdleCallback' in window) {
        requestIdleCallback(() => {
          // Preload signup page chunk
          import('../signup/page').catch(() => {});
          // Preload trial page chunk  
          import('../trial/page').catch(() => {});
        });
      }
    };

    preloadCriticalChunks();
  }, []);

  return null; // This is a utility component with no UI
}
