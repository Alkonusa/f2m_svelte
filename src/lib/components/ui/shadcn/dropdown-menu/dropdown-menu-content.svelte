<script lang="ts">
	import type { Snippet } from "svelte";
	import { DropdownMenu as DropdownMenuPrimitive } from "bits-ui";
	import { cn } from "$lib/cn";

	let {
		class: className,
		sideOffset = 4,
		side = "bottom",
		align = "start",
		portalProps,
		children,
		...restProps
	}: DropdownMenuPrimitive.ContentProps & {
		class?: string;
		portalProps?: DropdownMenuPrimitive.PortalProps;
		children?: Snippet;
	} = $props();
</script>

<DropdownMenuPrimitive.Portal {...portalProps}>
	<DropdownMenuPrimitive.Content
		data-slot="dropdown-menu-content"
		{sideOffset}
		{side}
		{align}
		class={cn(
			"bg-popover text-popover-foreground data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 z-50 max-h-(--bits-dropdown-menu-content-available-height) min-w-[8rem] origin-(--bits-dropdown-menu-content-transform-origin) overflow-x-hidden overflow-y-auto rounded-md border p-1 shadow-md",
			className
		)}
		{...restProps}
	>
		{@render children?.()}
	</DropdownMenuPrimitive.Content>
</DropdownMenuPrimitive.Portal>
