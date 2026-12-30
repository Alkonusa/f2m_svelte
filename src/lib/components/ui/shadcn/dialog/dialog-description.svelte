<script lang="ts">
	import type { Snippet } from "svelte";
	import { Dialog as DialogPrimitive } from "bits-ui";
	import { cn } from "$lib/cn";

	let {
		class: className,
		ref = $bindable(null),
		children,
		...restProps
	}: DialogPrimitive.DescriptionProps & { class?: string; ref?: HTMLElement | null; children?: Snippet } = $props();
</script>

<DialogPrimitive.Description
	bind:ref
	data-slot="dialog-description"
	class={cn("text-muted-foreground text-sm", className)}
	{...restProps}
>
	{@render children?.()}
</DialogPrimitive.Description>
