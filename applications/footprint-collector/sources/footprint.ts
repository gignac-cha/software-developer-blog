// Shape of the beacon body sent by @tes.cha/footprint (see its payload.d.ts and footprint.js).
// Only the fields stored in their own columns are typed; the whole body is kept in `payload`.
export interface FootprintPayload {
  arguments: unknown[];
  uuid: string;
  location?: { href?: string; pathname?: string };
  document?: { referrer?: string };
  navigator?: { userAgent?: string };
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export const parseFootprint = (body: string): FootprintPayload | null => {
  let value: unknown;
  try {
    value = JSON.parse(body);
  } catch {
    return null;
  }
  if (!isRecord(value)) return null;
  if (typeof value.uuid !== 'string' || !UUID_PATTERN.test(value.uuid)) return null;
  if (!Array.isArray(value.arguments)) return null;
  return value as unknown as FootprintPayload;
};

const stringOrNull = (value: unknown): string | null => (typeof value === 'string' ? value : null);

export const insertFootprint = async (
  database: D1Database,
  payload: FootprintPayload,
  body: string,
  country: string | null,
): Promise<void> => {
  await database
    .prepare(
      `INSERT INTO footprints (uuid, href, pathname, referrer, user_agent, country, arguments, payload)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      payload.uuid,
      stringOrNull(payload.location?.href),
      stringOrNull(payload.location?.pathname),
      stringOrNull(payload.document?.referrer),
      stringOrNull(payload.navigator?.userAgent),
      country,
      JSON.stringify(payload.arguments),
      body,
    )
    .run();
};
