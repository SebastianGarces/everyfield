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
	version: "wiki-seed-2ffb424d6dc4",
	manifestPath: "docs/reference/wiki/manifest.json",
	payloadPath: "docs/reference/wiki/seed.json",
	manifestSha256: "dc8c037c6e646afefc36f1e458e0bb4b50b19df2f9b19dd50e97c7cb7536e7cc",
	payloadSha256: "2ffb424d6dc482b1997de030366eefb4a1a55feef9cf4c4da0644e3a66449374",
	articles: 146,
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
