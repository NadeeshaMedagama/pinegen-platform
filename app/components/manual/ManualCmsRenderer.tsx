"use client";

import React from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeRaw from "rehype-raw";
import type { ManualCmsBlock } from "@/lib/cms/types";

function renderInlineText(text: string): React.ReactNode {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      rehypePlugins={[rehypeRaw]}
      components={{
        p: ({ children }) => <>{children}</>,
        strong: ({ children }) => <strong>{children}</strong>,
        b: ({ children }) => <strong>{children}</strong>,
        a: ({ href, children }) => (
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#767EF6] underline hover:text-[#A2C3FF] transition-colors"
          >
            {children}
          </a>
        ),
      }}
    >
      {text}
    </ReactMarkdown>
  );
}

function groupListItems(blocks: ManualCmsBlock[]): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  let listItems: ManualCmsBlock[] = [];
  let key = 0;

  const flushList = () => {
    if (!listItems.length) return;
    nodes.push(
      <ul
        key={`ul-${(listItems[0] as any)?._clientId || key++}`}
        className="space-y-3 text-base sm:text-lg text-gray-300 ml-6 md:pb-10"
      >
        {listItems.map((b, i) => (
          <li key={(b as any)._clientId || i} className="flex gap-2">
            <span className="min-w-[6px] h-[6px] rounded-full bg-white mt-[10px]" />
            <span>{b.text ? renderInlineText(b.text) : null}</span>
          </li>
        ))}
      </ul>,
    );
    listItems = [];
  };

  for (const block of blocks) {
    if (block.type === "li") {
      listItems.push(block);
    } else {
      flushList();
      nodes.push(renderBlock(block, (block as any)._clientId || key++));
    }
  }
  flushList();
  return nodes;
}

function renderBlock(block: ManualCmsBlock, key: React.Key): React.ReactNode {
  switch (block.type) {
    case "h1":
      return (
        <h2
          key={key}
          className="text-3xl sm:text-4xl md:text-5xl font-bold text-[#A2C3FF] mb-6 md:mb-32"
        >
          {block.text}
        </h2>
      );
    case "h2":
      return (
        <h2
          key={key}
          className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#767EF6] mb-4 md:pb-10"
        >
          {block.text}
        </h2>
      );
    case "h3":
      return (
        <h3
          key={key}
          className="text-xl sm:text-2xl font-bold text-[#767EF6] mb-2"
        >
          {block.text}
        </h3>
      );
    case "p":
      return (
        <p
          key={key}
          className="text-base sm:text-lg text-gray-300"
        >
          {block.text ? renderInlineText(block.text) : null}
        </p>
      );
    case "image":
      return block.imageUrl ? (
        <div 
          key={(block as any)._clientId || key}
          className="group relative block w-fit max-w-full overflow-hidden rounded-xl cursor-zoom-in my-4 mx-auto"
        >
          <img
            src={block.imageUrl}
            alt={block.imageAlt ?? ""}
            className="w-full h-auto transition-transform duration-300 group-hover:scale-[1.02] zoom-processed"
          />
          <span
            className="pointer-events-none absolute bottom-2 right-2 flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium opacity-0 transition-opacity duration-200 group-hover:opacity-100"
            style={{
              background: "rgba(0,0,0,0.55)",
              color: "rgba(255,255,255,0.8)",
              backdropFilter: "blur(4px)"
            }}
          >
            <svg className="size-3" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/></svg>
            Click to zoom
          </span>
        </div>
      ) : null;
    case "divider":
      return <div key={key} className="h-8" aria-hidden />;
    case "link":
      return block.href ? (
        <a
          key={key}
          href={block.href}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[#767EF6] underline hover:text-[#A2C3FF] transition-colors"
        >
          {block.text || block.href}
        </a>
      ) : null;
    default:
      return block.text ? (
        <p key={key} className="text-base sm:text-lg text-gray-300">
          {renderInlineText(block.text)}
        </p>
      ) : null;
  }
}

export default function ManualCmsRenderer({
  blocks,
}: {
  blocks: ManualCmsBlock[];
}) {
  if (!blocks.length) {
    return (
      <p className="text-gray-400">No content for this section yet.</p>
    );
  }

  return (
    <div className="space-y-6 md:space-y-8">
      {groupListItems(blocks)}
    </div>
  );
}
