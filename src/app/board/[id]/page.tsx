"use client";

import dynamic from 'next/dynamic';

const BoardPageClient = dynamic(() => import('./BoardPageClient'), {
  ssr: false,
});

export default BoardPageClient;
