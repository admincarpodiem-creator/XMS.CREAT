// Lecture et écriture des fichiers du site sur GitHub (API Contents/Commits). Le jeton reste côté serveur.
const REPO = 'admincarpodiem-creator/XMS.CREAT';
const BRANCH = 'main';

export function makeGitHub({ fetch: f = fetch, token }) {
  const api = `https://api.github.com/repos/${REPO}`;
  const headers = { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'User-Agent': 'xms-creat-admin', 'X-GitHub-Api-Version': '2022-11-28' };
  const enc = (p) => p.split('/').map(encodeURIComponent).join('/');
  const fail = (what, r) => Object.assign(new Error(`github ${what} ${r.status}`), { code: 'github', status: r.status });

  async function get(path, ref) {
    const r = await f(`${api}/contents/${enc(path)}?ref=${encodeURIComponent(ref)}`, { headers });
    if (!r.ok) throw fail('lecture', r);
    const b = await r.json();
    return { content: Buffer.from(b.content, 'base64').toString('utf8'), sha: b.sha };
  }

  return {
    read: (path) => get(path, BRANCH),
    readAt: async (path, commit) => (await get(path, commit)).content,
    async write(path, content, sha, message) {
      const r = await f(`${api}/contents/${enc(path)}`, { method: 'PUT', headers: { ...headers, 'Content-Type': 'application/json' }, body: JSON.stringify({ message, content: Buffer.from(content, 'utf8').toString('base64'), sha, branch: BRANCH }) });
      if (r.status === 409 || r.status === 422) throw Object.assign(new Error('conflit'), { code: 'conflict' });
      if (!r.ok) throw fail('écriture', r);
      const b = await r.json();
      return { sha: b.content?.sha };
    },
    async history(path) {
      const r = await f(`${api}/commits?path=${encodeURIComponent(path)}&sha=${BRANCH}&per_page=20`, { headers });
      if (!r.ok) throw fail('historique', r);
      return (await r.json()).map((c) => ({ sha: c.sha, date: c.commit?.committer?.date, message: c.commit?.message }));
    }
  };
}
