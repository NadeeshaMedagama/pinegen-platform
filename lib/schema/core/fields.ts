/**
 * Field validators shared by every node's zod input schema (spec: A8 formats, A7 print rules).
 * Nodes use safeParse only, so a bad value is dropped and logged, never thrown (A2 rule 13).
 */
import { z } from "zod";
import { isNodeLike, type NodeLevel, type NodeLike } from "@/lib/schema/core/types";

export const nonEmptyText = z.string().trim().min(1, "must not be empty");

/** An absolute http(s) URL. A relative Strapi path fails here, which is how S8 is avoided. */
export const absoluteUrl = z
  .string()
  .trim()
  .pipe(z.url())
  .refine((value) => /^https?:\/\//i.test(value), "must be an absolute http(s) URL");

export const emailAddress = z.string().trim().pipe(z.email());

/** A date or a date-time in ISO 8601 (Strapi updatedAt, legal lastUpdated). */
export const isoDate = z.union([z.iso.date(), z.iso.datetime({ offset: true })]);

/** A BCP 47 style language tag such as en, en-GB, ar-SA, fr-FR. */
export const languageTag = z
  .string()
  .trim()
  .regex(/^[A-Za-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/, "not a valid language tag");

/** A price as a plain number string with a . decimal, no symbol and no thousands separator (A8 formats). */
export const priceString = z
  .string()
  .trim()
  .regex(/^\d+(?:\.\d+)?$/, "must be a plain number string");

/** An ISO 4217 style code. The SchemaValidator also checks it against the list of real currencies. */
export const currencyCode = z
  .string()
  .trim()
  .regex(/^[A-Z]{3}$/, "must be an ISO 4217 code");

export const positiveInt = z.number().int().positive();

export const idRef = z.object({ "@id": absoluteUrl });

/** Any schema node (used for children that a parent embeds or links to). */
export const nodeLike = z.custom<NodeLike>(isNodeLike, "expected a schema node");

/** A node of one exact level, for example the L3 items of a breadcrumb. */
export function nodeOfLevel(level: NodeLevel) {
  return z.custom<NodeLike>(
    (value) => isNodeLike(value) && value.level === level,
    `expected a schema node of level ${String(level)}`,
  );
}

/** A link to another node: a {"@id"} reference, or a node that the platform turns into one. */
export const link = z.union([idRef, nodeLike]);
