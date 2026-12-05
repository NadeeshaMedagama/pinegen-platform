import { useEffect, useState } from 'react';

export function useKeyboardStatus() {
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const [initialHeight, setInitialHeight] = useState<number | null>(null);

  useEffect(() => {
    const setInitial = () => setInitialHeight(window.innerHeight);
    setInitial();

    const handleResize = () => {
      if (initialHeight === null) return;
      const diff = initialHeight - window.innerHeight;
      setKeyboardOpen(diff > 150); // 150px+ drop = keyboard open
    };

    const handleFocus = () => setKeyboardOpen(true);
    const handleBlur = () => setKeyboardOpen(false);

    window.addEventListener('resize', handleResize);
    window.addEventListener('focusin', handleFocus);
    window.addEventListener('focusout', handleBlur);

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('focusin', handleFocus);
      window.removeEventListener('focusout', handleBlur);
    };
  }, [initialHeight]);

  return keyboardOpen;
} 