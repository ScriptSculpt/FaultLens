import { tool } from "langchain";
import { z } from "zod";
import { discoverBackends } from "../tools/discoverBackends.js";
import { checkBackendHealth } from "../tools/checkBackendHealth.js";
import { getHAProxyStatus } from "../tools/getHAProxyStatus.js";
import { getRecentLogs } from "../tools/getRecentLogs.js";
import { getRequestMetrics } from "../tools/getRequestMetrics.js";
import { getHAProxyAccessLogs } from "../tools/getHAProxyAccessLogs.js";
import { retrieveDocuments } from "../rag/retrieveDocuments.js";
import { probeBackendServers } from "../tools/probeBackendServers.js";

// Tool to discover backend servers registered with HAProxy
const discoverBackendsTool = tool(
    async () => JSON.stringify(await discoverBackends()),
    {
        name: "discover_backends",
        description: "Discover backend servers registered with HAProxy and retrieve their current health-check status.",
        schema: z.object({})
    }
);


// Tool to check the health of backend servers
const checkBackendHealthTool = tool(
    async () => {
        const servers = await discoverBackends();
        return JSON.stringify(await checkBackendHealth(servers))
    },
    {
        name: "check_backend_health",
        description: "Check the application health endpoint of every backend server discovered through HAProxy.",
        schema: z.object({})
    }
);

// Tool to get the HAProxy backend status
const getHAProxyStatusTool = tool(
    async () => {
        const servers = await discoverBackends();
        return JSON.stringify(await getHAProxyStatus(servers));
    },
    {
        name: "get_haproxy_status",
        description: "Get the current HAProxy status of all discovered backend servers.",
        schema: z.object({})
    }
);

// Tool to retrieve recent logs for a backend
const getRecentLogsTool = tool(
    async ({ serverName }) => {
        return JSON.stringify(await getRecentLogs(serverName));
    },
    {
        name: "get_recent_logs",
        description: "Retrieve recent logs for a specific backend server, such as server-1 or server-2.",
        schema: z.object({
            serverName: z.string().describe("The backend server name.")
        })
    }
);

// Tool to get the HAProxy request metrics
const getRequestMetricsTool = tool(
    async () => JSON.stringify(await getRequestMetrics()),
    {
        name: "get_request_metrics",
        description: `Retrieve HAProxy frontend, backend and individual server request metrics, 
        including HTTP response counters and traffic statistics.`,
        schema: z.object({})
    }
);

// Tool to get the HAProxy access logs
const getHAProxyAccessLogsTool = tool(
    async () => JSON.stringify(await getHAProxyAccessLogs()),
    {
        name: "get_haproxy_access_logs",
        description: `Retrieve recent HAProxy access logs, including request paths, response status codes, 
        selected backend servers and request timings.`,
        schema: z.object({})
    }
);

// Tool to probe backend servers with fresh HTTP requests
const probeBackendServersTool = tool(
    async () => JSON.stringify(await probeBackendServers()),
    {
        name: "probe_backend_servers",
        description: `Send fresh GET requests directly to all discovered backend servers and report their HTTP status codes, response times, and probe outcomes. 
        Use this tool to verify actual application responsiveness, especially during recovery investigations.`,
        schema: z.object({})
    }
)


// Tool to retrieve the troubleshooting knowledge using RAG
const retrieveKnowledgeTool = tool(
    async ({ query }) => {
        const documents = await retrieveDocuments(query);

        return JSON.stringify(
            documents.map(document => ({
                source: document.metadata.source,
                content: document.content,
                distance: document.distance
            }))
        );
    },
    {
        name: "retrieve_knowledge",
        description: `Search FaultLens troubleshooting runbooks for possible causes, diagnostic interpretations 
        and troubleshooting procedures relevant to an incident.`,
        schema: z.object({
            query: z.string().describe("The incident symptoms or troubleshooting question.")
        })
    }
);

export const tools = [
    discoverBackendsTool,
    checkBackendHealthTool,
    getHAProxyStatusTool,
    getRecentLogsTool,
    getRequestMetricsTool,
    getHAProxyAccessLogsTool,
    probeBackendServersTool,
    retrieveKnowledgeTool
];


