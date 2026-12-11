import { get } from '@vercel/blob';
import { checkPath } from '@/lib/client-briefs';

// Opens a file from a client brief. Only links signed in the owner's notification email work.
export async function GET(request: Request) {
  const url = new URL(request.url);
  const p = url.searchParams.get('p') ?? '';
  const s = url.searchParams.get('s') ?? '';
  if (!p.startsWith('client-briefs/') || !s) return new Response('Not found', { status: 404 });
  try {
    if (!checkPath(p, s)) return new Response('Not found', { status: 404 });
    const file = await get(p, { access: 'private' });
    if (!file || file.statusCode !== 200) return new Response('Not found', { status: 404 });
    const name = p.split('/').pop() ?? 'file';
    return new Response(file.stream, {
      headers: {
        'content-type': file.blob.contentType,
        'content-disposition': `inline; filename="${name.replace(/"/g, '')}"`,
        'cache-control': 'private, no-store',
        'x-robots-tag': 'noindex',
      },
    });
  } catch {
    return new Response('Not found', { status: 404 });
  }
}
