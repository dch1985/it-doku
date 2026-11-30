# 📚 IT-Doku - AI-Powered IT Documentation System

> A modern, full-stack enterprise documentation platform with AI chat, GitHub integration, and file management capabilities.

![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Express](https://img.shields.io/badge/Express.js-404D59?style=for-the-badge&logo=express&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-3982CE?style=for-the-badge&logo=Prisma&logoColor=white)
![Azure](https://img.shields.io/badge/Azure_OpenAI-0078D4?style=for-the-badge&logo=microsoft-azure&logoColor=white)

---

## ✨ Features

### 🎯 Core Features

- **📝 Rich Text Editor** - Full-featured document editor with TipTap
- **🤖 AI Chat Assistant** - Powered by Azure OpenAI GPT-4
- **📁 File Management** - Upload, manage, and download attachments (PDF, Word, Excel, Images)
- **🔍 Command Palette** - Quick navigation with `Ctrl+K`
- **📊 Analytics Dashboard** - Detailed insights and statistics
- **🌙 Dark Mode** - Beautiful dark/light theme support
- **📱 Responsive Design** - Works seamlessly on all devices

### 🚀 Advanced Features

- **GitHub Integration** - Import repositories and README files
- **Version History** - Track all document changes
- **Export Options** - Export to PDF, Markdown, or JSON
- **Templates System** - Pre-built documentation templates
- **Real-time CRUD** - Instant database synchronization
- **Search & Filter** - Find documents quickly
- **AI Automation Pipeline** - Connectoren, Generation Jobs & Update-Vorschläge
- **Compliance Quality Layer** - Annotationen, Trace Links & automatisierte Findings

---

## 🛠️ Tech Stack

### Frontend

- **React 19** with TypeScript
- **Vite** for blazing-fast development
- **shadcn/ui** + Tailwind CSS for beautiful UI
- **TipTap** for rich text editing
- **Recharts** for data visualization
- **Sonner** for toast notifications

### Backend

- **Express.js** with TypeScript
- **Prisma ORM** for database management
- **SQL Server** for data persistence (Azure SQL)
- **Azure AD B2C** for authentication
- **JWT** for token validation
- **Multer** for file uploads
- **Azure OpenAI** for AI capabilities
- **Octokit** for GitHub API integration

---

## 📦 Installation

### Prerequisites

- Node.js 18+
- npm or yarn
- Azure SQL Server (or compatible SQL Server database)
- Azure AD B2C App Registration (for authentication)
- Azure OpenAI API key (optional, for AI features)
- GitHub Personal Access Token (optional, for GitHub integration)

### Backend Setup

```bash
# Clone the repository
git clone https://github.com/dch1985/it-doku.git
cd it-doku

# Install backend dependencies
cd backend
npm install

# Create .env file
cp env.sample .env

# Configure environment variables
# DATABASE_URL=sqlserver://...
# AZURE_OPENAI_KEY=your_key_here (optional)
# AZURE_OPENAI_ENDPOINT=your_endpoint_here
# AZURE_TENANT_ID=your_tenant_id
# AZURE_CLIENT_ID=your_client_id
# AUTOMATION_QUEUE_AUTORUN=false
# AUTOMATION_RUN_IMMEDIATE=true
# AUTOMATION_QUEUE_PROVIDER=memory  # oder "servicebus" für Azure Service Bus
# AZURE_SERVICE_BUS_CONNECTION_STRING=... (optional, wenn Azure Service Bus genutzt wird)
# AZURE_SERVICE_BUS_QUEUE_NAME=... (Queue-Name bei Service Bus Provider)
# GITHUB_TOKEN=your_github_token_here (optional)

# Run Prisma migrations
npx prisma migrate dev --name init
npx prisma generate

# Start backend server
npm run dev
```

### Frontend Setup

```bash
# Install frontend dependencies
cd ../frontend
npm install

# Create .env file
cp env.sample .env

# Configure environment variables
# Edit .env and add:
# VITE_API_URL=http://localhost:3002/api
# VITE_AZURE_CLIENT_ID=your_client_id
# VITE_AZURE_TENANT_ID=your_tenant_id

# Start development server
npm run dev
```

The application will be available at:

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:3002` (oder der Wert aus `backend/.env`, `PORT`)

---

## 📚 Project Structure

```
it-doku/
├── backend/
│   ├── prisma/
│   │   └── schema.prisma      # Database schema
│   ├── src/
│   │   ├── routes/            # API routes
│   │   │   ├── chat.ts        # AI chat endpoints
│   │   │   ├── documents.ts   # Document CRUD
│   │   │   ├── templates.ts   # Templates management
│   │   │   ├── github.ts      # GitHub integration
│   │   │   └── upload.ts      # File upload handling
│   │   ├── services/          # Business logic
│   │   ├── lib/               # Utilities
│   │   └── index.ts           # Server entry point
│   └── uploads/               # File storage directory
│
├── frontend-new/
│   ├── src/
│   │   ├── components/        # Reusable components
│   │   │   ├── ui/           # shadcn/ui components
│   │   │   ├── DocumentEditor.tsx
│   │   │   ├── FileUpload.tsx
│   │   │   └── ChatSidebar.tsx
│   │   ├── pages/            # Page components
│   │   │   ├── Dashboard.tsx
│   │   │   ├── Documents.tsx
│   │   │   ├── DocumentDetail.tsx
│   │   │   ├── Analytics.tsx
│   │   │   └── Settings.tsx
│   │   ├── hooks/            # Custom React hooks
│   │   ├── stores/           # State management
│   │   ├── lib/              # Utilities
│   │   └── App.tsx           # Main app component
│   └── public/               # Static assets
│
└── README.md
```

---

## 🔌 API Endpoints

### Access model (wichtig für Integrationen)

- **Ohne Tenant-Kontext möglich:** `GET /api/health`, `GET /api/docs`, `POST /api/chat`, GitHub Read-Endpoints.
- **Tenant-gebunden (Produktivbetrieb):** `/api/assistant/*`, `/api/automation/*`, `/api/compliance/*`, `/api/knowledge/*`, `/api/search`, `/api/analytics`.
- Tenant-Kontext kommt über `X-Tenant-ID` oder `X-Tenant-Slug` (siehe `tenantMiddleware`).

### Core platform

- `GET /api/auth/me`, `POST /api/auth/logout`, `GET /api/auth/verify`
- `GET /api/tenants`, `GET /api/tenants/:id`, `POST /api/tenants`, `PATCH /api/tenants/:id`
- `GET|POST|PUT|DELETE /api/documents`
- `GET|POST /api/templates`
- `POST /api/upload`, `GET /api/upload/document/:documentId`, `GET|DELETE /api/upload/:id`

### Assistant, Search & Analytics

- `POST /api/assistant/query`
- `GET /api/assistant/conversations`
- `GET /api/assistant/traces`
- `GET /api/search?q=<query>&type=documents|knowledge`
- `GET /api/analytics`

### Automate (Connectoren, Jobs, Vorschläge)

- `GET|POST /api/automation/connectors`
- `PATCH /api/automation/connectors/:id` (`isActive` boolean erforderlich)
- `GET|POST /api/automation/jobs`
- `GET /api/automation/jobs/:id`
- `POST /api/automation/jobs/:id/retry|cancel|approve`
- `GET /api/automation/suggestions`
- `PATCH /api/automation/suggestions/:id`

### Comply (Schema, Traceability, Quality, Reviews)

- `GET|POST /api/compliance/schemas`
- `GET|POST /api/compliance/annotations`
- `GET|POST /api/compliance/trace-links`
- `GET /api/compliance/quality/findings`
- `PATCH /api/compliance/quality/findings/:id` (`action`: `RESOLVE` oder `REOPEN`)
- `POST /api/compliance/quality/check`
- `GET|POST /api/compliance/reviews`
- `PATCH /api/compliance/reviews/:id`

### Centralize (Knowledge Nodes)

- `GET|POST /api/knowledge`
- `PATCH|DELETE /api/knowledge/:id`

### GitHub Integration

- `GET /api/github/repos/:username`
- `GET /api/github/repos/:owner/:repo/readme`
- `GET /api/github/repos/:owner/:repo/structure`
- `GET /api/github/repos/:owner/:repo/file?path=...`
- `GET /api/github/search?q=...`
- `POST /api/github/repos/:owner/:repo/import` (Handler erwartet Tenant- und User-Kontext)

## 🔄 Operational Workflows (Automate / Centralize / Comply)

### 1) Automation Job Lifecycle

1. Connector anlegen (`POST /api/automation/connectors`).
2. Job starten (`POST /api/automation/jobs` mit `intent`, optional `documentId`, `connectorId`, `payload`).
3. Status überwachen (`GET /api/automation/jobs`) bis `COMPLETED`, `FAILED` oder `CANCELLED`.
4. Bei Fehlern `retry`, bei laufenden Jobs `cancel`, nach erfolgreicher Prüfung optional `approve`.
5. Vorschläge in `suggestions` als `APPLIED` oder `DISMISSED` markieren.

### 2) Compliance Quality + Review

1. Optional Schemas/Annotations/Trace Links anlegen.
2. Quality Check pro Dokument ausführen (`POST /api/compliance/quality/check`).
3. Findings auflösen (`PATCH .../quality/findings/:id`, action `RESOLVE`) oder wieder öffnen (`REOPEN`).
4. Review anfordern (`POST /api/compliance/reviews`) und über `PATCH` auf `APPROVED`, `REJECTED` oder `CHANGES_REQUESTED` setzen.

### 3) Knowledge + Search

1. Knowledge Nodes dokumentbezogen oder dokumentlos anlegen (`POST /api/knowledge`).
2. Für tenant-spezifische Orphan-Nodes wird Tenant-Metadatum gespeichert.
3. Global Search (`/api/search`) liefert aktuell `documents` und `knowledge` inklusive Relevanz-Score/Snippets.

> Hinweis: Setze im Frontend `VITE_API_URL` explizit. In älteren Modulen existieren gemischte localhost-Fallbacks (`3001`/`3002`), die ohne gesetzte Variable zu inkonsistentem Verhalten führen können.

---

## 🎨 Screenshots

### Dashboard

![Dashboard](docs/screenshots/dashboard.png)

### Document Editor

![Editor](docs/screenshots/editor.png)

### AI Chat

![Chat](docs/screenshots/chat.png)

### File Upload

![Upload](docs/screenshots/upload.png)

---

## 🚀 Deployment

### Backend (Railway/Heroku)

1. Push code to GitHub
2. Connect repository to Railway/Heroku
3. Set environment variables
4. Deploy!

### Frontend (Vercel/Netlify)

1. Push code to GitHub
2. Connect repository to Vercel/Netlify
3. Build command: `npm run build`
4. Output directory: `dist`
5. Deploy!

---

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the project
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

---

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## 👨‍💻 Author

**Driss Chaouat**

- GitHub: [@dch1985](https://github.com/dch1985)
- Role: IT Consultant - Microsoft 365 Cloud Services

---

## 🙏 Acknowledgments

- [shadcn/ui](https://ui.shadcn.com/) for the beautiful UI components
- [TipTap](https://tiptap.dev/) for the rich text editor
- [Prisma](https://www.prisma.io/) for the excellent ORM
- [Azure OpenAI](https://azure.microsoft.com/en-us/products/ai-services/openai-service) for AI capabilities

---

## 📚 Documentation

### Implementation Guides

- [Phase 1 & 2: Authentication & Multi-Tenancy](docs/PHASE_1_2_IMPLEMENTATION.md)
- [Troubleshooting Guide](docs/TROUBLESHOOTING.md)
- [Gap Analysis](docs/GAP_ANALYSIS.md)

## 📧 Support

For support, email driss.chaouat@example.com or open an issue on GitHub.

---

<p align="center">Made with ❤️ by Driss Chaouat</p>

### Automation Queue & Worker Runbook

```bash
# Einzelnen Job manuell ausführen (Job-ID siehe /api/automation/jobs)
cd backend
npm run automation:job -- <jobId>

# Länger laufender Worker
npm run automation:worker
```

**Queue-Modi (über Env-Flags):**

- `AUTOMATION_RUN_IMMEDIATE=true`: Job wird beim Erstellen direkt im API-Prozess verarbeitet.
- `AUTOMATION_QUEUE_AUTORUN=true`: Job wird in die Queue publiziert und im API-Prozess konsumiert.
- Beide Flags `false`: externer Worker muss Jobs konsumieren.

**Provider-Hinweise:**

- `AUTOMATION_QUEUE_PROVIDER=memory` ist **prozesslokal** (kein Austausch zwischen API- und Worker-Prozess).
- Für getrennte Prozesse `AUTOMATION_QUEUE_PROVIDER=servicebus` verwenden und beide Variablen setzen:
  - `AZURE_SERVICE_BUS_CONNECTION_STRING`
  - `AZURE_SERVICE_BUS_QUEUE_NAME`
