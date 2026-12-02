import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Search, Eye, ThumbsUp, ThumbsDown, Clock, BookOpen, X, ChevronDown } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import { CardSkeleton } from '../components/Skeleton';
import { categoryIcons } from '../components/Badges';
import { useApp } from '../context/AppContext';
import { useApi } from '../lib/useApi';
import { api, qs } from '../lib/api';
import { compact } from '../utils/format';

const CATEGORIES = ['Cards', 'Transfers', 'Loans', 'Fraud', 'Account', 'Online Banking'];

// Remember votes per browser so an agent can't vote twice on the same article.
const readVotes = () => {
  try {
    return JSON.parse(localStorage.getItem('resolvo-kb-votes') || '{}');
  } catch {
    return {};
  }
};

export default function KnowledgeBase() {
  const { toast } = useApp();
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  const [category, setCategory] = useState('All');
  const [votes, setVotes] = useState(readVotes);
  const [openId, setOpenId] = useState(null);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(query.trim()), 300);
    return () => clearTimeout(t);
  }, [query]);

  const { data, error, retry, setData } = useApi(`/articles${qs({ q: debounced, category })}`);
  const articles = data?.articles ?? [];
  const grouped = CATEGORIES.map((c) => ({ c, items: articles.filter((a) => a.category === c) })).filter((g) => g.items.length);

  const vote = async (id, v) => {
    setVotes((s) => {
      const next = { ...s, [id]: v };
      try {
        localStorage.setItem('resolvo-kb-votes', JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
    try {
      await api('/articles', { method: 'POST', body: { id, vote: v === 'up' ? 'yes' : 'no' } });
      toast(v === 'up' ? 'Thanks! Glad it helped.' : "Thanks for the feedback — we'll improve this article.", 'info');
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  const toggleOpen = (a) => {
    const opening = openId !== a.id;
    setOpenId(opening ? a.id : null);
    if (opening) {
      setData((d) => ({ ...d, articles: d.articles.map((x) => (x.id === a.id ? { ...x, views: x.views + 1 } : x)) }));
      api('/articles', { method: 'POST', body: { id: a.id, view: true } }).catch(() => {});
    }
  };

  let body;
  if (error && !data) body = <ErrorState error={error} onRetry={retry} />;
  else if (!data)
    body = (
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <CardSkeleton key={i} className="h-48" lines={3} />
        ))}
      </div>
    );
  else if (grouped.length === 0)
    body = <EmptyState icon={BookOpen} title="No articles found" text={`Nothing matches "${query}" yet. Try a broader term or another category.`} />;
  else
    body = (
      <div className="space-y-8">
        <AnimatePresence>
          {grouped.map(({ c, items }) => {
            const Icon = categoryIcons[c];
            return (
              <motion.section key={c} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <h2 className="mb-3 flex items-center gap-2 font-bold">
                  <span className={`rounded-lg p-1.5 ${c === 'Fraud' ? 'bg-rose-500/15 text-rose-400' : 'bg-violet-500/15 text-violet-400'}`}>
                    <Icon size={16} />
                  </span>
                  {c}
                  <span className="text-xs font-normal text-muted">{items.length}</span>
                </h2>
                <div className="grid items-start gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {items.map((a, i) => (
                    <motion.article
                      key={a.id}
                      layout
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.05 }}
                      whileHover={{ y: -4 }}
                      className="glass flex flex-col p-5 transition-shadow hover:shadow-glow"
                    >
                      <button onClick={() => toggleOpen(a)} className="text-left" aria-expanded={openId === a.id}>
                        <h3 className="flex items-start gap-2 font-bold leading-snug">
                          <span className="flex-1">{a.title}</span>
                          <ChevronDown size={16} className={`mt-0.5 shrink-0 text-muted transition-transform ${openId === a.id ? 'rotate-180' : ''}`} />
                        </h3>
                        {openId === a.id ? (
                          <div className="mt-2 space-y-2 text-sm text-muted">
                            {a.body.split('\n').filter(Boolean).map((p, n) => (
                              <p key={n}>{p}</p>
                            ))}
                          </div>
                        ) : (
                          <p className="mt-2 line-clamp-3 text-sm text-muted">{a.excerpt}</p>
                        )}
                      </button>
                      <div className="mt-4 flex items-center gap-4 text-xs text-muted">
                        <span className="flex items-center gap-1"><Eye size={13} /> {compact(a.views)}</span>
                        <span className="flex items-center gap-1"><Clock size={13} /> {a.minutes} min</span>
                        {a.helpfulPct !== null && <span className="ml-auto font-semibold text-emerald-400">{a.helpfulPct}% helpful</span>}
                      </div>
                      <div className="mt-4 flex items-center gap-2 border-t border-line/10 pt-3">
                        <span className="flex-1 text-xs text-muted">{votes[a.id] ? 'Thanks for voting!' : 'Was this helpful?'}</span>
                        {['up', 'down'].map((v) => {
                          const VoteIcon = v === 'up' ? ThumbsUp : ThumbsDown;
                          const active = votes[a.id] === v;
                          return (
                            <motion.button
                              key={v}
                              whileTap={{ scale: 0.8 }}
                              onClick={() => vote(a.id, v)}
                              disabled={!!votes[a.id]}
                              className={`rounded-lg p-2 transition ${
                                active ? (v === 'up' ? 'bg-emerald-500/15 text-emerald-400' : 'bg-rose-500/15 text-rose-400') : 'text-muted hover:bg-line/10 hover:text-ink disabled:opacity-40'
                              }`}
                              aria-label={v === 'up' ? 'Helpful' : 'Not helpful'}
                            >
                              <VoteIcon size={15} />
                            </motion.button>
                          );
                        })}
                      </div>
                    </motion.article>
                  ))}
                </div>
              </motion.section>
            );
          })}
        </AnimatePresence>
      </div>
    );

  return (
    <>
      <PageHeader eyebrow="Knowledge base" title="Answers at your fingertips" subtitle={data ? `${articles.length} verified playbooks${category !== 'All' || debounced ? ' match' : ' for every banking scenario'}` : 'Loading playbooks…'} />

      <div className="glass relative mb-6 overflow-hidden p-5 md:p-8">
        <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-violet-500/25 blur-3xl" />
        <div className="relative">
          <div className="relative max-w-2xl">
            <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder='Try "lost card", "phishing" or "transfer"'
              className="input !py-3.5 !pl-11 text-base"
              aria-label="Search articles"
            />
            {query && (
              <button onClick={() => setQuery('')} className="absolute right-4 top-1/2 -translate-y-1/2 text-muted" aria-label="Clear">
                <X size={16} />
              </button>
            )}
          </div>
          <div className="no-scrollbar -mx-5 mt-4 flex gap-2 overflow-x-auto px-5 md:mx-0 md:flex-wrap md:px-0">
            <button onClick={() => setCategory('All')} className={`chip ${category === 'All' ? 'chip-active' : ''}`}>All topics</button>
            {CATEGORIES.map((c) => {
              const Icon = categoryIcons[c];
              return (
                <button key={c} onClick={() => setCategory(c)} className={`chip ${category === c ? 'chip-active' : ''}`}>
                  <Icon size={13} /> {c}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {body}
    </>
  );
}
