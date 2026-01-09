/**
 * Compact Format Utilities
 *
 * Converts Trello API responses to token-efficient compact format.
 * - Single objects: key=value string format
 * - Arrays: Markdown table format
 * - Optimized for LLM token consumption (~60% reduction)
 */

import {
    TrelloBoard,
    TrelloList,
    TrelloCard,
    TrelloMember,
    TrelloLabel,
    TrelloChecklist,
    TrelloCheckItem,
    TrelloAttachment,
} from "../types/trello-types.js";

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Escape a value for compact format (wrap in quotes if contains spaces)
 */
function escapeValue(value: string | null | undefined): string {
    if (value === null || value === undefined) return "-";
    if (value.includes(" ") || value.includes("=") || value.includes("|")) {
        return `"${value.replace(/"/g, '\\"')}"`;
    }
    return value;
}

/**
 * Format a date to short format (e.g., "Dec 31" or "Jan 5, 2025")
 */
function formatDate(dateStr: string | null | undefined): string {
    if (!dateStr) return "-";
    const date = new Date(dateStr);
    const now = new Date();
    const month = date.toLocaleString("en-US", { month: "short" });
    const day = date.getDate();

    // Include year if different from current year
    if (date.getFullYear() !== now.getFullYear()) {
        return `${month} ${day}, ${date.getFullYear()}`;
    }
    return `${month} ${day}`;
}

/**
 * Format a boolean to yes/no
 */
function formatBool(value: boolean | undefined): string {
    if (value === undefined) return "-";
    return value ? "yes" : "no";
}

/**
 * Shorten a Trello URL (remove https://trello.com prefix)
 */
function shortenUrl(url: string | undefined): string {
    if (!url) return "-";
    return url.replace("https://trello.com", "trello.com");
}

/**
 * Truncate text to a maximum length
 */
function truncate(text: string | undefined, maxLen: number = 50): string {
    if (!text) return "-";
    if (text.length <= maxLen) return escapeValue(text);
    return escapeValue(text.substring(0, maxLen - 3) + "...");
}

/**
 * Create a progress bar (e.g., "2/5 ██▒▒▒")
 */
function progressBar(completed: number, total: number): string {
    if (total === 0) return "0/0";
    const ratio = completed / total;
    const filled = Math.round(ratio * 5);
    const empty = 5 - filled;
    return `${completed}/${total} ${"█".repeat(filled)}${"▒".repeat(empty)}`;
}

/**
 * Build a markdown table from rows
 */
function buildTable(headers: string[], rows: string[][]): string {
    if (rows.length === 0) {
        return `| ${headers.join(" | ")} |\n|${headers.map(() => "---").join("|")}|\n(empty)`;
    }

    const headerRow = `| ${headers.join(" | ")} |`;
    const separator = `|${headers.map(() => "---").join("|")}|`;
    const dataRows = rows.map((row) => `| ${row.join(" | ")} |`).join("\n");

    return `${headerRow}\n${separator}\n${dataRows}`;
}

// ============================================================================
// Single Resource Formatters (key=value format)
// ============================================================================

/**
 * Format a single board to compact string
 */
export function formatBoard(board: TrelloBoard): string {
    const parts = [
        `id=${board.id}`,
        `name=${escapeValue(board.name)}`,
        `closed=${formatBool(board.closed)}`,
        `url=${shortenUrl(board.shortUrl || board.url)}`,
    ];

    if (board.desc) {
        parts.push(`desc=${truncate(board.desc, 80)}`);
    }

    return parts.join(" ");
}

/**
 * Format a single list to compact string
 */
export function formatList(list: TrelloList): string {
    return [
        `id=${list.id}`,
        `name=${escapeValue(list.name)}`,
        `board=${list.idBoard}`,
        `pos=${list.pos}`,
        `closed=${formatBool(list.closed)}`,
    ].join(" ");
}

/**
 * Format a single card to compact string
 */
export function formatCard(card: TrelloCard): string {
    const parts = [
        `id=${card.id}`,
        `name=${escapeValue(card.name)}`,
        `list=${card.idList}`,
        `board=${card.idBoard}`,
        `due=${formatDate(card.due)}`,
        `done=${formatBool(card.dueComplete)}`,
        `closed=${formatBool(card.closed)}`,
        `url=${shortenUrl(card.shortUrl)}`,
    ];

    // Add badges summary if present
    if (card.badges) {
        if (card.badges.checkItems > 0) {
            parts.push(
                `checks=${card.badges.checkItemsChecked}/${card.badges.checkItems}`
            );
        }
        if (card.badges.comments > 0) {
            parts.push(`comments=${card.badges.comments}`);
        }
        if (card.badges.attachments > 0) {
            parts.push(`attachments=${card.badges.attachments}`);
        }
    }

    // Add labels if present
    if (card.labels && card.labels.length > 0) {
        const labelNames = card.labels
            .map((l) => l.name || l.color || "?")
            .join(",");
        parts.push(`labels=${escapeValue(labelNames)}`);
    }

    return parts.join(" ");
}

/**
 * Format a single member to compact string
 */
export function formatMember(member: TrelloMember): string {
    return [
        `id=${member.id}`,
        `username=${member.username}`,
        `fullName=${escapeValue(member.fullName)}`,
    ].join(" ");
}

/**
 * Format a single label to compact string
 */
export function formatLabel(label: TrelloLabel): string {
    return [
        `id=${label.id}`,
        `name=${escapeValue(label.name || "")}`,
        `color=${label.color || "-"}`,
        `board=${label.idBoard}`,
    ].join(" ");
}

/**
 * Format a single checklist to compact string
 */
export function formatChecklist(checklist: TrelloChecklist): string {
    const items = checklist.checkItems || [];
    const completed = items.filter((i) => i.state === "complete").length;
    const total = items.length;

    return [
        `id=${checklist.id}`,
        `name=${escapeValue(checklist.name)}`,
        `card=${checklist.idCard}`,
        `progress=${progressBar(completed, total)}`,
    ].join(" ");
}

/**
 * Format a single checkitem to compact string
 */
export function formatCheckItem(item: TrelloCheckItem): string {
    const parts = [
        `id=${item.id}`,
        `name=${escapeValue(item.name)}`,
        `state=${item.state === "complete" ? "done" : "todo"}`,
    ];

    if (item.due) {
        parts.push(`due=${formatDate(item.due)}`);
    }
    if (item.idMember) {
        parts.push(`assignee=${item.idMember}`);
    }

    return parts.join(" ");
}

/**
 * Format a single attachment to compact string
 */
export function formatAttachment(attachment: TrelloAttachment): string {
    return [
        `id=${attachment.id}`,
        `name=${escapeValue(attachment.name)}`,
        `url=${escapeValue(attachment.url)}`,
        `upload=${formatBool(attachment.isUpload)}`,
        `date=${formatDate(attachment.date)}`,
    ].join(" ");
}

/**
 * Format a comment action to compact string
 */
export function formatComment(comment: {
    id: string;
    data: { text: string };
    date: string;
    memberCreator: { username: string; fullName: string };
}): string {
    return [
        `id=${comment.id}`,
        `text=${truncate(comment.data.text, 100)}`,
        `by=${comment.memberCreator.username}`,
        `date=${formatDate(comment.date)}`,
    ].join(" ");
}

// ============================================================================
// Array/Collection Formatters (markdown table format)
// ============================================================================

/**
 * Format an array of boards to markdown table
 */
export function formatBoards(boards: TrelloBoard[]): string {
    const headers = ["id", "name", "closed", "url"];
    const rows = boards.map((b) => [
        b.id,
        escapeValue(b.name),
        formatBool(b.closed),
        shortenUrl(b.shortUrl || b.url),
    ]);
    return buildTable(headers, rows);
}

/**
 * Format an array of lists to markdown table
 */
export function formatLists(lists: TrelloList[]): string {
    const headers = ["id", "name", "pos", "closed"];
    const rows = lists.map((l) => [
        l.id,
        escapeValue(l.name),
        String(l.pos),
        formatBool(l.closed),
    ]);
    return buildTable(headers, rows);
}

/**
 * Format an array of cards to markdown table
 */
export function formatCards(cards: TrelloCard[]): string {
    const headers = ["id", "name", "list", "due", "done", "labels"];
    const rows = cards.map((c) => [
        c.id,
        truncate(c.name, 40),
        c.idList,
        formatDate(c.due),
        formatBool(c.dueComplete),
        c.labels && c.labels.length > 0
            ? c.labels.map((l) => l.name || l.color || "?").join(",")
            : "-",
    ]);
    return buildTable(headers, rows);
}

/**
 * Format an array of members to markdown table
 */
export function formatMembers(members: TrelloMember[]): string {
    const headers = ["id", "username", "fullName"];
    const rows = members.map((m) => [
        m.id,
        m.username,
        escapeValue(m.fullName),
    ]);
    return buildTable(headers, rows);
}

/**
 * Format an array of labels to markdown table
 */
export function formatLabels(labels: TrelloLabel[]): string {
    const headers = ["id", "name", "color"];
    const rows = labels.map((l) => [
        l.id,
        escapeValue(l.name || ""),
        l.color || "-",
    ]);
    return buildTable(headers, rows);
}

/**
 * Format an array of checklists to markdown table
 */
export function formatChecklists(checklists: TrelloChecklist[]): string {
    const headers = ["id", "name", "progress"];
    const rows = checklists.map((cl) => {
        const items = cl.checkItems || [];
        const completed = items.filter((i) => i.state === "complete").length;
        const total = items.length;
        return [cl.id, escapeValue(cl.name), progressBar(completed, total)];
    });
    return buildTable(headers, rows);
}

/**
 * Format an array of checkitems to markdown table
 */
export function formatCheckItems(items: TrelloCheckItem[]): string {
    const headers = ["id", "name", "state", "due", "assignee"];
    const rows = items.map((i) => [
        i.id,
        truncate(i.name, 40),
        i.state === "complete" ? "done" : "todo",
        formatDate(i.due),
        i.idMember || "-",
    ]);
    return buildTable(headers, rows);
}

/**
 * Format an array of attachments to markdown table
 */
export function formatAttachments(attachments: TrelloAttachment[]): string {
    const headers = ["id", "name", "upload", "date"];
    const rows = attachments.map((a) => [
        a.id,
        truncate(a.name, 30),
        formatBool(a.isUpload),
        formatDate(a.date),
    ]);
    return buildTable(headers, rows);
}

/**
 * Format an array of comments to markdown table
 */
export function formatComments(
    comments: Array<{
        id: string;
        data: { text: string };
        date: string;
        memberCreator: { username: string; fullName: string };
    }>
): string {
    const headers = ["id", "text", "by", "date"];
    const rows = comments.map((c) => [
        c.id,
        truncate(c.data.text, 60),
        c.memberCreator.username,
        formatDate(c.date),
    ]);
    return buildTable(headers, rows);
}

// ============================================================================
// Generic Formatter (auto-detect type)
// ============================================================================

/**
 * Resource type identifiers for auto-detection
 */
export type ResourceType =
    | "board"
    | "list"
    | "card"
    | "member"
    | "label"
    | "checklist"
    | "checkitem"
    | "attachment"
    | "comment";

/**
 * Format any single resource based on type
 */
export function formatResource(resource: unknown, type: ResourceType): string {
    switch (type) {
        case "board":
            return formatBoard(resource as TrelloBoard);
        case "list":
            return formatList(resource as TrelloList);
        case "card":
            return formatCard(resource as TrelloCard);
        case "member":
            return formatMember(resource as TrelloMember);
        case "label":
            return formatLabel(resource as TrelloLabel);
        case "checklist":
            return formatChecklist(resource as TrelloChecklist);
        case "checkitem":
            return formatCheckItem(resource as TrelloCheckItem);
        case "attachment":
            return formatAttachment(resource as TrelloAttachment);
        case "comment":
            return formatComment(
                resource as {
                    id: string;
                    data: { text: string };
                    date: string;
                    memberCreator: { username: string; fullName: string };
                }
            );
        default:
            return JSON.stringify(resource);
    }
}

/**
 * Format an array of resources based on type
 */
export function formatResources(
    resources: unknown[],
    type: ResourceType
): string {
    switch (type) {
        case "board":
            return formatBoards(resources as TrelloBoard[]);
        case "list":
            return formatLists(resources as TrelloList[]);
        case "card":
            return formatCards(resources as TrelloCard[]);
        case "member":
            return formatMembers(resources as TrelloMember[]);
        case "label":
            return formatLabels(resources as TrelloLabel[]);
        case "checklist":
            return formatChecklists(resources as TrelloChecklist[]);
        case "checkitem":
            return formatCheckItems(resources as TrelloCheckItem[]);
        case "attachment":
            return formatAttachments(resources as TrelloAttachment[]);
        case "comment":
            return formatComments(
                resources as Array<{
                    id: string;
                    data: { text: string };
                    date: string;
                    memberCreator: { username: string; fullName: string };
                }>
            );
        default:
            return JSON.stringify(resources);
    }
}
