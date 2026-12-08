/* Module « QR code » — voir MODULES.md pour écrire le tien. */
Sigma.register({
  id: 'qr',
  mount(api) {
    const {el,$}=api;
    api.css(`
.qrbox{display:grid;place-items:center;margin-top:16px}
canvas{max-width:100%;height:auto;image-rendering:pixelated;border-radius:8px;border:8px solid #fff}
    `);
    el.innerHTML = `
  <h2>Générateur de QR code</h2>
  <p class="hint">Lien, texte ou numéro (jusqu'à environ 270 caractères). Fonctionne hors ligne.</p>
  <label for="qrIn">Contenu du QR code</label>
  <input class="field" id="qrIn" value="https://" autocomplete="off" style="font-family:inherit">
  <p class="msg" id="qrMsg"></p>
  <div class="qrbox"><canvas id="qrCv" width="240" height="240"></canvas></div>
  <p class="row" style="justify-content:center"><button class="btn" id="qrDl">Télécharger en PNG</button></p>
    `;
    const ECC=[7,10,15,20,26,18,20,24,30,18],NB=[1,1,1,1,1,2,2,2,2,4];
    function rawCw(v){let r=(16*v+128)*v+64;if(v>=2){const n=Math.floor(v/7)+2;r-=(25*n-10)*n-55;if(v>=7)r-=36}return r>>3}
    function gmul(x,y){let z=0;for(let i=7;i>=0;i--){z=(z<<1)^((z>>7)*0x11d);z^=((y>>i)&1)*x}return z}
    function rs(data,n){
      let d=Array(n).fill(0);d[n-1]=1;let root=1;
      for(let i=0;i<n;i++){for(let j=0;j<n;j++){d[j]=gmul(d[j],root);if(j+1<n)d[j]^=d[j+1]}root=gmul(root,2)}
      const r=Array(n).fill(0);
      for(const b of data){const f=b^r.shift();r.push(0);d.forEach((c,i)=>r[i]^=gmul(c,f))}
      return r;
    }
    function makeQR(text){
      const bytes=[...new TextEncoder().encode(text)];
      let v=1;
      for(;v<=10;v++){if(4+(v<10?8:16)+bytes.length*8<=(rawCw(v)-ECC[v-1]*NB[v-1])*8)break}
      if(v>10)return null;
      const eccN=ECC[v-1],nb=NB[v-1],raw=rawCw(v),dcw=raw-eccN*nb;
      let bits=[];const put=(val,n)=>{for(let i=n-1;i>=0;i--)bits.push((val>>i)&1)};
      put(4,4);put(bytes.length,v<10?8:16);bytes.forEach(b=>put(b,8));
      put(0,Math.min(4,dcw*8-bits.length));
      while(bits.length%8)bits.push(0);
      for(let p=0xec;bits.length<dcw*8;p^=0xec^0x11)put(p,8);
      const cw=[];for(let i=0;i<bits.length;i+=8)cw.push(parseInt(bits.slice(i,i+8).join(''),2));
      const nShort=nb-raw%nb,shortLen=Math.floor(raw/nb),blocks=[];
      for(let i=0,k=0;i<nb;i++){
        const dat=cw.slice(k,k+shortLen-eccN+(i<nShort?0:1));k+=dat.length;
        const e=rs(dat,eccN);if(i<nShort)dat.push(0);blocks.push(dat.concat(e));
      }
      const all=[];
      for(let i=0;i<blocks[0].length;i++)blocks.forEach((b,j)=>{if(i!==shortLen-eccN||j>=nShort)all.push(b[i])});
      const size=v*4+17,m=Array.from({length:size},()=>Array(size).fill(false)),fn=Array.from({length:size},()=>Array(size).fill(false));
      const set=(x,y,d)=>{m[y][x]=!!d;fn[y][x]=true};
      for(let i=0;i<size;i++){set(6,i,i%2===0);set(i,6,i%2===0)}
      [[3,3],[size-4,3],[3,size-4]].forEach(([x,y])=>{
        for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){
          const xx=x+dx,yy=y+dy,dist=Math.max(Math.abs(dx),Math.abs(dy));
          if(xx>=0&&xx<size&&yy>=0&&yy<size)set(xx,yy,dist!==2&&dist!==4);
        }
      });
      if(v>1){
        const n=Math.floor(v/7)+2,step=Math.ceil((v*4+4)/(n*2-2))*2,pos=[6];
        for(let p=size-7;pos.length<n;p-=step)pos.splice(1,0,p);
        pos.forEach((cy,a)=>pos.forEach((cx,b)=>{
          if((a===0&&b===0)||(a===0&&b===n-1)||(a===n-1&&b===0))return;
          for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)set(cx+dx,cy+dy,Math.max(Math.abs(dx),Math.abs(dy))!==1);
        }));
      }
      const fmtBits=mask=>{
        const data=(1<<3)|mask;let r=data;
        for(let i=0;i<10;i++)r=(r<<1)^((r>>9)*0x537);
        const b=((data<<10)|r)^0x5412,g=i=>(b>>i)&1;
        for(let i=0;i<=5;i++)set(8,i,g(i));
        set(8,7,g(6));set(8,8,g(7));set(7,8,g(8));
        for(let i=9;i<15;i++)set(14-i,8,g(i));
        for(let i=0;i<8;i++)set(size-1-i,8,g(i));
        for(let i=8;i<15;i++)set(8,size-15+i,g(i));
        set(8,size-8,true);
      };
      fmtBits(0);
      if(v>=7){
        let r=v;for(let i=0;i<12;i++)r=(r<<1)^((r>>11)*0x1f25);
        const b=(v<<12)|r;
        for(let i=0;i<18;i++){const a=size-11+i%3,c=Math.floor(i/3),bit=(b>>i)&1;set(a,c,bit);set(c,a,bit)}
      }
      let i=0;const total=all.length*8;
      for(let right=size-1;right>=1;right-=2){
        if(right===6)right=5;
        for(let vert=0;vert<size;vert++)for(let j=0;j<2;j++){
          const x=right-j,y=((right+1)&2)===0?size-1-vert:vert;
          if(!fn[y][x]&&i<total){m[y][x]=((all[i>>3]>>(7-(i&7)))&1)===1;i++}
        }
      }
      const cond=[(x,y)=>(x+y)%2===0,(x,y)=>y%2===0,(x,y)=>x%3===0,(x,y)=>(x+y)%3===0,(x,y)=>(Math.floor(x/3)+Math.floor(y/2))%2===0,(x,y)=>x*y%2+x*y%3===0,(x,y)=>(x*y%2+x*y%3)%2===0,(x,y)=>((x+y)%2+x*y%3)%2===0];
      const mask=k=>{for(let y=0;y<size;y++)for(let x=0;x<size;x++)if(!fn[y][x]&&cond[k](x,y))m[y][x]=!m[y][x]};
      const penalty=()=>{
        let p=0;
        for(let a=0;a<size;a++)for(const row of [true,false]){
          let run=1;
          for(let b=1;b<size;b++){
            const cur=row?m[a][b]:m[b][a],prev=row?m[a][b-1]:m[b-1][a];
            if(cur===prev){run++;if(run===5)p+=3;else if(run>5)p++}else run=1;
          }
        }
        for(let y=0;y<size-1;y++)for(let x=0;x<size-1;x++)if(m[y][x]===m[y][x+1]&&m[y][x]===m[y+1][x]&&m[y][x]===m[y+1][x+1])p+=3;
        return p;
      };
      let best=0,bp=1e9;
      for(let k=0;k<8;k++){mask(k);fmtBits(k);const p=penalty();if(p<bp){bp=p;best=k}mask(k)}
      mask(best);fmtBits(best);
      return m;
    }
    function drawQR(){
      const t=$('qrIn').value,cv=$('qrCv'),ctx=cv.getContext('2d');
      if(!t.trim()){ctx.clearRect(0,0,cv.width,cv.height);$('qrMsg').textContent='Saisis un lien ou un texte.';return}
      const m=makeQR(t);
      if(!m){$('qrMsg').textContent='Texte trop long : raccourcis-le (environ 270 caractères maximum).';return}
      $('qrMsg').textContent='';
      const q=4,n=m.length+q*2,sc=Math.max(4,Math.floor(480/n));
      cv.width=cv.height=n*sc;
      ctx.fillStyle='#fff';ctx.fillRect(0,0,cv.width,cv.height);
      ctx.fillStyle='#000';
      m.forEach((r,y)=>r.forEach((d,x)=>{if(d)ctx.fillRect((x+q)*sc,(y+q)*sc,sc,sc)}));
      cv.style.width=Math.min(280,cv.width)+'px';
    }
    $('qrIn').oninput=drawQR;
    $('qrDl').onclick=()=>{
      if($('qrMsg').textContent)return;
      const a=document.createElement('a');a.href=$('qrCv').toDataURL('image/png');a.download='sigma-qr.png';a.click();
    };
    drawQR();
  }
});
