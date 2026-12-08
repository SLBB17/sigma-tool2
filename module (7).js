/* Module « Texte » — voir MODULES.md pour écrire le tien. */
Sigma.register({
  id: 'texte',
  mount(api) {
    const {el,$}=api;
    api.css(`
textarea{min-height:150px;resize:vertical;font-family:inherit}
.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;margin-top:14px}
.stat{background:var(--bg);border-radius:14px;padding:12px}
.stat b{display:block;font-size:1.6rem;line-height:1.2}
.stat span{color:var(--mute);font-size:.9rem}
    `);
    el.innerHTML = `
  <h2>Compteur de texte</h2>
  <p class="hint">Colle ou écris ton texte, les chiffres se mettent à jour seuls.</p>
  <textarea id="txIn" aria-label="Texte à analyser" placeholder="Écris ici…"></textarea>
  <div class="stats">
    <div class="stat"><b id="sW">0</b><span>mots</span></div>
    <div class="stat"><b id="sC">0</b><span>caractères</span></div>
    <div class="stat"><b id="sN">0</b><span>sans les espaces</span></div>
    <div class="stat"><b id="sS">0</b><span>phrases</span></div>
    <div class="stat"><b id="sP">0</b><span>paragraphes</span></div>
    <div class="stat"><b id="sR">0 s</b><span>de lecture</span></div>
  </div>
    `;
    $('txIn').oninput=()=>{
      const t=$('txIn').value,w=(t.trim().match(/\S+/g)||[]).length;
      $('sW').textContent=w;
      $('sC').textContent=[...t].length;
      $('sN').textContent=[...t.replace(/\s/g,'')].length;
      $('sS').textContent=(t.match(/[^.!?…]+[.!?…]+|[^.!?…]+$/g)||[]).filter(s=>s.trim()).length;
      $('sP').textContent=t.split(/\n\s*\n|\n/).filter(p=>p.trim()).length;
      const s=Math.round(w/230*60);
      $('sR').textContent=s<60?s+' s':Math.round(s/60)+' min';
    };
  }
});
