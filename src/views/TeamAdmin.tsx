'use client';

import { ChangeEvent, useEffect, useState } from 'react';
import type { TeamContent, TeamData, TeamGroup, TeamMember } from '@/lib/team';

const GROUPS: { id: TeamGroup; title: string; help: string }[] = [
  { id: 'leadership', title: 'Leadership', help: 'Large cards that flip to show the bio and email.' },
  { id: 'staff', title: 'Trainers & staff', help: 'Cards below leadership with the photo, position, and bio.' },
];

const CONTENT_FIELDS: { key: keyof TeamContent; label: string; long?: boolean }[] = [
  { key: 'heroHighlight', label: 'Small title (above the main title)' },
  { key: 'heroTitle', label: 'Main title' },
  { key: 'heroSubtitle', label: 'Intro', long: true },
  { key: 'heroDescription', label: 'Second paragraph', long: true },
  { key: 'leadershipHeading', label: 'Leadership heading' },
  { key: 'staffHeading', label: 'Trainers & staff heading (blank hides it)' },
  { key: 'ctaText', label: 'Gallery button text (blank hides it)' },
];

function TeamAdmin({ onToast }: { onToast?: (type: 'success' | 'error', text: string) => void }) {
  const [team, setTeam] = useState<TeamData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [uploadingId, setUploadingId] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/team', { credentials: 'same-origin' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        onToast?.('error', data.error || data.message || 'Failed to load the team');
        return;
      }
      setTeam(data.team);
      setDirty(false);
    } catch {
      onToast?.('error', 'Failed to load the team');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const change = (update: (prev: TeamData) => TeamData) => {
    setTeam((prev) => (prev ? update(prev) : prev));
    setDirty(true);
  };

  const updateContent = (key: keyof TeamContent, value: string) =>
    change((prev) => ({ ...prev, content: { ...prev.content, [key]: value } }));

  const updateMember = (id: string, patch: Partial<TeamMember>) =>
    change((prev) => ({
      ...prev,
      members: prev.members.map((member) => (member.id === id ? { ...member, ...patch } : member)),
    }));

  /** Move to the end of the other section. */
  const changeGroup = (member: TeamMember, group: TeamGroup) =>
    change((prev) => ({
      ...prev,
      members: [...prev.members.filter((item) => item.id !== member.id), { ...member, group }],
    }));

  const addMember = (group: TeamGroup) => {
    const id = `t-${Date.now()}`;
    change((prev) => ({
      ...prev,
      members: [...prev.members, { id, group, name: '', position: '', bio: '', email: '', image: '' }],
    }));
    window.setTimeout(() => document.getElementById(`team-name-${id}`)?.focus(), 0);
  };

  const removeMember = (member: TeamMember) => {
    if (!confirm(`Remove ${member.name || 'this member'}? The live page changes when you save.`)) return;
    change((prev) => ({ ...prev, members: prev.members.filter((item) => item.id !== member.id) }));
  };

  /** Swap with the previous or next member of the same group. */
  const moveMember = (id: string, direction: -1 | 1) =>
    change((prev) => {
      const members = [...prev.members];
      const from = members.findIndex((member) => member.id === id);
      let to = from + direction;
      while (members[to] && members[to].group !== members[from].group) to += direction;
      if (!members[to]) return prev;
      [members[from], members[to]] = [members[to], members[from]];
      return { ...prev, members };
    });

  const uploadPhoto = async (event: ChangeEvent<HTMLInputElement>, id: string) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setUploadingId(id);
    try {
      const form = new FormData();
      form.append('file', file);
      const res = await fetch('/api/team/upload', { method: 'POST', credentials: 'same-origin', body: form });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success || !data.url) {
        onToast?.('error', data.error || data.message || 'Photo upload failed');
        return;
      }
      updateMember(id, { image: data.url });
      onToast?.('success', 'Photo uploaded. Save to publish it.');
    } catch {
      onToast?.('error', 'Photo upload failed');
    } finally {
      setUploadingId(null);
    }
  };

  const save = async () => {
    if (!team) return;
    setSaving(true);
    try {
      const res = await fetch('/api/team', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(team),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        onToast?.('error', data.error || data.message || 'Save failed');
        return;
      }
      setTeam(data.team);
      setDirty(false);
      onToast?.('success', data.message || 'Team page saved');
    } catch {
      onToast?.('error', 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <p className="superadmin-empty">Loading team…</p>;
  if (!team) {
    return (
      <p className="superadmin-empty">
        The team could not be loaded.{' '}
        <button type="button" className="superadmin-link" onClick={load}>
          Try again
        </button>
      </p>
    );
  }

  const busy = saving || uploadingId !== null;

  return (
    <div className="team-admin">
      <div className="partners-admin__toolbar team-admin__toolbar">
        <div>
          <h2>Team</h2>
          <p>{dirty ? 'You have unsaved changes.' : 'Edit the people and text on the Team page, then Save.'}</p>
        </div>
        <div className="partners-admin__toolbar-actions">
          <a href="/team" target="_blank" rel="noopener noreferrer" className="superadmin-btn superadmin-btn--ghost">
            View page
          </a>
          <button
            type="button"
            className="superadmin-btn superadmin-btn--primary"
            onClick={save}
            disabled={busy || !dirty}
          >
            {saving ? 'Saving…' : 'Save'}
          </button>
        </div>
      </div>

      <fieldset className="team-admin__body" disabled={saving}>
        {GROUPS.map((group) => {
          const members = team.members.filter((member) => member.group === group.id);
          return (
            <section key={group.id} className="superadmin-panel">
              <div className="team-admin__group-head">
                <div>
                  <h3>
                    {group.title} ({members.length})
                  </h3>
                  <p className="superadmin-help">{group.help}</p>
                </div>
                <button
                  type="button"
                  className="superadmin-btn superadmin-btn--ghost"
                  onClick={() => addMember(group.id)}
                >
                  + Add member
                </button>
              </div>

              {members.length === 0 && <p className="superadmin-empty">No one here yet.</p>}

              {members.map((member, index) => (
                <div key={member.id} className="team-admin__member">
                  <div className="team-admin__photo">
                    {member.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={member.image} alt={member.name || 'Team member'} />
                    ) : (
                      <span>No photo</span>
                    )}
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp,.gif"
                      id={`team-photo-${member.id}`}
                      className="team-admin__file"
                      onChange={(e) => uploadPhoto(e, member.id)}
                      disabled={busy}
                    />
                    <label htmlFor={`team-photo-${member.id}`} className="partners-admin__upload-link">
                      {uploadingId === member.id ? 'Uploading…' : member.image ? 'Replace photo' : 'Upload photo'}
                    </label>
                    {member.image && (
                      <button
                        type="button"
                        className="partners-admin__upload-link"
                        onClick={() => updateMember(member.id, { image: '' })}
                      >
                        Remove photo
                      </button>
                    )}
                  </div>

                  <div className="superadmin-form">
                    <div className="superadmin-form__row">
                      <label>
                        <span>Name</span>
                        <input
                          id={`team-name-${member.id}`}
                          value={member.name}
                          onChange={(e) => updateMember(member.id, { name: e.target.value })}
                        />
                      </label>
                      <label>
                        <span>Position</span>
                        <input
                          value={member.position}
                          onChange={(e) => updateMember(member.id, { position: e.target.value })}
                        />
                      </label>
                      <label>
                        <span>Email {group.id === 'staff' ? '(not shown for staff)' : '(optional)'}</span>
                        <input
                          type="email"
                          value={member.email}
                          onChange={(e) => updateMember(member.id, { email: e.target.value })}
                        />
                      </label>
                      <label>
                        <span>Section</span>
                        <select
                          value={member.group}
                          onChange={(e) => changeGroup(member, e.target.value as TeamGroup)}
                        >
                          {GROUPS.map((option) => (
                            <option key={option.id} value={option.id}>
                              {option.title}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                    <label>
                      <span>Bio</span>
                      <textarea
                        rows={3}
                        value={member.bio}
                        onChange={(e) => updateMember(member.id, { bio: e.target.value })}
                      />
                    </label>
                    <div className="superadmin-form__actions">
                      <button
                        type="button"
                        className="superadmin-btn superadmin-btn--ghost"
                        onClick={() => moveMember(member.id, -1)}
                        disabled={index === 0}
                        aria-label={`Move ${member.name || 'member'} up`}
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        className="superadmin-btn superadmin-btn--ghost"
                        onClick={() => moveMember(member.id, 1)}
                        disabled={index === members.length - 1}
                        aria-label={`Move ${member.name || 'member'} down`}
                      >
                        ↓
                      </button>
                      <button
                        type="button"
                        className="superadmin-btn superadmin-btn--danger"
                        onClick={() => removeMember(member)}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </section>
          );
        })}

        <section className="superadmin-panel">
          <h3>Page text</h3>
          <div className="superadmin-form">
            {CONTENT_FIELDS.map((field) => (
              <label key={field.key}>
                <span>{field.label}</span>
                {field.long ? (
                  <textarea
                    rows={3}
                    value={team.content[field.key]}
                    onChange={(e) => updateContent(field.key, e.target.value)}
                  />
                ) : (
                  <input
                    value={team.content[field.key]}
                    onChange={(e) => updateContent(field.key, e.target.value)}
                  />
                )}
              </label>
            ))}
          </div>
        </section>
      </fieldset>
    </div>
  );
}

export default TeamAdmin;
