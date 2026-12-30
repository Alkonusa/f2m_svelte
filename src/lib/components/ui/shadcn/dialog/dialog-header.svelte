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

<div data-slot="dialog-header" class={cn("flex flex-col gap-1.5 px-5 pt-5 pr-10 text-left", className)} {...restProps}>
	{@render children?.()}
</div>
