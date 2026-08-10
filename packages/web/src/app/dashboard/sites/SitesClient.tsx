'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Building2, Plus, MapPin, QrCode, Users, X, Settings, Trash2 } from 'lucide-react';
import { formatDate } from '@/lib/utils';

interface SiteData {
  id: string;
  name: string;
  clientName: string;
  contractStart: string | null;
  contractEnd: string | null;
  shiftPattern: string | null;
  address: string | null;
  contactName: string | null;
  contactPhone: string | null;
  contactEmail: string | null;
  active: boolean;
  createdAt: string;
  _count: { areas: number; qrCodes: number; userAssignments: number };
}

interface MCSTemplateData {
  id: string;
  name: string;
  description: string | null;
  _count: { items: number };
}

export default function SitesClient({
  sites,
  mcsTemplates,
}: {
  sites: SiteData[];
  mcsTemplates: MCSTemplateData[];
}) {
  const router = useRouter();
  const [showForm, setShowForm] = useState(false);
  const [selectedSite, setSelectedSite] = useState<SiteData | null>(null);
  const [showAreas, setShowAreas] = useState(false);
  const [loading, setLoading] = useState(false);

  // Form state
  const [form, setForm] = useState({
    name: '',
    clientName: '',
    shiftPattern: '',
    address: '',
    contactName: '',
    contactPhone: '',
    contactEmail: '',
  });
  const [areaForm, setAreaForm] = useState({ name: '', code: '', zone: '', description: '' });

  async function createSite(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    await fetch('/api/sites', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    setLoading(false);
    setShowForm(false);
    setForm({ name: '', clientName: '', shiftPattern: '', address: '', contactName: '', contactPhone: '', contactEmail: '' });
    router.refresh();
  }

  async function addArea(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedSite) return;
    setLoading(true);
    await fetch('/api/sites/' + selectedSite.id + '/areas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(areaForm),
    });
    setLoading(false);
    setAreaForm({ name: '', code: '', zone: '', description: '' });
    router.refresh();
  }

  async function toggleActive(site: SiteData) {
    await fetch('/api/sites/' + site.id, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active: !site.active }),
    });
    router.refresh();
  }

  return (
    <>
      {/* Action bar */}
      <div className="flex justify-end">
        <button onClick={() => setShowForm(true)} className="btn-primary">
          <Plus className="h-4 w-4" /> Add Site
        </button>
      </div>

      {/* Sites grid */}
      {sites.length === 0 ? (
        <div className="card p-12 text-center">
          <Building2 className="mx-auto mb-4 h-12 w-12 text-slate-300" />
          <p className="text-slate-500">No sites yet. Add your first cleaning contract site to get started.</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {sites.map((site) => (
            <div key={site.id} className="card p-5">
              <div className="mb-3 flex items-start justify-between">
                <div>
                  <h3 className="font-semibold text-slate-900">{site.name}</h3>
                  <p className="text-sm text-slate-500">Client: {site.clientName}</p>
                </div>
                <span className={site.active ? 'badge-green' : 'badge-slate'}>
                  {site.active ? 'Active' : 'Inactive'}
                </span>
              </div>

              {site.shiftPattern && (
                <p className="mb-2 text-xs text-slate-500">Shifts: {site.shiftPattern}</p>
              )}

              <div className="mb-4 flex gap-4 text-sm text-slate-600">
                <span className="flex items-center gap-1">
                  <MapPin className="h-4 w-4" /> {site._count.areas} areas
                </span>
                <span className="flex items-center gap-1">
                  <QrCode className="h-4 w-4" /> {site._count.qrCodes} QR
                </span>
                <span className="flex items-center gap-1">
                  <Users className="h-4 w-4" /> {site._count.userAssignments} users
                </span>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => { setSelectedSite(site); setShowAreas(true); }}
                  className="btn-secondary flex-1 text-xs"
                >
                  <Settings className="h-3 w-3" /> Manage Areas
                </button>
                <button
                  onClick={() => toggleActive(site)}
                  className="btn-ghost text-xs"
                >
                  {site.active ? 'Deactivate' : 'Activate'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Site Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="card w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">Add New Site</h2>
              <button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={createSite} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Site Name *</label>
                  <input className="input" required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="e.g. PepsiCo Dry Plant" />
                </div>
                <div>
                  <label className="label">Client Name *</label>
                  <input className="input" required value={form.clientName} onChange={e => setForm({ ...form, clientName: e.target.value })} placeholder="e.g. PepsiCo" />
                </div>
              </div>
              <div>
                <label className="label">Shift Pattern</label>
                <input className="input" value={form.shiftPattern} onChange={e => setForm({ ...form, shiftPattern: e.target.value })} placeholder="e.g. Day 09:00-17:00, Night 22:00-06:00" />
              </div>
              <div>
                <label className="label">Address</label>
                <input className="input" value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} placeholder="Physical address" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Contact Name</label>
                  <input className="input" value={form.contactName} onChange={e => setForm({ ...form, contactName: e.target.value })} />
                </div>
                <div>
                  <label className="label">Contact Phone</label>
                  <input className="input" value={form.contactPhone} onChange={e => setForm({ ...form, contactPhone: e.target.value })} />
                </div>
              </div>
              <div>
                <label className="label">Contact Email</label>
                <input className="input" type="email" value={form.contactEmail} onChange={e => setForm({ ...form, contactEmail: e.target.value })} />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">Cancel</button>
                <button type="submit" disabled={loading} className="btn-primary">{loading ? 'Saving...' : 'Create Site'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Manage Areas Modal */}
      {showAreas && selectedSite && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="card w-full max-w-2xl p-6 max-h-[90vh] overflow-y-auto">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold">Manage Areas — {selectedSite.name}</h2>
                <p className="text-sm text-slate-500">Add areas that need cleaning verification with QR codes</p>
              </div>
              <button onClick={() => setShowAreas(false)} className="text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Area list */}
            <AreaList siteId={selectedSite.id} />

            {/* Add area form */}
            <form onSubmit={addArea} className="mt-4 space-y-3 border-t border-slate-200 pt-4">
              <h3 className="text-sm font-semibold text-slate-700">Add New Area</h3>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="label">Name *</label>
                  <input className="input" required value={areaForm.name} onChange={e => setAreaForm({ ...areaForm, name: e.target.value })} placeholder="e.g. Packing Line 1" />
                </div>
                <div>
                  <label className="label">Code *</label>
                  <input className="input" required value={areaForm.code} onChange={e => setAreaForm({ ...areaForm, code: e.target.value })} placeholder="e.g. PL1" />
                </div>
                <div>
                  <label className="label">Zone</label>
                  <input className="input" value={areaForm.zone} onChange={e => setAreaForm({ ...areaForm, zone: e.target.value })} placeholder="e.g. Production" />
                </div>
              </div>
              <div>
                <label className="label">Description</label>
                <input className="input" value={areaForm.description} onChange={e => setAreaForm({ ...areaForm, description: e.target.value })} placeholder="Optional description" />
              </div>
              <button type="submit" disabled={loading} className="btn-primary">
                <Plus className="h-4 w-4" /> {loading ? 'Adding...' : 'Add Area'}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

function AreaList({ siteId }: { siteId: string }) {
  const [areas, setAreas] = useState<any[] | null>(null);

  async function loadAreas() {
    const res = await fetch(`/api/sites/${siteId}/areas`);
    const data = await res.json();
    setAreas(data.areas || []);
  }

  if (areas === null) {
    loadAreas();
    return <p className="text-sm text-slate-500">Loading areas...</p>;
  }

  if (areas.length === 0) {
    return <p className="text-sm text-slate-500">No areas added yet. Add areas below.</p>;
  }

  return (
    <div className="space-y-2">
      {areas.map((area: any) => (
        <div key={area.id} className="flex items-center justify-between rounded-lg border border-slate-200 px-4 py-3">
          <div>
            <p className="text-sm font-medium text-slate-900">{area.name} <span className="text-slate-400">({area.code})</span></p>
            <p className="text-xs text-slate-500">{area.zone || 'No zone'} · {area.qrCode ? 'QR assigned' : 'No QR'}</p>
          </div>
          {area.qrCode && (
            <span className="badge-blue">{area.qrCode.code}</span>
          )}
        </div>
      ))}
    </div>
  );
}
