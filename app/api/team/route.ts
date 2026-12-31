import { requireAdmin } from '@/lib/session';
import { readTeam, writeTeam } from '@/lib/team';

export const runtime = 'nodejs';

export async function GET() {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  return Response.json({ success: true, team: readTeam() });
}

export async function POST(request: Request) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  try {
    const body = await request.json();
    const team = writeTeam({ content: body?.content, members: body?.members });
    return Response.json({ success: true, message: 'Team page saved', team });
  } catch (error) {
    return Response.json(
      { success: false, error: error instanceof Error ? error.message : 'Save failed' },
      { status: 400 },
    );
  }
}
