import { Tick02Icon } from "@hugeicons/core-free-icons";
import { cn, Icon } from "../foundations";

export function OptionCheckMark({ checked }: { checked: boolean }) {
	return (
		<span
			aria-hidden="true"
			className={cn(
				"grid size-[18px] flex-none place-items-center rounded-check",
				checked ? "bg-ink text-on-ink" : "shadow-[inset_0_0_0_1.5px_var(--ef-text-3)]",
			)}
		>
			{checked ? <Icon icon={Tick02Icon} size={16} /> : null}
		</span>
	);
}
