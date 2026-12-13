import {
	pgTable,
	text,
	uuid,
	integer,
	boolean,
	jsonb,
	inet,
	timestamp,
	date,
	time,
	numeric,
	customType,
	primaryKey,
	unique,
	foreignKey,
	index,
	uniqueIndex,
	check,
	type PgTableExtraConfigValue,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
const int64 = customType<{ data: string; driverData: string }>({ dataType: () => "bigint" });
const vector = customType<{ data: string; driverData: string }>({ dataType: () => "vector" });
const tsvector = customType<{ data: string; driverData: string }>({ dataType: () => "tsvector" });
const canonicalZones7 = sql`ARRAY['Africa/Abidjan'::text, 'Africa/Accra'::text, 'Africa/Addis_Ababa'::text, 'Africa/Algiers'::text, 'Africa/Asmera'::text, 'Africa/Bamako'::text, 'Africa/Bangui'::text, 'Africa/Banjul'::text, 'Africa/Bissau'::text, 'Africa/Blantyre'::text, 'Africa/Brazzaville'::text, 'Africa/Bujumbura'::text, 'Africa/Cairo'::text, 'Africa/Casablanca'::text, 'Africa/Ceuta'::text, 'Africa/Conakry'::text, 'Africa/Dakar'::text, 'Africa/Dar_es_Salaam'::text, 'Africa/Djibouti'::text, 'Africa/Douala'::text, 'Africa/El_Aaiun'::text, 'Africa/Freetown'::text, 'Africa/Gaborone'::text, 'Africa/Harare'::text, 'Africa/Johannesburg'::text, 'Africa/Juba'::text, 'Africa/Kampala'::text, 'Africa/Khartoum'::text, 'Africa/Kigali'::text, 'Africa/Kinshasa'::text, 'Africa/Lagos'::text, 'Africa/Libreville'::text, 'Africa/Lome'::text, 'Africa/Luanda'::text, 'Africa/Lubumbashi'::text, 'Africa/Lusaka'::text, 'Africa/Malabo'::text, 'Africa/Maputo'::text, 'Africa/Maseru'::text, 'Africa/Mbabane'::text, 'Africa/Mogadishu'::text, 'Africa/Monrovia'::text, 'Africa/Nairobi'::text, 'Africa/Ndjamena'::text, 'Africa/Niamey'::text, 'Africa/Nouakchott'::text, 'Africa/Ouagadougou'::text, 'Africa/Porto-Novo'::text, 'Africa/Sao_Tome'::text, 'Africa/Tripoli'::text, 'Africa/Tunis'::text, 'Africa/Windhoek'::text, 'America/Adak'::text, 'America/Anchorage'::text, 'America/Anguilla'::text, 'America/Antigua'::text, 'America/Araguaina'::text, 'America/Argentina/La_Rioja'::text, 'America/Argentina/Rio_Gallegos'::text, 'America/Argentina/Salta'::text, 'America/Argentina/San_Juan'::text, 'America/Argentina/San_Luis'::text, 'America/Argentina/Tucuman'::text, 'America/Argentina/Ushuaia'::text, 'America/Aruba'::text, 'America/Asuncion'::text, 'America/Bahia'::text, 'America/Bahia_Banderas'::text, 'America/Barbados'::text, 'America/Belem'::text, 'America/Belize'::text, 'America/Blanc-Sablon'::text, 'America/Boa_Vista'::text, 'America/Bogota'::text, 'America/Boise'::text, 'America/Buenos_Aires'::text, 'America/Cambridge_Bay'::text, 'America/Campo_Grande'::text, 'America/Cancun'::text, 'America/Caracas'::text, 'America/Catamarca'::text, 'America/Cayenne'::text, 'America/Cayman'::text, 'America/Chicago'::text, 'America/Chihuahua'::text, 'America/Ciudad_Juarez'::text, 'America/Coral_Harbour'::text, 'America/Cordoba'::text, 'America/Costa_Rica'::text, 'America/Coyhaique'::text, 'America/Creston'::text, 'America/Cuiaba'::text, 'America/Curacao'::text, 'America/Danmarkshavn'::text, 'America/Dawson'::text, 'America/Dawson_Creek'::text, 'America/Denver'::text, 'America/Detroit'::text, 'America/Dominica'::text, 'America/Edmonton'::text, 'America/Eirunepe'::text, 'America/El_Salvador'::text, 'America/Fort_Nelson'::text, 'America/Fortaleza'::text, 'America/Glace_Bay'::text, 'America/Godthab'::text, 'America/Goose_Bay'::text, 'America/Grand_Turk'::text, 'America/Grenada'::text, 'America/Guadeloupe'::text, 'America/Guatemala'::text, 'America/Guayaquil'::text, 'America/Guyana'::text, 'America/Halifax'::text, 'America/Havana'::text, 'America/Hermosillo'::text, 'America/Indiana/Knox'::text, 'America/Indiana/Marengo'::text, 'America/Indiana/Petersburg'::text, 'America/Indiana/Tell_City'::text, 'America/Indiana/Vevay'::text, 'America/Indiana/Vincennes'::text, 'America/Indiana/Winamac'::text, 'America/Indianapolis'::text, 'America/Inuvik'::text, 'America/Iqaluit'::text, 'America/Jamaica'::text, 'America/Jujuy'::text, 'America/Juneau'::text, 'America/Kentucky/Monticello'::text, 'America/Kralendijk'::text, 'America/La_Paz'::text, 'America/Lima'::text, 'America/Los_Angeles'::text, 'America/Louisville'::text, 'America/Lower_Princes'::text, 'America/Maceio'::text, 'America/Managua'::text, 'America/Manaus'::text, 'America/Marigot'::text, 'America/Martinique'::text, 'America/Matamoros'::text, 'America/Mazatlan'::text, 'America/Mendoza'::text, 'America/Menominee'::text, 'America/Merida'::text, 'America/Metlakatla'::text, 'America/Mexico_City'::text, 'America/Miquelon'::text, 'America/Moncton'::text, 'America/Monterrey'::text, 'America/Montevideo'::text, 'America/Montserrat'::text, 'America/Nassau'::text, 'America/New_York'::text, 'America/Nome'::text, 'America/Noronha'::text, 'America/North_Dakota/Beulah'::text, 'America/North_Dakota/Center'::text, 'America/North_Dakota/New_Salem'::text, 'America/Ojinaga'::text, 'America/Panama'::text, 'America/Paramaribo'::text, 'America/Phoenix'::text, 'America/Port-au-Prince'::text, 'America/Port_of_Spain'::text, 'America/Porto_Velho'::text, 'America/Puerto_Rico'::text, 'America/Punta_Arenas'::text, 'America/Rankin_Inlet'::text, 'America/Recife'::text, 'America/Regina'::text, 'America/Resolute'::text, 'America/Rio_Branco'::text, 'America/Santarem'::text, 'America/Santiago'::text, 'America/Santo_Domingo'::text, 'America/Sao_Paulo'::text, 'America/Scoresbysund'::text, 'America/Sitka'::text, 'America/St_Barthelemy'::text, 'America/St_Johns'::text, 'America/St_Kitts'::text, 'America/St_Lucia'::text, 'America/St_Thomas'::text, 'America/St_Vincent'::text, 'America/Swift_Current'::text, 'America/Tegucigalpa'::text, 'America/Thule'::text, 'America/Tijuana'::text, 'America/Toronto'::text, 'America/Tortola'::text, 'America/Vancouver'::text, 'America/Whitehorse'::text, 'America/Winnipeg'::text, 'America/Yakutat'::text, 'Antarctica/Casey'::text, 'Antarctica/Davis'::text, 'Antarctica/DumontDUrville'::text, 'Antarctica/Macquarie'::text, 'Antarctica/Mawson'::text, 'Antarctica/McMurdo'::text, 'Antarctica/Palmer'::text, 'Antarctica/Rothera'::text, 'Antarctica/Syowa'::text, 'Antarctica/Troll'::text, 'Antarctica/Vostok'::text, 'Arctic/Longyearbyen'::text, 'Asia/Aden'::text, 'Asia/Almaty'::text, 'Asia/Amman'::text, 'Asia/Anadyr'::text, 'Asia/Aqtau'::text, 'Asia/Aqtobe'::text, 'Asia/Ashgabat'::text, 'Asia/Atyrau'::text, 'Asia/Baghdad'::text, 'Asia/Bahrain'::text, 'Asia/Baku'::text, 'Asia/Bangkok'::text, 'Asia/Barnaul'::text, 'Asia/Beirut'::text, 'Asia/Bishkek'::text, 'Asia/Brunei'::text, 'Asia/Calcutta'::text, 'Asia/Chita'::text, 'Asia/Colombo'::text, 'Asia/Damascus'::text, 'Asia/Dhaka'::text, 'Asia/Dili'::text, 'Asia/Dubai'::text, 'Asia/Dushanbe'::text, 'Asia/Famagusta'::text, 'Asia/Gaza'::text, 'Asia/Hebron'::text, 'Asia/Hong_Kong'::text, 'Asia/Hovd'::text, 'Asia/Irkutsk'::text, 'Asia/Jakarta'::text, 'Asia/Jayapura'::text, 'Asia/Jerusalem'::text, 'Asia/Kabul'::text, 'Asia/Kamchatka'::text, 'Asia/Karachi'::text, 'Asia/Katmandu'::text, 'Asia/Khandyga'::text, 'Asia/Krasnoyarsk'::text, 'Asia/Kuala_Lumpur'::text, 'Asia/Kuching'::text, 'Asia/Kuwait'::text, 'Asia/Macau'::text, 'Asia/Magadan'::text, 'Asia/Makassar'::text, 'Asia/Manila'::text, 'Asia/Muscat'::text, 'Asia/Nicosia'::text, 'Asia/Novokuznetsk'::text, 'Asia/Novosibirsk'::text, 'Asia/Omsk'::text, 'Asia/Oral'::text, 'Asia/Phnom_Penh'::text, 'Asia/Pontianak'::text, 'Asia/Pyongyang'::text, 'Asia/Qatar'::text, 'Asia/Qostanay'::text, 'Asia/Qyzylorda'::text, 'Asia/Rangoon'::text, 'Asia/Riyadh'::text, 'Asia/Saigon'::text, 'Asia/Sakhalin'::text, 'Asia/Samarkand'::text, 'Asia/Seoul'::text, 'Asia/Shanghai'::text, 'Asia/Singapore'::text, 'Asia/Srednekolymsk'::text, 'Asia/Taipei'::text, 'Asia/Tashkent'::text, 'Asia/Tbilisi'::text, 'Asia/Tehran'::text, 'Asia/Thimphu'::text, 'Asia/Tokyo'::text, 'Asia/Tomsk'::text, 'Asia/Ulaanbaatar'::text, 'Asia/Urumqi'::text, 'Asia/Ust-Nera'::text, 'Asia/Vientiane'::text, 'Asia/Vladivostok'::text, 'Asia/Yakutsk'::text, 'Asia/Yekaterinburg'::text, 'Asia/Yerevan'::text, 'Atlantic/Azores'::text, 'Atlantic/Bermuda'::text, 'Atlantic/Canary'::text, 'Atlantic/Cape_Verde'::text, 'Atlantic/Faeroe'::text, 'Atlantic/Madeira'::text, 'Atlantic/Reykjavik'::text, 'Atlantic/South_Georgia'::text, 'Atlantic/St_Helena'::text, 'Atlantic/Stanley'::text, 'Australia/Adelaide'::text, 'Australia/Brisbane'::text, 'Australia/Broken_Hill'::text, 'Australia/Darwin'::text, 'Australia/Eucla'::text, 'Australia/Hobart'::text, 'Australia/Lindeman'::text, 'Australia/Lord_Howe'::text, 'Australia/Melbourne'::text, 'Australia/Perth'::text, 'Australia/Sydney'::text, 'Europe/Amsterdam'::text, 'Europe/Andorra'::text, 'Europe/Astrakhan'::text, 'Europe/Athens'::text, 'Europe/Belgrade'::text, 'Europe/Berlin'::text, 'Europe/Bratislava'::text, 'Europe/Brussels'::text, 'Europe/Bucharest'::text, 'Europe/Budapest'::text, 'Europe/Busingen'::text, 'Europe/Chisinau'::text, 'Europe/Copenhagen'::text, 'Europe/Dublin'::text, 'Europe/Gibraltar'::text, 'Europe/Guernsey'::text, 'Europe/Helsinki'::text, 'Europe/Isle_of_Man'::text, 'Europe/Istanbul'::text, 'Europe/Jersey'::text, 'Europe/Kaliningrad'::text, 'Europe/Kiev'::text, 'Europe/Kirov'::text, 'Europe/Lisbon'::text, 'Europe/Ljubljana'::text, 'Europe/London'::text, 'Europe/Luxembourg'::text, 'Europe/Madrid'::text, 'Europe/Malta'::text, 'Europe/Mariehamn'::text, 'Europe/Minsk'::text, 'Europe/Monaco'::text, 'Europe/Moscow'::text, 'Europe/Oslo'::text, 'Europe/Paris'::text, 'Europe/Podgorica'::text, 'Europe/Prague'::text, 'Europe/Riga'::text, 'Europe/Rome'::text, 'Europe/Samara'::text, 'Europe/San_Marino'::text, 'Europe/Sarajevo'::text, 'Europe/Saratov'::text, 'Europe/Simferopol'::text, 'Europe/Skopje'::text, 'Europe/Sofia'::text, 'Europe/Stockholm'::text, 'Europe/Tallinn'::text, 'Europe/Tirane'::text, 'Europe/Ulyanovsk'::text, 'Europe/Vaduz'::text, 'Europe/Vatican'::text, 'Europe/Vienna'::text, 'Europe/Vilnius'::text, 'Europe/Volgograd'::text, 'Europe/Warsaw'::text, 'Europe/Zagreb'::text, 'Europe/Zurich'::text, 'Indian/Antananarivo'::text, 'Indian/Chagos'::text, 'Indian/Christmas'::text, 'Indian/Cocos'::text, 'Indian/Comoro'::text, 'Indian/Kerguelen'::text, 'Indian/Mahe'::text, 'Indian/Maldives'::text, 'Indian/Mauritius'::text, 'Indian/Mayotte'::text, 'Indian/Reunion'::text, 'Pacific/Apia'::text, 'Pacific/Auckland'::text, 'Pacific/Bougainville'::text, 'Pacific/Chatham'::text, 'Pacific/Easter'::text, 'Pacific/Efate'::text, 'Pacific/Enderbury'::text, 'Pacific/Fakaofo'::text, 'Pacific/Fiji'::text, 'Pacific/Funafuti'::text, 'Pacific/Galapagos'::text, 'Pacific/Gambier'::text, 'Pacific/Guadalcanal'::text, 'Pacific/Guam'::text, 'Pacific/Honolulu'::text, 'Pacific/Kiritimati'::text, 'Pacific/Kosrae'::text, 'Pacific/Kwajalein'::text, 'Pacific/Majuro'::text, 'Pacific/Marquesas'::text, 'Pacific/Midway'::text, 'Pacific/Nauru'::text, 'Pacific/Niue'::text, 'Pacific/Norfolk'::text, 'Pacific/Noumea'::text, 'Pacific/Pago_Pago'::text, 'Pacific/Palau'::text, 'Pacific/Pitcairn'::text, 'Pacific/Ponape'::text, 'Pacific/Port_Moresby'::text, 'Pacific/Rarotonga'::text, 'Pacific/Saipan'::text, 'Pacific/Tahiti'::text, 'Pacific/Tarawa'::text, 'Pacific/Tongatapu'::text, 'Pacific/Truk'::text, 'Pacific/Wake'::text, 'Pacific/Wallis'::text, 'UTC'::text]`;
export const account = pgTable(
	"account",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		auth_user_id: uuid("auth_user_id").notNull(),
		registration_state: text("registration_state", { enum: ["pending_domain", "active"] }).notNull(),
		registration_kind: text("registration_kind", {
			enum: ["planter", "sending_church", "network", "discovery"],
		}).notNull(),
		registration_digest: text("registration_digest"),
		personal_timezone: text("personal_timezone"),
		avatar_object_id: uuid("avatar_object_id"),
		revision: int64("revision")
			.notNull()
			.default(sql`1`),
		personal_timezone_revision: int64("personal_timezone_revision")
			.notNull()
			.default(sql`1`),
		registration_organization_name: text("registration_organization_name"),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({ name: "account_fk_0", columns: [table.auth_user_id], foreignColumns: [auth_user.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "account_fk_1",
			columns: [table.avatar_object_id, table.id],
			foreignColumns: [file_object.id, file_object.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "account_fk_2", columns: [table.id], foreignColumns: [tenant.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "account_fk_3", columns: [table.id], foreignColumns: [record.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "account_pkey", columns: [table.id] }),
		unique("account_uq_0").on(table.auth_user_id),
		check("account_ck_0", sql`(revision >= 1)`),
		check("account_ck_1", sql`(registration_state = ANY (ARRAY['pending_domain'::text, 'active'::text]))`),
		check(
			"account_ck_2",
			sql`(registration_kind = ANY (ARRAY['planter'::text, 'sending_church'::text, 'network'::text, 'discovery'::text]))`,
		),
		check("account_ck_3", sql`(id <> '00000000-0000-0000-0000-000000000000'::uuid)`),
		check("account_personal_timezone_iana", sql`(personal_timezone = ANY (${canonicalZones7}))`),
		check(
			"account_registration_organization_name",
			sql`((registration_organization_name IS NULL) OR ((registration_kind = ANY (ARRAY['sending_church'::text, 'network'::text])) AND (length(btrim(registration_organization_name)) > 0) AND (length(registration_organization_name) <= 200)))`,
		),
		index("account_ref_1").using("btree", table.avatar_object_id.asc().nullsLast(), table.id.asc().nullsLast()),
	],
);
export const admission_attempt = pgTable(
	"admission_attempt",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		kind: text("kind", {
			enum: [
				"login",
				"password_change",
				"registration",
				"reset",
				"email_change",
				"seat_invite",
				"relationship_invite",
				"invitation_code",
			],
		}).notNull(),
		identifier_hash: text("identifier_hash"),
		trusted_ip_hash: text("trusted_ip_hash"),
		workspace_key: text("workspace_key"),
		reserved_at: timestamp("reserved_at", { withTimezone: true, mode: "date" }).notNull(),
		state: text("state", { enum: ["reserved", "failed", "counted", "cleared"] }).notNull(),
		expires_at: timestamp("expires_at", { withTimezone: true, mode: "date" }).notNull(),
	},
	(table): PgTableExtraConfigValue[] => [
		primaryKey({ name: "admission_attempt_pkey", columns: [table.id] }),
		check(
			"admission_attempt_ck_0",
			sql`(kind = ANY (ARRAY['login'::text, 'password_change'::text, 'registration'::text, 'reset'::text, 'email_change'::text, 'seat_invite'::text, 'relationship_invite'::text, 'invitation_code'::text]))`,
		),
		check(
			"admission_attempt_ck_1",
			sql`(state = ANY (ARRAY['reserved'::text, 'failed'::text, 'counted'::text, 'cleared'::text]))`,
		),
		check("admission_attempt_ck_2", sql`(num_nonnulls(identifier_hash, trusted_ip_hash, workspace_key) >= 1)`),
		check("admission_attempt_ck_3", sql`(expires_at > reserved_at)`),
	],
);
export const affiliation = pgTable(
	"affiliation",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		plant_id: uuid("plant_id"),
		account_id: uuid("account_id"),
		sending_church_id: uuid("sending_church_id"),
		organization_id: uuid("organization_id").notNull(),
		accepted_at: timestamp("accepted_at", { withTimezone: true, mode: "date" }).notNull(),
		ended_at: timestamp("ended_at", { withTimezone: true, mode: "date" }),
		invitation_id: uuid("invitation_id"),
		recognition_operation_id: uuid("recognition_operation_id"),
		share_people: boolean("share_people").notNull(),
		share_meetings: boolean("share_meetings").notNull(),
		share_tasks: boolean("share_tasks").notNull(),
		share_ministry_teams: boolean("share_ministry_teams").notNull(),
		share_wiki: boolean("share_wiki").notNull(),
		share_activity: boolean("share_activity").notNull(),
		shared_findings: boolean("shared_findings").notNull(),
		revision: int64("revision")
			.notNull()
			.default(sql`1`),
		consent_revision: int64("consent_revision")
			.notNull()
			.default(sql`1`),
		share_foundations: boolean("share_foundations")
			.notNull()
			.default(sql`false`),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({ name: "affiliation_fk_0", columns: [table.plant_id], foreignColumns: [plant.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "affiliation_fk_1", columns: [table.account_id], foreignColumns: [account.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "affiliation_fk_2", columns: [table.sending_church_id], foreignColumns: [organization.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "affiliation_fk_3", columns: [table.organization_id], foreignColumns: [organization.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "affiliation_fk_4", columns: [table.invitation_id], foreignColumns: [invitation.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "affiliation_fk_5",
			columns: [table.recognition_operation_id],
			foreignColumns: [audit_event.id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "affiliation_fk_6", columns: [table.id], foreignColumns: [record.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "affiliation_pkey", columns: [table.id] }),
		unique("affiliation_uq_0").on(table.plant_id, table.organization_id),
		unique("affiliation_uq_1").on(table.account_id, table.organization_id),
		unique("affiliation_uq_2").on(table.sending_church_id, table.organization_id),
		check("affiliation_ck_0", sql`(revision >= 1)`),
		check("affiliation_ck_1", sql`(num_nonnulls(plant_id, account_id, sending_church_id) = 1)`),
		check(
			"affiliation_ck_2",
			sql`((plant_id IS NOT NULL) OR (NOT (share_people OR share_meetings OR share_tasks OR share_ministry_teams OR share_wiki OR share_activity OR shared_findings)))`,
		),
		check("affiliation_consent_revision_check", sql`(consent_revision >= 1)`),
		check("affiliation_ck_3", sql`((account_id IS NOT NULL) OR (NOT share_foundations))`),
		index("affiliation_ref_3").using("btree", table.organization_id.asc().nullsLast()),
		index("affiliation_ref_4").using("btree", table.invitation_id.asc().nullsLast()),
		index("affiliation_ref_5").using("btree", table.recognition_operation_id.asc().nullsLast()),
	],
);
export const article_editor_state = pgTable(
	"article_editor_state",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		organization_id: uuid("organization_id").notNull(),
		article_id: uuid("article_id").notNull(),
		state: text("state", { enum: ["inherited", "published", "hide", "draft"] }).notNull(),
		current_revision_id: uuid("current_revision_id"),
		draft_revision_id: uuid("draft_revision_id"),
		based_on_upstream_id: uuid("based_on_upstream_id"),
		revision: int64("revision")
			.notNull()
			.default(sql`1`),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({
			name: "article_editor_state_fk_0",
			columns: [table.organization_id],
			foreignColumns: [organization.id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "article_editor_state_fk_1", columns: [table.article_id], foreignColumns: [reference_item.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "article_editor_state_fk_2",
			columns: [table.current_revision_id, table.organization_id],
			foreignColumns: [article_revision.id, article_revision.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "article_editor_state_fk_3",
			columns: [table.draft_revision_id, table.organization_id],
			foreignColumns: [article_revision.id, article_revision.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "article_editor_state_fk_4",
			columns: [table.based_on_upstream_id],
			foreignColumns: [article_revision.id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "article_editor_state_fk_5",
			columns: [table.id, table.organization_id],
			foreignColumns: [record.id, record.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "article_editor_state_pkey", columns: [table.id] }),
		unique("article_editor_state_uq_0").on(table.id, table.organization_id),
		unique("article_editor_state_uq_1").on(table.organization_id, table.article_id),
		check("article_editor_state_ck_0", sql`(revision >= 1)`),
		check(
			"article_editor_state_ck_1",
			sql`(state = ANY (ARRAY['inherited'::text, 'published'::text, 'hide'::text, 'draft'::text]))`,
		),
		index("article_editor_state_ref_1").using("btree", table.article_id.asc().nullsLast()),
		index("article_editor_state_ref_2").using(
			"btree",
			table.current_revision_id.asc().nullsLast(),
			table.organization_id.asc().nullsLast(),
		),
		index("article_editor_state_ref_3").using(
			"btree",
			table.draft_revision_id.asc().nullsLast(),
			table.organization_id.asc().nullsLast(),
		),
		index("article_editor_state_ref_4").using("btree", table.based_on_upstream_id.asc().nullsLast()),
	],
);
export const article_revision = pgTable(
	"article_revision",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		article_id: uuid("article_id").notNull(),
		tenant_id: uuid("tenant_id").notNull(),
		release_id: uuid("release_id"),
		revision_number: integer("revision_number").notNull(),
		upstream_revision_id: uuid("upstream_revision_id"),
		title: text("title").notNull(),
		slug: text("slug").notNull(),
		excerpt: text("excerpt"),
		body: text("body").notNull(),
		content_type: text("content_type", { enum: ["safe_mdx", "safe_nodes"] }).notNull(),
		phase: integer("phase"),
		parent_article_id: uuid("parent_article_id"),
		position: integer("position").notNull(),
		content_hash: text("content_hash").notNull(),
		published_at: timestamp("published_at", { withTimezone: true, mode: "date" }),
		meaningful: boolean("meaningful").notNull(),
		meaningful_sequence: int64("meaningful_sequence").notNull(),
		author_id: uuid("author_id"),
		section_id: uuid("section_id").notNull(),
		related_slugs: text("related_slugs")
			.array()
			.notNull()
			.default(sql`ARRAY[]::text[]`),
		search_vector: tsvector("search_vector").notNull(),
		steps: jsonb("steps"),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({ name: "article_revision_fk_0", columns: [table.article_id], foreignColumns: [reference_item.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "article_revision_fk_1", columns: [table.tenant_id], foreignColumns: [tenant.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "article_revision_fk_2",
			columns: [table.release_id, table.tenant_id],
			foreignColumns: [reference_release.id, reference_release.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "article_revision_fk_3",
			columns: [table.upstream_revision_id],
			foreignColumns: [article_revision.id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "article_revision_fk_4",
			columns: [table.parent_article_id],
			foreignColumns: [reference_item.id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "article_revision_fk_5", columns: [table.author_id], foreignColumns: [account.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "article_revision_fk_6", columns: [table.section_id], foreignColumns: [reference_item.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "article_revision_fk_7",
			columns: [table.id, table.tenant_id],
			foreignColumns: [record.id, record.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "article_revision_pkey", columns: [table.id] }),
		unique("article_revision_uq_0").on(table.article_id, table.tenant_id, table.revision_number),
		unique("article_revision_uq_1").on(table.id, table.tenant_id),
		check("article_revision_ck_0", sql`(content_type = ANY (ARRAY['safe_mdx'::text, 'safe_nodes'::text]))`),
		check("article_revision_ck_1", sql`((phase IS NULL) OR ((phase >= 0) AND (phase <= 6)))`),
		check(
			"article_revision_ck_2",
			sql`((tenant_id = '00000000-0000-0000-0000-000000000000'::uuid) OR (content_type = 'safe_nodes'::text))`,
		),
		check(
			"article_revision_ck_3",
			sql`((tenant_id = '00000000-0000-0000-0000-000000000000'::uuid) = (release_id IS NOT NULL))`,
		),
		check(
			"article_revision_ck_4",
			sql`((steps IS NULL) OR ((tenant_id <> '00000000-0000-0000-0000-000000000000'::uuid) AND (jsonb_typeof(steps) = 'array'::text)))`,
		),
		index("article_revision_ref_1").using("btree", table.tenant_id.asc().nullsLast()),
		index("article_revision_ref_2").using(
			"btree",
			table.release_id.asc().nullsLast(),
			table.tenant_id.asc().nullsLast(),
		),
		index("article_revision_ref_3").using("btree", table.upstream_revision_id.asc().nullsLast()),
		index("article_revision_ref_4").using("btree", table.parent_article_id.asc().nullsLast()),
		index("article_revision_ref_5").using("btree", table.author_id.asc().nullsLast()),
		index("article_revision_ref_6").using("btree", table.section_id.asc().nullsLast()),
	],
);
export const attestation = pgTable(
	"attestation",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		plant_id: uuid("plant_id").notNull(),
		key: text("key", {
			enum: [
				"values_documented",
				"financial_base_established",
				"core_group_giving",
				"prayer_leader_assigned",
				"prayer_rhythm_established",
				"prayer_in_gatherings",
				"systems_tested",
				"worship_agreement",
				"community",
				"promotion_plan",
				"relationship",
				"leadership_candidate",
			],
		}).notNull(),
		reference_version_id: uuid("reference_version_id"),
		person_id: uuid("person_id"),
		state: text("state", { enum: ["answered", "unanswered", "retracted"] }).notNull(),
		answer: boolean("answer"),
		as_of: date("as_of", { mode: "string" }).notNull(),
		attested_at: timestamp("attested_at", { withTimezone: true, mode: "date" }).notNull(),
		period_start: date("period_start", { mode: "string" }),
		period_end: date("period_end", { mode: "string" }),
		attendance_continuous: boolean("attendance_continuous"),
		volunteering_continuous: boolean("volunteering_continuous"),
		statement: text("statement"),
		source_description: text("source_description"),
		revision: int64("revision")
			.notNull()
			.default(sql`1`),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({ name: "attestation_fk_0", columns: [table.plant_id], foreignColumns: [plant.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "attestation_fk_1",
			columns: [table.reference_version_id],
			foreignColumns: [reference_version.id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "attestation_fk_2",
			columns: [table.person_id, table.plant_id],
			foreignColumns: [person.id, person.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "attestation_fk_3",
			columns: [table.id, table.plant_id],
			foreignColumns: [record.id, record.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "attestation_pkey", columns: [table.id] }),
		unique("attestation_uq_0").on(table.id, table.plant_id),
		check("attestation_ck_0", sql`(revision >= 1)`),
		check(
			"attestation_ck_1",
			sql`(key = ANY (ARRAY['values_documented'::text, 'financial_base_established'::text, 'core_group_giving'::text, 'prayer_leader_assigned'::text, 'prayer_rhythm_established'::text, 'prayer_in_gatherings'::text, 'systems_tested'::text, 'worship_agreement'::text, 'community'::text, 'promotion_plan'::text, 'relationship'::text, 'leadership_candidate'::text]))`,
		),
		check("attestation_ck_2", sql`(state = ANY (ARRAY['answered'::text, 'unanswered'::text, 'retracted'::text]))`),
		check(
			"attestation_ck_3",
			sql`((key <> 'leadership_candidate'::text) OR ((person_id IS NOT NULL) AND (period_start IS NOT NULL) AND (period_end IS NOT NULL) AND (attendance_continuous IS NOT NULL) AND (volunteering_continuous IS NOT NULL)))`,
		),
		check("attestation_ck_4", sql`((period_end IS NULL) OR (period_start <= period_end))`),
		check(
			"attestation_ck_5",
			sql`((key <> ALL (ARRAY['values_documented'::text, 'financial_base_established'::text, 'core_group_giving'::text, 'prayer_leader_assigned'::text, 'prayer_rhythm_established'::text, 'prayer_in_gatherings'::text, 'systems_tested'::text])) OR (((state = 'answered'::text) AND (answer IS NOT NULL)) OR ((state = ANY (ARRAY['unanswered'::text, 'retracted'::text])) AND (answer IS NULL))))`,
		),
		check(
			"attestation_ck_6",
			sql`(((key <> 'worship_agreement'::text) OR (person_id IS NOT NULL)) AND ((key <> ALL (ARRAY['community'::text, 'relationship'::text])) OR ((person_id IS NULL) AND (statement IS NOT NULL))))`,
		),
		index("attestation_ref_1").using("btree", table.reference_version_id.asc().nullsLast()),
		index("attestation_ref_2").using("btree", table.person_id.asc().nullsLast(), table.plant_id.asc().nullsLast()),
		uniqueIndex("attestation_uq_1")
			.using("btree", table.plant_id.asc().nullsLast(), table.key.asc().nullsLast())
			.where(sql`(person_id IS NULL)`),
		uniqueIndex("attestation_uq_2")
			.using("btree", table.plant_id.asc().nullsLast(), table.key.asc().nullsLast(), table.person_id.asc().nullsLast())
			.where(sql`(person_id IS NOT NULL)`),
	],
);
export const attestation_revision = pgTable(
	"attestation_revision",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		plant_id: uuid("plant_id").notNull(),
		attestation_id: uuid("attestation_id").notNull(),
		revision: int64("revision").notNull(),
		key: text("key").notNull(),
		person_id: uuid("person_id"),
		kind: text("kind", { enum: ["answered", "corrected", "retracted", "reaffirmed"] }).notNull(),
		answer: boolean("answer"),
		as_of: date("as_of", { mode: "string" }).notNull(),
		detail: text("detail"),
		reference: text("reference"),
		period_start: date("period_start", { mode: "string" }),
		period_end: date("period_end", { mode: "string" }),
		attendance_continuous: boolean("attendance_continuous"),
		volunteering_continuous: boolean("volunteering_continuous"),
		question_version: text("question_version").notNull(),
		author_id: uuid("author_id"),
		request_key: text("request_key").notNull(),
		request_fingerprint: text("request_fingerprint").notNull(),
		recorded_at: timestamp("recorded_at", { withTimezone: true, mode: "date" })
			.notNull()
			.default(sql`clock_timestamp()`),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({ name: "attestation_revision_fk_3", columns: [table.plant_id], foreignColumns: [plant.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "attestation_revision_fk_0",
			columns: [table.attestation_id, table.plant_id],
			foreignColumns: [attestation.id, attestation.plant_id],
		})
			.onDelete("cascade")
			.onUpdate("no action"),
		foreignKey({
			name: "attestation_revision_fk_1",
			columns: [table.person_id, table.plant_id],
			foreignColumns: [person.id, person.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "attestation_revision_fk_2", columns: [table.author_id], foreignColumns: [account.id] })
			.onDelete("set null")
			.onUpdate("no action"),
		primaryKey({ name: "attestation_revision_pkey", columns: [table.id] }),
		unique("attestation_revision_uq_0").on(table.attestation_id, table.revision),
		unique("attestation_revision_uq_1").on(table.plant_id, table.request_key),
		index("attestation_revision_ref_1").using(
			"btree",
			table.plant_id.asc().nullsLast(),
			table.recorded_at.desc().nullsLast(),
		),
		index("attestation_revision_ref_2").using(
			"btree",
			table.person_id.asc().nullsLast(),
			table.plant_id.asc().nullsLast(),
		),
		index("attestation_revision_ref_3").using("btree", table.author_id.asc().nullsLast()),
		check("attestation_revision_ck_0", sql`(revision >= 1)`),
		check(
			"attestation_revision_ck_1",
			sql`((key = 'leadership_candidate'::text) OR ((kind = 'retracted'::text) = (answer IS NULL)))`,
		),
		check(
			"attestation_revision_ck_5",
			sql`(key = ANY (ARRAY['values_documented'::text, 'financial_base_established'::text, 'core_group_giving'::text, 'prayer_leader_assigned'::text, 'prayer_rhythm_established'::text, 'prayer_in_gatherings'::text, 'systems_tested'::text, 'leadership_candidate'::text, 'worship_agreement'::text, 'community'::text, 'relationship'::text]))`,
		),
		check(
			"attestation_revision_ck_6",
			sql`((key <> 'leadership_candidate'::text) OR ((person_id IS NOT NULL) AND (period_start IS NOT NULL) AND (period_end IS NOT NULL) AND (attendance_continuous IS NOT NULL) AND (volunteering_continuous IS NOT NULL)))`,
		),
		check("attestation_revision_ck_2", sql`((char_length(request_key) >= 1) AND (char_length(request_key) <= 200))`),
		check("attestation_revision_ck_3", sql`((period_end IS NULL) OR (period_start <= period_end))`),
		check(
			"attestation_revision_ck_4",
			sql`((detail IS NULL) OR ((char_length(detail) >= 1) AND (char_length(detail) <= 500))) AND ((reference IS NULL) OR ((char_length(reference) >= 1) AND (char_length(reference) <= 500)))`,
		),
	],
);
export const auth_account = pgTable(
	"auth_account",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		created_at: timestamp("created_at", { withTimezone: true, mode: "date" })
			.notNull()
			.default(sql`now()`),
		updated_at: timestamp("updated_at", { withTimezone: true, mode: "date" })
			.notNull()
			.default(sql`now()`),
		user_id: uuid("user_id").notNull(),
		provider_id: text("provider_id").notNull(),
		provider_account_id: text("provider_account_id").notNull(),
		password_hash: text("password_hash"),
		access_token: text("access_token"),
		refresh_token: text("refresh_token"),
		id_token: text("id_token"),
		access_token_expires_at: timestamp("access_token_expires_at", { withTimezone: true, mode: "date" }),
		refresh_token_expires_at: timestamp("refresh_token_expires_at", { withTimezone: true, mode: "date" }),
		provider_scope: text("provider_scope"),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({ name: "auth_account_fk_0", columns: [table.user_id], foreignColumns: [auth_user.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "auth_account_pkey", columns: [table.id] }),
		unique("auth_account_uq_1").on(table.provider_id, table.provider_account_id),
		index("auth_account_ref_0").using("btree", table.user_id.asc().nullsLast()),
	],
);
export const auth_session = pgTable(
	"auth_session",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		created_at: timestamp("created_at", { withTimezone: true, mode: "date" })
			.notNull()
			.default(sql`now()`),
		updated_at: timestamp("updated_at", { withTimezone: true, mode: "date" })
			.notNull()
			.default(sql`now()`),
		user_id: uuid("user_id").notNull(),
		token: text("token").notNull(),
		expires_at: timestamp("expires_at", { withTimezone: true, mode: "date" }).notNull(),
		ip_address: text("ip_address"),
		user_agent: text("user_agent"),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({ name: "auth_session_fk_0", columns: [table.user_id], foreignColumns: [auth_user.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "auth_session_pkey", columns: [table.id] }),
		unique("auth_session_uq_1").on(table.token),
		index("auth_session_ref_0").using("btree", table.user_id.asc().nullsLast()),
	],
);
export const auth_user = pgTable(
	"auth_user",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		created_at: timestamp("created_at", { withTimezone: true, mode: "date" })
			.notNull()
			.default(sql`now()`),
		updated_at: timestamp("updated_at", { withTimezone: true, mode: "date" })
			.notNull()
			.default(sql`now()`),
		email: text("email").notNull(),
		email_verified: boolean("email_verified").notNull(),
		name: text("name").notNull(),
		image: text("image"),
	},
	(table): PgTableExtraConfigValue[] => [
		primaryKey({ name: "auth_user_pkey", columns: [table.id] }),
		unique("auth_user_uq_1").on(table.email),
		check("auth_user_email_check", sql`(email = lower(btrim(email)))`),
	],
);
export const auth_verification = pgTable(
	"auth_verification",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		created_at: timestamp("created_at", { withTimezone: true, mode: "date" })
			.notNull()
			.default(sql`now()`),
		updated_at: timestamp("updated_at", { withTimezone: true, mode: "date" })
			.notNull()
			.default(sql`now()`),
		identifier: text("identifier").notNull(),
		value: text("value").notNull(),
		purpose: text("purpose"),
		expires_at: timestamp("expires_at", { withTimezone: true, mode: "date" }).notNull(),
		consumed_at: timestamp("consumed_at", { withTimezone: true, mode: "date" }),
	},
	(table): PgTableExtraConfigValue[] => [
		primaryKey({ name: "auth_verification_pkey", columns: [table.id] }),
		unique("auth_verification_uq_1").on(table.identifier, table.purpose, table.value),
	],
);
export const commitment = pgTable(
	"commitment",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		plant_id: uuid("plant_id").notNull(),
		person_id: uuid("person_id").notNull(),
		kind: text("kind", { enum: ["core_group", "launch_team"] }).notNull(),
		signed_on: date("signed_on", { mode: "string" }).notNull(),
		recorded_at: timestamp("recorded_at", { withTimezone: true, mode: "date" }).notNull(),
		witness_person_id: uuid("witness_person_id"),
		external_witness: text("external_witness"),
		object_id: uuid("object_id"),
		notes: text("notes"),
		voided_at: timestamp("voided_at", { withTimezone: true, mode: "date" }),
		revision: int64("revision")
			.notNull()
			.default(sql`1`),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({ name: "commitment_fk_0", columns: [table.plant_id], foreignColumns: [plant.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "commitment_fk_1",
			columns: [table.person_id, table.plant_id],
			foreignColumns: [person.id, person.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "commitment_fk_2",
			columns: [table.witness_person_id, table.plant_id],
			foreignColumns: [person.id, person.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "commitment_fk_3",
			columns: [table.object_id, table.plant_id],
			foreignColumns: [file_object.id, file_object.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "commitment_fk_5",
			columns: [table.id, table.plant_id],
			foreignColumns: [record.id, record.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "commitment_pkey", columns: [table.id] }),
		unique("commitment_uq_0").on(table.id, table.plant_id),
		check("commitment_ck_0", sql`(revision >= 1)`),
		check("commitment_ck_1", sql`(kind = ANY (ARRAY['core_group'::text, 'launch_team'::text]))`),
		check("commitment_ck_2", sql`(num_nonnulls(witness_person_id, external_witness) <= 1)`),
		index("commitment_ref_0").using("btree", table.plant_id.asc().nullsLast()),
		index("commitment_ref_1").using("btree", table.person_id.asc().nullsLast(), table.plant_id.asc().nullsLast()),
		index("commitment_ref_2").using(
			"btree",
			table.witness_person_id.asc().nullsLast(),
			table.plant_id.asc().nullsLast(),
		),
		index("commitment_ref_3").using("btree", table.object_id.asc().nullsLast(), table.plant_id.asc().nullsLast()),
		uniqueIndex("commitment_object_uq").using("btree", table.object_id.asc().nullsLast()),
	],
);
export const contact_outcome = pgTable(
	"contact_outcome",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		plant_id: uuid("plant_id").notNull(),
		person_id: uuid("person_id").notNull(),
		task_id: uuid("task_id"),
		obligation_id: uuid("obligation_id"),
		meeting_id: uuid("meeting_id"),
		outcome: text("outcome", {
			enum: ["contacted", "attempted_no_contact", "administrative_completion", "no_longer_needed"],
		}).notNull(),
		occurred_at: timestamp("occurred_at", { withTimezone: true, mode: "date" }).notNull(),
		recorded_at: timestamp("recorded_at", { withTimezone: true, mode: "date" }).notNull(),
		contact_channel: text("contact_channel", { enum: ["email", "in_person", "other", "phone", "text", "video"] }),
		notes: text("notes"),
		supersedes_id: uuid("supersedes_id"),
		voided_at: timestamp("voided_at", { withTimezone: true, mode: "date" }),
		revision: int64("revision")
			.notNull()
			.default(sql`1`),
		completes_task: boolean("completes_task").notNull().default(false),
		also_task_ids: uuid("also_task_ids")
			.array()
			.notNull()
			.default(sql`'{}'::uuid[]`),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({ name: "contact_outcome_fk_0", columns: [table.plant_id], foreignColumns: [plant.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "contact_outcome_fk_1",
			columns: [table.person_id, table.plant_id],
			foreignColumns: [person.id, person.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "contact_outcome_fk_2",
			columns: [table.task_id, table.plant_id],
			foreignColumns: [task.id, task.plant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "contact_outcome_fk_3",
			columns: [table.obligation_id, table.plant_id],
			foreignColumns: [obligation.id, obligation.plant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "contact_outcome_fk_4",
			columns: [table.meeting_id, table.plant_id],
			foreignColumns: [meeting.id, meeting.plant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "contact_outcome_fk_5",
			columns: [table.supersedes_id, table.plant_id],
			foreignColumns: [contact_outcome.id, contact_outcome.plant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "contact_outcome_fk_6",
			columns: [table.id, table.plant_id],
			foreignColumns: [record.id, record.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "contact_outcome_pkey", columns: [table.id] }),
		unique("contact_outcome_uq_0").on(table.id, table.plant_id),
		check("contact_outcome_ck_0", sql`(revision >= 1)`),
		check(
			"contact_outcome_ck_1",
			sql`(outcome = ANY (ARRAY['contacted'::text, 'attempted_no_contact'::text, 'administrative_completion'::text, 'no_longer_needed'::text]))`,
		),
		check("contact_outcome_ck_2", sql`(occurred_at <= recorded_at)`),
		check(
			"contact_outcome_ck_3",
			sql`(contact_channel = ANY (ARRAY['email'::text, 'in_person'::text, 'other'::text, 'phone'::text, 'text'::text, 'video'::text]))`,
		),
		index("contact_outcome_ref_0").using("btree", table.plant_id.asc().nullsLast()),
		index("contact_outcome_ref_1").using("btree", table.person_id.asc().nullsLast(), table.plant_id.asc().nullsLast()),
		index("contact_outcome_ref_2").using("btree", table.task_id.asc().nullsLast(), table.plant_id.asc().nullsLast()),
		index("contact_outcome_ref_3").using(
			"btree",
			table.obligation_id.asc().nullsLast(),
			table.plant_id.asc().nullsLast(),
		),
		index("contact_outcome_ref_4").using("btree", table.meeting_id.asc().nullsLast(), table.plant_id.asc().nullsLast()),
		index("contact_outcome_ref_5").using(
			"btree",
			table.supersedes_id.asc().nullsLast(),
			table.plant_id.asc().nullsLast(),
		),
	],
);
export const development_enrollment = pgTable(
	"development_enrollment",
	{
		id: uuid("id").notNull(),
		organization_id: uuid("organization_id").notNull(),
		person_id: uuid("person_id").notNull(),
		program_id: uuid("program_id").notNull(),
		version_id: uuid("version_id").notNull(),
		cohort_label: text("cohort_label").notNull(),
		started_on: date("started_on", { mode: "string" }).notNull(),
		expected_end_on: date("expected_end_on", { mode: "string" }).notNull(),
		status: text("status", { enum: ["active", "completed", "withdrawn"] }).notNull(),
		current_stage_id: uuid("current_stage_id").notNull(),
		next_meeting_at: timestamp("next_meeting_at", { withTimezone: true, mode: "date" }),
		meeting_timezone: text("meeting_timezone").notNull(),
		revision: int64("revision").notNull(),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({
			name: "development_enrollment_fk_0",
			columns: [table.organization_id],
			foreignColumns: [organization.id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "development_enrollment_fk_1",
			columns: [table.id, table.organization_id],
			foreignColumns: [record.id, record.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "development_enrollment_fk_2",
			columns: [table.person_id, table.organization_id],
			foreignColumns: [person.id, person.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "development_enrollment_fk_3",
			columns: [table.program_id, table.organization_id],
			foreignColumns: [development_program.id, development_program.organization_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "development_enrollment_fk_4",
			columns: [table.version_id, table.program_id, table.organization_id],
			foreignColumns: [
				development_program_version.id,
				development_program_version.program_id,
				development_program_version.organization_id,
			],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "development_enrollment_fk_5",
			columns: [table.current_stage_id, table.version_id, table.organization_id],
			foreignColumns: [development_stage.id, development_stage.version_id, development_stage.organization_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "development_enrollment_pkey", columns: [table.id] }),
		unique("development_enrollment_uq_0").on(table.id, table.organization_id),
		unique("development_enrollment_uq_1").on(table.id, table.version_id, table.organization_id),
		unique("development_enrollment_uq_3").on(table.id, table.program_id, table.organization_id),
		check("development_enrollment_ck_0", sql`(revision >= 1)`),
		check(
			"development_enrollment_ck_1",
			sql`(status = ANY (ARRAY['active'::text, 'completed'::text, 'withdrawn'::text]))`,
		),
		check("development_enrollment_ck_2", sql`(expected_end_on >= started_on)`),
		check("development_enrollment_meeting_timezone_iana", sql`(meeting_timezone = ANY (${canonicalZones7}))`),
		index("development_enrollment_ref_0").using("btree", table.organization_id.asc().nullsLast()),
		index("development_enrollment_ref_2").using(
			"btree",
			table.person_id.asc().nullsLast(),
			table.organization_id.asc().nullsLast(),
		),
		index("development_enrollment_ref_3").using(
			"btree",
			table.program_id.asc().nullsLast(),
			table.organization_id.asc().nullsLast(),
		),
		index("development_enrollment_ref_4").using(
			"btree",
			table.version_id.asc().nullsLast(),
			table.program_id.asc().nullsLast(),
			table.organization_id.asc().nullsLast(),
		),
		index("development_enrollment_ref_5").using(
			"btree",
			table.current_stage_id.asc().nullsLast(),
			table.version_id.asc().nullsLast(),
			table.organization_id.asc().nullsLast(),
		),
		uniqueIndex("development_enrollment_uq_2")
			.using(
				"btree",
				table.person_id.asc().nullsLast(),
				table.program_id.asc().nullsLast(),
				table.organization_id.asc().nullsLast(),
			)
			.where(sql`(status = 'active'::text)`),
	],
);
export const development_program = pgTable(
	"development_program",
	{
		id: uuid("id").notNull(),
		organization_id: uuid("organization_id").notNull(),
		kind: text("kind", { enum: ["apprenticeship", "residency"] }).notNull(),
		name: text("name").notNull(),
		director_seat_id: uuid("director_seat_id").notNull(),
		current_version_id: uuid("current_version_id"),
		revision: int64("revision").notNull(),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({
			name: "development_program_fk_0",
			columns: [table.organization_id],
			foreignColumns: [organization.id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "development_program_fk_1",
			columns: [table.id, table.organization_id],
			foreignColumns: [record.id, record.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "development_program_fk_2", columns: [table.director_seat_id], foreignColumns: [seat.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "development_program_fk_3",
			columns: [table.current_version_id, table.id, table.organization_id],
			foreignColumns: [
				development_program_version.id,
				development_program_version.program_id,
				development_program_version.organization_id,
			],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "development_program_pkey", columns: [table.id] }),
		unique("development_program_uq_0").on(table.id, table.organization_id),
		check("development_program_ck_0", sql`(revision >= 1)`),
		check("development_program_ck_1", sql`(kind = ANY (ARRAY['apprenticeship'::text, 'residency'::text]))`),
		check("development_program_name", sql`((length(btrim(name)) >= 1) AND (length(name) <= 120))`),
		index("development_program_ref_0").using("btree", table.organization_id.asc().nullsLast()),
		index("development_program_ref_2").using("btree", table.director_seat_id.asc().nullsLast()),
		index("development_program_ref_3").using(
			"btree",
			table.current_version_id.asc().nullsLast(),
			table.id.asc().nullsLast(),
			table.organization_id.asc().nullsLast(),
		),
	],
);
export const development_program_version = pgTable(
	"development_program_version",
	{
		id: uuid("id").notNull(),
		organization_id: uuid("organization_id").notNull(),
		program_id: uuid("program_id").notNull(),
		version_number: integer("version_number").notNull(),
		rhythm: text("rhythm").notNull(),
		expected_months: integer("expected_months").notNull(),
		published_at: timestamp("published_at", { withTimezone: true, mode: "date" }),
		revision: int64("revision").notNull(),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({
			name: "development_program_version_fk_0",
			columns: [table.organization_id],
			foreignColumns: [organization.id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "development_program_version_fk_1",
			columns: [table.id, table.organization_id],
			foreignColumns: [record.id, record.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "development_program_version_fk_2",
			columns: [table.program_id, table.organization_id],
			foreignColumns: [development_program.id, development_program.organization_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "development_program_version_pkey", columns: [table.id] }),
		unique("development_program_version_uq_0").on(table.id, table.organization_id),
		unique("development_program_version_uq_1").on(table.program_id, table.version_number),
		unique("development_program_version_uq_2").on(table.id, table.program_id, table.organization_id),
		check("development_program_version_ck_0", sql`(revision >= 1)`),
		check("development_program_version_ck_1", sql`(version_number >= 1)`),
		check("development_program_version_ck_2", sql`(expected_months > 0)`),
		check(
			"development_program_version_rhythm",
			sql`(rhythm = ANY (ARRAY['weekly'::text, 'every_two_weeks'::text, 'monthly'::text]))`,
		),
		uniqueIndex("development_program_version_draft")
			.using("btree", table.program_id.asc().nullsLast())
			.where(sql`(published_at IS NULL)`),
		index("development_program_version_ref_0").using("btree", table.organization_id.asc().nullsLast()),
		index("development_program_version_ref_2").using(
			"btree",
			table.program_id.asc().nullsLast(),
			table.organization_id.asc().nullsLast(),
		),
	],
);
export const development_stage = pgTable(
	"development_stage",
	{
		id: uuid("id").notNull(),
		organization_id: uuid("organization_id").notNull(),
		version_id: uuid("version_id").notNull(),
		label: text("label").notNull(),
		position: integer("position").notNull(),
		min_months: integer("min_months").notNull(),
		max_months: integer("max_months").notNull(),
		revision: int64("revision").notNull(),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({ name: "development_stage_fk_0", columns: [table.organization_id], foreignColumns: [organization.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "development_stage_fk_1",
			columns: [table.id, table.organization_id],
			foreignColumns: [record.id, record.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "development_stage_fk_2",
			columns: [table.version_id, table.organization_id],
			foreignColumns: [development_program_version.id, development_program_version.organization_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "development_stage_pkey", columns: [table.id] }),
		unique("development_stage_uq_0").on(table.id, table.organization_id),
		unique("development_stage_uq_1").on(table.id, table.version_id, table.organization_id),
		check("development_stage_ck_0", sql`(revision >= 1)`),
		check("development_stage_ck_1", sql`("position" >= 0)`),
		check("development_stage_ck_2", sql`(min_months >= 0)`),
		check("development_stage_ck_3", sql`(max_months >= min_months)`),
		index("development_stage_ref_0").using("btree", table.organization_id.asc().nullsLast()),
		index("development_stage_ref_2").using(
			"btree",
			table.version_id.asc().nullsLast(),
			table.organization_id.asc().nullsLast(),
		),
	],
);
export const development_milestone = pgTable(
	"development_milestone",
	{
		id: uuid("id").notNull(),
		organization_id: uuid("organization_id").notNull(),
		version_id: uuid("version_id").notNull(),
		lineage: uuid("lineage").notNull(),
		position: integer("position").notNull(),
		title: text("title").notNull(),
		description: text("description"),
		hands_on: boolean("hands_on").notNull(),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({
			name: "development_milestone_version",
			columns: [table.version_id, table.organization_id],
			foreignColumns: [development_program_version.id, development_program_version.organization_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "development_milestone_pkey", columns: [table.id] }),
		unique("development_milestone_key").on(table.id, table.version_id, table.organization_id),
		unique("development_milestone_lineage").on(table.version_id, table.lineage),
		check("development_milestone_position", sql`(position >= 0)`),
		check("development_milestone_title", sql`((length(btrim(title)) >= 1) AND (length(title) <= 200))`),
		check(
			"development_milestone_description",
			sql`((description IS NULL AND NOT hands_on) OR ((length(btrim(description)) >= 1) AND (length(description) <= 2000)))`,
		),
	],
);
export const development_reading = pgTable(
	"development_reading",
	{
		id: uuid("id").notNull(),
		organization_id: uuid("organization_id").notNull(),
		version_id: uuid("version_id").notNull(),
		position: integer("position").notNull(),
		article_id: uuid("article_id").notNull(),
		revision_id: uuid("revision_id").notNull(),
		title: text("title").notNull(),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({
			name: "development_reading_version",
			columns: [table.version_id, table.organization_id],
			foreignColumns: [development_program_version.id, development_program_version.organization_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "development_reading_article",
			columns: [table.article_id],
			foreignColumns: [reference_item.id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "development_reading_revision",
			columns: [table.revision_id],
			foreignColumns: [article_revision.id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "development_reading_pkey", columns: [table.id] }),
		unique("development_reading_article_once").on(table.version_id, table.article_id),
		check("development_reading_position", sql`(position >= 0)`),
		check("development_reading_title", sql`((length(btrim(title)) >= 1) AND (length(title) <= 500))`),
		index("development_reading_revision_idx").using("btree", table.revision_id.asc().nullsLast()),
	],
);
export const enrollment_milestone = pgTable(
	"enrollment_milestone",
	{
		id: uuid("id").notNull(),
		organization_id: uuid("organization_id").notNull(),
		enrollment_id: uuid("enrollment_id").notNull(),
		version_id: uuid("version_id").notNull(),
		milestone_id: uuid("milestone_id").notNull(),
		source: text("source", { enum: ["program_leader", "resident"] }).notNull(),
		completed_on: date("completed_on", { mode: "string" }).notNull(),
		recorder_id: uuid("recorder_id").notNull(),
		confirmer_id: uuid("confirmer_id"),
		confirmed_at: timestamp("confirmed_at", { withTimezone: true, mode: "date" }),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({
			name: "enrollment_milestone_enrollment",
			columns: [table.enrollment_id, table.organization_id],
			foreignColumns: [development_enrollment.id, development_enrollment.organization_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "enrollment_milestone_milestone",
			columns: [table.milestone_id, table.version_id, table.organization_id],
			foreignColumns: [
				development_milestone.id,
				development_milestone.version_id,
				development_milestone.organization_id,
			],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "enrollment_milestone_recorder", columns: [table.recorder_id], foreignColumns: [account.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "enrollment_milestone_confirmer",
			columns: [table.confirmer_id],
			foreignColumns: [account.id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "enrollment_milestone_pkey", columns: [table.id] }),
		unique("enrollment_milestone_once").on(table.enrollment_id, table.milestone_id),
		check("enrollment_milestone_source", sql`(source = ANY (ARRAY['program_leader'::text, 'resident'::text]))`),
		check(
			"enrollment_milestone_confirmed",
			sql`(((confirmer_id IS NULL) = (confirmed_at IS NULL)) AND ((source = 'resident'::text) OR (confirmed_at IS NOT NULL)))`,
		),
		index("enrollment_milestone_milestone_idx").using(
			"btree",
			table.milestone_id.asc().nullsLast(),
			table.version_id.asc().nullsLast(),
			table.organization_id.asc().nullsLast(),
		),
	],
);
export const assignment_feedback = pgTable(
	"assignment_feedback",
	{
		id: uuid("id").notNull(),
		organization_id: uuid("organization_id").notNull(),
		enrollment_id: uuid("enrollment_id").notNull(),
		version_id: uuid("version_id").notNull(),
		milestone_id: uuid("milestone_id").notNull(),
		writer_id: uuid("writer_id").notNull(),
		written_at: timestamp("written_at", { withTimezone: true, mode: "date" }).notNull(),
		body: text("body").notNull(),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({
			name: "assignment_feedback_enrollment",
			columns: [table.enrollment_id, table.organization_id],
			foreignColumns: [development_enrollment.id, development_enrollment.organization_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "assignment_feedback_milestone",
			columns: [table.milestone_id, table.version_id, table.organization_id],
			foreignColumns: [
				development_milestone.id,
				development_milestone.version_id,
				development_milestone.organization_id,
			],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "assignment_feedback_writer", columns: [table.writer_id], foreignColumns: [account.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "assignment_feedback_pkey", columns: [table.id] }),
		check("assignment_feedback_body", sql`((length(btrim(body)) >= 1) AND (length(body) <= 5000))`),
		index("assignment_feedback_enrollment_idx").using(
			"btree",
			table.enrollment_id.asc().nullsLast(),
			table.organization_id.asc().nullsLast(),
		),
		index("assignment_feedback_milestone_idx").using(
			"btree",
			table.milestone_id.asc().nullsLast(),
			table.version_id.asc().nullsLast(),
			table.organization_id.asc().nullsLast(),
		),
	],
);
export const digest_coverage = pgTable(
	"digest_coverage",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		tenant_id: uuid("tenant_id").notNull(),
		recipient_id: uuid("recipient_id").notNull(),
		purpose: text("purpose", { enum: ["planter", "oversight"] }).notNull(),
		cadence: text("cadence", { enum: ["daily", "weekly"] }).notNull(),
		timezone: text("timezone").notNull(),
		covered_through: date("covered_through", { mode: "string" }),
		revision: int64("revision")
			.notNull()
			.default(sql`1`),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({ name: "digest_coverage_fk_0", columns: [table.tenant_id], foreignColumns: [tenant.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "digest_coverage_fk_1", columns: [table.recipient_id], foreignColumns: [account.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "digest_coverage_fk_4",
			columns: [table.id, table.tenant_id],
			foreignColumns: [record.id, record.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "digest_coverage_pkey", columns: [table.id] }),
		unique("digest_coverage_uq_0").on(table.tenant_id, table.recipient_id, table.purpose),
		unique("digest_coverage_uq_1").on(table.id, table.tenant_id),
		check("digest_coverage_ck_0", sql`(revision >= 1)`),
		check("digest_coverage_ck_1", sql`(purpose = ANY (ARRAY['planter'::text, 'oversight'::text]))`),
		check("digest_coverage_ck_2", sql`(cadence = ANY (ARRAY['daily'::text, 'weekly'::text]))`),
		check("digest_coverage_ck_3", sql`(tenant_id <> '00000000-0000-0000-0000-000000000000'::uuid)`),
		check("digest_coverage_timezone_iana", sql`(timezone = ANY (${canonicalZones7}))`),
		index("digest_coverage_ref_1").using("btree", table.recipient_id.asc().nullsLast()),
	],
);
export const discovery = pgTable(
	"discovery",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		account_id: uuid("account_id").notNull(),
		lead_answer: text("lead_answer", { enum: ["yes", "no", "skip"] }),
		journey_answer: text("journey_answer", { enum: ["existing", "unsure", "discerning", "skip"] }),
		launch_answer: text("launch_answer", { enum: ["planned", "no_date", "skip"] }),
		converted_plant_id: uuid("converted_plant_id"),
		converted_at: timestamp("converted_at", { withTimezone: true, mode: "date" }),
		conversion_operation_id: uuid("conversion_operation_id"),
		revision: int64("revision")
			.notNull()
			.default(sql`1`),
		steps: jsonb("steps")
			.notNull()
			.default(sql`'[]'::jsonb`),
		steps_revision: int64("steps_revision")
			.notNull()
			.default(sql`1`),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({ name: "discovery_fk_0", columns: [table.account_id], foreignColumns: [account.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "discovery_fk_1", columns: [table.converted_plant_id], foreignColumns: [plant.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "discovery_fk_2", columns: [table.conversion_operation_id], foreignColumns: [audit_event.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "discovery_fk_3",
			columns: [table.id, table.account_id],
			foreignColumns: [record.id, record.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "discovery_pkey", columns: [table.id] }),
		unique("discovery_uq_0").on(table.id, table.account_id),
		unique("discovery_uq_1").on(table.account_id),
		check("discovery_ck_0", sql`(revision >= 1)`),
		check("discovery_ck_1", sql`((converted_at IS NULL) = (converted_plant_id IS NULL))`),
		check("discovery_ck_2", sql`(lead_answer = ANY (ARRAY['yes'::text, 'no'::text, 'skip'::text]))`),
		check(
			"discovery_ck_3",
			sql`(journey_answer = ANY (ARRAY['existing'::text, 'unsure'::text, 'discerning'::text, 'skip'::text]))`,
		),
		check("discovery_ck_4", sql`(launch_answer = ANY (ARRAY['planned'::text, 'no_date'::text, 'skip'::text]))`),
		check("discovery_ck_5", sql`(jsonb_typeof(steps) = 'array'::text)`),
		check("discovery_ck_6", sql`(steps_revision >= 1)`),
		index("discovery_ref_1").using("btree", table.converted_plant_id.asc().nullsLast()),
		index("discovery_ref_2").using("btree", table.conversion_operation_id.asc().nullsLast()),
	],
);
export const document = pgTable(
	"document",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		tenant_id: uuid("tenant_id").notNull(),
		kind: text("kind", {
			enum: ["native", "core_values", "launch_summary", "church_document", "church_template", "church_file"],
		}).notNull(),
		title: text("title").notNull(),
		current_revision_id: uuid("current_revision_id"),
		archived_at: timestamp("archived_at", { withTimezone: true, mode: "date" }),
		copied_from_revision_id: uuid("copied_from_revision_id"),
		copied_from_hash: text("copied_from_hash"),
		revision: int64("revision")
			.notNull()
			.default(sql`1`),
		template_id: text("template_id"),
		template_version: integer("template_version"),
		document_class: text("document_class", { enum: ["formal/legal", "outward-facing", "operational"] }),
		use_church_branding: boolean("use_church_branding"),
		input_provenance: jsonb("input_provenance"),
		description: text("description"),
		church_archived_at: timestamp("church_archived_at", { withTimezone: true, mode: "date" }),
		church_archived_by: uuid("church_archived_by"),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({ name: "document_fk_0", columns: [table.tenant_id], foreignColumns: [tenant.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "document_fk_1",
			columns: [table.current_revision_id, table.tenant_id],
			foreignColumns: [document_revision.id, document_revision.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "document_fk_2",
			columns: [table.copied_from_revision_id],
			foreignColumns: [document_revision.id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "document_fk_3",
			columns: [table.id, table.tenant_id],
			foreignColumns: [record.id, record.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "document_pkey", columns: [table.id] }),
		unique("document_uq_0").on(table.id, table.tenant_id),
		check("document_ck_0", sql`(revision >= 1)`),
		check(
			"document_ck_1",
			sql`(kind = ANY (ARRAY['native'::text, 'core_values'::text, 'launch_summary'::text, 'church_document'::text, 'church_template'::text, 'church_file'::text]))`,
		),
		check(
			"document_church_template",
			sql`((kind <> 'church_template') OR ((copied_from_revision_id IS NOT NULL) AND (copied_from_hash IS NOT NULL)))`,
		),
		check(
			"document_church_archive",
			sql`((church_archived_at IS NULL) = (church_archived_by IS NULL)) AND ((church_archived_at IS NULL) OR (kind = ANY (ARRAY['church_document'::text, 'church_file'::text])))`,
		),
		check("document_ck_2", sql`(tenant_id <> '00000000-0000-0000-0000-000000000000'::uuid)`),
		check(
			"document_church",
			sql`((kind = 'church_document') = (template_id IS NOT NULL)) AND ((kind = 'church_document') = (template_version IS NOT NULL)) AND ((kind = 'church_document') = (document_class IS NOT NULL)) AND ((kind = 'church_document') = (use_church_branding IS NOT NULL)) AND ((kind = 'church_document') = (input_provenance IS NOT NULL)) AND ((template_version IS NULL) OR (template_version >= 1)) AND ((input_provenance IS NULL) OR (octet_length(input_provenance::text) <= 65536))`,
		),
		index("document_ref_0").using("btree", table.tenant_id.asc().nullsLast()),
		index("document_ref_1").using(
			"btree",
			table.current_revision_id.asc().nullsLast(),
			table.tenant_id.asc().nullsLast(),
		),
		index("document_ref_2").using("btree", table.copied_from_revision_id.asc().nullsLast()),
	],
);
export const document_revision = pgTable(
	"document_revision",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		tenant_id: uuid("tenant_id").notNull(),
		document_id: uuid("document_id").notNull(),
		version_number: integer("version_number").notNull(),
		body: text("body").notNull(),
		content_hash: text("content_hash").notNull(),
		import_object_id: uuid("import_object_id"),
		import_format: text("import_format", { enum: ["text", "docx"] }),
		import_state: text("import_state", { enum: ["ready", "failed"] }),
		published_at: timestamp("published_at", { withTimezone: true, mode: "date" }),
		recorded_at: timestamp("recorded_at", { withTimezone: true, mode: "date" }).notNull(),
		author_account_id: uuid("author_account_id"),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({ name: "document_revision_fk_0", columns: [table.tenant_id], foreignColumns: [tenant.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "document_revision_fk_1",
			columns: [table.document_id, table.tenant_id],
			foreignColumns: [document.id, document.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "document_revision_fk_2",
			columns: [table.import_object_id, table.tenant_id],
			foreignColumns: [file_object.id, file_object.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "document_revision_fk_3",
			columns: [table.id, table.tenant_id],
			foreignColumns: [record.id, record.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "document_revision_author_fk",
			columns: [table.author_account_id],
			foreignColumns: [account.id],
		})
			.onDelete("set null")
			.onUpdate("no action"),
		primaryKey({ name: "document_revision_pkey", columns: [table.id] }),
		unique("document_revision_uq_0").on(table.document_id, table.version_number),
		unique("document_revision_uq_1").on(table.id, table.tenant_id),
		check("document_revision_ck_0", sql`(import_format = ANY (ARRAY['text'::text, 'docx'::text]))`),
		check("document_revision_ck_1", sql`(import_state = ANY (ARRAY['ready'::text, 'failed'::text]))`),
		check("document_revision_ck_2", sql`(tenant_id <> '00000000-0000-0000-0000-000000000000'::uuid)`),
		index("document_revision_ref_0").using("btree", table.tenant_id.asc().nullsLast()),
		index("document_revision_ref_1").using(
			"btree",
			table.document_id.asc().nullsLast(),
			table.tenant_id.asc().nullsLast(),
		),
		index("document_revision_ref_2").using(
			"btree",
			table.import_object_id.asc().nullsLast(),
			table.tenant_id.asc().nullsLast(),
		),
	],
);
export const early_access_attempt = pgTable(
	"early_access_attempt",
	{
		created_at: timestamp("created_at", { withTimezone: true, mode: "date" })
			.notNull()
			.default(sql`clock_timestamp()`),
		email: text("email").notNull(),
		ip_key: text("ip_key").notNull(),
	},
	(table): PgTableExtraConfigValue[] => [
		index("early_access_attempt_email").using(
			"btree",
			table.email.asc().nullsLast(),
			table.created_at.asc().nullsLast(),
		),
		index("early_access_attempt_ip").using("btree", table.ip_key.asc().nullsLast(), table.created_at.asc().nullsLast()),
	],
);
export const early_access_invitation = pgTable(
	"early_access_invitation",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		code: text("code").notNull(),
		max_uses: integer("max_uses").notNull(),
		created_by: uuid("created_by"),
		created_at: timestamp("created_at", { withTimezone: true, mode: "date" })
			.notNull()
			.default(sql`clock_timestamp()`),
		expires_at: timestamp("expires_at", { withTimezone: true, mode: "date" }).notNull(),
		revoked_at: timestamp("revoked_at", { withTimezone: true, mode: "date" }),
	},
	(table): PgTableExtraConfigValue[] => [
		primaryKey({ name: "early_access_invitation_pkey", columns: [table.id] }),
		unique("early_access_invitation_code_key").on(table.code),
		foreignKey({
			name: "early_access_invitation_created_by_fk",
			columns: [table.created_by],
			foreignColumns: [account.id],
		})
			.onDelete("set null")
			.onUpdate("no action"),
		check("early_access_invitation_code", sql`(code ~ '^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$'::text)`),
		check("early_access_invitation_uses", sql`((max_uses >= 1) AND (max_uses <= 500))`),
		check("early_access_invitation_expiry", sql`(expires_at > created_at)`),
		check("early_access_invitation_revoked", sql`((revoked_at IS NULL) OR (revoked_at >= created_at))`),
	],
);
export const early_access_invitation_use = pgTable(
	"early_access_invitation_use",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		invitation_id: uuid("invitation_id").notNull(),
		account_id: uuid("account_id"),
		used_at: timestamp("used_at", { withTimezone: true, mode: "date" })
			.notNull()
			.default(sql`clock_timestamp()`),
	},
	(table): PgTableExtraConfigValue[] => [
		primaryKey({ name: "early_access_invitation_use_pkey", columns: [table.id] }),
		unique("early_access_invitation_use_account_key").on(table.account_id),
		foreignKey({
			name: "early_access_invitation_use_invitation_fk",
			columns: [table.invitation_id],
			foreignColumns: [early_access_invitation.id],
		})
			.onDelete("cascade")
			.onUpdate("no action"),
		foreignKey({
			name: "early_access_invitation_use_account_fk",
			columns: [table.account_id],
			foreignColumns: [account.id],
		})
			.onDelete("set null")
			.onUpdate("no action"),
		index("early_access_invitation_use_invitation").using("btree", table.invitation_id.asc().nullsLast()),
	],
);
export const organization_code = pgTable(
	"organization_code",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		organization_id: uuid("organization_id").notNull(),
		code: text("code").notNull(),
		max_uses: integer("max_uses").notNull(),
		created_by: uuid("created_by"),
		created_at: timestamp("created_at", { withTimezone: true, mode: "date" })
			.notNull()
			.default(sql`clock_timestamp()`),
		expires_at: timestamp("expires_at", { withTimezone: true, mode: "date" }).notNull(),
		revoked_at: timestamp("revoked_at", { withTimezone: true, mode: "date" }),
	},
	(table): PgTableExtraConfigValue[] => [
		primaryKey({ name: "organization_code_pkey", columns: [table.id] }),
		unique("organization_code_code_key").on(table.code),
		foreignKey({
			name: "organization_code_organization_fk",
			columns: [table.organization_id],
			foreignColumns: [organization.id],
		})
			.onDelete("cascade")
			.onUpdate("no action"),
		foreignKey({
			name: "organization_code_created_by_fk",
			columns: [table.created_by],
			foreignColumns: [account.id],
		})
			.onDelete("set null")
			.onUpdate("no action"),
		check("organization_code_code", sql`(code ~ '^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$'::text)`),
		check("organization_code_uses", sql`((max_uses >= 2) AND (max_uses <= 500))`),
		check("organization_code_expiry", sql`(expires_at > created_at)`),
		check("organization_code_revoked", sql`((revoked_at IS NULL) OR (revoked_at >= created_at))`),
		index("organization_code_organization").using("btree", table.organization_id.asc().nullsLast()),
	],
);
export const organization_code_use = pgTable(
	"organization_code_use",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		code_id: uuid("code_id").notNull(),
		account_id: uuid("account_id"),
		used_at: timestamp("used_at", { withTimezone: true, mode: "date" })
			.notNull()
			.default(sql`clock_timestamp()`),
		affiliation_id: uuid("affiliation_id"),
	},
	(table): PgTableExtraConfigValue[] => [
		primaryKey({ name: "organization_code_use_pkey", columns: [table.id] }),
		unique("organization_code_use_account_key").on(table.account_id),
		foreignKey({
			name: "organization_code_use_code_fk",
			columns: [table.code_id],
			foreignColumns: [organization_code.id],
		})
			.onDelete("cascade")
			.onUpdate("no action"),
		foreignKey({
			name: "organization_code_use_account_fk",
			columns: [table.account_id],
			foreignColumns: [account.id],
		})
			.onDelete("set null")
			.onUpdate("no action"),
		foreignKey({
			name: "organization_code_use_affiliation_fk",
			columns: [table.affiliation_id],
			foreignColumns: [affiliation.id],
		})
			.onDelete("set null")
			.onUpdate("no action"),
		index("organization_code_use_code").using("btree", table.code_id.asc().nullsLast()),
		index("organization_code_use_affiliation").using("btree", table.affiliation_id.asc().nullsLast()),
	],
);
export const early_access_request = pgTable(
	"early_access_request",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		created_at: timestamp("created_at", { withTimezone: true, mode: "date" })
			.notNull()
			.default(sql`clock_timestamp()`),
		kind: text("kind", { enum: ["planter", "network"] }).notNull(),
		email: text("email").notNull(),
		data: jsonb("data").notNull(),
		ip_address: inet("ip_address"),
		mail_payload: jsonb("mail_payload").notNull(),
		mail_id: text("mail_id"),
		mailed_at: timestamp("mailed_at", { withTimezone: true, mode: "date" }),
	},
	(table): PgTableExtraConfigValue[] => [
		primaryKey({ name: "early_access_request_pkey", columns: [table.id] }),
		check("early_access_request_check", sql`((mail_id IS NULL) = (mailed_at IS NULL))`),
		check("early_access_request_email_check", sql`(email = lower(btrim(email)))`),
		check("early_access_request_kind_check", sql`(kind = ANY (ARRAY['planter'::text, 'network'::text]))`),
		index("early_access_request_duplicate").using(
			"btree",
			table.email.asc().nullsLast(),
			table.kind.asc().nullsLast(),
			table.created_at.desc().nullsFirst(),
		),
		index("early_access_request_retention").using("btree", table.created_at.asc().nullsLast()),
	],
);
export const file_object = pgTable(
	"file_object",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		tenant_id: uuid("tenant_id").notNull(),
		purpose: text("purpose", {
			enum: [
				"avatar",
				"person_photo",
				"commitment",
				"generated",
				"native_import",
				"assistant_staging",
				"communication_attachment",
				"brand_asset",
			],
		}).notNull(),
		opaque_key: text("opaque_key").notNull(),
		media_type: text("media_type").notNull(),
		max_bytes: int64("max_bytes").notNull(),
		byte_count: int64("byte_count"),
		sha256: text("sha256"),
		state: text("state", { enum: ["pending", "ready", "failed", "cleanup", "purged"] }).notNull(),
		upload_key: text("upload_key").notNull(),
		expires_at: timestamp("expires_at", { withTimezone: true, mode: "date" }),
		claim_generation: int64("claim_generation").notNull(),
		purge_requested_at: timestamp("purge_requested_at", { withTimezone: true, mode: "date" }),
		purged_at: timestamp("purged_at", { withTimezone: true, mode: "date" }),
		revision: int64("revision")
			.notNull()
			.default(sql`1`),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({ name: "file_object_fk_0", columns: [table.tenant_id], foreignColumns: [tenant.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "file_object_fk_1",
			columns: [table.id, table.tenant_id],
			foreignColumns: [record.id, record.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "file_object_pkey", columns: [table.id] }),
		unique("file_object_uq_0").on(table.opaque_key),
		unique("file_object_uq_1").on(table.upload_key),
		unique("file_object_uq_2").on(table.id, table.tenant_id),
		check(
			"file_limits",
			sql`((max_bytes > 0) AND (claim_generation >= 0) AND ((sha256 IS NULL) OR (sha256 ~ '^[0-9a-f]{64}$'::text)))`,
		),
		check("file_object_ck_0", sql`(revision >= 1)`),
		check(
			"file_object_ck_1",
			sql`(purpose = ANY (ARRAY['avatar'::text, 'person_photo'::text, 'commitment'::text, 'generated'::text, 'native_import'::text, 'assistant_staging'::text, 'communication_attachment'::text, 'brand_asset'::text]))`,
		),
		check(
			"file_object_ck_2",
			sql`(state = ANY (ARRAY['pending'::text, 'ready'::text, 'failed'::text, 'cleanup'::text, 'purged'::text]))`,
		),
		check("file_object_ck_3", sql`((byte_count IS NULL) OR ((byte_count >= 1) AND (byte_count <= max_bytes)))`),
		check("file_object_ck_4", sql`((state <> 'ready'::text) OR ((byte_count IS NOT NULL) AND (sha256 IS NOT NULL)))`),
		check("file_object_ck_5", sql`(tenant_id <> '00000000-0000-0000-0000-000000000000'::uuid)`),
		check("opaque_private_key", sql`(opaque_key ~ '^private/[0-9a-f-]{36}/[0-9a-f-]{36}$'::text)`),
		check("private_key_owner", sql`((split_part(opaque_key, '/'::text, 2))::uuid = tenant_id)`),
		index("file_object_ref_0").using("btree", table.tenant_id.asc().nullsLast()),
	],
);
export const four_cs = pgTable(
	"four_cs",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		plant_id: uuid("plant_id").notNull(),
		person_id: uuid("person_id").notNull(),
		assessed_on: date("assessed_on", { mode: "string" }).notNull(),
		recorded_at: timestamp("recorded_at", { withTimezone: true, mode: "date" }).notNull(),
		committed: integer("committed").notNull(),
		compelled: integer("compelled").notNull(),
		contagious: integer("contagious").notNull(),
		courageous: integer("courageous").notNull(),
		committed_notes: text("committed_notes"),
		compelled_notes: text("compelled_notes"),
		contagious_notes: text("contagious_notes"),
		courageous_notes: text("courageous_notes"),
		revision: int64("revision")
			.notNull()
			.default(sql`1`),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({ name: "four_cs_fk_0", columns: [table.plant_id], foreignColumns: [plant.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "four_cs_fk_1",
			columns: [table.person_id, table.plant_id],
			foreignColumns: [person.id, person.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "four_cs_fk_2",
			columns: [table.id, table.plant_id],
			foreignColumns: [record.id, record.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "four_cs_pkey", columns: [table.id] }),
		unique("four_cs_uq_0").on(table.id, table.plant_id),
		check("four_cs_ck_0", sql`(revision >= 1)`),
		check("four_cs_ck_1", sql`((committed >= 1) AND (committed <= 5))`),
		check("four_cs_ck_2", sql`((compelled >= 1) AND (compelled <= 5))`),
		check("four_cs_ck_3", sql`((contagious >= 1) AND (contagious <= 5))`),
		check("four_cs_ck_4", sql`((courageous >= 1) AND (courageous <= 5))`),
		index("four_cs_ref_0").using("btree", table.plant_id.asc().nullsLast()),
		index("four_cs_ref_1").using("btree", table.person_id.asc().nullsLast(), table.plant_id.asc().nullsLast()),
	],
);
export const generated_document = pgTable(
	"generated_document",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		tenant_id: uuid("tenant_id").notNull(),
		creator_account_id: uuid("creator_account_id"),
		template_id: text("template_id").notNull(),
		template_version: text("template_version").notNull(),
		saved_template_name: text("saved_template_name").notNull(),
		renderer_version: text("renderer_version").notNull(),
		format: text("format", { enum: ["pdf", "docx", "xlsx"] }).notNull(),
		object_id: uuid("object_id").notNull(),
		inputs: jsonb("inputs").notNull(),
		download_name: text("download_name").notNull(),
		generated_at: timestamp("generated_at", { withTimezone: true, mode: "date" }).notNull(),
		request_key: text("request_key"),
		revision: int64("revision")
			.notNull()
			.default(sql`1`),
		source_document_id: uuid("source_document_id"),
		source_revision_id: uuid("source_revision_id"),
		theme_kind: text("theme_kind", { enum: ["church", "everyfield-neutral"] }),
		theme_primary: text("theme_primary"),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({ name: "generated_document_fk_0", columns: [table.tenant_id], foreignColumns: [tenant.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "generated_document_fk_1",
			columns: [table.creator_account_id],
			foreignColumns: [account.id],
		})
			.onDelete("set null")
			.onUpdate("no action"),
		foreignKey({
			name: "generated_document_fk_2",
			columns: [table.object_id, table.tenant_id],
			foreignColumns: [file_object.id, file_object.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "generated_document_fk_3",
			columns: [table.id, table.tenant_id],
			foreignColumns: [record.id, record.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "generated_document_source_document_fk",
			columns: [table.source_document_id, table.tenant_id],
			foreignColumns: [document.id, document.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "generated_document_source_revision_fk",
			columns: [table.source_revision_id, table.tenant_id],
			foreignColumns: [document_revision.id, document_revision.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "generated_document_pkey", columns: [table.id] }),
		unique("generated_document_uq_0").on(table.id, table.tenant_id),
		unique("generated_document_uq_1").on(table.object_id),
		uniqueIndex("generated_document_uq_2")
			.using("btree", table.tenant_id.asc().nullsLast(), table.request_key.asc().nullsLast())
			.where(sql`(request_key IS NOT NULL)`),
		check("generated_document_ck_0", sql`(revision >= 1)`),
		check("generated_document_ck_1", sql`(format = ANY (ARRAY['pdf'::text, 'docx'::text, 'xlsx'::text]))`),
		check("generated_document_ck_2", sql`(tenant_id <> '00000000-0000-0000-0000-000000000000'::uuid)`),
		check("generated_document_ck_3", sql`(octet_length(inputs::text) <= 65536)`),
		check(
			"generated_document_source",
			sql`((source_document_id IS NULL) = (source_revision_id IS NULL)) AND ((source_document_id IS NULL) = (theme_kind IS NULL)) AND ((theme_primary IS NULL) OR (theme_primary ~ '^#[0-9A-F]{6}$'::text))`,
		),
		index("generated_document_ref_0").using("btree", table.tenant_id.asc().nullsLast()),
		index("generated_document_ref_1").using(
			"btree",
			table.tenant_id.asc().nullsLast(),
			table.generated_at.desc().nullsFirst(),
		),
		index("generated_document_ref_2").using(
			"btree",
			table.object_id.asc().nullsLast(),
			table.tenant_id.asc().nullsLast(),
		),
		index("generated_document_source_ref").using(
			"btree",
			table.source_document_id.asc().nullsLast(),
			table.tenant_id.asc().nullsLast(),
		),
		index("generated_document_source_revision_ref").using(
			"btree",
			table.source_revision_id.asc().nullsLast(),
			table.tenant_id.asc().nullsLast(),
		),
	],
);
export const household = pgTable(
	"household",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		plant_id: uuid("plant_id").notNull(),
		name: text("name").notNull(),
		street: text("street"),
		city: text("city"),
		state_province: text("state_province"),
		postal_code: text("postal_code"),
		country: text("country"),
		revision: int64("revision")
			.notNull()
			.default(sql`1`),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({ name: "household_fk_0", columns: [table.plant_id], foreignColumns: [plant.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "household_fk_1",
			columns: [table.id, table.plant_id],
			foreignColumns: [record.id, record.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "household_pkey", columns: [table.id] }),
		unique("household_uq_0").on(table.id, table.plant_id),
		check("household_ck_0", sql`(revision >= 1)`),
		index("household_ref_0").using("btree", table.plant_id.asc().nullsLast()),
	],
);
export const identity_proof = pgTable(
	"identity_proof",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		account_id: uuid("account_id").notNull(),
		purpose: text("purpose", { enum: ["email_change", "deletion_cancel"] }).notNull(),
		token_hash: text("token_hash").notNull(),
		proposed_email: text("proposed_email"),
		deletion_subject_id: uuid("deletion_subject_id"),
		request_revision: integer("request_revision"),
		expires_at: timestamp("expires_at", { withTimezone: true, mode: "date" }).notNull(),
		consumed_at: timestamp("consumed_at", { withTimezone: true, mode: "date" }),
		superseded_at: timestamp("superseded_at", { withTimezone: true, mode: "date" }),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({ name: "identity_proof_fk_0", columns: [table.account_id], foreignColumns: [account.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "identity_proof_fk_1",
			columns: [table.deletion_subject_id],
			foreignColumns: [lifecycle_witness.id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "identity_proof_pkey", columns: [table.id] }),
		unique("identity_proof_uq_0").on(table.id, table.account_id),
		unique("identity_proof_uq_1").on(table.token_hash),
		check("identity_proof_ck_0", sql`(purpose = ANY (ARRAY['email_change'::text, 'deletion_cancel'::text]))`),
		check("identity_proof_ck_1", sql`((purpose = 'email_change'::text) = (proposed_email IS NOT NULL))`),
		check("identity_proof_ck_2", sql`((purpose = 'deletion_cancel'::text) = (deletion_subject_id IS NOT NULL))`),
		index("identity_proof_ref_1").using("btree", table.deletion_subject_id.asc().nullsLast()),
		uniqueIndex("identity_proof_uq_2")
			.using("btree", table.account_id.asc().nullsLast(), table.purpose.asc().nullsLast())
			.where(sql`((consumed_at IS NULL) AND (superseded_at IS NULL))`),
	],
);
export const interview = pgTable(
	"interview",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		plant_id: uuid("plant_id").notNull(),
		person_id: uuid("person_id").notNull(),
		interviewed_on: date("interviewed_on", { mode: "string" }).notNull(),
		recorded_at: timestamp("recorded_at", { withTimezone: true, mode: "date" }).notNull(),
		maturity: text("maturity", { enum: ["pass", "fail", "concern"] }).notNull(),
		gifted: text("gifted", { enum: ["pass", "fail", "concern"] }).notNull(),
		chemistry: text("chemistry", { enum: ["pass", "fail", "concern"] }).notNull(),
		right_reasons: text("right_reasons", { enum: ["pass", "fail", "concern"] }).notNull(),
		season: text("season", { enum: ["pass", "fail", "concern"] }).notNull(),
		maturity_notes: text("maturity_notes"),
		gifted_notes: text("gifted_notes"),
		chemistry_notes: text("chemistry_notes"),
		right_reasons_notes: text("right_reasons_notes"),
		season_notes: text("season_notes"),
		result: text("result", { enum: ["qualified", "qualified_with_notes", "not_qualified", "follow_up"] }).notNull(),
		next_steps: text("next_steps"),
		revision: int64("revision")
			.notNull()
			.default(sql`1`),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({ name: "interview_fk_0", columns: [table.plant_id], foreignColumns: [plant.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "interview_fk_1",
			columns: [table.person_id, table.plant_id],
			foreignColumns: [person.id, person.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "interview_fk_2",
			columns: [table.id, table.plant_id],
			foreignColumns: [record.id, record.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "interview_pkey", columns: [table.id] }),
		unique("interview_uq_0").on(table.id, table.plant_id),
		check("interview_ck_0", sql`(revision >= 1)`),
		check("interview_ck_1", sql`(maturity = ANY (ARRAY['pass'::text, 'fail'::text, 'concern'::text]))`),
		check("interview_ck_2", sql`(gifted = ANY (ARRAY['pass'::text, 'fail'::text, 'concern'::text]))`),
		check("interview_ck_3", sql`(chemistry = ANY (ARRAY['pass'::text, 'fail'::text, 'concern'::text]))`),
		check("interview_ck_4", sql`(right_reasons = ANY (ARRAY['pass'::text, 'fail'::text, 'concern'::text]))`),
		check("interview_ck_5", sql`(season = ANY (ARRAY['pass'::text, 'fail'::text, 'concern'::text]))`),
		check(
			"interview_ck_6",
			sql`(result = ANY (ARRAY['qualified'::text, 'qualified_with_notes'::text, 'not_qualified'::text, 'follow_up'::text]))`,
		),
		index("interview_ref_0").using("btree", table.plant_id.asc().nullsLast()),
		index("interview_ref_1").using("btree", table.person_id.asc().nullsLast(), table.plant_id.asc().nullsLast()),
	],
);
export const invitation = pgTable(
	"invitation",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		tenant_id: uuid("tenant_id").notNull(),
		purpose: text("purpose", {
			enum: [
				"seat",
				"plant_church",
				"plant_network",
				"church_network",
				"discovery_church",
				"discovery_network",
				"residency_link",
			],
		}).notNull(),
		recipient_email: text("recipient_email").notNull(),
		inviter_id: uuid("inviter_id"),
		role: text("role", { enum: ["admin", "member"] }),
		token_hash: text("token_hash").notNull(),
		state: text("state", { enum: ["pending", "accepted", "declined", "expired", "revoked"] }).notNull(),
		created_at: timestamp("created_at", { withTimezone: true, mode: "date" }).notNull(),
		resent_at: timestamp("resent_at", { withTimezone: true, mode: "date" }),
		acted_at: timestamp("acted_at", { withTimezone: true, mode: "date" }),
		accepted_account_id: uuid("accepted_account_id"),
		revision: int64("revision")
			.notNull()
			.default(sql`1`),
		resident_person_id: uuid("resident_person_id"),
		inviter_description: text("inviter_description").notNull().default("EveryField invitation"),
		code: text("code"),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({ name: "invitation_fk_0", columns: [table.tenant_id], foreignColumns: [tenant.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "invitation_fk_1", columns: [table.inviter_id], foreignColumns: [account.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "invitation_fk_2", columns: [table.accepted_account_id], foreignColumns: [account.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "invitation_fk_3",
			columns: [table.id, table.tenant_id],
			foreignColumns: [record.id, record.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "invitation_fk_4",
			columns: [table.resident_person_id, table.tenant_id],
			foreignColumns: [person.id, person.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "invitation_pkey", columns: [table.id] }),
		unique("invitation_uq_0").on(table.token_hash),
		unique("invitation_uq_2").on(table.id, table.tenant_id),
		check("invitation_ck_0", sql`(revision >= 1)`),
		check(
			"invitation_ck_1",
			sql`(purpose = ANY (ARRAY['seat'::text, 'plant_church'::text, 'plant_network'::text, 'church_network'::text, 'discovery_church'::text, 'discovery_network'::text, 'residency_link'::text]))`,
		),
		check(
			"invitation_ck_2",
			sql`(state = ANY (ARRAY['pending'::text, 'accepted'::text, 'declined'::text, 'expired'::text, 'revoked'::text]))`,
		),
		check("invitation_ck_3", sql`(role = ANY (ARRAY['admin'::text, 'member'::text]))`),
		check("invitation_ck_4", sql`((purpose = 'seat'::text) = (role IS NOT NULL))`),
		check("invitation_ck_5", sql`(tenant_id <> '00000000-0000-0000-0000-000000000000'::uuid)`),
		check("invitation_ck_6", sql`((purpose = 'residency_link'::text) = (resident_person_id IS NOT NULL))`),
		check(
			"invitation_code",
			sql`((code IS NULL) OR ((purpose = 'seat'::text) AND (code ~ '^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$'::text)))`,
		),
		index("invitation_ref_1").using("btree", table.inviter_id.asc().nullsLast()),
		index("invitation_ref_2").using("btree", table.accepted_account_id.asc().nullsLast()),
		index("invitation_ref_4").using(
			"btree",
			table.resident_person_id.asc().nullsLast(),
			table.tenant_id.asc().nullsLast(),
		),
		uniqueIndex("invitation_uq_1")
			.using("btree", table.tenant_id.asc().nullsLast(), table.recipient_email.asc().nullsLast())
			.where(sql`(state = 'pending'::text)`),
	],
);
export const job = pgTable(
	"job",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		tenant_id: uuid("tenant_id").notNull(),
		kind: text("kind", {
			enum: [
				"mail",
				"notification",
				"digest",
				"object_cleanup",
				"lifecycle_purge",
				"assistant_turn",
				"people_import",
				"evry_effect",
				"feedback_publication",
				"assessment",
				"wiki_embedding",
			],
		}).notNull(),
		subject_record_id: uuid("subject_record_id"),
		producer_key: text("producer_key").notNull(),
		source_revision: int64("source_revision"),
		state: text("state", {
			enum: ["ready", "claimed", "retry_wait", "reconcile", "succeeded", "failed", "cancelled", "superseded"],
		}).notNull(),
		eligible_at: timestamp("eligible_at", { withTimezone: true, mode: "date" }).notNull(),
		attempt_count: integer("attempt_count").notNull(),
		max_attempts: integer("max_attempts").notNull(),
		lease_owner: text("lease_owner"),
		lease_until: timestamp("lease_until", { withTimezone: true, mode: "date" }),
		claim_generation: int64("claim_generation").notNull(),
		checkpoint_key: text("checkpoint_key"),
		next_attempt_at: timestamp("next_attempt_at", { withTimezone: true, mode: "date" }),
		error_code: text("error_code"),
		finished_at: timestamp("finished_at", { withTimezone: true, mode: "date" }),
		revision: int64("revision")
			.notNull()
			.default(sql`1`),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({ name: "job_fk_0", columns: [table.tenant_id], foreignColumns: [tenant.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "job_fk_1", columns: [table.subject_record_id], foreignColumns: [record.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "job_fk_2",
			columns: [table.id, table.tenant_id],
			foreignColumns: [record.id, record.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "job_pkey", columns: [table.id] }),
		unique("job_uq_0").on(table.kind, table.subject_record_id, table.producer_key),
		unique("job_uq_2").on(table.id, table.tenant_id),
		check("job_ck_0", sql`(revision >= 1)`),
		check(
			"job_ck_1",
			sql`(kind = ANY (ARRAY['mail'::text, 'notification'::text, 'digest'::text, 'object_cleanup'::text, 'lifecycle_purge'::text, 'assistant_turn'::text, 'people_import'::text, 'evry_effect'::text, 'feedback_publication'::text, 'assessment'::text, 'wiki_embedding'::text]))`,
		),
		check(
			"job_ck_2",
			sql`(state = ANY (ARRAY['ready'::text, 'claimed'::text, 'retry_wait'::text, 'reconcile'::text, 'succeeded'::text, 'failed'::text, 'cancelled'::text, 'superseded'::text]))`,
		),
		check("job_ck_3", sql`((attempt_count >= 0) AND (max_attempts >= 1))`),
		check("job_ck_4", sql`(claim_generation >= 0)`),
		check("job_ck_5", sql`((lease_owner IS NULL) = (lease_until IS NULL))`),
		check("job_ck_6", sql`((subject_record_id IS NOT NULL) OR (producer_key = 'sweep'::text))`),
		check(
			"job_ck_7",
			sql`((tenant_id <> '00000000-0000-0000-0000-000000000000'::uuid) OR (kind = ANY (ARRAY['mail'::text, 'object_cleanup'::text, 'lifecycle_purge'::text])))`,
		),
		index("job_ref_1").using("btree", table.subject_record_id.asc().nullsLast()),
		uniqueIndex("job_uq_1")
			.using("btree", table.tenant_id.asc().nullsLast(), table.kind.asc().nullsLast())
			.where(sql`(producer_key = 'sweep'::text)`),
	],
);
export const launch = pgTable(
	"launch",
	{
		plant_id: uuid("plant_id").notNull(),
		target_date: date("target_date", { mode: "string" }),
		actual_date: date("actual_date", { mode: "string" }),
		status: text("status", { enum: ["planning", "scheduled", "postponed", "completed"] }).notNull(),
		attendance: integer("attendance"),
		decisions: integer("decisions"),
		reference_version_id: uuid("reference_version_id"),
		revision: int64("revision")
			.notNull()
			.default(sql`1`),
		outcome_note: text("outcome_note"),
		outcome_recorded_at: timestamp("outcome_recorded_at", { withTimezone: true, mode: "date" }),
		outcome_recorded_by: uuid("outcome_recorded_by"),
		gathering_path: text("gathering_path", { enum: ["launch_sunday", "milestone"] })
			.notNull()
			.default("launch_sunday"),
		gathering_organization_id: uuid("gathering_organization_id"),
		gathering_reached_on: date("gathering_reached_on", { mode: "string" }),
		gathering_reached_name: text("gathering_reached_name"),
		gathering_note: text("gathering_note"),
		team_goal: integer("team_goal"),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({ name: "launch_fk_0", columns: [table.plant_id], foreignColumns: [plant.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "launch_fk_1", columns: [table.reference_version_id], foreignColumns: [reference_version.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "launch_pkey", columns: [table.plant_id] }),
		check("launch_ck_0", sql`(revision >= 1)`),
		check(
			"launch_ck_1",
			sql`(status = ANY (ARRAY['planning'::text, 'scheduled'::text, 'postponed'::text, 'completed'::text]))`,
		),
		check("launch_ck_2", sql`((attendance IS NULL) OR ((attendance >= 0) AND (attendance <= 1000000)))`),
		check("launch_ck_3", sql`((decisions IS NULL) OR ((decisions >= 0) AND (decisions <= 1000000)))`),
		check("launch_ck_4", sql`((status <> 'postponed'::text) OR (target_date IS NULL))`),
		check("launch_outcome_note", sql`((outcome_note IS NULL) OR (length(outcome_note) <= 10000))`),
		check("launch_outcome_recorded", sql`((actual_date IS NULL) = (outcome_recorded_at IS NULL))`),
		foreignKey({
			name: "launch_outcome_recorded_by",
			columns: [table.outcome_recorded_by],
			foreignColumns: [account.id],
		})
			.onDelete("set null")
			.onUpdate("no action"),
		index("launch_ref_1").using("btree", table.reference_version_id.asc().nullsLast()),
		index("launch_outcome_recorded_by_idx").using("btree", table.outcome_recorded_by.asc().nullsLast()),
		check("launch_gathering_path", sql`(gathering_path = ANY (ARRAY['launch_sunday'::text, 'milestone'::text]))`),
		check(
			"launch_gathering_sunday",
			sql`((gathering_path = 'milestone'::text) OR ((gathering_organization_id IS NULL) AND (gathering_reached_on IS NULL)))`,
		),
		check(
			"launch_gathering_reached",
			sql`(((gathering_reached_on IS NULL) = (gathering_reached_name IS NULL)) AND ((gathering_reached_on IS NOT NULL) OR (gathering_note IS NULL)))`,
		),
		check(
			"launch_gathering_lengths",
			sql`(((gathering_reached_name IS NULL) OR (length(gathering_reached_name) <= 120)) AND ((gathering_note IS NULL) OR (length(gathering_note) <= 2000)))`,
		),
		foreignKey({
			name: "launch_gathering_organization",
			columns: [table.gathering_organization_id],
			foreignColumns: [organization.id],
		})
			.onDelete("set null")
			.onUpdate("no action"),
		index("launch_gathering_organization_idx").using("btree", table.gathering_organization_id.asc().nullsLast()),
		check("launch_team_goal", sql`((team_goal IS NULL) OR ((team_goal >= 1) AND (team_goal <= 10000)))`),
	],
);
export const launch_milestone = pgTable(
	"launch_milestone",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		plant_id: uuid("plant_id").notNull(),
		source_version_id: uuid("source_version_id"),
		title: text("title").notNull(),
		description: text("description"),
		area: text("area", { enum: ["operations", "launch_team", "promotion"] }).notNull(),
		position: integer("position").notNull(),
		completed_at: timestamp("completed_at", { withTimezone: true, mode: "date" }),
		removed_at: timestamp("removed_at", { withTimezone: true, mode: "date" }),
		revision: int64("revision")
			.notNull()
			.default(sql`1`),
		template_key: text("template_key").notNull(),
		completed_by: uuid("completed_by"),
		completed_task_ids: uuid("completed_task_ids")
			.array()
			.notNull()
			.default(sql`'{}'::uuid[]`),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({
			name: "launch_milestone_fk_0",
			columns: [table.source_version_id],
			foreignColumns: [reference_version.id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "launch_milestone_fk_1",
			columns: [table.id, table.plant_id],
			foreignColumns: [record.id, record.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "launch_milestone_fk_2", columns: [table.plant_id], foreignColumns: [launch.plant_id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "launch_milestone_fk_3", columns: [table.completed_by], foreignColumns: [account.id] })
			.onDelete("set null")
			.onUpdate("no action"),
		primaryKey({ name: "launch_milestone_pkey", columns: [table.id] }),
		unique("launch_milestone_uq_0").on(table.id, table.plant_id),
		unique("launch_milestone_uq_1").on(table.plant_id, table.template_key),
		check("launch_milestone_ck_0", sql`(revision >= 1)`),
		check(
			"launch_milestone_ck_1",
			sql`(area = ANY (ARRAY['operations'::text, 'launch_team'::text, 'promotion'::text]))`,
		),
		check("launch_milestone_ck_2", sql`((completed_by IS NULL) OR (completed_at IS NOT NULL))`),
		index("launch_milestone_ref_0").using("btree", table.source_version_id.asc().nullsLast()),
		index("launch_milestone_ref_1").using("btree", table.completed_by.asc().nullsLast()),
	],
);
export const launch_guest = pgTable(
	"launch_guest",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		plant_id: uuid("plant_id").notNull(),
		person_id: uuid("person_id").notNull(),
		recorded_at: timestamp("recorded_at", { withTimezone: true, mode: "date" })
			.notNull()
			.default(sql`clock_timestamp()`),
		recorded_by: uuid("recorded_by"),
		revision: int64("revision")
			.notNull()
			.default(sql`1`),
	},
	(t): PgTableExtraConfigValue[] => [
		primaryKey({ name: "launch_guest_pkey", columns: [t.id] }),
		foreignKey({ name: "launch_guest_launch", columns: [t.plant_id], foreignColumns: [launch.plant_id] }).onDelete(
			"cascade",
		),
		foreignKey({
			name: "launch_guest_person",
			columns: [t.person_id, t.plant_id],
			foreignColumns: [person.id, person.tenant_id],
		}).onDelete("cascade"),
		foreignKey({ name: "launch_guest_recorder", columns: [t.recorded_by], foreignColumns: [account.id] }).onDelete(
			"set null",
		),
		check("launch_guest_revision", sql`(revision >= 1)`),
		uniqueIndex("launch_guest_once").on(t.plant_id, t.person_id),
		index("launch_guest_person_idx").on(t.person_id, t.plant_id),
		index("launch_guest_recorder_idx").on(t.recorded_by),
	],
);
export const launch_debrief = pgTable(
	"launch_debrief",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		plant_id: uuid("plant_id").notNull(),
		version: integer("version").notNull(),
		went_well: text("went_well"),
		to_change: text("to_change"),
		operations: text("operations"),
		follow_up_plan: text("follow_up_plan"),
		support_needed: text("support_needed"),
		missing_names: text("missing_names", { enum: ["yes", "no"] }),
		missing_count: integer("missing_count"),
		saved_at: timestamp("saved_at", { withTimezone: true, mode: "date" }).notNull(),
		saved_by: uuid("saved_by"),
		submitted_at: timestamp("submitted_at", { withTimezone: true, mode: "date" }),
		submitted_by: uuid("submitted_by"),
		revision: int64("revision")
			.notNull()
			.default(sql`1`),
	},
	(t): PgTableExtraConfigValue[] => [
		primaryKey({ name: "launch_debrief_pkey", columns: [t.id] }),
		foreignKey({ name: "launch_debrief_launch", columns: [t.plant_id], foreignColumns: [launch.plant_id] }).onDelete(
			"cascade",
		),
		foreignKey({ name: "launch_debrief_saver", columns: [t.saved_by], foreignColumns: [account.id] }).onDelete(
			"set null",
		),
		foreignKey({ name: "launch_debrief_submitter", columns: [t.submitted_by], foreignColumns: [account.id] }).onDelete(
			"set null",
		),
		check("launch_debrief_revision", sql`(revision >= 1)`),
		check("launch_debrief_version", sql`(version >= 1)`),
		check("launch_debrief_missing_names", sql`(missing_names = ANY (ARRAY['yes'::text, 'no'::text]))`),
		check(
			"launch_debrief_missing_count",
			sql`(((missing_names = 'yes'::text) AND ((missing_count IS NULL) OR ((missing_count >= 1) AND (missing_count <= 1000000)))) OR ((missing_names IS DISTINCT FROM 'yes'::text) AND (missing_count IS NULL)))`,
		),
		check(
			"launch_debrief_submitted",
			sql`((submitted_at IS NULL) OR (missing_names = 'no'::text) OR (missing_count IS NOT NULL))`,
		),
		check(
			"launch_debrief_lengths",
			sql`((length(coalesce(went_well, ''::text)) <= 10000) AND (length(coalesce(to_change, ''::text)) <= 10000) AND (length(coalesce(operations, ''::text)) <= 10000) AND (length(coalesce(follow_up_plan, ''::text)) <= 10000) AND (length(coalesce(support_needed, ''::text)) <= 10000))`,
		),
		uniqueIndex("launch_debrief_version_once").on(t.plant_id, t.version),
		uniqueIndex("launch_debrief_one_draft")
			.on(t.plant_id)
			.where(sql`(submitted_at IS NULL)`),
		index("launch_debrief_saver_idx").on(t.saved_by),
		index("launch_debrief_submitter_idx").on(t.submitted_by),
	],
);
export const launch_summary = pgTable(
	"launch_summary",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		plant_id: uuid("plant_id").notNull(),
		version: integer("version").notNull(),
		body: text("body").notNull(),
		source_categories: text("source_categories")
			.array()
			.notNull()
			.default(sql`'{meetings}'::text[]`),
		saved_at: timestamp("saved_at", { withTimezone: true, mode: "date" }).notNull(),
		saved_by: uuid("saved_by"),
		published_at: timestamp("published_at", { withTimezone: true, mode: "date" }),
		published_by: uuid("published_by"),
		revision: int64("revision")
			.notNull()
			.default(sql`1`),
	},
	(t): PgTableExtraConfigValue[] => [
		primaryKey({ name: "launch_summary_pkey", columns: [t.id] }),
		foreignKey({ name: "launch_summary_launch", columns: [t.plant_id], foreignColumns: [launch.plant_id] }).onDelete(
			"cascade",
		),
		foreignKey({ name: "launch_summary_saver", columns: [t.saved_by], foreignColumns: [account.id] }).onDelete(
			"set null",
		),
		foreignKey({ name: "launch_summary_publisher", columns: [t.published_by], foreignColumns: [account.id] }).onDelete(
			"set null",
		),
		check("launch_summary_revision", sql`(revision >= 1)`),
		check("launch_summary_version", sql`(version >= 1)`),
		check("launch_summary_body", sql`((length(btrim(body)) >= 1) AND (length(body) <= 4000))`),
		check(
			"launch_summary_sources",
			sql`((cardinality(source_categories) >= 1) AND (source_categories <@ ARRAY['meetings'::text, 'people'::text, 'tasks'::text, 'ministry'::text]))`,
		),
		uniqueIndex("launch_summary_version_once").on(t.plant_id, t.version),
		uniqueIndex("launch_summary_one_draft")
			.on(t.plant_id)
			.where(sql`(published_at IS NULL)`),
		index("launch_summary_saver_idx").on(t.saved_by),
		index("launch_summary_publisher_idx").on(t.published_by),
	],
);
export const lifecycle_witness = pgTable(
	"lifecycle_witness",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		kind: text("kind", { enum: ["account", "plant", "organization"] }).notNull(),
		opaque_subject_id: uuid("opaque_subject_id").notNull(),
		account_id: uuid("account_id"),
		plant_id: uuid("plant_id"),
		request_id: uuid("request_id"),
		requester_id: uuid("requester_id"),
		request_revision: int64("request_revision").notNull(),
		state: text("state", {
			enum: ["pending_deletion", "purging", "purged", "cancelled"],
		}).notNull(),
		requested_at: timestamp("requested_at", { withTimezone: true, mode: "date" }),
		live_purged_at: timestamp("live_purged_at", { withTimezone: true, mode: "date" }),
		copy_expires_at: timestamp("copy_expires_at", { withTimezone: true, mode: "date" }),
		witness_checkpoint: int64("witness_checkpoint").notNull(),
		cleanup_state: text("cleanup_state", {
			enum: ["not_started", "in_progress", "inaccessible", "confirmed"],
		}).notNull(),
		requester_opaque_id: uuid("requester_opaque_id"),
		cancel_until: timestamp("cancel_until", { withTimezone: true, mode: "date" }),
		cancelled_at: timestamp("cancelled_at", { withTimezone: true, mode: "date" }),
		organization_id: uuid("organization_id"),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({ name: "lifecycle_witness_fk_0", columns: [table.account_id], foreignColumns: [account.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "lifecycle_witness_fk_1", columns: [table.plant_id], foreignColumns: [plant.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "lifecycle_witness_fk_2", columns: [table.requester_id], foreignColumns: [account.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "lifecycle_witness_fk_6", columns: [table.id], foreignColumns: [record.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "lifecycle_witness_fk_7",
			columns: [table.organization_id],
			foreignColumns: [organization.id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "lifecycle_witness_pkey", columns: [table.id] }),
		unique("lifecycle_witness_uq_0").on(table.kind, table.opaque_subject_id),
		check(
			"lifecycle_witness_ck_0",
			sql`(cleanup_state = ANY (ARRAY['not_started'::text, 'in_progress'::text, 'inaccessible'::text, 'confirmed'::text]))`,
		),
		check("lifecycle_witness_ck_1", sql`((plant_id IS NULL) OR (kind = 'plant'::text))`),
		check(
			"lifecycle_witness_ck_11",
			sql`((state <> ALL (ARRAY['pending_deletion'::text, 'purging'::text, 'purged'::text, 'cancelled'::text])) OR ((request_id IS NOT NULL) AND (requested_at IS NOT NULL) AND (cancel_until IS NOT NULL) AND (request_revision >= 1)))`,
		),
		check(
			"lifecycle_witness_ck_12",
			sql`((cancel_until IS NULL) OR ((requested_at IS NOT NULL) AND (cancel_until = (requested_at + '720:00:00'::interval))))`,
		),
		check("lifecycle_witness_ck_13", sql`((state = 'cancelled'::text) = (cancelled_at IS NOT NULL))`),
		check(
			"lifecycle_witness_ck_14",
			sql`((cancelled_at IS NULL) OR ((cancelled_at >= requested_at) AND (cancelled_at < cancel_until)))`,
		),
		check("lifecycle_witness_ck_15", sql`((state = 'purged'::text) = (live_purged_at IS NOT NULL))`),
		check(
			"lifecycle_witness_ck_16",
			sql`((state <> 'purged'::text) OR ((live_purged_at >= cancel_until) AND (copy_expires_at IS NOT NULL)))`,
		),
		check(
			"lifecycle_witness_ck_17",
			sql`((copy_expires_at IS NULL) OR ((live_purged_at IS NOT NULL) AND (copy_expires_at >= live_purged_at)))`,
		),
		check(
			"lifecycle_witness_ck_2",
			sql`((copy_expires_at IS NULL) OR (copy_expires_at <= (live_purged_at + '168:00:00'::interval)))`,
		),
		check("lifecycle_witness_ck_3", sql`(kind = ANY (ARRAY['account'::text, 'plant'::text, 'organization'::text]))`),
		check(
			"lifecycle_witness_ck_4",
			sql`(state = ANY (ARRAY['pending_deletion'::text, 'purging'::text, 'purged'::text, 'cancelled'::text]))`,
		),
		check("lifecycle_witness_ck_6", sql`((account_id IS NULL) OR (kind = 'account'::text))`),
		check("lifecycle_witness_ck_18", sql`((organization_id IS NULL) OR (kind = 'organization'::text))`),
		index("lifecycle_witness_ref_0").using("btree", table.account_id.asc().nullsLast()),
		index("lifecycle_witness_ref_1").using("btree", table.plant_id.asc().nullsLast()),
		index("lifecycle_witness_ref_2").using("btree", table.requester_id.asc().nullsLast()),
	],
);
export const mail = pgTable(
	"mail",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		tenant_id: uuid("tenant_id").notNull(),
		recipient_account_id: uuid("recipient_account_id"),
		recipient_person_id: uuid("recipient_person_id"),
		recipient_address_encrypted: text("recipient_address_encrypted"),
		purpose: text("purpose", {
			enum: [
				"communication",
				"discovery_receipt",
				"email_change",
				"email_verification",
				"notification",
				"oversight_digest",
				"password_reset",
				"planter_digest",
				"relationship_invitation",
				"relationship_receipt",
				"seat_invitation",
			],
		}).notNull(),
		logical_key: text("logical_key").notNull(),
		operation_id: uuid("operation_id"),
		notice_id: uuid("notice_id"),
		payload_hash: text("payload_hash").notNull(),
		audience_hash: text("audience_hash").notNull(),
		frozen_payload: jsonb("frozen_payload"),
		scheduled_at: timestamp("scheduled_at", { withTimezone: true, mode: "date" }),
		state: text("state", {
			enum: ["pending", "dispatched", "unknown", "refused", "accepted", "scheduled", "sent", "cancelled", "failed"],
		}).notNull(),
		provider_message_id: text("provider_message_id"),
		accepted_at: timestamp("accepted_at", { withTimezone: true, mode: "date" }),
		sent_at: timestamp("sent_at", { withTimezone: true, mode: "date" }),
		delivered_at: timestamp("delivered_at", { withTimezone: true, mode: "date" }),
		bounced_at: timestamp("bounced_at", { withTimezone: true, mode: "date" }),
		complained_at: timestamp("complained_at", { withTimezone: true, mode: "date" }),
		opened_at: timestamp("opened_at", { withTimezone: true, mode: "date" }),
		clicked_at: timestamp("clicked_at", { withTimezone: true, mode: "date" }),
		cancel_requested_at: timestamp("cancel_requested_at", { withTimezone: true, mode: "date" }),
		cancel_confirmed_at: timestamp("cancel_confirmed_at", { withTimezone: true, mode: "date" }),
		job_id: uuid("job_id"),
		revision: int64("revision")
			.notNull()
			.default(sql`1`),
		created_at: timestamp("created_at", { withTimezone: true, mode: "date" }).notNull(),
		address_hash: text("address_hash"),
		refusal: text("refusal", { enum: ["unsubscribed", "child", "guardian"] }),
		communication_id: uuid("communication_id"),
		guardian_mail_ids: uuid("guardian_mail_ids").array(),
		guardian_copy: boolean("guardian_copy").notNull().default(false),
	},
	(table): PgTableExtraConfigValue[] => [
		check(
			"mail_refusal",
			sql`((refusal IS NULL) OR ((refusal = ANY (ARRAY['unsubscribed'::text, 'child'::text, 'guardian'::text])) AND (state = 'refused'::text)))`,
		),
		check(
			"mail_guardian",
			sql`((refusal IS NOT DISTINCT FROM 'guardian'::text) = (COALESCE(cardinality(guardian_mail_ids), 0) > 0))`,
		),
		foreignKey({ name: "mail_fk_0", columns: [table.tenant_id], foreignColumns: [tenant.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "mail_fk_1", columns: [table.recipient_account_id], foreignColumns: [account.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "mail_fk_2",
			columns: [table.recipient_person_id, table.tenant_id],
			foreignColumns: [person.id, person.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "mail_fk_3",
			columns: [table.operation_id, table.tenant_id],
			foreignColumns: [audit_event.id, audit_event.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "mail_fk_4",
			columns: [table.notice_id, table.tenant_id],
			foreignColumns: [notice.id, notice.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "mail_fk_5", columns: [table.job_id, table.tenant_id], foreignColumns: [job.id, job.tenant_id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "mail_fk_8",
			columns: [table.communication_id, table.tenant_id],
			foreignColumns: [communication.id, communication.plant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "mail_fk_7",
			columns: [table.id, table.tenant_id],
			foreignColumns: [record.id, record.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "mail_pkey", columns: [table.id] }),
		unique("mail_uq_0").on(table.tenant_id, table.logical_key),
		unique("mail_uq_1").on(table.id, table.tenant_id),
		check("mail_ck_0", sql`(revision >= 1)`),
		check("mail_ck_1", sql`(num_nonnulls(recipient_account_id, recipient_person_id) <= 1)`),
		check(
			"mail_ck_2",
			sql`(state = ANY (ARRAY['pending'::text, 'dispatched'::text, 'unknown'::text, 'refused'::text, 'accepted'::text, 'scheduled'::text, 'sent'::text, 'cancelled'::text, 'failed'::text]))`,
		),
		check("mail_ck_3", sql`((frozen_payload IS NULL) = (recipient_address_encrypted IS NULL))`),
		check(
			"mail_ck_4",
			sql`((frozen_payload IS NOT NULL) OR (state = ANY (ARRAY['unknown'::text, 'refused'::text, 'accepted'::text, 'scheduled'::text, 'sent'::text, 'cancelled'::text, 'failed'::text])))`,
		),
		check("mail_ck_5", sql`((frozen_payload IS NULL) = (address_hash IS NULL))`),
		check(
			"mail_ck_6",
			sql`(purpose = ANY (ARRAY['communication'::text, 'discovery_receipt'::text, 'email_change'::text, 'email_verification'::text, 'notification'::text, 'oversight_digest'::text, 'password_reset'::text, 'planter_digest'::text, 'relationship_invitation'::text, 'relationship_receipt'::text, 'seat_invitation'::text]))`,
		),
		check("mail_ck_7", sql`((tenant_id <> '00000000-0000-0000-0000-000000000000'::uuid) OR (frozen_payload IS NULL))`),
		index("mail_ref_1").using("btree", table.recipient_account_id.asc().nullsLast()),
		index("mail_ref_2").using("btree", table.recipient_person_id.asc().nullsLast(), table.tenant_id.asc().nullsLast()),
		index("mail_ref_3").using("btree", table.operation_id.asc().nullsLast(), table.tenant_id.asc().nullsLast()),
		index("mail_ref_4").using("btree", table.notice_id.asc().nullsLast(), table.tenant_id.asc().nullsLast()),
		index("mail_ref_5").using("btree", table.job_id.asc().nullsLast(), table.tenant_id.asc().nullsLast()),
		index("mail_communication").using(
			"btree",
			table.tenant_id.asc().nullsLast(),
			table.communication_id.asc().nullsLast(),
		),
		index("mail_waiting")
			.using("btree", table.scheduled_at.asc().nullsLast())
			.where(
				sql`((purpose = 'communication'::text) AND (state = ANY (ARRAY['scheduled'::text, 'accepted'::text])) AND (scheduled_at IS NOT NULL))`,
			),
	],
);
export const mail_attempt = pgTable(
	"mail_attempt",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		tenant_id: uuid("tenant_id").notNull(),
		request_id: uuid("request_id").notNull(),
		attempt_number: integer("attempt_number").notNull(),
		claim_generation: int64("claim_generation").notNull(),
		started_at: timestamp("started_at", { withTimezone: true, mode: "date" }).notNull(),
		completed_at: timestamp("completed_at", { withTimezone: true, mode: "date" }),
		outcome: text("outcome", { enum: ["in_flight", "accepted", "refused", "partial", "unknown"] }).notNull(),
		safe_error: text("safe_error"),
		retryable: boolean("retryable"),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({ name: "mail_attempt_fk_0", columns: [table.tenant_id], foreignColumns: [tenant.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "mail_attempt_fk_1",
			columns: [table.request_id, table.tenant_id],
			foreignColumns: [mail_request.id, mail_request.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "mail_attempt_fk_2",
			columns: [table.id, table.tenant_id],
			foreignColumns: [record.id, record.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "mail_attempt_pkey", columns: [table.id] }),
		unique("mail_attempt_uq_0").on(table.request_id, table.attempt_number),
		unique("mail_attempt_uq_1").on(table.id, table.request_id),
		unique("mail_attempt_uq_2").on(table.id, table.tenant_id),
		unique("mail_attempt_uq_3").on(table.id, table.request_id, table.tenant_id),
		check(
			"mail_attempt_ck_0",
			sql`(outcome = ANY (ARRAY['in_flight'::text, 'accepted'::text, 'refused'::text, 'partial'::text, 'unknown'::text]))`,
		),
		index("mail_attempt_ref_0").using("btree", table.tenant_id.asc().nullsLast()),
		index("mail_attempt_ref_1").using("btree", table.request_id.asc().nullsLast(), table.tenant_id.asc().nullsLast()),
	],
);
export const mail_request = pgTable(
	"mail_request",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		tenant_id: uuid("tenant_id").notNull(),
		provider_key: text("provider_key").notNull(),
		request_hash: text("request_hash").notNull(),
		first_dispatched_at: timestamp("first_dispatched_at", { withTimezone: true, mode: "date" }),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({ name: "mail_request_fk_0", columns: [table.tenant_id], foreignColumns: [tenant.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "mail_request_fk_1",
			columns: [table.id, table.tenant_id],
			foreignColumns: [record.id, record.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "mail_request_pkey", columns: [table.id] }),
		unique("mail_request_uq_0").on(table.provider_key),
		unique("mail_request_uq_1").on(table.id, table.tenant_id),
		index("mail_request_ref_0").using("btree", table.tenant_id.asc().nullsLast()),
	],
);
export const mail_request_member = pgTable(
	"mail_request_member",
	{
		request_id: uuid("request_id").notNull(),
		tenant_id: uuid("tenant_id").notNull(),
		mail_id: uuid("mail_id").notNull(),
		position: integer("position").notNull(),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({ name: "mail_request_member_fk_0", columns: [table.tenant_id], foreignColumns: [tenant.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "mail_request_member_fk_1",
			columns: [table.request_id, table.tenant_id],
			foreignColumns: [mail_request.id, mail_request.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "mail_request_member_fk_2",
			columns: [table.mail_id, table.tenant_id],
			foreignColumns: [mail.id, mail.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "mail_request_member_pkey", columns: [table.request_id, table.position] }),
		unique("mail_request_member_uq_0").on(table.request_id, table.mail_id),
		unique("mail_request_member_uq_1").on(table.request_id, table.position, table.tenant_id),
		check("mail_request_member_ck_0", sql`(("position" >= 0) AND ("position" <= 99))`),
		index("mail_request_member_ref_0").using("btree", table.tenant_id.asc().nullsLast()),
		index("mail_request_member_ref_1").using(
			"btree",
			table.request_id.asc().nullsLast(),
			table.tenant_id.asc().nullsLast(),
		),
		index("mail_request_member_ref_2").using(
			"btree",
			table.mail_id.asc().nullsLast(),
			table.tenant_id.asc().nullsLast(),
		),
	],
);
export const meeting = pgTable(
	"meeting",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		plant_id: uuid("plant_id").notNull(),
		type: text("type", { enum: ["vision_meeting", "orientation", "team_meeting", "prelaunch_practice"] }).notNull(),
		subtype: text("subtype", { enum: ["regular", "training", "planning", "special", "rehearsal"] }),
		title: text("title"),
		notes: text("notes"),
		creator_id: uuid("creator_id"),
		local_date: date("local_date", { mode: "string" }).notNull(),
		local_time: time("local_time").notNull(),
		timezone: text("timezone").notNull(),
		starts_at: timestamp("starts_at", { withTimezone: true, mode: "date" }).notNull(),
		resolver_version: text("resolver_version").notNull(),
		actual_occurrence_at: timestamp("actual_occurrence_at", { withTimezone: true, mode: "date" }),
		occurrence_voided_at: timestamp("occurrence_voided_at", { withTimezone: true, mode: "date" }),
		team_id: uuid("team_id"),
		venue_id: uuid("venue_id"),
		venue_name: text("venue_name"),
		venue_address: text("venue_address"),
		vision_number: integer("vision_number"),
		reference_version_id: uuid("reference_version_id"),
		status: text("status", { enum: ["planning", "ready", "in_progress", "completed", "cancelled"] }).notNull(),
		attendance_revision: int64("attendance_revision").notNull(),
		finalized_revision: int64("finalized_revision"),
		finalized_at: timestamp("finalized_at", { withTimezone: true, mode: "date" }),
		revision: int64("revision")
			.notNull()
			.default(sql`1`),
		agenda: jsonb("agenda").notNull().default([]),
		agenda_version: integer("agenda_version"),
		kit_version: integer("kit_version"),
		retired_at: timestamp("retired_at", { withTimezone: true, mode: "date" }),
		evaluation_scores: integer("evaluation_scores").array(),
		evaluation_notes: text("evaluation_notes"),
		evaluated_on: date("evaluated_on", { mode: "string" }),
		evaluated_at: timestamp("evaluated_at", { withTimezone: true, mode: "date" }),
		evaluation_corrected_at: timestamp("evaluation_corrected_at", { withTimezone: true, mode: "date" }),
		evaluation_revision: int64("evaluation_revision"),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({ name: "meeting_fk_0", columns: [table.plant_id], foreignColumns: [plant.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "meeting_fk_1", columns: [table.creator_id], foreignColumns: [account.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "meeting_fk_2",
			columns: [table.team_id, table.plant_id],
			foreignColumns: [team.id, team.plant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "meeting_fk_3",
			columns: [table.venue_id, table.plant_id],
			foreignColumns: [venue.id, venue.plant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "meeting_fk_4", columns: [table.reference_version_id], foreignColumns: [reference_version.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "meeting_fk_5",
			columns: [table.id, table.plant_id],
			foreignColumns: [record.id, record.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "meeting_pkey", columns: [table.id] }),
		unique("meeting_uq_0").on(table.id, table.plant_id),
		check("meeting_ck_0", sql`(revision >= 1)`),
		check(
			"meeting_ck_1",
			sql`(type = ANY (ARRAY['vision_meeting'::text, 'orientation'::text, 'team_meeting'::text, 'prelaunch_practice'::text]))`,
		),
		check(
			"meeting_ck_2",
			sql`(subtype = ANY (ARRAY['regular'::text, 'training'::text, 'planning'::text, 'special'::text, 'rehearsal'::text]))`,
		),
		check(
			"meeting_ck_3",
			sql`(status = ANY (ARRAY['planning'::text, 'ready'::text, 'in_progress'::text, 'completed'::text, 'cancelled'::text]))`,
		),
		check("meeting_ck_4", sql`((type = 'team_meeting'::text) = (team_id IS NOT NULL))`),
		check("meeting_ck_5", sql`((type = 'vision_meeting'::text) OR (vision_number IS NULL))`),
		check(
			"meeting_ck_6",
			sql`((type <> 'prelaunch_practice'::text) OR (status <> 'completed'::text) OR (actual_occurrence_at IS NOT NULL))`,
		),
		check("meeting_timezone_iana", sql`(timezone = ANY (${canonicalZones7}))`),
		check("meeting_ck_7", sql`((type = 'vision_meeting'::text) OR (kit_version IS NULL))`),
		check("meeting_ck_8", sql`(jsonb_typeof(agenda) = 'array'::text)`),
		check(
			"meeting_ck_9",
			sql`((evaluation_scores IS NULL) = (evaluated_at IS NULL) AND (evaluated_at IS NULL) = (evaluated_on IS NULL) AND (evaluated_at IS NULL) = (evaluation_revision IS NULL))`,
		),
		check(
			"meeting_ck_10",
			sql`((evaluation_scores IS NULL) OR ((type = 'vision_meeting'::text) AND (cardinality(evaluation_scores) = 8) AND (1 <= ALL (evaluation_scores)) AND (5 >= ALL (evaluation_scores)) AND (evaluation_revision >= 1)))`,
		),
		index("meeting_ref_1").using("btree", table.creator_id.asc().nullsLast()),
		index("meeting_ref_2").using("btree", table.team_id.asc().nullsLast(), table.plant_id.asc().nullsLast()),
		index("meeting_ref_3").using("btree", table.venue_id.asc().nullsLast(), table.plant_id.asc().nullsLast()),
		index("meeting_ref_4").using("btree", table.reference_version_id.asc().nullsLast()),
		uniqueIndex("meeting_uq_1")
			.using("btree", table.plant_id.asc().nullsLast(), table.vision_number.asc().nullsLast())
			.where(sql`(vision_number IS NOT NULL)`),
	],
);
export const notice = pgTable(
	"notice",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		tenant_id: uuid("tenant_id").notNull(),
		recipient_id: uuid("recipient_id").notNull(),
		category: text("category", {
			enum: [
				"task",
				"meeting",
				"phase",
				"insight",
				"relationship",
				"reference_update",
				"digest",
				"launch",
				"communication",
				"residency",
				"review",
			],
		}).notNull(),
		purpose: text("purpose", {
			enum: [
				"answer_review",
				"communication_unsubscribed",
				"insight_available",
				"launch_milestone",
				"meeting_evaluation",
				"meeting_invitation",
				"meeting_reminder",
				"oversight_digest",
				"phase_offer",
				"phase_transition",
				"planter_digest",
				"reference_update",
				"relationship_decision",
				"relationship_invitation",
				"residency_confirmation",
				"residency_feedback",
				"task_assignment",
				"task_due",
				"up_next",
			],
		}).notNull(),
		logical_key: text("logical_key").notNull(),
		source_record_id: uuid("source_record_id").notNull(),
		source_revision: int64("source_revision").notNull(),
		title: text("title").notNull(),
		safe_body: text("safe_body"),
		eligible_at: timestamp("eligible_at", { withTimezone: true, mode: "date" }).notNull(),
		created_at: timestamp("created_at", { withTimezone: true, mode: "date" }).notNull(),
		schedule_date: date("schedule_date", { mode: "string" }),
		timezone: text("timezone"),
		resolver_version: text("resolver_version"),
		read_at: timestamp("read_at", { withTimezone: true, mode: "date" }),
		archived_at: timestamp("archived_at", { withTimezone: true, mode: "date" }),
		cancelled_at: timestamp("cancelled_at", { withTimezone: true, mode: "date" }),
		revision: int64("revision")
			.notNull()
			.default(sql`1`),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({ name: "notice_fk_0", columns: [table.tenant_id], foreignColumns: [tenant.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "notice_fk_1", columns: [table.recipient_id], foreignColumns: [account.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "notice_fk_2", columns: [table.source_record_id], foreignColumns: [record.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "notice_fk_3",
			columns: [table.id, table.tenant_id],
			foreignColumns: [record.id, record.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "notice_pkey", columns: [table.id] }),
		unique("notice_uq_0").on(table.recipient_id, table.logical_key),
		unique("notice_uq_1").on(table.id, table.tenant_id),
		check("notice_ck_0", sql`(revision >= 1)`),
		check(
			"notice_ck_1",
			sql`(category = ANY (ARRAY['task'::text, 'meeting'::text, 'phase'::text, 'insight'::text, 'relationship'::text, 'reference_update'::text, 'digest'::text, 'launch'::text, 'communication'::text, 'residency'::text, 'review'::text]))`,
		),
		check(
			"notice_ck_2",
			sql`(purpose = ANY (ARRAY['answer_review'::text, 'communication_unsubscribed'::text, 'insight_available'::text, 'launch_milestone'::text, 'meeting_evaluation'::text, 'meeting_invitation'::text, 'meeting_reminder'::text, 'oversight_digest'::text, 'phase_offer'::text, 'phase_transition'::text, 'planter_digest'::text, 'reference_update'::text, 'relationship_decision'::text, 'relationship_invitation'::text, 'residency_confirmation'::text, 'residency_feedback'::text, 'task_assignment'::text, 'task_due'::text, 'up_next'::text]))`,
		),
		check("notice_ck_3", sql`(tenant_id <> '00000000-0000-0000-0000-000000000000'::uuid)`),
		check("notice_timezone_iana", sql`(timezone = ANY (${canonicalZones7}))`),
		index("notice_ref_0").using("btree", table.tenant_id.asc().nullsLast()),
		index("notice_ref_2").using("btree", table.source_record_id.asc().nullsLast()),
	],
);
export const notification_preference = pgTable(
	"notification_preference",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		account_id: uuid("account_id").notNull(),
		category: text("category", {
			enum: [
				"task_due",
				"task_overdue",
				"meeting_announcement",
				"meeting_reminder",
				"planter_digest",
				"oversight_digest",
				"relationship_milestone",
				"sharing_milestone",
				"phase_milestone",
				"launch_milestone",
				"wiki_upstream_review",
				"scheduled_email_unsubscribe",
				"residency_confirmation",
				"residency_feedback",
				"answer_review",
				"up_next",
			],
		}).notNull(),
		channel: text("channel", { enum: ["email", "in_app"] }).notNull(),
		enabled: boolean("enabled").notNull(),
		cadence: text("cadence", { enum: ["daily", "weekly"] }),
		weekday: integer("weekday"),
		hour: integer("hour"),
		unsubscribe_revision: int64("unsubscribe_revision").notNull(),
		revision: int64("revision")
			.notNull()
			.default(sql`1`),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({ name: "notification_preference_fk_0", columns: [table.account_id], foreignColumns: [account.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "notification_preference_fk_1",
			columns: [table.id, table.account_id],
			foreignColumns: [record.id, record.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "notification_preference_pkey", columns: [table.id] }),
		unique("notification_preference_uq_0").on(table.id, table.account_id),
		unique("notification_preference_uq_1").on(table.account_id, table.category, table.channel),
		check("notification_preference_ck_0", sql`(revision >= 1)`),
		check(
			"notification_preference_ck_1",
			sql`category IN ('task_due','task_overdue','meeting_announcement','meeting_reminder','planter_digest','oversight_digest','relationship_milestone','sharing_milestone','phase_milestone','launch_milestone','wiki_upstream_review','scheduled_email_unsubscribe','residency_confirmation','residency_feedback','answer_review','up_next')`,
		),
		check("notification_preference_ck_2", sql`(channel = ANY (ARRAY['email'::text, 'in_app'::text]))`),
		check("notification_preference_ck_3", sql`(cadence = ANY (ARRAY['daily'::text, 'weekly'::text]))`),
		check("notification_preference_ck_4", sql`((weekday IS NULL) OR ((weekday >= 0) AND (weekday <= 6)))`),
		check("notification_preference_ck_5", sql`((hour IS NULL) OR ((hour >= 0) AND (hour <= 23)))`),
		check(
			"notification_preference_ck_6",
			sql`((category <> ALL (ARRAY['wiki_upstream_review'::text, 'scheduled_email_unsubscribe'::text])) OR (channel = 'in_app'::text))`,
		),
	],
);
export const obligation = pgTable(
	"obligation",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		plant_id: uuid("plant_id").notNull(),
		meeting_id: uuid("meeting_id").notNull(),
		person_id: uuid("person_id"),
		kind: text("kind", { enum: ["follow_up", "evaluation"] }).notNull(),
		origin_at: timestamp("origin_at", { withTimezone: true, mode: "date" }).notNull(),
		origin_date: date("origin_date", { mode: "string" }).notNull(),
		timezone: text("timezone").notNull(),
		formula_version: text("formula_version").notNull(),
		due_date: date("due_date", { mode: "string" }).notNull(),
		waived_at: timestamp("waived_at", { withTimezone: true, mode: "date" }),
		waiver_reason: text("waiver_reason"),
		superseded_at: timestamp("superseded_at", { withTimezone: true, mode: "date" }),
		revision: int64("revision")
			.notNull()
			.default(sql`1`),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({ name: "obligation_fk_0", columns: [table.plant_id], foreignColumns: [plant.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "obligation_fk_1",
			columns: [table.meeting_id, table.plant_id],
			foreignColumns: [meeting.id, meeting.plant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "obligation_fk_2",
			columns: [table.person_id, table.plant_id],
			foreignColumns: [person.id, person.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "obligation_fk_4",
			columns: [table.id, table.plant_id],
			foreignColumns: [record.id, record.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "obligation_pkey", columns: [table.id] }),
		unique("obligation_uq_0").on(table.id, table.plant_id),
		check("obligation_ck_0", sql`(revision >= 1)`),
		check("obligation_ck_1", sql`(kind = ANY (ARRAY['follow_up'::text, 'evaluation'::text]))`),
		check("obligation_ck_2", sql`((kind = 'follow_up'::text) = (person_id IS NOT NULL))`),
		check("obligation_timezone_iana", sql`(timezone = ANY (${canonicalZones7}))`),
		index("obligation_ref_0").using("btree", table.plant_id.asc().nullsLast()),
		index("obligation_ref_1").using("btree", table.meeting_id.asc().nullsLast(), table.plant_id.asc().nullsLast()),
		index("obligation_ref_2").using("btree", table.person_id.asc().nullsLast(), table.plant_id.asc().nullsLast()),
		uniqueIndex("obligation_uq_1")
			.using(
				"btree",
				table.meeting_id.asc().nullsLast(),
				table.person_id.asc().nullsLast(),
				table.kind.asc().nullsLast(),
			)
			.where(sql`(person_id IS NOT NULL)`),
		uniqueIndex("obligation_uq_2")
			.using("btree", table.meeting_id.asc().nullsLast(), table.kind.asc().nullsLast())
			.where(sql`(person_id IS NULL)`),
	],
);
export const organization = pgTable(
	"organization",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		kind: text("kind", { enum: ["sending_church", "sending_network"] }).notNull(),
		name: text("name").notNull(),
		city: text("city"),
		state_province: text("state_province"),
		country: text("country"),
		timezone: text("timezone").notNull(),
		description: text("description"),
		contact_email: text("contact_email"),
		contact_phone: text("contact_phone"),
		material_revision: int64("material_revision").notNull(),
		revision: int64("revision")
			.notNull()
			.default(sql`1`),
		statement_of_faith: text("statement_of_faith"),
		pipeline_import_columns: jsonb("pipeline_import_columns")
			.notNull()
			.default(sql`'{}'::jsonb`),
		gathering_milestone_offered: boolean("gathering_milestone_offered").notNull().default(false),
		gathering_milestone_name: text("gathering_milestone_name"),
		gathering_milestone_description: text("gathering_milestone_description"),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({ name: "organization_fk_0", columns: [table.id], foreignColumns: [tenant.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "organization_fk_1", columns: [table.id], foreignColumns: [record.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "organization_pkey", columns: [table.id] }),
		unique("organization_uq_0").on(table.id, table.kind),
		check("organization_ck_0", sql`(revision >= 1)`),
		check("organization_ck_1", sql`(kind = ANY (ARRAY['sending_church'::text, 'sending_network'::text]))`),
		check("organization_ck_2", sql`(length(btrim(name)) > 0)`),
		check("organization_ck_3", sql`(id <> '00000000-0000-0000-0000-000000000000'::uuid)`),
		check("organization_timezone_iana", sql`(timezone = ANY (${canonicalZones7}))`),
		check(
			"organization_statement_of_faith",
			sql`((statement_of_faith IS NULL) OR ((kind = 'sending_network'::text) AND (length(btrim(statement_of_faith)) > 0) AND (length(statement_of_faith) <= 10000)))`,
		),
		check("organization_pipeline_import_columns", sql`(jsonb_typeof(pipeline_import_columns) = 'object'::text)`),
		check(
			"organization_gathering_milestone",
			sql`(((NOT gathering_milestone_offered) OR (gathering_milestone_name IS NOT NULL)) AND ((gathering_milestone_name IS NULL) OR ((length(btrim(gathering_milestone_name)) > 0) AND (length(gathering_milestone_name) <= 120))) AND ((gathering_milestone_description IS NULL) OR (length(gathering_milestone_description) <= 2000)))`,
		),
	],
);
export const organization_person_removal = pgTable(
	"organization_person_removal",
	{
		id: uuid("id").notNull(),
		organization_id: uuid("organization_id").notNull(),
		person_record_id: uuid("person_record_id").notNull(),
		removed_at: timestamp("removed_at", { withTimezone: true, mode: "date" }).notNull(),
		requested_by: uuid("requested_by"),
		witness_checkpoint: int64("witness_checkpoint").notNull(),
		revision: int64("revision").notNull(),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({
			name: "organization_person_removal_fk_0",
			columns: [table.organization_id],
			foreignColumns: [organization.id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "organization_person_removal_fk_1",
			columns: [table.id, table.organization_id],
			foreignColumns: [record.id, record.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "organization_person_removal_fk_2",
			columns: [table.person_record_id, table.organization_id],
			foreignColumns: [record.id, record.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "organization_person_removal_fk_3",
			columns: [table.requested_by],
			foreignColumns: [account.id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "organization_person_removal_pkey", columns: [table.id] }),
		unique("organization_person_removal_uq_0").on(table.id, table.organization_id),
		unique("organization_person_removal_uq_1").on(table.person_record_id, table.organization_id),
		check("organization_person_removal_ck_0", sql`(revision >= 1)`),
		check("organization_person_removal_ck_1", sql`(witness_checkpoint >= 1)`),
		index("organization_person_removal_ref_0").using("btree", table.organization_id.asc().nullsLast()),
		index("organization_person_removal_ref_3").using("btree", table.requested_by.asc().nullsLast()),
	],
);
export const participation = pgTable(
	"participation",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		plant_id: uuid("plant_id").notNull(),
		meeting_id: uuid("meeting_id").notNull(),
		person_id: uuid("person_id").notNull(),
		inviter_person_id: uuid("inviter_person_id"),
		roster_member: boolean("roster_member").notNull(),
		rsvp: text("rsvp", { enum: ["pending", "confirmed", "declined"] }),
		rsvp_at: timestamp("rsvp_at", { withTimezone: true, mode: "date" }),
		presence: text("presence", { enum: ["attended", "absent", "excused"] }).notNull(),
		actual_occurrence_at: timestamp("actual_occurrence_at", { withTimezone: true, mode: "date" }),
		classification: text("classification", { enum: ["first_time", "returning", "core_group"] }),
		classification_stage: text("classification_stage"),
		classification_person_revision: int64("classification_person_revision"),
		classification_as_of: timestamp("classification_as_of", { withTimezone: true, mode: "date" }),
		prior_vision_id: uuid("prior_vision_id"),
		card_response: text("card_response", {
			enum: ["ready_commit", "interested", "prayer_request", "stay_informed", "not_interested"],
		}),
		card_notes: text("card_notes"),
		card_recorded_at: timestamp("card_recorded_at", { withTimezone: true, mode: "date" }),
		card_author_id: uuid("card_author_id"),
		revision: int64("revision")
			.notNull()
			.default(sql`1`),
		removed_at: timestamp("removed_at", { withTimezone: true, mode: "date" }),
		rsvp_source: text("rsvp_source", { enum: ["invitation", "token", "own", "admin"] }),
		rsvp_token_hash: text("rsvp_token_hash"),
		rsvp_token_expires_at: timestamp("rsvp_token_expires_at", { withTimezone: true, mode: "date" }),
		rsvp_token_open: boolean("rsvp_token_open").notNull().default(false),
		card_occurred_at: timestamp("card_occurred_at", { withTimezone: true, mode: "date" }),
		walk_in: boolean("walk_in").notNull().default(false),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({ name: "participation_fk_0", columns: [table.plant_id], foreignColumns: [plant.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "participation_fk_1",
			columns: [table.meeting_id, table.plant_id],
			foreignColumns: [meeting.id, meeting.plant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "participation_fk_2",
			columns: [table.person_id, table.plant_id],
			foreignColumns: [person.id, person.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "participation_fk_3",
			columns: [table.inviter_person_id, table.plant_id],
			foreignColumns: [person.id, person.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "participation_fk_4",
			columns: [table.prior_vision_id, table.plant_id],
			foreignColumns: [meeting.id, meeting.plant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "participation_fk_5", columns: [table.card_author_id], foreignColumns: [account.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "participation_fk_6",
			columns: [table.id, table.plant_id],
			foreignColumns: [record.id, record.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "participation_pkey", columns: [table.id] }),
		unique("participation_uq_0").on(table.id, table.plant_id),
		unique("participation_uq_1").on(table.meeting_id, table.person_id),
		check("participation_ck_0", sql`(revision >= 1)`),
		check("participation_ck_1", sql`(rsvp = ANY (ARRAY['pending'::text, 'confirmed'::text, 'declined'::text]))`),
		check("participation_ck_2", sql`(presence = ANY (ARRAY['attended'::text, 'absent'::text, 'excused'::text]))`),
		check(
			"participation_ck_3",
			sql`(classification = ANY (ARRAY['first_time'::text, 'returning'::text, 'core_group'::text]))`,
		),
		check(
			"participation_ck_4",
			sql`(card_response = ANY (ARRAY['ready_commit'::text, 'interested'::text, 'prayer_request'::text, 'stay_informed'::text, 'not_interested'::text]))`,
		),
		check("participation_ck_5", sql`((inviter_person_id IS NULL) OR (inviter_person_id <> person_id))`),
		check("participation_ck_6", sql`((card_response IS NULL) = (card_recorded_at IS NULL))`),
		check(
			"participation_ck_7",
			sql`(rsvp_source = ANY (ARRAY['invitation'::text, 'token'::text, 'own'::text, 'admin'::text]))`,
		),
		check("participation_ck_8", sql`((rsvp_token_hash IS NULL) = (rsvp_token_expires_at IS NULL))`),
		check("participation_ck_9", sql`((NOT rsvp_token_open) OR (rsvp_token_hash IS NOT NULL))`),
		uniqueIndex("participation_uq_2").using("btree", table.rsvp_token_hash.asc().nullsLast()),
		index("participation_ref_0").using("btree", table.plant_id.asc().nullsLast()),
		index("participation_ref_1").using("btree", table.meeting_id.asc().nullsLast(), table.plant_id.asc().nullsLast()),
		index("participation_ref_2").using("btree", table.person_id.asc().nullsLast(), table.plant_id.asc().nullsLast()),
		index("participation_ref_3").using(
			"btree",
			table.inviter_person_id.asc().nullsLast(),
			table.plant_id.asc().nullsLast(),
		),
		index("participation_ref_4").using(
			"btree",
			table.prior_vision_id.asc().nullsLast(),
			table.plant_id.asc().nullsLast(),
		),
		index("participation_ref_5").using("btree", table.card_author_id.asc().nullsLast()),
	],
);
export const passage = pgTable(
	"passage",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		release_id: uuid("release_id"),
		revision_id: uuid("revision_id").notNull(),
		tenant_id: uuid("tenant_id").notNull(),
		ordinal: integer("ordinal").notNull(),
		content: text("content").notNull(),
		content_hash: text("content_hash").notNull(),
		embedding: vector("embedding").notNull(),
		embedding_checksum: text("embedding_checksum").notNull(),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({
			name: "passage_fk_0",
			columns: [table.release_id, table.tenant_id],
			foreignColumns: [reference_release.id, reference_release.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "passage_fk_1",
			columns: [table.revision_id, table.tenant_id],
			foreignColumns: [article_revision.id, article_revision.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "passage_fk_2", columns: [table.tenant_id], foreignColumns: [tenant.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "passage_fk_3",
			columns: [table.id, table.tenant_id],
			foreignColumns: [record.id, record.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "passage_pkey", columns: [table.id] }),
		unique("passage_uq_0").on(table.release_id, table.revision_id, table.ordinal),
		check(
			"passage_release_owner",
			sql`((release_id IS NULL) = (tenant_id <> '00000000-0000-0000-0000-000000000000'::uuid))`,
		),
		index("passage_ref_0").using("btree", table.release_id.asc().nullsLast(), table.tenant_id.asc().nullsLast()),
		index("passage_ref_1").using("btree", table.revision_id.asc().nullsLast(), table.tenant_id.asc().nullsLast()),
		index("passage_ref_2").using("btree", table.tenant_id.asc().nullsLast()),
		index("passage_ref_3").using("btree", table.id.asc().nullsLast(), table.tenant_id.asc().nullsLast()),
		index("passage_embedding_1536")
			.using("hnsw", sql`((${table.embedding})::public.vector(1536)) public.vector_cosine_ops`)
			.where(sql`public.vector_dims(${table.embedding}) = 1536`),
	],
);
export const people_column = pgTable(
	"people_column",
	{
		plant_id: uuid("plant_id").notNull(),
		column_name: text("column_name", {
			enum: ["prospect", "attendee", "following_up", "interviewed", "core_group"],
		}).notNull(),
		revision: int64("revision")
			.notNull()
			.default(sql`1`),
	},
	(table): PgTableExtraConfigValue[] => [
		primaryKey({ name: "people_column_pkey", columns: [table.plant_id, table.column_name] }),
		foreignKey({ name: "people_column_plant_id_fkey", columns: [table.plant_id], foreignColumns: [plant.id] })
			.onDelete("no action")
			.onUpdate("no action"),
		check(
			"people_column_column_name_check",
			sql`(column_name = ANY (ARRAY['prospect'::text, 'attendee'::text, 'following_up'::text, 'interviewed'::text, 'core_group'::text]))`,
		),
	],
);
export const person = pgTable(
	"person",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		tenant_id: uuid("tenant_id").notNull(),
		plant_id: uuid("plant_id"),
		organization_id: uuid("organization_id"),
		display_name: text("display_name").notNull(),
		first_name: text("first_name"),
		last_name: text("last_name"),
		email: text("email"),
		phone: text("phone"),
		street: text("street"),
		city: text("city"),
		state_province: text("state_province"),
		postal_code: text("postal_code"),
		country: text("country"),
		source: text("source", {
			enum: [
				"personal_referral",
				"social_media",
				"vision_meeting",
				"website",
				"event",
				"partner_church",
				"meeting_guest_list",
				"other",
			],
		}).notNull(),
		source_details: text("source_details"),
		notes: text("notes"),
		created_at: timestamp("created_at", { withTimezone: true, mode: "date" }).notNull(),
		stage: text("stage", {
			enum: ["prospect", "attendee", "following_up", "interviewed", "core_group", "launch_team", "leader"],
		}),
		adult_classification: text("adult_classification", { enum: ["adult", "child", "unknown"] }),
		birth_date: date("birth_date", { mode: "string" }),
		linked_account_id: uuid("linked_account_id"),
		household_id: uuid("household_id"),
		household_role: text("household_role", { enum: ["head", "spouse", "child", "other"] }),
		photo_object_id: uuid("photo_object_id"),
		pipeline_position: numeric("pipeline_position"),
		state: text("state", { enum: ["live", "retired", "merged"] }).notNull(),
		retired_at: timestamp("retired_at", { withTimezone: true, mode: "date" }),
		merged_into_person_id: uuid("merged_into_person_id"),
		commitment_state: text("commitment_state", { enum: ["active", "withdrawn", "unknown"] }),
		revision: int64("revision")
			.notNull()
			.default(sql`1`),
		commitment_effective_on: date("commitment_effective_on", { mode: "string" }),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({ name: "person_fk_0", columns: [table.plant_id], foreignColumns: [plant.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "person_fk_1", columns: [table.linked_account_id], foreignColumns: [account.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "person_fk_2",
			columns: [table.household_id, table.tenant_id],
			foreignColumns: [household.id, household.plant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "person_fk_3",
			columns: [table.photo_object_id, table.tenant_id],
			foreignColumns: [file_object.id, file_object.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "person_fk_4",
			columns: [table.merged_into_person_id, table.tenant_id],
			foreignColumns: [person.id, person.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "person_fk_5",
			columns: [table.id, table.tenant_id],
			foreignColumns: [record.id, record.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "person_fk_6", columns: [table.tenant_id], foreignColumns: [tenant.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "person_fk_7", columns: [table.organization_id], foreignColumns: [organization.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "person_pkey", columns: [table.id] }),
		unique("person_uq_0").on(table.id, table.plant_id),
		unique("person_uq_2").on(table.id, table.tenant_id),
		unique("person_uq_3").on(table.id, table.organization_id),
		check("person_ck_0", sql`(revision >= 1)`),
		check(
			"person_ck_1",
			sql`(stage = ANY (ARRAY['prospect'::text, 'attendee'::text, 'following_up'::text, 'interviewed'::text, 'core_group'::text, 'launch_team'::text, 'leader'::text]))`,
		),
		check("person_ck_10", sql`(num_nonnulls(plant_id, organization_id) = 1)`),
		check(
			"person_ck_11",
			sql`(((plant_id IS NOT NULL) AND (tenant_id = plant_id)) OR ((organization_id IS NOT NULL) AND (tenant_id = organization_id)))`,
		),
		check(
			"person_ck_12",
			sql`(((plant_id IS NOT NULL) AND (stage IS NOT NULL) AND (commitment_state IS NOT NULL) AND (adult_classification IS NOT NULL) AND (pipeline_position IS NOT NULL)) OR ((organization_id IS NOT NULL) AND (stage IS NULL) AND (commitment_state IS NULL) AND (adult_classification IS NULL) AND (pipeline_position IS NULL) AND (household_id IS NULL) AND (household_role IS NULL)))`,
		),
		check("person_ck_2", sql`(adult_classification = ANY (ARRAY['adult'::text, 'child'::text, 'unknown'::text]))`),
		check("person_ck_3", sql`(state = ANY (ARRAY['live'::text, 'retired'::text, 'merged'::text]))`),
		check("person_ck_4", sql`(commitment_state = ANY (ARRAY['active'::text, 'withdrawn'::text, 'unknown'::text]))`),
		check(
			"person_ck_5",
			sql`(household_role = ANY (ARRAY['head'::text, 'spouse'::text, 'child'::text, 'other'::text]))`,
		),
		check("person_ck_6", sql`((length(btrim(display_name)) >= 1) AND (length(btrim(display_name)) <= 255))`),
		check("person_ck_7", sql`((household_id IS NULL) = (household_role IS NULL))`),
		check("person_ck_8", sql`((merged_into_person_id IS NULL) OR (merged_into_person_id <> id))`),
		check(
			"person_ck_9",
			sql`(source = ANY (ARRAY['personal_referral'::text, 'social_media'::text, 'vision_meeting'::text, 'website'::text, 'event'::text, 'partner_church'::text, 'meeting_guest_list'::text, 'other'::text]))`,
		),
		index("person_ref_1").using("btree", table.linked_account_id.asc().nullsLast()),
		index("person_ref_2").using("btree", table.household_id.asc().nullsLast(), table.tenant_id.asc().nullsLast()),
		index("person_ref_3").using("btree", table.photo_object_id.asc().nullsLast(), table.tenant_id.asc().nullsLast()),
		index("person_ref_4").using(
			"btree",
			table.merged_into_person_id.asc().nullsLast(),
			table.tenant_id.asc().nullsLast(),
		),
		index("person_ref_6").using("btree", table.tenant_id.asc().nullsLast()),
		uniqueIndex("person_uq_1")
			.using("btree", table.plant_id.asc().nullsLast(), table.linked_account_id.asc().nullsLast())
			.where(sql`((state = 'live'::text) AND (linked_account_id IS NOT NULL))`),
		uniqueIndex("person_uq_4")
			.using("btree", table.organization_id.asc().nullsLast(), table.linked_account_id.asc().nullsLast())
			.where(sql`((state = 'live'::text) AND (linked_account_id IS NOT NULL))`),
	],
);
export const person_note = pgTable(
	"person_note",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		tenant_id: uuid("tenant_id").notNull(),
		plant_id: uuid("plant_id"),
		person_id: uuid("person_id").notNull(),
		author_id: uuid("author_id"),
		participation_id: uuid("participation_id"),
		body: text("body").notNull(),
		occurred_at: timestamp("occurred_at", { withTimezone: true, mode: "date" }).notNull(),
		recorded_at: timestamp("recorded_at", { withTimezone: true, mode: "date" }).notNull(),
		edited_at: timestamp("edited_at", { withTimezone: true, mode: "date" }),
		removed_at: timestamp("removed_at", { withTimezone: true, mode: "date" }),
		revision: int64("revision")
			.notNull()
			.default(sql`1`),
		questions: text("questions").array(),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({ name: "person_note_fk_0", columns: [table.plant_id], foreignColumns: [plant.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "person_note_fk_1",
			columns: [table.person_id, table.tenant_id],
			foreignColumns: [person.id, person.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "person_note_fk_2", columns: [table.author_id], foreignColumns: [account.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "person_note_fk_3",
			columns: [table.participation_id, table.tenant_id],
			foreignColumns: [participation.id, participation.plant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "person_note_fk_4",
			columns: [table.id, table.tenant_id],
			foreignColumns: [record.id, record.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "person_note_fk_5", columns: [table.tenant_id], foreignColumns: [tenant.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "person_note_pkey", columns: [table.id] }),
		unique("person_note_uq_0").on(table.id, table.plant_id),
		unique("person_note_uq_1").on(table.id, table.tenant_id),
		check("person_note_ck_0", sql`(revision >= 1)`),
		check(
			"person_note_ck_1",
			sql`(((removed_at IS NULL) AND ((length(btrim(body)) >= 1) AND (length(btrim(body)) <= 5000))) OR ((removed_at IS NOT NULL) AND (body = ''::text)))`,
		),
		check("person_note_ck_2", sql`((plant_id IS NULL) OR (tenant_id = plant_id))`),
		check("person_note_ck_3", sql`((participation_id IS NULL) OR (plant_id IS NOT NULL))`),
		check(
			"person_note_questions",
			sql`((questions IS NULL) OR ((cardinality(questions) >= 1) AND (cardinality(questions) <= 200)))`,
		),
		index("person_note_ref_0").using("btree", table.plant_id.asc().nullsLast()),
		index("person_note_ref_1").using("btree", table.person_id.asc().nullsLast(), table.tenant_id.asc().nullsLast()),
		index("person_note_ref_2").using("btree", table.author_id.asc().nullsLast()),
		index("person_note_ref_3").using(
			"btree",
			table.participation_id.asc().nullsLast(),
			table.tenant_id.asc().nullsLast(),
		),
		index("person_note_ref_5").using("btree", table.tenant_id.asc().nullsLast()),
	],
);
export const person_skill = pgTable(
	"person_skill",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		plant_id: uuid("plant_id").notNull(),
		person_id: uuid("person_id").notNull(),
		name: text("name").notNull(),
		category: text("category", {
			enum: ["worship", "tech", "admin", "teaching", "hospitality", "leadership", "other"],
		}).notNull(),
		proficiency: text("proficiency", { enum: ["beginner", "intermediate", "advanced", "expert"] }),
		notes: text("notes"),
		revision: int64("revision")
			.notNull()
			.default(sql`1`),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({ name: "person_skill_fk_0", columns: [table.plant_id], foreignColumns: [plant.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "person_skill_fk_1",
			columns: [table.person_id, table.plant_id],
			foreignColumns: [person.id, person.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "person_skill_fk_2",
			columns: [table.id, table.plant_id],
			foreignColumns: [record.id, record.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "person_skill_pkey", columns: [table.id] }),
		unique("person_skill_uq_0").on(table.id, table.plant_id),
		check("person_skill_ck_0", sql`(revision >= 1)`),
		check(
			"person_skill_ck_1",
			sql`(category = ANY (ARRAY['worship'::text, 'tech'::text, 'admin'::text, 'teaching'::text, 'hospitality'::text, 'leadership'::text, 'other'::text]))`,
		),
		check(
			"person_skill_ck_2",
			sql`(proficiency = ANY (ARRAY['beginner'::text, 'intermediate'::text, 'advanced'::text, 'expert'::text]))`,
		),
		check("person_skill_ck_3", sql`((length(btrim(name)) >= 1) AND (length(btrim(name)) <= 100))`),
		index("person_skill_ref_0").using("btree", table.plant_id.asc().nullsLast()),
		index("person_skill_ref_1").using("btree", table.person_id.asc().nullsLast(), table.plant_id.asc().nullsLast()),
	],
);
export const person_tag = pgTable(
	"person_tag",
	{
		plant_id: uuid("plant_id").notNull(),
		person_id: uuid("person_id").notNull(),
		tag_id: uuid("tag_id").notNull(),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({ name: "person_tag_fk_0", columns: [table.plant_id], foreignColumns: [plant.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "person_tag_fk_1",
			columns: [table.person_id, table.plant_id],
			foreignColumns: [person.id, person.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "person_tag_fk_2",
			columns: [table.tag_id, table.plant_id],
			foreignColumns: [tag.id, tag.plant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "person_tag_pkey", columns: [table.plant_id, table.person_id, table.tag_id] }),
		index("person_tag_ref_1").using("btree", table.person_id.asc().nullsLast(), table.plant_id.asc().nullsLast()),
		index("person_tag_ref_2").using("btree", table.tag_id.asc().nullsLast(), table.plant_id.asc().nullsLast()),
	],
);
export const phase_transition = pgTable(
	"phase_transition",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		plant_id: uuid("plant_id").notNull(),
		kind: text("kind", { enum: ["creation", "initial_declaration", "movement", "noop"] }).notNull(),
		from_phase: integer("from_phase"),
		to_phase: integer("to_phase").notNull(),
		reason: text("reason").notNull(),
		occurred_at: timestamp("occurred_at", { withTimezone: true, mode: "date" }).notNull(),
		recorded_at: timestamp("recorded_at", { withTimezone: true, mode: "date" }).notNull(),
		operation_id: uuid("operation_id").notNull(),
		offer_answer: text("offer_answer", { enum: ["accepted", "declined"] }),
		answered_at: timestamp("answered_at", { withTimezone: true, mode: "date" }),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({ name: "phase_transition_fk_0", columns: [table.plant_id], foreignColumns: [plant.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "phase_transition_fk_1", columns: [table.operation_id], foreignColumns: [audit_event.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "phase_transition_fk_3",
			columns: [table.id, table.plant_id],
			foreignColumns: [record.id, record.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "phase_transition_pkey", columns: [table.id] }),
		unique("phase_transition_uq_0").on(table.id, table.plant_id),
		unique("phase_transition_uq_1").on(table.operation_id),
		check("creation_phase", sql`((kind <> 'creation'::text) OR ((from_phase IS NULL) AND (to_phase = 1)))`),
		check(
			"phase_transition_ck_0",
			sql`(kind = ANY (ARRAY['creation'::text, 'initial_declaration'::text, 'movement'::text, 'noop'::text]))`,
		),
		check("phase_transition_ck_1", sql`(offer_answer = ANY (ARRAY['accepted'::text, 'declined'::text]))`),
		check("phase_transition_ck_2", sql`((to_phase >= 0) AND (to_phase <= 6))`),
		check("phase_transition_ck_3", sql`((from_phase IS NULL) OR ((from_phase >= 0) AND (from_phase <= 6)))`),
		check("phase_transition_ck_4", sql`((kind <> 'creation'::text) OR ((from_phase IS NULL) AND (to_phase = 1)))`),
		check("phase_transition_ck_5", sql`((offer_answer IS NULL) = (answered_at IS NULL))`),
		uniqueIndex("phase_transition_uq_2")
			.using("btree", table.plant_id.asc().nullsLast())
			.where(sql`(kind = 'creation'::text)`),
		uniqueIndex("phase_transition_uq_3")
			.using("btree", table.plant_id.asc().nullsLast())
			.where(sql`(kind = 'initial_declaration'::text)`),
	],
);
export const pipeline_person = pgTable(
	"pipeline_person",
	{
		id: uuid("id").notNull(),
		organization_id: uuid("organization_id").notNull(),
		person_id: uuid("person_id").notNull(),
		stage_id: uuid("stage_id").notNull(),
		responsible_seat_id: uuid("responsible_seat_id"),
		assessed_on: date("assessed_on", { mode: "string" }),
		assessor_label: text("assessor_label"),
		revision: int64("revision").notNull(),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({ name: "pipeline_person_fk_0", columns: [table.organization_id], foreignColumns: [organization.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "pipeline_person_fk_1",
			columns: [table.id, table.organization_id],
			foreignColumns: [record.id, record.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "pipeline_person_fk_2",
			columns: [table.person_id, table.organization_id],
			foreignColumns: [person.id, person.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "pipeline_person_fk_3",
			columns: [table.stage_id, table.organization_id],
			foreignColumns: [pipeline_stage.id, pipeline_stage.organization_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "pipeline_person_fk_4", columns: [table.responsible_seat_id], foreignColumns: [seat.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "pipeline_person_pkey", columns: [table.id] }),
		unique("pipeline_person_uq_0").on(table.id, table.organization_id),
		unique("pipeline_person_uq_1").on(table.person_id, table.organization_id),
		check("pipeline_person_ck_0", sql`(revision >= 1)`),
		check("pipeline_person_ck_1", sql`((assessed_on IS NULL) = (assessor_label IS NULL))`),
		index("pipeline_person_ref_0").using("btree", table.organization_id.asc().nullsLast()),
		index("pipeline_person_ref_3").using(
			"btree",
			table.stage_id.asc().nullsLast(),
			table.organization_id.asc().nullsLast(),
		),
		index("pipeline_person_ref_4").using("btree", table.responsible_seat_id.asc().nullsLast()),
	],
);
export const pipeline_sharing = pgTable(
	"pipeline_sharing",
	{
		id: uuid("id").notNull(),
		organization_id: uuid("organization_id").notNull(),
		relationship_id: uuid("relationship_id").notNull(),
		network_id: uuid("network_id").notNull(),
		share_pipeline_totals: boolean("share_pipeline_totals")
			.notNull()
			.default(sql`false`),
		changed_by: uuid("changed_by"),
		revision: int64("revision").notNull(),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({ name: "pipeline_sharing_fk_0", columns: [table.organization_id], foreignColumns: [organization.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "pipeline_sharing_fk_1",
			columns: [table.id, table.organization_id],
			foreignColumns: [record.id, record.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "pipeline_sharing_fk_2", columns: [table.relationship_id], foreignColumns: [affiliation.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "pipeline_sharing_fk_3", columns: [table.network_id], foreignColumns: [organization.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "pipeline_sharing_fk_4", columns: [table.changed_by], foreignColumns: [account.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "pipeline_sharing_pkey", columns: [table.id] }),
		unique("pipeline_sharing_uq_0").on(table.id, table.organization_id),
		unique("pipeline_sharing_uq_1").on(table.relationship_id),
		check("pipeline_sharing_ck_0", sql`(revision >= 1)`),
		check("pipeline_sharing_ck_1", sql`(network_id <> organization_id)`),
		index("pipeline_sharing_ref_0").using("btree", table.organization_id.asc().nullsLast()),
		index("pipeline_sharing_ref_3").using("btree", table.network_id.asc().nullsLast()),
		index("pipeline_sharing_ref_4").using("btree", table.changed_by.asc().nullsLast()),
	],
);
export const pipeline_stage = pgTable(
	"pipeline_stage",
	{
		id: uuid("id").notNull(),
		organization_id: uuid("organization_id").notNull(),
		stable_kind: text("stable_kind", {
			enum: ["potential_leader", "apprentice", "resident", "commissioned", "not_continuing", "other"],
		}).notNull(),
		label: text("label").notNull(),
		position: integer("position").notNull(),
		removed_at: timestamp("removed_at", { withTimezone: true, mode: "date" }),
		revision: int64("revision").notNull(),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({ name: "pipeline_stage_fk_0", columns: [table.organization_id], foreignColumns: [organization.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "pipeline_stage_fk_1",
			columns: [table.id, table.organization_id],
			foreignColumns: [record.id, record.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "pipeline_stage_pkey", columns: [table.id] }),
		unique("pipeline_stage_uq_0").on(table.id, table.organization_id),
		check("pipeline_stage_ck_0", sql`(revision >= 1)`),
		check(
			"pipeline_stage_ck_1",
			sql`(stable_kind = ANY (ARRAY['potential_leader'::text, 'apprentice'::text, 'resident'::text, 'commissioned'::text, 'not_continuing'::text, 'other'::text]))`,
		),
		check("pipeline_stage_ck_2", sql`("position" >= 0)`),
		check("pipeline_stage_ck_3", sql`((length(btrim(label)) >= 1) AND (length(btrim(label)) <= 255))`),
		index("pipeline_stage_ref_0").using("btree", table.organization_id.asc().nullsLast()),
	],
);
export const pipeline_stage_move = pgTable(
	"pipeline_stage_move",
	{
		id: uuid("id").notNull(),
		organization_id: uuid("organization_id").notNull(),
		pipeline_person_id: uuid("pipeline_person_id").notNull(),
		from_stage_id: uuid("from_stage_id"),
		to_stage_id: uuid("to_stage_id").notNull(),
		from_label: text("from_label"),
		to_label: text("to_label").notNull(),
		reason: text("reason"),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({
			name: "pipeline_stage_move_person",
			columns: [table.pipeline_person_id, table.organization_id],
			foreignColumns: [pipeline_person.id, pipeline_person.organization_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "pipeline_stage_move_from",
			columns: [table.from_stage_id, table.organization_id],
			foreignColumns: [pipeline_stage.id, pipeline_stage.organization_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "pipeline_stage_move_to",
			columns: [table.to_stage_id, table.organization_id],
			foreignColumns: [pipeline_stage.id, pipeline_stage.organization_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "pipeline_stage_move_pkey", columns: [table.id] }),
		check("pipeline_stage_move_from_label", sql`((from_stage_id IS NULL) = (from_label IS NULL))`),
		check(
			"pipeline_stage_move_reason",
			sql`((reason IS NULL AND from_stage_id IS NULL) OR ((length(btrim(reason)) >= 1) AND (length(reason) <= 1000)))`,
		),
		index("pipeline_stage_move_person_idx").using(
			"btree",
			table.pipeline_person_id.asc().nullsLast(),
			table.organization_id.asc().nullsLast(),
		),
		index("pipeline_stage_move_from_idx").using("btree", table.from_stage_id.asc().nullsLast()),
		index("pipeline_stage_move_to_idx").using("btree", table.to_stage_id.asc().nullsLast()),
	],
);
export const sending_goal = pgTable(
	"sending_goal",
	{
		id: uuid("id").notNull(),
		organization_id: uuid("organization_id").notNull(),
		leader_target: integer("leader_target").notNull(),
		plant_target: integer("plant_target").notNull(),
		target_year: integer("target_year").notNull(),
		rationale: text("rationale").notNull(),
		created_at: timestamp("created_at", { withTimezone: true, mode: "date" })
			.notNull()
			.default(sql`clock_timestamp()`),
		revision: int64("revision").notNull(),
		counting_from: date("counting_from", { mode: "string" }).notNull(),
		counts: jsonb("counts")
			.notNull()
			.default(sql`'[]'::jsonb`),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({
			name: "sending_goal_organization",
			columns: [table.organization_id],
			foreignColumns: [organization.id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "sending_goal_pkey", columns: [table.id] }),
		check("sending_goal_revision", sql`(revision >= 1)`),
		check("sending_goal_leader_target", sql`((leader_target >= 0) AND (leader_target <= 10000))`),
		check("sending_goal_plant_target", sql`((plant_target >= 0) AND (plant_target <= 10000))`),
		check("sending_goal_target_year", sql`((target_year >= 2000) AND (target_year <= 2200))`),
		check("sending_goal_rationale", sql`((length(btrim(rationale)) >= 1) AND (length(rationale) <= 1000))`),
		check(
			"sending_goal_counts",
			sql`CASE WHEN (jsonb_typeof(counts) = 'array'::text) THEN (jsonb_array_length(counts) <= 4) ELSE false END`,
		),
		index("sending_goal_organization_idx").using(
			"btree",
			table.organization_id.asc().nullsLast(),
			table.created_at.asc().nullsLast(),
		),
	],
);
export const leadership_conversation = pgTable(
	"leadership_conversation",
	{
		id: uuid("id").notNull(),
		organization_id: uuid("organization_id").notNull(),
		pipeline_person_id: uuid("pipeline_person_id").notNull(),
		staff_seat_id: uuid("staff_seat_id").notNull(),
		occurred_on: date("occurred_on", { mode: "string" }).notNull(),
		note: text("note"),
		revision: int64("revision").notNull(),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({
			name: "leadership_conversation_person",
			columns: [table.pipeline_person_id, table.organization_id],
			foreignColumns: [pipeline_person.id, pipeline_person.organization_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "leadership_conversation_staff",
			columns: [table.staff_seat_id, table.organization_id],
			foreignColumns: [seat.id, seat.organization_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "leadership_conversation_pkey", columns: [table.id] }),
		check("leadership_conversation_revision", sql`(revision >= 1)`),
		check(
			"leadership_conversation_note",
			sql`((note IS NULL) OR ((length(btrim(note)) >= 1) AND (length(note) <= 1000)))`,
		),
		index("leadership_conversation_on_idx").using(
			"btree",
			table.organization_id.asc().nullsLast(),
			table.occurred_on.asc().nullsLast(),
		),
		index("leadership_conversation_person_idx").using(
			"btree",
			table.pipeline_person_id.asc().nullsLast(),
			table.organization_id.asc().nullsLast(),
		),
		index("leadership_conversation_staff_idx").using("btree", table.staff_seat_id.asc().nullsLast()),
	],
);
export const answer_review = pgTable(
	"answer_review",
	{
		id: uuid("id").notNull(),
		organization_id: uuid("organization_id").notNull(),
		person_id: uuid("person_id").notNull(),
		note_id: uuid("note_id"),
		reviewer_seat_id: uuid("reviewer_seat_id").notNull(),
		sender_id: uuid("sender_id"),
		group_name: text("group_name").notNull(),
		questions: text("questions").array().notNull(),
		sent_at: timestamp("sent_at", { withTimezone: true, mode: "date" })
			.notNull()
			.default(sql`clock_timestamp()`),
		withdrawn_at: timestamp("withdrawn_at", { withTimezone: true, mode: "date" }),
		revision: int64("revision")
			.notNull()
			.default(sql`1`),
	},
	(t): PgTableExtraConfigValue[] => [
		primaryKey({ name: "answer_review_pkey", columns: [t.id] }),
		foreignKey({
			name: "answer_review_organization",
			columns: [t.organization_id],
			foreignColumns: [organization.id],
		}).onDelete("restrict"),
		foreignKey({
			name: "answer_review_person",
			columns: [t.person_id, t.organization_id],
			foreignColumns: [person.id, person.tenant_id],
		}).onDelete("cascade"),
		foreignKey({ name: "answer_review_note", columns: [t.note_id], foreignColumns: [person_note.id] }).onDelete(
			"set null",
		),
		foreignKey({ name: "answer_review_reviewer", columns: [t.reviewer_seat_id], foreignColumns: [seat.id] }).onDelete(
			"restrict",
		),
		foreignKey({ name: "answer_review_sender", columns: [t.sender_id], foreignColumns: [account.id] }).onDelete(
			"set null",
		),
		check("answer_review_revision", sql`(revision >= 1)`),
		check("answer_review_group_name", sql`((length(btrim(group_name)) >= 1) AND (length(group_name) <= 120))`),
		check("answer_review_questions", sql`((cardinality(questions) >= 1) AND (cardinality(questions) <= 200))`),
		index("answer_review_note_idx").on(t.note_id),
		index("answer_review_person_idx").on(t.person_id, t.organization_id),
		index("answer_review_reviewer_idx").on(t.reviewer_seat_id),
		index("answer_review_sender_idx").on(t.sender_id),
		index("answer_review_organization_idx").on(t.organization_id),
	],
);
export const plant = pgTable(
	"plant",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		name: text("name").notNull(),
		street: text("street"),
		description: text("description"),
		timezone: text("timezone").notNull(),
		warning_days: integer("warning_days").notNull(),
		alert_days: integer("alert_days").notNull(),
		digest_weekday: integer("digest_weekday").notNull(),
		digest_hour: integer("digest_hour").notNull(),
		phase: integer("phase").notNull(),
		material_revision: int64("material_revision").notNull(),
		lead_answer: text("lead_answer", { enum: ["yes", "no", "skip"] }),
		journey_answer: text("journey_answer", { enum: ["existing", "unsure", "discerning", "skip"] }),
		launch_answer: text("launch_answer", { enum: ["planned", "no_date", "skip"] }),
		onboarding_completed_at: timestamp("onboarding_completed_at", { withTimezone: true, mode: "date" }),
		revision: int64("revision")
			.notNull()
			.default(sql`1`),
		city: text("city"),
		state_province: text("state_province"),
		country: text("country"),
		digest_cadence: text("digest_cadence", { enum: ["off", "daily", "weekly"] })
			.notNull()
			.default("weekly"),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({ name: "plant_fk_0", columns: [table.id], foreignColumns: [tenant.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "plant_fk_1", columns: [table.id], foreignColumns: [record.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "plant_pkey", columns: [table.id] }),
		check("plant_ck_0", sql`(revision >= 1)`),
		check("plant_ck_1", sql`(length(btrim(name)) > 0)`),
		check("plant_ck_10", sql`(launch_answer = ANY (ARRAY['planned'::text, 'no_date'::text, 'skip'::text]))`),
		check("plant_ck_11", sql`(id <> '00000000-0000-0000-0000-000000000000'::uuid)`),
		check("plant_ck_2", sql`((warning_days >= 1) AND (warning_days <= 365))`),
		check("plant_ck_3", sql`((alert_days >= 1) AND (alert_days <= 365))`),
		check("plant_ck_4", sql`(warning_days < alert_days)`),
		check("plant_ck_5", sql`((digest_weekday >= 0) AND (digest_weekday <= 6))`),
		check("plant_ck_6", sql`((digest_hour >= 0) AND (digest_hour <= 23))`),
		check("plant_ck_7", sql`((phase >= 0) AND (phase <= 6))`),
		check("plant_ck_8", sql`(lead_answer = ANY (ARRAY['yes'::text, 'no'::text, 'skip'::text]))`),
		check(
			"plant_ck_9",
			sql`(journey_answer = ANY (ARRAY['existing'::text, 'unsure'::text, 'discerning'::text, 'skip'::text]))`,
		),
		check("plant_digest_cadence", sql`digest_cadence IN ('off','daily','weekly')`),
		check("plant_timezone_iana", sql`(timezone = ANY (${canonicalZones7}))`),
	],
);
export const plant_geography = pgTable(
	"plant_geography",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		plant_id: uuid("plant_id").notNull(),
		city: text("city"),
		state_province: text("state_province"),
		country: text("country"),
		region_item_id: uuid("region_item_id"),
		reference_version_id: uuid("reference_version_id").notNull(),
		committed_at: timestamp("committed_at", { withTimezone: true, mode: "date" }).notNull(),
		effective_at: timestamp("effective_at", { withTimezone: true, mode: "date" }).notNull(),
		supersedes_id: uuid("supersedes_id"),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({ name: "plant_geography_fk_0", columns: [table.plant_id], foreignColumns: [plant.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "plant_geography_fk_1", columns: [table.region_item_id], foreignColumns: [reference_item.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "plant_geography_fk_2",
			columns: [table.reference_version_id],
			foreignColumns: [reference_version.id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "plant_geography_fk_3",
			columns: [table.supersedes_id, table.plant_id],
			foreignColumns: [plant_geography.id, plant_geography.plant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "plant_geography_fk_4",
			columns: [table.id, table.plant_id],
			foreignColumns: [record.id, record.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "plant_geography_pkey", columns: [table.id] }),
		unique("plant_geography_uq_0").on(table.id, table.plant_id),
		index("plant_geography_ref_0").using("btree", table.plant_id.asc().nullsLast()),
		index("plant_geography_ref_1").using("btree", table.region_item_id.asc().nullsLast()),
		index("plant_geography_ref_2").using("btree", table.reference_version_id.asc().nullsLast()),
		index("plant_geography_ref_3").using(
			"btree",
			table.supersedes_id.asc().nullsLast(),
			table.plant_id.asc().nullsLast(),
		),
		uniqueIndex("plant_geography_uq_1")
			.using("btree", table.supersedes_id.asc().nullsLast())
			.where(sql`(supersedes_id IS NOT NULL)`),
	],
);
export const platform_grant = pgTable(
	"platform_grant",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		account_id: uuid("account_id").notNull(),
		capability: text("capability", {
			enum: ["feedback_triage", "reference_publish", "recovery_operator", "assessment_operator"],
		}).notNull(),
		expires_at: timestamp("expires_at", { withTimezone: true, mode: "date" }),
		revoked_at: timestamp("revoked_at", { withTimezone: true, mode: "date" }),
		revision: int64("revision")
			.notNull()
			.default(sql`1`),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({ name: "platform_grant_fk_0", columns: [table.account_id], foreignColumns: [account.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "platform_grant_fk_1",
			columns: [table.id, table.account_id],
			foreignColumns: [record.id, record.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "platform_grant_pkey", columns: [table.id] }),
		unique("platform_grant_uq_0").on(table.id, table.account_id),
		check("platform_grant_ck_0", sql`(revision >= 1)`),
		check(
			"platform_grant_ck_1",
			sql`(capability = ANY (ARRAY['feedback_triage'::text, 'reference_publish'::text, 'recovery_operator'::text, 'assessment_operator'::text]))`,
		),
		uniqueIndex("platform_grant_uq_1")
			.using("btree", table.account_id.asc().nullsLast(), table.capability.asc().nullsLast())
			.where(sql`(revoked_at IS NULL)`),
	],
);
export const feedback = pgTable(
	"feedback",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		account_id: uuid("account_id").notNull(),
		request_key: uuid("request_key").notNull(),
		category: text("category", { enum: ["bug", "suggestion", "question", "other"] }).notNull(),
		description: text("description").notNull(),
		page_label: text("page_label"),
		page_address: text("page_address"),
		church_label: text("church_label"),
		role_label: text("role_label"),
		browser: text("browser"),
		screen_width: integer("screen_width"),
		screen_height: integer("screen_height"),
		theme: text("theme", { enum: ["light", "dark"] }),
		app_version: text("app_version"),
		submitted_at: timestamp("submitted_at", { withTimezone: true, mode: "date" })
			.notNull()
			.default(sql`clock_timestamp()`),
		status: text("status", { enum: ["new", "reviewed", "resolved", "dismissed"] })
			.notNull()
			.default("new"),
		revision: int64("revision")
			.notNull()
			.default(sql`1`),
		reference: text("reference")
			.notNull()
			.default(
				sql`('FB-'::text || upper("substring"(replace((gen_random_uuid())::text, '-'::text, ''::text), 1, 12)))`,
			),
		publication_state: text("publication_state", {
			enum: ["pending", "publishing", "unknown", "published", "held"],
		})
			.notNull()
			.default("pending"),
		held_reason: text("held_reason", {
			enum: ["unsafe_fields", "github_refused", "search_failed", "ambiguous", "unresolved"],
		}),
		publication_payload: jsonb("publication_payload"),
		publication_hash: text("publication_hash"),
		repository_id: int64("repository_id"),
		repository_name: text("repository_name"),
		issue_number: integer("issue_number"),
		issue_url: text("issue_url"),
		published_at: timestamp("published_at", { withTimezone: true, mode: "date" }),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({ name: "feedback_account", columns: [table.account_id], foreignColumns: [account.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "feedback_record",
			columns: [table.id, table.account_id],
			foreignColumns: [record.id, record.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "feedback_pkey", columns: [table.id] }),
		uniqueIndex("feedback_request").using(
			"btree",
			table.account_id.asc().nullsLast(),
			table.request_key.asc().nullsLast(),
		),
		index("feedback_own").using(
			"btree",
			table.account_id.asc().nullsLast(),
			table.submitted_at.desc().nullsFirst(),
			table.id.desc().nullsFirst(),
		),
		index("feedback_triage").using("btree", table.submitted_at.desc().nullsFirst(), table.id.desc().nullsFirst()),
		uniqueIndex("feedback_reference").using("btree", table.reference.asc().nullsLast()),
		check("feedback_reference_format", sql`(reference ~ '^FB-[0-9A-F]{12}$'::text)`),
		check(
			"feedback_publication_state",
			sql`(publication_state = ANY (ARRAY['pending'::text, 'publishing'::text, 'unknown'::text, 'published'::text, 'held'::text]))`,
		),
		check(
			"feedback_held",
			sql`(((publication_state = 'held'::text) = (held_reason IS NOT NULL)) AND ((held_reason IS NULL) OR (held_reason = ANY (ARRAY['unsafe_fields'::text, 'github_refused'::text, 'search_failed'::text, 'ambiguous'::text, 'unresolved'::text]))))`,
		),
		check(
			"feedback_intent",
			sql`((publication_state <> ALL (ARRAY['publishing'::text, 'unknown'::text, 'published'::text])) OR ((publication_payload IS NOT NULL) AND (publication_hash IS NOT NULL) AND (repository_id IS NOT NULL) AND (repository_name IS NOT NULL)))`,
		),
		check(
			"feedback_issue",
			sql`((publication_state = 'published'::text) = ((issue_number IS NOT NULL) AND (issue_url IS NOT NULL) AND (published_at IS NOT NULL)))`,
		),
		check("feedback_revision", sql`(revision >= 1)`),
		check(
			"feedback_category",
			sql`(category = ANY (ARRAY['bug'::text, 'suggestion'::text, 'question'::text, 'other'::text]))`,
		),
		check(
			"feedback_status",
			sql`(status = ANY (ARRAY['new'::text, 'reviewed'::text, 'resolved'::text, 'dismissed'::text]))`,
		),
		check("feedback_description", sql`(length(btrim(description)) BETWEEN 1 AND 5000)`),
		check(
			"feedback_labels",
			sql`((length(page_label) <= 500) AND (length(church_label) <= 200) AND (length(role_label) <= 200) AND (length(browser) <= 500) AND (length(app_version) <= 100)) IS NOT FALSE`,
		),
		check(
			"feedback_address",
			sql`((page_address IS NULL) OR ((length(page_address) <= 500) AND (page_address ~~ '/%'::text) AND (strpos(page_address, '?'::text) = 0) AND (strpos(page_address, '#'::text) = 0)))`,
		),
		check("feedback_theme", sql`((theme IS NULL) OR (theme = ANY (ARRAY['light'::text, 'dark'::text])))`),
		check(
			"feedback_screen",
			sql`((screen_width IS NULL) OR ((screen_width >= 1) AND (screen_width <= 100000))) AND ((screen_height IS NULL) OR ((screen_height >= 1) AND (screen_height <= 100000)))`,
		),
	],
);
const careLevels = ["steady", "strained", "struggling"] as const;
export const private_calendar = pgTable(
	"private_calendar",
	{
		author_id: uuid("author_id").notNull(),
		plant_id: uuid("plant_id").notNull(),
		revision: int64("revision")
			.notNull()
			.default(sql`1`),
		zone: text("zone").notNull(),
		next_at: timestamp("next_at", { withTimezone: true, mode: "date" }).notNull(),
		preview_handle: uuid("preview_handle"),
		preview_revision: int64("preview_revision"),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({ name: "private_calendar_fk_0", columns: [table.author_id], foreignColumns: [account.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "private_calendar_fk_1", columns: [table.plant_id], foreignColumns: [plant.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "private_calendar_pkey", columns: [table.author_id, table.plant_id] }),
		index("private_calendar_ref_1").using("btree", table.plant_id.asc().nullsLast()),
		check("private_calendar_ck_0", sql`(revision >= 1)`),
		check("private_calendar_zone_iana", sql`(zone = ANY (${canonicalZones7}))`),
		check("private_calendar_preview", sql`((preview_handle IS NULL) = (preview_revision IS NULL))`),
	],
);
export const private_week = pgTable(
	"private_week",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		author_id: uuid("author_id").notNull(),
		plant_id: uuid("plant_id").notNull(),
		ordinal: integer("ordinal").notNull(),
		zone: text("zone").notNull(),
		starts_on: date("starts_on", { mode: "string" }).notNull(),
		ends_on: date("ends_on", { mode: "string" }).notNull(),
		starts_at: timestamp("starts_at", { withTimezone: true, mode: "date" }).notNull(),
		spiritual: text("spiritual", { enum: careLevels }),
		family: text("family", { enum: careLevels }),
		financial: text("financial", { enum: careLevels }),
		pace: text("pace", { enum: careLevels }),
		note: text("note"),
		answer_revision: integer("answer_revision").notNull().default(0),
		answered_at: timestamp("answered_at", { withTimezone: true, mode: "date" }),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({
			name: "private_week_fk_0",
			columns: [table.author_id, table.plant_id],
			foreignColumns: [private_calendar.author_id, private_calendar.plant_id],
		})
			.onDelete("cascade")
			.onUpdate("no action"),
		primaryKey({ name: "private_week_pkey", columns: [table.id] }),
		unique("private_week_uq_0").on(table.author_id, table.plant_id, table.ordinal),
		unique("private_week_uq_1").on(table.id, table.author_id),
		check("private_week_ck_0", sql`(ordinal >= 1)`),
		check("private_week_ck_1", sql`(ends_on = (starts_on + 6))`),
		check("private_week_ck_2", sql`(EXTRACT(isodow FROM starts_on) = (1)::numeric)`),
		check(
			"private_week_answer",
			sql`((answer_revision = 0) = (spiritual IS NULL)) AND (num_nulls(spiritual, family, financial, pace) = ANY (ARRAY[0, 4])) AND ((answer_revision = 0) = (answered_at IS NULL)) AND ((note IS NULL) OR (spiritual IS NOT NULL))`,
		),
		check(
			"private_week_levels",
			sql`((spiritual IS NULL) OR ((spiritual = ANY (ARRAY['steady'::text, 'strained'::text, 'struggling'::text])) AND (family = ANY (ARRAY['steady'::text, 'strained'::text, 'struggling'::text])) AND (financial = ANY (ARRAY['steady'::text, 'strained'::text, 'struggling'::text])) AND (pace = ANY (ARRAY['steady'::text, 'strained'::text, 'struggling'::text]))))`,
		),
		check("private_week_note", sql`((note IS NULL) OR ((char_length(note) >= 1) AND (char_length(note) <= 2000)))`),
		check("private_week_ck_3", sql`(answer_revision >= 0)`),
	],
);
export const private_week_revision = pgTable(
	"private_week_revision",
	{
		week_id: uuid("week_id").notNull(),
		author_id: uuid("author_id").notNull(),
		revision: integer("revision").notNull(),
		kind: text("kind", { enum: ["save", "correction"] }).notNull(),
		spiritual: text("spiritual", { enum: careLevels }).notNull(),
		family: text("family", { enum: careLevels }).notNull(),
		financial: text("financial", { enum: careLevels }).notNull(),
		pace: text("pace", { enum: careLevels }).notNull(),
		note: text("note"),
		calendar_revision: int64("calendar_revision").notNull(),
		request_key: text("request_key").notNull(),
		recorded_at: timestamp("recorded_at", { withTimezone: true, mode: "date" })
			.notNull()
			.default(sql`clock_timestamp()`),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({
			name: "private_week_revision_fk_0",
			columns: [table.week_id, table.author_id],
			foreignColumns: [private_week.id, private_week.author_id],
		})
			.onDelete("cascade")
			.onUpdate("no action"),
		primaryKey({ name: "private_week_revision_pkey", columns: [table.week_id, table.revision] }),
		unique("private_week_revision_uq_0").on(table.author_id, table.request_key),
		index("private_week_revision_ref_0").using(
			"btree",
			table.week_id.asc().nullsLast(),
			table.author_id.asc().nullsLast(),
		),
		check("private_week_revision_ck_0", sql`(revision >= 1)`),
		check("private_week_revision_ck_1", sql`(kind = ANY (ARRAY['save'::text, 'correction'::text]))`),
		check(
			"private_week_revision_levels",
			sql`((spiritual = ANY (ARRAY['steady'::text, 'strained'::text, 'struggling'::text])) AND (family = ANY (ARRAY['steady'::text, 'strained'::text, 'struggling'::text])) AND (financial = ANY (ARRAY['steady'::text, 'strained'::text, 'struggling'::text])) AND (pace = ANY (ARRAY['steady'::text, 'strained'::text, 'struggling'::text])))`,
		),
		check(
			"private_week_revision_note",
			sql`((note IS NULL) OR ((char_length(note) >= 1) AND (char_length(note) <= 2000)))`,
		),
		check("private_week_revision_ck_2", sql`((char_length(request_key) >= 1) AND (char_length(request_key) <= 200))`),
	],
);
export const provider_event = pgTable(
	"provider_event",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		event_key: text("event_key").notNull(),
		message_id: text("message_id").notNull(),
		kind: text("kind", {
			enum: ["accepted", "scheduled", "sent", "delivered", "bounced", "complained", "opened", "clicked", "cancelled"],
		}).notNull(),
		occurred_at: timestamp("occurred_at", { withTimezone: true, mode: "date" }).notNull(),
		received_at: timestamp("received_at", { withTimezone: true, mode: "date" }).notNull(),
		payload_hash: text("payload_hash").notNull(),
		mail_id: uuid("mail_id"),
		processed_at: timestamp("processed_at", { withTimezone: true, mode: "date" }),
		safe_payload: jsonb("safe_payload").notNull(),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({ name: "provider_event_fk_0", columns: [table.mail_id], foreignColumns: [mail.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "provider_event_fk_1", columns: [table.id], foreignColumns: [record.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "provider_event_pkey", columns: [table.id] }),
		unique("provider_event_uq_0").on(table.event_key),
		check(
			"provider_event_ck_0",
			sql`(kind = ANY (ARRAY['accepted'::text, 'scheduled'::text, 'sent'::text, 'delivered'::text, 'bounced'::text, 'complained'::text, 'opened'::text, 'clicked'::text, 'cancelled'::text]))`,
		),
		index("provider_event_ref_0").using("btree", table.mail_id.asc().nullsLast()),
	],
);
export const reading = pgTable(
	"reading",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		account_id: uuid("account_id").notNull(),
		article_id: uuid("article_id").notNull(),
		last_revision_id: uuid("last_revision_id"),
		plant_context_id: uuid("plant_context_id"),
		observed_fraction: numeric("observed_fraction").notNull(),
		last_viewed_at: timestamp("last_viewed_at", { withTimezone: true, mode: "date" }),
		completed_at: timestamp("completed_at", { withTimezone: true, mode: "date" }),
		completed_revision_id: uuid("completed_revision_id"),
		completed_fraction: numeric("completed_fraction"),
		policy_version: text("policy_version").notNull(),
		last_read_meaningful_sequence: int64("last_read_meaningful_sequence").notNull(),
		bookmarked: boolean("bookmarked").notNull(),
		revision: int64("revision")
			.notNull()
			.default(sql`1`),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({ name: "reading_fk_0", columns: [table.account_id], foreignColumns: [account.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "reading_fk_1", columns: [table.article_id], foreignColumns: [reference_item.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "reading_fk_2", columns: [table.last_revision_id], foreignColumns: [article_revision.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "reading_fk_3", columns: [table.plant_context_id], foreignColumns: [plant.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "reading_fk_4", columns: [table.completed_revision_id], foreignColumns: [article_revision.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "reading_fk_5",
			columns: [table.id, table.account_id],
			foreignColumns: [record.id, record.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "reading_pkey", columns: [table.id] }),
		unique("reading_uq_0").on(table.id, table.account_id),
		unique("reading_uq_1").on(table.account_id, table.article_id),
		check("reading_ck_0", sql`(revision >= 1)`),
		check("reading_ck_1", sql`((observed_fraction >= (0)::numeric) AND (observed_fraction <= (1)::numeric))`),
		check(
			"reading_ck_2",
			sql`((completed_fraction IS NULL) OR ((completed_fraction >= (0)::numeric) AND (completed_fraction <= (1)::numeric)))`,
		),
		check("reading_ck_3", sql`((completed_at IS NULL) = (completed_revision_id IS NULL))`),
		index("reading_ref_1").using("btree", table.article_id.asc().nullsLast()),
		index("reading_ref_2").using("btree", table.last_revision_id.asc().nullsLast()),
		index("reading_ref_3").using("btree", table.plant_context_id.asc().nullsLast()),
		index("reading_ref_4").using("btree", table.completed_revision_id.asc().nullsLast()),
	],
);
export const wiki_default_source = pgTable(
	"wiki_default_source",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		account_id: uuid("account_id")
			.notNull()
			.references(() => account.id, { onDelete: "cascade" }),
		plant_id: uuid("plant_id")
			.notNull()
			.references(() => plant.id, { onDelete: "cascade" }),
		organization_id: uuid("organization_id").references(() => organization.id, { onDelete: "cascade" }),
		updated_at: timestamp("updated_at", { withTimezone: true, mode: "date" }).notNull(),
	},
	(t): PgTableExtraConfigValue[] => [
		unique("wiki_default_source_key").on(t.account_id, t.plant_id),
		index("wiki_default_source_plant").using("btree", t.plant_id.asc().nullsLast()),
		index("wiki_default_source_organization").using("btree", t.organization_id.asc().nullsLast()),
	],
);
export const up_next_plant = pgTable(
	"up_next_plant",
	{
		plant_id: uuid("plant_id")
			.primaryKey()
			.references(() => plant.id, { onDelete: "cascade" }),
		releases: integer("releases").notNull(),
		swept_at: timestamp("swept_at", { withTimezone: true, mode: "date" }),
		dismissed_phase: integer("dismissed_phase"),
		dismissed_at: timestamp("dismissed_at", { withTimezone: true, mode: "date" }),
		notified: integer("notified").notNull().default(0),
		catch_up_dismissed_at: timestamp("catch_up_dismissed_at", { withTimezone: true, mode: "date" }),
	},
	(): PgTableExtraConfigValue[] => [
		check("up_next_plant_releases", sql`releases >= 0`),
		check("up_next_plant_dismissed", sql`(dismissed_phase IS NULL) = (dismissed_at IS NULL)`),
	],
);
export const up_next_step = pgTable(
	"up_next_step",
	{
		plant_id: uuid("plant_id")
			.notNull()
			.references(() => plant.id, { onDelete: "cascade" }),
		step_key: text("step_key").notNull(),
		phase: integer("phase").notNull(),
		cause: text("cause", {
			enum: ["phase", "launch_sunday", "first_vision_meeting", "step", "sign"],
		}).notNull(),
		release_number: integer("release_number").notNull(),
		after_move: boolean("after_move").notNull(),
		released_at: timestamp("released_at", { withTimezone: true, mode: "date" }).notNull(),
		answer: text("answer", { enum: ["later", "declined"] }),
		answered_at: timestamp("answered_at", { withTimezone: true, mode: "date" }),
		answered_phase: integer("answered_phase"),
	},
	(t): PgTableExtraConfigValue[] => [
		primaryKey({ name: "up_next_step_pkey", columns: [t.plant_id, t.step_key] }),
		check("up_next_step_cause", sql`cause IN ('phase','launch_sunday','first_vision_meeting','step','sign')`),
		check("up_next_step_answer", sql`answer IS NULL OR answer IN ('later','declined')`),
		check(
			"up_next_step_answered",
			sql`(answer IS NULL) = (answered_at IS NULL) AND (answer IS NULL) = (answered_phase IS NULL)`,
		),
		index("up_next_step_release").using("btree", t.plant_id.asc().nullsLast(), t.released_at.asc().nullsLast()),
	],
);
export const catch_up_step = pgTable(
	"catch_up_step",
	{
		plant_id: uuid("plant_id")
			.notNull()
			.references(() => plant.id, { onDelete: "cascade" }),
		step_key: text("step_key").notNull(),
		answer: text("answer", { enum: ["done", "declined"] }).notNull(),
		answered_at: timestamp("answered_at", { withTimezone: true, mode: "date" }).notNull(),
	},
	(t): PgTableExtraConfigValue[] => [
		primaryKey({ name: "catch_up_step_pkey", columns: [t.plant_id, t.step_key] }),
		check("catch_up_step_answer", sql`answer IN ('done','declined')`),
	],
);
export const record = pgTable(
	"record",
	{
		id: uuid("id").notNull(),
		kind: text("kind", {
			enum: [
				"account",
				"affiliation",
				"answer_review",
				"article_editor_state",
				"article_revision",
				"assessment",
				"assessment_contributor",
				"assessment_fact",
				"assignment_feedback",
				"attestation",
				"commitment",
				"communication",
				"communication_recipient",
				"contact_outcome",
				"conversation",
				"conversation_entry",
				"development_enrollment",
				"development_milestone",
				"development_program",
				"development_program_version",
				"development_reading",
				"development_stage",
				"digest_coverage",
				"discovery",
				"document",
				"document_revision",
				"effect",
				"enrollment_milestone",
				"enrollment_plan",
				"feature_flag",
				"feedback",
				"feedback_publication",
				"file_object",
				"finding",
				"four_cs",
				"generated_document",
				"household",
				"interview",
				"invitation",
				"job",
				"launch_debrief",
				"launch_guest",
				"launch_milestone",
				"launch_summary",
				"leadership_conversation",
				"lifecycle_witness",
				"mail",
				"mail_attempt",
				"mail_request",
				"meeting",
				"meeting_evaluation",
				"meeting_item",
				"message_template",
				"notice",
				"notification_preference",
				"obligation",
				"audit_event",
				"organization",
				"organization_person_removal",
				"participation",
				"passage",
				"person",
				"person_merge",
				"person_note",
				"person_skill",
				"phase_transition",
				"pipeline_person",
				"pipeline_sharing",
				"pipeline_stage",
				"pipeline_stage_move",
				"plant",
				"plant_geography",
				"platform_grant",
				"prompt_dismissal",
				"provider_event",
				"reader_feedback",
				"reading",
				"recurrence",
				"reference_activation",
				"reference_item",
				"reference_release",
				"reference_version",
				"residency_link",
				"responsibility",
				"review",
				"seat",
				"sending_goal",
				"suppression",
				"tag",
				"task",
				"team",
				"team_role",
				"team_tenure",
				"training_assignment",
				"training_credit",
				"training_program",
				"training_requirement",
				"training_version",
				"venue",
				"wiki_preference",
			],
		}).notNull(),
		tenant_id: uuid("tenant_id").notNull(),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({ name: "record_fk_0", columns: [table.tenant_id], foreignColumns: [tenant.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "record_pkey", columns: [table.id] }),
		unique("record_uq_0").on(table.id, table.tenant_id),
		check(
			"record_ck_0",
			sql`(kind = ANY (ARRAY['account'::text, 'affiliation'::text, 'answer_review'::text, 'article_editor_state'::text, 'article_revision'::text, 'assessment'::text, 'assessment_contributor'::text, 'assessment_fact'::text, 'assignment_feedback'::text, 'attestation'::text, 'commitment'::text, 'communication'::text, 'communication_recipient'::text, 'contact_outcome'::text, 'conversation'::text, 'conversation_entry'::text, 'development_enrollment'::text, 'development_milestone'::text, 'development_program'::text, 'development_program_version'::text, 'development_reading'::text, 'development_stage'::text, 'digest_coverage'::text, 'discovery'::text, 'document'::text, 'document_revision'::text, 'effect'::text, 'enrollment_milestone'::text, 'enrollment_plan'::text, 'feature_flag'::text, 'feedback'::text, 'feedback_publication'::text, 'file_object'::text, 'finding'::text, 'four_cs'::text, 'generated_document'::text, 'household'::text, 'interview'::text, 'invitation'::text, 'job'::text, 'launch_debrief'::text, 'launch_guest'::text, 'launch_milestone'::text, 'launch_summary'::text, 'leadership_conversation'::text, 'lifecycle_witness'::text, 'mail'::text, 'mail_attempt'::text, 'mail_request'::text, 'meeting'::text, 'meeting_evaluation'::text, 'meeting_item'::text, 'message_template'::text, 'notice'::text, 'notification_preference'::text, 'obligation'::text, 'audit_event'::text, 'organization'::text, 'organization_person_removal'::text, 'participation'::text, 'passage'::text, 'person'::text, 'person_merge'::text, 'person_note'::text, 'person_skill'::text, 'phase_transition'::text, 'pipeline_person'::text, 'pipeline_sharing'::text, 'pipeline_stage'::text, 'pipeline_stage_move'::text, 'plant'::text, 'plant_geography'::text, 'platform_grant'::text, 'prompt_dismissal'::text, 'provider_event'::text, 'reader_feedback'::text, 'reading'::text, 'recurrence'::text, 'reference_activation'::text, 'reference_item'::text, 'reference_release'::text, 'reference_version'::text, 'residency_link'::text, 'responsibility'::text, 'review'::text, 'seat'::text, 'sending_goal'::text, 'suppression'::text, 'tag'::text, 'task'::text, 'team'::text, 'team_role'::text, 'team_tenure'::text, 'training_assignment'::text, 'training_credit'::text, 'training_program'::text, 'training_requirement'::text, 'training_version'::text, 'venue'::text, 'wiki_preference'::text]))`,
		),
		check(
			"record_ck_1",
			sql`((kind <> ALL (ARRAY['account'::text, 'plant'::text, 'organization'::text])) OR (tenant_id = id))`,
		),
		index("record_ref_0").using("btree", table.tenant_id.asc().nullsLast()),
	],
);
export const recurrence = pgTable(
	"recurrence",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		plant_id: uuid("plant_id").notNull(),
		interval: text("interval", { enum: ["daily", "weekly", "biweekly", "monthly", "quarterly", "yearly"] }).notNull(),
		end_date: date("end_date", { mode: "string" }),
		timezone: text("timezone").notNull(),
		local_time: time("local_time"),
		source_task_id: uuid("source_task_id").notNull(),
		source_revision: int64("source_revision").notNull(),
		stopped_at: timestamp("stopped_at", { withTimezone: true, mode: "date" }),
		revision: int64("revision")
			.notNull()
			.default(sql`1`),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({ name: "recurrence_fk_0", columns: [table.plant_id], foreignColumns: [plant.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "recurrence_fk_1",
			columns: [table.source_task_id, table.plant_id],
			foreignColumns: [task.id, task.plant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "recurrence_fk_2",
			columns: [table.id, table.plant_id],
			foreignColumns: [record.id, record.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "recurrence_pkey", columns: [table.id] }),
		unique("recurrence_uq_0").on(table.id, table.plant_id),
		check("recurrence_ck_0", sql`(revision >= 1)`),
		check(
			"recurrence_ck_1",
			sql`("interval" = ANY (ARRAY['daily'::text, 'weekly'::text, 'biweekly'::text, 'monthly'::text, 'quarterly'::text, 'yearly'::text]))`,
		),
		check("recurrence_timezone_iana", sql`(timezone = ANY (${canonicalZones7}))`),
		index("recurrence_ref_0").using("btree", table.plant_id.asc().nullsLast()),
		index("recurrence_ref_1").using("btree", table.source_task_id.asc().nullsLast(), table.plant_id.asc().nullsLast()),
	],
);
export const reference_activation = pgTable(
	"reference_activation",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		release_id: uuid("release_id").notNull(),
		activation_number: int64("activation_number").notNull(),
		previous_id: uuid("previous_id"),
		activated_at: timestamp("activated_at", { withTimezone: true, mode: "date" }).notNull(),
		actor_id: uuid("actor_id"),
		actor_tombstone: text("actor_tombstone"),
		reason: text("reason").notNull(),
		expected_prior_number: int64("expected_prior_number").notNull(),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({
			name: "reference_activation_fk_0",
			columns: [table.release_id],
			foreignColumns: [reference_release.id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "reference_activation_fk_1",
			columns: [table.previous_id],
			foreignColumns: [reference_activation.id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "reference_activation_fk_2", columns: [table.actor_id], foreignColumns: [account.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "reference_activation_fk_3", columns: [table.id], foreignColumns: [record.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "reference_activation_pkey", columns: [table.id] }),
		unique("reference_activation_uq_0").on(table.activation_number),
		check("reference_activation_ck_0", sql`(num_nonnulls(actor_id, actor_tombstone) = 1)`),
		index("reference_activation_ref_0").using("btree", table.release_id.asc().nullsLast()),
		index("reference_activation_ref_1").using("btree", table.previous_id.asc().nullsLast()),
		index("reference_activation_ref_2").using("btree", table.actor_id.asc().nullsLast()),
	],
);
export const reference_item = pgTable(
	"reference_item",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		kind: text("kind", {
			enum: [
				"article",
				"section",
				"phase",
				"criterion",
				"rubric",
				"playbook",
				"task_template",
				"ministry_template",
				"mail_template",
				"document_template",
				"launch_inventory",
				"geography_region",
				"geography_dataset",
				"source",
				"qualification",
			],
		}).notNull(),
		canonical_key: text("canonical_key").notNull(),
		tenant_id: uuid("tenant_id").notNull(),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({ name: "reference_item_fk_0", columns: [table.tenant_id], foreignColumns: [tenant.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "reference_item_fk_1",
			columns: [table.id, table.tenant_id],
			foreignColumns: [record.id, record.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "reference_item_pkey", columns: [table.id] }),
		unique("reference_item_uq_0").on(table.kind, table.canonical_key),
		unique("reference_item_uq_1").on(table.id, table.tenant_id),
		check(
			"reference_item_ck_0",
			sql`(kind = ANY (ARRAY['article'::text, 'section'::text, 'phase'::text, 'criterion'::text, 'rubric'::text, 'playbook'::text, 'task_template'::text, 'ministry_template'::text, 'mail_template'::text, 'document_template'::text, 'launch_inventory'::text, 'geography_region'::text, 'geography_dataset'::text, 'source'::text, 'qualification'::text]))`,
		),
		index("reference_item_ref_0").using("btree", table.tenant_id.asc().nullsLast()),
	],
);
export const reference_release = pgTable(
	"reference_release",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		release_key: text("release_key").notNull(),
		artifact_locator: text("artifact_locator").notNull(),
		manifest_hash: text("manifest_hash").notNull(),
		state: text("state", { enum: ["building", "validated", "failed"] }).notNull(),
		complete_at: timestamp("complete_at", { withTimezone: true, mode: "date" }),
		validated_at: timestamp("validated_at", { withTimezone: true, mode: "date" }),
		approval_locator: text("approval_locator"),
		approval_hash: text("approval_hash"),
		chunker_version: text("chunker_version").notNull(),
		embedding_profile: text("embedding_profile").notNull(),
		embedding_dimensions: integer("embedding_dimensions").notNull(),
		revision: int64("revision")
			.notNull()
			.default(sql`1`),
		tenant_id: uuid("tenant_id").notNull(),
		source_revision_id: uuid("source_revision_id"),
		expected_passages: integer("expected_passages").notNull(),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({ name: "reference_release_fk_0", columns: [table.tenant_id], foreignColumns: [tenant.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "reference_release_fk_1",
			columns: [table.source_revision_id, table.tenant_id],
			foreignColumns: [article_revision.id, article_revision.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "reference_release_fk_2",
			columns: [table.id, table.tenant_id],
			foreignColumns: [record.id, record.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "reference_release_pkey", columns: [table.id] }),
		unique("reference_release_uq_0").on(table.release_key),
		unique("reference_release_uq_1").on(table.id, table.tenant_id),
		check("reference_release_ck_0", sql`(revision >= 1)`),
		check("reference_release_ck_1", sql`(state = ANY (ARRAY['building'::text, 'validated'::text, 'failed'::text]))`),
		check(
			"reference_release_ck_2",
			sql`((tenant_id = '00000000-0000-0000-0000-000000000000'::uuid) = (source_revision_id IS NULL))`,
		),
		index("reference_release_ref_0").using("btree", table.tenant_id.asc().nullsLast()),
		index("reference_release_ref_1").using(
			"btree",
			table.source_revision_id.asc().nullsLast(),
			table.tenant_id.asc().nullsLast(),
		),
	],
);
export const reference_version = pgTable(
	"reference_version",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		item_id: uuid("item_id").notNull(),
		release_id: uuid("release_id").notNull(),
		version_number: integer("version_number").notNull(),
		artifact_path: text("artifact_path").notNull(),
		content_hash: text("content_hash").notNull(),
		source_credit: text("source_credit").notNull(),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({ name: "reference_version_fk_0", columns: [table.item_id], foreignColumns: [reference_item.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "reference_version_fk_1", columns: [table.release_id], foreignColumns: [reference_release.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "reference_version_fk_2", columns: [table.id], foreignColumns: [record.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "reference_version_pkey", columns: [table.id] }),
		unique("reference_version_uq_0").on(table.item_id, table.version_number),
		unique("reference_version_uq_1").on(table.id, table.item_id),
		index("reference_version_ref_1").using("btree", table.release_id.asc().nullsLast()),
	],
);
export const relationship_invitation = pgTable(
	"relationship_invitation",
	{
		invitation_id: uuid("invitation_id").notNull(),
		plant_id: uuid("plant_id"),
		account_id: uuid("account_id"),
		sending_church_id: uuid("sending_church_id"),
		organization_id: uuid("organization_id").notNull(),
		inviter_description: text("inviter_description").notNull(),
		subject_revision: int64("subject_revision").notNull(),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({
			name: "relationship_invitation_account_id_fkey",
			columns: [table.account_id],
			foreignColumns: [account.id],
		})
			.onDelete("no action")
			.onUpdate("no action"),
		foreignKey({
			name: "relationship_invitation_invitation_id_fkey",
			columns: [table.invitation_id],
			foreignColumns: [invitation.id],
		})
			.onDelete("no action")
			.onUpdate("no action"),
		foreignKey({
			name: "relationship_invitation_organization_id_fkey",
			columns: [table.organization_id],
			foreignColumns: [organization.id],
		})
			.onDelete("no action")
			.onUpdate("no action"),
		primaryKey({ name: "relationship_invitation_pkey", columns: [table.invitation_id] }),
		foreignKey({ name: "relationship_invitation_plant_id_fkey", columns: [table.plant_id], foreignColumns: [plant.id] })
			.onDelete("no action")
			.onUpdate("no action"),
		foreignKey({
			name: "relationship_invitation_sending_church_id_fkey",
			columns: [table.sending_church_id],
			foreignColumns: [organization.id],
		})
			.onDelete("no action")
			.onUpdate("no action"),
		check("relationship_invitation_check", sql`(num_nonnulls(plant_id, account_id, sending_church_id) = 1)`),
		check("relationship_invitation_check1", sql`(organization_id IS DISTINCT FROM sending_church_id)`),
		check(
			"relationship_invitation_inviter_description_check",
			sql`((length(inviter_description) >= 1) AND (length(inviter_description) <= 500))`,
		),
		check("relationship_invitation_subject_revision_check", sql`(subject_revision >= 1)`),
		index("relationship_invitation_ref_0").using("btree", table.plant_id.asc().nullsLast()),
		index("relationship_invitation_ref_1").using("btree", table.account_id.asc().nullsLast()),
		index("relationship_invitation_ref_2").using("btree", table.organization_id.asc().nullsLast()),
	],
);
export const residency_link = pgTable(
	"residency_link",
	{
		id: uuid("id").notNull(),
		organization_id: uuid("organization_id").notNull(),
		person_id: uuid("person_id").notNull(),
		account_id: uuid("account_id"),
		affiliation_id: uuid("affiliation_id").notNull(),
		invitation_id: uuid("invitation_id").notNull(),
		accepted_at: timestamp("accepted_at", { withTimezone: true, mode: "date" }).notNull(),
		ended_at: timestamp("ended_at", { withTimezone: true, mode: "date" }),
		consent_revision: int64("consent_revision").notNull(),
		share_foundations: boolean("share_foundations")
			.notNull()
			.default(sql`false`),
		share_milestones: boolean("share_milestones")
			.notNull()
			.default(sql`false`),
		revision: int64("revision").notNull(),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({ name: "residency_link_fk_0", columns: [table.organization_id], foreignColumns: [organization.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "residency_link_fk_1",
			columns: [table.id, table.organization_id],
			foreignColumns: [record.id, record.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "residency_link_fk_2",
			columns: [table.person_id, table.organization_id],
			foreignColumns: [person.id, person.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "residency_link_fk_3", columns: [table.account_id], foreignColumns: [account.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "residency_link_fk_4", columns: [table.affiliation_id], foreignColumns: [affiliation.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "residency_link_fk_5",
			columns: [table.invitation_id, table.organization_id],
			foreignColumns: [invitation.id, invitation.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "residency_link_pkey", columns: [table.id] }),
		unique("residency_link_uq_0").on(table.id, table.organization_id),
		check("residency_link_ck_0", sql`(revision >= 1)`),
		check("residency_link_ck_1", sql`(consent_revision >= 1)`),
		check("residency_link_ck_2", sql`((ended_at IS NULL) OR (NOT (share_foundations OR share_milestones)))`),
		check("residency_link_ck_3", sql`((account_id IS NOT NULL) OR (ended_at IS NOT NULL))`),
		index("residency_link_ref_2").using(
			"btree",
			table.person_id.asc().nullsLast(),
			table.organization_id.asc().nullsLast(),
		),
		index("residency_link_ref_3").using("btree", table.account_id.asc().nullsLast()),
		index("residency_link_ref_4").using("btree", table.affiliation_id.asc().nullsLast()),
		index("residency_link_ref_5").using(
			"btree",
			table.invitation_id.asc().nullsLast(),
			table.organization_id.asc().nullsLast(),
		),
		uniqueIndex("residency_link_uq_1")
			.using("btree", table.organization_id.asc().nullsLast(), table.person_id.asc().nullsLast())
			.where(sql`(ended_at IS NULL)`),
		uniqueIndex("residency_link_uq_2")
			.using("btree", table.organization_id.asc().nullsLast(), table.account_id.asc().nullsLast())
			.where(sql`((ended_at IS NULL) AND (account_id IS NOT NULL))`),
	],
);
export const responsibility = pgTable(
	"responsibility",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		plant_id: uuid("plant_id").notNull(),
		team_id: uuid("team_id").notNull(),
		source_version_id: uuid("source_version_id"),
		source_line: text("source_line").notNull(),
		text: text("text").notNull(),
		sort_order: integer("sort_order").notNull(),
		completed_on: date("completed_on", { mode: "string" }),
		removed_at: timestamp("removed_at", { withTimezone: true, mode: "date" }),
		revision: int64("revision")
			.notNull()
			.default(sql`1`),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({ name: "responsibility_fk_0", columns: [table.plant_id], foreignColumns: [plant.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "responsibility_fk_1",
			columns: [table.team_id, table.plant_id],
			foreignColumns: [team.id, team.plant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "responsibility_fk_2",
			columns: [table.source_version_id],
			foreignColumns: [reference_version.id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "responsibility_fk_3",
			columns: [table.id, table.plant_id],
			foreignColumns: [record.id, record.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "responsibility_pkey", columns: [table.id] }),
		unique("responsibility_uq_0").on(table.id, table.plant_id),
		unique("responsibility_uq_1").on(table.team_id, table.source_version_id, table.source_line),
		check("responsibility_ck_0", sql`(revision >= 1)`),
		index("responsibility_ref_0").using("btree", table.plant_id.asc().nullsLast()),
		index("responsibility_ref_1").using("btree", table.team_id.asc().nullsLast(), table.plant_id.asc().nullsLast()),
		index("responsibility_ref_2").using("btree", table.source_version_id.asc().nullsLast()),
	],
);
export const schema_migration = pgTable(
	"schema_migration",
	{
		name: text("name").notNull(),
		applied_at: timestamp("applied_at", { withTimezone: true, mode: "date" })
			.notNull()
			.default(sql`now()`),
		sha256: text("sha256").notNull(),
		provenance: text("provenance", { enum: ["original", "adopted"] }).notNull(),
	},
	(table): PgTableExtraConfigValue[] => [
		primaryKey({ name: "schema_migration_pkey", columns: [table.name] }),
		check("schema_migration_provenance_check", sql`(provenance = ANY (ARRAY['original'::text, 'adopted'::text]))`),
		check("schema_migration_sha256_check", sql`(sha256 ~ '^[a-f0-9]{64}$'::text)`),
	],
);
export const schema_backfill = pgTable(
	"schema_backfill",
	{
		name: text("name").notNull(),
		applied_at: timestamp("applied_at", { withTimezone: true, mode: "date" })
			.notNull()
			.default(sql`now()`),
		changed: integer("changed").notNull(),
	},
	(table): PgTableExtraConfigValue[] => [
		primaryKey({ name: "schema_backfill_pkey", columns: [table.name] }),
		check("schema_backfill_name", sql`${table.name} ~ '^[a-z][a-z0-9_]{0,62}$'`),
		check("schema_backfill_changed", sql`${table.changed} >= 0`),
	],
);
export const seat = pgTable(
	"seat",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		account_id: uuid("account_id").notNull(),
		plant_id: uuid("plant_id"),
		organization_id: uuid("organization_id"),
		role: text("role", { enum: ["owner", "admin", "member"] }).notNull(),
		accepted_at: timestamp("accepted_at", { withTimezone: true, mode: "date" }).notNull(),
		ended_at: timestamp("ended_at", { withTimezone: true, mode: "date" }),
		invitation_id: uuid("invitation_id"),
		revision: int64("revision")
			.notNull()
			.default(sql`1`),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({ name: "seat_fk_0", columns: [table.account_id], foreignColumns: [account.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "seat_fk_1", columns: [table.plant_id], foreignColumns: [plant.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "seat_fk_2", columns: [table.organization_id], foreignColumns: [organization.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "seat_fk_3", columns: [table.invitation_id], foreignColumns: [invitation.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "seat_fk_4", columns: [table.id], foreignColumns: [record.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "seat_pkey", columns: [table.id] }),
		check("seat_ck_0", sql`(revision >= 1)`),
		check("seat_ck_1", sql`(role = ANY (ARRAY['owner'::text, 'admin'::text, 'member'::text]))`),
		check("seat_ck_2", sql`(num_nonnulls(plant_id, organization_id) = 1)`),
		unique("seat_id_organization").on(table.id, table.organization_id),
		index("seat_ref_3").using("btree", table.invitation_id.asc().nullsLast()),
		uniqueIndex("seat_uq_0")
			.using("btree", table.account_id.asc().nullsLast())
			.where(sql`(ended_at IS NULL)`),
		uniqueIndex("seat_uq_1")
			.using("btree", table.plant_id.asc().nullsLast())
			.where(sql`((role = 'owner'::text) AND (ended_at IS NULL))`),
		uniqueIndex("seat_uq_2")
			.using("btree", table.organization_id.asc().nullsLast())
			.where(sql`((role = 'owner'::text) AND (ended_at IS NULL))`),
	],
);
export const suppression = pgTable(
	"suppression",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		address_hash: text("address_hash").notNull(),
		reason: text("reason", { enum: ["hard_bounce", "complaint"] }).notNull(),
		source_event_id: uuid("source_event_id").notNull(),
		suppressed_at: timestamp("suppressed_at", { withTimezone: true, mode: "date" }).notNull(),
		cleared_at: timestamp("cleared_at", { withTimezone: true, mode: "date" }),
		clear_operation_id: uuid("clear_operation_id"),
		revision: int64("revision")
			.notNull()
			.default(sql`1`),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({ name: "suppression_fk_0", columns: [table.source_event_id], foreignColumns: [provider_event.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "suppression_fk_1", columns: [table.clear_operation_id], foreignColumns: [audit_event.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "suppression_fk_2", columns: [table.id], foreignColumns: [record.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "suppression_pkey", columns: [table.id] }),
		unique("suppression_uq_0").on(table.address_hash),
		check("suppression_ck_0", sql`(revision >= 1)`),
		check("suppression_ck_1", sql`(reason = ANY (ARRAY['hard_bounce'::text, 'complaint'::text]))`),
		index("suppression_ref_0").using("btree", table.source_event_id.asc().nullsLast()),
		index("suppression_ref_1").using("btree", table.clear_operation_id.asc().nullsLast()),
	],
);
export const tag = pgTable(
	"tag",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		plant_id: uuid("plant_id").notNull(),
		name: text("name").notNull(),
		normalized_name: text("normalized_name").notNull(),
		color: text("color"),
		revision: int64("revision")
			.notNull()
			.default(sql`1`),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({ name: "tag_fk_0", columns: [table.plant_id], foreignColumns: [plant.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "tag_fk_1", columns: [table.id, table.plant_id], foreignColumns: [record.id, record.tenant_id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "tag_pkey", columns: [table.id] }),
		unique("tag_uq_0").on(table.id, table.plant_id),
		unique("tag_uq_1").on(table.plant_id, table.normalized_name),
		check("tag_ck_0", sql`(revision >= 1)`),
		check("tag_ck_1", sql`((length(btrim(name)) >= 1) AND (length(btrim(name)) <= 100))`),
		check("tag_ck_2", sql`(normalized_name = lower(btrim(name)))`),
	],
);
export const task = pgTable(
	"task",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		plant_id: uuid("plant_id").notNull(),
		title: text("title").notNull(),
		description: text("description"),
		category: text("category", {
			enum: [
				"administrative",
				"vision_meeting",
				"follow_up",
				"general",
				"ministry_team",
				"launch_prep",
				"training",
				"promotion",
				"recurring",
				"facilities",
			],
		}).notNull(),
		priority: text("priority", { enum: ["low", "medium", "high", "urgent"] }).notNull(),
		status: text("status", {
			enum: ["not_started", "in_progress", "blocked", "complete", "no_longer_needed"],
		}).notNull(),
		creator_id: uuid("creator_id"),
		created_at: timestamp("created_at", { withTimezone: true, mode: "date" }).notNull(),
		due_kind: text("due_kind", { enum: ["undated", "date_only", "timed"] }).notNull(),
		due_date: date("due_date", { mode: "string" }),
		due_time: time("due_time"),
		timezone: text("timezone"),
		due_at: timestamp("due_at", { withTimezone: true, mode: "date" }),
		resolver_version: text("resolver_version"),
		person_id: uuid("person_id"),
		meeting_id: uuid("meeting_id"),
		team_id: uuid("team_id"),
		launch_id: uuid("launch_id"),
		parent_id: uuid("parent_id"),
		position: integer("position"),
		series_id: uuid("series_id"),
		occurrence_key: text("occurrence_key"),
		predecessor_id: uuid("predecessor_id"),
		obligation_id: uuid("obligation_id"),
		completed_at: timestamp("completed_at", { withTimezone: true, mode: "date" }),
		deleted_at: timestamp("deleted_at", { withTimezone: true, mode: "date" }),
		revision: int64("revision")
			.notNull()
			.default(sql`1`),
		prerequisite_ids: uuid("prerequisite_ids")
			.array()
			.notNull()
			.default(sql`'{}'::uuid[]`),
		launch_task_key: text("launch_task_key"),
		step_key: text("step_key"),
		step_organization_id: uuid("step_organization_id"),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({
			name: "task_fk_15",
			columns: [table.step_organization_id],
			foreignColumns: [organization.id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "task_fk_0", columns: [table.plant_id], foreignColumns: [plant.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "task_fk_1", columns: [table.creator_id], foreignColumns: [account.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "task_fk_10",
			columns: [table.obligation_id, table.plant_id],
			foreignColumns: [obligation.id, obligation.plant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "task_fk_14",
			columns: [table.id, table.plant_id],
			foreignColumns: [record.id, record.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "task_fk_3",
			columns: [table.person_id, table.plant_id],
			foreignColumns: [person.id, person.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "task_fk_4",
			columns: [table.meeting_id, table.plant_id],
			foreignColumns: [meeting.id, meeting.plant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "task_fk_5",
			columns: [table.team_id, table.plant_id],
			foreignColumns: [team.id, team.plant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "task_fk_6", columns: [table.launch_id], foreignColumns: [launch.plant_id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "task_fk_7",
			columns: [table.parent_id, table.plant_id],
			foreignColumns: [task.id, task.plant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "task_fk_8",
			columns: [table.series_id, table.plant_id],
			foreignColumns: [recurrence.id, recurrence.plant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "task_fk_9",
			columns: [table.predecessor_id, table.plant_id],
			foreignColumns: [task.id, task.plant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "task_pkey", columns: [table.id] }),
		unique("task_uq_0").on(table.id, table.plant_id),
		check("task_ck_0", sql`(revision >= 1)`),
		check(
			"task_ck_1",
			sql`(status = ANY (ARRAY['not_started'::text, 'in_progress'::text, 'blocked'::text, 'complete'::text, 'no_longer_needed'::text]))`,
		),
		check("task_ck_10", sql`((launch_id IS NULL) OR (launch_id = plant_id))`),
		check("task_ck_2", sql`(priority = ANY (ARRAY['low'::text, 'medium'::text, 'high'::text, 'urgent'::text]))`),
		check("task_ck_3", sql`(due_kind = ANY (ARRAY['undated'::text, 'date_only'::text, 'timed'::text]))`),
		check("task_ck_4", sql`(num_nonnulls(person_id, meeting_id, team_id, launch_id) <= 1)`),
		check("task_ck_5", sql`((parent_id IS NULL) OR (parent_id <> id))`),
		check(
			"task_ck_6",
			sql`((parent_id IS NULL) OR ((due_kind = 'undated'::text) AND (series_id IS NULL) AND (occurrence_key IS NULL) AND (predecessor_id IS NULL) AND (obligation_id IS NULL) AND (num_nonnulls(person_id, meeting_id, team_id, launch_id) = 0)))`,
		),
		check(
			"task_ck_7",
			sql`(((due_kind = 'undated'::text) AND (num_nonnulls(due_date, due_time, timezone, due_at, resolver_version) = 0)) OR ((due_kind = 'date_only'::text) AND (due_date IS NOT NULL) AND (num_nonnulls(due_time, timezone, due_at, resolver_version) = 0)) OR ((due_kind = 'timed'::text) AND (num_nonnulls(due_date, due_time, timezone, due_at, resolver_version) = 5)))`,
		),
		check("task_ck_8", sql`((status = 'complete'::text) = (completed_at IS NOT NULL))`),
		check(
			"task_ck_9",
			sql`(category = ANY (ARRAY['administrative'::text, 'vision_meeting'::text, 'follow_up'::text, 'general'::text, 'ministry_team'::text, 'launch_prep'::text, 'training'::text, 'promotion'::text, 'recurring'::text, 'facilities'::text]))`,
		),
		check(
			"task_ck_11",
			sql`((cardinality(prerequisite_ids) <= 50) AND (NOT (id = ANY (prerequisite_ids))) AND ((parent_id IS NULL) OR (cardinality(prerequisite_ids) = 0)))`,
		),
		check("task_ck_12", sql`((step_key IS NULL) OR (parent_id IS NULL))`),
		check("task_ck_13", sql`((step_organization_id IS NULL) OR (step_key IS NOT NULL))`),
		check("task_timezone_iana", sql`(timezone = ANY (${canonicalZones7}))`),
		index("task_ref_0").using("btree", table.plant_id.asc().nullsLast()),
		index("task_ref_1").using("btree", table.creator_id.asc().nullsLast()),
		index("task_ref_10").using("btree", table.obligation_id.asc().nullsLast(), table.plant_id.asc().nullsLast()),
		index("task_ref_3").using("btree", table.person_id.asc().nullsLast(), table.plant_id.asc().nullsLast()),
		index("task_ref_4").using("btree", table.meeting_id.asc().nullsLast(), table.plant_id.asc().nullsLast()),
		index("task_ref_5").using("btree", table.team_id.asc().nullsLast(), table.plant_id.asc().nullsLast()),
		index("task_ref_6").using("btree", table.launch_id.asc().nullsLast()),
		index("task_ref_7").using("btree", table.parent_id.asc().nullsLast(), table.plant_id.asc().nullsLast()),
		index("task_ref_8").using("btree", table.series_id.asc().nullsLast(), table.plant_id.asc().nullsLast()),
		index("task_ref_9").using("btree", table.predecessor_id.asc().nullsLast(), table.plant_id.asc().nullsLast()),
		uniqueIndex("task_uq_5")
			.using("btree", table.plant_id.asc().nullsLast(), table.launch_task_key.asc().nullsLast())
			.where(sql`(launch_task_key IS NOT NULL)`),
		uniqueIndex("task_uq_1")
			.using("btree", table.series_id.asc().nullsLast(), table.occurrence_key.asc().nullsLast())
			.where(sql`((series_id IS NOT NULL) AND (deleted_at IS NULL))`),
		uniqueIndex("task_uq_2")
			.using("btree", table.series_id.asc().nullsLast(), table.predecessor_id.asc().nullsLast())
			.where(sql`((predecessor_id IS NOT NULL) AND (deleted_at IS NULL))`),
		uniqueIndex("task_uq_3")
			.using("btree", table.series_id.asc().nullsLast())
			.where(
				sql`((series_id IS NOT NULL) AND (deleted_at IS NULL) AND (status <> ALL (ARRAY['complete'::text, 'no_longer_needed'::text])))`,
			),
		uniqueIndex("task_uq_4")
			.using("btree", table.obligation_id.asc().nullsLast())
			.where(sql`((obligation_id IS NOT NULL) AND (deleted_at IS NULL))`),
	],
);
export const task_assignee = pgTable(
	"task_assignee",
	{
		plant_id: uuid("plant_id").notNull(),
		task_id: uuid("task_id").notNull(),
		account_id: uuid("account_id").notNull(),
		added_at: timestamp("added_at", { withTimezone: true, mode: "date" })
			.notNull()
			.default(sql`now()`),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({ name: "task_assignee_fk_0", columns: [table.plant_id], foreignColumns: [plant.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "task_assignee_fk_1",
			columns: [table.task_id, table.plant_id],
			foreignColumns: [task.id, task.plant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "task_assignee_fk_2", columns: [table.account_id], foreignColumns: [account.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "task_assignee_pkey", columns: [table.task_id, table.account_id] }),
		index("task_assignee_ref_0").using("btree", table.plant_id.asc().nullsLast()),
		index("task_assignee_ref_2").using("btree", table.account_id.asc().nullsLast(), table.plant_id.asc().nullsLast()),
	],
);
export const task_invitee = pgTable(
	"task_invitee",
	{
		plant_id: uuid("plant_id").notNull(),
		task_id: uuid("task_id").notNull(),
		invitation_id: uuid("invitation_id").notNull(),
		added_at: timestamp("added_at", { withTimezone: true, mode: "date" })
			.notNull()
			.default(sql`clock_timestamp()`),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({
			name: "task_invitee_task_fk",
			columns: [table.task_id, table.plant_id],
			foreignColumns: [task.id, task.plant_id],
		})
			.onDelete("cascade")
			.onUpdate("no action"),
		foreignKey({
			name: "task_invitee_invitation_fk",
			columns: [table.invitation_id, table.plant_id],
			foreignColumns: [invitation.id, invitation.tenant_id],
		})
			.onDelete("cascade")
			.onUpdate("no action"),
		primaryKey({ name: "task_invitee_pkey", columns: [table.task_id] }),
		index("task_invitee_invitation").using("btree", table.invitation_id.asc().nullsLast()),
	],
);
export const team = pgTable(
	"team",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		plant_id: uuid("plant_id").notNull(),
		name: text("name").notNull(),
		description: text("description"),
		icon: text("icon"),
		template_version_id: uuid("template_version_id"),
		template_key: text("template_key"),
		state: text("state", { enum: ["forming", "active", "paused"] }).notNull(),
		archived_at: timestamp("archived_at", { withTimezone: true, mode: "date" }),
		sort_order: integer("sort_order").notNull(),
		leader_person_id: uuid("leader_person_id"),
		leader_source: text("leader_source", { enum: ["explicit", "role_derived", "legacy"] }),
		leader_role_id: uuid("leader_role_id"),
		responsibility_offer: text("responsibility_offer", { enum: ["accepted", "declined"] }),
		revision: int64("revision")
			.notNull()
			.default(sql`1`),
		responsibility_offer_version_id: uuid("responsibility_offer_version_id"),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({ name: "team_fk_0", columns: [table.plant_id], foreignColumns: [plant.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "team_fk_1", columns: [table.template_version_id], foreignColumns: [reference_version.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "team_fk_2",
			columns: [table.leader_person_id, table.plant_id],
			foreignColumns: [person.id, person.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "team_fk_3",
			columns: [table.leader_role_id, table.plant_id],
			foreignColumns: [team_role.id, team_role.plant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "team_fk_4",
			columns: [table.responsibility_offer_version_id],
			foreignColumns: [reference_version.id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "team_fk_5",
			columns: [table.id, table.plant_id],
			foreignColumns: [record.id, record.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "team_pkey", columns: [table.id] }),
		unique("team_uq_0").on(table.id, table.plant_id),
		check("team_ck_0", sql`(revision >= 1)`),
		check("team_ck_1", sql`(state = ANY (ARRAY['forming'::text, 'active'::text, 'paused'::text]))`),
		check("team_ck_2", sql`(leader_source = ANY (ARRAY['explicit'::text, 'role_derived'::text, 'legacy'::text]))`),
		check("team_ck_3", sql`(responsibility_offer = ANY (ARRAY['accepted'::text, 'declined'::text]))`),
		check("team_ck_4", sql`((leader_person_id IS NULL) = (leader_source IS NULL))`),
		check("team_ck_5", sql`((responsibility_offer IS NULL) = (responsibility_offer_version_id IS NULL))`),
		index("team_ref_1").using("btree", table.template_version_id.asc().nullsLast()),
		index("team_ref_2").using("btree", table.leader_person_id.asc().nullsLast(), table.plant_id.asc().nullsLast()),
		index("team_ref_3").using("btree", table.leader_role_id.asc().nullsLast(), table.plant_id.asc().nullsLast()),
		index("team_ref_4").using("btree", table.responsibility_offer_version_id.asc().nullsLast()),
		uniqueIndex("team_uq_1")
			.using("btree", table.plant_id.asc().nullsLast(), table.template_key.asc().nullsLast())
			.where(sql`(template_key IS NOT NULL)`),
	],
);
export const team_role = pgTable(
	"team_role",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		plant_id: uuid("plant_id").notNull(),
		team_id: uuid("team_id").notNull(),
		name: text("name").notNull(),
		description: text("description"),
		leadership: boolean("leadership").notNull(),
		time_commitment: text("time_commitment"),
		desired_skills: text("desired_skills"),
		sort_order: integer("sort_order").notNull(),
		template_key: text("template_key"),
		retired_at: timestamp("retired_at", { withTimezone: true, mode: "date" }),
		responsibility_key: text("responsibility_key", {
			enum: [
				"worship",
				"children",
				"assimilation",
				"small_groups",
				"administration_finance",
				"facilities",
				"promotion",
				"technology",
				"prayer",
			],
		}),
		revision: int64("revision")
			.notNull()
			.default(sql`1`),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({ name: "team_role_fk_0", columns: [table.plant_id], foreignColumns: [plant.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "team_role_fk_1",
			columns: [table.team_id, table.plant_id],
			foreignColumns: [team.id, team.plant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "team_role_fk_2",
			columns: [table.id, table.plant_id],
			foreignColumns: [record.id, record.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "team_role_pkey", columns: [table.id] }),
		unique("team_role_uq_0").on(table.id, table.plant_id),
		check("team_role_ck_0", sql`(revision >= 1)`),
		check(
			"team_role_ck_1",
			sql`(responsibility_key = ANY (ARRAY['worship'::text, 'children'::text, 'assimilation'::text, 'small_groups'::text, 'administration_finance'::text, 'facilities'::text, 'promotion'::text, 'technology'::text, 'prayer'::text]))`,
		),
		index("team_role_ref_0").using("btree", table.plant_id.asc().nullsLast()),
		index("team_role_ref_1").using("btree", table.team_id.asc().nullsLast(), table.plant_id.asc().nullsLast()),
		uniqueIndex("team_role_uq_1")
			.using("btree", table.team_id.asc().nullsLast(), table.template_key.asc().nullsLast())
			.where(sql`(template_key IS NOT NULL)`),
	],
);
export const team_tenure = pgTable(
	"team_tenure",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		plant_id: uuid("plant_id").notNull(),
		role_id: uuid("role_id").notNull(),
		person_id: uuid("person_id").notNull(),
		started_on: date("started_on", { mode: "string" }).notNull(),
		ended_on: date("ended_on", { mode: "string" }),
		previous_tenure_id: uuid("previous_tenure_id"),
		revision: int64("revision")
			.notNull()
			.default(sql`1`),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({ name: "team_tenure_fk_0", columns: [table.plant_id], foreignColumns: [plant.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "team_tenure_fk_1",
			columns: [table.role_id, table.plant_id],
			foreignColumns: [team_role.id, team_role.plant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "team_tenure_fk_2",
			columns: [table.person_id, table.plant_id],
			foreignColumns: [person.id, person.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "team_tenure_fk_3",
			columns: [table.previous_tenure_id, table.plant_id],
			foreignColumns: [team_tenure.id, team_tenure.plant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "team_tenure_fk_4",
			columns: [table.id, table.plant_id],
			foreignColumns: [record.id, record.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "team_tenure_pkey", columns: [table.id] }),
		unique("team_tenure_uq_0").on(table.id, table.plant_id),
		check("team_tenure_ck_0", sql`(revision >= 1)`),
		check("team_tenure_ck_1", sql`((ended_on IS NULL) OR (ended_on >= started_on))`),
		index("team_tenure_ref_0").using("btree", table.plant_id.asc().nullsLast()),
		index("team_tenure_ref_1").using("btree", table.role_id.asc().nullsLast(), table.plant_id.asc().nullsLast()),
		index("team_tenure_ref_2").using("btree", table.person_id.asc().nullsLast(), table.plant_id.asc().nullsLast()),
		index("team_tenure_ref_3").using(
			"btree",
			table.previous_tenure_id.asc().nullsLast(),
			table.plant_id.asc().nullsLast(),
		),
		uniqueIndex("team_tenure_uq_1")
			.using("btree", table.role_id.asc().nullsLast())
			.where(sql`(ended_on IS NULL)`),
	],
);
export const tenant = pgTable(
	"tenant",
	{
		id: uuid("id").notNull(),
		kind: text("kind", { enum: ["account", "plant", "organization", "global"] }).notNull(),
	},
	(table): PgTableExtraConfigValue[] => [
		primaryKey({ name: "tenant_pkey", columns: [table.id] }),
		check(
			"tenant_ck_0",
			sql`(kind = ANY (ARRAY['account'::text, 'plant'::text, 'organization'::text, 'global'::text]))`,
		),
		check("tenant_ck_1", sql`((kind = 'global'::text) = (id = '00000000-0000-0000-0000-000000000000'::uuid))`),
	],
);
export const venue = pgTable(
	"venue",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		plant_id: uuid("plant_id").notNull(),
		name: text("name").notNull(),
		address: text("address").notNull(),
		contact_name: text("contact_name"),
		phone: text("phone"),
		email: text("email"),
		cost_description: text("cost_description"),
		capacity: integer("capacity"),
		notes: text("notes"),
		archived_at: timestamp("archived_at", { withTimezone: true, mode: "date" }),
		revision: int64("revision")
			.notNull()
			.default(sql`1`),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({ name: "venue_fk_0", columns: [table.plant_id], foreignColumns: [plant.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "venue_fk_1",
			columns: [table.id, table.plant_id],
			foreignColumns: [record.id, record.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "venue_pkey", columns: [table.id] }),
		unique("venue_uq_0").on(table.id, table.plant_id),
		check("venue_ck_0", sql`(revision >= 1)`),
		check("venue_ck_1", sql`((capacity IS NULL) OR (capacity >= 1))`),
		index("venue_ref_0").using("btree", table.plant_id.asc().nullsLast()),
	],
);
export const meeting_kit_item = pgTable(
	"meeting_kit_item",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		plant_id: uuid("plant_id").notNull(),
		meeting_id: uuid("meeting_id").notNull(),
		item_key: text("item_key").notNull(),
		position: integer("position").notNull(),
		category: text("category", { enum: ["essential", "materials", "setup", "av", "organization"] }).notNull(),
		text: text("text").notNull(),
		assignee_person_id: uuid("assignee_person_id"),
		checked: boolean("checked").notNull().default(false),
		checked_at: timestamp("checked_at", { withTimezone: true, mode: "date" }),
		notes: text("notes"),
		revision: int64("revision")
			.notNull()
			.default(sql`1`),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({ name: "meeting_kit_item_fk_0", columns: [table.plant_id], foreignColumns: [plant.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "meeting_kit_item_fk_1",
			columns: [table.meeting_id, table.plant_id],
			foreignColumns: [meeting.id, meeting.plant_id],
		})
			.onDelete("cascade")
			.onUpdate("no action"),
		foreignKey({
			name: "meeting_kit_item_fk_2",
			columns: [table.assignee_person_id, table.plant_id],
			foreignColumns: [person.id, person.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "meeting_kit_item_pkey", columns: [table.id] }),
		unique("meeting_kit_item_uq_0").on(table.meeting_id, table.item_key),
		check("meeting_kit_item_ck_0", sql`(revision >= 1)`),
		check(
			"meeting_kit_item_ck_1",
			sql`(category = ANY (ARRAY['essential'::text, 'materials'::text, 'setup'::text, 'av'::text, 'organization'::text]))`,
		),
		check("meeting_kit_item_ck_2", sql`(checked = (checked_at IS NOT NULL))`),
		check("meeting_kit_item_ck_3", sql`((char_length(text) >= 1) AND (char_length(text) <= 200))`),
		check("meeting_kit_item_ck_4", sql`((notes IS NULL) OR (char_length(notes) <= 1000))`),
		index("meeting_kit_item_ref_0").using(
			"btree",
			table.assignee_person_id.asc().nullsLast(),
			table.plant_id.asc().nullsLast(),
		),
	],
);

export const onboarding_setup = pgTable(
	"onboarding_setup",
	{
		plant_id: uuid("plant_id")
			.primaryKey()
			.references(() => plant.id),
		account_id: uuid("account_id")
			.notNull()
			.unique()
			.references(() => account.id),
		creation_operation_id: uuid("creation_operation_id")
			.notNull()
			.unique()
			.references(() => audit_event.id),
		lead: jsonb("lead").notNull(),
		journey: jsonb("journey").notNull(),
		launch: jsonb("launch").notNull(),
		people_step: text("people_step", { enum: ["pending", "saved", "skipped"] }).notNull(),
		completed_material_revision: int64("completed_material_revision"),
	},
	(t): PgTableExtraConfigValue[] => [
		check("onboarding_people_step", sql`${t.people_step} IN ('pending','saved','skipped')`),
		check(
			"onboarding_completion_revision",
			sql`${t.completed_material_revision} IS NULL OR ${t.completed_material_revision} >= 1`,
		),
	],
);
export const settings_preview = pgTable(
	"settings_preview",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		account_id: uuid("account_id")
			.notNull()
			.references(() => account.id),
		tenant_id: uuid("tenant_id")
			.notNull()
			.references(() => tenant.id),
		kind: text("kind", { enum: ["plant_timezone", "personal_timezone"] }).notNull(),
		expected_revision: int64("expected_revision").notNull(),
		value: jsonb("value").notNull(),
		expires_at: timestamp("expires_at", { withTimezone: true, mode: "date" }).notNull(),
	},
	(t): PgTableExtraConfigValue[] => [
		check("settings_preview_kind", sql`${t.kind} IN ('plant_timezone','personal_timezone')`),
	],
);

export const conversation = pgTable(
	"conversation",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		tenant_id: uuid("tenant_id")
			.notNull()
			.references(() => tenant.id),
		account_id: uuid("account_id")
			.notNull()
			.references(() => account.id),
		context_kind: text("context_kind", {
			enum: ["account", "plant", "sending_church", "sending_network"],
		}).notNull(),
		title: text("title").notNull(),
		last_sequence: int64("last_sequence")
			.notNull()
			.default(sql`0`),
		active_turn_id: uuid("active_turn_id"),
		active_session_id: uuid("active_session_id").references(() => auth_session.id, { onDelete: "set null" }),
		created_at: timestamp("created_at", { withTimezone: true, mode: "date" })
			.notNull()
			.default(sql`clock_timestamp()`),
		updated_at: timestamp("updated_at", { withTimezone: true, mode: "date" })
			.notNull()
			.default(sql`clock_timestamp()`),
	},
	(t): PgTableExtraConfigValue[] => [
		check("conversation_title", sql`char_length(${t.title}) BETWEEN 1 AND 120`),
		foreignKey({
			name: "conversation_active_turn",
			columns: [t.active_turn_id, t.tenant_id],
			foreignColumns: [job.id, job.tenant_id],
		}),
		index("conversation_owner_recent").on(t.account_id, t.tenant_id, t.updated_at, t.id),
		unique("conversation_identity").on(t.id, t.tenant_id),
	],
);
export const conversation_event = pgTable(
	"conversation_event",
	{
		conversation_id: uuid("conversation_id")
			.notNull()
			.references(() => conversation.id, { onDelete: "cascade" }),
		sequence: int64("sequence").notNull(),
		turn_id: uuid("turn_id").references(() => job.id),
		kind: text("kind", { enum: ["user_message", "assistant_text", "tool_result", "status"] }).notNull(),
		body: jsonb("body").notNull(),
		request_key: text("request_key"),
		created_at: timestamp("created_at", { withTimezone: true, mode: "date" })
			.notNull()
			.default(sql`clock_timestamp()`),
	},
	(t): PgTableExtraConfigValue[] => [
		primaryKey({ name: "conversation_event_pkey", columns: [t.conversation_id, t.sequence] }),
		unique("conversation_event_request").on(t.conversation_id, t.request_key),
		check("conversation_event_body", sql`jsonb_typeof(${t.body})='object'`),
	],
);

export const model_spend = pgTable(
	"model_spend",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		month: date("month", { mode: "string" }).notNull(),
		charged_micro_usd: int64("charged_micro_usd").notNull(),
	},
	(t): PgTableExtraConfigValue[] => [
		unique("model_spend_month_key").on(t.month),
		check("model_spend_month", sql`${t.month}=date_trunc('month',${t.month})::date`),
		check("model_spend_charged", sql`${t.charged_micro_usd} >= 0`),
	],
);

export const evry_question_day = pgTable(
	"evry_question_day",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		account_id: uuid("account_id")
			.notNull()
			.references(() => account.id, { onDelete: "cascade" }),
		day: date("day", { mode: "string" }).notNull(),
		questions: integer("questions").notNull(),
	},
	(t): PgTableExtraConfigValue[] => [
		unique("evry_question_day_key").on(t.account_id, t.day),
		check("evry_question_day_questions", sql`${t.questions} >= 0`),
	],
);

export const embedding_spend = pgTable(
	"embedding_spend",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		day: date("day", { mode: "string" }).notNull(),
		purpose: text("purpose", { enum: ["query", "rebuild", "publish"] }).notNull(),
		usage: int64("usage").notNull(),
	},
	(t): PgTableExtraConfigValue[] => [
		unique("embedding_spend_day_key").on(t.day, t.purpose),
		check("embedding_spend_purpose", sql`${t.purpose} IN ('query','rebuild','publish')`),
		check("embedding_spend_usage", sql`${t.usage} >= 0`),
	],
);

export const person_import = pgTable(
	"person_import",
	{
		id: uuid("id").notNull(),
		tenant_id: uuid("tenant_id")
			.notNull()
			.references(() => tenant.id),
		job_id: uuid("job_id").notNull(),
		actor_id: uuid("actor_id").references(() => account.id, { onDelete: "set null" }),
		plan: jsonb("plan").notNull(),
		upload: text("upload"),
		failed: jsonb("failed")
			.notNull()
			.default(sql`'[]'::jsonb`),
	},
	(t): PgTableExtraConfigValue[] => [
		primaryKey({ name: "person_import_pkey", columns: [t.id] }),
		unique("person_import_job").on(t.job_id),
		foreignKey({
			name: "person_import_job_owner",
			columns: [t.job_id, t.tenant_id],
			foreignColumns: [job.id, job.tenant_id],
		}).onDelete("cascade"),
		check("person_import_plan", sql`jsonb_typeof(${t.plan})='object'`),
		check("person_import_failed", sql`jsonb_typeof(${t.failed})='array'`),
	],
);
export const proposal = pgTable(
	"proposal",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		tenant_id: uuid("tenant_id")
			.notNull()
			.references(() => tenant.id),
		account_id: uuid("account_id")
			.notNull()
			.references(() => account.id),
		conversation_id: uuid("conversation_id").notNull(),
		operation: text("operation", { enum: ["people.updatePerson"] }).notNull(),
		revision: integer("revision").notNull().default(1),
		input: jsonb("input").notNull(),
		review: jsonb("review").notNull(),
		digest: text("digest").notNull(),
		state: text("state", { enum: ["pending", "approved", "cancelled", "expired"] }).notNull(),
		expires_at: timestamp("expires_at", { withTimezone: true, mode: "date" }).notNull(),
		approved_at: timestamp("approved_at", { withTimezone: true, mode: "date" }),
		approved_session_id: uuid("approved_session_id").references(() => auth_session.id, { onDelete: "set null" }),
		job_id: uuid("job_id"),
		outcome: text("outcome", { enum: ["completed", "failed", "refused"] }),
		receipt: jsonb("receipt"),
		created_at: timestamp("created_at", { withTimezone: true, mode: "date" })
			.notNull()
			.default(sql`clock_timestamp()`),
		updated_at: timestamp("updated_at", { withTimezone: true, mode: "date" })
			.notNull()
			.default(sql`clock_timestamp()`),
	},
	(t): PgTableExtraConfigValue[] => [
		check("proposal_revision", sql`${t.revision} >= 1`),
		check("proposal_approval", sql`(${t.state}='approved') = (${t.approved_at} IS NOT NULL)`),
		check("proposal_outcome", sql`${t.outcome} IS NULL OR ${t.state}='approved'`),
		check("proposal_json", sql`jsonb_typeof(${t.input})='object' AND jsonb_typeof(${t.review})='object'`),
		foreignKey({
			name: "proposal_conversation_owner",
			columns: [t.conversation_id, t.tenant_id],
			foreignColumns: [conversation.id, conversation.tenant_id],
		}).onDelete("cascade"),
		foreignKey({ name: "proposal_job", columns: [t.job_id, t.tenant_id], foreignColumns: [job.id, job.tenant_id] }),
		index("proposal_conversation").on(t.conversation_id),
		index("proposal_ref_0").on(t.job_id, t.tenant_id),
	],
);

export const audit_event = pgTable(
	"audit_event",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		tenant_id: uuid("tenant_id").notNull(),
		actor_id: uuid("actor_id"),
		actor_token: text("actor_token"),
		system_cause: text("system_cause"),
		action: text("action").notNull(),
		kind: text("kind").notNull(),
		subject_type: text("subject_type").notNull().default("record"),
		subject_id: uuid("subject_id").notNull(),
		before_value: jsonb("before_value"),
		after_value: jsonb("after_value"),
		occurred_at: timestamp("occurred_at", { withTimezone: true, mode: "date" })
			.notNull()
			.default(sql`clock_timestamp()`),
		recorded_at: timestamp("recorded_at", { withTimezone: true, mode: "date" })
			.notNull()
			.default(sql`clock_timestamp()`),
		before_revision: int64("before_revision"),
		after_revision: int64("after_revision"),
		reason: text("reason"),
		request_key: text("request_key"),
		request_identity: jsonb("request_identity"),
		result: jsonb("result"),
		command_id: uuid("command_id"),
		event_key: text("event_key"),
		metadata: jsonb("metadata").notNull().default({}),
	},
	(table): PgTableExtraConfigValue[] => [
		check(
			"audit_action",
			sql.raw(
				"(action IN ('account.deletion_requested','affiliation.approved','affiliation.ended','attestation.corrected','attestation.recorded','branding.changed','communication.draft_deleted','communication.draft_saved','communication.rescheduled','communication.scheduled','communication.send_intended','communication.template_archived','communication.template_created','communication.template_deleted','communication.template_forked','communication.template_updated','deletion.cancelled','deletion.live_purge_completed','development.enrolled','development.enrollment_updated','development.feedback_recorded','development.milestone_confirmed','development.milestone_marked','development.milestone_recorded','development.plan_saved','development.program_created','development.version_applied','development.version_published','documents.archived','documents.church_archived','documents.church_restored','documents.branding_changed','documents.copied','documents.created_from_template','documents.designated','documents.export_deleted','documents.exported','documents.generated','documents.imported','documents.purged','documents.saved','documents.template_deleted','documents.template_details_changed','documents.template_saved','documents.template_updated','documents.uploaded','evry.conversation_created','evry.proposal_approved','evry.proposal_cancelled','evry.proposal_prepared','evry.proposal_retried','evry.proposal_revised','evry.turn_cancelled','evry.turn_retried','evry.turn_submitted','feedback.publication_held','feedback.publication_intended','feedback.publication_unknown','feedback.published','feedback.received','feedback.status_changed','files.finalized','flags.changed','followup.corrected','followup.recorded','identity.credential_changed','identity.credential_observed','identity.domain_accepted','identity.email_changed','identity.sessions_revoked','intelligence.assessed','intelligence.assessment_opened','intelligence.feedback_saved','intelligence.refresh_requested','intelligence.released','invitation.changed','invitation.claimed','invitation.revoked','launch.changed','launch.corrected','launch.debrief_submitted','launch.outcome_recorded','launch.summary_published','mail.accepted','mail.cancelled','mail.delivered','mail.reconciled','mail.refused','meetings.changed','meetings.corrected','meetings.finalized','meetings.response_recorded','meetings.rsvp_recorded','membership.created','membership.ended','membership.role_changed','organization.profile_changed','people.corrected','people.created','people.duplicate_dismissed','people.duplicate_restored','people.merged','people.recorded','people.removed','people.restored','people.retired','people.stage_changed','people.unmerged','people.updated','phase.created','phase.declared','phase.transitioned','plant.created','organization.deletion_requested','plant.deletion_requested','plant.profile_changed','recovery.copy_expired','recovery.restored','reference.activated','roles.changed','settings.changed','sharing.changed','tasks.changed','tasks.completed','tasks.waived','teams.changed','training.assigned','training.assignment_removed','training.completed','training.corrected','training.revoked','wiki.bookmark_changed','wiki.hidden','wiki.published','wiki.reading_recorded','wiki.source_order_changed'))",
			),
		),
		check(
			"audit_kind",
			sql.raw(
				"(kind IN ('create','edit','correct','retire','restore','merge','unmerge','stage_change','classification_change','commitment_change','assign','remove','accept','revoke','resend','role_change','leader_change','tick','untick','archive','earn','revoke_credit','offer_answer','publish','hide','read','progress','complete','reopen','waive','supersede','finalize','reconcile','noop','triage','suppress','suppression_clear','preference','model_attempt','tool_attempt','effect_result','mail_member','outcome','declaration','movement'))",
			),
		),
		check("audit_attribution", sql`num_nonnulls(actor_id,actor_token,system_cause)>=1`),
		check(
			"audit_projection",
			sql`jsonb_typeof(metadata)='object' AND (metadata->'diff' IS NULL OR (jsonb_typeof(metadata->'diff')='object' AND octet_length(convert_to((metadata->'diff')::text,'UTF8'))<=2048))`,
		),
		foreignKey({ name: "audit_command", columns: [table.command_id], foreignColumns: [audit_event.id] }).onDelete(
			"set null",
		),
		foreignKey({ name: "audit_public_subject", columns: [table.subject_id], foreignColumns: [record.id] }),
		primaryKey({ name: "audit_event_pkey", columns: [table.id] }),
		unique("audit_event_identity").on(table.id, table.tenant_id),
		unique("audit_request_key").on(table.tenant_id, table.request_key),
		unique("audit_event_key").on(table.subject_id, table.event_key),
		foreignKey({ name: "audit_event_owner", columns: [table.tenant_id], foreignColumns: [tenant.id] }),
		foreignKey({ name: "audit_event_actor", columns: [table.actor_id], foreignColumns: [account.id] }).onDelete(
			"set null",
		),
		index("audit_subject_history").on(table.tenant_id, table.subject_id, table.occurred_at, table.id),
		index("audit_command").on(table.command_id),
		index("audit_tenant_action_latest").on(table.tenant_id, table.action, table.occurred_at, table.id),
		index("audit_actor_action").on(table.actor_id, table.action, table.occurred_at, table.id),
	],
);
export const person_merge = pgTable(
	"person_merge",
	{
		id: uuid("id").notNull(),
		tenant_id: uuid("tenant_id")
			.notNull()
			.references(() => tenant.id),
		source_id: uuid("source_id").notNull(),
		survivor_id: uuid("survivor_id").notNull(),
		merged_at: timestamp("merged_at", { withTimezone: true, mode: "date" })
			.notNull()
			.default(sql`clock_timestamp()`),
		prior: jsonb("prior").notNull(),
		moved: jsonb("moved").notNull(),
		source_revision: int64("source_revision").notNull(),
		survivor_revision: int64("survivor_revision").notNull(),
		references_digest: text("references_digest").notNull(),
		unmerged_at: timestamp("unmerged_at", { withTimezone: true, mode: "date" }),
	},
	(t): PgTableExtraConfigValue[] => [
		primaryKey({ name: "person_merge_pkey", columns: [t.id] }),
		foreignKey({
			name: "person_merge_source",
			columns: [t.source_id, t.tenant_id],
			foreignColumns: [person.id, person.tenant_id],
		}).onDelete("cascade"),
		foreignKey({
			name: "person_merge_survivor",
			columns: [t.survivor_id, t.tenant_id],
			foreignColumns: [person.id, person.tenant_id],
		}).onDelete("cascade"),
		check("person_merge_distinct", sql`${t.source_id}<>${t.survivor_id}`),
		check("person_merge_prior", sql`jsonb_typeof(${t.prior})='object'`),
		check("person_merge_moved", sql`jsonb_typeof(${t.moved})='object'`),
		uniqueIndex("person_merge_open_source")
			.on(t.source_id)
			.where(sql`unmerged_at IS NULL`),
		index("person_merge_survivor_ref").on(t.survivor_id, t.tenant_id),
	],
);
export const person_email_opt_out = pgTable(
	"person_email_opt_out",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		plant_id: uuid("plant_id")
			.notNull()
			.references(() => plant.id),
		person_id: uuid("person_id").notNull(),
		opted_out_at: timestamp("opted_out_at", { withTimezone: true, mode: "date" })
			.notNull()
			.default(sql`clock_timestamp()`),
		undone_at: timestamp("undone_at", { withTimezone: true, mode: "date" }),
	},
	(t): PgTableExtraConfigValue[] => [
		primaryKey({ name: "person_email_opt_out_pkey", columns: [t.id] }),
		foreignKey({
			name: "person_email_opt_out_person",
			columns: [t.person_id, t.plant_id],
			foreignColumns: [person.id, person.tenant_id],
		}).onDelete("cascade"),
		check("person_email_opt_out_undone", sql`((undone_at IS NULL) OR (undone_at >= opted_out_at))`),
		uniqueIndex("person_email_opt_out_current")
			.on(t.person_id)
			.where(sql`undone_at IS NULL`),
		index("person_email_opt_out_plant").on(t.plant_id, t.person_id),
	],
);
export const guardian_contact = pgTable(
	"guardian_contact",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		plant_id: uuid("plant_id")
			.notNull()
			.references(() => plant.id),
		child_person_id: uuid("child_person_id").notNull(),
		guardian_person_id: uuid("guardian_person_id").notNull(),
		household_id: uuid("household_id").notNull(),
		created_at: timestamp("created_at", { withTimezone: true, mode: "date" })
			.notNull()
			.default(sql`clock_timestamp()`),
	},
	(t): PgTableExtraConfigValue[] => [
		primaryKey({ name: "guardian_contact_pkey", columns: [t.id] }),
		foreignKey({
			name: "guardian_contact_child",
			columns: [t.child_person_id, t.plant_id],
			foreignColumns: [person.id, person.tenant_id],
		}).onDelete("cascade"),
		foreignKey({
			name: "guardian_contact_guardian",
			columns: [t.guardian_person_id, t.plant_id],
			foreignColumns: [person.id, person.tenant_id],
		}).onDelete("cascade"),
		foreignKey({
			name: "guardian_contact_household",
			columns: [t.household_id, t.plant_id],
			foreignColumns: [household.id, household.plant_id],
		}).onDelete("cascade"),
		check("guardian_contact_distinct", sql`child_person_id <> guardian_person_id`),
		uniqueIndex("guardian_contact_pair").on(t.plant_id, t.child_person_id, t.guardian_person_id),
		index("guardian_contact_ref_0").on(t.child_person_id, t.plant_id),
		index("guardian_contact_ref_1").on(t.guardian_person_id, t.plant_id),
		index("guardian_contact_household").on(t.household_id, t.plant_id),
	],
);
export const person_duplicate_dismissal = pgTable(
	"person_duplicate_dismissal",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		plant_id: uuid("plant_id")
			.notNull()
			.references(() => plant.id),
		person_id: uuid("person_id").notNull(),
		with_person_id: uuid("with_person_id").notNull(),
		dismissed_at: timestamp("dismissed_at", { withTimezone: true, mode: "date" })
			.notNull()
			.default(sql`clock_timestamp()`),
	},
	(t): PgTableExtraConfigValue[] => [
		primaryKey({ name: "person_duplicate_dismissal_pkey", columns: [t.id] }),
		foreignKey({
			name: "person_duplicate_dismissal_person",
			columns: [t.person_id, t.plant_id],
			foreignColumns: [person.id, person.tenant_id],
		}).onDelete("cascade"),
		foreignKey({
			name: "person_duplicate_dismissal_with",
			columns: [t.with_person_id, t.plant_id],
			foreignColumns: [person.id, person.tenant_id],
		}).onDelete("cascade"),
		check("person_duplicate_dismissal_distinct", sql`person_id <> with_person_id`),
		uniqueIndex("person_duplicate_dismissal_pair").on(t.plant_id, t.person_id, t.with_person_id),
		index("person_duplicate_dismissal_ref_0").on(t.person_id, t.plant_id),
		index("person_duplicate_dismissal_ref_1").on(t.with_person_id, t.plant_id),
	],
);
export const record_correction = pgTable(
	"record_correction",
	{
		id: uuid("id").notNull(),
		plant_id: uuid("plant_id")
			.notNull()
			.references(() => plant.id),
		person_id: uuid("person_id").notNull(),
		record_type: text("record_type", { enum: ["assessment", "interview", "commitment"] }).notNull(),
		record_id: uuid("record_id").notNull(),
		corrected_at: timestamp("corrected_at", { withTimezone: true, mode: "date" })
			.notNull()
			.default(sql`clock_timestamp()`),
		before_value: jsonb("before_value").notNull(),
		after_value: jsonb("after_value").notNull(),
		reason: text("reason"),
	},
	(t): PgTableExtraConfigValue[] => [
		primaryKey({ name: "record_correction_pkey", columns: [t.id] }),
		foreignKey({
			name: "record_correction_person",
			columns: [t.person_id, t.plant_id],
			foreignColumns: [person.id, person.tenant_id],
		}).onDelete("cascade"),
		foreignKey({
			name: "record_correction_target",
			columns: [t.record_id, t.plant_id],
			foreignColumns: [record.id, record.tenant_id],
		}).onDelete("cascade"),
		check("record_correction_type", sql`${t.record_type} IN ('assessment','interview','commitment')`),
		index("record_correction_record").on(t.plant_id, t.record_id, t.corrected_at),
		index("record_correction_ref_0").on(t.person_id, t.plant_id),
	],
);
export const commitment_change = pgTable(
	"commitment_change",
	{
		id: uuid("id").notNull(),
		plant_id: uuid("plant_id")
			.notNull()
			.references(() => plant.id),
		person_id: uuid("person_id").notNull(),
		kind: text("kind", { enum: ["withdrawn", "reactivated"] }).notNull(),
		effective_on: date("effective_on", { mode: "string" }).notNull(),
		actor_id: uuid("actor_id").references(() => account.id, { onDelete: "set null" }),
		recorded_at: timestamp("recorded_at", { withTimezone: true, mode: "date" })
			.notNull()
			.default(sql`clock_timestamp()`),
	},
	(t): PgTableExtraConfigValue[] => [
		primaryKey({ name: "commitment_change_pkey", columns: [t.id] }),
		foreignKey({
			name: "commitment_change_person",
			columns: [t.person_id, t.plant_id],
			foreignColumns: [person.id, person.tenant_id],
		}).onDelete("cascade"),
		check("commitment_change_kind", sql`${t.kind} IN ('withdrawn','reactivated')`),
		index("commitment_change_person_order").on(t.person_id, t.plant_id, t.effective_on, t.recorded_at),
	],
);
export const training_program = pgTable(
	"training_program",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		plant_id: uuid("plant_id").notNull(),
		team_id: uuid("team_id"),
		name: text("name").notNull(),
		required: boolean("required").notNull(),
		version: integer("version").notNull().default(1),
		revision: int64("revision")
			.notNull()
			.default(sql`1`),
		archived_at: timestamp("archived_at", { withTimezone: true, mode: "date" }),
	},
	(t): PgTableExtraConfigValue[] => [
		foreignKey({ name: "training_program_fk_0", columns: [t.plant_id], foreignColumns: [plant.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "training_program_fk_1",
			columns: [t.team_id, t.plant_id],
			foreignColumns: [team.id, team.plant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "training_program_pkey", columns: [t.id] }),
		unique("training_program_uq_0").on(t.id, t.plant_id),
		check("training_program_ck_0", sql`(revision >= 1)`),
		check("training_program_ck_1", sql`(version >= 1)`),
		check("training_program_ck_2", sql`((char_length(name) >= 1) AND (char_length(name) <= 200))`),
		index("training_program_ref_0").using("btree", t.plant_id.asc().nullsLast()),
		index("training_program_ref_1").using("btree", t.team_id.asc().nullsLast(), t.plant_id.asc().nullsLast()),
	],
);
export const training_assignment = pgTable(
	"training_assignment",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		plant_id: uuid("plant_id").notNull(),
		program_id: uuid("program_id").notNull(),
		person_id: uuid("person_id").notNull(),
		version: integer("version").notNull(),
		state: text("state", { enum: ["active", "removed"] }).notNull(),
		effective_on: date("effective_on", { mode: "string" }).notNull(),
		ended_on: date("ended_on", { mode: "string" }),
		revision: int64("revision")
			.notNull()
			.default(sql`1`),
	},
	(t): PgTableExtraConfigValue[] => [
		foreignKey({ name: "training_assignment_fk_0", columns: [t.plant_id], foreignColumns: [plant.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "training_assignment_fk_1",
			columns: [t.program_id, t.plant_id],
			foreignColumns: [training_program.id, training_program.plant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "training_assignment_fk_2",
			columns: [t.person_id, t.plant_id],
			foreignColumns: [person.id, person.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "training_assignment_pkey", columns: [t.id] }),
		unique("training_assignment_uq_0").on(t.id, t.plant_id),
		check("training_assignment_ck_0", sql`(revision >= 1)`),
		check("training_assignment_ck_1", sql`(version >= 1)`),
		check("training_assignment_ck_2", sql`(state = ANY (ARRAY['active'::text, 'removed'::text]))`),
		check("training_assignment_ck_3", sql`((state = 'active'::text) = (ended_on IS NULL))`),
		check("training_assignment_ck_4", sql`((ended_on IS NULL) OR (ended_on >= effective_on))`),
		index("training_assignment_ref_0").using("btree", t.plant_id.asc().nullsLast()),
		index("training_assignment_ref_1").using("btree", t.program_id.asc().nullsLast(), t.plant_id.asc().nullsLast()),
		index("training_assignment_ref_2").using("btree", t.person_id.asc().nullsLast(), t.plant_id.asc().nullsLast()),
		uniqueIndex("training_assignment_uq_1")
			.using("btree", t.plant_id.asc().nullsLast(), t.program_id.asc().nullsLast(), t.person_id.asc().nullsLast())
			.where(sql`(state = 'active'::text)`),
	],
);
export const training_credit = pgTable(
	"training_credit",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		plant_id: uuid("plant_id").notNull(),
		person_id: uuid("person_id").notNull(),
		program_id: uuid("program_id"),
		kind: text("kind", { enum: ["earned", "revoked", "service"] }).notNull(),
		version: integer("version"),
		earned_on: date("earned_on", { mode: "string" }),
		verifier_account_id: uuid("verifier_account_id"),
		attendance_days: integer("attendance_days"),
		volunteer_days: integer("volunteer_days"),
		recorded_at: timestamp("recorded_at", { withTimezone: true, mode: "date" })
			.notNull()
			.default(sql`clock_timestamp()`),
		revision: int64("revision")
			.notNull()
			.default(sql`1`),
	},
	(t): PgTableExtraConfigValue[] => [
		foreignKey({ name: "training_credit_fk_0", columns: [t.plant_id], foreignColumns: [plant.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "training_credit_fk_1",
			columns: [t.person_id, t.plant_id],
			foreignColumns: [person.id, person.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "training_credit_fk_2",
			columns: [t.program_id, t.plant_id],
			foreignColumns: [training_program.id, training_program.plant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "training_credit_fk_3", columns: [t.verifier_account_id], foreignColumns: [account.id] })
			.onDelete("set null")
			.onUpdate("no action"),
		primaryKey({ name: "training_credit_pkey", columns: [t.id] }),
		unique("training_credit_uq_0").on(t.id, t.plant_id),
		check("training_credit_ck_0", sql`(revision >= 1)`),
		check("training_credit_ck_1", sql`(kind = ANY (ARRAY['earned'::text, 'revoked'::text, 'service'::text]))`),
		check(
			"training_credit_ck_2",
			sql`((kind = 'earned'::text) AND (program_id IS NOT NULL) AND (version IS NOT NULL) AND (earned_on IS NOT NULL) AND (attendance_days IS NULL) AND (volunteer_days IS NULL)) OR ((kind = 'revoked'::text) AND (program_id IS NOT NULL) AND (version IS NOT NULL) AND (earned_on IS NULL) AND (attendance_days IS NULL) AND (volunteer_days IS NULL)) OR ((kind = 'service'::text) AND (program_id IS NULL) AND (version IS NULL) AND (earned_on IS NULL) AND (attendance_days IS NOT NULL) AND (volunteer_days IS NOT NULL) AND (attendance_days >= 0) AND (volunteer_days >= 0))`,
		),
		index("training_credit_ref_0").using("btree", t.plant_id.asc().nullsLast()),
		index("training_credit_ref_1").using("btree", t.person_id.asc().nullsLast(), t.plant_id.asc().nullsLast()),
		index("training_credit_ref_2").using("btree", t.program_id.asc().nullsLast(), t.plant_id.asc().nullsLast()),
		index("training_credit_ref_3").using("btree", t.verifier_account_id.asc().nullsLast()),
		index("training_credit_order").using(
			"btree",
			t.person_id.asc().nullsLast(),
			t.program_id.asc().nullsLast(),
			t.recorded_at.asc().nullsLast(),
		),
	],
);
export const message_template = pgTable(
	"message_template",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		plant_id: uuid("plant_id").notNull(),
		source_key: text("source_key"),
		name: text("name").notNull(),
		description: text("description"),
		category: text("category", {
			enum: ["meeting_invitation", "meeting_reminder", "follow_up", "announcement"],
		}).notNull(),
		meeting_type: text("meeting_type", { enum: ["vision_meeting", "orientation", "team_meeting"] }),
		subject: text("subject").notNull(),
		body_html: text("body_html").notNull(),
		body_text: text("body_text").notNull(),
		archived_at: timestamp("archived_at", { withTimezone: true, mode: "date" }),
		revision: int64("revision")
			.notNull()
			.default(sql`1`),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({ name: "message_template_fk_0", columns: [table.plant_id], foreignColumns: [plant.id] })
			.onDelete("cascade")
			.onUpdate("no action"),
		foreignKey({
			name: "message_template_fk_1",
			columns: [table.id, table.plant_id],
			foreignColumns: [record.id, record.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "message_template_pkey", columns: [table.id] }),
		unique("message_template_uq_0").on(table.id, table.plant_id),
		check("message_template_ck_0", sql`(revision >= 1)`),
		check(
			"message_template_ck_1",
			sql`(category = ANY (ARRAY['meeting_invitation'::text, 'meeting_reminder'::text, 'follow_up'::text, 'announcement'::text]))`,
		),
		check(
			"message_template_ck_2",
			sql`(meeting_type = ANY (ARRAY['vision_meeting'::text, 'orientation'::text, 'team_meeting'::text]))`,
		),
		check("message_template_ck_3", sql`((length(btrim(name)) >= 1) AND (length(btrim(name)) <= 255))`),
		check("message_template_ck_4", sql`((description IS NULL) OR (length(description) <= 1000))`),
		check("message_template_ck_5", sql`((length(btrim(subject)) >= 1) AND (length(btrim(subject)) <= 500))`),
		check("message_template_ck_6", sql`(length(btrim(body_html)) >= 1)`),
		check("message_template_ck_7", sql`((meeting_type IS NULL) OR (category = 'meeting_invitation'::text))`),
		check(
			"message_template_ck_8",
			sql`((source_key IS NULL) OR ((length(source_key) >= 1) AND (length(source_key) <= 80)))`,
		),
		index("message_template_ref_0").using("btree", table.plant_id.asc().nullsLast()),
		uniqueIndex("message_template_uq_1")
			.using("btree", table.plant_id.asc().nullsLast(), table.source_key.asc().nullsLast())
			.where(sql`(source_key IS NOT NULL)`),
	],
);
export const communication = pgTable(
	"communication",
	{
		id: uuid("id").notNull(),
		plant_id: uuid("plant_id").notNull(),
		author_id: uuid("author_id"),
		revision: int64("revision")
			.notNull()
			.default(sql`1`),
		state: text("state", { enum: ["draft", "reviewed", "scheduled"] }).notNull(),
		subject: text("subject"),
		body_html: text("body_html"),
		body_text: text("body_text"),
		template_id: uuid("template_id"),
		template_source: text("template_source"),
		meeting_id: uuid("meeting_id"),
		audience: jsonb("audience")
			.notNull()
			.default(sql`'{"groups":[],"teamIds":[],"personIds":[]}'::jsonb`),
		review_digest: text("review_digest"),
		scheduled_at: timestamp("scheduled_at", { withTimezone: true, mode: "date" }),
		created_at: timestamp("created_at", { withTimezone: true, mode: "date" })
			.notNull()
			.default(sql`clock_timestamp()`),
		updated_at: timestamp("updated_at", { withTimezone: true, mode: "date" })
			.notNull()
			.default(sql`clock_timestamp()`),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({ name: "communication_fk_0", columns: [table.plant_id], foreignColumns: [plant.id] })
			.onDelete("cascade")
			.onUpdate("no action"),
		foreignKey({ name: "communication_fk_1", columns: [table.author_id], foreignColumns: [account.id] })
			.onDelete("set null")
			.onUpdate("no action"),
		foreignKey({
			name: "communication_fk_2",
			columns: [table.template_id, table.plant_id],
			foreignColumns: [message_template.id, message_template.plant_id],
		})
			.onDelete("no action")
			.onUpdate("no action"),
		foreignKey({ name: "communication_fk_3", columns: [table.meeting_id], foreignColumns: [meeting.id] })
			.onDelete("set null")
			.onUpdate("no action"),
		foreignKey({
			name: "communication_fk_4",
			columns: [table.id, table.plant_id],
			foreignColumns: [record.id, record.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "communication_pkey", columns: [table.id] }),
		unique("communication_uq_0").on(table.id, table.plant_id),
		check("communication_ck_0", sql`(revision >= 1)`),
		check("communication_ck_1", sql`(state = ANY (ARRAY['draft'::text, 'reviewed'::text, 'scheduled'::text]))`),
		check(
			"communication_ck_2",
			sql`((subject IS NULL) OR ((length(btrim(subject)) >= 1) AND (length(btrim(subject)) <= 500)))`,
		),
		check("communication_ck_3", sql`((body_html IS NULL) OR (length(btrim(body_html)) >= 1))`),
		check(
			"communication_ck_4",
			sql`((state <> 'scheduled'::text) OR ((scheduled_at IS NOT NULL) AND (subject IS NOT NULL) AND (body_html IS NOT NULL)))`,
		),
		check("communication_ck_5", sql`(jsonb_typeof(audience) = 'object'::text)`),
		check(
			"communication_ck_6",
			sql`((template_source IS NULL) OR ((length(template_source) >= 1) AND (length(template_source) <= 80)))`,
		),
		index("communication_ref_0").using("btree", table.plant_id.asc().nullsLast()),
		index("communication_ref_1").using("btree", table.template_id.asc().nullsLast(), table.plant_id.asc().nullsLast()),
		index("communication_ref_2").using("btree", table.meeting_id.asc().nullsLast()),
	],
);

export const church_brand_kit = pgTable(
	"church_brand_kit",
	{
		tenant_id: uuid("tenant_id").notNull(),
		revision: int64("revision")
			.notNull()
			.default(sql`1`),
		primary_color: text("primary_color"),
		accent_color: text("accent_color"),
		heading_font: text("heading_font").notNull().default("DM Serif Display"),
		body_font: text("body_font").notNull().default("DM Sans"),
		legal_name: text("legal_name"),
		address: text("address"),
		website: text("website"),
		phone: text("phone"),
		email: text("email"),
		ein: text("ein"),
		tagline: text("tagline"),
		signer_name: text("signer_name"),
		signer_title: text("signer_title"),
		full_logo_object_id: uuid("full_logo_object_id"),
		full_logo_alt: text("full_logo_alt"),
		full_logo_dark_object_id: uuid("full_logo_dark_object_id"),
		full_logo_dark_alt: text("full_logo_dark_alt"),
		mark_object_id: uuid("mark_object_id"),
		mark_alt: text("mark_alt"),
		mark_dark_object_id: uuid("mark_dark_object_id"),
		mark_dark_alt: text("mark_dark_alt"),
		cover_photo_object_id: uuid("cover_photo_object_id"),
		cover_photo_alt: text("cover_photo_alt"),
		signature_object_id: uuid("signature_object_id"),
		signature_alt: text("signature_alt"),
	},
	(table): PgTableExtraConfigValue[] => [
		foreignKey({ name: "church_brand_kit_tenant_fk", columns: [table.tenant_id], foreignColumns: [tenant.id] })
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "church_brand_kit_full_logo_fk",
			columns: [table.full_logo_object_id, table.tenant_id],
			foreignColumns: [file_object.id, file_object.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "church_brand_kit_full_logo_dark_fk",
			columns: [table.full_logo_dark_object_id, table.tenant_id],
			foreignColumns: [file_object.id, file_object.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "church_brand_kit_mark_fk",
			columns: [table.mark_object_id, table.tenant_id],
			foreignColumns: [file_object.id, file_object.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "church_brand_kit_mark_dark_fk",
			columns: [table.mark_dark_object_id, table.tenant_id],
			foreignColumns: [file_object.id, file_object.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "church_brand_kit_cover_photo_fk",
			columns: [table.cover_photo_object_id, table.tenant_id],
			foreignColumns: [file_object.id, file_object.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({
			name: "church_brand_kit_signature_fk",
			columns: [table.signature_object_id, table.tenant_id],
			foreignColumns: [file_object.id, file_object.tenant_id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		primaryKey({ name: "church_brand_kit_pkey", columns: [table.tenant_id] }),
		check("church_brand_kit_revision", sql`(revision >= 1)`),
		check("church_brand_kit_tenant", sql`(tenant_id <> '00000000-0000-0000-0000-000000000000'::uuid)`),
		check(
			"church_brand_kit_colors",
			sql`((primary_color IS NULL) OR (primary_color ~ '^#[0-9A-F]{6}$'::text)) AND ((accent_color IS NULL) OR (accent_color ~ '^#[0-9A-F]{6}$'::text))`,
		),
		check(
			"church_brand_kit_text",
			sql`(char_length(heading_font) <= 60) AND (char_length(body_font) <= 60) AND (char_length(legal_name) <= 200) AND (char_length(address) <= 500) AND (char_length(website) <= 300) AND (char_length(phone) <= 40) AND (char_length(email) <= 200) AND ((ein IS NULL) OR (ein ~ '^[0-9]{2}-[0-9]{7}$'::text)) AND (char_length(tagline) <= 200) AND (char_length(signer_name) <= 120) AND (char_length(signer_title) <= 120)`,
		),
		check(
			"church_brand_kit_full_logo_alt",
			sql`((full_logo_object_id IS NULL) = (full_logo_alt IS NULL)) AND ((full_logo_alt IS NULL) OR (char_length(btrim(full_logo_alt)) BETWEEN 1 AND 300))`,
		),
		index("church_brand_kit_full_logo_ref").using("btree", table.full_logo_object_id.asc().nullsLast()),
		check(
			"church_brand_kit_full_logo_dark_alt",
			sql`((full_logo_dark_object_id IS NULL) = (full_logo_dark_alt IS NULL)) AND ((full_logo_dark_alt IS NULL) OR (char_length(btrim(full_logo_dark_alt)) BETWEEN 1 AND 300))`,
		),
		index("church_brand_kit_full_logo_dark_ref").using("btree", table.full_logo_dark_object_id.asc().nullsLast()),
		check(
			"church_brand_kit_mark_alt",
			sql`((mark_object_id IS NULL) = (mark_alt IS NULL)) AND ((mark_alt IS NULL) OR (char_length(btrim(mark_alt)) BETWEEN 1 AND 300))`,
		),
		index("church_brand_kit_mark_ref").using("btree", table.mark_object_id.asc().nullsLast()),
		check(
			"church_brand_kit_mark_dark_alt",
			sql`((mark_dark_object_id IS NULL) = (mark_dark_alt IS NULL)) AND ((mark_dark_alt IS NULL) OR (char_length(btrim(mark_dark_alt)) BETWEEN 1 AND 300))`,
		),
		index("church_brand_kit_mark_dark_ref").using("btree", table.mark_dark_object_id.asc().nullsLast()),
		check(
			"church_brand_kit_cover_photo_alt",
			sql`((cover_photo_object_id IS NULL) = (cover_photo_alt IS NULL)) AND ((cover_photo_alt IS NULL) OR (char_length(btrim(cover_photo_alt)) BETWEEN 1 AND 300))`,
		),
		index("church_brand_kit_cover_photo_ref").using("btree", table.cover_photo_object_id.asc().nullsLast()),
		check(
			"church_brand_kit_signature_alt",
			sql`((signature_object_id IS NULL) = (signature_alt IS NULL)) AND ((signature_alt IS NULL) OR (char_length(btrim(signature_alt)) BETWEEN 1 AND 300))`,
		),
		index("church_brand_kit_signature_ref").using("btree", table.signature_object_id.asc().nullsLast()),
	],
);
export const network_intelligence_run = pgTable(
	"network_intelligence_run",
	{
		id: uuid("id").notNull(),
		organization_id: uuid("organization_id").notNull(),
		requested_by: uuid("requested_by"),
		ran_at: timestamp("ran_at", { withTimezone: true, mode: "date" })
			.notNull()
			.default(sql`clock_timestamp()`),
		rubric_version: text("rubric_version").notNull(),
		outcome: text("outcome")
			.notNull()
			.default(sql`'published'::text`),
		claim_generation: integer("claim_generation")
			.notNull()
			.default(sql`1`),
		lease_owner: text("lease_owner"),
		lease_until: timestamp("lease_until", { withTimezone: true, mode: "date" }),
		reference_activation: integer("reference_activation"),
		violations: jsonb("violations"),
		settled_at: timestamp("settled_at", { withTimezone: true, mode: "date" }),
	},
	(t): PgTableExtraConfigValue[] => [
		primaryKey({ name: "network_intelligence_run_pkey", columns: [t.id] }),
		check(
			"network_intelligence_run_outcome",
			sql`(outcome = ANY (ARRAY['pending'::text, 'deferred'::text, 'published'::text, 'failed'::text, 'degraded'::text, 'superseded'::text]))`,
		),
		check(
			"network_intelligence_run_claim",
			sql`((claim_generation >= 1) AND ((lease_owner IS NULL) = (lease_until IS NULL)))`,
		),
		foreignKey({
			name: "network_intelligence_run_organization",
			columns: [t.organization_id],
			foreignColumns: [organization.id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		foreignKey({ name: "network_intelligence_run_requester", columns: [t.requested_by], foreignColumns: [account.id] })
			.onDelete("set null")
			.onUpdate("no action"),
		check("network_intelligence_run_rubric", sql`(rubric_version = 'everyfield-network/v1'::text)`),
		index("network_intelligence_run_organization_idx").on(t.organization_id, t.ran_at),
		index("network_intelligence_run_requester_idx").on(t.requested_by),
	],
);
export const network_intelligence_plant = pgTable(
	"network_intelligence_plant",
	{
		run_id: uuid("run_id").notNull(),
		plant_id: uuid("plant_id").notNull(),
		launched: boolean("launched").notNull(),
		days_to_launch: integer("days_to_launch"),
		unfilled_roles: integer("unfilled_roles"),
		outstanding_training: integer("outstanding_training"),
		region_item_id: uuid("region_item_id"),
		state_province: text("state_province"),
		country: text("country"),
		overdue_followups: integer("overdue_followups"),
		unowned_followups: integer("unowned_followups"),
		growth_days: integer("growth_days"),
		required_training: integer("required_training"),
		affiliation_revision: int64("affiliation_revision"),
		released_run_id: uuid("released_run_id"),
	},
	(t): PgTableExtraConfigValue[] => [
		primaryKey({ name: "network_intelligence_plant_pkey", columns: [t.run_id, t.plant_id] }),
		foreignKey({
			name: "network_intelligence_plant_run",
			columns: [t.run_id],
			foreignColumns: [network_intelligence_run.id],
		})
			.onDelete("cascade")
			.onUpdate("no action"),
		foreignKey({
			name: "network_intelligence_plant_released",
			columns: [t.released_run_id],
			foreignColumns: [assessment_run.id],
		})
			.onDelete("set null")
			.onUpdate("no action"),
		foreignKey({ name: "network_intelligence_plant_plant", columns: [t.plant_id], foreignColumns: [plant.id] })
			.onDelete("cascade")
			.onUpdate("no action"),
		foreignKey({
			name: "network_intelligence_plant_region",
			columns: [t.region_item_id],
			foreignColumns: [reference_item.id],
		})
			.onDelete("restrict")
			.onUpdate("no action"),
		check(
			"network_intelligence_plant_counts",
			sql`((unfilled_roles IS NULL) OR (unfilled_roles >= 0)) AND ((outstanding_training IS NULL) OR (outstanding_training >= 0))`,
		),
		check(
			"network_intelligence_plant_rule_counts",
			sql`((overdue_followups IS NULL) = (unowned_followups IS NULL)) AND ((overdue_followups IS NULL) OR ((unowned_followups >= 0) AND (unowned_followups <= overdue_followups))) AND ((growth_days IS NULL) OR (growth_days >= 0)) AND ((required_training IS NULL) OR (required_training >= 1))`,
		),
		index("network_intelligence_plant_plant_idx").on(t.plant_id),
		index("network_intelligence_plant_region_idx").on(t.region_item_id),
	],
);
export const network_intelligence_feedback = pgTable(
	"network_intelligence_feedback",
	{
		run_id: uuid("run_id").notNull(),
		account_id: uuid("account_id").notNull(),
		pattern_key: text("pattern_key").notNull(),
		rating: text("rating").notNull(),
		recorded_at: timestamp("recorded_at", { withTimezone: true, mode: "date" })
			.notNull()
			.default(sql`clock_timestamp()`),
	},
	(t): PgTableExtraConfigValue[] => [
		primaryKey({ name: "network_intelligence_feedback_pkey", columns: [t.run_id, t.account_id, t.pattern_key] }),
		foreignKey({
			name: "network_intelligence_feedback_run",
			columns: [t.run_id],
			foreignColumns: [network_intelligence_run.id],
		})
			.onDelete("cascade")
			.onUpdate("no action"),
		foreignKey({ name: "network_intelligence_feedback_account", columns: [t.account_id], foreignColumns: [account.id] })
			.onDelete("cascade")
			.onUpdate("no action"),
		check("network_intelligence_feedback_rating", sql`(rating = ANY (ARRAY['useful'::text, 'not_useful'::text]))`),
		check("network_intelligence_feedback_key", sql`((length(pattern_key) >= 1) AND (length(pattern_key) <= 200))`),
		index("network_intelligence_feedback_account_idx").on(t.account_id),
	],
);
export const assessment_run = pgTable(
	"assessment_run",
	{
		id: uuid("id").notNull(),
		plant_id: uuid("plant_id").notNull(),
		requested_by: uuid("requested_by"),
		as_of: timestamp("as_of", { withTimezone: true, mode: "date" }).notNull(),
		phase: integer("phase").notNull(),
		source_revision: text("source_revision").notNull(),
		formula_version: text("formula_version").notNull(),
		rubric_version: text("rubric_version").notNull(),
		rubric_sha256: text("rubric_sha256").notNull(),
		reference_release: text("reference_release"),
		reference_activation: int64("reference_activation"),
		model: text("model").notNull(),
		outcome: text("outcome").notNull(),
		grounding: text("grounding").notNull(),
		reason: text("reason"),
		facts: jsonb("facts").notNull(),
		model_input: jsonb("model_input"),
		drafts: jsonb("drafts").notNull(),
		result: jsonb("result"),
		attempts: integer("attempts").notNull(),
		input_tokens: integer("input_tokens").notNull(),
		output_tokens: integer("output_tokens").notNull(),
		recorded_at: timestamp("recorded_at", { withTimezone: true, mode: "date" })
			.notNull()
			.default(sql`clock_timestamp()`),
		demand: text("demand").notNull(),
		demand_key: text("demand_key").notNull(),
		captured_at: timestamp("captured_at", { withTimezone: true, mode: "date" }).notNull(),
		deadline_at: timestamp("deadline_at", { withTimezone: true, mode: "date" }).notNull(),
		pending_attempts: integer("pending_attempts").notNull().default(0),
		retry_at: timestamp("retry_at", { withTimezone: true, mode: "date" }),
		settled_at: timestamp("settled_at", { withTimezone: true, mode: "date" }),
		available_at: timestamp("available_at", { withTimezone: true, mode: "date" }),
		delta: jsonb("delta"),
		alerts: jsonb("alerts"),
	},
	(t): PgTableExtraConfigValue[] => [
		primaryKey({ name: "assessment_run_pkey", columns: [t.id] }),
		unique("assessment_run_demand").on(t.plant_id, t.demand_key),
		unique("assessment_run_owner").on(t.id, t.plant_id),
		foreignKey({ name: "assessment_run_plant", columns: [t.plant_id], foreignColumns: [plant.id] })
			.onDelete("cascade")
			.onUpdate("no action"),
		foreignKey({ name: "assessment_run_requester", columns: [t.requested_by], foreignColumns: [account.id] })
			.onDelete("set null")
			.onUpdate("no action"),
		check("assessment_run_phase", sql`((phase >= 0) AND (phase <= 6))`),
		check("assessment_run_rubric", sql`(rubric_version = ANY (ARRAY['v0'::text, 'v1'::text]))`),
		check(
			"assessment_run_outcome",
			sql`(outcome = ANY (ARRAY['pending'::text, 'deferred'::text, 'published'::text, 'failed'::text, 'degraded'::text, 'superseded'::text]))`,
		),
		check("assessment_run_grounding", sql`(grounding = ANY (ARRAY['grounded'::text, 'degraded'::text]))`),
		check(
			"assessment_run_demand_kind",
			sql`(demand = ANY (ARRAY['change'::text, 'time'::text, 'manual'::text, 'followup'::text]))`,
		),
		check(
			"assessment_run_published",
			sql`(((outcome = 'published'::text) = (result IS NOT NULL)) AND ((outcome = 'published'::text) = (available_at IS NOT NULL)) AND ((grounding = 'degraded'::text) = (model_input IS NULL)) AND ((grounding = 'degraded'::text) = (outcome = 'degraded'::text)) AND ((reference_release IS NULL) = (reference_activation IS NULL)) AND ((outcome = 'deferred'::text) = (retry_at IS NOT NULL)) AND ((outcome = ANY (ARRAY['pending'::text, 'deferred'::text])) = (settled_at IS NULL)))`,
		),
		check(
			"assessment_run_alerts",
			sql`((alerts IS NULL) OR ((outcome = 'published'::text) AND (jsonb_typeof(alerts) = 'array'::text)))`,
		),
		check(
			"assessment_run_budget",
			sql`((attempts >= 0) AND (attempts <= 12) AND (input_tokens >= 0) AND (output_tokens >= 0))`,
		),
		index("assessment_run_plant_idx").on(t.plant_id, t.recorded_at),
		index("assessment_run_requester_idx").on(t.requested_by),
		index("assessment_run_current_idx").on(t.plant_id, t.available_at),
	],
);
export const assessment_insight = pgTable(
	"assessment_insight",
	{
		run_id: uuid("run_id").notNull(),
		ordinal: integer("ordinal").notNull(),
		plant_id: uuid("plant_id").notNull(),
		role: text("role").notNull(),
		severity: text("severity").notNull(),
		title: text("title").notNull(),
	},
	(t): PgTableExtraConfigValue[] => [
		primaryKey({ name: "assessment_insight_pkey", columns: [t.run_id, t.ordinal] }),
		foreignKey({
			name: "assessment_insight_run",
			columns: [t.run_id, t.plant_id],
			foreignColumns: [assessment_run.id, assessment_run.plant_id],
		})
			.onDelete("cascade")
			.onUpdate("no action"),
		foreignKey({ name: "assessment_insight_plant", columns: [t.plant_id], foreignColumns: [plant.id] })
			.onDelete("cascade")
			.onUpdate("no action"),
		check("assessment_insight_role", sql`(role = ANY (ARRAY['focus'::text, 'supporting'::text, 'positive'::text]))`),
		check(
			"assessment_insight_severity",
			sql`(severity = ANY (ARRAY['info'::text, 'low'::text, 'medium'::text, 'high'::text]))`,
		),
		index("assessment_insight_plant_idx").on(t.plant_id),
	],
);
export const assessment_feedback = pgTable(
	"assessment_feedback",
	{
		run_id: uuid("run_id").notNull(),
		ordinal: integer("ordinal").notNull(),
		plant_id: uuid("plant_id").notNull(),
		account_id: uuid("account_id").notNull(),
		rubric_version: text("rubric_version").notNull(),
		rating: text("rating").notNull(),
		comment: text("comment"),
		recorded_at: timestamp("recorded_at", { withTimezone: true, mode: "date" }).notNull(),
	},
	(t): PgTableExtraConfigValue[] => [
		primaryKey({ name: "assessment_feedback_pkey", columns: [t.run_id, t.ordinal, t.account_id] }),
		foreignKey({
			name: "assessment_feedback_run",
			columns: [t.run_id, t.plant_id],
			foreignColumns: [assessment_run.id, assessment_run.plant_id],
		})
			.onDelete("cascade")
			.onUpdate("no action"),
		foreignKey({ name: "assessment_feedback_plant", columns: [t.plant_id], foreignColumns: [plant.id] })
			.onDelete("cascade")
			.onUpdate("no action"),
		foreignKey({ name: "assessment_feedback_account", columns: [t.account_id], foreignColumns: [account.id] })
			.onDelete("cascade")
			.onUpdate("no action"),
		check("assessment_feedback_rating", sql`(rating = ANY (ARRAY['useful'::text, 'not_useful'::text]))`),
		check(
			"assessment_feedback_comment",
			sql`((comment IS NULL) OR ((char_length(comment) >= 1) AND (char_length(comment) <= 1000)))`,
		),
		index("assessment_feedback_plant_idx").on(t.plant_id),
		index("assessment_feedback_account_idx").on(t.account_id),
	],
);
export const assessment_release = pgTable(
	"assessment_release",
	{
		run_id: uuid("run_id").notNull(),
		plant_id: uuid("plant_id").notNull(),
		released_at: timestamp("released_at", { withTimezone: true, mode: "date" }).notNull(),
		cause: text("cause").notNull(),
		request_key: uuid("request_key"),
	},
	(t): PgTableExtraConfigValue[] => [
		primaryKey({ name: "assessment_release_pkey", columns: [t.run_id] }),
		foreignKey({
			name: "assessment_release_run",
			columns: [t.run_id, t.plant_id],
			foreignColumns: [assessment_run.id, assessment_run.plant_id],
		})
			.onDelete("cascade")
			.onUpdate("no action"),
		foreignKey({ name: "assessment_release_plant", columns: [t.plant_id], foreignColumns: [plant.id] })
			.onDelete("cascade")
			.onUpdate("no action"),
		check("assessment_release_cause", sql`(cause = ANY (ARRAY['opened'::text, 'elapsed_72_hours'::text]))`),
		index("assessment_release_plant_idx").on(t.plant_id, t.released_at),
	],
);
export const network_reference = pgTable(
	"network_reference",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		rubric_version: text("rubric_version").notNull(),
		content_hash: text("content_hash").notNull(),
		state: text("state").notNull(),
		written_at: timestamp("written_at", { withTimezone: true, mode: "date" })
			.notNull()
			.default(sql`clock_timestamp()`),
		activation_number: integer("activation_number"),
		activated_at: timestamp("activated_at", { withTimezone: true, mode: "date" }),
	},
	(t): PgTableExtraConfigValue[] => [
		primaryKey({ name: "network_reference_pkey", columns: [t.id] }),
		unique("network_reference_activation").on(t.activation_number),
		check("network_reference_state", sql`(state = ANY (ARRAY['building'::text, 'validated'::text, 'failed'::text]))`),
		check(
			"network_reference_activated",
			sql`(((activation_number IS NULL) = (activated_at IS NULL)) AND ((activation_number IS NULL) OR ((activation_number >= 1) AND (state = 'validated'::text))))`,
		),
	],
);
export const assessment_seen = pgTable(
	"assessment_seen",
	{
		run_id: uuid("run_id").notNull(),
		account_id: uuid("account_id").notNull(),
		plant_id: uuid("plant_id").notNull(),
		seen_at: timestamp("seen_at", { withTimezone: true, mode: "date" }).notNull(),
	},
	(t): PgTableExtraConfigValue[] => [
		primaryKey({ name: "assessment_seen_pkey", columns: [t.run_id, t.account_id] }),
		foreignKey({
			name: "assessment_seen_run",
			columns: [t.run_id, t.plant_id],
			foreignColumns: [assessment_run.id, assessment_run.plant_id],
		})
			.onDelete("cascade")
			.onUpdate("no action"),
		foreignKey({ name: "assessment_seen_plant", columns: [t.plant_id], foreignColumns: [plant.id] })
			.onDelete("cascade")
			.onUpdate("no action"),
		foreignKey({ name: "assessment_seen_account", columns: [t.account_id], foreignColumns: [account.id] })
			.onDelete("cascade")
			.onUpdate("no action"),
		index("assessment_seen_plant_idx").on(t.plant_id),
		index("assessment_seen_account_idx").on(t.account_id),
	],
);
export const feature_flag = pgTable(
	"feature_flag",
	{
		id: uuid("id")
			.notNull()
			.default(sql`gen_random_uuid()`),
		name: text("name").notNull(),
		tenant_id: uuid("tenant_id").notNull(),
		value: boolean("value"),
	},
	(t): PgTableExtraConfigValue[] => [
		primaryKey({ name: "feature_flag_pkey", columns: [t.id] }),
		foreignKey({ name: "feature_flag_tenant", columns: [t.tenant_id], foreignColumns: [tenant.id] }).onDelete(
			"restrict",
		),
		check("feature_flag_name", sql`name ~ '^[a-z][a-z0-9]*(-[a-z0-9]+)*$' AND length(name) <= 64`),
		uniqueIndex("feature_flag_scope").on(t.tenant_id, t.name),
	],
);

export const dev_outbox = pgTable("dev_outbox", {
	id: uuid("id").primaryKey().defaultRandom(),
	message_id: text("message_id").notNull().unique("dev_outbox_message_key"),
	recorded_at: timestamp("recorded_at", { withTimezone: true, mode: "date" })
		.notNull()
		.default(sql`now()`),
	sender: text("sender").notNull(),
	recipient: text("recipient").notNull(),
	subject: text("subject").notNull(),
	html: text("html").notNull(),
	body_text: text("body_text").notNull(),
	headers: jsonb("headers").$type<Record<string, string>>(),
	scheduled_at: timestamp("scheduled_at", { withTimezone: true, mode: "date" }),
	cancelled: boolean("cancelled").notNull().default(false),
});

export const qa_drive_heartbeat = pgTable(
	"qa_drive_heartbeat",
	{
		id: uuid("id")
			.notNull()
			.default(sql`'00000000-0000-0000-0000-000000000000'::uuid`),
		heard_at: timestamp("heard_at", { withTimezone: true, mode: "date" }).notNull(),
	},
	(t): PgTableExtraConfigValue[] => [
		primaryKey({ name: "qa_drive_heartbeat_pkey", columns: [t.id] }),
		check("qa_drive_heartbeat_one_row", sql`id = '00000000-0000-0000-0000-000000000000'::uuid`),
	],
);

export const personal_reminder = pgTable(
	"personal_reminder",
	{
		task_id: uuid("task_id").primaryKey(),
		plant_id: uuid("plant_id").notNull(),
		series_id: uuid("series_id"),
		account_id: uuid("account_id")
			.notNull()
			.references(() => account.id, { onDelete: "cascade" }),
	},
	(t) => [
		foreignKey({
			name: "personal_reminder_task",
			columns: [t.task_id, t.plant_id],
			foreignColumns: [task.id, task.plant_id],
		}).onDelete("cascade"),
		foreignKey({
			name: "personal_reminder_series_owner",
			columns: [t.series_id, t.plant_id],
			foreignColumns: [recurrence.id, recurrence.plant_id],
		}).onDelete("cascade"),
		index("personal_reminder_series").on(t.series_id),
	],
);

export const reminder_device = pgTable("reminder_device", {
	id: uuid("id").primaryKey().defaultRandom(),
	session_id: uuid("session_id")
		.notNull()
		.references(() => auth_session.id, { onDelete: "cascade" }),
	account_id: uuid("account_id")
		.notNull()
		.references(() => account.id, { onDelete: "cascade" }),
	plant_id: uuid("plant_id")
		.notNull()
		.references(() => plant.id, { onDelete: "cascade" }),
	endpoint: text("endpoint").notNull().unique(),
	p256dh: text("p256dh").notNull(),
	auth: text("auth").notNull(),
	enrolled_at: timestamp("enrolled_at", { withTimezone: true })
		.default(sql`clock_timestamp()`)
		.notNull(),
});

export const reminder_delivery = pgTable(
	"reminder_delivery",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		device_id: uuid("device_id")
			.notNull()
			.references(() => reminder_device.id, { onDelete: "cascade" }),
		notice_id: uuid("notice_id")
			.notNull()
			.references(() => notice.id, { onDelete: "cascade" }),
		retry_at: timestamp("retry_at", { withTimezone: true }),
		received_at: timestamp("received_at", { withTimezone: true }),
	},
	(t) => [unique("reminder_delivery_once").on(t.device_id, t.notice_id)],
);
