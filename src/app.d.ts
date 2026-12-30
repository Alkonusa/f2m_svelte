import type { AuthUser } from '$lib/server/auth/authenticate';

declare global {
  namespace App {
    interface Locals { user: AuthUser | null; }
    interface PageData { user: AuthUser | null; }
    interface Error { code?: string; }
  }
}
export {};
