#!/usr/bin/env node

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

// Configuration from environment
const API_BASE_URL = process.env.NOTESKEEP_API_URL || "https://noteskeep.vercel.app";
const API_KEY = process.env.NOTESKEEP_API_KEY;

if (!API_KEY) {
    console.error("Error: NOTESKEEP_API_KEY environment variable is required");
    console.error("Get your API key from the NotesKeep dashboard or /api/auth/api-key endpoint");
    process.exit(1);
}

// API client helper
async function apiRequest(path: string, options: RequestInit = {}) {
    const url = `${API_BASE_URL}${path}`;
    const response = await fetch(url, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            "x-api-key": API_KEY!,
            ...options.headers,
        },
    });

    if (!response.ok) {
        const error = await response.json().catch(() => ({ error: response.statusText }));
        throw new Error(error.error || `API error: ${response.status}`);
    }

    return response.json();
}

// Initialize MCP server
const server = new McpServer({
    name: "noteskeep-mcp",
    version: "1.0.0",
});

// Tool: List Notes
server.tool(
    "list_notes",
    {
        limit: z.number().optional().default(20).describe("Maximum number of notes to return"),
        includeArchived: z.boolean().optional().default(false).describe("Include archived notes"),
    },
    async ({ limit, includeArchived }) => {
        try {
            const params = new URLSearchParams();
            params.set("limit", limit.toString());
            if (includeArchived) params.set("includeArchived", "true");

            const data = await apiRequest(`/api/notes?${params}`);

            return {
                content: [{
                    type: "text",
                    text: JSON.stringify(data.notes, null, 2)
                }]
            };
        } catch (error) {
            return {
                content: [{
                    type: "text",
                    text: `Error listing notes: ${error}`
                }],
                isError: true
            };
        }
    }
);

// Tool: Get Note
server.tool(
    "get_note",
    {
        id: z.number().describe("ID of the note to retrieve"),
    },
    async ({ id }) => {
        try {
            const data = await apiRequest(`/api/notes/${id}`);

            return {
                content: [{
                    type: "text",
                    text: JSON.stringify(data.note, null, 2)
                }]
            };
        } catch (error) {
            return {
                content: [{
                    type: "text",
                    text: `Error getting note: ${error}`
                }],
                isError: true
            };
        }
    }
);

// Tool: Create Note
server.tool(
    "create_note",
    {
        title: z.string().describe("Title of the note"),
        content: z.string().optional().describe("Content/body of the note (for text notes)"),
        type: z.enum(["text", "list"]).optional().default("text").describe("Type of note: 'text' for regular notes, 'list' for checklists"),
        checklist: z.array(z.object({
            text: z.string(),
            checked: z.boolean().optional().default(false)
        })).optional().describe("Checklist items (for list notes). Each item has 'text' and optional 'checked' boolean"),
        color: z.enum(["white", "gray", "yellow", "orange", "teal", "blue", "purple", "pink"]).optional().default("white").describe("Note background color"),
        imageUrl: z.string().url().optional().describe("URL of an image to attach to the note"),
    },
    async ({ title, content, type, checklist, color, imageUrl }) => {
        try {
            const body: Record<string, any> = { title, type, color };

            if (type === "text") {
                body.content = content || "";
            } else if (type === "list" && checklist) {
                body.checklist = checklist;
            }

            if (imageUrl) {
                body.imageUrl = imageUrl;
            }

            const data = await apiRequest("/api/notes", {
                method: "POST",
                body: JSON.stringify(body),
            });

            return {
                content: [{
                    type: "text",
                    text: `Note created successfully!\nID: ${data.note.id}\nTitle: ${data.note.title}`
                }]
            };
        } catch (error) {
            return {
                content: [{
                    type: "text",
                    text: `Error creating note: ${error}`
                }],
                isError: true
            };
        }
    }
);

// Tool: Update Note
server.tool(
    "update_note",
    {
        id: z.number().describe("ID of the note to update"),
        title: z.string().optional().describe("New title"),
        content: z.string().optional().describe("New content"),
        isPinned: z.boolean().optional().describe("Pin/unpin the note"),
        isArchived: z.boolean().optional().describe("Archive/unarchive the note"),
        color: z.enum(["white", "gray", "yellow", "orange", "teal", "blue", "purple", "pink"]).optional().describe("New background color"),
        imageUrl: z.string().url().optional().describe("URL of an image to attach (or update existing)"),
    },
    async ({ id, ...updates }) => {
        try {
            // Filter out undefined values
            const body = Object.fromEntries(
                Object.entries(updates).filter(([_, v]) => v !== undefined)
            );

            const data = await apiRequest(`/api/notes/${id}`, {
                method: "PUT",
                body: JSON.stringify(body),
            });

            return {
                content: [{
                    type: "text",
                    text: `Note ${id} updated successfully!`
                }]
            };
        } catch (error) {
            return {
                content: [{
                    type: "text",
                    text: `Error updating note: ${error}`
                }],
                isError: true
            };
        }
    }
);

// Tool: Delete Note
server.tool(
    "delete_note",
    {
        id: z.number().describe("ID of the note to delete"),
    },
    async ({ id }) => {
        try {
            await apiRequest(`/api/notes/${id}`, { method: "DELETE" });

            return {
                content: [{
                    type: "text",
                    text: `Note ${id} deleted successfully!`
                }]
            };
        } catch (error) {
            return {
                content: [{
                    type: "text",
                    text: `Error deleting note: ${error}`
                }],
                isError: true
            };
        }
    }
);

// Tool: Archive Note
server.tool(
    "archive_note",
    {
        id: z.number().describe("ID of the note to archive"),
    },
    async ({ id }) => {
        try {
            await apiRequest(`/api/notes/${id}`, {
                method: "PUT",
                body: JSON.stringify({ isArchived: true }),
            });

            return {
                content: [{
                    type: "text",
                    text: `Note ${id} archived successfully!`
                }]
            };
        } catch (error) {
            return {
                content: [{
                    type: "text",
                    text: `Error archiving note: ${error}`
                }],
                isError: true
            };
        }
    }
);

// Tool: Pin Note
server.tool(
    "pin_note",
    {
        id: z.number().describe("ID of the note to pin/unpin"),
        pinned: z.boolean().optional().default(true).describe("Pin (true) or unpin (false)"),
    },
    async ({ id, pinned }) => {
        try {
            await apiRequest(`/api/notes/${id}`, {
                method: "PUT",
                body: JSON.stringify({ isPinned: pinned }),
            });

            return {
                content: [{
                    type: "text",
                    text: `Note ${id} ${pinned ? "pinned" : "unpinned"} successfully!`
                }]
            };
        } catch (error) {
            return {
                content: [{
                    type: "text",
                    text: `Error pinning note: ${error}`
                }],
                isError: true
            };
        }
    }
);

// ============ LABEL TOOLS ============

// Tool: List Labels
server.tool(
    "list_labels",
    {},
    async () => {
        try {
            const data = await apiRequest("/api/labels");

            return {
                content: [{
                    type: "text",
                    text: JSON.stringify(data.labels, null, 2)
                }]
            };
        } catch (error) {
            return {
                content: [{
                    type: "text",
                    text: `Error listing labels: ${error}`
                }],
                isError: true
            };
        }
    }
);

// Tool: Create Label
server.tool(
    "create_label",
    {
        name: z.string().describe("Name of the label"),
        color: z.enum(["gray", "red", "orange", "yellow", "green", "blue", "purple", "pink"]).optional().default("gray").describe("Label color"),
    },
    async ({ name, color }) => {
        try {
            const data = await apiRequest("/api/labels", {
                method: "POST",
                body: JSON.stringify({ name, color }),
            });

            return {
                content: [{
                    type: "text",
                    text: `Label created successfully!\nID: ${data.label.id}\nName: ${data.label.name}\nColor: ${data.label.color}`
                }]
            };
        } catch (error) {
            return {
                content: [{
                    type: "text",
                    text: `Error creating label: ${error}`
                }],
                isError: true
            };
        }
    }
);

// Tool: Delete Label
server.tool(
    "delete_label",
    {
        id: z.number().describe("ID of the label to delete"),
    },
    async ({ id }) => {
        try {
            await apiRequest(`/api/labels/${id}`, { method: "DELETE" });

            return {
                content: [{
                    type: "text",
                    text: `Label ${id} deleted successfully!`
                }]
            };
        } catch (error) {
            return {
                content: [{
                    type: "text",
                    text: `Error deleting label: ${error}`
                }],
                isError: true
            };
        }
    }
);

// Tool: Add Label to Note
server.tool(
    "add_label_to_note",
    {
        noteId: z.number().describe("ID of the note"),
        labelId: z.number().describe("ID of the label to add"),
    },
    async ({ noteId, labelId }) => {
        try {
            await apiRequest(`/api/notes/${noteId}/labels`, {
                method: "POST",
                body: JSON.stringify({ labelId }),
            });

            return {
                content: [{
                    type: "text",
                    text: `Label ${labelId} added to note ${noteId} successfully!`
                }]
            };
        } catch (error) {
            return {
                content: [{
                    type: "text",
                    text: `Error adding label to note: ${error}`
                }],
                isError: true
            };
        }
    }
);

// Tool: Remove Label from Note
server.tool(
    "remove_label_from_note",
    {
        noteId: z.number().describe("ID of the note"),
        labelId: z.number().describe("ID of the label to remove"),
    },
    async ({ noteId, labelId }) => {
        try {
            await apiRequest(`/api/notes/${noteId}/labels?labelId=${labelId}`, {
                method: "DELETE",
            });

            return {
                content: [{
                    type: "text",
                    text: `Label ${labelId} removed from note ${noteId} successfully!`
                }]
            };
        } catch (error) {
            return {
                content: [{
                    type: "text",
                    text: `Error removing label from note: ${error}`
                }],
                isError: true
            };
        }
    }
);

// Tool: Set Note Labels (replace all)
server.tool(
    "set_note_labels",
    {
        noteId: z.number().describe("ID of the note"),
        labelIds: z.array(z.number()).describe("Array of label IDs to set (replaces all existing labels)"),
    },
    async ({ noteId, labelIds }) => {
        try {
            await apiRequest(`/api/notes/${noteId}/labels`, {
                method: "PUT",
                body: JSON.stringify({ labelIds }),
            });

            return {
                content: [{
                    type: "text",
                    text: `Labels for note ${noteId} updated successfully! Now has ${labelIds.length} label(s).`
                }]
            };
        } catch (error) {
            return {
                content: [{
                    type: "text",
                    text: `Error setting note labels: ${error}`
                }],
                isError: true
            };
        }
    }
);

// Tool: Get Note Labels
server.tool(
    "get_note_labels",
    {
        noteId: z.number().describe("ID of the note"),
    },
    async ({ noteId }) => {
        try {
            const data = await apiRequest(`/api/notes/${noteId}/labels`);

            return {
                content: [{
                    type: "text",
                    text: JSON.stringify(data.labels, null, 2)
                }]
            };
        } catch (error) {
            return {
                content: [{
                    type: "text",
                    text: `Error getting note labels: ${error}`
                }],
                isError: true
            };
        }
    }
);

// Start server
async function main() {
    const transport = new StdioServerTransport();
    await server.connect(transport);
    console.error("NotesKeep MCP Server running on stdio");
    console.error(`API URL: ${API_BASE_URL}`);
}

main().catch((error) => {
    console.error("Fatal error:", error);
    process.exit(1);
});
