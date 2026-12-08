/* Module « Mots de passe » — voir MODULES.md pour écrire le tien. */
Sigma.register({
  id: 'mdp',
  mount(api) {
    const {el,$,copy,rnd}=api;
    const SETS={cLo:api.SETS.lower,cUp:api.SETS.upper,cNu:api.SETS.digits,cSy:api.SETS.symbols};
    api.css(`
.chk{display:inline-flex;align-items:center;gap:8px;margin:6px 16px 6px 0;font-weight:500}
.chk input{width:20px;height:20px;accent-color:var(--acc)}
.bar{height:8px;border-radius:8px;background:var(--line);overflow:hidden;margin-top:12px}
.bar i{display:block;height:100%;width:0;background:var(--hi);transition:width .25s}
    `);
    el.innerHTML = `
  <h2>Générateur de mots de passe</h2>
  <p class="hint">Créé dans ton navigateur : rien n'est envoyé ni enregistré.</p>
  <div class="out"><input id="pwOut" readonly aria-label="Mot de passe généré"><button class="btn" id="pwCopy">Copier</button></div>
  <div class="bar" aria-hidden="true"><i id="pwBar"></i></div>
  <p class="msg" id="pwMsg"></p>
  <label for="pwLen">Longueur : <span id="pwLenV">16</span></label>
  <input type="range" id="pwLen" min="6" max="64" value="16">
  <div>
    <label class="chk"><input type="checkbox" id="cLo" checked>minuscules</label>
    <label class="chk"><input type="checkbox" id="cUp" checked>MAJUSCULES</label>
    <label class="chk"><input type="checkbox" id="cNu" checked>chiffres</label>
    <label class="chk"><input type="checkbox" id="cSy" checked>symboles</label>
  </div>
  <p><button class="btn alt" id="pwGen">Générer un autre</button></p>
    `;
    function genPw(){
      const on=Object.keys(SETS).filter(k=>$(k).checked);
      if(!on.length){$('pwOut').value='';$('pwMsg').textContent='Coche au moins un type de caractères.';$('pwBar').style.width='0';return}
      const len=+$('pwLen').value,all=on.map(k=>SETS[k]).join('');
      let out=on.map(k=>SETS[k][rnd(SETS[k].length)]);
      while(out.length<len)out.push(all[rnd(all.length)]);
      for(let i=out.length-1;i>0;i--){const j=rnd(i+1);[out[i],out[j]]=[out[j],out[i]]}
      out=out.slice(0,len);
      $('pwOut').value=out.join('');
      const bits=len*Math.log2(all.length),lvl=bits<50?['Faible',25]:bits<80?['Moyen',55]:bits<110?['Solide',80]:['Très solide',100];
      $('pwBar').style.width=lvl[1]+'%';$('pwBar').style.background=lvl[1]>=80?'var(--ok)':'var(--hi)';
      $('pwMsg').textContent='Force : '+lvl[0]+' (~'+Math.round(bits)+' bits)';
    }
    $('pwLen').oninput=()=>{$('pwLenV').textContent=$('pwLen').value;genPw()};
    ['cLo','cUp','cNu','cSy'].forEach(k=>$(k).onchange=genPw);
    $('pwGen').onclick=genPw;
    $('pwCopy').onclick=()=>$('pwOut').value&&copy($('pwOut').value,$('pwCopy'));
    genPw();
  }
});
