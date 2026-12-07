import React from 'react';
import { FiSearch, FiCheck, FiX, FiTool, FiSettings } from 'react-icons/fi';

// Shared container style for all animations to ensure consistent aspect/size
const AnimContainer: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="relative w-full h-24 bg-transparent overflow-hidden flex items-center justify-center p-4">
    {children}
  </div>
);

export const PipelineAnimPreparing: React.FC = () => {
  return (
    <AnimContainer>
      <div className="relative w-full flex flex-col gap-2.5">
        {/* Placeholder lines */}
        <div className="h-2 w-full bg-gray-400 rounded-full opacity-30" />
        <div className="h-2 w-[85%] bg-gray-400 rounded-full opacity-30" />
        <div className="h-2 w-[90%] bg-gray-400 rounded-full opacity-30" />
        <div className="h-2 w-[60%] bg-gray-400 rounded-full opacity-30" />
        
        {/* Sweeping scan band */}
        <div className="absolute top-0 left-0 w-full h-8 bg-[#3541ED]/20 rounded-md blur-sm pipeline-status-scan-band pipeline-status-anim" />
      </div>
    </AnimContainer>
  );
};

export const PipelineAnimKeywordSearch: React.FC = () => {
  return (
    <AnimContainer>
      <div className="relative w-full w-full flex items-center justify-center">
        {/* Search results lines */}
        <div className="flex flex-col gap-3 w-full absolute z-0">
          <div className="h-2 w-full rounded-full pipeline-status-line-flash-1 pipeline-status-anim bg-gray-400" />
          <div className="h-2 w-[80%] rounded-full pipeline-status-line-flash-2 pipeline-status-anim bg-gray-400" />
          <div className="h-2 w-[90%] rounded-full pipeline-status-line-flash-3 pipeline-status-anim bg-gray-400" />
        </div>
        
        {/* Magnifying Glass */}
        <div className="z-10 pipeline-status-glass-drift pipeline-status-anim text-[#3541ED] drop-shadow-md bg-white/10 p-2 rounded-full backdrop-blur-md">
          <FiSearch size={24} />
        </div>
      </div>
    </AnimContainer>
  );
};

export const PipelineAnimRequirementExtraction: React.FC = () => {
  return (
    <AnimContainer>
      <div className="flex flex-col gap-3 w-full">
        {[1, 2, 3].map((i) => (
          <div key={i} className={`flex items-center gap-3 pipeline-status-req-${i} pipeline-status-anim opacity-0`}>
            <div className="w-5 h-5 rounded-full bg-[#3541ED] flex items-center justify-center shrink-0">
              <FiCheck size={12} className="text-white" />
            </div>
            <div className="h-2 w-full bg-gray-400 rounded-full opacity-30" />
          </div>
        ))}
      </div>
    </AnimContainer>
  );
};

export const PipelineAnimChecklistGeneration: React.FC = () => {
  return (
    <AnimContainer>
      <div className="flex flex-col gap-2.5 w-full">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="flex items-center gap-3">
            <div className={`w-4 h-4 rounded-sm border-2 pipeline-status-chk-${i} pipeline-status-anim flex items-center justify-center shrink-0 border-gray-400 bg-transparent`}>
              <FiCheck size={12} className={`text-white pipeline-status-icn-${i} pipeline-status-anim opacity-0`} />
            </div>
            <div className={`h-2 rounded-full opacity-30 bg-gray-400 ${i % 2 === 0 ? 'w-[85%]' : 'w-full'}`} />
          </div>
        ))}
      </div>
    </AnimContainer>
  );
};

export const PipelineAnimCodeGeneration: React.FC = () => {
  return (
    <AnimContainer>
      <div className="flex flex-col gap-3 w-full font-mono relative pt-2 pb-2">
        {/* Line 1 */}
        <div className="relative h-2 w-full bg-gray-400/20 rounded-full overflow-hidden">
          <div className="absolute top-0 left-0 h-full bg-[#3541ED]/60 pipeline-status-code-line-1 pipeline-status-anim w-0" />
        </div>
        {/* Line 2 */}
        <div className="relative h-2 w-[85%] bg-gray-400/20 rounded-full overflow-hidden">
          <div className="absolute top-0 left-0 h-full bg-[#3541ED]/60 pipeline-status-code-line-2 pipeline-status-anim w-0" />
        </div>
        {/* Line 3 */}
        <div className="relative h-2 w-[60%] bg-gray-400/20 rounded-full overflow-hidden">
          <div className="absolute top-0 left-0 h-full bg-[#3541ED]/60 pipeline-status-code-line-3 pipeline-status-anim w-0" />
        </div>
        
        {/* Blinking Cursor at bottom/leading edge approximation */}
        <div className="absolute bottom-1 right-[30%] w-1.5 h-3.5 bg-[#3541ED] pipeline-status-cursor pipeline-status-anim" />
      </div>
    </AnimContainer>
  );
};

export const PipelineAnimCodeCompile: React.FC = () => {
  return (
    <AnimContainer>
      <div className="flex items-center gap-4">
        <div className="text-gray-400 pipeline-status-gear pipeline-status-anim shrink-0">
          <FiSettings size={28} />
        </div>
        <div className="font-mono text-sm text-gray-400 flex items-center">
          <span>compiling</span>
          <span className="flex w-6 justify-between ml-1">
            <span className="pipeline-status-dot-1 pipeline-status-anim">.</span>
            <span className="pipeline-status-dot-2 pipeline-status-anim">.</span>
            <span className="pipeline-status-dot-3 pipeline-status-anim">.</span>
          </span>
        </div>
      </div>
    </AnimContainer>
  );
};

export const PipelineAnimValidator: React.FC = () => {
  return (
    <AnimContainer>
      <div className="relative flex flex-col gap-2.5 w-full">
        {/* Scan band */}
        <div className="absolute top-0 left-[-10%] w-[120%] h-8 bg-[#3541ED]/10 blur-md rounded-md pipeline-status-scan-band pipeline-status-anim z-10 pointer-events-none" />

        {/* Row 1 (Success) */}
        <div className="flex items-center gap-3">
          <div className="relative w-4 h-4 shrink-0 flex items-center justify-center">
            <div className="w-2 h-2 rounded-full bg-gray-400/30 absolute" />
            <div className="absolute inset-0 text-green-500 pipeline-status-val-1 pipeline-status-anim opacity-0 flex items-center justify-center bg-[#111] rounded-full">
              <FiCheck size={12} />
            </div>
          </div>
          <div className="h-1.5 w-full bg-gray-400 rounded-full opacity-30" />
        </div>

        {/* Row 2 (Success) */}
        <div className="flex items-center gap-3">
          <div className="relative w-4 h-4 shrink-0 flex items-center justify-center">
            <div className="w-2 h-2 rounded-full bg-gray-400/30 absolute" />
            <div className="absolute inset-0 text-green-500 pipeline-status-val-2 pipeline-status-anim opacity-0 flex items-center justify-center bg-[#111] rounded-full">
              <FiCheck size={12} />
            </div>
          </div>
          <div className="h-1.5 w-[85%] bg-gray-400 rounded-full opacity-30" />
        </div>

        {/* Row 3 (Error) */}
        <div className="flex items-center gap-3">
          <div className="relative w-4 h-4 shrink-0 flex items-center justify-center">
            <div className="w-2 h-2 rounded-full bg-gray-400/30 absolute" />
            <div className="absolute inset-0 text-red-500 pipeline-status-val-3 pipeline-status-anim opacity-0 flex items-center justify-center bg-[#111] rounded-full">
              <FiX size={12} />
            </div>
          </div>
          <div className="h-1.5 w-[90%] bg-gray-400 rounded-full opacity-30" />
        </div>
      </div>
    </AnimContainer>
  );
};

export const PipelineAnimBugFixing: React.FC = () => {
  return (
    <AnimContainer>
      <div className="flex items-center gap-4 w-full">
        <div className="text-gray-400 pipeline-status-wrench pipeline-status-anim shrink-0">
          <FiTool size={22} />
        </div>
        <div className="flex flex-col gap-2 w-full font-mono text-[10px]">
          {/* Old Line (Red, strikes out) */}
          <div className="flex items-center gap-2 w-full pipeline-status-diff-old pipeline-status-anim">
            <span className="text-red-500 font-bold w-2">-</span>
            <div className="h-1.5 w-full bg-red-500/40 rounded-full" />
          </div>
          {/* New Line (Green, grows in) */}
          <div className="flex items-center gap-2 w-full">
            <span className="text-green-500 font-bold w-2">+</span>
            <div className="h-1.5 bg-green-500/60 rounded-full pipeline-status-diff-new pipeline-status-anim w-0" />
          </div>
        </div>
      </div>
    </AnimContainer>
  );
};
