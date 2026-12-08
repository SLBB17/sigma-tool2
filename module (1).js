/* Modèle de module. Copie ce dossier, renomme-le (sans « _ » au début), adapte-le. */
Sigma.register({
  id: 'mon-module',            // identique à l'id de module.json
  mount(api) {
    // api.el      : ton panneau (une <section>), vide au départ
    // api.$(id)   : retrouve un élément de ton panneau par son id
    // api.store   : mémoire privée à ton module (get / set / remove)
    // api.copy    : copie un texte (api.copy(texte, bouton))
    // api.rnd(n)  : entier aléatoire sûr de 0 à n-1
    // api.css(t)  : ajoute les styles de ton module
    // api.on('show' | 'hide', fn) : réagit à l'ouverture / la fermeture de l'onglet
    api.css(`.hello b{color:var(--acc)}`);
    api.el.innerHTML = `
      <h2>Mon module</h2>
      <p class="hint">Un compteur qui se souvient de sa valeur.</p>
      <p class="hello">Clics : <b id="n">0</b></p>
      <button class="btn" id="go">Cliquer</button>`;
    let n = api.store.get('n', 0);
    api.$('n').textContent = n;
    api.$('go').onclick = () => { n++; api.$('n').textContent = n; api.store.set('n', n); };
  }
});
