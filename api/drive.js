// Função serverless da Vercel: lê as pastas do Google Drive em tempo real.
const KEY = process.env.GOOGLE_API_KEY;
const ADS = '1DLd81MwTas4G1vS9QwuNKci_VB8Dk8PU';
const CATS = '1u8wSpB5pZgJgYbsZchtdlMs3VmrazVJd';
const FOOTER = {
  contato: '1DCYN0vdxpFytGUTFnYpWYX4qQ-Z_EFFq',
  termos: '1S7oWBAgyjVQvwf1NyL2Uk-6h3RGEIWMH',
  privacidade: '1VTEmSpOzzCcA5e4G7Squ-HRpQBXq3HaX'
};
async function list(id) {
  const q = encodeURIComponent(`'${id}' in parents and trashed=false`);
  const f = encodeURIComponent('files(id,name,mimeType,thumbnailLink,createdTime)');
  const r = await fetch(`https://www.googleapis.com/drive/v3/files?q=${q}&fields=${f}&pageSize=200&orderBy=createdTime desc&key=${KEY}`);
  if (!r.ok) throw new Error('Drive ' + r.status);
  return (await r.json()).files || [];
}
const item = f => ({
  id: f.id,
  name: f.name.replace(/\.[^.]+$/, ''),
  mime: f.mimeType,
  cover: `https://drive.google.com/thumbnail?id=${f.id}&sz=w600`
});
export default async function handler(req, res) {
  try {
    res.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=300');
    if (req.query.footer) return res.json((await list(FOOTER[req.query.footer])).map(item));
    const [ads, folders] = await Promise.all([list(ADS), list(CATS)]);
    const cats = await Promise.all(folders
      .filter(f => f.mimeType === 'application/vnd.google-apps.folder')
      .map(async f => ({ name: f.name, books: (await list(f.id)).filter(b => b.mimeType !== 'application/vnd.google-apps.folder').map(item) })));
    res.json({ ads: ads.map(item), cats });
  } catch (e) { res.status(500).json({ error: e.message }); }
}
