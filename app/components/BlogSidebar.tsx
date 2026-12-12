"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Search, X } from "lucide-react";
import { getResourceItemUrlFromPost } from "@/app/lib/resourceRouting";

interface BlogSidebarProps {
  categories: string[];
  activeCategory: string;
  onCategoryChange: (category: string) => void;
  topPosts: Array<{
    id: number;
    attributes: {
      title: string;
      slug: string;
      publishedAt: string;
      category?: string | { name: string };
      Types?: string[];
    };
  }>;
  searchQuery: string;
  onSearchChange: (query: string) => void;
}

const BlogSidebar: React.FC<BlogSidebarProps> = ({
  categories,
  activeCategory,
  onCategoryChange,
  topPosts,
  searchQuery,
  onSearchChange,
}) => {
  const router = useRouter();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    // Search is handled by parent component via onSearchChange
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    // Immediately update parent state - even if empty
    onSearchChange(value);
  };

  const handleClearSearch = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    // Explicitly clear the search
    onSearchChange("");
  };

  return (
    <aside className="w-full lg:w-64 xl:w-80 flex-shrink-0">
      <div className="md:sticky md:top-24 space-y-5 md:max-h-[calc(100vh-120px)] md:overflow-y-hidden  md:p-1">
        {/* Search Box */}
        <motion.div 
          
        >
          <form 
            onSubmit={handleSearch} 
            className="relative"
            onClick={(e) => e.stopPropagation()}
          >
            <input
              type="text"
              placeholder="Search..."
              value={searchQuery || ""}
              onChange={handleInputChange}
              className="w-full bg-[#1a1a1a] text-[#FCFAFA] border-[1px] border-[#FCFAFA] rounded-lg px-4 py-3 pr-11 text-sm focus:outline-none focus:border-[#FCFAFA]/30 transition-colors placeholder:text-[#FCFAFA]/40"
            />
            {searchQuery && searchQuery.trim() ? (
              <button
                type="button"
                onClick={handleClearSearch}
                onMouseDown={(e) => e.preventDefault()}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#FCFAFA]/60 hover:text-[#FCFAFA] transition-colors z-10"
                aria-label="Clear search"
              >
                <X className="w-5 h-5" />
              </button>
            ) : (
              <button
                type="submit"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#FCFAFA]/60 hover:text-[#FCFAFA] transition-colors"
              >
                <Search className="w-5 h-5" />
              </button>
            )}
          </form>
        </motion.div>

        {/* Categories */}
        <motion.div 
         
          className="bg-gradient-to-b from-[#303137] to-[#040405] rounded-[15px] p-5  flex flex-col"
        >
          <h3 className="text-[#FCFAFA] font-semibold text-[20px] mb-5 flex-shrink-0">
            Categories
          </h3>
          <ul className="flex-1 overflow-y-auto overflow-x-hidden max-h-[300px] space-y-0 pr-2">
            {categories.map((category, index) => (
              <motion.li 
                key={category}
                className="relative"
              >
                <motion.button
                  onClick={() => onCategoryChange(category)}
                  whileHover={{ scale: 1.03, x: 5 }}
                  whileTap={{ scale: 0.98 }}
                  
                  className={`w-full text-left px-4 py-2.5 rounded-lg text-sm transition-all ${
                    activeCategory === category
                      ? "bg-[#FCFAFA] text-[#191919] font-medium"
                      : "text-[#FCFAFA]/80 hover:bg-[#FCFAFA]/10 hover:text-[#FCFAFA]"
                  }`}
                >
                  {category}
                </motion.button>
                {/* Divider - show between items, not after last */}
                {index < categories.length - 1 && (
                  <div className="h-px bg-[#FCFAFA]/20 mx-4 " />
                )}
              </motion.li>
            ))}
          </ul>
        </motion.div>

        {/* Top Posts */}
        <motion.div 
         
          className="bg-gradient-to-b from-[#303137] to-[#040405] rounded-[15px] p-5 flex flex-col"
        >
          <h3 className="text-[#FCFAFA] font-semibold text-[20px] mb-5 flex-shrink-0">
            Top Posts
          </h3>
          <ul className="flex-1 overflow-y-auto overflow-x-hidden max-h-[250px] space-y-0 pr-2">
            {topPosts.slice(0, 5).map((post, index) => {
              // Extract category name
              const extractCategory = (category: string | { name: string } | undefined): string => {
                if (!category) return "Case Study";
                if (typeof category === "string") return category;
                return category.name || "Case Study";
              };

              // Format date
              const formatDate = (dateString: string) => {
                const date = new Date(dateString);
                return date.toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                });
              };

              const categoryName = extractCategory(post.attributes.category);
              const formattedDate = formatDate(post.attributes.publishedAt);

              return (
                <motion.li 
                  key={post.id}
                  
                >
                  <motion.button
                    onClick={() =>
                      router.push(getResourceItemUrlFromPost(post))
                    }
                    
                    className="flex gap-3 text-left group w-full items-start py-2"
                  >
                    <motion.span 
                      className="flex-shrink-0 w-7 h-7 rounded-full  text-[#F5F5F5] flex items-center justify-center text-[20px] font-bold mt-0.5"
                      whileHover={{ rotate: 360, scale: 1.1 }}
                      transition={{ duration: 0.5 }}
                    >
                      {index + 1}
                    </motion.span>
                    <div className="flex-1 min-w-0">
                      <span className="text-[#FCFAFA]/85 text-sm line-clamp-2 group-hover:text-[#FCFAFA] transition-colors leading-relaxed block mb-1">
                        {post.attributes.title}
                      </span>
                      <span className="text-[#FCFAFA]/50 text-xs">
                        {categoryName} - {formattedDate}
                      </span>
                    </div>
                  </motion.button>
                </motion.li>
              );
            })}
          </ul>
        </motion.div>
      </div>
    </aside>
  );
};

export default BlogSidebar;

