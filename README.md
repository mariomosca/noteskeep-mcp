# NotesKeep MCP Server

MCP (Model Context Protocol) server for [NotesKeep](https://noteskeep-lj80nefui-mario-moscas-projects.vercel.app) - interact with your notes via Claude.

## Installation

```bash
npm install -g noteskeep-mcp
```

Or use directly with npx:
```bash
npx noteskeep-mcp
```

## Setup

### 1. Get your API Key

1. Go to [NotesKeep](https://noteskeep-lj80nefui-mario-moscas-projects.vercel.app)
2. Register/Login
3. Visit `/api/auth/api-key` while logged in to get your API key

### 2. Configure Claude Code

Add to your `~/.claude/claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "noteskeep": {
      "command": "npx",
      "args": ["noteskeep-mcp"],
      "env": {
        "NOTESKEEP_API_KEY": "your_api_key_here"
      }
    }
  }
}
```

### 3. Restart Claude Code

After adding the configuration, restart Claude Code to load the MCP server.

## Available Tools

| Tool | Description |
|------|-------------|
| `list_notes` | List your notes (with optional limit and archive filter) |
| `get_note` | Get a specific note by ID |
| `create_note` | Create a new note (text or checklist) |
| `update_note` | Update a note's content, title, or color |
| `delete_note` | Delete a note |
| `archive_note` | Archive a note |
| `pin_note` | Pin or unpin a note |

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `NOTESKEEP_API_KEY` | Yes | Your NotesKeep API key |
| `NOTESKEEP_API_URL` | No | Custom API URL (defaults to production) |

## Examples

Once configured, you can ask Claude:

- "List my notes"
- "Create a note titled 'Shopping List' with items: milk, eggs, bread"
- "Pin note 5"
- "Archive all completed tasks"

## Development

```bash
# Install dependencies
npm install

# Run in development mode
npm run dev

# Build
npm run build
```

## License

MIT
