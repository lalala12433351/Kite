const NOTE_LABELS = {
  formTitle: 'Form',
  course: 'Course',
  age: 'Age',
  gender: 'Gender',
  cityState: 'City / State',
  qualification: 'Qualification',
  jobTitle: 'Job applied',
  experience: 'Experience',
  currentCompany: 'Current company',
  message: 'Message',
  feedback: 'Feedback',
  resume: 'Resume',
  resumeLink: 'Resume link',
};

function clean(value) {
  return String(value ?? '').trim();
}

/** TeleCRM's autoupdatelead endpoint expects lead details nested under `fields`. */
function buildFields(lead) {
  const name = clean(lead.name ?? lead.studentname);
  const phone = clean(lead.mobile ?? lead.phone ?? lead.studentmobile);
  const email = clean(lead.email ?? lead.studentemail);
  if (!name && !phone && !email) return null;

  const fields: Record<string, string> = {};
  if (name) fields.name = name;
  if (phone) fields.phone = phone;
  if (email) fields.email = email;
  fields.source = clean(lead.source) || 'Kite Aviation Website';

  const notes = [];
  for (const [key, label] of Object.entries(NOTE_LABELS)) {
    const value = clean(lead[key]);
    if (!value) continue;
    notes.push(`${label}: ${value}`);
    fields[label] = value;
  }
  if (notes.length) fields.notes = notes.join('\n');
  return fields;
}

export async function POST(request) {
  const lead = (await request.json().catch(() => null)) || {};

  const url = process.env.TELECRM_API_URL;
  const key = process.env.TELECRM_API_KEY;
  if (!url || !key) {
    return Response.json({ ok: true, skipped: true, reason: 'not_configured' });
  }

  const fields = buildFields(lead);
  if (!fields) {
    return Response.json(
      { ok: false, error: 'At least name, phone, or email is required' },
      { status: 400 },
    );
  }

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({ fields }),
      signal: AbortSignal.timeout(20000),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      return Response.json({ ok: false, skipped: true, reason: 'telecrm_api_error', data });
    }
    return Response.json({ ok: true, data });
  } catch {
    return Response.json({ ok: false, skipped: true, reason: 'telecrm_api_error' });
  }
}
