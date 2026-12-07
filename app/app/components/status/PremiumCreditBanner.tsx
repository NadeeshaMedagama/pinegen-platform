import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Zap, AlertTriangle } from "lucide-react";
import { PremiumCreditStatus } from "../../utils/creditHelpers";

interface PremiumCreditBannerProps {
  status: PremiumCreditStatus;
  creditsStatusLoaded: boolean;
  onBuyMore: () => void;
}

export const PremiumCreditBanner: React.FC<PremiumCreditBannerProps> = ({
  status,
  creditsStatusLoaded,
  onBuyMore,
}) => {
  if (!creditsStatusLoaded || !status.isPaidPlan) {
    return null;
  }

  // Only show the banner prominently when they are on the optimized model
  if (status.activeModel !== "optimized") {
    return null;
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -20 }}
        className="mx-4 mt-2 mb-4 relative z-40"
      >
        <div className="bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent border border-amber-500/20 rounded-xl p-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-lg shadow-amber-900/5 backdrop-blur-sm">
          <div className="flex items-start sm:items-center gap-3">
            <div className="bg-amber-500/20 p-2 rounded-lg shrink-0 mt-0.5 sm:mt-0">
              <AlertTriangle className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <h4 className="text-amber-100 font-medium text-sm flex items-center gap-2">
                Premium Credits Exhausted
              </h4>
              <p className="text-amber-200/70 text-xs mt-0.5 leading-relaxed max-w-xl">
                Your credits are low, so you are currently using an optimized
                model. <br /> Purchase more premium credits to continue
                generating with our most powerful model for the best results.
              </p>
            </div>
          </div>

          <button
            onClick={onBuyMore}
            className="shrink-0 bg-amber-500 hover:bg-amber-400 text-amber-950 text-xs font-semibold py-2 px-4 rounded-lg transition-colors w-full sm:w-auto text-center"
          >
            Buy More Credits
          </button>
        </div>
      </motion.div>
    </AnimatePresence>
  );
};
