import { AnalyticsSummary, MVP_CHARACTERS, SafetyReport } from '@kac/shared';

interface OverviewResponse {
  summary: AnalyticsSummary;
  reports: SafetyReport[];
}

async function fetchOverview(): Promise<OverviewResponse | null> {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';
  const adminKey = process.env.ADMIN_API_KEY ?? 'dev-admin-key';

  try {
    const res = await fetch(`${apiUrl}/api/admin/overview`, {
      headers: { 'x-admin-key': adminKey },
      cache: 'no-store',
    });
    if (!res.ok) return null;
    return (await res.json()) as OverviewResponse;
  } catch {
    return null;
  }
}

export default async function AdminPage() {
  const data = await fetchOverview();
  const summary: AnalyticsSummary = data?.summary ?? {
    totalUsers: 0,
    activeConversations: 0,
    totalMessages: 0,
    totalMemories: 0,
    openReports: 0,
    premiumUsers: 0,
  };

  return (
    <main className="container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <span className="badge">Sorani-First • Adults 18+</span>
          <h1 style={{ margin: '8px 0 4px' }}>Kurdish AI Companion — Admin</h1>
          <p style={{ margin: 0, color: '#636b66' }}>
            {data
              ? 'Connected to live API'
              : 'API offline — showing local character catalog and zeroed metrics'}
          </p>
        </div>
      </div>

      <h2 className="section-title">Key Metrics</h2>
      <div className="grid">
        <div className="card">
          <div>Total Users</div>
          <div className="kpi-value">{summary.totalUsers}</div>
        </div>
        <div className="card">
          <div>Conversations</div>
          <div className="kpi-value">{summary.activeConversations}</div>
        </div>
        <div className="card">
          <div>Messages</div>
          <div className="kpi-value">{summary.totalMessages}</div>
        </div>
        <div className="card">
          <div>Saved Memories</div>
          <div className="kpi-value">{summary.totalMemories}</div>
        </div>
        <div className="card">
          <div>Premium Users</div>
          <div className="kpi-value">{summary.premiumUsers}</div>
        </div>
        <div className="card">
          <div>Open Reports</div>
          <div className="kpi-value">{summary.openReports}</div>
        </div>
      </div>

      <h2 className="section-title">MVP Characters (3 Original)</h2>
      <div className="grid">
        {MVP_CHARACTERS.map((char) => (
          <div key={char.id} className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong>
                {char.name.en} ({char.name.ckb})
              </strong>
              <span className="badge">{char.isFreeTierAvailable ? 'Free' : 'Premium'}</span>
            </div>
            <p style={{ color: '#636b66', fontSize: 14 }}>{char.tagline.en}</p>
            <p dir="rtl" style={{ fontSize: 14 }}>
              {char.tagline.ckb}
            </p>
            <div style={{ fontSize: 12, color: '#1b5e4a', fontWeight: 600 }}>
              World: {char.world.name.en}
            </div>
          </div>
        ))}
      </div>

      <h2 className="section-title">Safety Reports</h2>
      <div className="card">
        {!data || data.reports.length === 0 ? (
          <p style={{ margin: 0, color: '#636b66' }}>No safety reports submitted yet.</p>
        ) : (
          <ul style={{ margin: 0, paddingLeft: 18 }}>
            {data.reports.map((r) => (
              <li key={r.id}>
                <strong>{r.reason}</strong> — status: {r.status} ({r.createdAt})
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}
