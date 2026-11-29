# 🔍 FaultLens — RAG-Powered AI Incident Investigator

FaultLens is an AI-powered incident investigation agent that combines **Retrieval-Augmented Generation (RAG), agentic tool calling, and infrastructure observability** to investigate backend incidents.

Built with TypeScript, LangChain, and Google Gemini, FaultLens retrieves relevant troubleshooting knowledge, dynamically invokes diagnostic tools, correlates evidence across infrastructure components, and generates structured incident reports.

Unlike a conventional LLM-based chatbot, FaultLens combines domain-specific troubleshooting knowledge with infrastructure diagnostics to support evidence-based incident investigation.

## ✨ Key Features

- 📚 **RAG-Based Knowledge Base:** Ingests Markdown troubleshooting documents, generates embeddings using `gemini-embedding-001`, and stores them in PostgreSQL with pgvector.
- 🔎 **Semantic Knowledge Retrieval:** Retrieves relevant troubleshooting information through vector similarity search.
- 🤖 **Agentic Tool Calling:** Uses a LangChain agent powered by Google Gemini to dynamically select and execute diagnostic tools based on the investigation context.
- 📊 **Multi-Source Diagnostics:** Collects backend health information, HAProxy statistics, request metrics, access logs, and centralized application logs.
- 🧠 **Evidence Correlation:** Combines retrieved knowledge with diagnostic results to distinguish observed conditions from potential root causes.
- 💬 **Persistent Conversation History:** Uses Upstash Redis to maintain session-based conversation history and resume previous investigations.
- 🛡️ **Read-Only Investigation:** Uses diagnostic operations and HTTP GET probes to inspect backend status and response latency without modifying infrastructure.

## ⚙️ How It Works

1. **Knowledge Preparation:** Troubleshooting documents are loaded, split into chunks, converted into embeddings, and stored in PostgreSQL with pgvector.
2. **Incident Input:** Users describe an incident through the interactive CLI.
3. **Knowledge Retrieval:** The agent retrieves relevant troubleshooting information using semantic similarity search.
4. **Dynamic Diagnostics:** Based on the incident, the agent selects and invokes tools to discover backend instances and inspect their health, metrics, and logs.
5. **Incident Analysis:** The agent correlates retrieved knowledge with diagnostic evidence to identify possible root causes and recommend further diagnostic steps.
6. **Session Persistence:** Conversation history is stored in Redis, allowing users to resume previous investigation sessions.

## 🧰 Technology Stack

| Technology | Purpose |
|---|---|
| TypeScript, Node.js | Application development and runtime |
| LangChain | Agent orchestration and tool integration |
| Google Gemini 3.1 Flash Lite | LLM for incident investigation |
| Gemini Embedding 001 | Document and query embeddings |
| PostgreSQL, pgvector | Persistent vector storage and similarity search |
| Upstash Redis | Session-based conversation history |
| Axios | HTTP communication with infrastructure endpoints |
| readline-sync | Interactive command-line interface |

## 🔧 Diagnostic Toolset

FaultLens provides specialized tools that the agent can invoke during an investigation.

| Tool | Responsibility |
|---|---|
| `discover_backends` | Discovers backend instances registered with HAProxy |
| `check_backend_health` | Checks the health of discovered backend instances |
| `get_haproxy_status` | Retrieves HAProxy backend and server status |
| `get_request_metrics` | Collects frontend, backend, and server request metrics |
| `get_haproxy_access_logs` | Analyzes HAProxy access logs, including response status and timing |
| `get_recent_logs` | Retrieves centralized application logs from Loki |
| `probe_backend_servers` | Performs read-only HTTP GET probes to check current backend responses and latency |
| `retrieve_knowledge` | Retrieves relevant troubleshooting knowledge from the pgvector knowledge base |

The agent selects diagnostic tools according to the investigation context rather than executing every operation indiscriminately.

## 🏗️ Infrastructure & Observability

FaultLens integrates with a separately maintained, Docker-based infrastructure environment used for incident simulation and end-to-end testing.

| Technology | Role |
|---|---|
| Docker Compose | Container orchestration |
| HAProxy | Load balancing, backend discovery, health checks, and traffic statistics |
| Spring Boot | Multiple backend instances for incident simulation |
| Fluent Bit | Container log collection and forwarding |
| Grafana Loki | Centralized log storage and querying |

The infrastructure consists of five Spring Boot backend instances behind HAProxy. Fluent Bit collects container logs and forwards them to Loki, while FaultLens queries the relevant infrastructure endpoints during investigations.

**Repository scope:** This repository contains the FaultLens application, diagnostic tools, and RAG implementation. The Docker Compose environment, HAProxy configuration, Fluent Bit configuration, and backend application are maintained separately.

### Docker Compose Development Environment

The development environment is orchestrated using Docker Compose and includes:

- Five Spring Boot backend instances for simulating different failure scenarios.
- HAProxy for load balancing and backend monitoring.
- FaultLens as the incident investigation agent.
- Fluent Bit and Grafana Loki for centralized logging.
- PostgreSQL with pgvector for knowledge storage.

The following is a reference of the Docker Compose configuration used for the development environment. It is maintained separately from the FaultLens application repository.

```yaml
services:
  # Spring Boot backend instances
  server-1:
    build: .
    container_name: server-1
    environment:
      SERVER_ID: server-1
    ports:
      - "8081:8080"
    logging:
      driver: fluentd
      options:
        fluentd-address: "localhost:24224"
        tag: "faultlens.server-1"
        fluentd-async: "true"

  server-2:
    build: .
    container_name: server-2
    environment:
      SERVER_ID: server-2
      # FAILURE_MODE: fail
    ports:
      - "8082:8080"
    logging:
      driver: fluentd
      options:
        fluentd-address: "localhost:24224"
        tag: "faultlens.server-2"
        fluentd-async: "true"

  server-3:
    build: .
    container_name: server-3
    environment:
      SERVER_ID: server-3
      FAILURE_MODE: delay
      DELAY_IN_MILLIS: 5000
    ports:
      - "8083:8080"
    logging:
      driver: fluentd
      options:
        fluentd-address: "localhost:24224"
        tag: "faultlens.server-3"
        fluentd-async: "true"

  server-4:
    build: .
    container_name: server-4
    environment:
      SERVER_ID: server-4
    ports:
      - "8084:8080"
    logging:
      driver: fluentd
      options:
        fluentd-address: "localhost:24224"
        tag: "faultlens.server-4"
        fluentd-async: "true"

  server-5:
    build: .
    container_name: server-5
    environment:
      SERVER_ID: server-5
    ports:
      - "8085:8080"
    logging:
      driver: fluentd
      options:
        fluentd-address: "localhost:24224"
        tag: "faultlens.server-5"
        fluentd-async: "true"

  # HAProxy load balancer
  haproxy:
    image: haproxy:alpine
    container_name: haproxy
    ports:
      - "8080:80"
      - "8404:8404"
    volumes:
      - ../haproxy/haproxy.cfg:/usr/local/etc/haproxy/haproxy.cfg:ro
    depends_on:
      - server-1
      - server-2
      - server-3
      - server-4
      - server-5
    logging:
      driver: fluentd
      options:
        fluentd-address: "localhost:24224"
        tag: "faultlens.haproxy"
        fluentd-async: "true"

  # FaultLens application
  faultlens:
    build:
      context: ../FaultLens
      dockerfile: Dockerfile.dev
    container_name: faultlens
    env_file:
      - ../FaultLens/.env
    volumes:
      - ../FaultLens/src:/app/src
    depends_on:
      - haproxy
      - postgres
    stdin_open: true
    tty: true

  # Centralized logging
  loki:
    image: grafana/loki:3.5.0
    container_name: loki
    ports:
      - "3100:3100"
    command: -config.file=/etc/loki/local-config.yaml

  fluent-bit:
    image: fluent/fluent-bit:3.2
    container_name: fluent-bit
    ports:
      - "24224:24224"
    volumes:
      - ./fluent-bit/fluent-bit.conf:/fluent-bit/etc/fluent-bit.conf:ro
    depends_on:
      - loki

  # Vector database
  postgres:
    image: pgvector/pgvector:pg16
    container_name: faultlens-postgres
    environment:
      POSTGRES_DB: faultlens
      POSTGRES_USER: faultlens
      POSTGRES_PASSWORD: faultlens_dev
    ports:
      - "5433:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data

volumes:
  postgres_data:
```

*Note: This is a reference configuration, not a standalone deployment file. The referenced Dockerfiles, HAProxy configuration, Fluent Bit configuration, and backend source code are maintained separately. Relative paths and network settings must match the actual development environment.*

## 🧪 Incident Scenarios Tested

FaultLens was tested against simulated backend failures and recovery scenarios:

- 🚨 **HTTP 500 Errors:** Identifies application-level failures even when HAProxy health checks report the backend as UP.
- ⏱️ **High Latency:** Detects delayed backend responses and correlates probe timings with HAProxy access-log response times.
- 🔌 **Backend Unavailability:** Identifies unavailable backend instances and examines traffic distribution across the remaining instances.
- 🔄 **Recovery Verification:** Investigates backend recovery after restart using health checks and fresh backend probes.

## 🧠 RAG Implementation

The knowledge base consists of Markdown documents covering:

- Backend application errors
- HAProxy troubleshooting
- Backend unavailability
- High-latency scenarios
- Recovery procedures

The indexing pipeline:

1. Loads the troubleshooting documents.
2. Splits documents into smaller chunks.
3. Generates 3072-dimensional embeddings using `gemini-embedding-001`.
4. Stores the embeddings and corresponding chunks in PostgreSQL using pgvector.

At runtime, the `retrieve_knowledge` tool performs semantic retrieval against the persisted vector data. Embeddings are generated during knowledge-base indexing, not on every application startup or investigation.

## ⚙️ Environment Requirements & Configuration

**Deployment Note**

FaultLens is designed to operate against a configured infrastructure environment rather than as a standalone application. Running the complete system requires the external Docker-based environment, its service configurations, database and Redis connectivity, and the corresponding API credentials and endpoint configuration. The infrastructure setup is maintained separately from the FaultLens application repository.

The complete environment requires:

- Docker-based infrastructure with five backend instances and HAProxy.
- Fluent Bit and Loki configured for centralized log collection.
- PostgreSQL with the pgvector extension and an indexed knowledge base.
- Upstash Redis for conversation history.
- Google Gemini API credentials.
- Configured HAProxy statistics and Loki endpoints.

The application uses the following environment variables:

```env
# Infrastructure endpoints
HAPROXY_STATS_URL=
LOKI_URL=

# PostgreSQL (Docker network configuration)
DB_HOST=postgres
DB_PORT=5432
DB_NAME=faultlens
DB_USER=faultlens
DB_PASSWORD=faultlens_dev

# Google Gemini
GOOGLE_API_KEY=

# Upstash Redis
REDIS_URL=
```

**Configuration notes:**

- The PostgreSQL values shown above correspond to the local Docker development environment. When running FaultLens directly on the host machine, use the host-accessible database address and port instead (for example, `localhost:5433`).
- `REDIS_URL` must point to the configured Upstash Redis instance.

### Knowledge Base Initialization

The knowledge-base indexing workflow is included in `src/index.ts` and is kept separate from normal application execution.

For initial setup, execute the indexing section to load the Markdown documents, generate embeddings, and populate the PostgreSQL vector database. Once indexed, the embeddings persist in the database and do not need to be regenerated every time the application starts. Subsequent investigations retrieve the existing embeddings through the `retrieve_knowledge` tool.

## 🔮 Future Scope

- Expand the diagnostic toolset to cover additional infrastructure components and failure scenarios.
- Improve confidence assessment and separation of historical data from current infrastructure state.
