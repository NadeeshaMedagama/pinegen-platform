"use client";

import { useEffect } from 'react';
import { getCurrentUTMParams, saveUTMToStorage } from '@/lib/utmUtils';

export default function UTMCapture() {
  useEffect(() => {
    const utm = getCurrentUTMParams();
    saveUTMToStorage(utm);
  }, []);

  return null;
}
