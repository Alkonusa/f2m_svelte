<script lang="ts">
	import type { Snippet } from "svelte";
	import type { HTMLAttributes } from "svelte/elements";
	import { cn } from "$lib/cn";

	let { class: className, children, ...restProps }: HTMLAttributes<HTMLDivElement> & { class?: string; children?: Snippet } = $props();
</script>

<div data-slot="skeleton" class={cn("bg-accent animate-pulse rounded-md", className)} {...restProps}>
	{@render children?.()}
</div>
