<script lang="ts">
	import type { Snippet } from "svelte";
	import { Dialog as DialogPrimitive } from "bits-ui";
	import { cn } from "$lib/cn";

	let {
		class: className,
		ref = $bindable(null),
		children,
		...restProps
	}: DialogPrimitive.TitleProps & { class?: string; ref?: HTMLElement | null; children?: Snippet } = $props();
</script>

<DialogPrimitive.Title
	bind:ref
	data-slot="dialog-title"
	class={cn("text-base leading-none font-semibold tracking-tight text-slate-900", className)}
	{...restProps}
>
	{@render children?.()}
</DialogPrimitive.Title>
