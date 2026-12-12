# Phase 4 Implementation Plan: Frontend UI/UX Transformation

## Objectives
Transform the monolithic 600-line `App.tsx` into a professional, enterprise-grade cybersecurity SaaS platform with:
- Component-based architecture
- Design system with consistent styling
- Landing page with hero, features, workflow
- Dashboard with real metrics and charts
- Code diff viewer for remediation preview
- 4-gate validation pipeline visualization
- Role-based approval workflow
- Responsive, accessible design (WCAG 2.1 AA)

---

## Task Breakdown

### 1. Design System & Foundation ✅
- [ ] Create design tokens (colors, spacing, typography, shadows)
- [ ] Set up Tailwind config with design system
- [ ] Create reusable UI components (Button, Card, Badge, Input, Modal, Toast)
- [ ] Add dark/light theme support with CSS variables
- [ ] Set up component library structure

### 2. Component Architecture ✅
- [ ] Split `App.tsx` into page components
- [ ] Create layout components (Header, Sidebar, Main)
- [ ] Create feature components (ScanList, FindingCard, RemediationPanel, GatePipeline)
- [ ] Implement custom hooks (useScans, useAuth, useWebSocket)
- [ ] Add React Context for global state (scans, auth, toasts)

### 3. Landing Page ✅
- [ ] Hero section with value proposition
- [ ] Feature highlights (4-gate, AI investigation, remediation)
- [ ] Workflow visualization
- [ ] CTA to dashboard
- [ ] Professional footer

### 4. Dashboard ✅
- [ ] Overview metrics cards (scans, findings, true risks, remediation rate)
- [ ] Scan history sidebar with filtering
- [ ] Real-time updates via WebSocket/SSE
- [ ] Loading skeletons and empty states

### 5. Scan Detail / Findings ✅
- [ ] Finding cards with severity badges
- [ ] Filter tabs (All / True Risks / False Positives)
- [ ] AI blast radius panel with evidence
- [ ] Expandable finding details

### 6. Remediation & Diff Viewer ✅
- [ ] Side-by-side unified diff viewer with syntax highlighting
- [ ] Gate pipeline visualization (4 stages with status)
- [ ] Original vs Patched HCL tabs
- [ ] Copy HCL button

### 7. 4-Gate Validation Pipeline ✅
- [ ] Visual pipeline with 4 stages
- [ ] Per-gate status (pending/running/passed/failed/blocked)
- [ ] Gate details modal with errors and latency
- [ ] Progress indicators

### 8. Approval Workflow ✅
- [ ] Approve/Reject buttons with confirmation
- [ ] Comment input for audit trail
- [ ] Role-based visibility (approver only)
- [ ] Audit log display

### 9. Authentication & Settings ✅
- [ ] Login page with demo token generator
- [ ] User profile with role display
- [ ] Theme toggle (dark/light)
- [ ] Settings page

### 10. Polish & Accessibility ✅
- [ ] WCAG 2.1 AA compliance
- [ ] Keyboard navigation
- [ ] Screen reader support
- [ ] Responsive design (mobile/tablet/desktop)
- [ ] Toast notifications
- [ ] Loading states and error boundaries

---

## Technical Stack
- **React 19** + **TypeScript** + **Vite**
- **Tailwind CSS v4** for styling
- **Lucide React** for icons
- **React Syntax Highlighter** for code diff
- **Recharts** or **Chart.js** for metrics
- **React Hook Form** + **Zod** for forms
- **React Hot Toast** for notifications

---

## File Structure (Target)
```
frontend/src/
├── components/
│   ├── ui/                    # Base UI components
│   │   ├── Button.tsx
│   │   ├── Card.tsx
│   │   ├── Badge.tsx
│   │   ├── Input.tsx
│   │   ├── Modal.tsx
│   │   ├── Toast.tsx
│   │   ├── Skeleton.tsx
│   │   └── index.ts
│   ├── layout/                # Layout components
│   │   ├── Header.tsx
│   │   ├── Sidebar.tsx
│   │   ├── Main.tsx
│   │   └── Footer.tsx
│   ├── landing/               # Landing page components
│   │   ├── Hero.tsx
│   │   ├── Features.tsx
│   │   ├── Workflow.tsx
│   │   └── CTA.tsx
│   ├── dashboard/             # Dashboard components
│   │   ├── MetricsCards.tsx
│   │   ├── ScanList.tsx
│   │   └── ScanHistory.tsx
│   ├── findings/              # Findings components
│   │   ├── FindingCard.tsx
│   │   ├── FindingFilters.tsx
│   │   ├── BlastRadiusPanel.tsx
│   │   └── FindingDetail.tsx
│   ├── remediation/           # Remediation components
│   │   ├── DiffViewer.tsx
│   │   ├── GatePipeline.tsx
│   │   ├── HCLTabs.tsx
│   │   └── ApprovalActions.tsx
│   └── auth/                  # Auth components
│       ├── LoginForm.tsx
│       └── DemoTokens.tsx
├── pages/
│   ├── Landing.tsx
│   ├── Dashboard.tsx
│   ├── ScanDetail.tsx
│   ├── Login.tsx
│   └── Settings.tsx
├── hooks/
│   ├── useScans.ts
│   ├── useAuth.ts
│   ├── useWebSocket.ts
│   └── useToast.ts
├── context/
│   ├── ScanContext.tsx
│   ├── AuthContext.tsx
│   └── ToastContext.tsx
├── types/
│   ├── api.ts
│   ├── scan.ts
│   └── ui.ts
├── utils/
│   ├── api.ts
│   ├── diff.ts
│   ├── format.ts
│   └── theme.ts
├── styles/
│   ├── globals.css
│   └── theme.css
├── App.tsx
└── main.tsx
```

---

## Execution Order
1. Design system & UI components (foundation)
2. Component architecture & context (structure)
3. Landing page (marketing)
4. Dashboard & Scan List (core)
5. Scan Detail & Findings (core)
6. Remediation & Diff Viewer (core)
7. Gate Pipeline & Approval (core)
8. Auth & Settings
9. Polish & Accessibility

---

## Success Criteria
- [ ] Component library with 10+ reusable UI components
- [ ] Landing page loads in <2s
- [ ] Dashboard shows real data from API
- [ ] Diff viewer renders side-by-side with syntax highlighting
- [ ] Gate pipeline shows 4 stages with real status
- [ ] Approve/Reject works with audit logging
- [ ] Dark/light theme toggle works
- [ ] Responsive on mobile/tablet/desktop
- [ ] WCAG 2.1 AA compliant
- [ ] TypeScript strict mode passes
- [ ] Production build succeeds