/**
 * Tool Schema Helpers
 *
 * Utilities for enhancing tool schemas with common parameters.
 */

/**
 * Format parameter definition to add to tool schemas
 */
export const formatParameter = {
    format: {
        type: "string",
        enum: ["json", "compact"],
        description:
            "Response format: 'json' (default, full object) or 'compact' (token-optimized string/table)",
    },
};

/**
 * Add format parameter to a tool's input schema
 */
export function addFormatParameter(tool: {
    name: string;
    description: string;
    inputSchema: {
        type: string;
        properties: Record<string, unknown>;
        required?: string[];
    };
}): typeof tool {
    return {
        ...tool,
        inputSchema: {
            ...tool.inputSchema,
            properties: {
                ...tool.inputSchema.properties,
                ...formatParameter,
            },
        },
    };
}

/**
 * Add format parameter to all tools in an array
 */
export function addFormatToTools<
    T extends {
        name: string;
        description: string;
        inputSchema: {
            type: string;
            properties: Record<string, unknown>;
            required?: string[];
        };
    },
>(tools: T[]): T[] {
    return tools.map((tool) => addFormatParameter(tool) as T);
}
