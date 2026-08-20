 'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2, CircleAlert, LoaderCircle, ShieldCheck } from 'lucide-react';

type ProviderStatus = {
  configured: boolean;
  reachable: boolean;
  verified: boolean;
  message: string;
  provider?: string;
  actor?: string;
};

export default function MetaStatus() {
  const [status, setStatus] = useState<ProviderStatus | null>(null);
  const [checking, setChecking] = useState(true);

  const verify = async () => {
    setChecking(true);
    try {
      const response = await fetch('/api/provider/status', { cache: 'no-store' });
      setStatus(await response.json());
    } catch {
      setStatus({ configured: false, reachable: false, verified: false, message: 'Could not check the local public-profile provider configuration.' });
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => { verify(); }, []);

  return (
    <div className="meta-status-card">
      <div className="meta-status-head">
        <div>
          <span className="panel-kicker">LIVE CONNECTION</span>
          <h2>{status?.provider || 'Public Instagram data access'}</h2>
        </div>
        <button className="ghost-btn small" onClick={verify} disabled={checking}>
          {checking ? <LoaderCircle className="spin" size={15} /> : 'Check again'}
        </button>
      </div>

      {checking && !status && (
        <div className="meta-state muted"><LoaderCircle className="spin" size={18} /> Checking your server configuration…</div>
      )}

      {status && (
        <div className={`meta-state ${status.verified ? 'success' : 'warning'}`}>
          {status.verified ? <CheckCircle2 size={18} /> : <CircleAlert size={18} />}
          <div>
            <strong>{status.verified ? 'Provider ready' : status.configured ? 'Credentials need attention' : 'Provider not configured'}</strong>
            <p>{status.message}</p>
            {status.actor && <div className="meta-account"><ShieldCheck size={14} /> Actor: <strong>{status.actor}</strong></div>}
          </div>
        </div>
      )}
    </div>
  );
}
