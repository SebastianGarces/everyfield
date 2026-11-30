export interface WikiSource {
	version: string;
	manifestPath: string;
	payloadPath: string;
	manifestSha256: string;
	payloadSha256: string;
	articles: number;
	sections: number;
	systemTemplates: number;
}

const approvedSource = {
	version: "wiki-seed-86ad652f16fa",
	manifestPath: "docs/reference/wiki/manifest.json",
	payloadPath: "docs/reference/wiki/seed.json",
	manifestSha256: "eb0cb2a753addda564940878bb78a26ed5e17b9a101a31c9360781a4b36b4104",
	payloadSha256: "86ad652f16fa4123d534290a171d2cdb50a96947cdb892d409c2d66d4c81d745",
	articles: 145,
	sections: 21,
	systemTemplates: 7,
} as const satisfies WikiSource;

export const approvedWiki = {
	...approvedSource,
	target: "fresh-isolated-v3",
	discoveryPath: "docs/reference/discovery-foundations.json",
	playbookPath: "docs/reference/playbook.md",
	playbookSha256: "d365dd4992156e674f8e67601239fbf97c173074a3ca7e0bc8010aa725205e7a",
	provenanceRevision: "2107df58885c883960422ce7e60719f0adbac0e4",
	discoveryArticles: 6,
	documentTemplatesSeparate: 11,
	embeddingProfile: "local-deterministic-v1",
	embeddingDimensions: 8,
	chunker: "fixed-codepoints-1200-v1",
	rollbackReason: "Reviewed rollback of the approved Wiki snapshot",
} as const;
