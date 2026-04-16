import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { SSEServerTransport } from "@modelcontextprotocol/sdk/server/sse.js";
import express from "express";
import cors from "cors";
import { PORTFOLIO } from "./portfolio-data.js";

const app = express();
app.use(cors());
app.use(express.json());

// Store active transports
const transports = new Map();

// ── Create MCP Server with all tools ─────────────────────────────────────────
function createMcpServer() {
  const server = new McpServer({
    name: "praveen-portfolio",
    version: "1.0.0",
  });

  server.tool(
    "get_about",
    "Get a summary of who Praveen R is — background, location, current role",
    {},
    async () => ({ content: [{ type: "text", text: PORTFOLIO.about }] })
  );

  server.tool(
    "get_skills",
    "Get Praveen R's full technical skills and tech stack",
    {},
    async () => ({ content: [{ type: "text", text: PORTFOLIO.skills }] })
  );

  server.tool(
    "get_experience",
    "Get Praveen R's work experience and responsibilities",
    {},
    async () => ({ content: [{ type: "text", text: PORTFOLIO.experience }] })
  );

  server.tool(
    "get_projects",
    "Get all projects built by Praveen R with tech stack and descriptions",
    {},
    async () => ({ content: [{ type: "text", text: PORTFOLIO.projects }] })
  );

  server.tool(
    "get_education",
    "Get Praveen R's education background and certifications",
    {},
    async () => ({ content: [{ type: "text", text: PORTFOLIO.education }] })
  );

  server.tool(
    "get_contact",
    "Get Praveen R's contact information — email, phone, LinkedIn, GitHub",
    {},
    async () => ({ content: [{ type: "text", text: PORTFOLIO.contact }] })
  );

  server.tool(
    "get_availability",
    "Get Praveen R's job availability, notice period, and work preferences",
    {},
    async () => ({ content: [{ type: "text", text: PORTFOLIO.availability }] })
  );

  return server;
}

// ── SSE endpoint — client connects here ──────────────────────────────────────
app.get("/sse", async (req, res) => {
  const transport = new SSEServerTransport("/messages", res);
  const server = createMcpServer();

  transports.set(transport.sessionId, transport);

  res.on("close", () => {
    transports.delete(transport.sessionId);
  });

  await server.connect(transport);
});

// ── Messages endpoint — client sends messages here ────────────────────────────
app.post("/messages", async (req, res) => {
  const sessionId = req.query.sessionId;
  const transport = transports.get(sessionId);

  if (!transport) {
    return res.status(404).json({ error: "Session not found" });
  }

  await transport.handlePostMessage(req, res);
});

// ── Health check ──────────────────────────────────────────────────────────────
app.get("/", (req, res) => {
  res.json({
    name: "Praveen R — Portfolio MCP Server",
    version: "1.0.0",
    status: "running",
    portfolio: "https://praveen-r-portfolio.vercel.app",
    tools: [
      "get_about",
      "get_skills",
      "get_experience",
      "get_projects",
      "get_education",
      "get_contact",
      "get_availability",
    ],
  });
});

// ── Start ─────────────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`🚀 Praveen's Portfolio MCP Server running on port ${PORT}`);
  console.log(`   Health: http://localhost:${PORT}`);
  console.log(`   SSE:    http://localhost:${PORT}/sse`);
});
