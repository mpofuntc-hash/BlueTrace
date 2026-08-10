'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { QrCode, RefreshCw, Download, X } from 'lucide-react';

interface QRCodeData {
  id: string;
  code: string;
  label: string;
  version: number;
  active: boolean;
  printedAt: string | null;
  createdAt: string;
  area: { id: string; name: string; code: string };
  site: { id: string; name: string };
}

interface SiteData {
  id: string;
  name: string;
}

export default function QRCodesClient({
  sites,
  qrCodes: initialQRCodes,
}: {
  sites: SiteData[];
  qrCodes: QRCodeData[];
}) {
  const router = useRouter();
  const [qrCodes, setQrCodes] = useState(initialQRCodes);
  const [loading, setLoading] = useState<string | null>(null);

  async function regenerate(qrId: string) {
    if (!confirm('Regenerate this QR code? The old code will be deactivated.')) return;
    setLoading(qrId);
    const res = await fetch(`/api/qr-codes/${qrId}/regenerate`, { method: 'POST' });
    if (res.ok) {
      const data = await res.json();
      setQrCodes(prev => [data.qrCode, ...prev.filter(q => q.id !== qrId)]);
      router.refresh();
    }
    setLoading(null);
  }

  async function downloadQR(qr: QRCodeData) {
    // Generate QR code as SVG using a public API
    const url = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(qr.code)}`;
    window.open(url, '_blank');
  }

  return (
    <>
      {qrCodes.length === 0 ? (
        <div className="card p-12 text-center">
          <QrCode className="mx-auto mb-4 h-12 w-12 text-slate-300" />
          <p className="text-slate-500">No QR codes yet. QR codes are auto-generated when you add areas to a site.</p>
          <p className="mt-2 text-sm text-slate-400">Go to Sites → Manage Areas to create QR codes.</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {qrCodes.map((qr) => (
            <div key={qr.id} className="card p-5">
              <div className="mb-3 flex items-start justify-between">
                <div>
                  <h3 className="font-semibold text-slate-900">{qr.area.name}</h3>
                  <p className="text-sm text-slate-500">{qr.site.name}</p>
                </div>
                <span className={qr.active ? 'badge-green' : 'badge-slate'}>
                  {qr.active ? 'Active' : 'Inactive'}
                </span>
              </div>

              <div className="mb-3 flex justify-center">
                <img
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(qr.code)}`}
                  alt={qr.label}
                  className="rounded-lg border border-slate-200"
                  width={200}
                  height={200}
                />
              </div>

              <p className="mb-3 text-center font-mono text-xs text-slate-500">{qr.code}</p>
              <p className="mb-3 text-center text-xs text-slate-400">Version {qr.version}</p>

              <div className="flex gap-2">
                <button onClick={() => downloadQR(qr)} className="btn-secondary flex-1 text-xs">
                  <Download className="h-3 w-3" /> Download
                </button>
                <button
                  onClick={() => regenerate(qr.id)}
                  disabled={loading === qr.id}
                  className="btn-ghost text-xs"
                >
                  <RefreshCw className="h-3 w-3" /> Regenerate
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
