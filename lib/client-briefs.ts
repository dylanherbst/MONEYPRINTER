import { createHmac, timingSafeEqual } from 'node:crypto';

/**
 * Private client brief links. A brief page only opens for a token listed here, so it is reachable only from a
 * link the owner sends: /brief/<token>. To invite a new client, add a line with a fresh random token
 * (node -e "console.log(require('crypto').randomBytes(16).toString('base64url'))"). Delete a line to close a link.
 */
export const BRIEF_INVITES: Record<string, { client: string; trade: 'carpentry' }> = {
  'd736n3FNX3zg7ZssQn2bjQ': { client: 'Carpentry website and logo client', trade: 'carpentry' },
};

export const BRIEF_EMAIL_TO = 'founder@insertagentic.com';

export function briefInvite(token: string | null | undefined) {
  return token && Object.hasOwn(BRIEF_INVITES, token) ? BRIEF_INVITES[token] : null;
}

/** Upload groups a client can add files to; also the folder names in storage. */
export const UPLOAD_GROUPS = ['logo', 'projects', 'before-after', 'on-site', 'owner', 'branding', 'reviews'] as const;
export type UploadGroup = (typeof UPLOAD_GROUPS)[number];

export const briefFolder = (token: string, sid: string) => `client-briefs/${token}/${sid}/`;

// Download links in the owner's email are signed with the store's own secret, so only links we sent will open.
function key() {
  const k = process.env.BLOB_READ_WRITE_TOKEN;
  if (!k) throw new Error('Storage is not connected');
  return k;
}
export const signPath = (pathname: string) => createHmac('sha256', key()).update('brief-file:' + pathname).digest('base64url');
export function checkPath(pathname: string, sig: string) {
  const a = Buffer.from(signPath(pathname));
  const b = Buffer.from(sig);
  return a.length === b.length && timingSafeEqual(a, b);
}
