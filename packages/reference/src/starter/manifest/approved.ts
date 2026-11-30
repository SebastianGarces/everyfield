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
	version: "wiki-seed-49ee2d1e8c12",
	manifestPath: "docs/reference/wiki/manifest.json",
	payloadPath: "docs/reference/wiki/seed.json",
	manifestSha256: "fbc373097bbb562ea61e235efc0e63f5286c66b96e3185eb40f78952b6ef5e08",
	payloadSha256: "49ee2d1e8c12c25f4a8528bc4d593721704bb8770be57bc7af4fbca4e3256945",
	articles: 142,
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
