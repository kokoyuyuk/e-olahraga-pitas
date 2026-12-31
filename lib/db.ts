import { neon } from '@neondatabase/serverless';

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL tidak ditemui dalam fail .env.local');
}

// Klien HTTP Neon: selamat untuk Next.js Server Components & API Routes
export const sql = neon(process.env.DATABASE_URL);