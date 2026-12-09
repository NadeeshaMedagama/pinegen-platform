"use client";
import React from "react";

export const MovingBars: React.FC = () => {
  return (
    <div className="flex space-x-1">
      <div className="w-1 h-4 bg-white animate-bounce" />
      <div className="w-1 h-6 bg-white animate-bounce delay-150" />
      <div className="w-1 h-3 bg-white animate-bounce delay-300" />
    </div>
  );
};
