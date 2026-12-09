import React from "react";
import { Zap, Activity } from "lucide-react";
import { PremiumCreditStatus } from "../../utils/creditHelpers";

interface ModelStatusIndicatorProps {
  status: PremiumCreditStatus;
  creditsStatusLoaded: boolean;
  className?: string;
}

export const ModelStatusIndicator: React.FC<ModelStatusIndicatorProps> = ({
  status,
  creditsStatusLoaded,
  className = "",
}) => {
  if (!creditsStatusLoaded || !status.isPaidPlan) {
    return null;
  }

  const isPremium = status.activeModel === "premium";

  return (
    <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#111] border border-gray-800 shadow-inner group relative cursor-help ${className}`}>
      {isPremium ? (
        <Zap className="w-3 h-3 text-[#767EF6]" />
      ) : (
        <Activity className="w-3 h-3 text-amber-500" />
      )}
      <span
        className={`text-[10px] font-medium tracking-wide uppercase ${
          isPremium ? "text-[#767EF6]" : "text-amber-500"
        }`}
      >
        {isPremium ? "Premium Model" : "Optimized Model"}
      </span>
      
      {/* Tooltip */}
      <div className="absolute bottom-full left-0 md:left-1/2 md:-translate-x-1/2 mb-2 w-48 p-2 bg-gray-900 border border-gray-700 rounded shadow-xl opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">
        <p className="text-xs text-gray-300 leading-tight">
          {isPremium
            ? "Using highest accuracy model. Powered by your premium credits."
            : "Premium credits exhausted. Using fallback optimized model with lower accuracy."}
        </p>
      </div>
    </div>
  );
};
