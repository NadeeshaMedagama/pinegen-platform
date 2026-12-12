"use client";

import React, { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { getImageUrl } from "../lib/strapi";
import getConfig from "@/app/utils/config";
import { getResourceItemUrlFromPost } from "@/app/lib/resourceRouting";
import { getPostPublishDate } from "@/app/lib/resourceDates";
import { AuthorByline } from "@/app/resources/authors/components/AuthorNames";
import ROUTES from "@/lib/routes";
import Link from "next/link";
interface BlogCardProps {
  post: {
    id: number;
    attributes: {
      title: string;
      slug: string;
      description: string;
      phoneView?: any;
      phoneViewAlt?: string;
      publishedAt: string;
      createdAt?: string;
      updatedAt?: string;
      category?: string | { name: string };
      Types?: string[];
      authors?: unknown;
    };
  };
  /** Set for above-the-fold cards to fix LCP (avoids console warning) */
  priority?: boolean;
  isFeaturedUserGuide?: boolean;
}

const ImageSkeleton = () => (
  <div className="absolute inset-0 bg-gradient-to-r from-gray-800 via-gray-700 to-gray-800 animate-pulse" />
);

const BlogCard: React.FC<BlogCardProps> = ({
  post,
  priority = false,
  isFeaturedUserGuide = false,
}) => {
  const router = useRouter();
  const [imageLoading, setImageLoading] = useState(true);
  const cardLogoUrl =
    "https://cms.pinegen.ai/uploads/Primary_Logo_Black_88c89e4f36.png";

  const postUrl = getResourceItemUrlFromPost(post);

  const imageUrl = getImageUrl(
    post.attributes.phoneView,
    getConfig().STRAPI_URL || "",
  );

  // Extract plain text from description (remove HTML/Markdown)
  const getPlainText = (text: string) => {
    if (!text) return "";
    return text
      .replace(/<[^>]*>/g, "")
      .replace(/[#*`_~\[\]]/g, "")
      .substring(0, 150);
  };

  // Calculate read time based on description length
  const calculateReadTime = (text: string) => {
    const words = text.split(" ").length;
    const minutes = Math.ceil(words / 200);
    return `${minutes} min read`;
  };

  // Format date (returns empty string when absent or unparseable; spec: D16)
  const formatDate = (dateString: string | undefined) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) return "";
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };
  const formattedPublishDate = formatDate(getPostPublishDate(post));

  return (
    <div
      className={`group rounded-2xl overflow-hidden cursor-pointer flex flex-col h-full 
        ${isFeaturedUserGuide ? "min-h-[400px]" : "min-h-[520px] md:min-h-[500px]"} hover:-translate-y-2 transition-all duration-300 relative z-0`}
      style={{
        background: "linear-gradient(to bottom left, #323339 0%, #000000 100%)",
      }}
    >
      {/* Image Container */}
      <div
        onClick={() => router.push(postUrl)}
        className="relative w-full h-[240px] md:h-[300px] overflow-hidden bg-[#2a2a2a]"
      >
        {imageLoading && <ImageSkeleton />}
        {imageUrl ? (
          <Image
            src={imageUrl}
            alt={post.attributes.phoneViewAlt || post.attributes.title}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            priority={priority}
            className={`object-cover transition-all duration-500 group-hover:scale-105 ${imageLoading ? "opacity-0" : "opacity-100"
              }`}
            onLoad={() => setImageLoading(false)}
            onError={() => {
              setImageLoading(false);
              console.error("Image failed to load:", imageUrl);
            }}
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-[#2a2a2a]">
            <span className="text-[#FCFAFA]/30 text-sm">No Image</span>
          </div>
        )}

        {/* Logo overlay (top-right) */}
        <div className="absolute -top-2 right-0 z-10">
          <div className="relative h-20 w-20 md:h-24 md:w-24 rounded-full    overflow-hidden">
            <Image
              src={cardLogoUrl}
              alt="Logo"
              fill
              sizes="40px"
              className="object-contain p-1.5"
            />
          </div>
        </div>
      </div>

      {/* Content Container */}
      <div
        onClick={() => router.push(postUrl)}
        className="p-6 md:p-8 flex flex-col flex-grow"
      >
        {/* Title */}
        <h3 className="text-[#FCFAFA] font-semibold text-xl md:text-2xl mb-5 line-clamp-2 leading-tight">
          <Link href={postUrl} className=" hover:text-[#767EF6] transition-colors  ">
            {post.attributes.title}
          </Link>
        </h3 >

        {/* Description */}
        {!isFeaturedUserGuide && (
          <p className="text-[#FCFAFA]/60 text-sm md:text-base mb-6 line-clamp-3 flex-grow leading-relaxed">
            {getPlainText(post.attributes.description)}
          </p>
        )}

        {/* Author, Date, and Read Time */}
        <div className="text-sm text-[#FCFAFA]/60 mb-5 space-y-1">
          <AuthorByline post={post} linked />
          <div className="flex items-center justify-between">
            <span>{formattedPublishDate}</span>
            <span>{calculateReadTime(post.attributes.description)}</span>
          </div>
        </div>

        {/* Read more button */}
        {isFeaturedUserGuide ? (
          // Button for Landing page's featured user guide card
          <Link
            href={postUrl}
            aria-label={
              post.attributes?.title
                ? `Read more about ${post.attributes.title}`
                : "Read more"
            }
            className="w-full text-sm md:text-base font-medium items-center flex 
                justify-left gap-2 text-[#767EF6] transition-all duration-300 group/button mt-4"
          >
            <span>
              Read more
              {post.attributes?.title && (
                <span className="sr-only"> about {post.attributes.title}</span>
              )}
            </span>
            <span className="group-hover/button:translate-x-1 transition-transform">
              <ArrowRight className="w-5 h-5" />
            </span>
          </Link>
        ) : (
          // Button for default blog card
          <motion.button
            onClick={(e) => {
              e.stopPropagation();
              router.push(
                `${ROUTES.RESOURCES}/${(post.attributes.slug || "").toLowerCase()}`,
              );
            }}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            transition={{ duration: 0.2 }}
            className="w-full py-3.5 px-5 rounded-lg border-2 border-[#767EF6] text-[#767EF6] text-sm md:text-base font-medium flex items-center justify-center gap-2 hover:bg-[#767EF6]
        hover:text-white hover:border-[#767EF6] transition-all duration-300 group/button"
          >
            <span>Read more</span>
            <motion.div className="group-hover/button:translate-x-1 transition-transform">
              <ArrowRight className="w-5 h-5" />
            </motion.div>
          </motion.button>
        )}
      </div>
    </div >
  );
};

export default BlogCard;
