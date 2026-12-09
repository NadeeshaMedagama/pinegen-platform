'use client';

import React from 'react';

interface ManualSectionHeaderProps {
  title: string;
  className?: string;
}

const ManualSectionHeader: React.FC<ManualSectionHeaderProps> = ({ 
  title, 
  className = '' 
}) => {
  return (
    <h2 className={`text-2xl sm:text-3xl md:text-4xl font-bold text-[#767EF6] mb-4 ${className}`}>
      {title}
    </h2>
  );
};

export default ManualSectionHeader;

