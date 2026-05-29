# Orbit Client 🪐

The frontend interface for **Orbit**, an anonymous feedback board system designed for teams and creators to gather honest, uninhibited feedback.

## ✨ Features

- **Anonymous Feedback**: Users can post notes anonymously using a generated "Ghost ID".
- **Real-Time Updates**: Live reflection of new notes, moves, and edits via WebSockets.
- **Interactive Canvas**: Drag-and-drop notes on an infinite-feeling canvas (Framer Motion).
- **Admin Control**: Board creators can manage the board, toggle their identity, and reorganize notes.
- **Pro Tier**: Tiered pricing system with premium status indicators and custom dashboard badges.
- **Stripe Checkout**: Seamless payment integration with automated account-linking guards.
- **Optimistic UI**: Instant interactions for upvotes, edits, and note placement.

## 📡 System Architecture

The frontend is built for **High-Fidelity Interaction**:

1.  **Canvas Engine**: Powered by Framer Motion for smooth 60fps drag-and-drop performance.
2.  **Sync Engine**: A custom `useBoardSocket` hook that manages the lifecycle of the WebSocket connection and pushes updates to the local state.
3.  **Data Layer**: TanStack Query handles optimistic updates, ensuring the UI feels instant even before the server confirms the change.
4.  **Identity Layer**: Transparently handles "Ghost IDs" via local storage and custom headers.

## 🛠 Tech Stack

- **Framework**: [Next.js 16](https://nextjs.org/) (App Router)
- **Styling**: [TailwindCSS](https://tailwindcss.com/) + Custom Design System
- **Animation**: [Framer Motion](https://www.framer.com/motion/)
- **Icons**: [Lucide React](https://lucide.dev/)
- **State Management**: [TanStack Query](https://tanstack.com/query/latest)
- **Testing**: [Vitest](https://vitest.dev/), [Playwright](https://playwright.dev/), [React Testing Library](https://testing-library.com/docs/react-testing-library/intro/)

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn

### 🔐 Environment Variables

Create a `.env.local` file in the root directory:

```env
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
```

### Installation

1.  Clone the repository:

    ```bash
    git clone https://github.com/GreyyDaze/orbit-client.git
    cd orbit-client
    ```

2.  Install dependencies:

    ```bash
    npm install
    # or
    yarn install
    ```

3.  Run the development server:

    ```bash
    npm run dev
    ```

    Open [http://localhost:3000](http://localhost:3000) with your browser.

## 🗺 Project Structure

```text
├── src/
│   ├── app/            # Next.js Pages & Layouts
│   ├── components/     # Reusable UI & Board components
│   ├── hooks/          # Custom React hooks (Auth, Sockets)
│   ├── lib/            # API client and utility libraries
│   └── test/           # Global test setup and mocks
├── e2e/                # Playwright End-to-End tests
└── public/             # Static assets
```

## 🧪 Testing & Quality Assurance

Orbit uses a multi-layered testing strategy to ensure both UI responsiveness and real-time reliability.

### 1. Unit Testing (Vitest)

Fast, isolated tests for components and logic.

```bash
npm run test
```

### 2. End-to-End (E2E) Testing (Playwright)

Full-system simulation of user journeys and real-time collaboration.

```bash
# Run all E2E tests
npx playwright test

# Run specific collaboration test
npx playwright test e2e/collaboration.spec.ts
```

### Strategic Reflection: The "Zero-Mock" Philosophy

In the `orbit-client` repo, we employ a **Zero-Mock** strategy for critical real-time features:

- **The Problem with Mocks**: Mocking a WebSocket connection only proves the code _calls_ a function; it doesn't prove the message actually arrives at another user's screen.
- **Our Solution**: Our Playwright tests spin up **two independent browser contexts** to act as Two Separate Users. This forces the system to test the entire lifecycle of a collaborative action—from the database update on the server to the WebSocket broadcast and the final UI render in the second browser.
- **Outcome**: If the collaboration test passes, it is a mathematical guarantee that the "Magic of Sync" is working for your customers.
