# Frontend Architecture 🎨

Orbit Client is a high-performance interactive canvas built to feel like a native desktop application.

## 1. Architecture Overview & Core Pillars

- **Physicality**: Every interaction (drag, snap, edit) is handled via **Framer Motion** for sub-millisecond visual feedback.
- **Optimistic Reconciliation**: The UI snaps into place before the server responds. If a network failure occurs, the state "rewinds" to the last known-good position.
- **Zero-Mock Sync**: Real-time updates from other users are merged directly into the local state without triggering full-page reloads.

---

## 2. User Interaction Model

```mermaid
graph LR
    User([User Action]) -->|Drag/Type| UI[Note Component]
    UI -->|onMutate| Cache[React Query Cache]
    Cache -->|Optimistic Update| UI
    UI -->|PATCH| API[Backend API]
    API -->|Confirmation| Cache
    AllClients[WebSocket Listener] -->|Event| Cache
```

---

## 3. Component Architecture

### 3.1 `BoardPageClient (The Parent)`

Manages the global state of the board, including the WebSocket listener and the initial data fetch.

### 3.2 `BoardCanvas (The Surface)`

- **Infinite Space**: Uses a CSS grid background combined with Framer Motion `pan` event handlers.
- **Coordinate System**: Translates mouse world coordinates into canvas-local coordinates relative to the center origin $(0,0)$.

### 3.3 `Note (The Individual Atom)`

- **Self-Correcting Position**: Each note subscribes to its own position via `MotionValues`.
- **Drag Propagation**: Implements strict `e.stopPropagation()` logic to prevent note dragging from moving the underlying canvas.
- **Edit Mode**: Smoothly transitions from a static `div` to a `textarea` while maintaining its bounding box.

---

## 4. State & Sync Engine (`useBoardSocket.ts`)

The WebSocket logic is decoupled from the UI components. It acts as a **Global Dispatcher**:

1.  Connects to the room: `ws://api.orbit.com/ws/board/{id}/`.
2.  On Message: Identifies the event type (`note_moved`, `note_updated`, `upvote_added`).
3.  On Match: directly updates the **TanStack Query Cache** for the specific board.
4.  Effect: All notes currently rendered on the screen react to the new data via standard React reactivity.

---

## 5. UX & Performance Reflections

### The Choice of Framer Motion

We avoided raw CSS transitions because they are not "interruptible." Framer Motion's `useMotionValue` allows us to smoothly "catch" a note that is being moved by a WebSocket update while the local user is also trying to drag it, preventing "jitter."

### Coordinate Stability

Coordinates are stored as large floats in the database. On the frontend, we use `initialX` and `initialY` props but maintain the "Live" position in `MotionValues`. This separation prevents the "Cursor Jump" bug commonly found in real-time collaborative editors.
