// Capa do link (og:image): devolve a arte do prêmio principal que está à venda agora no site oficial.
// Muda sozinha quando a campanha principal muda. Se algo falhar, usa o logo da marca.
const ORIGEM = 'https://www.100zinhodasorte.me/';
const RESERVA = 'https://incs-bucket.s3.amazonaws.com/20210308_60462ed7bfd0c.png';

const original = (u) => {
  if (!u) return null;
  const k = String(u).split('/').pop().split('?')[0];
  return /^\d{8}_[0-9a-f]+\.(jpe?g|png|webp)$/i.test(k) ? 'https://incs-bucket.s3.amazonaws.com/' + k : u;
};
const numero = (t) => {
  const m = String(t || '').match(/R\$\s?([\d.]+)(?:,\d{2})?/);
  return m ? Number(m[1].replace(/\./g, '')) : 0;
};

async function artePrincipal() {
  const r = await fetch(ORIGEM, { headers: { 'user-agent': 'Mozilla/5.0 (LP Cenzinho)', accept: 'text/html' } });
  if (!r.ok) throw new Error('origem ' + r.status);
  const html = await r.text();
  const m = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
  if (!m) throw new Error('dados não encontrados');
  const pp = (JSON.parse(m[1]).props || {}).pageProps || {};
  const lista = (pp.sorteios || [])
    .filter((s) => s && s.img && s.isActive !== false && !(s.status && (s.status.acabou || s.status.concluido)))
    .filter((s) => /adquira\s*j[aá]|corre\s*que|acabando/i.test((s.status && s.status.mensagem) || ''));
  if (!lista.length) throw new Error('sem campanhas');
  lista.sort((a, b) => numero(b.title) - numero(a.title));
  return original(lista[0].img);
}

module.exports = async (req, res) => {
  let url = RESERVA;
  try { url = await artePrincipal(); } catch (e) { /* usa a reserva */ }
  try {
    const img = await fetch(url);
    if (!img.ok) throw new Error('imagem ' + img.status);
    const buf = Buffer.from(await img.arrayBuffer());
    res.setHeader('Content-Type', img.headers.get('content-type') || 'image/jpeg');
    res.setHeader('Cache-Control', 's-maxage=600, stale-while-revalidate=3600');
    res.status(200).send(buf);
  } catch (e) {
    res.setHeader('Cache-Control', 'no-store');
    res.redirect(302, RESERVA);
  }
};
