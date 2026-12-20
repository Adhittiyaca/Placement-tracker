import { useEffect, useState, useCallback } from 'react';
import { api } from './api.js';

const STATUSES = ['Applied', 'Assessment', 'Interview', 'Offer', 'Rejected'];
const BADGE = {
  Applied: 'bg-indigo-100 text-indigo-800',
  Assessment: 'bg-amber-100 text-amber-800',
  Interview: 'bg-cyan-100 text-cyan-800',
  Offer: 'bg-green-100 text-green-800',
  Rejected: 'bg-rose-100 text-rose-800',
};
const BORDER = {
  Total: 'border-slate-700', Applied: 'border-indigo-500', Assessment: 'border-amber-500',
  Interview: 'border-cyan-500', Offer: 'border-green-500', Rejected: 'border-rose-500',
};
const empty = { company: '', role: '', status: 'Applied', deadline: '', link: '', notes: '' };
const ACTIVE = ['Applied', 'Assessment', 'Interview'];

// Returns label + colour for the deadline of an application (only for active ones)
function deadlineInfo(a) {
  if (!a.deadline) return null;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const days = Math.ceil((new Date(a.deadline) - today) / 86400000);
  const date = new Date(a.deadline).toLocaleDateString();
  if (!ACTIVE.includes(a.status)) return { text: `Deadline: ${date}`, cls: 'text-slate-500' };
  if (days < 0) return { text: `⚠️ Overdue by ${-days} day(s) (${date})`, cls: 'font-semibold text-rose-600' };
  if (days === 0) return { text: `⏰ Due today (${date})`, cls: 'font-semibold text-rose-600' };
  if (days <= 7) return { text: `⏳ Due in ${days} day(s) (${date})`, cls: 'font-semibold text-amber-600' };
  return { text: `Deadline: ${date}`, cls: 'text-slate-500' };
}

const field = 'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200';
const btn = 'rounded-lg px-4 py-2 font-semibold transition hover:-translate-y-0.5';

export default function App() {
  const [items, setItems] = useState([]);
  const [stats, setStats] = useState({});
  const [form, setForm] = useState(empty);
  const [editingId, setEditingId] = useState(null);
  const [filter, setFilter] = useState('');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const [list, s] = await Promise.all([api.list(filter, query, sort), api.stats()]);
      setItems(list); setStats(s); setError('');
    } catch (e) { setError(e.message); } finally { setLoading(false); }
  }, [filter, query, sort]);

  useEffect(() => { load(); }, [load]);

  const submit = async (e) => {
    e.preventDefault();
    try {
      editingId ? await api.update(editingId, form) : await api.create(form);
      setForm(empty); setEditingId(null); await load();
    } catch (err) { setError(err.message); }
  };

  const edit = (a) => {
    setEditingId(a._id);
    setForm({ company: a.company, role: a.role, status: a.status, deadline: a.deadline ? a.deadline.slice(0, 10) : '', link: a.link || '', notes: a.notes || '' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const remove = async (id) => {
    if (!window.confirm('Delete this application?')) return;
    try { await api.remove(id); await load(); } catch (err) { setError(err.message); }
  };

  const changeStatus = async (id, status) => {
    try { await api.update(id, { status }); await load(); } catch (err) { setError(err.message); }
  };

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <header className="bg-gradient-to-br from-indigo-600 to-violet-600 px-4 pb-20 pt-10 text-white">
        <div className="mx-auto max-w-3xl">
          <h1 className="text-3xl font-bold">🎯 Internship Tracker</h1>
          <p className="mt-1 opacity-90">Never lose track of an application again. Follow each one from Applied to Offer.</p>
        </div>
      </header>

      <main className="mx-auto -mt-12 max-w-3xl px-4 pb-16">
        <section className="mb-5 grid grid-cols-3 gap-3 sm:grid-cols-6">
          {['Total', ...STATUSES].map((s) => (
            <div key={s} className={`rounded-xl border-t-4 bg-white p-3 text-center shadow-md ${BORDER[s]}`}>
              <b className="block text-2xl">{(s === 'Total' ? stats.total : stats[s]) ?? 0}</b>
              <span className="text-xs uppercase tracking-wide text-slate-500">{s}</span>
            </div>
          ))}
        </section>

        {(stats.overdue > 0 || stats.dueSoon > 0) && (
          <div className="mb-4 rounded-lg bg-amber-100 p-3 font-semibold text-amber-800">
            {stats.overdue > 0 && <span>⚠️ {stats.overdue} overdue</span>}
            {stats.overdue > 0 && stats.dueSoon > 0 && ' · '}
            {stats.dueSoon > 0 && <span>⏳ {stats.dueSoon} due within 7 days</span>}
          </div>
        )}

        {error && <div role="alert" className="mb-4 rounded-lg bg-rose-100 p-3 font-semibold text-rose-800">{error}</div>}

        <form onSubmit={submit} className="mb-4 grid gap-3 rounded-xl bg-white p-5 shadow sm:grid-cols-2">
          <h2 className="text-lg font-semibold sm:col-span-2">{editingId ? '✏️ Edit application' : '➕ Add application'}</h2>
          <input className={field} placeholder="Company *" value={form.company} onChange={set('company')} required />
          <input className={field} placeholder="Role *" value={form.role} onChange={set('role')} required />
          <select className={field} value={form.status} onChange={set('status')}>
            {STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
          <label className="text-sm text-slate-500">Deadline (optional)
            <input type="date" className={field} value={form.deadline} onChange={set('deadline')} />
          </label>
          <input className={field} placeholder="Job link (optional)" value={form.link} onChange={set('link')} />
          <textarea className={`${field} sm:col-span-2`} rows={2} placeholder="Notes (optional)" value={form.notes} onChange={set('notes')} />
          <div className="flex gap-3 sm:col-span-2">
            <button type="submit" className={`${btn} bg-indigo-600 text-white hover:bg-indigo-700`}>{editingId ? 'Save changes' : 'Add'}</button>
            {editingId && (
              <button type="button" className={`${btn} bg-indigo-50 text-indigo-700`} onClick={() => { setEditingId(null); setForm(empty); }}>Cancel</button>
            )}
          </div>
        </form>

        <div className="my-5 flex flex-col gap-3 sm:flex-row">
          <input className={field} placeholder="Search company or role" value={query} onChange={(e) => setQuery(e.target.value)} />
          <select className={`${field} sm:w-48`} value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="">Newest first</option>
            <option value="deadline">Nearest deadline</option>
          </select>
          <select className={`${field} sm:w-48`} value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="">All statuses</option>
            {STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>

        {loading ? <p>Loading…</p> : items.length === 0 ? (
          <p className="p-8 text-center text-slate-500">📭 No applications yet. Add your first one above.</p>
        ) : (
          <ul className="space-y-3">
            {items.map((a) => (
              <li key={a._id} className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-white p-5 shadow">
                <div>
                  <span className={`mb-1 inline-block rounded-full px-3 py-0.5 text-xs font-bold ${BADGE[a.status]}`}>{a.status}</span>
                  <h3 className="text-lg font-semibold">{a.company}</h3>
                  <p className="text-slate-500">{a.role}</p>
                  {deadlineInfo(a) && <p className={`text-sm ${deadlineInfo(a).cls}`}>{deadlineInfo(a).text}</p>}
                  {a.notes && <small className="block text-slate-500">{a.notes}</small>}
                  {a.link && (
                    <a className="text-sm font-semibold text-indigo-600" href={a.link.startsWith('http') ? a.link : `https://${a.link}`} target="_blank" rel="noreferrer">Job link</a>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select className={`${field} w-auto`} value={a.status} onChange={(e) => changeStatus(a._id, e.target.value)}>
                    {STATUSES.map((s) => <option key={s}>{s}</option>)}
                  </select>
                  <button className={`${btn} bg-indigo-50 text-indigo-700`} onClick={() => edit(a)}>Edit</button>
                  <button className={`${btn} bg-rose-50 text-rose-600`} onClick={() => remove(a._id)}>Delete</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}
