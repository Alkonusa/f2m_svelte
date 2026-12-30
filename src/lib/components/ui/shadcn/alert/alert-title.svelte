<script lang="ts">
	import type { Snippet } from "svelte";
	import type { HTMLAttributes } from "svelte/elements";
	import { cn } from "$lib/cn";

	let {
		class: className,
		children,
		...restProps
	}: HTMLAttributes<HTMLDivElement> & { class?: string; children?: Snippet } = $props();
</script>

<div
	data-slot="alert-title"
	class={cn("col-start-2 line-clamp-1 min-h-4 font-semibold tracking-tight", className)}
	{...restProps}
>
	{@render children?.()}
</div>
