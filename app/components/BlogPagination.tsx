"use client";

import React from "react";
import { motion } from "framer-motion";

interface BlogPaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

const BlogPagination: React.FC<BlogPaginationProps> = ({
  currentPage,
  totalPages,
  onPageChange,
}) => {
  const getPageNumbers = () => {
    const pages: (number | string)[] = [];
    const maxVisible = 5;

    if (totalPages <= maxVisible) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      pages.push(1);

      if (currentPage <= 3) {
        for (let i = 2; i <= 4; i++) {
          pages.push(i);
        }
        pages.push("...");
        pages.push(totalPages);
      } else if (currentPage >= totalPages - 2) {
        pages.push("...");
        for (let i = totalPages - 3; i <= totalPages; i++) {
          pages.push(i);
        }
      } else {
        pages.push("...");
        for (let i = currentPage - 1; i <= currentPage + 1; i++) {
          pages.push(i);
        }
        pages.push("...");
        pages.push(totalPages);
      }
    }

    return pages;
  };

  const handlePrevious = () => {
    if (currentPage > 1) {
      onPageChange(currentPage - 1);
    }
  };

  const handleNext = () => {
    if (currentPage < totalPages) {
      onPageChange(currentPage + 1);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.2 }}
      className="flex items-center justify-center gap-2 mt-12 mb-8"
    >
      {/* Previous Button - Only show from page 2 onwards */}
      {currentPage > 1 && (
        <motion.button
          onClick={handlePrevious}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.8 }}
          transition={{ duration: 0.2 }}
          className="w-10 h-10 md:w-12 md:h-12 flex items-center justify-center rounded-lg border-2 border-[#FCFAFA]/40 text-[#FCFAFA] hover:bg-[#767EF6] hover:border-[#767EF6] hover:text-white bg-transparent transition-all"
          aria-label="Previous page"
        >
          <svg
            className="w-5 h-5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M15 19l-7-7 7-7"
            />
          </svg>
        </motion.button>
      )}

      {/* Page Numbers */}
      {getPageNumbers().map((page, index) => {
        if (page === "...") {
          return (
            <span
              key={`ellipsis-${index}`}
              className="px-2 text-[#FCFAFA]/40"
            >
              ...
            </span>
          );
        }

        const pageNum = page as number;
        return (
          <motion.button
            key={pageNum}
            onClick={() => onPageChange(pageNum)}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.2 }}
            className={`w-10 h-10 md:w-12 md:h-12 flex items-center justify-center rounded-lg text-base md:text-lg font-semibold transition-all border-2 ${
              currentPage === pageNum
                ? "bg-[#767EF6] text-white border-[#767EF6]"
                : "bg-transparent text-[#FCFAFA] border-[#FCFAFA]/40 hover:bg-[#767EF6]/10 hover:border-[#767EF6]"
            }`}
          >
            {pageNum}
          </motion.button>
        );
      })}

      {/* Next Button - Only show if not on last page */}
      {currentPage < totalPages && (
        <motion.button
          onClick={handleNext}
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.8 }}
          transition={{ duration: 0.2 }}
          className="w-10 h-10 md:w-12 md:h-12 flex items-center justify-center rounded-lg border-2 border-[#FCFAFA]/40 text-[#FCFAFA] hover:bg-[#767EF6] hover:border-[#767EF6] hover:text-white bg-transparent transition-all"
          aria-label="Next page"
        >
          <svg
            className="w-5 h-5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 5l7 7-7 7"
            />
          </svg>
        </motion.button>
      )}
    </motion.div>
  );
};

export default BlogPagination;

