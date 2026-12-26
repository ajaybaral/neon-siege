// Draws the "beat my score" picture and hands it to the phone's share menu.
import { ads } from './ads.js';
const LINK = 'https://play.google.com/store/apps/details?id=com.baraltech.neonsiege';
export function drawCard(gl, r) {
  const S = 1080, c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = S; const w = gl.width, h = gl.height, m = Math.min(w, h), k = S / m;
  g.fillStyle = '#07060d'; g.fillRect(0, 0, S, S); g.drawImage(gl, (w - m) / 2, (h - m) / 2, m, m, 0, 0, m * k, m * k);
  const f = g.createLinearGradient(0, 0, 0, S); f.addColorStop(0, '#07060de6'); f.addColorStop(.38, '#07060d8c'); f.addColorStop(1, '#07060df0'); g.fillStyle = f; g.fillRect(0, 0, S, S);
  const t = (s, x, y, size, col, font = 'Tektur', wt = 800, max = S - 140) => { g.font = `${wt} ${size}px ${font}, sans-serif`; while (g.measureText(s).width > max && size > 20) g.font = `${wt} ${size -= 4}px ${font}, sans-serif`; g.fillStyle = col; g.fillText(s, x, y); };
  g.textBaseline = 'alphabetic'; t('NEON', 70, 170, 120, '#f4efe6'); t('SIEGE', 70, 275, 120, '#e4ff3a'); t('My score', 70, 560, 50, '#b9b2c4', 'Barlow', 700); t(r.score.toLocaleString('en-US'), 64, 725, 190, '#e4ff3a');
  t(`Sector ${r.sector}, wave ${r.wave}   ${r.kills} robots destroyed   Rank ${r.rank}`, 70, 800, 40, '#f4efe6', 'Barlow', 700); g.fillStyle = '#e4ff3a'; g.beginPath(); g.moveTo(70, 880); g.lineTo(980, 880); g.lineTo(1010, 910); g.lineTo(1010, 1000); g.lineTo(100, 1000); g.lineTo(70, 970); g.fill(); g.textAlign = 'center'; t('CAN YOU BEAT ME?', 540, 965, 62, '#0c0a14'); return c;
}
// Resolves to 'shared', 'closed', or the picture's address when this browser has no share menu
export async function share(gl, r) {
  const c = drawCard(gl, r), text = `I scored ${r.score.toLocaleString('en-US')} in Neon Siege. Can you beat me?`, page = (() => { try { return window.top === window && /^https:/.test(location.href) ? ' ' + location.origin + location.pathname : ''; } catch { return ''; } })();
  if (ads.sharePicture) { await ads.sharePicture({ data: c.toDataURL('image/jpeg', .9).split(',')[1], text: text + ' ' + LINK }); return 'shared'; }
  const b = await new Promise(q => c.toBlob(q, 'image/jpeg', .9)), file = new File([b], 'neon-siege-score.jpg', { type: 'image/jpeg' });
  try { if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], text: text + page }); return 'shared'; } } catch (e) { if (e.name === 'AbortError') return 'closed'; }
  return c.toDataURL('image/jpeg', .9);
}
