export interface PostMetadata {
  slug: string;
  title: string;
  date: string;
  // Day of the last change to the content (YYYY-MM-DD). Empty when the post was not changed.
  updated: string;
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
    updated: fields.updated ?? '',
    description: fields.description ?? '',
    model: fields.model ?? '',
    body,
  };
};

const listPostObjects = async (bucket: R2Bucket): Promise<R2Object[]> => {
  const objects: R2Object[] = [];
  let cursor: string | undefined;
  do {
    const listing = await bucket.list({ prefix: POST_PREFIX, cursor });
    objects.push(...listing.objects.filter((object) => object.key.endsWith(POST_EXTENSION)));
    cursor = listing.truncated ? listing.cursor : undefined;
  } while (cursor);
  return objects;
};

// Lists the slugs without reading the posts themselves.
export const listPostSlugs = async (bucket: R2Bucket): Promise<string[]> =>
  (await listPostObjects(bucket)).map((object) => slugFromKey(object.key));

// The date at the start of the file name, or an empty string, which sorts after every date.
const dateFromKey = (key: string): string => slugFromKey(key).match(/^(\d{4}-\d{2}-\d{2})-/)?.[1] ?? '';

// Lists the slugs in display order without reading the posts themselves.
// Newest date first. Posts of the same date are ordered by upload time, latest first.
export const listNewestPostSlugs = async (bucket: R2Bucket): Promise<string[]> => {
  const objects = await listPostObjects(bucket);
  return objects
    .sort((left, right) => {
      const dateOrder = dateFromKey(right.key).localeCompare(dateFromKey(left.key));
      if (dateOrder !== 0) return dateOrder;
      return right.uploaded.getTime() - left.uploaded.getTime();
    })
    .map((object) => slugFromKey(object.key));
};

// Reads the given posts and keeps their order. Every slug costs one R2 read, so pass only the posts to show.
export const readListedPosts = async (bucket: R2Bucket, slugs: string[]): Promise<ListedPost[]> => {
  const posts = await Promise.all(
    slugs.map(async (slug) => {
      const object = await bucket.get(keyFromSlug(slug));
      if (!object) return null;
      const { body: _body, ...metadata } = parsePost(slug, await object.text());
      return { ...metadata, uploaded: object.uploaded };
    }),
  );
  return posts.filter((post) => post !== null);
};

export const getPost = async (bucket: R2Bucket, slug: string): Promise<Post | null> => {
  const object = await bucket.get(keyFromSlug(slug));
  if (!object) return null;
  return parsePost(slug, await object.text());
};

export interface AdjacentPosts {
  // The post right after this one in display order, or null when there is none.
  older: PostMetadata | null;
  // The post right before this one in display order, or null when there is none.
  newer: PostMetadata | null;
}

// Finds the neighbors of a post in display order. Never rejects: a neighbor that cannot be read is null,
// so that the post itself still shows. A slug that is not in the list costs no post reads.
export const getAdjacentPosts = async (bucket: R2Bucket, slug: string): Promise<AdjacentPosts> => {
  const readNeighbor = async (neighborSlug: string | undefined): Promise<PostMetadata | null> => {
    if (neighborSlug === undefined) return null;
    try {
      return await getPost(bucket, neighborSlug);
    } catch (error) {
      console.error(`Could not read the adjacent post ${neighborSlug}`, error);
      return null;
    }
  };
  try {
    const slugs = await listNewestPostSlugs(bucket);
    const index = slugs.indexOf(slug);
    if (index === -1) return { older: null, newer: null };
    const [older, newer] = await Promise.all([readNeighbor(slugs[index + 1]), readNeighbor(slugs[index - 1])]);
    return { older, newer };
  } catch (error) {
    console.error('Could not list the posts for the adjacent post links', error);
    return { older: null, newer: null };
  }
};
