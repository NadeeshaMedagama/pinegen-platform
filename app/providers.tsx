'use client';

import { LocaleProvider } from './lib/LocaleProvider';
import { ExclusivePanelProvider } from './lib/ExclusivePanelContext';
import { installSafePointerCaptureRelease } from './lib/safePointerCapture';

installSafePointerCaptureRelease();

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <LocaleProvider>
      <ExclusivePanelProvider>{children}</ExclusivePanelProvider>
    </LocaleProvider>
  );
} 