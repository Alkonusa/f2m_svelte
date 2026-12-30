import { Tooltip as TooltipPrimitive } from "bits-ui";
import TooltipContent from "./tooltip-content.svelte";
import TooltipProvider from "./tooltip-provider.svelte";

const Tooltip = TooltipPrimitive.Root;
const TooltipTrigger = TooltipPrimitive.Trigger;

export {
	Tooltip,
	TooltipContent,
	TooltipProvider,
	TooltipTrigger,
	//
	Tooltip as Root,
	TooltipContent as Content,
	TooltipProvider as Provider,
	TooltipTrigger as Trigger,
};
