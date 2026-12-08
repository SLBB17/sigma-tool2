/* Module « Calculatrice » — voir MODULES.md pour écrire le tien. */
Sigma.register({
  id: 'calc',
  mount(api) {
    const {el,$}=api;
    api.css(`
.screen{background:var(--bg);border-radius:14px;padding:12px 16px;text-align:right;margin-bottom:12px;min-height:84px}
.screen small{display:block;color:var(--mute);min-height:1.5em;overflow-wrap:anywhere}
.screen b{font-size:2rem;overflow-wrap:anywhere}
.keys{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
.keys button{border:1px solid var(--line);background:var(--card);border-radius:14px;padding:16px 0;font-size:1.2rem;font-weight:600}
.keys .op{background:var(--bg);color:var(--acc)}
.keys .eq{background:var(--acc);color:var(--onacc);border-color:var(--acc)}
    `);
    el.innerHTML = `
  <h2>Calculatrice</h2>
  <p class="hint">Clavier accepté : chiffres, + − × ÷, Entrée pour calculer.</p>
  <div class="screen"><small id="cExp"></small><b id="cRes">0</b></div>
  <div class="keys" id="keys"></div>
    `;
    let ex='',done=false;
    const KEYS=[['C','op'],['(','op'],[')','op'],['÷','op'],['7'],['8'],['9'],['×','op'],['4'],['5'],['6'],['−','op'],['1'],['2'],['3'],['+','op'],['⌫','op'],['0'],['.'],['=','eq']];
    KEYS.forEach(([k,c])=>{const b=document.createElement('button');b.textContent=k;if(c)b.className=c;b.onclick=()=>press(k);$('keys').appendChild(b)});
    function fmt(n){return Number.isFinite(n)?String(+n.toPrecision(12)):'Erreur'}
    function evalExp(s){
      const e=s.replace(/×/g,'*').replace(/÷/g,'/').replace(/−/g,'-');
      if(!/^[0-9+\-*/.()\s]+$/.test(e))return NaN;
      try{return Function('"use strict";return ('+e+')')()}catch(_){return NaN}
    }
    function press(k){
      if(k==='C'){ex='';done=false;$('cExp').textContent='';$('cRes').textContent='0';return}
      if(k==='⌫'){ex=ex.slice(0,-1)}
      else if(k==='='){
        if(!ex)return;
        const r=evalExp(ex);$('cExp').textContent=ex+' =';$('cRes').textContent=fmt(r);
        ex=Number.isFinite(r)?String(+r.toPrecision(12)):'';done=true;return;
      }else{
        if(done&&/[0-9.(]/.test(k))ex='';
        done=false;
        if(/[+−×÷]/.test(k)&&/[+−×÷]$/.test(ex))ex=ex.slice(0,-1);
        ex+=k;
      }
      $('cExp').textContent=ex;
      const r=ex?evalExp(ex.replace(/[+−×÷.(]+$/,'')):0;
      $('cRes').textContent=ex&&Number.isFinite(r)?fmt(r):(ex?$('cRes').textContent:'0');
    }
    document.addEventListener('keydown',e=>{
      if(!el.classList.contains('on')||e.target.matches('input,textarea'))return;
      const m={'*':'×','/':'÷','-':'−',Enter:'=','=':'=',Backspace:'⌫',Escape:'C'};
      const k=m[e.key]||e.key;
      if(/^[0-9.+()]$/.test(k)||['×','÷','−','=','⌫','C'].includes(k)){e.preventDefault();press(k)}
    });
  }
});
