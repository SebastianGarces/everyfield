import { closeDatabase, createDatabase } from "../../packages/db/src/client.ts";
import { installGeographyRelease } from "../../packages/domain/src/organizations/geography.ts";

const db = createDatabase({ connectionString: process.env.DATABASE_URL!, max: 1 });
try {
	await installGeographyRelease(db);
	console.log("geography release installed");
} finally {
	await closeDatabase(db);
}
