<script lang="ts">
	import type { Snippet } from "svelte";
	import type { HTMLAttributes } from "svelte/elements";
	import { cn } from "$lib/cn";

	let { class: className, children, ...restProps }: HTMLAttributes<HTMLDivElement> & { class?: string; children?: Snippet } = $props();
</script>

<div data-slot="sheet-header" class={cn("flex flex-col gap-1.5 p-4", className)} {...restProps}>
	{@render children?.()}
</div>
