<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLButtonAttributes } from 'svelte/elements';
  import { Button } from './shadcn/button';
  import { cn } from '$lib/cn';

  type Props = Omit<HTMLButtonAttributes, 'children' | 'class' | 'onclick' | 'title'> & {
    variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'success';
    size?: 'sm' | 'md' | 'lg' | 'icon';
    loading?: boolean;
    onclick?: (e: MouseEvent) => void;
    children?: Snippet;
    class?: string;
    title?: string;
    ariaLabel?: string;
  };

  let { variant = 'primary', size = 'md', type = 'button', form, loading = false, disabled = false, onclick, children, class: cls = '', title, ariaLabel, ...rest }: Props = $props();

  const variants = {
    primary: { variant: 'default', class: '' },
    secondary: { variant: 'default', class: 'bg-slate-900 text-white hover:bg-slate-800' },
    outline: { variant: 'outline', class: '' },
    ghost: { variant: 'ghost', class: '' },
    danger: { variant: 'destructive', class: '' },
    success: { variant: 'default', class: 'bg-emerald-600 text-white hover:bg-emerald-700' },
  } as const;
  const sizes = { sm: 'sm', md: 'default', lg: 'lg', icon: 'icon' } as const;
  const mapped = $derived(variants[variant] ?? variants.primary);
</script>

<Button
  {...rest}
  variant={mapped.variant}
  size={sizes[size]}
  {type}
  {form}
  {title}
  aria-label={ariaLabel}
  aria-busy={loading || undefined}
  disabled={disabled || loading}
  {onclick}
  class={cn(mapped.class, cls)}
>
  {#if loading}<span class="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true"></span>{/if}
  {@render children?.()}
</Button>
