import React from 'react';

export const PipelineAnimationsStyles = () => (
  <style>{`
    /* 
      PineGen AI Pipeline Loading Animation System Styles
      Strictly namespaced with "pipeline-status-" prefix 
    */

    /* Respect prefers-reduced-motion */
    @media (prefers-reduced-motion: reduce) {
      .pipeline-status-anim,
      .pipeline-status-scan-band,
      .pipeline-status-glass-drift,
      .pipeline-status-line-flash-1,
      .pipeline-status-line-flash-2,
      .pipeline-status-line-flash-3,
      .pipeline-status-req-1,
      .pipeline-status-req-2,
      .pipeline-status-req-3,
      .pipeline-status-chk-1,
      .pipeline-status-icn-1,
      .pipeline-status-chk-2,
      .pipeline-status-icn-2,
      .pipeline-status-chk-3,
      .pipeline-status-icn-3,
      .pipeline-status-chk-4,
      .pipeline-status-icn-4,
      .pipeline-status-code-line-1,
      .pipeline-status-code-line-2,
      .pipeline-status-code-line-3,
      .pipeline-status-cursor,
      .pipeline-status-gear,
      .pipeline-status-dot-1,
      .pipeline-status-dot-2,
      .pipeline-status-dot-3,
      .pipeline-status-val-1,
      .pipeline-status-val-2,
      .pipeline-status-val-3,
      .pipeline-status-diff-old,
      .pipeline-status-diff-new,
      .pipeline-status-wrench,
      .pipeline-status-bar-sheen {
        animation: none !important;
        transition: none !important;
      }
    }

    /* 1. Preparing Request */
    @keyframes pipeline-status-scan-down {
      0% { transform: translateY(-100%); opacity: 0; }
      10% { opacity: 1; }
      90% { opacity: 1; }
      100% { transform: translateY(400%); opacity: 0; }
    }
    .pipeline-status-scan-band {
      animation: pipeline-status-scan-down 2s linear infinite;
    }

    /* 2. Keyword Search */
    @keyframes pipeline-status-drift {
      0%, 100% { transform: translate(0, 0); }
      33% { transform: translate(20px, 15px); }
      66% { transform: translate(-10px, 25px); }
    }
    .pipeline-status-glass-drift {
      animation: pipeline-status-drift 4s ease-in-out infinite;
    }
    
    @keyframes pipeline-status-flash {
      0%, 100% { background-color: var(--tw-color-gray-400, #9ca3af); }
      10% { background-color: #3541ED; }
      40% { background-color: #3541ED; }
      60% { background-color: var(--tw-color-gray-400, #9ca3af); }
    }
    .pipeline-status-line-flash-1 { animation: pipeline-status-flash 4s ease-in-out infinite 0s; }
    .pipeline-status-line-flash-2 { animation: pipeline-status-flash 4s ease-in-out infinite 1.3s; }
    .pipeline-status-line-flash-3 { animation: pipeline-status-flash 4s ease-in-out infinite 2.6s; }

    /* 3. Requirement Extraction */
    @keyframes pipeline-status-slide-fade {
      0% { opacity: 0; transform: translateX(-10px); }
      15% { opacity: 1; transform: translateX(0); }
      80% { opacity: 1; transform: translateX(0); }
      90% { opacity: 0; transform: translateX(5px); }
      100% { opacity: 0; }
    }
    .pipeline-status-req-1 { animation: pipeline-status-slide-fade 3s ease-in-out infinite 0s; }
    .pipeline-status-req-2 { animation: pipeline-status-slide-fade 3s ease-in-out infinite 0.5s; }
    .pipeline-status-req-3 { animation: pipeline-status-slide-fade 3s ease-in-out infinite 1s; }

    /* 4. Checklist Generation */
    @keyframes pipeline-status-check-fill {
      0% { background-color: transparent; border-color: var(--tw-color-gray-400, #9ca3af); }
      15%, 85% { background-color: #3541ED; border-color: #3541ED; }
      100% { background-color: transparent; border-color: var(--tw-color-gray-400, #9ca3af); }
    }
    @keyframes pipeline-status-check-icon {
      0% { opacity: 0; transform: scale(0.5); }
      15%, 85% { opacity: 1; transform: scale(1); }
      100% { opacity: 0; transform: scale(0.5); }
    }
    .pipeline-status-chk-1 { animation: pipeline-status-check-fill 4s ease-in-out infinite 0s; }
    .pipeline-status-icn-1 { animation: pipeline-status-check-icon 4s ease-in-out infinite 0s; }
    .pipeline-status-chk-2 { animation: pipeline-status-check-fill 4s ease-in-out infinite 0.5s; }
    .pipeline-status-icn-2 { animation: pipeline-status-check-icon 4s ease-in-out infinite 0.5s; }
    .pipeline-status-chk-3 { animation: pipeline-status-check-fill 4s ease-in-out infinite 1s; }
    .pipeline-status-icn-3 { animation: pipeline-status-check-icon 4s ease-in-out infinite 1s; }
    .pipeline-status-chk-4 { animation: pipeline-status-check-fill 4s ease-in-out infinite 1.5s; }
    .pipeline-status-icn-4 { animation: pipeline-status-check-icon 4s ease-in-out infinite 1.5s; }

    /* 5. Code Generation */
    @keyframes pipeline-status-type-fill {
      0% { width: 0%; }
      70%, 100% { width: 100%; }
    }
    .pipeline-status-code-line-1 { animation: pipeline-status-type-fill 3s steps(20, end) infinite 0s; }
    .pipeline-status-code-line-2 { animation: pipeline-status-type-fill 3s steps(20, end) infinite 0.8s; }
    .pipeline-status-code-line-3 { animation: pipeline-status-type-fill 3s steps(15, end) infinite 1.6s; }
    
    @keyframes pipeline-status-blink {
      0%, 100% { opacity: 1; }
      50% { opacity: 0; }
    }
    .pipeline-status-cursor {
      animation: pipeline-status-blink 0.8s steps(2, start) infinite;
    }

    /* 6. Code Compile */
    @keyframes pipeline-status-spin-gear {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }
    .pipeline-status-gear {
      animation: pipeline-status-spin-gear 3s linear infinite;
    }
    @keyframes pipeline-status-dot-blink {
      0% { opacity: 0.2; }
      20% { opacity: 1; }
      100% { opacity: 0.2; }
    }
    .pipeline-status-dot-1 { animation: pipeline-status-dot-blink 1.4s infinite 0s; }
    .pipeline-status-dot-2 { animation: pipeline-status-dot-blink 1.4s infinite 0.2s; }
    .pipeline-status-dot-3 { animation: pipeline-status-dot-blink 1.4s infinite 0.4s; }

    /* 7. Validator */
    @keyframes pipeline-status-fade-in-out {
      0% { opacity: 0; transform: scale(0.8); }
      15%, 85% { opacity: 1; transform: scale(1); }
      100% { opacity: 0; }
    }
    .pipeline-status-val-1 { animation: pipeline-status-fade-in-out 4s ease-in-out infinite 0s; }
    .pipeline-status-val-2 { animation: pipeline-status-fade-in-out 4s ease-in-out infinite 0.6s; }
    .pipeline-status-val-3 { animation: pipeline-status-fade-in-out 4s ease-in-out infinite 1.2s; }

    /* 8. Bug Fixing */
    @keyframes pipeline-status-strike-out {
      0%, 20% { opacity: 1; }
      30%, 80% { opacity: 0.3; }
      90%, 100% { opacity: 1; }
    }
    .pipeline-status-diff-old { animation: pipeline-status-strike-out 4s ease-in-out infinite; }
    
    @keyframes pipeline-status-grow-in {
      0%, 20% { width: 0%; opacity: 0; }
      40%, 80% { width: 100%; opacity: 1; }
      90%, 100% { width: 0%; opacity: 0; }
    }
    .pipeline-status-diff-new { animation: pipeline-status-grow-in 4s ease-in-out infinite; }
    
    @keyframes pipeline-status-wrench-tap {
      0%, 100% { transform: rotate(0deg); }
      25% { transform: rotate(-20deg); }
      30% { transform: rotate(10deg); }
      35% { transform: rotate(-10deg); }
      40% { transform: rotate(0deg); }
    }
    .pipeline-status-wrench { animation: pipeline-status-wrench-tap 4s ease-in-out infinite; transform-origin: bottom left; }

    /* Progress bar sheen */
    @keyframes pipeline-status-sheen {
      0% { transform: translateX(-100%) skewX(-20deg); }
      100% { transform: translateX(200%) skewX(-20deg); }
    }
    .pipeline-status-bar-sheen {
      animation: pipeline-status-sheen 2s linear infinite;
    }
  `}</style>
);
