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
	data-slot="dialog-footer"
	class={cn("flex flex-col-reverse gap-2 px-5 pb-5 sm:flex-row sm:justify-end", className)}
	{...restProps}
>
	{@render children?.()}
</div>
