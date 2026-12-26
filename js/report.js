// "How was it?" after a run. The player sees exactly what is sent, and nothing leaves the game unless they press the button.
import { save, store } from './core.js';
import { ads } from './ads.js';
export const VERSION = '1.1';
// To collect answers by themselves in a Google Form: paste its /formResponse address and the entry number of a long-answer question.
// Left empty, the game copies the report instead, so the player can paste it into a comment.
export const FORM = { url: '', field: '' };
export const FEEL = { love: 'Love it', ok: 'It is okay', meh: 'Not for me' };
export const WISH = ['Too hard', 'Too easy', 'It lags', 'Controls feel off', 'Hard to understand', 'Gets boring', 'More weapons', 'More robots', 'Play with friends'];
const st = () => save.st ??= { f: 0, s: 0, j: 0, over: 0, again: 0, runs: [], left: '' };
let from = 0;
export function played(raw) { const s = st(); s.f++; s.s += raw; if (raw > .05) s.j++; }
export function ended(wave) { const s = st(); s.over++; s.runs.push([Math.round(s.s - from), wave]); if (s.runs.length > 6) s.runs.splice(1, 1); from = s.s; store(); }
export const again = () => { st().again++; };
export const began = () => { from = st().s; };
export const due = () => !ads.native && st().over > 0 && (!save.rep || st().over >= save.rep + 5);
export function text(feel, wish, note, gfx, touch) {
  const s = st(); let g = ''; try { const gl = gfx.r.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'); g = String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)).replace(/^ANGLE \(|\)$|Direct3D.*|OpenGL ES.*| vs_.*/g, '').replace(/[,\s]+$/, '').slice(0, 60); } catch { }
  return [`Neon Siege ${VERSION}`, FEEL[feel], wish.length ? 'Wants: ' + wish.join(', ').toLowerCase() : '', `${s.over} runs, ${Math.round(s.s / 60)} min, played again ${s.again} times`, `Runs (seconds:wave) ${s.runs.map(r => r.join(':')).join(' ')}`, `Rank from ${save.xp} points, ${save.wins || 0} wins`, `${s.s ? Math.round(s.f / s.s) : 0} fps, ${s.f ? (s.j / s.f * 100).toFixed(1) : 0}% slow frames, ${gfx.name} ${Math.round(gfx.res * 100)}%`, `${touch ? 'Touch' : 'Mouse'}, ${innerWidth}x${innerHeight}, ${g}`, note ? 'Note: ' + note.replace(/\s+/g, ' ').slice(0, 300) : ''].filter(Boolean).join(' | ');
}
export async function send(t, phone) {
  if (!FORM.url && phone && navigator.share) { try { await navigator.share({ text: t }); save.rep = st().over; store(); return 'sent'; } catch (e) { if (e.name === 'AbortError') return 'closed'; } } // a phone's own share menu, for WhatsApp and others
  save.rep = st().over; store();
  if (FORM.url) { try { await fetch(FORM.url, { method: 'POST', mode: 'no-cors', body: new URLSearchParams({ [FORM.field]: t }) }); return 'sent'; } catch { } }
  try { await navigator.clipboard.writeText(t); return 'copied'; } catch { }
  const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; document.body.append(a); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { } a.remove(); return ok ? 'copied' : 'show';
}
