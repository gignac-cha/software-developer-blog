export interface PostMetadata {
  slug: string;
  title: string;
  date: string;
  description: string;
  // Name of the AI model that wrote the post. Empty when it is not known.
  model: string;
}

export interface ListedPost extends PostMetadata {
  // When the file was last uploaded to R2.
  uploaded: Date;
}

export interface Post extends PostMetadata {
  body: string;
}

const POST_PREFIX = 'posts/';
const POST_EXTENSION = '.md';

export const slugFromKey = (key: string): string =>
  key.slice(POST_PREFIX.length, -POST_EXTENSION.length);

export const keyFromSlug = (slug: string): string =>
  `${POST_PREFIX}${slug}${POST_EXTENSION}`;

// Parses a minimal "---\nkey: value\n---" front matter block.
export const parsePost = (slug: string, source: string): Post => {
  const fields: Record<string, string> = {};
  let body = source;
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (match) {
    for (const line of match[1].split(/\r?\n/)) {
      const separatorIndex = line.indexOf(':');
      if (separatorIndex === -1) continue;
      const name = line.slice(0, separatorIndex).trim();
      const value = line.slice(separatorIndex + 1).trim().replace(/^["']|["']$/g, '');
      fields[name] = value;
    }
    body = source.slice(match[0].length);
  }
  return {
    slug,
    title: fields.title ?? slug,
    date: fields.date ?? '',
    description: fields.description ?? '',
    model: fields.model ?? '',
    body,
  };
};

const listPostKeys = async (bucket: R2Bucket): Promise<string[]> => {
  const keys: string[] = [];
  let cursor: string | undefined;
  do {
    const listing = await bucket.list({ prefix: POST_PREFIX, cursor });
    for (const object of listing.objects) {
      if (object.key.endsWith(POST_EXTENSION)) keys.push(object.key);
    }
    cursor = listing.truncated ? listing.cursor : undefined;
  } while (cursor);
  return keys;
};

// Lists the slugs without reading the posts themselves.
export const listPostSlugs = async (bucket: R2Bucket): Promise<string[]> =>
  (await listPostKeys(bucket)).map(slugFromKey);

// Newest date first. Posts of the same date are ordered by upload time, latest first.
export const listPosts = async (bucket: R2Bucket): Promise<ListedPost[]> => {
  const keys = await listPostKeys(bucket);
  const posts = await Promise.all(
    keys.map(async (key) => {
      const object = await bucket.get(key);
      if (!object) return null;
      const { body: _body, ...metadata } = parsePost(slugFromKey(key), await object.text());
      return { ...metadata, uploaded: object.uploaded };
    }),
  );

  return posts
    .filter((post) => post !== null)
    .sort((left, right) => {
      const dateOrder = right.date.localeCompare(left.date);
      if (dateOrder !== 0) return dateOrder;
      return right.uploaded.getTime() - left.uploaded.getTime();
    });
};

export const getPost = async (bucket: R2Bucket, slug: string): Promise<Post | null> => {
  const object = await bucket.get(keyFromSlug(slug));
  if (!object) return null;
  return parsePost(slug, await object.text());
};
