/* Exemple de module en un seul fichier.
   Pour l'essayer : ouvre « ⚙ Modules », puis dépose ce fichier dans « Ajouter un module ». */
Sigma.register({
  id: 'chrono',
  name: 'Chrono',
  icon: '⏱️',
  description: 'Chronomètre avec tours.',
  version: '1.0.0',
  order: 60,
  mount(api) {
    api.css(`.chrono-t{font-size:3rem;font-weight:700;text-align:center;font-variant-numeric:tabular-nums;margin:10px 0}.chrono-l{margin:12px 0 0;padding:0;list-style:none;font-family:ui-monospace,Menlo,Consolas,monospace}.chrono-l li{padding:6px 0;border-top:1px solid var(--line)}`);
    api.el.innerHTML = `
      <h2>Chronomètre</h2>
      <p class="hint">Démarre, note des tours, remets à zéro.</p>
      <div class="chrono-t" id="t">00:00.0</div>
      <div class="row" style="justify-content:center">
        <button class="btn" id="go">Démarrer</button>
        <button class="btn alt" id="lap" disabled>Tour</button>
        <button class="btn alt" id="rs">Zéro</button>
      </div>
      <ol class="chrono-l" id="ls"></ol>`;
    const $ = api.$;
    let base = 0, start = 0, timer = null, laps = 0;
    const fmt = ms => { const t = Math.floor(ms / 100), d = t % 10, s = Math.floor(t / 10) % 60, m = Math.floor(t / 600); return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0') + '.' + d; };
    const now = () => base + (timer ? Date.now() - start : 0);
    const draw = () => { $('t').textContent = fmt(now()); };
    $('go').onclick = () => {
      if (timer) { base += Date.now() - start; clearInterval(timer); timer = null; $('go').textContent = 'Reprendre'; $('lap').disabled = true; }
      else { start = Date.now(); timer = setInterval(draw, 100); $('go').textContent = 'Pause'; $('lap').disabled = false; }
      draw();
    };
    $('lap').onclick = () => { const li = document.createElement('li'); li.textContent = 'Tour ' + (++laps) + ' — ' + fmt(now()); $('ls').prepend(li); };
    $('rs').onclick = () => { clearInterval(timer); timer = null; base = 0; laps = 0; $('ls').textContent = ''; $('go').textContent = 'Démarrer'; $('lap').disabled = true; draw(); };
  }
});
