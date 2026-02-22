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

## 🛠 Tech Stack

- **Framework**: [Next.js 14](https://nextjs.org/) (App Router)
- **Styling**: [TailwindCSS](https://tailwindcss.com/) + Custom Design System
- **Animation**: [Framer Motion](https://www.framer.com/motion/)
- **Icons**: [Lucide React](https://lucide.dev/)
- **State Management**: [TanStack Query](https://tanstack.com/query/latest)

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn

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

3.  Configure environment:
    Create a `.env.local` file:

    ```env
    NEXT_PUBLIC_API_URL=http://localhost:8000
    ```

4.  Run the development server:

    ```bash
    npm run dev
    ```

    Open [http://localhost:3000](http://localhost:3000) with your browser.

## 🤝 Contributing

This project is the frontend client component. Ensure the `orbit-server` is running for full functionality.
