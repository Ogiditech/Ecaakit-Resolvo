// GET  /api/articles?q=&category=        — searchable knowledge base
// POST /api/articles { id, vote: 'yes'|'no' } or { id, view: true }
import { getSql } from '../lib/db.js';
import { route, body, HttpError, CATEGORIES, isUuid } from '../lib/http.js';
import { requireAgent } from '../lib/auth.js';

export default route({
  GET: async (req) => {
    await requireAgent(req);
    const category = req.query.category && req.query.category !== 'All' ? req.query.category : null;
    if (category && !CATEGORIES.includes(category)) throw new HttpError(400, 'Unknown category.', 'invalid_input');
    const q = String(req.query.q || '').trim().slice(0, 80);
    const like = q ? `%${q.replace(/[%_\\]/g, (m) => `\\${m}`)}%` : null;

    const rows = await getSql()`
      SELECT id, title, category, body, views, helpful_yes, helpful_no FROM articles
      WHERE (${category}::text IS NULL OR category = ${category})
        AND (${like}::text IS NULL OR title ILIKE ${like} OR body ILIKE ${like})
      ORDER BY views DESC`;

    return {
      articles: rows.map((a) => {
        const votes = a.helpful_yes + a.helpful_no;
        return {
          id: a.id,
          title: a.title,
          category: a.category,
          body: a.body,
          excerpt: a.body.split('\n')[0].slice(0, 160),
          minutes: Math.max(1, Math.round(a.body.split(/\s+/).length / 120)),
          views: a.views,
          helpfulPct: votes ? Math.round((a.helpful_yes / votes) * 100) : null,
        };
      }),
    };
  },

  POST: async (req) => {
    await requireAgent(req);
    const b = body(req);
    if (!isUuid(b.id)) throw new HttpError(400, 'Unknown article.', 'invalid_input');
    const sql = getSql();
    let rows;
    if (b.view) rows = await sql`UPDATE articles SET views = views + 1 WHERE id = ${b.id} RETURNING id`;
    else if (b.vote === 'yes') rows = await sql`UPDATE articles SET helpful_yes = helpful_yes + 1 WHERE id = ${b.id} RETURNING id`;
    else if (b.vote === 'no') rows = await sql`UPDATE articles SET helpful_no = helpful_no + 1 WHERE id = ${b.id} RETURNING id`;
    else throw new HttpError(400, 'Send vote "yes"/"no" or view: true.', 'invalid_input');
    if (!rows.length) throw new HttpError(404, 'Article not found.', 'not_found');
    return { ok: true };
  },
});
