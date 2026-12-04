/* FIT-OS Cali tab loader.
   Shared rules live in cali-core.js (also used by coach.html); the FIT-OS screen lives in cali-ui.js.
   Both run inside one private scope here, so their names never clash with FIT-OS globals. */
(async () => {
  try {
    const get = f => fetch(f + '?v=' + Date.now(), { cache: 'no-store' }).then(r => { if (!r.ok) throw new Error(f + ' ' + r.status); return r.text(); });
    const [core, ui] = await Promise.all([get('cali-core.js'), get('cali-ui.js')]);
    new Function("'use strict';\nconst beep = () => {}, say = () => {}, modal = () => {}; const DEFAULT_T = {};\n" + core + '\n;\n' + ui + '\n//# sourceURL=cali-bundle.js')();
  } catch (e) { console.error('Cali failed to load', e); }
})();
