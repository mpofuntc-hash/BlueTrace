'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, X, Settings, Layers, AlertCircle, Upload, FileSpreadsheet, Download } from 'lucide-react';

interface MCSItemData {
  id: string;
  category: string;
  name: string;
  description: string | null;
  unit: string | null;
  frequency: string | null;
  isDefault: boolean;
  sortOrder: number;
}

interface MCSExceptionData {
  id: string;
  type: string;
  reason: string | null;
  mcsItem: MCSItemData | null;
}

interface SiteConfigData {
  id: string;
  site: { id: string; name: string };
  exceptions: MCSExceptionData[];
}

interface MCSTemplateData {
  id: string;
  name: string;
  description: string | null;
  items: MCSItemData[];
  siteConfigs: SiteConfigData[];
}

interface SiteData {
  id: string;
  name: string;
}

export default function MCSClient({
  templates: initialTemplates,
  sites,
}: {
  templates: MCSTemplateData[];
  sites: SiteData[];
}) {
  const router = useRouter();
  const [templates, setTemplates] = useState(initialTemplates);
  const [showTemplateForm, setShowTemplateForm] = useState(false);
  const [showItemForm, setShowItemForm] = useState<string | null>(null);
  const [showApplyForm, setShowApplyForm] = useState(false);
  const [showExceptionForm, setShowExceptionForm] = useState<string | null>(null);
  const [showImportForm, setShowImportForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [importResult, setImportResult] = useState<{ message: string; count: number } | null>(null);
  const [importError, setImportError] = useState('');
  const [importForm, setImportForm] = useState({ templateName: '', description: '' });
  const [importFile, setImportFile] = useState<File | null>(null);

  const [templateForm, setTemplateForm] = useState({ name: '', description: '' });
  const [itemForm, setItemForm] = useState({ category: 'Chemical', name: '', description: '', unit: '', frequency: 'Daily', isDefault: true });
  const [applyForm, setApplyForm] = useState({ templateId: '', siteId: '' });
  const [exceptionForm, setExceptionForm] = useState({ type: 'ADD', mcsItemId: '', reason: '' });

  async function createTemplate(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    await fetch('/api/mcs/templates', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(templateForm),
    });
    setLoading(false);
    setShowTemplateForm(false);
    setTemplateForm({ name: '', description: '' });
    router.refresh();
  }

  async function addItem(templateId: string, e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    await fetch(`/api/mcs/templates/${templateId}/items`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(itemForm),
    });
    setLoading(false);
    setShowItemForm(null);
    setItemForm({ category: 'Chemical', name: '', description: '', unit: '', frequency: 'Daily', isDefault: true });
    router.refresh();
  }

  async function applyTemplate(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    await fetch('/api/mcs/apply', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(applyForm),
    });
    setLoading(false);
    setShowApplyForm(false);
    setApplyForm({ templateId: '', siteId: '' });
    router.refresh();
  }

  async function addException(siteConfigId: string, e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    await fetch(`/api/mcs/configs/${siteConfigId}/exceptions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(exceptionForm),
    });
    setLoading(false);
    setShowExceptionForm(null);
    setExceptionForm({ type: 'ADD', mcsItemId: '', reason: '' });
    router.refresh();
  }

  async function handleImport(e: React.FormEvent) {
    e.preventDefault();
    if (!importFile) return;
    setLoading(true);
    setImportError('');
    try {
      const formData = new FormData();
      formData.append('file', importFile);
      if (importForm.templateName) formData.append('templateName', importForm.templateName);
      if (importForm.description) formData.append('description', importForm.description);

      const res = await fetch('/api/mcs/import', { method: 'POST', body: formData });
      const data = await res.json();
      if (!res.ok) {
        setImportError(data.error || 'Import failed');
      } else {
        setImportResult({ message: data.message || 'Import successful', count: data.importedItems || 0 });
      }
    } catch (err) {
      setImportError('Import failed: ' + String(err));
    }
    setLoading(false);
  }

  return (
    <>
      <div className="flex justify-end gap-2">
        <button onClick={() => setShowImportForm(true)} className="btn-secondary">
          <Upload className="h-4 w-4" /> Import from Excel/PDF
        </button>
        <button onClick={() => setShowApplyForm(true)} className="btn-secondary">
          <Layers className="h-4 w-4" /> Apply Template to Site
        </button>
        <button onClick={() => setShowTemplateForm(true)} className="btn-primary">
          <Plus className="h-4 w-4" /> New MCS Template
        </button>
      </div>

      {templates.length === 0 ? (
        <div className="card p-12 text-center">
          <Settings className="mx-auto mb-4 h-12 w-12 text-slate-300" />
          <p className="text-slate-500">No MCS templates yet. Create a template to define cleaning methods, chemicals, and equipment per site type.</p>
          <p className="mt-2 text-sm text-slate-400">Example: "Dry Plant Standard" with satellite dilution, "Wet Plant Standard" with manual dilution.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {templates.map((tpl) => (
            <div key={tpl.id} className="card p-6">
              <div className="mb-4 flex items-start justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-slate-900">{tpl.name}</h3>
                  <p className="text-sm text-slate-500">{tpl.description || 'No description'}</p>
                  <p className="mt-1 text-xs text-slate-400">{tpl.items.length} items · Applied to {tpl.siteConfigs.length} site(s)</p>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => window.open(`/api/mcs/export?templateId=${tpl.id}`, '_blank')} className="btn-secondary text-xs">
                    <Download className="h-3 w-3" /> Export
                  </button>
                  <button onClick={() => setShowItemForm(showItemForm === tpl.id ? null : tpl.id)} className="btn-secondary text-xs">
                    <Plus className="h-3 w-3" /> Add Item
                  </button>
                </div>
              </div>

              {/* MCS Items */}
              {tpl.items.length > 0 && (
                <div className="mb-4 overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="border-b border-slate-200">
                      <tr>
                        <th className="px-3 py-2 text-left font-medium text-slate-600">Category</th>
                        <th className="px-3 py-2 text-left font-medium text-slate-600">Name</th>
                        <th className="px-3 py-2 text-left font-medium text-slate-600">Unit</th>
                        <th className="px-3 py-2 text-left font-medium text-slate-600">Frequency</th>
                        <th className="px-3 py-2 text-left font-medium text-slate-600">Default</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {tpl.items.map((item) => (
                        <tr key={item.id}>
                          <td className="px-3 py-2"><span className="badge-slate">{item.category}</span></td>
                          <td className="px-3 py-2 font-medium text-slate-900">{item.name}</td>
                          <td className="px-3 py-2 text-slate-600">{item.unit || '—'}</td>
                          <td className="px-3 py-2 text-slate-600">{item.frequency || '—'}</td>
                          <td className="px-3 py-2">{item.isDefault ? <span className="badge-green">Yes</span> : <span className="badge-slate">No</span>}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Applied sites with exceptions */}
              {tpl.siteConfigs.length > 0 && (
                <div className="space-y-3 border-t border-slate-200 pt-4">
                  <h4 className="text-sm font-semibold text-slate-700">Applied to Sites</h4>
                  {tpl.siteConfigs.map((config) => (
                    <div key={config.id} className="rounded-lg border border-slate-200 p-4">
                      <div className="mb-2 flex items-center justify-between">
                        <p className="font-medium text-slate-900">{config.site.name}</p>
                        <button
                          onClick={() => setShowExceptionForm(showExceptionForm === config.id ? null : config.id)}
                          className="btn-ghost text-xs"
                        >
                          <AlertCircle className="h-3 w-3" /> Add Exception
                        </button>
                      </div>

                      {config.exceptions.length > 0 ? (
                        <div className="space-y-1">
                          {config.exceptions.map((exc) => (
                            <div key={exc.id} className="flex items-center gap-2 text-xs">
                              <span className={
                                exc.type === 'ADD' ? 'badge-green' :
                                exc.type === 'DISABLE' ? 'badge-red' : 'badge-amber'
                              }>
                                {exc.type}
                              </span>
                              <span className="text-slate-700">
                                {exc.mcsItem ? exc.mcsItem.name : 'Custom item'}
                              </span>
                              {exc.reason && <span className="text-slate-400">— {exc.reason}</span>}
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-slate-400">No exceptions — using template defaults</p>
                      )}

                      {/* Exception form */}
                      {showExceptionForm === config.id && (
                        <form onSubmit={(e) => addException(config.id, e)} className="mt-3 space-y-3 rounded-lg bg-slate-50 p-3">
                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <label className="label">Exception Type</label>
                              <select className="input" value={exceptionForm.type} onChange={e => setExceptionForm({ ...exceptionForm, type: e.target.value })}>
                                <option value="ADD">Add (rare activity not in template)</option>
                                <option value="DISABLE">Disable (remove default item)</option>
                                <option value="MODIFY">Modify (change frequency/unit)</option>
                              </select>
                            </div>
                            <div>
                              <label className="label">Related MCS Item</label>
                              <select className="input" value={exceptionForm.mcsItemId} onChange={e => setExceptionForm({ ...exceptionForm, mcsItemId: e.target.value })}>
                                <option value="">— Select item (optional) —</option>
                                {tpl.items.map(item => (
                                  <option key={item.id} value={item.id}>{item.name}</option>
                                ))}
                              </select>
                            </div>
                          </div>
                          <div>
                            <label className="label">Reason</label>
                            <input className="input" value={exceptionForm.reason} onChange={e => setExceptionForm({ ...exceptionForm, reason: e.target.value })} placeholder="e.g. Dry plant but偶尔 does water conductivity checks" />
                          </div>
                          <button type="submit" disabled={loading} className="btn-primary text-xs">
                            {loading ? 'Adding...' : 'Add Exception'}
                          </button>
                        </form>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Add item form */}
              {showItemForm === tpl.id && (
                <form onSubmit={(e) => addItem(tpl.id, e)} className="mt-4 space-y-3 border-t border-slate-200 pt-4">
                  <h4 className="text-sm font-semibold text-slate-700">Add MCS Item</h4>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="label">Category</label>
                      <select className="input" value={itemForm.category} onChange={e => setItemForm({ ...itemForm, category: e.target.value })}>
                        <option>Chemical</option>
                        <option>Equipment</option>
                        <option>Method</option>
                        <option>PPE</option>
                      </select>
                    </div>
                    <div>
                      <label className="label">Name *</label>
                      <input className="input" required value={itemForm.name} onChange={e => setItemForm({ ...itemForm, name: e.target.value })} placeholder="e.g. Satellite Dilution" />
                    </div>
                    <div>
                      <label className="label">Unit</label>
                      <input className="input" value={itemForm.unit} onChange={e => setItemForm({ ...itemForm, unit: e.target.value })} placeholder="e.g. ppm, ml, bar" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="label">Frequency</label>
                      <input className="input" value={itemForm.frequency} onChange={e => setItemForm({ ...itemForm, frequency: e.target.value })} placeholder="e.g. Daily, Weekly" />
                    </div>
                    <div>
                      <label className="label">Default?</label>
                      <select className="input" value={String(itemForm.isDefault)} onChange={e => setItemForm({ ...itemForm, isDefault: e.target.value === 'true' })}>
                        <option value="true">Yes — included by default</option>
                        <option value="false">No — optional</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="label">Description</label>
                    <input className="input" value={itemForm.description} onChange={e => setItemForm({ ...itemForm, description: e.target.value })} />
                  </div>
                  <button type="submit" disabled={loading} className="btn-primary text-xs">
                    {loading ? 'Adding...' : 'Add Item'}
                  </button>
                </form>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Import Modal */}
      {showImportForm && (
        <Modal title="Import MCS from Excel or PDF" onClose={() => { setShowImportForm(false); setImportResult(null); setImportError(''); }}>
          {importResult ? (
            <div className="space-y-4 text-center">
              <div className="rounded-lg bg-green-50 p-4">
                <p className="font-semibold text-green-700">{importResult.message}</p>
                <p className="mt-1 text-sm text-green-600">{importResult.count} items imported</p>
              </div>
              <button onClick={() => { setShowImportForm(false); setImportResult(null); router.refresh(); }} className="btn-primary w-full">Done</button>
            </div>
          ) : (
            <form onSubmit={handleImport} className="space-y-4">
              {importError && <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{importError}</div>}
              <div className="rounded-lg bg-blue-50 p-3 text-sm text-blue-700">
                <p className="font-medium">Excel format:</p>
                <p className="mt-1">Columns: <strong>Category</strong> (Chemical/Equipment/Method/PPE), <strong>Name</strong>, <strong>Unit</strong>, <strong>Frequency</strong>, <strong>Default</strong> (Yes/No)</p>
                <p className="mt-1">Supported: .xlsx, .xls, .csv, .pdf</p>
              </div>
              <div>
                <label className="label">Template Name (optional)</label>
                <input className="input" value={importForm.templateName} onChange={e => setImportForm({ ...importForm, templateName: e.target.value })} placeholder="Defaults to filename" />
              </div>
              <div>
                <label className="label">Description (optional)</label>
                <input className="input" value={importForm.description} onChange={e => setImportForm({ ...importForm, description: e.target.value })} placeholder="e.g. Imported from client spec" />
              </div>
              <div>
                <label className="label">File *</label>
                <div className="flex items-center gap-2">
                  <input
                    type="file"
                    accept=".xlsx,.xls,.csv,.pdf"
                    onChange={e => setImportFile(e.target.files?.[0] || null)}
                    className="block w-full text-sm text-slate-500 file:mr-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-4 file:py-2 file:text-sm file:font-medium file:text-slate-700 hover:file:bg-slate-200"
                  />
                </div>
                {importFile && (
                  <p className="mt-1 text-xs text-slate-500">Selected: {importFile.name} ({(importFile.size / 1024).toFixed(1)} KB)</p>
                )}
              </div>
              <button type="submit" disabled={loading || !importFile} className="btn-primary w-full">
                {loading ? 'Importing...' : 'Import MCS Items'}
              </button>
            </form>
          )}
        </Modal>
      )}

      {/* New Template Modal */}
      {showTemplateForm && (
        <Modal title="New MCS Template" onClose={() => setShowTemplateForm(false)}>
          <form onSubmit={createTemplate} className="space-y-4">
            <div>
              <label className="label">Template Name *</label>
              <input className="input" required value={templateForm.name} onChange={e => setTemplateForm({ ...templateForm, name: e.target.value })} placeholder="e.g. Dry Plant Standard" />
            </div>
            <div>
              <label className="label">Description</label>
              <textarea className="input" rows={3} value={templateForm.description} onChange={e => setTemplateForm({ ...templateForm, description: e.target.value })} placeholder="What type of plant is this for?" />
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full">{loading ? 'Creating...' : 'Create Template'}</button>
          </form>
        </Modal>
      )}

      {/* Apply Template Modal */}
      {showApplyForm && (
        <Modal title="Apply MCS Template to Site" onClose={() => setShowApplyForm(false)}>
          <form onSubmit={applyTemplate} className="space-y-4">
            <div>
              <label className="label">Template *</label>
              <select className="input" required value={applyForm.templateId} onChange={e => setApplyForm({ ...applyForm, templateId: e.target.value })}>
                <option value="">— Select template —</option>
                {templates.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Site *</label>
              <select className="input" required value={applyForm.siteId} onChange={e => setApplyForm({ ...applyForm, siteId: e.target.value })}>
                <option value="">— Select site —</option>
                {sites.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full">{loading ? 'Applying...' : 'Apply Template'}</button>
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
