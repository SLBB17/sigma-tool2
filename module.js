/* Module « Coffre » — voir MODULES.md pour écrire le tien. */
Sigma.register({
  id: 'coffre',
  mount(api) {
    const {el,$,copy,rnd,SETS}=api;
    api.css(`
.entry{border:1px solid var(--line);background:var(--bg);border-radius:14px;padding:12px 14px;margin-top:10px}
.entry h3{margin:0;font-size:1.05rem}
.entry a{color:var(--acc);overflow-wrap:anywhere;font-size:.95rem}
.entry .line{display:flex;align-items:center;gap:8px;margin-top:8px;flex-wrap:wrap}
.entry .line span{flex:1;min-width:120px;overflow-wrap:anywhere;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:.95rem}
.sm{border:1px solid var(--line);background:var(--card);border-radius:10px;padding:6px 12px;font-size:.9rem;font-weight:600}
.sm.del{color:#c0392b}
.add{display:grid;gap:8px;margin:14px 0;padding:14px;border:1px dashed var(--line);border-radius:14px}
.add .field{font-family:inherit}
    `);
    el.innerHTML = `
  <h2>Coffre de mots de passe</h2>
  <p class="hint">Chaque mot de passe est enregistré avec son lien. Tout est chiffré sur cet appareil par ton mot de passe maître, qui n'est jamais enregistré.</p>
  <div id="vLock">
    <label for="vMaster" id="vMasterL">Mot de passe maître</label>
    <input class="field" type="password" id="vMaster" autocomplete="off" style="font-family:inherit">
    <input class="field" type="password" id="vMaster2" autocomplete="off" placeholder="Confirme le mot de passe maître" style="font-family:inherit;margin-top:8px" hidden>
    <p class="msg" id="vMsg"></p>
    <p><button class="btn" id="vGo">Déverrouiller</button></p>
    <p class="hint">Si tu oublies le mot de passe maître, le coffre ne peut pas être récupéré.</p>
  </div>
  <div id="vMain" hidden>
    <div class="row">
      <input class="field" id="vSearch" placeholder="Rechercher un compte" aria-label="Rechercher" style="flex:1;min-width:150px;font-family:inherit">
      <button class="btn alt" id="vLockBtn">Verrouiller</button>
    </div>
    <div class="add">
      <b>Ajouter un mot de passe</b>
      <input class="field" id="vName" placeholder="Nom du compte (ex. Instagram)" aria-label="Nom du compte">
      <input class="field" id="vUrl" placeholder="Lien (ex. instagram.com)" aria-label="Lien" inputmode="url" autocapitalize="off">
      <input class="field" id="vUser" placeholder="Identifiant ou e-mail" aria-label="Identifiant" autocapitalize="off">
      <div class="out"><input class="field" id="vPw" placeholder="Mot de passe" aria-label="Mot de passe" autocomplete="off" autocapitalize="off"><button class="btn alt" id="vGen">Générer</button></div>
      <p class="msg" id="vAddMsg"></p>
      <div><button class="btn" id="vAdd">Enregistrer</button></div>
    </div>
    <div id="vList"></div>
    <div class="row" style="margin-top:16px">
      <button class="btn alt" id="vExp">Exporter une sauvegarde</button>
      <button class="btn alt" id="vImpB">Importer</button>
      <input type="file" id="vImp" accept="application/json,.json" hidden>
    </div>
    <p class="hint" style="margin-top:8px">Le coffre est gardé dans ce navigateur : vider les données du navigateur l'efface. Exporte une sauvegarde de temps en temps (elle reste chiffrée). Importer remplace le coffre actuel.</p>
  </div>
    `;
    const VK='sigma-vault';let vKey=null,vSalt=null,vData=[],vTimer=null;
    const enc=s=>new TextEncoder().encode(s);
    const b64=u=>{let s='';u.forEach(c=>s+=String.fromCharCode(c));return btoa(s)};
    const unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
    async function vDerive(p,salt){
      const km=await crypto.subtle.importKey('raw',enc(p),'PBKDF2',false,['deriveKey']);
      return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:250000,hash:'SHA-256'},km,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
    }
    function vStored(){try{return JSON.parse(localStorage.getItem(VK))}catch(e){return null}}
    async function vSave(){
      try{
        const iv=crypto.getRandomValues(new Uint8Array(12));
        const ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},vKey,enc(JSON.stringify(vData))));
        localStorage.setItem(VK,JSON.stringify({s:b64(vSalt),i:b64(iv),d:b64(ct)}));
        return true;
      }catch(e){return false}
    }
    function vInit(){
      const st=vStored();
      $('vMaster2').hidden=!!st;
      $('vGo').textContent=st?'Déverrouiller':'Créer le coffre';
      $('vMasterL').textContent=st?'Mot de passe maître':'Choisis un mot de passe maître (8 caractères minimum)';
    }
    function vLockNow(){
      vKey=null;vData=[];clearTimeout(vTimer);
      ['vMaster','vMaster2','vSearch','vName','vUrl','vUser','vPw'].forEach(i=>$(i).value='');
      $('vList').textContent='';$('vMain').hidden=true;$('vLock').hidden=false;$('vMsg').textContent='';vInit();
    }
    function vTick(){clearTimeout(vTimer);vTimer=setTimeout(()=>{if(vKey){vLockNow();$('vMsg').textContent='Coffre verrouillé après 5 minutes d\'inactivité.'}},300000)}
    el.addEventListener('input',()=>vKey&&vTick());
    el.addEventListener('click',()=>vKey&&vTick());
    $('vGo').onclick=async()=>{
      const msg=$('vMsg'),p=$('vMaster').value,st=vStored();
      if(!(window.crypto&&crypto.subtle)){msg.textContent='Ce navigateur ne permet pas le chiffrement ici. Ouvre le fichier dans un navigateur récent.';return}
      if(!st){
        if(p.length<8){msg.textContent='Choisis au moins 8 caractères.';return}
        if(p!==$('vMaster2').value){msg.textContent='Les deux mots de passe ne correspondent pas.';return}
        msg.textContent='Création…';
        vSalt=crypto.getRandomValues(new Uint8Array(16));vKey=await vDerive(p,vSalt);vData=[];
        if(!(await vSave())){vKey=null;msg.textContent='Impossible d\'enregistrer sur cet appareil (stockage bloqué).';return}
      }else{
        msg.textContent='Déverrouillage…';
        try{
          vSalt=unb64(st.s);const k=await vDerive(p,vSalt);
          const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(st.i)},k,unb64(st.d));
          vData=JSON.parse(new TextDecoder().decode(pt));vKey=k;
        }catch(e){msg.textContent='Mot de passe maître incorrect.';return}
      }
      $('vMaster').value=$('vMaster2').value='';msg.textContent='';
      $('vLock').hidden=true;$('vMain').hidden=false;vRender();vTick();
    };
    $('vMaster').addEventListener('keydown',e=>{if(e.key==='Enter')$('vGo').click()});
    $('vMaster2').addEventListener('keydown',e=>{if(e.key==='Enter')$('vGo').click()});
    $('vLockBtn').onclick=vLockNow;
    function mk(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e}
    function vRender(){
      const q=$('vSearch').value.trim().toLowerCase(),box=$('vList');box.textContent='';
      const list=vData.filter(x=>!q||(x.name+' '+x.url+' '+x.user).toLowerCase().includes(q));
      if(!list.length){box.appendChild(mk('p','hint',vData.length?'Aucun résultat.':'Ton coffre est vide. Ajoute un premier mot de passe ci-dessus.'));return}
      list.forEach(x=>{
        const c=mk('div','entry');
        c.appendChild(mk('h3',null,x.name));
        const a=mk('a',null,x.url);a.href=x.url;a.target='_blank';a.rel='noopener noreferrer';c.appendChild(a);
        if(x.user){
          const l=mk('div','line');l.appendChild(mk('span',null,x.user));
          const b=mk('button','sm','Copier');b.onclick=()=>copy(x.user,b);l.appendChild(b);c.appendChild(l);
        }
        const l=mk('div','line'),sp=mk('span',null,'••••••••••');l.appendChild(sp);
        const sh=mk('button','sm','Voir');
        sh.onclick=()=>{const hid=sp.textContent.startsWith('•');sp.textContent=hid?x.pw:'••••••••••';sh.textContent=hid?'Masquer':'Voir'};
        const cp=mk('button','sm','Copier');cp.onclick=()=>copy(x.pw,cp);
        const dl=mk('button','sm del','Supprimer');
        dl.onclick=async()=>{
          if(dl.dataset.ok!=='1'){dl.dataset.ok='1';dl.textContent='Confirmer ?';setTimeout(()=>{dl.dataset.ok='';dl.textContent='Supprimer'},3000);return}
          vData=vData.filter(y=>y.id!==x.id);await vSave();vRender();
        };
        l.append(sh,cp,dl);c.appendChild(l);box.appendChild(c);
      });
    }
    $('vSearch').oninput=vRender;
    $('vGen').onclick=()=>{
      const all=Object.values(SETS).join('');let o=Object.values(SETS).map(s=>s[rnd(s.length)]);
      while(o.length<18)o.push(all[rnd(all.length)]);
      for(let i=o.length-1;i>0;i--){const j=rnd(i+1);[o[i],o[j]]=[o[j],o[i]]}
      $('vPw').value=o.join('');
    };
    $('vAdd').onclick=async()=>{
      const m=$('vAddMsg'),name=$('vName').value.trim(),pw=$('vPw').value;let url=$('vUrl').value.trim();
      if(!name||!url||!pw){m.textContent='Renseigne le nom, le lien et le mot de passe.';return}
      if(!/^https?:\/\//i.test(url))url='https://'+url;
      try{new URL(url)}catch(e){m.textContent='Ce lien n\'est pas valide.';return}
      vData.unshift({id:Date.now()+'-'+rnd(1e6),name,url,user:$('vUser').value.trim(),pw});
      if(!(await vSave())){vData.shift();m.textContent='Impossible d\'enregistrer sur cet appareil.';return}
      ['vName','vUrl','vUser','vPw'].forEach(i=>$(i).value='');
      m.textContent='Enregistré.';setTimeout(()=>m.textContent='',2000);vRender();
    };
    $('vExp').onclick=()=>{
      const st=localStorage.getItem(VK);if(!st)return;
      const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([st],{type:'application/json'}));
      a.download='sigma-coffre.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
    };
    $('vImpB').onclick=()=>$('vImp').click();
    $('vImp').onchange=async()=>{
      const f=$('vImp').files[0];$('vImp').value='';if(!f)return;
      try{
        const o=JSON.parse(await f.text());
        if(!(o&&o.s&&o.i&&o.d))throw 0;
        localStorage.setItem(VK,JSON.stringify({s:o.s,i:o.i,d:o.d}));
        vLockNow();$('vMsg').textContent='Sauvegarde importée : saisis son mot de passe maître.';
      }catch(e){$('vAddMsg').textContent='Ce fichier n\'est pas une sauvegarde Sigma valide.'}
    };
    vInit();
  }
});
