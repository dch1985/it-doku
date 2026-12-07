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
- Backend API: `http://localhost:3001`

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

> **Auth & Tenant-Kontext:** Die meisten Business-Endpunkte verwenden Authentifizierung plus Tenant-Scoping (`X-Tenant-ID`). Ohne Tenant-Kontext sind viele Antworten leer oder liefern einen Fehler.

### Core Platform

- `GET /api/health` - Health Check
- `GET /api/docs` - API Übersicht
- `GET /api/auth/me` - Aktuellen User lesen
- `GET /api/tenants` - Verfügbare Tenants auflisten
- `GET /api/documents` / `POST /api/documents` - Dokumente lesen/anlegen
- `GET /api/documents/:id` / `PUT /api/documents/:id` / `DELETE /api/documents/:id` - Dokument bearbeiten/löschen
- `GET /api/templates` - Tenant-/Global-Templates laden
- `POST /api/chat` - KI-Chat auslösen

### Automation (`/api/automation`)

- `GET /connectors` / `POST /connectors` / `PATCH /connectors/:id`
- `GET /jobs` / `POST /jobs` / `GET /jobs/:id`
- `POST /jobs/:id/retry` / `POST /jobs/:id/cancel` / `POST /jobs/:id/approve`
- `GET /suggestions` / `PATCH /suggestions/:id`

### Knowledge & Search

- `GET /api/knowledge` / `POST /api/knowledge`
- `PATCH /api/knowledge/:id` / `DELETE /api/knowledge/:id`
- `GET /api/search?q=<term>&type=documents|knowledge`

### Compliance (`/api/compliance`)

- `GET/POST /schemas`
- `GET/POST /annotations`
- `GET/POST /trace-links`
- `GET /quality/findings` / `PATCH /quality/findings/:id`
- `POST /quality/check`
- `GET/POST /reviews` / `PATCH /reviews/:id`

### Analytics

- `GET /api/analytics` - KPI-Paket für System, Automate, Centralize und Comply

---

## 🔄 Workflow & Operations

### 1) Automate: Connector → Job → Suggestion

1. Connector anlegen (`POST /api/automation/connectors`), Typ wird serverseitig normalisiert (uppercase).
2. Job starten (`POST /api/automation/jobs`) mit optionalem `documentId`, `connectorId`, `payload`.
3. Ergebnis über `GET /api/automation/jobs` prüfen:
   - `PENDING` / `RUNNING` / `COMPLETED` / `FAILED` / `CANCELLED`
4. Bei `FAILED`: `POST /jobs/:id/retry`; bei blockierten Läufen: `POST /jobs/:id/cancel`.
5. Vorschläge über `PATCH /api/automation/suggestions/:id` als `APPLIED` oder `DISMISSED` markieren.

### 2) Centralize: Knowledge Nodes mit Dokumenten verknüpfen

1. Knowledge Node erstellen (`POST /api/knowledge`) mit `content`, `type`, optional `documentId`.
2. Für tenant-lokale, dokumentlose Nodes wird die Tenant-Zuordnung in `metadata` abgelegt.
3. Global Search (`/api/search`) liefert sowohl Dokument- als auch Knowledge-Treffer mit Relevanz-Scoring.

### 3) Comply: Qualität und Review-Zyklus

1. Qualitätscheck per `POST /api/compliance/quality/check` mit `documentId` starten.
2. Findings per `PATCH /api/compliance/quality/findings/:id` als `RESOLVE` oder `REOPEN` steuern.
3. Review Requests per `POST /api/compliance/reviews` erstellen und über `PATCH /reviews/:id` statusführen (`PENDING`, `APPROVED`, `REJECTED`, `CHANGES_REQUESTED`).

### Automation Queue Runbook (Backend)

```bash
cd backend

# Einzelnen Job manuell ausführen (nutzt dieselbe Worker-Implementierung)
npm run automation:job -- <jobId>

# Worker-Listener starten (für Queue-Betrieb ohne Immediate-Mode)
npm run automation:worker
```

**Betriebsmodi:**

- `AUTOMATION_RUN_IMMEDIATE=true`: Job wird direkt beim Erstellen verarbeitet.
- `AUTOMATION_QUEUE_AUTORUN=true`: Job wird publiziert, Consumer verarbeitet über Queue.
- `AUTOMATION_QUEUE_PROVIDER=servicebus`: benötigt `AZURE_SERVICE_BUS_CONNECTION_STRING` + `AZURE_SERVICE_BUS_QUEUE_NAME`.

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
