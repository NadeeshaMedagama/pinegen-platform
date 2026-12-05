'use client';

import React, { createContext, useContext, useState, useCallback } from 'react';

// TradingView widget interface
interface TradingViewWidget {
  chart(): {
    createStudy(name: string, forceOverlay: boolean, lock: boolean, inputs: any[]): Promise<void>;
  };
}

interface TradingViewContextType {
  applyScript: (script: string) => Promise<boolean>;
  setChartReady: (ready: boolean) => void;
  isChartReady: boolean;
  setWidget: (widget: TradingViewWidget) => void;
}

const TradingViewContext = createContext<TradingViewContextType | undefined>(undefined);

export function TradingViewProvider({ children }: { children: React.ReactNode }) {
  const [isChartReady, setIsChartReady] = useState(false);
  const [widget, setWidget] = useState<TradingViewWidget | null>(null);

  const setChartReady = useCallback((ready: boolean) => {
    setIsChartReady(ready);
  }, []);

  const applyScript = useCallback(async (script: string): Promise<boolean> => {
    if (widget && isChartReady) {
      try {
        await widget.chart().createStudy('Pine Script', false, false, [script]);
        return true;
      } catch (error) {
        console.error('Error applying script:', error);
        return false;
      }
    }
    return false;
  }, [widget, isChartReady]);

  return (
    <TradingViewContext.Provider value={{ applyScript, setChartReady, isChartReady, setWidget }}>
      {children}
    </TradingViewContext.Provider>
  );
}

export function useTradingView() {
  const context = useContext(TradingViewContext);
  if (context === undefined) {
    throw new Error('useTradingView must be used within a TradingViewProvider');
  }
  return context;
} 