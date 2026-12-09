'use client';

import React from 'react';
import { CirclePlus, CircleMinus } from 'lucide-react';

interface ManualSidebarHeaderProps {
  title: string;
  isExpanded: boolean;
  onToggle: () => void;
}

const ManualSidebarHeader: React.FC<ManualSidebarHeaderProps> = ({
  title,
  isExpanded,
  onToggle,
}) => {
  return (
    <button
      onClick={onToggle}
      className="w-full flex items-center gap-2 text-left py-2 text-white font-medium text-sm sm:text-base hover:opacity-80 transition-opacity"
    >
      {isExpanded ? (
        <CircleMinus className="w-5 h-5 text-white flex-shrink-0" />
      ) : (
        <CirclePlus className="w-5 h-5 text-white flex-shrink-0" />
      )}
      <span>{title}</span>
    </button>
  );
};

export default ManualSidebarHeader;

