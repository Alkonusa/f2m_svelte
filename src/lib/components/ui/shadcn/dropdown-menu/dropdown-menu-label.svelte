<script lang="ts">
	import type { Snippet } from "svelte";
	import { DropdownMenu as DropdownMenuPrimitive } from "bits-ui";
	import { cn } from "$lib/cn";

	let {
		class: className,
		ref = $bindable(null),
		children,
		...restProps
	}: DropdownMenuPrimitive.GroupHeadingProps & { class?: string; ref?: HTMLElement | null; children?: Snippet } = $props();
</script>

<DropdownMenuPrimitive.GroupHeading
	bind:ref
	data-slot="dropdown-menu-label"
	class={cn("px-2 py-1.5 text-xs font-medium text-slate-500", className)}
	{...restProps}
>
	{@render children?.()}
</DropdownMenuPrimitive.GroupHeading>
