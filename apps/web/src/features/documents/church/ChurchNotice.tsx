import type { ReactNode } from "react";

export function ChurchNotice({ children }: { children: ReactNode }) {
	return (
		<p
			role="status"
			className="mb-4 rounded-card bg-surface-raised px-4 py-3 text-md text-text-2 shadow-[0_0_0_1px_var(--ef-line)]"
		>
			{children}
		</p>
	);
}
