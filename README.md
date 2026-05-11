# Job Automation Platform - Setup Guide

Follow these steps to get the project up and running locally.

## 📋 1. Prerequisites
- **Node.js** (v18 or higher)
- **Docker** & **Docker Compose**
- **OpenAI API Key** (for embeddings and AI classification)

---

## 🚀 2. Step-by-Step Setup

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Create a `.env` file in the root directory:
```env
PORT=3000
JWT_SECRET=your_super_secret_key
OPENAI_API_KEY=your_openai_api_key

DB_HOST=localhost
DB_PORT=5432
DB_USER=user
DB_PASSWORD=password
DB_NAME=job_automation

REDIS_HOST=localhost
REDIS_PORT=6379
```

### 3. Start Infrastructure (Postgres, Redis, n8n)
This will spin up the database with **PGVector** support, a Redis instance for **BullMQ**, and an **n8n** instance.
```bash
docker-compose up -d
```

### 4. Run the Backend
```bash
npm run dev
```

### 5. Run the Frontend
Navigate to the frontend directory and start the Vite server:
```bash
cd frontend
npm install
npm run dev
```

---

## 🛠️ 3. Integration Details

### n8n Setup
- Access n8n at `http://localhost:5678`.
- Use the **HTTP Request** node in n8n to send data to:
    - `POST http://localhost:3000/api/v1/automation/jobs` (for scraped jobs).
    - `POST http://localhost:3000/api/v1/automation/gmail-event` (for email triggers).

### MCP AI Agent
To use the MCP server with an AI client (like Claude Desktop):
1. Add the following to your MCP config file:
```json
{
  "mcpServers": {
    "job-agent": {
      "command": "node",
      "args": ["dist/infrastructure/ai/mcp-server.js"],
      "env": {
        "OPENAI_API_KEY": "..."
      }
    }
  }
}
```

---

## 🧪 4. Testing the API
You can test the job matching endpoint using `curl` or Postman:
```bash
curl -X POST http://localhost:3000/api/v1/jobs/recommendations \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <your_jwt_token>" \
  -d '{
    "resumeContent": "Experienced Software Engineer with expertise in Node.js and TypeScript..."
  }'
```
