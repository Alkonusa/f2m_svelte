import { toast as sonner } from 'svelte-sonner';

export type ToastTone = 'success' | 'danger' | 'warning' | 'info';

const TITLES: Record<ToastTone, string> = {
  success: 'Berhasil',
  danger: 'Terjadi kesalahan',
  warning: 'Perhatian',
  info: 'Informasi',
};

/**
 * Shim API lama di atas svelte-sonner.
 * Pemanggil tetap memakai `toast.success(pesan)` / `toast.error(pesan)` seperti sebelumnya.
 */
function push(tone: ToastTone, message: string, title?: string) {
  const heading = title ?? TITLES[tone];
  if (tone === 'danger') sonner.error(heading, { description: message });
  else if (tone === 'success') sonner.success(heading, { description: message });
  else if (tone === 'warning') sonner.warning(heading, { description: message });
  else sonner.info(heading, { description: message });
}

export const toast = {
  success: (m: string, title?: string) => push('success', m, title),
  error: (m: string, title?: string) => push('danger', m, title),
  danger: (m: string, title?: string) => push('danger', m, title),
  warning: (m: string, title?: string) => push('warning', m, title),
  info: (m: string, title?: string) => push('info', m, title),
};

export function notify(tone: ToastTone, message: string, title?: string) {
  push(tone, message, title);
}
