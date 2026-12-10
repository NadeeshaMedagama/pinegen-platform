import React, { useState, useEffect, useRef } from 'react';

export const FloatingCursor = ({
  name,
  message,
  color = "#F2994A",
  position = { top: "20%", left: "70%" },
  animation = "animate-float1",
  style = {},
  pointer = true,
  tooltip,
  messageInterval = 4000, // ms message is visible
  messagePause = 3000,    // ms message is hidden
  moveToSide = false,
  side = 'left',
  realTime = false, // New prop to disable transition for real-time tracking
}: {
  name: string;
  message?: string;
  color?: string;
  position?: { top: string; left?: string; right?: string };
  animation?: string;
  style?: React.CSSProperties;
  pointer?: boolean;
  tooltip?: string;
  messageInterval?: number;
  messagePause?: number;
  moveToSide?: boolean;
  side?: 'left' | 'right';
  realTime?: boolean; // New prop type
}) => {
  const [hovered, setHovered] = useState(false);
  const [showMessage, setShowMessage] = useState(false);
  const [mounted, setMounted] = useState(false);
  const nameRef = useRef<HTMLDivElement>(null);
  const [nameSize, setNameSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!message) return;
    setShowMessage(false);
    const show = () => {
      setShowMessage(true);
      setTimeout(() => setShowMessage(false), messageInterval);
    };
    show();
    const interval = setInterval(show, messageInterval + messagePause);
    return () => clearInterval(interval);
  }, [message, messageInterval, messagePause]);

  useEffect(() => {
    if (mounted && nameRef.current) {
      const rect = nameRef.current.getBoundingClientRect();
      setNameSize({ width: rect.width, height: rect.height });
    }
  }, [name, mounted]);

  // Calculate min size for badge (name + padding)
  // Use consistent default on server to prevent hydration mismatch
  const minWidth = 70; // 16px left + 16px right padding
  const minHeight = mounted && nameSize.height > 0 ? nameSize.height + 16 : 32; // Default to reasonable height on server

  return (
    <div
      className={`absolute ${animation}`}
      style={{
        ...(moveToSide
          ? {
              top: position.top,
              left: side === 'left' ? 12 : undefined,
              right: side === 'right' ? 12 : undefined,
            }
          : position),
        zIndex: 20,
        // Disable transition for real-time cursor tracking
        transition: realTime ? 'none' : 'left 0.6s cubic-bezier(.4,0,.2,1), right 0.6s cubic-bezier(.4,0,.2,1), top 0.6s cubic-bezier(.4,0,.2,1)',
        ...style,
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Tooltip */}
      {tooltip && hovered && (
        <div className="absolute left-1/2 -translate-x-1/2 -top-8 bg-[#18171C] text-white text-xs px-3 py-1 rounded opacity-90 transition-opacity duration-200 animate-fade-in" style={{whiteSpace: 'nowrap'}}>
          {tooltip}
        </div>
      )}
      {/* Pointer + Badge */}
      <div style={{ position: 'relative', display: 'flex', alignItems: 'flex-start' }}>
        {/* Pointer */}
        {pointer && (
          <svg
            width="24"
            height="20"
            viewBox="0 0 24 20"
            fill="none"
            suppressHydrationWarning
            style={{
              position: 'absolute',
              left: '0',
              top: '0',
              transform: 'rotate(225deg) translateY(10px) translateX(18px)',
            }}
          >
            <path
              d="M22 10L2 2L7 10L2 18L22 10Z"
              fill={color}
            />
          </svg>
        )}
        {/* Badge */}
        <div
          className={`px-4 py-1.5 rounded-md text-sm badge-anim ${showMessage ? 'expand' : 'shrink'}`}
          style={{
            background: color,
            color: style.color || "#222",
            marginLeft: pointer ? 18 : 0,
            paddingRight: 16,
            paddingLeft: 16,
            // Let keyframes control width/height, set CSS vars for min/max
            ...( {
              ['--badge-min-width' as any]: `${minWidth}px`,
              ['--badge-min-height' as any]: `${minHeight}px`,
              ['--badge-expanded-width' as any]: '180px',
              ['--badge-expanded-height' as any]: '56px',
            } as React.CSSProperties ),
            maxWidth: 260,
            paddingBottom: message && showMessage ? 16 : undefined,
            overflow: 'hidden',
          }}
          suppressHydrationWarning
        >
          <div className="font-semibold" ref={nameRef}>{name}</div>
          {message && (
            <div
              className={`text-sm font-normal transition-all duration-500 ${showMessage ? 'opacity-100 visible mt-1' : 'opacity-0 invisible mt-0'}`}
              style={{
                transition: 'all 0.5s cubic-bezier(.4,0,.2,1)',
                height: showMessage ? 'auto' : 0,
                overflow: 'hidden',
                marginTop: showMessage ? 4 : 0,
                padding: 0,
                width: showMessage ? 'auto' : 0,
                minWidth: 0,
              }}
            >
              {message}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default FloatingCursor;
