import type { LensTile } from "@everyfield/contracts/intelligence";
import type { IconSvgElement } from "@everyfield/ui/foundations";
import {
	Coins01Icon,
	Dumbbell01Icon,
	FavouriteIcon,
	HandPrayerIcon,
	Queue02Icon,
	UserGroupIcon,
	UserMultipleIcon,
	ViewIcon,
} from "@hugeicons/core-free-icons";

export const LENS_ICON: Record<LensTile["key"], IconSvgElement> = {
	vision: ViewIcon,
	ownership: UserMultipleIcon,
	critical_mass: UserGroupIcon,
	cohesion: Queue02Icon,
	prayer: HandPrayerIcon,
	generosity: Coins01Icon,
	leadership: FavouriteIcon,
	training: Dumbbell01Icon,
};
