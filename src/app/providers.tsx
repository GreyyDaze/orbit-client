'use client';

import { AuthProvider } from '@/providers/AuthProvider';
import {
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query';
import { useState } from 'react';


export default function Providers({ children }: { children: React.ReactNode }) {
  // We use useState to ensure the QueryClient is stable across re-renders
  // but unique per request on the server (if we were using SSR prefetching).
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            // Socket-First Strategy:
            // 1. Data is considered fresh "forever" (Infinity) because the socket updates it.
            staleTime: Infinity, 
            
            // 2. But if we lose connection and come back, safety check the data.
            refetchOnReconnect: true,
            refetchOnWindowFocus: false, // Don't annoy the user if they just click away
          },
        },
      })
  );

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        {children}
      </AuthProvider>
    </QueryClientProvider>
  );
}
