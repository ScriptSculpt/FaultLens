
// ==========================================
// 1. IMPORTS
// ==========================================

// Diagnostic tools
import { checkBackendHealth } from "./tools/checkBackendHealth.js";
import { discoverBackends } from "./tools/discoverBackends.js";
import { getHAProxyAccessLogs } from "./tools/getHAProxyAccessLogs.js";
import { getHAProxyStatus } from "./tools/getHAProxyStatus.js";
import { getRecentLogs } from "./tools/getRecentLogs.js";
import { getRequestMetrics } from "./tools/getRequestMetrics.js";
import { probeBackendServers } from "./tools/probeBackendServers.js";

// RAG
import { pool } from "./config/database.js";
import { loadDocuments } from "./rag/loadDocuments.js";
import { splitDocuments } from "./rag/splitDocuments.js";
import { embedDocuments } from "./rag/embedDocuments.js";
import { storeDocuments } from "./rag/storeDocuments.js";
import { retrieveDocuments } from "./rag/retrieveDocuments.js";

// Redis
import { connectRedis, redisClient } from "./config/redis.js";
import { RedisChatMessageHistory } from "@langchain/redis";

// Chat History
import { getChatHistory } from "./config/chatHistory.js";

// Agent
import { createAgent } from "langchain";
import { tools } from "./agent/tools.js";
import { systemPrompt } from "./agent/prompt.js";
import { AIMessage, ToolMessage, HumanMessage } from "@langchain/core/messages";

// Node
import readlineSync from "readline-sync";
import { randomUUID } from "crypto";


// ==========================================
// 2. APPLICATION STARTUP
// ==========================================

console.log("FaultLens is running!!");


// ==========================================
// 3. DIAGNOSTIC TOOL TESTING
// ==========================================

// Discover backends
// const servers = await discoverBackends();

// Check backend health
// const health = await checkBackendHealth(servers);

// Get HAProxy status
// const status = await getHAProxyStatus(servers);

// console.log("Backend Health Check Results:", health);
// console.log("HAProxy Status:", status);

// Get backend logs
// const logs = await getRecentLogs("server-2");
// console.log("Logs for server-2:", logs);

// Get request metrics
// const requestMetrics = await getRequestMetrics();
// console.log("Request Metrics:", requestMetrics);

// Get HAProxy access logs
// const accessLog = await getHAProxyAccessLogs();
// console.log("HAProxy Access Log:", accessLog);

// Probe backend servers
// const probeResults = await probeBackendServers();
// console.log("Backend Probe Results:", probeResults);


// ==========================================
// 4. RAG KNOWLEDGE-BASE CREATION (INDEXING)
// ==========================================

// Load documents
// const documents = await loadDocuments();
// console.log("Documents loaded:", documents.length);

// Split documents into chunks
// const chunks = await splitDocuments(documents);
// console.log("Chunks created:", chunks.length);

// Generate document embeddings
// const embeddings = await embedDocuments(chunks);
// console.log("Embeddings created:", embeddings.length);

// Store chunks and embeddings in PostgreSQL
// const storeResult = await storeDocuments(chunks, embeddings);
// console.log("Documents stored:", storeResult);


// ==========================================
// 5. RAG RETRIEVAL TESTING
// ==========================================

// try {
//     const results = await retrieveDocuments(
//         "One of the backend servers is responding very slowly"
//     );

//     results.forEach((result, index) => {
//         console.log(`\nResult ${index + 1}`);
//         console.log("Source:", result.metadata.source);
//         console.log("Distance:", result.distance);
//         console.log("Content:", result.content);
//     });
// } catch (err) {
//     console.error("Error retrieving documents:", err);
// } finally {
//     await pool.end();
// }


// ==========================================
// 6. REDIS CONNECTION & CHAT HISTORY TESTING
// ==========================================

// await connectRedis();

// console.log("Redis connected:", redisClient.isReady);

// const history = new RedisChatMessageHistory({
//     sessionId: "faultlens-test",
//     client: redisClient
// });

// await history.clear();

// await history.addUserMessage("Hello FaultLens!");

// const messages = await history.getMessages();
// console.log("Conversation history:", messages);

// await redisClient.quit();


// ==========================================
// 7. AGENT CREATION
// ==========================================

export const agent = createAgent({
    model: "google:gemini-3.1-flash-lite",
    tools,
    systemPrompt
});


// ==========================================
// 8. AGENT INVOCATION
// ==========================================

// console.log("Before agent invocation");

// const response = await agent.invoke({
//     messages: [
//         {
//             role: "user",
//             content: `Investigate the current backend pool for availability and performance issues.
//
// Inspect backend health, HAProxy metrics, recent access logs and application logs.
// Use direct backend probes to verify actual application responsiveness.
// Retrieve relevant troubleshooting knowledge using RAG.
//
// Distinguish current observations from historical metrics.
// Do not assume a timeout means the backend is unreachable.
// Clearly separate observed evidence, possible root causes, confidence levels and unknowns.
//
// Do not modify infrastructure.`
//         }
//     ]
// });

// console.log("After agent invocation");

// console.log(
//     response.messages.map((message) => {
//         if (message instanceof AIMessage) {
//             return {
//                 type: "AI",
//                 content: message.content,
//                 tool_calls: message.tool_calls
//             };
//         }

//         if (message instanceof ToolMessage) {
//             return {
//                 type: "Tool",
//                 name: message.name,
//                 content: message.content
//             };
//         }

//         return {
//             type: message.getType(),
//             content: message.content
//         };
//     })
// );


// ==========================================
// 9. CONVERSATIONAL LOOP
// ==========================================

const choice = readlineSync.question(
    "Start a new conversation or resume an existing one? (new/resume): "
).trim().toLowerCase();

let sessionId: string;

if (choice === "resume") {
    sessionId = readlineSync.question("Enter your session ID: ").trim();

    if (!sessionId) {
        throw new Error("Session ID cannot be empty.");
    }
} else {
    sessionId = randomUUID();
}

console.log(`Session ID: ${sessionId}`);

const history = await getChatHistory(sessionId);

await connectRedis();

console.log("\nFaultLens is ready! Type 'exit' to quit.");

while (true) {
    // console.log("\nWaiting for user input...");

    const input = readlineSync.question("> ").trim();

    if (input.toLowerCase() === "exit") {
        break;
    }

    if (!input) {
        continue;
    }

    try {
        // console.log("\nLoading conversation history...");

        const prevMessages = await history.getMessages();

        console.log("Invoking agent...");

        const startTime = Date.now();

        const response = await agent.invoke({
            messages: [
                ...prevMessages,
                new HumanMessage(input)
            ]
        });

        const executionTime = ((Date.now() - startTime) / 1000).toFixed(2);

        console.log(`Agent invocation completed in ${executionTime}s.`);

        const lastMessage = response.messages.at(-1);

        const reply = typeof lastMessage?.content === "string"
            ? lastMessage.content
            : JSON.stringify(lastMessage?.content ?? "");

        await history.addUserMessage(input);
        await history.addAIMessage(reply);

        console.log(`\n${reply}`);

    } catch (error) {
        console.error("\nError during investigation:", error);
    }
}

await redisClient.quit();

console.log("\nFaultLens session ended.");