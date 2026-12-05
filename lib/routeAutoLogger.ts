/**
 * Route Auto Logger
 * Automatically wraps all route handlers with comprehensive logging
 * This is a drop-in replacement for existing route handlers
 */

import { NextRequest, NextResponse } from "next/server";
import { wrapRoute, wrapRouteWithValidation } from "./globalFlowLogger";

/**
 * Auto-wrap GET handler
 */
export function GET(
  handler: (request: NextRequest, flowId: string) => Promise<NextResponse>
) {
  return wrapRoute(handler);
}

/**
 * Auto-wrap POST handler
 */
export function POST(
  handler: (request: NextRequest, flowId: string) => Promise<NextResponse>
) {
  return wrapRoute(handler);
}

/**
 * Auto-wrap PUT handler
 */
export function PUT(
  handler: (request: NextRequest, flowId: string) => Promise<NextResponse>
) {
  return wrapRoute(handler);
}

/**
 * Auto-wrap DELETE handler
 */
export function DELETE(
  handler: (request: NextRequest, flowId: string) => Promise<NextResponse>
) {
  return wrapRoute(handler);
}

/**
 * Auto-wrap PATCH handler
 */
export function PATCH(
  handler: (request: NextRequest, flowId: string) => Promise<NextResponse>
) {
  return wrapRoute(handler);
}

/**
 * Auto-wrap GET handler with validation
 */
export function GET_VALIDATED<T = any>(
  schema: any,
  handler: (
    request: NextRequest,
    validatedData: T,
    flowId: string
  ) => Promise<NextResponse>
) {
  return wrapRouteWithValidation(schema, handler);
}

/**
 * Auto-wrap POST handler with validation
 */
export function POST_VALIDATED<T = any>(
  schema: any,
  handler: (
    request: NextRequest,
    validatedData: T,
    flowId: string
  ) => Promise<NextResponse>
) {
  return wrapRouteWithValidation(schema, handler);
}

/**
 * Auto-wrap PUT handler with validation
 */
export function PUT_VALIDATED<T = any>(
  schema: any,
  handler: (
    request: NextRequest,
    validatedData: T,
    flowId: string
  ) => Promise<NextResponse>
) {
  return wrapRouteWithValidation(schema, handler);
}

/**
 * Auto-wrap DELETE handler with validation
 */
export function DELETE_VALIDATED<T = any>(
  schema: any,
  handler: (
    request: NextRequest,
    validatedData: T,
    flowId: string
  ) => Promise<NextResponse>
) {
  return wrapRouteWithValidation(schema, handler);
}

/**
 * Auto-wrap PATCH handler with validation
 */
export function PATCH_VALIDATED<T = any>(
  schema: any,
  handler: (
    request: NextRequest,
    validatedData: T,
    flowId: string
  ) => Promise<NextResponse>
) {
  return wrapRouteWithValidation(schema, handler);
}

