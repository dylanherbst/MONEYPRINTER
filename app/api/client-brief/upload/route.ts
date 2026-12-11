import { handleUpload, type HandleUploadBody } from '@vercel/blob/client';
import { UPLOAD_GROUPS, briefFolder, briefInvite } from '@/lib/client-briefs';

// Issues short-lived upload tokens so a client's photos go straight from their browser to private Blob storage
// (no size limit from this server). Only invited links can upload, and only into their own submission folder.

const SID = /^[a-z0-9-]{8,40}$/;

export async function POST(request: Request) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return Response.json({ error: 'Uploads are not available right now.' }, { status: 503 });
  let body: HandleUploadBody;
  try {
    body = (await request.json()) as HandleUploadBody;
  } catch {
    return Response.json({ error: 'Bad request' }, { status: 400 });
  }
  try {
    const result = await handleUpload({
      request,
      body,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        const { token, sid } = JSON.parse(clientPayload ?? '{}') as { token?: string; sid?: string };
        if (!briefInvite(token) || !sid || !SID.test(sid)) throw new Error('This link is not valid.');
        const folder = briefFolder(token!, sid);
        const group = pathname.slice(folder.length).split('/')[0];
        if (!pathname.startsWith(folder) || !(UPLOAD_GROUPS as readonly string[]).includes(group) || pathname.includes('..')) {
          throw new Error('This file can’t be uploaded here.');
        }
        return {
          allowedContentTypes: ['image/*', 'video/*', 'application/pdf', 'application/octet-stream'],
          maximumSizeInBytes: 500 * 1024 * 1024,
          addRandomSuffix: true,
        };
      },
    });
    return Response.json(result);
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : 'Upload failed.' }, { status: 400 });
  }
}
