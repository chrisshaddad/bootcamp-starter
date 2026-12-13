import { notFound } from 'next/navigation';
import { StorageDemo } from './storage-demo';

// Local only: `next build` runs with NODE_ENV=production, so production builds
// answer 404 here, and the API hides /files the same way
export default function DevStoragePage() {
  if (process.env.NODE_ENV !== 'development') {
    notFound();
  }

  return <StorageDemo />;
}
