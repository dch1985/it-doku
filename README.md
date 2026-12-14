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
- Backend API: `http://localhost:3002` (or your configured `PORT`)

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
│   │   │   ├── upload.ts      # File upload handling
│   │   │   ├── automation.ts  # Generation jobs, connectors, suggestions
│   │   │   ├── compliance.ts  # Findings, traceability, review workflow
│   │   │   └── knowledge.ts   # Knowledge node management
│   │   ├── services/          # Business logic
│   │   ├── lib/               # Utilities
│   │   └── index.ts           # Server entry point
│   └── uploads/               # File storage directory
│
├── frontend/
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
│   │   │   ├── Automate.tsx
│   │   │   ├── Centralize.tsx
│   │   │   ├── Comply.tsx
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

### Authentication

- `GET /api/auth/me` - Get current authenticated user
- `POST /api/auth/logout` - Logout
- `GET /api/auth/verify` - Verify token

### Tenants

- `GET /api/tenants` - List user's tenants
- `GET /api/tenants/:id` - Get tenant details
- `POST /api/tenants` - Create new tenant
- `PATCH /api/tenants/:id` - Update tenant (OWNER/ADMIN only)

### Documents

- `GET /api/documents` - List all documents (filtered by tenant)
- `GET /api/documents/:id` - Get document by ID
- `POST /api/documents` - Create new document
- `PUT /api/documents/:id` - Update document
- `DELETE /api/documents/:id` - Delete document

> **Note:** All document endpoints require `X-Tenant-ID` or `X-Tenant-Slug` header for tenant isolation.

### File Upload

- `POST /api/upload` - Upload file attachment
- `GET /api/upload/document/:documentId` - Get document attachments
- `GET /api/upload/:id` - Download attachment
- `DELETE /api/upload/:id` - Delete attachment

### AI Chat

- `POST /api/chat` - Send message to AI assistant

### GitHub Integration

- `GET /api/github/repos/:username` - List user repositories
- `GET /api/github/readme/:owner/:repo` - Get repository README

### Templates

- `GET /api/templates` - List all templates (tenant-aware)
- `GET /api/templates/:id` - Get template by ID

### Automation & Efficiency (`/api/automation`)

- `GET /api/automation/connectors` - List tenant + global connectors
- `POST /api/automation/connectors` - Create connector (`name`, `type`, optional JSON `config`)
- `PATCH /api/automation/connectors/:id` - Activate/deactivate tenant-owned connectors (`isActive`)
- `GET /api/automation/jobs` - List generation jobs with suggestions/findings snapshot
- `POST /api/automation/jobs` - Create generation job (`intent`, optional `documentId`, `connectorId`, `payload`)
- `GET /api/automation/jobs/:id` - Get single job with details
- `POST /api/automation/jobs/:id/retry` - Retry failed/cancelled/completed jobs (not running jobs)
- `POST /api/automation/jobs/:id/cancel` - Cancel `PENDING`/`RUNNING` jobs
- `POST /api/automation/jobs/:id/approve` - Mark completed draft as approved
- `GET /api/automation/suggestions` - List update suggestions
- `PATCH /api/automation/suggestions/:id` - Set suggestion status (`OPEN`, `APPLIED`, `DISMISSED`, ...)

### Compliance Workflow (`/api/compliance`)

- `GET/POST /api/compliance/schemas` - List or create compliance template schemas
- `GET/POST /api/compliance/annotations` - Manage annotations (`documentId`, `key`, `value`, optional `location`)
- `GET/POST /api/compliance/trace-links` - Create traceability links between requirements, controls, and docs
- `GET /api/compliance/quality/findings` - List quality findings (optional `documentId`)
- `PATCH /api/compliance/quality/findings/:id` - Resolve or reopen findings (`action: RESOLVE|REOPEN`)
- `POST /api/compliance/quality/check` - Re-run quality checks for one document (`documentId`)
- `GET/POST /api/compliance/reviews` - List review requests or create one (`documentId`, `reviewerId`)
- `PATCH /api/compliance/reviews/:id` - Update review status/comments

### Knowledge Nodes (`/api/knowledge`)

- `GET /api/knowledge` - List knowledge nodes (optional `documentId`)
- `POST /api/knowledge` - Create knowledge node (`content`, `type`, optional `documentId/tags/metadata/connections`)
- `PATCH /api/knowledge/:id` - Update knowledge node
- `DELETE /api/knowledge/:id` - Delete knowledge node

> **Important tenant rule:** tenant-aware APIs rely on authentication plus `X-Tenant-ID` header. Missing or wrong tenant context causes empty results or authorization errors.

---

## 🧭 Operational Runbooks

### 1) Automation job lifecycle

1. Create or activate a connector (`/api/automation/connectors`).
2. Start a generation job (`POST /api/automation/jobs`) with optional `documentId` and `payload`.
3. Track status (`PENDING` → `RUNNING` → `COMPLETED|FAILED|CANCELLED`) via `/api/automation/jobs`.
4. Review produced suggestions/findings and decide:
   - Retry failed jobs (`/jobs/:id/retry`)
   - Cancel long-running jobs (`/jobs/:id/cancel`)
   - Approve finished drafts (`/jobs/:id/approve`)
   - Mark suggestions as `APPLIED` or `DISMISSED`

### 2) Compliance review cycle

1. Define schema baselines (`/api/compliance/schemas`).
2. Attach mandatory annotations and trace links (`/annotations`, `/trace-links`).
3. Trigger quality checks (`/quality/check`) and resolve findings.
4. Create review requests (`/reviews`) and update status until approval.

### 3) Knowledge coverage maintenance

1. Create knowledge nodes for missing concepts/processes (`POST /api/knowledge`).
2. Prefer linking nodes to a `documentId` when possible.
3. Periodically review orphan nodes (without linked documents) and re-attach or remove stale entries.

---

## ⚙️ Automation Queue & Worker

```bash
# Execute one job manually (job ID from /api/automation/jobs)
cd backend
npm run automation:job -- <jobId>

# Start worker process for continuous processing
npm run automation:worker
```

Queue execution behavior:

- `AUTOMATION_QUEUE_AUTORUN=true` → jobs are queued/published.
- `AUTOMATION_RUN_IMMEDIATE=true` → jobs run in-process on creation/retry.
- If both are `false`, jobs remain `PENDING` until processed manually.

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
