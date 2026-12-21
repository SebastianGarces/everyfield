const settings = ["DATABASE_URL", "DATABASE_URL_UNPOOLED", "IDENTITY_DATABASE_URL", "IDENTITY_AUTH_DATABASE_URL"];
type Environment = Record<string, string | undefined>;

export function assertLocalSettings(env: Environment = process.env) {
	for (const key of settings) {
		const value = env[key];
		if (value === undefined) continue;
		const url = URL.parse(value);
		if (
			!url ||
			!["postgres:", "postgresql:"].includes(url.protocol) ||
			!["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) ||
			Array.from(url.searchParams.keys()).some((name) => !["options", "sslmode", "application_name"].includes(name))
		)
			throw Error(`Refused ${key}. Tests require local Postgres.`);
	}
}

export function disposableUrl(env: Environment = process.env): URL {
	assertLocalSettings(env);
	const source = env.DATABASE_URL_UNPOOLED ?? env.DATABASE_URL;
	if (
		!source ||
		env.EVERYFIELD_DISPOSABLE_DATABASE !== "1" ||
		env.NODE_ENV === "production" ||
		new URL(source).pathname !== "/everyfield_ci"
	)
		throw Error("Tests require a disposable local everyfield_ci database. Use bin/dev pg run.");
	return new URL(source);
}

if (import.meta.main) {
	if (process.argv[2] === "--service") disposableUrl();
	else assertLocalSettings();
}
