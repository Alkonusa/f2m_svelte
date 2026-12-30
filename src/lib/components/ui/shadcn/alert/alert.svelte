<script lang="ts" module>
	import { tv, type VariantProps } from "tailwind-variants";

	export const alertVariants = tv({
		base: "relative grid w-full grid-cols-[0_1fr] items-start gap-y-0.5 rounded-xl border px-4 py-3 text-sm has-[>svg]:grid-cols-[calc(var(--spacing)*4)_1fr] has-[>svg]:gap-x-3 [&>svg]:size-4 [&>svg]:translate-y-0.5 [&>svg]:text-current",
		variants: {
			variant: {
				default: "bg-card text-card-foreground border-slate-200",
				info: "border-sky-200 bg-sky-50 text-sky-800",
				success: "border-emerald-200 bg-emerald-50 text-emerald-800",
				warning: "border-amber-200 bg-amber-50 text-amber-800",
				destructive: "border-rose-200 bg-rose-50 text-rose-800",
			},
		},
		defaultVariants: { variant: "default" },
	});

	export type AlertVariant = VariantProps<typeof alertVariants>["variant"];
</script>

<script lang="ts">
	import type { Snippet } from "svelte";
	import type { HTMLAttributes } from "svelte/elements";
	import { cn } from "$lib/cn";

	let {
		class: className,
		variant = "default",
		children,
		...restProps
	}: HTMLAttributes<HTMLDivElement> & VariantProps<typeof alertVariants> & { class?: string; children?: Snippet } = $props();
</script>

<div
	data-slot="alert"
	role={variant === "destructive" || variant === "warning" ? "alert" : "status"}
	class={cn(alertVariants({ variant }), className)}
	{...restProps}
>
	{@render children?.()}
</div>
