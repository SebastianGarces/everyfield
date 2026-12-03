const SECTION_NAMES: Readonly<Record<string, string>> = {
	"292d1543-a708-4b0e-91da-df0e2bcd66a8": "Administrative",
	"c28e2f03-1c8f-43a8-b477-35fb493a8bfb": "Financial",
	"490f9033-67a0-4372-94b1-2af78e0d7f07": "Legal",
	"c09f67b8-3785-431a-9692-d2add29f0b42": "Purchasing",
	"3cac54b0-badf-4116-9c42-05b26fd53f70": "Technology",
	"045c6115-69aa-4ba0-b73d-2c045cee60b6": "Core Group",
	"705afae2-8d58-47aa-8d55-d38df0326d99": "Building Your Core Group",
	"57a7b28b-008a-4130-9211-aadeb864a866": "Commitment",
	"2eff8733-f8cb-431f-8591-51b10aac3a61": "Follow Up",
	"5a5a02cf-6afe-4371-8f16-f3e3f8c3e325": "Vision Meetings",
	"efe72f25-e1e2-45ac-8097-fa5063fd31f1": "Discovery",
	"6f0b669a-4b7b-4113-aacd-9264a893c039": "Frameworks",
	"b999c691-ab50-438e-b60d-aaf1daedc640": "Getting Started",
	"85569b95-4e93-43fd-b77a-4733e168a583": "Launch Sunday",
	"4ece2273-e203-4365-9c64-c48cffd0efe9": "Launch Team",
	"cb851b2d-7d7a-40af-a5fd-28a5fd1413af": "Launch Date",
	"c01b6f3b-48df-4004-a7f6-a24a43d8878e": "Leadership",
	"5d422b91-8d46-4af6-b4bb-1a403f8ca3d8": "Project Management",
	"43341380-9e28-4684-8ef4-3e59a149aded": "Post Launch",
	"ad384ca4-56a8-46ba-a4ae-df5f6bb20842": "Pre Launch",
	"bea521c3-8481-4021-82e7-152042213a7f": "Training",
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function wikiSectionName(key: string): string | null {
	const known = SECTION_NAMES[key];
	if (known) return known;
	if (!key || UUID.test(key)) return null;
	return key
		.split("/")
		.map((part) =>
			part
				.replace(/[-_]+/g, " ")
				.trim()
				.replace(/^\w/, (first) => first.toUpperCase()),
		)
		.join(" · ");
}
