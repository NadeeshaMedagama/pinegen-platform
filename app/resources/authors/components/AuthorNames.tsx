"use client";

import { getAuthorPagePath } from "@/app/lib/resourceRouting";
import {
  DEFAULT_AUTHOR_NAME,
  extractPostAuthors,
  formatAuthorNames,
  getAuthorNameSeparator,
  type Author,
  type AuthorWithBio,
  type ResourcePostWithAuthors,
} from "@/app/resources/authors/lib/authors";
import Link from "next/link";

type AuthorBylineProps = {
  authors?: AuthorWithBio[];
  post?: ResourcePostWithAuthors;
  prefix?: string;
  fallback?: string;
  className?: string;
  linked?: boolean;
};

/**
 * Compact "By Author1, Author2 and Author3" line for cards and sidebars.
 * - Links ONLY authors backed by a Strapi `/api/authors` record (`hasStrapiRecord === true`).
 * - Text-only `metaauthor` names and the `"PineGen AI"` fallback (when no author exists) render
 *   as plain text — never linking to `/resources/authors/ranga-technologies` (spec: N29 · P8-1).
 */
export function AuthorByline({
  authors: authorsProp,
  post,
  prefix = "By ",
  fallback = DEFAULT_AUTHOR_NAME,
  className = "",
  linked = false,
}: AuthorBylineProps) {
  const authors = authorsProp ?? (post ? extractPostAuthors(post) : []);

  if (authors.length === 0) {
    return (
      <p className={className}>
        {prefix}
        {fallback}
      </p>
    );
  }

  if (!linked) {
    return (
      <p className={className}>
        {prefix}
        {formatAuthorNames(authors.map((author) => author.name))}
      </p>
    );
  }

  return (
    <p className={className}>
      {prefix}
      {authors.map((author, index) => {
        const separator = getAuthorNameSeparator(index, authors.length);
        return (
          <span key={author.slug}>
            {author.hasStrapiRecord === true ? (
              <Link
                href={getAuthorPagePath(author.slug)}
                className="hover:underline transition-colors"
                onClick={(e) => e.stopPropagation()}
              >
                {author.name}
              </Link>
            ) : (
              <span>{author.name}</span>
            )}
            {separator ? <span>{separator}</span> : null}
          </span>
        );
      })}
    </p>
  );
}

type AuthorLinksProps = {
  authors: Author[];
  label?: string;
  fallback?: string | null;
  className?: string;
  linkClassName?: string;
};

/**
 * Author names for article headers.
 * - Links ONLY authors backed by a Strapi record (`hasStrapiRecord === true`).
 * - Text-only bylines and the `"PineGen AI"` fallback (when no author exists) render as plain text
 *   so article headers stay consistent with card bylines (`By PineGen AI`) and `#organization` schema
 *   without linking to `/resources/authors/ranga-technologies` (spec: N29 · P8-1).
 */
export function AuthorLinks({
  authors,
  label = "Authors:",
  fallback = DEFAULT_AUTHOR_NAME,
  className = "",
  linkClassName = "text-[#FCFAFA] hover:underline transition-all duration-300",
}: AuthorLinksProps) {
  if (authors.length === 0) {
    if (!fallback) return null;
    return (
      <div className={`flex flex-wrap items-center gap-1 ${className}`.trim()}>
        {label ? <span className="font-semibold">{label}</span> : null}
        <span>{fallback}</span>
      </div>
    );
  }

  return (
    <div className={`flex flex-wrap items-center gap-1 ${className}`.trim()}>
      {label ? <span className="font-semibold">{label}</span> : null}

      {authors.map((author, index) => {
        const separator = getAuthorNameSeparator(index, authors.length);
        return (
          <span key={author.slug}>
            {author.hasStrapiRecord === true ? (
              <Link href={getAuthorPagePath(author.slug)} className={linkClassName}>
                {author.name}
              </Link>
            ) : (
              <span>{author.name}</span>
            )}
            {separator ? (
              <span className="text-muted-foreground">{separator}</span>
            ) : null}
          </span>
        );
      })}
    </div>
  );
}
