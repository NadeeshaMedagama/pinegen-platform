"use client";
import React from "react";
import { FaSquare } from "react-icons/fa";

interface StopButtonProps {
  onClick: () => void;
  disabled?: boolean;
}

export const StopButton: React.FC<StopButtonProps> = ({
  onClick,
  disabled = false,
}) => {
  return (
    <button
      onClick={disabled ? undefined : onClick}
      title={disabled ? "Please wait..." : "Stop"}
      className={`flex items-center justify-center w-full h-full transition-opacity duration-200 ${
        disabled
          ? "cursor-not-allowed opacity-50"
          : "cursor-pointer hover:opacity-80"
      }`}
      style={{ cursor: disabled ? "not-allowed" : "pointer" }}
      disabled={disabled}
    >
      <FaSquare className="w-3.5 h-3.5" style={{ color: "#D9D9D9", pointerEvents: "none" }} />
    </button>
  );
};
