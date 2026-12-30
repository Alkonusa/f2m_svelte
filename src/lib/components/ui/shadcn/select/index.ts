import { Select as SelectPrimitive } from "bits-ui";
import SelectContent from "./select-content.svelte";
import SelectGroup from "./select-group.svelte";
import SelectItem from "./select-item.svelte";
import SelectLabel from "./select-label.svelte";
import SelectTrigger from "./select-trigger.svelte";

const Select = SelectPrimitive.Root;
const SelectValue = SelectPrimitive.Value;

export {
	Select,
	SelectContent,
	SelectGroup,
	SelectItem,
	SelectLabel,
	SelectTrigger,
	SelectValue,
	//
	Select as Root,
	SelectContent as Content,
	SelectGroup as Group,
	SelectItem as Item,
	SelectLabel as Label,
	SelectTrigger as Trigger,
	SelectValue as Value,
};
