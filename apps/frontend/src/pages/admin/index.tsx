/**
 * pages/admin/index.tsx
 *
 * Wazn Admin Console — accessed at /admin
 *
 * Authentication: HTTP Basic Auth via browser native dialog.
 * The page stores the base64 credentials in sessionStorage (cleared on tab close).
 *
 * Sections:
 *   - Dashboard   : app health, user counts, AI usage totals
 *   - AI Governance: per-user AI usage analytics with date filter
 *   - Users       : paginated user list
 */

import { useState, useEffect, useCallback } from 'react';
import {
  LayoutDashboard,
  Brain,
  Users,
  RefreshCw,
  LogOut,
  Shield,
  TrendingUp,
  MessageSquare,
  Activity,
  ChevronRight,
  Calendar,
  Search,
  ChevronLeft,
  ChevronRight as ChevronRightIcon,
  Circle,
  Eye,
  EyeOff,
} from 'lucide-react';

// ─── Types ────────────────────────────────────────────────────────────────────

interface DashboardData {
  users: { total: number; active: number; newToday: number; newThisWeek: number };
  ai: { totalConversations: number; totalMessages: number };
}

interface AiUser {
  userId: string;
  email: string;
  fullName: string | null;
  totalMessages: number;
  userMessages: number;
  assistantMessages: number;
  inputChars: number;
  outputChars: number;
  estimatedInputTokens: number;
  estimatedOutputTokens: number;
}

interface AiGovernanceData {
  totals: {
    requests: number;
    inputChars: number;
    outputChars: number;
    estimatedInputTokens: number;
    estimatedOutputTokens: number;
  };
  perUser: AiUser[];
}

interface AdminUser {
  id: string;
  email: string;
  fullName: string | null;
  currency: string;
  timezone: string;
  locale: string;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

type Section = 'dashboard' | 'ai-governance' | 'users';
type DatePreset = 'today' | '7d' | '30d' | 'custom';

// ─── Helpers ──────────────────────────────────────────────────────────────────

const ADMIN_BASE = '/api/admin';
const CREDS_KEY  = '__wazn_admin_creds__';

function getStoredCreds(): string | null {
  return sessionStorage.getItem(CREDS_KEY);
}
function storeCreds(creds: string) {
  sessionStorage.setItem(CREDS_KEY, creds);
}
function clearCreds() {
  sessionStorage.removeItem(CREDS_KEY);
}

async function adminFetch<T>(
  path: string,
  creds: string,
): Promise<{ ok: boolean; status: number; data?: T; message?: string }> {
  try {
    const res = await fetch(`${ADMIN_BASE}${path}`, {
      headers: { Authorization: `Basic ${creds}` },
    });
    if (res.status === 401) return { ok: false, status: 401, message: 'Invalid credentials' };
    if (!res.ok) return { ok: false, status: res.status, message: `Error ${res.status}` };
    const json = await res.json();
    return { ok: true, status: res.status, data: json.data as T };
  } catch {
    return { ok: false, status: 0, message: 'Network error' };
  }
}

function fmt(n: number) {
  return n.toLocaleString();
}
function fmtDate(iso: string | null) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}
function fmtDatetime(iso: string | null) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function isoDate(d: Date) {
  return d.toISOString().slice(0, 10);
}

function presetDates(preset: DatePreset): { from: string; to: string } {
  const to   = new Date();
  const from = new Date();
  if (preset === 'today')   { from.setHours(0, 0, 0, 0); }
  if (preset === '7d')      { from.setDate(from.getDate() - 7); }
  if (preset === '30d')     { from.setDate(from.getDate() - 30); }
  return { from: isoDate(from), to: isoDate(to) };
}

// ─── Login Screen ─────────────────────────────────────────────────────────────

function LoginScreen({ onLogin }: { onLogin: (creds: string) => void }) {
  const [username, setUsername] = useState('');
  const [password, setPassword]         = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError]               = useState('');
  const [loading, setLoading]           = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    const creds = btoa(`${username}:${password}`);
    const res = await adminFetch<DashboardData>('/dashboard', creds);
    setLoading(false);
    if (!res.ok) {
      setError(res.status === 401 ? 'Invalid username or password.' : (res.message ?? 'Login failed.'));
      return;
    }
    storeCreds(creds);
    onLogin(creds);
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #0f172a 100%)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontFamily: "'Inter', system-ui, sans-serif",
    }}>
      <div style={{
        background: 'rgba(255,255,255,0.04)',
        border: '1px solid rgba(255,255,255,0.08)',
        borderRadius: '20px',
        padding: '48px',
        width: '100%',
        maxWidth: '400px',
        backdropFilter: 'blur(20px)',
        boxShadow: '0 25px 50px rgba(0,0,0,0.5)',
      }}>
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: '36px' }}>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '56px',
            height: '56px',
            borderRadius: '16px',
            background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
            marginBottom: '16px',
            boxShadow: '0 0 30px rgba(99,102,241,0.4)',
          }}>
            <Shield size={26} color="white" />
          </div>
          <h1 style={{ color: 'white', fontSize: '22px', fontWeight: 700, margin: 0 }}>Wazn Admin</h1>
          <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: '13px', marginTop: '6px' }}>Admin Console — Restricted Access</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', color: 'rgba(255,255,255,0.6)', fontSize: '12px', fontWeight: 500, marginBottom: '8px', letterSpacing: '0.05em', textTransform: 'uppercase' }}>Username</label>
            <input
              type="text"
              value={username}
              onChange={e => setUsername(e.target.value)}
              autoComplete="username"
              required
              style={{
                width: '100%',
                padding: '12px 16px',
                background: 'rgba(255,255,255,0.07)',
                border: '1px solid rgba(255,255,255,0.12)',
                borderRadius: '10px',
                color: 'white',
                fontSize: '14px',
                outline: 'none',
                boxSizing: 'border-box',
                transition: 'border-color 0.2s',
              }}
              onFocus={e => e.currentTarget.style.borderColor = 'rgba(99,102,241,0.6)'}
              onBlur={e => e.currentTarget.style.borderColor = 'rgba(255,255,255,0.12)'}
            />
          </div>
          <div style={{ marginBottom: '24px' }}>
            <label style={{ display: 'block', color: 'rgba(255,255,255,0.6)', fontSize: '12px', fontWeight: 500, marginBottom: '8px', letterSpacing: '0.05em', textTransform: 'uppercase' }}>Password</label>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={e => setPassword(e.target.value)}
                autoComplete="current-password"
                required
                style={{
                  width: '100%',
                  padding: '12px 42px 12px 16px',
                  background: 'rgba(255,255,255,0.07)',
                  border: '1px solid rgba(255,255,255,0.12)',
                  borderRadius: '10px',
                  color: 'white',
                  fontSize: '14px',
                  outline: 'none',
                  boxSizing: 'border-box',
                  transition: 'border-color 0.2s',
                }}
                onFocus={e => e.currentTarget.style.borderColor = 'rgba(99,102,241,0.6)'}
                onBlur={e => e.currentTarget.style.borderColor = 'rgba(255,255,255,0.12)'}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                title={showPassword ? 'Hide password' : 'Show password'}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                style={{
                  position: 'absolute',
                  right: '12px',
                  background: 'none',
                  border: 'none',
                  padding: '4px',
                  cursor: 'pointer',
                  color: 'rgba(255,255,255,0.5)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: '6px',
                  transition: 'color 0.2s',
                }}
                onMouseEnter={e => e.currentTarget.style.color = 'white'}
                onMouseLeave={e => e.currentTarget.style.color = 'rgba(255,255,255,0.5)'}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {error && (
            <div style={{
              background: 'rgba(239,68,68,0.15)',
              border: '1px solid rgba(239,68,68,0.3)',
              borderRadius: '8px',
              padding: '10px 14px',
              color: '#f87171',
              fontSize: '13px',
              marginBottom: '16px',
            }}>
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            style={{
              width: '100%',
              padding: '13px',
              background: loading ? 'rgba(99,102,241,0.4)' : 'linear-gradient(135deg, #6366f1, #8b5cf6)',
              border: 'none',
              borderRadius: '10px',
              color: 'white',
              fontSize: '14px',
              fontWeight: 600,
              cursor: loading ? 'not-allowed' : 'pointer',
              transition: 'all 0.2s',
              boxShadow: loading ? 'none' : '0 4px 20px rgba(99,102,241,0.4)',
            }}
          >
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
      </div>
    </div>
  );
}

// ─── Stat Card ─────────────────────────────────────────────────────────────────

function StatCard({ label, value, sub, icon, color }: {
  label: string; value: string | number; sub?: string;
  icon: React.ReactNode; color: string;
}) {
  return (
    <div style={{
      background: 'rgba(255,255,255,0.04)',
      border: '1px solid rgba(255,255,255,0.07)',
      borderRadius: '16px',
      padding: '24px',
      flex: '1',
      minWidth: '180px',
    }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '16px' }}>
        <div style={{
          width: '40px', height: '40px',
          borderRadius: '10px',
          background: color,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          {icon}
        </div>
      </div>
      <div style={{ fontSize: '28px', fontWeight: 700, color: 'white', lineHeight: 1 }}>{typeof value === 'number' ? fmt(value) : value}</div>
      <div style={{ fontSize: '13px', color: 'rgba(255,255,255,0.5)', marginTop: '6px' }}>{label}</div>
      {sub && <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.3)', marginTop: '4px' }}>{sub}</div>}
    </div>
  );
}

// ─── Dashboard Section ────────────────────────────────────────────────────────

function DashboardSection({ creds }: { creds: string }) {
  const [data, setData]     = useState<DashboardData | null>(null);
  const [loading, setLoad]  = useState(true);
  const [error, setError]   = useState('');

  const load = useCallback(async () => {
    setLoad(true);
    const res = await adminFetch<DashboardData>('/dashboard', creds);
    setLoad(false);
    if (res.ok && res.data) setData(res.data);
    else setError(res.message ?? 'Failed to load');
  }, [creds]);

  useEffect(() => { load(); }, [load]);

  if (loading) return <LoadingState />;
  if (error)   return <ErrorState msg={error} onRetry={load} />;
  if (!data)   return null;

  return (
    <div>
      <SectionHeader title="Dashboard" subtitle="Live application health and metrics" onRefresh={load} />

      <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', marginBottom: '24px' }}>
        <StatCard label="Total Users"    value={data.users.total}    icon={<Users size={18} color="white" />}          color="rgba(99,102,241,0.3)"  />
        <StatCard label="Active Users"   value={data.users.active}   icon={<Activity size={18} color="white" />}       color="rgba(16,185,129,0.3)"  />
        <StatCard label="New Today"      value={data.users.newToday} icon={<TrendingUp size={18} color="white" />}     color="rgba(245,158,11,0.3)"  sub={`${data.users.newThisWeek} this week`} />
        <StatCard label="AI Conversations" value={data.ai.totalConversations} icon={<Brain size={18} color="white" />} color="rgba(139,92,246,0.3)"  />
        <StatCard label="AI Messages"    value={data.ai.totalMessages} icon={<MessageSquare size={18} color="white" />} color="rgba(59,130,246,0.3)" />
      </div>

      {/* App status */}
      <div style={{
        background: 'rgba(16,185,129,0.08)',
        border: '1px solid rgba(16,185,129,0.2)',
        borderRadius: '12px',
        padding: '16px 20px',
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
      }}>
        <Circle size={10} fill="#10b981" color="#10b981" />
        <span style={{ color: '#10b981', fontWeight: 600, fontSize: '14px' }}>All systems operational</span>
        <span style={{ color: 'rgba(255,255,255,0.3)', fontSize: '13px', marginLeft: 'auto' }}>Last refreshed: {new Date().toLocaleTimeString()}</span>
      </div>
    </div>
  );
}

// ─── AI Governance Section ────────────────────────────────────────────────────

function AiGovernanceSection({ creds }: { creds: string }) {
  const [preset, setPreset]   = useState<DatePreset>('7d');
  const [from, setFrom]       = useState(() => presetDates('7d').from);
  const [to, setTo]           = useState(() => presetDates('7d').to);
  const [data, setData]       = useState<AiGovernanceData | null>(null);
  const [loading, setLoad]    = useState(true);
  const [error, setError]     = useState('');
  const [search, setSearch]   = useState('');

  const load = useCallback(async () => {
    setLoad(true);
    const res = await adminFetch<AiGovernanceData>(`/ai-governance?from=${from}&to=${to}`, creds);
    setLoad(false);
    if (res.ok && res.data) { setData(res.data); setError(''); }
    else setError(res.message ?? 'Failed to load');
  }, [creds, from, to]);

  useEffect(() => { load(); }, [load]);

  function applyPreset(p: DatePreset) {
    setPreset(p);
    if (p !== 'custom') {
      const d = presetDates(p);
      setFrom(d.from);
      setTo(d.to);
    }
  }

  const filtered = data?.perUser.filter(u =>
    !search || u.email.toLowerCase().includes(search.toLowerCase()) ||
    (u.fullName ?? '').toLowerCase().includes(search.toLowerCase())
  ) ?? [];

  return (
    <div>
      <SectionHeader title="AI Governance" subtitle="Usage analytics for the Wazn AI chat" onRefresh={load} />

      {/* Date filter */}
      <div style={{
        background: 'rgba(255,255,255,0.04)',
        border: '1px solid rgba(255,255,255,0.07)',
        borderRadius: '14px',
        padding: '16px 20px',
        marginBottom: '20px',
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        flexWrap: 'wrap',
      }}>
        <Calendar size={16} color="rgba(255,255,255,0.4)" />
        {(['today', '7d', '30d', 'custom'] as DatePreset[]).map(p => (
          <button key={p} onClick={() => applyPreset(p)} style={{
            padding: '6px 14px',
            borderRadius: '8px',
            border: 'none',
            background: preset === p ? 'rgba(99,102,241,0.4)' : 'rgba(255,255,255,0.06)',
            color: preset === p ? '#a5b4fc' : 'rgba(255,255,255,0.5)',
            fontSize: '12px',
            fontWeight: 500,
            cursor: 'pointer',
            transition: 'all 0.15s',
          }}>
            {p === 'today' ? 'Today' : p === '7d' ? 'Last 7 days' : p === '30d' ? 'Last 30 days' : 'Custom'}
          </button>
        ))}
        {preset === 'custom' && (
          <>
            <input type="date" value={from} onChange={e => setFrom(e.target.value)} style={dateInputStyle} />
            <span style={{ color: 'rgba(255,255,255,0.3)', fontSize: '12px' }}>to</span>
            <input type="date" value={to} onChange={e => setTo(e.target.value)} style={dateInputStyle} />
            <button onClick={load} style={{
              padding: '6px 14px',
              borderRadius: '8px',
              border: 'none',
              background: 'rgba(99,102,241,0.4)',
              color: '#a5b4fc',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
            }}>Apply</button>
          </>
        )}
      </div>

      {loading ? <LoadingState /> : error ? <ErrorState msg={error} onRetry={load} /> : data && (
        <>
          {/* Totals row */}
          <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap', marginBottom: '24px' }}>
            <StatCard label="Total Requests"    value={data.totals.requests}             icon={<MessageSquare size={16} color="white" />} color="rgba(99,102,241,0.3)" />
            <StatCard label="Input Tokens ~"    value={fmt(data.totals.estimatedInputTokens)}  icon={<TrendingUp size={16} color="white" />}    color="rgba(16,185,129,0.3)"  sub={`${fmt(data.totals.inputChars)} chars`} />
            <StatCard label="Output Tokens ~"   value={fmt(data.totals.estimatedOutputTokens)} icon={<Activity size={16} color="white" />}      color="rgba(139,92,246,0.3)"  sub={`${fmt(data.totals.outputChars)} chars`} />
          </div>

          {/* Per-user table */}
          <div style={{
            background: 'rgba(255,255,255,0.03)',
            border: '1px solid rgba(255,255,255,0.07)',
            borderRadius: '14px',
            overflow: 'hidden',
          }}>
            <div style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', gap: '12px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
              <Search size={14} color="rgba(255,255,255,0.3)" />
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search by email or name…"
                style={{ ...inputStyle, flex: 1 }}
              />
              <span style={{ color: 'rgba(255,255,255,0.3)', fontSize: '12px' }}>{filtered.length} users</span>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                <thead>
                  <tr style={{ background: 'rgba(255,255,255,0.03)' }}>
                    {['User', 'Requests', '~ Input Tokens', '~ Output Tokens', 'Total Messages'].map(h => (
                      <th key={h} style={{ padding: '12px 16px', textAlign: 'left', color: 'rgba(255,255,255,0.4)', fontWeight: 500, fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.05em', whiteSpace: 'nowrap' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.length === 0 ? (
                    <tr><td colSpan={5} style={{ textAlign: 'center', padding: '32px', color: 'rgba(255,255,255,0.3)' }}>No data for this period</td></tr>
                  ) : filtered.map((u, i) => (
                    <tr key={u.userId} style={{ borderTop: '1px solid rgba(255,255,255,0.04)', background: i % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.01)' }}>
                      <td style={{ padding: '12px 16px' }}>
                        <div style={{ color: 'rgba(255,255,255,0.85)', fontWeight: 500 }}>{u.fullName ?? '—'}</div>
                        <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '11px' }}>{u.email}</div>
                      </td>
                      <td style={{ padding: '12px 16px', color: 'rgba(255,255,255,0.7)', fontVariantNumeric: 'tabular-nums' }}>{fmt(u.userMessages)}</td>
                      <td style={{ padding: '12px 16px', color: 'rgba(99,102,241,0.9)', fontVariantNumeric: 'tabular-nums' }}>{fmt(u.estimatedInputTokens)}</td>
                      <td style={{ padding: '12px 16px', color: 'rgba(139,92,246,0.9)', fontVariantNumeric: 'tabular-nums' }}>{fmt(u.estimatedOutputTokens)}</td>
                      <td style={{ padding: '12px 16px', color: 'rgba(255,255,255,0.5)', fontVariantNumeric: 'tabular-nums' }}>{fmt(u.totalMessages)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

// ─── Users Section ────────────────────────────────────────────────────────────

const PAGE_SIZE = 20;

function UsersSection({ creds }: { creds: string }) {
  const [data, setData]    = useState<{ users: AdminUser[]; total: number } | null>(null);
  const [loading, setLoad] = useState(true);
  const [error, setError]  = useState('');
  const [offset, setOff]   = useState(0);
  const [search, setSearch]= useState('');

  const load = useCallback(async (o = offset) => {
    setLoad(true);
    const res = await adminFetch<{ users: AdminUser[]; total: number }>(`/users?limit=${PAGE_SIZE}&offset=${o}`, creds);
    setLoad(false);
    if (res.ok && res.data) { setData(res.data); setError(''); }
    else setError(res.message ?? 'Failed to load');
  }, [creds, offset]);

  useEffect(() => { load(offset); }, [offset]); // eslint-disable-line

  const filtered = data?.users.filter(u =>
    !search ||
    u.email.toLowerCase().includes(search.toLowerCase()) ||
    (u.fullName ?? '').toLowerCase().includes(search.toLowerCase())
  ) ?? [];

  const totalPages = Math.ceil((data?.total ?? 0) / PAGE_SIZE);
  const currentPage = Math.floor(offset / PAGE_SIZE) + 1;

  return (
    <div>
      <SectionHeader title="Users" subtitle={`${data?.total ?? 0} registered accounts`} onRefresh={() => load()} />

      <div style={{
        background: 'rgba(255,255,255,0.03)',
        border: '1px solid rgba(255,255,255,0.07)',
        borderRadius: '14px',
        overflow: 'hidden',
      }}>
        {/* Search bar */}
        <div style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', gap: '12px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
          <Search size={14} color="rgba(255,255,255,0.3)" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Filter by name or email…"
            style={{ ...inputStyle, flex: 1 }}
          />
        </div>

        {loading ? <LoadingState /> : error ? <ErrorState msg={error} onRetry={() => load()} /> : (
          <>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                <thead>
                  <tr style={{ background: 'rgba(255,255,255,0.03)' }}>
                    {['Name', 'Email', 'Currency', 'Status', 'Last Login', 'Joined'].map(h => (
                      <th key={h} style={{ padding: '12px 16px', textAlign: 'left', color: 'rgba(255,255,255,0.4)', fontWeight: 500, fontSize: '11px', textTransform: 'uppercase', letterSpacing: '0.05em', whiteSpace: 'nowrap' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.length === 0 ? (
                    <tr><td colSpan={6} style={{ textAlign: 'center', padding: '32px', color: 'rgba(255,255,255,0.3)' }}>No users found</td></tr>
                  ) : filtered.map((u, i) => (
                    <tr key={u.id} style={{ borderTop: '1px solid rgba(255,255,255,0.04)', background: i % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.01)' }}>
                      <td style={{ padding: '12px 16px', color: 'rgba(255,255,255,0.85)', fontWeight: 500 }}>{u.fullName ?? '—'}</td>
                      <td style={{ padding: '12px 16px', color: 'rgba(255,255,255,0.6)' }}>{u.email}</td>
                      <td style={{ padding: '12px 16px' }}>
                        <span style={{
                          padding: '3px 8px',
                          borderRadius: '6px',
                          background: 'rgba(99,102,241,0.15)',
                          color: '#a5b4fc',
                          fontSize: '11px',
                          fontWeight: 600,
                        }}>{u.currency}</span>
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <span style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                          padding: '3px 8px',
                          borderRadius: '6px',
                          background: u.isActive ? 'rgba(16,185,129,0.15)' : 'rgba(239,68,68,0.15)',
                          color: u.isActive ? '#34d399' : '#f87171',
                          fontSize: '11px',
                          fontWeight: 600,
                        }}>
                          <Circle size={5} fill="currentColor" color="currentColor" />
                          {u.isActive ? 'Active' : 'Disabled'}
                        </span>
                      </td>
                      <td style={{ padding: '12px 16px', color: 'rgba(255,255,255,0.4)', fontSize: '12px', whiteSpace: 'nowrap' }}>{fmtDatetime(u.lastLoginAt)}</td>
                      <td style={{ padding: '12px 16px', color: 'rgba(255,255,255,0.4)', fontSize: '12px', whiteSpace: 'nowrap' }}>{fmtDate(u.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div style={{ padding: '14px 20px', borderTop: '1px solid rgba(255,255,255,0.06)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ color: 'rgba(255,255,255,0.3)', fontSize: '12px' }}>
                  Page {currentPage} of {totalPages} — {data?.total} total
                </span>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    onClick={() => { const o = Math.max(0, offset - PAGE_SIZE); setOff(o); }}
                    disabled={offset === 0}
                    style={paginationBtn(offset === 0)}
                  >
                    <ChevronLeft size={14} />
                  </button>
                  <button
                    onClick={() => { const o = offset + PAGE_SIZE; if (o < (data?.total ?? 0)) setOff(o); }}
                    disabled={offset + PAGE_SIZE >= (data?.total ?? 0)}
                    style={paginationBtn(offset + PAGE_SIZE >= (data?.total ?? 0))}
                  >
                    <ChevronRightIcon size={14} />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

// ─── Shared UI Helpers ────────────────────────────────────────────────────────

function SectionHeader({ title, subtitle, onRefresh }: { title: string; subtitle: string; onRefresh: () => void }) {
  const [spinning, setSpin] = useState(false);
  function handleRefresh() {
    setSpin(true);
    onRefresh();
    setTimeout(() => setSpin(false), 800);
  }
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
      <div>
        <h2 style={{ color: 'white', fontSize: '20px', fontWeight: 700, margin: 0 }}>{title}</h2>
        <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: '13px', marginTop: '4px' }}>{subtitle}</p>
      </div>
      <button onClick={handleRefresh} style={{
        padding: '8px 16px',
        background: 'rgba(255,255,255,0.06)',
        border: '1px solid rgba(255,255,255,0.08)',
        borderRadius: '10px',
        color: 'rgba(255,255,255,0.6)',
        fontSize: '13px',
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        transition: 'all 0.15s',
      }}>
        <RefreshCw size={13} style={{ transition: 'transform 0.6s', transform: spinning ? 'rotate(360deg)' : 'rotate(0deg)' }} />
        Refresh
      </button>
    </div>
  );
}

function LoadingState() {
  return (
    <div style={{ textAlign: 'center', padding: '48px', color: 'rgba(255,255,255,0.3)' }}>
      <RefreshCw size={20} style={{ animation: 'spin 1s linear infinite', marginBottom: '12px' }} />
      <p style={{ margin: 0 }}>Loading…</p>
    </div>
  );
}
function ErrorState({ msg, onRetry }: { msg: string; onRetry: () => void }) {
  return (
    <div style={{ textAlign: 'center', padding: '48px' }}>
      <p style={{ color: '#f87171', marginBottom: '12px' }}>{msg}</p>
      <button onClick={onRetry} style={{ ...paginationBtn(false), padding: '8px 16px' }}>Retry</button>
    </div>
  );
}

const dateInputStyle: React.CSSProperties = {
  padding: '6px 10px',
  background: 'rgba(255,255,255,0.07)',
  border: '1px solid rgba(255,255,255,0.12)',
  borderRadius: '8px',
  color: 'white',
  fontSize: '12px',
  outline: 'none',
};

const inputStyle: React.CSSProperties = {
  background: 'transparent',
  border: 'none',
  outline: 'none',
  color: 'rgba(255,255,255,0.7)',
  fontSize: '13px',
};

function paginationBtn(disabled: boolean): React.CSSProperties {
  return {
    padding: '6px 10px',
    background: disabled ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.07)',
    border: '1px solid rgba(255,255,255,0.08)',
    borderRadius: '8px',
    color: disabled ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.6)',
    cursor: disabled ? 'not-allowed' : 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  };
}

// ─── Sidebar Nav ─────────────────────────────────────────────────────────────

const NAV_ITEMS: { id: Section; label: string; icon: React.ReactNode }[] = [
  { id: 'dashboard',      label: 'Dashboard',     icon: <LayoutDashboard size={17} /> },
  { id: 'ai-governance',  label: 'AI Governance',  icon: <Brain size={17} /> },
  { id: 'users',          label: 'Users',          icon: <Users size={17} /> },
];

// ─── Main Admin Page ──────────────────────────────────────────────────────────

export default function AdminPage() {
  const [creds, setCreds]     = useState<string | null>(() => getStoredCreds());
  const [section, setSection] = useState<Section>('dashboard');

  // Inject spin keyframes once
  useEffect(() => {
    const style = document.createElement('style');
    style.textContent = `
      @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
      @keyframes spin { to { transform: rotate(360deg); } }
      * { box-sizing: border-box; }
      input[type="date"]::-webkit-calendar-picker-indicator { filter: invert(0.5); }
    `;
    document.head.appendChild(style);
    return () => { document.head.removeChild(style); };
  }, []);

  if (!creds) {
    return <LoginScreen onLogin={setCreds} />;
  }

  function handleLogout() {
    clearCreds();
    setCreds(null);
  }

  return (
    <div style={{
      display: 'flex',
      minHeight: '100vh',
      background: '#0a0d14',
      fontFamily: "'Inter', system-ui, sans-serif",
      color: 'white',
    }}>
      {/* Sidebar */}
      <aside style={{
        width: '240px',
        flexShrink: 0,
        background: 'rgba(255,255,255,0.02)',
        borderRight: '1px solid rgba(255,255,255,0.06)',
        display: 'flex',
        flexDirection: 'column',
        padding: '24px 16px',
      }}>
        {/* Logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '8px 12px', marginBottom: '32px' }}>
          <div style={{
            width: '32px', height: '32px', borderRadius: '9px',
            background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 0 16px rgba(99,102,241,0.35)',
          }}>
            <Shield size={16} color="white" />
          </div>
          <div>
            <div style={{ fontSize: '14px', fontWeight: 700, color: 'white' }}>Wazn</div>
            <div style={{ fontSize: '10px', color: 'rgba(255,255,255,0.3)', letterSpacing: '0.1em', textTransform: 'uppercase' }}>Admin Console</div>
          </div>
        </div>

        {/* Nav */}
        <nav style={{ flex: 1 }}>
          {NAV_ITEMS.map(item => (
            <button
              key={item.id}
              onClick={() => setSection(item.id)}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '10px 12px',
                borderRadius: '10px',
                border: 'none',
                background: section === item.id ? 'rgba(99,102,241,0.2)' : 'transparent',
                color: section === item.id ? '#a5b4fc' : 'rgba(255,255,255,0.45)',
                fontSize: '13px',
                fontWeight: section === item.id ? 600 : 400,
                cursor: 'pointer',
                marginBottom: '4px',
                textAlign: 'left',
                transition: 'all 0.15s',
              }}
            >
              <span style={{ opacity: section === item.id ? 1 : 0.6 }}>{item.icon}</span>
              {item.label}
              {section === item.id && (
                <ChevronRight size={12} style={{ marginLeft: 'auto', opacity: 0.6 }} />
              )}
            </button>
          ))}
        </nav>

        {/* Logout */}
        <button
          onClick={handleLogout}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            padding: '10px 12px',
            borderRadius: '10px',
            border: 'none',
            background: 'transparent',
            color: 'rgba(239,68,68,0.7)',
            fontSize: '13px',
            cursor: 'pointer',
            width: '100%',
            textAlign: 'left',
            transition: 'all 0.15s',
          }}
          onMouseEnter={e => { e.currentTarget.style.background = 'rgba(239,68,68,0.1)'; e.currentTarget.style.color = '#f87171'; }}
          onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'rgba(239,68,68,0.7)'; }}
        >
          <LogOut size={16} />
          Sign out
        </button>
      </aside>

      {/* Main content */}
      <main style={{ flex: 1, padding: '40px 48px', overflowY: 'auto', maxWidth: '1200px' }}>
        {section === 'dashboard'     && <DashboardSection     creds={creds} />}
        {section === 'ai-governance' && <AiGovernanceSection  creds={creds} />}
        {section === 'users'         && <UsersSection          creds={creds} />}
      </main>
    </div>
  );
}
