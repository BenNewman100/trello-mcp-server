/**
 * Response Formatter
 *
 * Formats tool responses based on the requested format.
 * Detects resource type from tool name and applies appropriate formatting.
 */

import { ResponseFormat } from "../types/format-types.js";
import {
    formatBoard,
    formatBoards,
    formatList,
    formatLists,
    formatCard,
    formatCards,
    formatMember,
    formatMembers,
    formatLabel,
    formatLabels,
    formatChecklist,
    formatChecklists,
    formatCheckItem,
    formatCheckItems,
    formatAttachment,
    formatAttachments,
    formatComment,
    formatComments,
} from "./format-compact.js";

/**
 * Tool name to resource type mapping
 */
const TOOL_RESOURCE_MAP: Record<
    string,
    { type: string; isArray: boolean } | undefined
> = {
    // Board tools
    get_board: { type: "board", isArray: false },
    get_boards: { type: "board", isArray: true },
    create_board: { type: "board", isArray: false },
    update_board: { type: "board", isArray: false },
    close_board: { type: "board", isArray: false },
    reopen_board: { type: "board", isArray: false },
    get_board_lists: { type: "list", isArray: true },
    get_board_members: { type: "member", isArray: true },
    get_board_labels: { type: "label", isArray: true },

    // List tools
    get_list: { type: "list", isArray: false },
    create_list: { type: "list", isArray: false },
    update_list: { type: "list", isArray: false },
    archive_list: { type: "list", isArray: false },
    unarchive_list: { type: "list", isArray: false },
    move_list_to_board: { type: "list", isArray: false },
    get_cards_in_list: { type: "card", isArray: true },
    update_list_position: { type: "list", isArray: false },
    update_list_name: { type: "list", isArray: false },

    // Card tools
    get_card: { type: "card", isArray: false },
    create_card: { type: "card", isArray: false },
    update_card: { type: "card", isArray: false },
    archive_card: { type: "card", isArray: false },
    unarchive_card: { type: "card", isArray: false },
    move_card_to_list: { type: "card", isArray: false },
    set_due_date: { type: "card", isArray: false },
    set_due_complete: { type: "card", isArray: false },
    get_comments: { type: "comment", isArray: true },
    add_comment: { type: "comment", isArray: false },
    get_attachments: { type: "attachment", isArray: true },
    add_attachment: { type: "attachment", isArray: false },

    // Member tools
    get_me: { type: "member", isArray: false },
    get_member: { type: "member", isArray: false },
    get_member_boards: { type: "board", isArray: true },
    get_member_cards: { type: "card", isArray: true },
    get_boards_invited: { type: "board", isArray: true },
    get_member_organizations: { type: "organization", isArray: true },
    get_notifications: { type: "notification", isArray: true },
    get_card_members: { type: "member", isArray: true },

    // Label tools
    get_label: { type: "label", isArray: false },
    create_label: { type: "label", isArray: false },
    update_label: { type: "label", isArray: false },
    update_label_name: { type: "label", isArray: false },
    update_label_color: { type: "label", isArray: false },
    create_label_on_card: { type: "label", isArray: false },
    get_card_labels: { type: "label", isArray: true },

    // Checklist tools
    get_checklist: { type: "checklist", isArray: false },
    create_checklist: { type: "checklist", isArray: false },
    update_checklist: { type: "checklist", isArray: false },
    update_checklist_name: { type: "checklist", isArray: false },
    update_checklist_position: { type: "checklist", isArray: false },
    get_checkitems: { type: "checkitem", isArray: true },
    get_checkitem: { type: "checkitem", isArray: false },
    create_checkitem: { type: "checkitem", isArray: false },
    update_checkitem: { type: "checkitem", isArray: false },
    update_checkitem_state_on_card: { type: "checkitem", isArray: false },
    get_checklist_board: { type: "board", isArray: false },
    get_checklist_card: { type: "card", isArray: false },
};

/**
 * Format a single resource based on type
 */
function formatSingleResource(data: unknown, type: string): string {
    switch (type) {
        case "board":
            return formatBoard(data as any);
        case "list":
            return formatList(data as any);
        case "card":
            return formatCard(data as any);
        case "member":
            return formatMember(data as any);
        case "label":
            return formatLabel(data as any);
        case "checklist":
            return formatChecklist(data as any);
        case "checkitem":
            return formatCheckItem(data as any);
        case "attachment":
            return formatAttachment(data as any);
        case "comment":
            return formatComment(data as any);
        default:
            // Unknown type, return JSON
            return JSON.stringify(data);
    }
}

/**
 * Format an array of resources based on type
 */
function formatArrayResource(data: unknown[], type: string): string {
    if (data.length === 0) {
        return "(empty)";
    }

    switch (type) {
        case "board":
            return formatBoards(data as any[]);
        case "list":
            return formatLists(data as any[]);
        case "card":
            return formatCards(data as any[]);
        case "member":
            return formatMembers(data as any[]);
        case "label":
            return formatLabels(data as any[]);
        case "checklist":
            return formatChecklists(data as any[]);
        case "checkitem":
            return formatCheckItems(data as any[]);
        case "attachment":
            return formatAttachments(data as any[]);
        case "comment":
            return formatComments(data as any[]);
        default:
            // Unknown type, return JSON
            return JSON.stringify(data);
    }
}

/**
 * Format a tool response based on format preference
 *
 * @param toolName - Name of the tool that was called
 * @param result - The result from the tool handler
 * @param format - Requested format ('json' or 'compact')
 * @returns Formatted string representation of the result
 */
export function formatToolResponse(
    toolName: string,
    result: unknown,
    format: ResponseFormat = "json"
): string {
    // JSON format: return as-is (but minified, not pretty-printed)
    if (format === "json") {
        return JSON.stringify(result);
    }

    // Compact format: detect type and format accordingly
    const mapping = TOOL_RESOURCE_MAP[toolName];

    // Handle success/message responses (delete, add_member, etc.)
    if (
        result &&
        typeof result === "object" &&
        "success" in result &&
        "message" in result
    ) {
        const r = result as { success: boolean; message: string };
        return `ok=${r.success ? "yes" : "no"} message="${r.message}"`;
    }

    // No mapping found, fall back to JSON
    if (!mapping) {
        return JSON.stringify(result);
    }

    // Handle null/undefined
    if (result === null || result === undefined) {
        return "(no data)";
    }

    // Format based on whether it's an array or single resource
    if (mapping.isArray) {
        if (!Array.isArray(result)) {
            // Expected array but got single item, wrap it
            return formatArrayResource([result], mapping.type);
        }
        return formatArrayResource(result, mapping.type);
    } else {
        return formatSingleResource(result, mapping.type);
    }
}
