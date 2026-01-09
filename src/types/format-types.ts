/**
 * Format Types
 *
 * Type definitions for response format options.
 */

/**
 * Response format options
 * - "json": Full JSON object (current behavior, default)
 * - "compact": Optimized string format (key=value for objects, markdown tables for arrays)
 */
export type ResponseFormat = "json" | "compact";

/**
 * Format options that can be passed to tool handlers
 */
export interface FormatOptions {
    /** Response format (default: "json") */
    format?: ResponseFormat;
}

/**
 * Wrapper for formatted responses
 */
export interface FormattedResponse<T> {
    /** The formatted data (string for compact, object for json) */
    data: T | string;
    /** The format used */
    format: ResponseFormat;
}
