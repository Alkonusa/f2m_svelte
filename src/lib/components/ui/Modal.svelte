<script lang="ts">
  import type { Snippet } from 'svelte';
  import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from './shadcn/dialog';
  import { cn } from '$lib/cn';

  let { open = $bindable(false), title, description, size = 'md', busy = false, onclose, children, footer }: {
    open?: boolean; title?: string; description?: string; size?: 'sm' | 'md' | 'lg' | 'xl'; busy?: boolean;
    onclose?: () => void; children?: Snippet; footer?: Snippet;
  } = $props();

  const sizes = { sm: 'sm:max-w-md', md: 'sm:max-w-xl', lg: 'sm:max-w-3xl', xl: 'sm:max-w-5xl' };

  function handleOpenChange(next: boolean) {
    if (!next && busy) return;
    open = next;
    if (!next) onclose?.();
  }
</script>

<Dialog {open} onOpenChange={handleOpenChange}>
  <DialogContent
    class={cn('gap-0 overflow-hidden p-0', sizes[size])}
    interactOutsideBehavior={busy ? 'ignore' : 'close'}
    onEscapeKeydown={(e) => { if (busy) e.preventDefault(); }}
    onOpenAutoFocus={(e) => {
      // Fokuskan input pertama di dalam dialog; bila tidak ada, biarkan Dialog mengelola fokus.
      const root = (e.currentTarget as HTMLElement | null)?.querySelector('dialog, [role="dialog"]') ?? (e.currentTarget as HTMLElement | null);
      if (root) {
        const target = root.querySelector<HTMLElement>('input:not([type=hidden]),select,textarea,button:not([data-close])') ?? root.querySelector<HTMLElement>('[data-close]') ?? root.querySelector<HTMLElement>('button');
        if (target) { e.preventDefault(); target.focus(); }
      }
    }}
  >
    <DialogHeader>
      <DialogTitle>{title}</DialogTitle>
      {#if description}<DialogDescription>{description}</DialogDescription>{/if}
    </DialogHeader>
    <div class="max-h-[70vh] overflow-y-auto px-5 py-4 text-sm text-slate-700">{@render children?.()}</div>
    {#if footer}<DialogFooter class="border-t border-slate-100 pt-4">{@render footer()}</DialogFooter>{/if}
  </DialogContent>
</Dialog>
