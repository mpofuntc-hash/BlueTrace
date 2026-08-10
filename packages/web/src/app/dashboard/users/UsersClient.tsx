'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, X, KeyRound, Mail, UserCircle, Trash2, Building2, Eye } from 'lucide-react';
import { ROLE_LABELS, PLATFORM_LABELS, UserRole, UserPlatform } from '@bluetrace/shared';
import { formatDate, timeAgo } from '@/lib/utils';

interface UserData {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  role: string;
  platform: string;
  active: boolean;
  lastLogin: string | null;
  createdAt: string;
  siteAssignments: { id: string; isPrimary: boolean; site: { id: string; name: string } }[];
}

interface SiteData {
  id: string;
  name: string;
}

export default function UsersClient({
  users,
  sites,
  currentUserId,
}: {
  users: UserData[];
  sites: SiteData[];
  currentUserId: string;
}) {
  const router = useRouter();
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [actionUser, setActionUser] = useState<UserData | null>(null);
  const [showAssign, setShowAssign] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [form, setForm] = useState({
    email: '',
    name: '',
    phone: '',
    role: 'SITE_ADMIN',
    platform: 'BOTH',
    password: '',
    siteId: '',
  });

  const [passwordForm, setPasswordForm] = useState({ password: '' });

  async function createUser(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    await fetch('/api/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    setLoading(false);
    setShowForm(false);
    setForm({ email: '', name: '', phone: '', role: 'SITE_ADMIN', platform: 'BOTH', password: '', siteId: '' });
    router.refresh();
  }

  async function sendResetEmail(userId: string) {
    setLoading(true);
    await fetch('/api/users/' + userId + '/reset-password', { method: 'POST' });
    setLoading(false);
    alert('Password reset email sent.');
  }

  async function setPassword(e: React.FormEvent) {
    e.preventDefault();
    if (!actionUser) return;
    setLoading(true);
    await fetch('/api/users/' + actionUser.id + '/password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(passwordForm),
    });
    setLoading(false);
    setShowPassword(false);
    setPasswordForm({ password: '' });
    alert('Password updated.');
  }

  async function toggleActive(user: UserData) {
    await fetch('/api/users/' + user.id, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active: !user.active }),
    });
    router.refresh();
  }

  async function impersonate(userId: string) {
    if (!confirm('Start an impersonation session for this user? All actions will be logged.')) return;
    const res = await fetch('/api/users/' + userId + '/impersonate', { method: 'POST' });
    if (res.ok) {
      router.refresh();
    } else {
      alert('Failed to start impersonation session.');
    }
  }

  async function assignSite(e: React.FormEvent) {
    e.preventDefault();
    if (!actionUser) return;
    setLoading(true);
    await fetch('/api/users/' + actionUser.id + '/assign', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ siteId: form.siteId }),
    });
    setLoading(false);
    setShowAssign(false);
    setForm({ ...form, siteId: '' });
    router.refresh();
  }

  return (
    <>
      <div className="flex justify-end">
        <button onClick={() => setShowForm(true)} className="btn-primary">
          <Plus className="h-4 w-4" /> Add User
        </button>
      </div>

      {/* Users table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-slate-200 bg-slate-50">
              <tr>
                <th className="px-4 py-3 text-left font-semibold text-slate-600">User</th>
                <th className="px-4 py-3 text-left font-semibold text-slate-600">Role</th>
                <th className="px-4 py-3 text-left font-semibold text-slate-600">Platform</th>
                <th className="px-4 py-3 text-left font-semibold text-slate-600">Sites</th>
                <th className="px-4 py-3 text-left font-semibold text-slate-600">Last Login</th>
                <th className="px-4 py-3 text-left font-semibold text-slate-600">Status</th>
                <th className="px-4 py-3 text-right font-semibold text-slate-600">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((user) => (
                <tr key={user.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-900">{user.name}</p>
                    <p className="text-xs text-slate-500">{user.email}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span className="badge-blue">{ROLE_LABELS[user.role as UserRole] || user.role}</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="badge-slate">{PLATFORM_LABELS[user.platform as UserPlatform] || user.platform}</span>
                  </td>
                  <td className="px-4 py-3">
                    {user.siteAssignments.length === 0 ? (
                      <span className="text-xs text-slate-400">None</span>
                    ) : (
                      <div className="flex flex-wrap gap-1">
                        {user.siteAssignments.map((a) => (
                          <span key={a.id} className="badge-slate text-xs">
                            {a.site.name}{a.isPrimary ? ' ★' : ''}
                          </span>
                        ))}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs text-slate-500">
                    {user.lastLogin ? timeAgo(user.lastLogin) : 'Never'}
                  </td>
                  <td className="px-4 py-3">
                    <span className={user.active ? 'badge-green' : 'badge-red'}>
                      {user.active ? 'Active' : 'Disabled'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      <button
                        onClick={() => { setActionUser(user); setShowAssign(true); }}
                        className="btn-ghost p-1.5"
                        title="Assign to site"
                      >
                        <Building2 className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => { setActionUser(user); setShowPassword(true); }}
                        className="btn-ghost p-1.5"
                        title="Set password"
                      >
                        <KeyRound className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => sendResetEmail(user.id)}
                        className="btn-ghost p-1.5"
                        title="Send reset email"
                        disabled={loading}
                      >
                        <Mail className="h-4 w-4" />
                      </button>
                      {user.id !== currentUserId && (
                        <button
                          onClick={() => impersonate(user.id)}
                          className="btn-ghost p-1.5"
                          title="Impersonate"
                        >
                          <UserCircle className="h-4 w-4" />
                        </button>
                      )}
                      <button
                        onClick={() => toggleActive(user)}
                        className="btn-ghost p-1.5 text-xs"
                      >
                        {user.active ? 'Disable' : 'Enable'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add User Modal */}
      {showForm && (
        <Modal title="Add New User" onClose={() => setShowForm(false)}>
          <form onSubmit={createUser} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Full Name *</label>
                <input className="input" required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
              </div>
              <div>
                <label className="label">Email *</label>
                <input className="input" type="email" required value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
              </div>
            </div>
            <div>
              <label className="label">Phone</label>
              <input className="input" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Role *</label>
                <select className="input" value={form.role} onChange={e => setForm({ ...form, role: e.target.value })}>
                  {Object.entries(ROLE_LABELS).map(([key, label]) => (
                    <option key={key} value={key}>{label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Platform *</label>
                <select className="input" value={form.platform} onChange={e => setForm({ ...form, platform: e.target.value })}>
                  {Object.entries(PLATFORM_LABELS).map(([key, label]) => (
                    <option key={key} value={key}>{label}</option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="label">Initial Password *</label>
              <input className="input" type="password" required value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} />
            </div>
            <div>
              <label className="label">Assign to Site (optional)</label>
              <select className="input" value={form.siteId} onChange={e => setForm({ ...form, siteId: e.target.value })}>
                <option value="">— Select site —</option>
                {sites.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">Cancel</button>
              <button type="submit" disabled={loading} className="btn-primary">{loading ? 'Creating...' : 'Create User'}</button>
            </div>
          </form>
        </Modal>
      )}

      {/* Assign Site Modal */}
      {showAssign && actionUser && (
        <Modal title={`Assign Site — ${actionUser.name}`} onClose={() => setShowAssign(false)}>
          <form onSubmit={assignSite} className="space-y-4">
            {actionUser.siteAssignments.length > 0 && (
              <div className="space-y-2">
                <p className="text-sm font-medium text-slate-700">Currently assigned:</p>
                {actionUser.siteAssignments.map(a => (
                  <div key={a.id} className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2">
                    <span className="text-sm">{a.site.name} {a.isPrimary && '★'}</span>
                  </div>
                ))}
              </div>
            )}
            <div>
              <label className="label">Add to Site</label>
              <select className="input" required value={form.siteId} onChange={e => setForm({ ...form, siteId: e.target.value })}>
                <option value="">— Select site —</option>
                {sites.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full">
              {loading ? 'Assigning...' : 'Assign to Site'}
            </button>
          </form>
        </Modal>
      )}

      {/* Set Password Modal */}
      {showPassword && actionUser && (
        <Modal title={`Set Password — ${actionUser.name}`} onClose={() => setShowPassword(false)}>
          <form onSubmit={setPassword} className="space-y-4">
            <div>
              <label className="label">New Password</label>
              <input className="input" type="password" required minLength={8} value={passwordForm.password} onChange={e => setPasswordForm({ password: e.target.value })} />
              <p className="mt-1 text-xs text-slate-500">Minimum 8 characters</p>
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full">
              {loading ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        </Modal>
      )}
    </>
  );
}

function Modal({ title, children, onClose }: { title: string; children: React.ReactNode; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="card w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
