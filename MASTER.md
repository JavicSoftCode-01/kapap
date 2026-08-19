# KAPACK Design System & Master UI/UX Guidelines (MASTER.md)

## 1. Brand Identity & Aesthetic Direction
- **Product**: KAPACK Academy & Martial Arts Management System (POS, Inventory, Memberships, HR, Analytics)
- **Visual Style**: High-End Dark Enterprise Mode (Slate 950/900/800 base with Vibrant Martial Arts Fire Orange `#FF6B00` & Crimson Orange `#EA580C` accents)
- **Principles**:
  1. **Speed & Density**: High information density without clutter, keyboard accessible, quick POS actions.
  2. **Micro-Interactions**: Emil Kowalski motion physics (`scale(0.97)` on active buttons, custom cubic-bezier easings, subtle 150-250ms transitions, never scale from 0).
  3. **Visual Polish**: Glassmorphism cards with fine 1px slate-800 borders, radial glow accents, Lucide-react crisp vectors (never raw emojis).
  4. **Strict Reusability**: All components follow tokens in `src/styles/tokens.css`, clean custom hooks, shared layouts.

## 2. Design Tokens Scale
- **Colors**:
  - Primary: `#FF6B00` (Hover: `#E65A00`, Focus Glow: `rgba(255, 107, 0, 0.25)`)
  - Background Deep: `#090D16` (Body/Main canvas)
  - Background Surface: `#0F172A` (Sidebar / Cards / Panels)
  - Background Elevate: `#1E293B` (Inputs / Popovers / Modals)
  - Background Hover: `#334155`
  - Border Subdued: `rgba(255, 255, 255, 0.08)`
  - Border Active: `rgba(255, 107, 0, 0.4)`
  - Text High-Contrast: `#F8FAFC`
  - Text Muted: `#94A3B8`
  - Text Dim: `#64748B`
  - Success: `#10B981` | Warning: `#F59E0B` | Error: `#EF4444` | Info: `#38BDF8`

- **Typography**:
  - Font: `'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`
  - H1: 2rem (32px), font-weight: 800, tracking: -0.025em
  - H2: 1.5rem (24px), font-weight: 700, tracking: -0.02em
  - H3: 1.125rem (18px), font-weight: 600
  - Body: 0.875rem (14px), font-weight: 400
  - Caption: 0.75rem (12px), font-weight: 500

- **Transitions & Curves**:
  - Ease-Out: `cubic-bezier(0.23, 1, 0.32, 1)`
  - Ease-Spring: `cubic-bezier(0.34, 1.56, 0.64, 1)`
  - Duration Base: `180ms`
  - Duration Modal: `240ms`

## 3. Directory Architecture
- `src/styles/`: `tokens.css`, `animations.css`, `components.css`
- `src/utils/`: `formatters.ts`, `validators.ts`, `constants.ts`
- `src/layouts/`: `MainLayout.tsx`, `AuthLayout.tsx`
- `src/hooks/`: `useApi.ts`, `useDebounce.ts`, `useDisclosure.ts`, `useMediaQuery.ts`
- `src/features/`:
  - `auth/`: `AuthPage.tsx`, `LoginForm.tsx`, `RegisterForm.tsx`
  - `dashboard/`: `DashboardPage.tsx`, `KPIStats.tsx`, `RecentActivity.tsx`
  - `pos/`: `POSPage.tsx`, `CartPanel.tsx`, `PaymentModal.tsx`
  - `inventory/`: `InventoryPage.tsx`, `MovementModal.tsx`
  - `services/`: `ServicesPage.tsx`, `ScheduleCalendar.tsx`
  - `hr/`: `EmployeesPage.tsx`, `PayrollSummary.tsx`
