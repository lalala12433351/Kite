import { randomUUID } from 'crypto';
import fs from 'fs';
import path from 'path';
import { uploadFolder } from '@/lib/persistentStore';
import { requireAdmin } from '@/lib/session';

export const runtime = 'nodejs';

const MAX_BYTES = 5 * 1024 * 1024;

export async function POST(request: Request) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  try {
    const form = await request.formData();
    const file = form.get('file');
    if (!file || typeof file === 'string' || !('arrayBuffer' in file)) {
      return Response.json({ success: false, error: 'Photo file is required' }, { status: 400 });
    }

    const upload = file as File;
    const ext = path.extname(String(upload.name || '')).toLowerCase();
    if (!/^\.(jpe?g|png|webp|gif)$/.test(ext)) {
      return Response.json({ success: false, error: 'Upload a JPG, PNG, WEBP, or GIF photo' }, { status: 400 });
    }
    if (upload.size > MAX_BYTES) {
      return Response.json({ success: false, error: 'Photo must be 5 MB or smaller' }, { status: 400 });
    }

    const filename = `team-${Date.now()}-${randomUUID().slice(0, 8)}${ext}`;
    fs.writeFileSync(path.join(uploadFolder('team'), filename), Buffer.from(await upload.arrayBuffer()));

    return Response.json({ success: true, url: `/uploads/team/${filename}` });
  } catch (error) {
    return Response.json(
      { success: false, error: error instanceof Error ? error.message : 'Upload failed' },
      { status: 400 },
    );
  }
}
