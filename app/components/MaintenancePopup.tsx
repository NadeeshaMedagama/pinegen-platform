import React, { useState } from 'react';

interface MaintenancePopupProps {
  isOpen: boolean;
  onClose: () => void;
}

const MaintenancePopup: React.FC<MaintenancePopupProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <>
      {/* Blurred background overlay */}
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50" onClick={onClose} />
      
      {/* Popup centered in the middle */}
      <div className="fixed top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-50">
        <div className="bg-red-500 text-white p-6 rounded-lg max-w-md w-[400px]">
          <div className="flex justify-between items-start">
            <div className="flex-1">
              <h3 className="font-bold text-xl mb-3">System Maintenance</h3>
              <p className="text-base">The system is currently under maintenance. Please try again later.</p>
            </div>
            <button
              onClick={onClose}
              className="ml-4 text-white hover:text-gray-200 focus:outline-none"
              aria-label="Close"
            >
              <svg
                className="h-6 w-6"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

export default MaintenancePopup; 