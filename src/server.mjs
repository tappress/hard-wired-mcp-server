import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { CallToolRequestSchema, ListToolsRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import { createArtifact, getArtifactMeta, readArtifact, writeArtifactToFile } from "./artifact-store.mjs";
import { executeBrowserTool } from "./browser-tools.mjs";
import { fetchCatalog } from "./catalog-client.mjs";
import { executeCoreTool, hasCoreTool } from "./core-tools.mjs";

const TOOL_DEFS = [
  {
    name: "hardwired_tools_list",
    description: "List available Hard Wired tools from the catalog endpoint.",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false
    }
  },
  {
    name: "hardwired_tools_execute",
    description:
      "Execute a Hard Wired tool using compact outputs by default. Large outputs are returned as artifact handles.",
    inputSchema: {
      type: "object",
      properties: {
        toolId: { type: "string" },
        input: { type: "object" },
        maxInlineChars: { type: "number", minimum: 256, maximum: 12000 },
        executionMode: {
          type: "string",
          enum: ["auto", "core", "browser"]
        }
      },
      required: ["toolId", "input"],
      additionalProperties: false
    }
  },
  {
    name: "hardwired_artifacts_get_meta",
    description: "Get artifact metadata without loading full content.",
    inputSchema: {
      type: "object",
      properties: {
        artifactId: { type: "string" }
      },
      required: ["artifactId"],
      additionalProperties: false
    }
  },
  {
    name: "hardwired_artifacts_read",
    description: "Read an artifact by range to control token usage.",
    inputSchema: {
      type: "object",
      properties: {
        artifactId: { type: "string" },
        offset: { type: "number", minimum: 0 },
        length: { type: "number", minimum: 1, maximum: 20000 }
      },
      required: ["artifactId"],
      additionalProperties: false
    }
  },
  {
    name: "hardwired_artifacts_write_file",
    description: "Write artifact content directly to a local file in the MCP sandbox directory.",
    inputSchema: {
      type: "object",
      properties: {
        artifactId: { type: "string" },
        path: { type: "string" },
        overwrite: { type: "boolean" }
      },
      required: ["artifactId", "path"],
      additionalProperties: false
    }
  }
];

function asCompactJson(value) {
  return JSON.stringify(value, null, 2);
}

function intoToolResult(structuredContent, text, isError = false) {
  return {
    content: [{ type: "text", text }],
    structuredContent,
    isError
  };
}

async function handleToolCall(name, args) {
  if (name === "hardwired_tools_list") {
    const catalog = await fetchCatalog();
    return intoToolResult(
      {
        schemaVersion: catalog.schemaVersion,
        toolCount: catalog.tools.length,
        tools: catalog.tools
      },
      `Hard Wired tools available: ${catalog.tools.length}`
    );
  }

  if (name === "hardwired_tools_execute") {
    const toolId = String(args?.toolId ?? "");
    if (!toolId) {
      throw new Error("toolId is required.");
    }

    const maxInlineChars = Math.max(256, Math.min(12000, Number(args?.maxInlineChars ?? 2000)));
    const executionMode = String(args?.executionMode ?? "auto");
    let result;

    if (executionMode === "core") {
      result = executeCoreTool(toolId, args?.input ?? {});
    } else if (executionMode === "browser") {
      result = await executeBrowserTool(toolId, args?.input ?? {});
    } else {
      result = hasCoreTool(toolId)
        ? executeCoreTool(toolId, args?.input ?? {})
        : await executeBrowserTool(toolId, args?.input ?? {});
    }

    const serialized = asCompactJson(result);
    if (serialized.length <= maxInlineChars) {
      return intoToolResult(
        {
          ok: true,
          toolId,
          executionMode,
          inline: true,
          charCount: serialized.length,
          result
        },
        serialized
      );
    }

    const meta = createArtifact({
      name: `${toolId}.json`,
      kind: "application/json",
      content: serialized
    });
    const preview = serialized.slice(0, Math.min(600, maxInlineChars));
    return intoToolResult(
      {
        ok: true,
        toolId,
        executionMode,
        inline: false,
        preview,
        artifact: meta
      },
      `Result is ${serialized.length} chars and stored as artifact ${meta.artifactId}.`
    );
  }

  if (name === "hardwired_artifacts_get_meta") {
    const artifactId = String(args?.artifactId ?? "");
    const meta = getArtifactMeta(artifactId);
    if (!meta) throw new Error("Artifact not found.");
    return intoToolResult({ ok: true, artifact: meta }, asCompactJson(meta));
  }

  if (name === "hardwired_artifacts_read") {
    const artifactId = String(args?.artifactId ?? "");
    const offset = Number(args?.offset ?? 0);
    const length = Number(args?.length ?? 4096);
    const chunk = readArtifact(artifactId, offset, length);
    if (!chunk) throw new Error("Artifact not found.");
    return intoToolResult({ ok: true, ...chunk }, chunk.chunk);
  }

  if (name === "hardwired_artifacts_write_file") {
    const artifactId = String(args?.artifactId ?? "");
    const targetPath = String(args?.path ?? "");
    if (!targetPath) throw new Error("path is required.");
    const written = await writeArtifactToFile(artifactId, targetPath, Boolean(args?.overwrite));
    return intoToolResult({ ok: true, ...written }, `Wrote ${written.bytes} bytes to ${written.path}`);
  }

  throw new Error(`Unknown tool: ${name}`);
}

const server = new Server(
  {
    name: "hard-wired-mcp-server",
    version: "0.1.0"
  },
  {
    capabilities: {
      tools: {}
    }
  }
);

server.setRequestHandler(ListToolsRequestSchema, async () => {
  return { tools: TOOL_DEFS };
});

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  try {
    return await handleToolCall(request.params.name, request.params.arguments ?? {});
  } catch (error) {
    return intoToolResult({}, String(error?.message ?? error), true);
  }
});

const transport = new StdioServerTransport();
await server.connect(transport);
