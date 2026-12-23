'use strict';
/* Akun, poin, peringkat, riwayat. Data disimpan di localStorage browser ini. */
// Ganti dengan link akun sosmed kamu.
const SOSMED={Instagram:'https://instagram.com/',TikTok:'https://tiktok.com/',YouTube:'https://youtube.com/',WhatsApp:'https://wa.me/'};
const KEY='revaldi-db', SES='revaldi-user';
const BASE={easy:10,medium:25,hard:50}, LABEL={easy:'Easy',medium:'Medium',hard:'Hard',local:'Multiplayer'};
const TIERS=[[2000,'♚ Raja'],[1000,'♛ Menteri'],[600,'♜ Benteng'],[300,'♝ Gajah'],[100,'♞ Kuda'],[0,'♟ Pion']];
let db={}, me=null, recorded=false, assisted=false, board='total';
try{db=JSON.parse(localStorage.getItem(KEY))||{};me=localStorage.getItem(SES)||sessionStorage.getItem(SES);$('#remember').checked=!!localStorage.getItem(SES);}catch(e){}
if(!db[me]) me=null;
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(db));localStorage.removeItem(SES);sessionStorage.removeItem(SES);if(me)($('#remember').checked?localStorage:sessionStorage).setItem(SES,me);}catch(e){showToast('Penyimpanan browser tidak tersedia');}};
const tier=p=>TIERS.find(x=>p>=x[0])[1];
const clock=s=>s==null?'—':String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
async function hash(s){
  if(crypto.subtle){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');}
  let h=5381;for(const c of s)h=(h*33^c.charCodeAt(0))>>>0;return String(h);
}
const stats=u=>{const s={points:0,win:0,loss:0,draw:0};db[u].games.forEach(g=>{s.points+=g.points;s[g.result]++;});return s;};
const ranking=()=>Object.keys(db).map(u=>({u,...stats(u)})).sort((a,b)=>b.points-a.points||b.win-a.win);

async function auth(register){
  const u=$('#user').value.trim().toLowerCase(), p=$('#pass').value, err=m=>$('#authErr').textContent=m;
  if(!/^[a-z0-9_]{3,16}$/.test(u)) return err('Username 3–16 karakter: huruf, angka, atau _.');
  if(p.length<6) return err('Password minimal 6 karakter.');
  const h=await hash(u+':'+p), has=Object.hasOwn(db,u);
  if(register){ if(has) return err('Username sudah dipakai.'); db[u]={hash:h,games:[]}; }
  else if(!has||db[u].hash!==h) return err('Username atau password salah.');
  me=u; save(); $('#pass').value=''; err(''); $('#auth').classList.add('hidden'); startNewGame(); refresh(); showMenu();
}
function refresh(){ if(me) $('#profileBtn').textContent=me+' · '+tier(stats(me).points); }

window.onGameStart=()=>{recorded=false;assisted=false;};
window.onGameEnd=(result,agreed)=>{
  if(gameMode==='puzzle'||recorded||!me||!moves.length) return; recorded=true;
  const bot=gameMode==='computer', mode=bot?level:'local';
  const time=Math.floor((Date.now()-startedAt)/1000);
  const res=result==='1/2-1/2'?'draw':result==='1-0'?'win':'loss';
  const rival=bot?'Bot '+LABEL[level]:($('#rival').value.toLowerCase().replace(/[^a-z0-9_]/g,'')||'tamu');
  let points=0;
  if(bot&&!assisted&&!agreed){
    if(res==='win') points=BASE[level]+Math.round(BASE[level]*Math.max(0,1-time/600));
    if(res==='draw') points=Math.round(BASE[level]*.3);
  }
  const game={date:Date.now(),mode,opponent:rival,result:res,points,time,moves:moves.length};
  db[me].games.push(game);
  if(!bot&&rival!==me&&Object.hasOwn(db,rival)) db[rival].games.push({...game,opponent:me,result:{win:'loss',loss:'win',draw:'draw'}[res]});
  save(); refresh(); if(bot) showToast('+'+points+' poin');
};

const table=(head,rows,empty='Belum ada data. Mainkan satu pertandingan.')=>rows.length?'<table><tr>'+head.map(h=>'<th>'+h+'</th>').join('')+'</tr>'+rows.map(r=>'<tr>'+r.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')+'</table>':'<p class="empty">'+empty+'</p>';
function open(html){$('#sheetBody').innerHTML=html;
  document.querySelectorAll('#sheetBody td').forEach(td=>{if(td.textContent===me)td.parentElement.classList.add('me');});
  document.querySelectorAll('#sheetBody tr').forEach(tr=>{const c=tr.firstElementChild;if(tr.parentElement.querySelector('th')?.textContent==='#'&&'123'.includes(c.textContent)&&c.tagName==='TD')c.textContent=['🥇','🥈','🥉'][c.textContent-1];});
  $('#sheetBody').scrollTop=0;$('#sheet').classList.remove('hidden');}
function showProfile(){
  const s=stats(me), pos=ranking().findIndex(x=>x.u===me)+1, next=[...TIERS].reverse().find(x=>x[0]>s.points);
  const names={win:'Menang',loss:'Kalah',draw:'Remis'};
  open(`<div class="who">${av(me,'lg')}<div><h2>${me}</h2></div></div><p>${tier(s.points)}, peringkat #${pos} dari ${Object.keys(db).length}</p>
  <p>${next?next[0]-s.points+' poin lagi menuju '+next[1]:'Tingkat tertinggi tercapai'}</p>
  <div class="stat-row"><div><b>${s.points}</b>Poin</div><div><b>${s.win}</b>Menang</div><div><b>${s.loss}</b>Kalah</div><div><b>${s.draw}</b>Remis</div></div>
  <h3>Riwayat</h3>${table(['Tanggal','Lawan','Hasil','Poin','Waktu'],db[me].games.slice(-50).reverse().map(g=>[new Date(g.date).toLocaleDateString('id-ID'),g.opponent,names[g.result],g.points,clock(g.time)]))}
  <button class="action-btn" id="logout">Keluar</button>`);
  $('#logout').onclick=()=>{me=null;save();$('#sheet').classList.add('hidden');$('#auth').classList.remove('hidden');$('#menu').classList.add('hidden');startNewGame();};
}
function showBoard(){
  let rows;
  if(board==='total') rows=ranking().map((x,i)=>[i+1,x.u,tier(x.points),x.points,x.win+'/'+x.loss+'/'+x.draw]);
  else rows=Object.keys(db).map(u=>{const g=db[u].games.filter(x=>x.mode===board&&x.result==='win');return {u,n:g.length,p:db[u].games.filter(x=>x.mode===board).reduce((a,x)=>a+x.points,0),t:g.length?Math.min(...g.map(x=>x.time)):null};})
    .filter(x=>x.n).sort((a,b)=>b.p-a.p||a.t-b.t).map((x,i)=>[i+1,x.u,x.p,x.n,clock(x.t)]);
  open('<h2>Leaderboard</h2><div class="tabs">'+['total','easy','medium','hard'].map(k=>`<button class="subtle-btn${k===board?' on':''}" data-k="${k}">${LABEL[k]||'Total'}</button>`).join('')+'</div>'+
    table(board==='total'?['#','Pemain','Tingkat','Poin','M/K/R']:['#','Pemain','Poin','Menang','Tercepat'],rows));
  document.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{board=b.dataset.k;showBoard();});
}
$('#loginForm').addEventListener('submit',e=>{e.preventDefault();auth(e.submitter?.value==='register');});
$('#profileBtn').onclick=showProfile;
$('#boardBtn').onclick=showBoard;
$('#closeSheet').textContent='';$('#closeSheet').setAttribute('aria-label','Tutup');
$('#closeSheet').onclick=()=>$('#sheet').classList.add('hidden');
['#hintBtn','#undoBtn'].forEach(id=>$(id).addEventListener('click',()=>{assisted=true;}));
function showMenu(){
  const s=stats(me), pos=ranking().findIndex(x=>x.u===me)+1;
  $('#hello').textContent='Halo, '+me;
  $('#rankLine').textContent=tier(s.points)+', '+s.points+' poin, peringkat #'+pos;
  const nx=[...TIERS].reverse().find(x=>x[0]>s.points);
  $('#xp').value=nx?s.points/nx[0]*100:100;
  $('#tiles').innerHTML=[['Poin',s.points],['Menang',s.win],['Kalah',s.loss],['Remis',s.draw]].map(x=>`<div><b>${x[1]}</b>${x[0]}</div>`).join('');
  $('#resume').classList.toggle('hidden',!moves.length||gameFinished);
  $('#menu').classList.remove('hidden'); window.scrollTo(0,0); window.onMenu?.();
}
const closeMenu=()=>$('#menu').classList.add('hidden');
document.querySelectorAll('[data-play]').forEach(b=>b.onclick=()=>{$('#modeSelect').value=b.dataset.play;changeMode();closeMenu();});
$('#resume').onclick=closeMenu;
$('#menuBtn').onclick=showMenu;
$('#mBoard').onclick=showBoard;
$('#mProfile').onclick=showProfile;
function showPass(on){
  $('#pass').type=on?'text':'password';
  $('#eye').setAttribute('aria-pressed',on);
  $('#eye').setAttribute('aria-label',on?'Sembunyikan password':'Tampilkan password');
  $('#eye i').className='fa-solid '+(on?'fa-eye-slash':'fa-eye');
}
$('#eye').onclick=()=>showPass($('#pass').type==='password');
$('#loginForm').addEventListener('submit',()=>showPass(false));
document.querySelectorAll('.social').forEach(n=>n.innerHTML=Object.entries(SOSMED).map(([k,v])=>`<a class="${k.toLowerCase()}" href="${v}" target="_blank" rel="noopener"><i class="fa-brands fa-${k.toLowerCase()}" aria-hidden="true"></i><span>${k}</span></a>`).join(''));
if(me){$('#auth').classList.add('hidden');refresh();showMenu();}

// Efek: bidak melayang dan riak saat tombol ditekan.
['#auth','#menu'].forEach(id=>{
  const layer=document.createElement('div'); layer.className='floaters'; layer.setAttribute('aria-hidden','true');
  for(let n=0;n<16;n++){const p=document.createElement('span');p.textContent='♜♞♝♛♚♟'[n%6];
    p.style.cssText=`left:${n*6.3}%;font-size:${22+(n*13)%40}px;animation-duration:${11+(n*7)%12}s;animation-delay:-${(n*5)%17}s`;layer.append(p);}
  $(id).prepend(layer);
});
document.addEventListener('pointerdown',e=>{
  const b=e.target.closest('.overlay button'); if(!b) return;
  const r=b.getBoundingClientRect(), dot=document.createElement('span');
  dot.className='ripple'; dot.style.left=e.clientX-r.left+'px'; dot.style.top=e.clientY-r.top+'px';
  b.append(dot); setTimeout(()=>dot.remove(),600);
});

// Akun demo dan keluar
$('#demo').onclick=()=>{db.akun_demo=db.akun_demo||{hash:'',games:[]};me='akun_demo';save();$('#auth').classList.add('hidden');startNewGame();refresh();showMenu();};
$('#out').onclick=()=>{me=null;save();closeMenu();$('#auth').classList.remove('hidden');startNewGame();};

// Jam catur
let left={}, tick=Date.now();
const baseStart=window.onGameStart;
window.onGameStart=()=>{baseStart();const t=+$('#tc').value;left={1:t,'-1':t};};
setInterval(()=>{
  const now=Date.now(), d=(now-tick)/1000; tick=now;
  if(!+$('#tc').value||!left[1]||gameFinished||gameMode==='puzzle'||!moves.length||document.querySelector('.overlay:not(.hidden)')) return;
  const side=currentPosition().turn; left[side]=Math.max(0,left[side]-d);
  $('#turnText').textContent='Putih '+clock(Math.ceil(left[1]))+' | Hitam '+clock(Math.ceil(left[-1]));
  if(!left[side]){gameFinished=true;$('#modalTitle').textContent='Waktu habis';$('#modalText').textContent=(side===1?'Hitam':'Putih')+' menang.';$('#modal').classList.remove('hidden');window.onGameEnd(side===1?'0-1':'1-0');}
},250);

// Puzzle skakmat 1 langkah
const PUZZLES=["6k1/5ppp/8/8/8/8/8/R5K1", "r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR", "6k1/8/6K1/8/8/8/8/1Q6", "7k/5Q2/6K1/8/8/8/8/8", "3k4/8/3K4/8/8/8/8/7R", "6k1/5ppp/8/8/8/8/5PPP/4R1K1", "7k/6pp/8/8/8/8/8/R6K", "6rk/6pp/8/6N1/8/8/8/6K1", "4k3/8/4K3/8/8/8/8/R7", "8/8/8/8/8/2K5/2Q5/k7", "6k1/5ppp/8/8/8/8/5PPP/3Q2K1", "7k/R7/8/8/8/8/8/1R4K1", "3r2k1/5ppp/8/8/8/8/5PPP/3R2K1", "7k/5P2/6K1/8/8/8/8/8", "k7/8/1K6/8/8/8/8/7R", "r5k1/5ppp/8/8/8/8/5PPP/R5K1"];
const PZT=["Skakmat baris akhir", "Skakmat gembala", "Raja dan menteri", "Menteri didukung raja", "Raja dan benteng", "Benteng baris akhir", "Benteng terkunci", "Skakmat pengap", "Benteng dan raja", "Sudut papan", "Menteri baris akhir", "Dua benteng", "Tukar benteng", "Promosi pion", "Kunci di sudut", "Rebut benteng"];
let puzzle=0;
function loadPuzzle(n){ if(typeof n==='number')puzzle=n;
  startNewGame(); gameMode='puzzle'; $('#rival').hidden=true;
  const p=initialPosition(); p.board.fill('.'); p.castle=0;
  PUZZLES[puzzle].split('/').forEach((row,r)=>{let f=0;for(const c of row){if(c>'0'&&c<'9')f+=+c;else p.board[r*16+f++]=c;}});
  history=[{position:p}]; render(); closeMenu(); showToast('Puzzle '+(puzzle+1)+': Putih jalan, skakmat 1 langkah');
}
window.onMove=()=>{
  if(gameMode!=='puzzle') return;
  const p=currentPosition();
  if(inCheck(p)&&!legalMoves(p).length){
    db[me].solved=[...new Set([...(db[me].solved||[]),puzzle])];save();showToast('Benar, skakmat!');puzzle=(puzzle+1)%PUZZLES.length;
  }else{showToast('Belum tepat, coba lagi');setTimeout(()=>{if(gameMode==='puzzle')loadPuzzle();},900);}
};
$('#mPuzzle').onclick=loadPuzzle;
$('#modalNewBtn').addEventListener('click',()=>{if(gameMode==='puzzle')loadPuzzle();});

$('#mGuide').onclick=()=>open('<h2>Cara main</h2>'+table(['Bidak','Gerakan'],[['♔ Raja','1 petak ke segala arah'],['♕ Menteri','Lurus dan diagonal'],['♖ Benteng','Lurus'],['♗ Gajah','Diagonal'],['♘ Kuda','Bentuk L, bisa melompat'],['♙ Pion','Maju 1 (awal boleh 2), makan diagonal']])+'<p>Aturan khusus: rokade, en passant, dan promosi pion. Tujuannya skakmat raja lawan.</p>');
$('#mAward').onclick=()=>{
  const g=db[me].games, s=stats(me), won=m=>g.some(x=>x.mode===m&&x.result==='win');
  open('<h2>Penghargaan</h2>'+table(['Lencana','Status'],[['Kemenangan pertama',s.win>0],['Penakluk Easy',won('easy')],['Penakluk Medium',won('medium')],['Penakluk Hard',won('hard')],['10 pertandingan',g.length>=10],['Semua puzzle selesai',(db[me].solved||[]).length===PUZZLES.length]].map(x=>[x[0],x[1]?'🏅 Terbuka':'🔒 Terkunci'])));
};
$('#mSet').onclick=()=>{
  open('<h2>Pengaturan</h2>'+[['themeBtn','Ganti tema papan'],['soundBtn','Suara nyala/mati'],['languageBtn','Bahasa papan permainan']].map(x=>`<button class="action-btn" data-go="${x[0]}">${x[1]}</button>`).join(''));
  document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>$('#'+b.dataset.go).click());
};

// Akun, statistik, tema, teman, pesan, pengaturan, dukungan
const esc=t=>t.replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const on=(sel,fn)=>document.querySelectorAll(sel).forEach(b=>b.onclick=()=>fn(b));
const btn=(attr,t)=>`<button class="action-btn" ${attr}>${t}</button>`;
const THEMES={Hijau:['#c6f36a','#e9dfcc','#58796a'],Biru:['#6fd3e0','#dce6f0','#4f6f96'],Ungu:['#c4a5ff','#e8e0f4','#75609c'],Merah:['#ff8a80','#f3dfd8','#9b5650'],Kayu:['#e7bd75','#f0d9b5','#b58863']};
function applyTheme(){
  const t=THEMES[db[me]?.theme]; if(!t) { ['--accent','--light-square','--dark-square'].forEach(v=>document.body.style.removeProperty(v)); }
  else ['--accent','--light-square','--dark-square'].forEach((v,n)=>document.body.style.setProperty(v,t[n]));
  document.body.classList.toggle('calm',!!db[me]?.calm);
}
window.onMenu=()=>{
  applyTheme();
  const n=(db[me].inbox||[]).filter(m=>!m.read).length;
  $('#mMsg b').textContent='Pesan'+(n?' ('+n+')':'');
};

$('#mAccount').onclick=()=>{
  if(me==='akun_demo') return open('<h2>Akun demo</h2><p>Akun demo tidak memakai password. Keluar lalu Daftar untuk punya akun sendiri.</p>');
  open(`<h2>Akun: ${me}</h2><input id="oldPw" type="password" placeholder="Password lama"><input id="newPw" type="password" placeholder="Password baru (min. 6)">${btn('id="savePw"','Simpan password')}`);
  $('#savePw').onclick=async()=>{
    if(await hash(me+':'+$('#oldPw').value)!==db[me].hash) return showToast('Password lama salah');
    if($('#newPw').value.length<6) return showToast('Minimal 6 karakter');
    db[me].hash=await hash(me+':'+$('#newPw').value); save(); showToast('Password diganti'); $('#sheet').classList.add('hidden');
  };
};
$('#mStats').onclick=()=>{
  const g=db[me].games, s=stats(me);
  open(`<h2>Statistik</h2><p>${g.length} pertandingan, ${g.length?Math.round(s.win/g.length*100):0}% menang, total waktu ${clock(g.reduce((a,x)=>a+x.time,0))}</p>`+table(['Mode','Menang','Kalah','Remis'],Object.keys(LABEL).map(m=>[LABEL[m],...['win','loss','draw'].map(r=>g.filter(x=>x.mode===m&&x.result===r).length)])));
};
$('#mTheme').onclick=()=>{
  open('<h2>Tema warna</h2>'+Object.entries(THEMES).map(([k,v])=>`<button class="action-btn swatch" data-theme-name="${k}"><span style="background:linear-gradient(90deg,${v[1]} 33%,${v[2]} 33% 66%,${v[0]} 66%)"></span>${k}</button>`).join(''));
  on('[data-theme-name]',b=>{db[me].theme=b.dataset.themeName;save();applyTheme();showToast('Tema '+db[me].theme);});
};
function showFriends(){
  const f=db[me].friends||[];
  open(`<h2>Teman</h2><p>Hanya akun yang terdaftar di perangkat ini.</p><input id="fName" placeholder="Username teman">${btn('id="fAdd"','Tambah teman')}`+table(['Nama','Poin','Aksi'],f.map(u=>[u,stats(u).points,`<button class="subtle-btn" data-fight="${u}">Tantang</button> <button class="subtle-btn" data-chat="${u}">Pesan</button>`]),'Belum ada teman. Tambahkan username temanmu di atas.'));
  $('#fAdd').onclick=()=>{
    const u=$('#fName').value.trim().toLowerCase();
    if(u===me||!Object.hasOwn(db,u)) return showToast('Akun tidak ditemukan');
    db[me].friends=[...new Set([...f,u])]; save(); showFriends();
  };
  on('[data-fight]',b=>{$('#sheet').classList.add('hidden');$('#modeSelect').value='local';changeMode();$('#rival').value=b.dataset.fight;closeMenu();});
  on('[data-chat]',b=>showWrite(b.dataset.chat));
}
function showWrite(to){
  open(`<h2>Pesan ke ${to}</h2><input id="msgText" maxlength="200" placeholder="Tulis pesan">${btn('id="msgSend"','Kirim')}`);
  $('#msgSend').onclick=()=>{
    const text=$('#msgText').value.trim(); if(!text) return;
    (db[to].inbox=db[to].inbox||[]).push({from:me,text,date:Date.now()}); save(); showToast('Pesan terkirim'); $('#sheet').classList.add('hidden');
  };
}
$('#mFriends').onclick=showFriends;
$('#mMsg').onclick=()=>{
  const box=db[me].inbox||[];
  open('<h2>Pesan</h2><p>Pesan hanya antar akun di perangkat ini.</p>'+table(['Dari','Isi','Balas'],box.slice(-30).reverse().map(m=>[m.from,esc(m.text),`<button class="subtle-btn" data-chat="${m.from}">Balas</button>`]),'Belum ada pesan. Tambahkan teman lalu kirim pesan.')+btn('id="toFriends"','Pilih teman'));
  box.forEach(m=>m.read=true); save(); window.onMenu();
  on('[data-chat]',b=>showWrite(b.dataset.chat)); $('#toFriends').onclick=showFriends;
};
$('#mSet').onclick=()=>{
  open('<h2>Pengaturan</h2>'+btn('data-go="soundBtn"','Suara nyala/mati')+btn('data-go="languageBtn"','Bahasa papan')+btn('data-go="themeBtn"','Mode terang/gelap')+btn('id="calmBtn"','Animasi nyala/mati'));
  on('[data-go]',b=>$('#'+b.dataset.go).click());
  $('#calmBtn').onclick=()=>{db[me].calm=!db[me].calm;save();applyTheme();};
};
$('#mHelp').onclick=()=>open('<h2>Dukungan</h2><h3>Lupa password?</h3><p>Belum bisa dipulihkan. Daftar akun baru.</p><h3>Data hilang?</h3><p>Data tersimpan di browser ini dan hilang jika data situs dihapus.</p><p><a href="kebijakan.html">Kebijakan privasi dan syarat</a></p><h3>Hubungi kami</h3><nav class="social">'+Object.entries(SOSMED).map(([k,v])=>`<a class="${k.toLowerCase()}" href="${v}" target="_blank" rel="noopener"><i class="fa-brands fa-${k.toLowerCase()}" aria-hidden="true"></i><span>${k}</span></a>`).join('')+'</nav>');
if(me) showMenu();

// Panel premium di menu utama
const prevMenu=window.onMenu;
window.onMenu=()=>{
  prevMenu();
  const s=stats(me), nx=[...TIERS].reverse().find(x=>x[0]>s.points);
  $('#ladder').innerHTML='<h4>Jalur peringkat</h4><ol>'+[...TIERS].reverse().map(t=>`<li class="${s.points>=t[0]?'got':''}">${t[1].split(' ')[0]}\ufe0e<small>${t[1].split(' ')[1]}</small></li>`).join('')+'</ol><p>'+(nx?(nx[0]-s.points)+' poin lagi ke '+nx[1].split(' ')[1]:'Kamu sudah di puncak')+'</p>';
  $('#top3').innerHTML='<h4>Top 3 pemain</h4>'+ranking().slice(0,3).map((x,n)=>`<div class="line"><span>${['🥇','🥈','🥉'][n]} ${x.u}</span><b>${x.points}</b></div>`).join('');
  const g=db[me].games.slice(-3).reverse(), names={win:'Menang',loss:'Kalah',draw:'Remis'};
  $('#recent').innerHTML='<h4>Pertandingan terakhir</h4>'+(g.length?g.map(x=>`<div class="line"><span>${x.opponent}</span><b class="${x.result}">${names[x.result]}</b></div>`).join(''):'<p>Belum ada. Tekan Main cepat untuk memulai.</p>');
};
if(me) showMenu();

// Dock aksi cepat (HP dan tablet)
document.querySelectorAll('[data-proxy]').forEach(b=>b.onclick=()=>$('#'+b.dataset.proxy).click());

// Suara langkah lebih lengkap
playTone=()=>{};
let ac; function beep(f,t,d,type='sine',v=.07){
  if(!soundEnabled) return;
  try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();const o=ac.createOscillator(),g=ac.createGain(),s=ac.currentTime+t;
    o.type=type;o.frequency.value=f;g.gain.setValueAtTime(v,s);g.gain.exponentialRampToValueAtTime(.001,s+d);o.connect(g);g.connect(ac.destination);o.start(s);o.stop(s+d);}catch(e){}
}
function sfx(san){
  if(san.includes('#')) [523,659,784,1047].forEach((f,n)=>beep(f,n*.12,.3,'triangle'));
  else if(san.includes('+')){beep(880,0,.12,'square',.04);beep(660,.1,.2,'square',.04);}
  else if(san.includes('x')){beep(140,0,.16,'sawtooth',.09);beep(90,.03,.2,'square',.05);}
  else if(san.startsWith('O-O')){beep(500,0,.05);beep(420,.09,.06);}
  else beep(380,0,.07,'triangle',.09);
}
// Raja yang sedang skak
const prevRender=render;
render=function(){
  prevRender();
  const p=currentPosition(); if(!inCheck(p)||(legalMoves(p).length===0&&false)) return;
  const k=p.board.findIndex(c=>c===(p.turn===1?'K':'k'));
  document.querySelector('[data-square="'+k+'"]')?.classList.add('in-check');
};
// Simpan dan lanjutkan permainan
const prevMove=window.onMove;
window.onMove=()=>{
  prevMove();
  if(moves.length) sfx(moves[moves.length-1].san);
  if(me&&gameMode!=='puzzle'&&!gameFinished){db[me].saved={mode:gameMode,level,rival:$('#rival').value,moves:moves.map(m=>m.move)};save();}
};
const prevEnd=window.onGameEnd;
window.onGameEnd=(r,a)=>{prevEnd(r,a);if(me&&gameMode!=='puzzle'&&db[me].saved){delete db[me].saved;save();}};
const prevMenu2=window.onMenu;
window.onMenu=()=>{prevMenu2();const sv=db[me].saved;$('#resume').classList.toggle('hidden',!(sv&&(!moves.length||gameFinished))&&(!moves.length||gameFinished));
  $('#resume').textContent=(sv&&(!moves.length||gameFinished))?'Lanjutkan permainan tersimpan':'Lanjutkan';};
$('#resume').onclick=()=>{
  const sv=db[me].saved;
  if(sv&&(!moves.length||gameFinished)){
    $('#modeSelect').value=sv.mode==='local'?'local':sv.level; changeMode(); $('#rival').value=sv.rival||'';
    for(const mv of sv.moves){const pos=currentPosition(),san=formatMove(pos,mv),next=applyMove(pos,mv);history.push({position:next,move:mv,san});moves.push({san,move:mv,fenKey:positionKey(next)});lastMove=mv;}
    render(); setTimeout(computerTurn,300);
  }
  closeMenu();
};
// Cadangan data dan pasang aplikasi
let installEvt; window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvt=e;});
$('#mSet').onclick=()=>{
  const ic=n=>'<i class="fa-solid fa-'+n+'" aria-hidden="true"></i> ';
  open('<h2>Pengaturan</h2>'+btn('data-go="soundBtn"',ic('volume-high')+'Suara nyala/mati')+btn('data-go="languageBtn"',ic('language')+'Bahasa papan')+btn('data-go="themeBtn"',ic('circle-half-stroke')+'Mode terang/gelap')+btn('id="calmBtn"',ic('wind')+'Animasi nyala/mati')+'<h3>Data dan aplikasi</h3>'+btn('id="exp"',ic('download')+'Ekspor cadangan')+btn('id="imp"',ic('upload')+'Impor cadangan')+btn('id="inst"',ic('mobile-screen')+'Pasang di layar utama')+'<input type="file" id="impFile" accept="application/json" hidden>');
  on('[data-go]',b=>$('#'+b.dataset.go).click());
  $('#calmBtn').onclick=()=>{db[me].calm=!db[me].calm;save();applyTheme();};
  $('#exp').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(db)],{type:'application/json'}));a.download='revaldi-chess-cadangan.json';a.click();showToast('Cadangan diunduh');};
  $('#imp').onclick=()=>$('#impFile').click();
  $('#impFile').onchange=async e=>{
    try{
      const data=JSON.parse(await e.target.files[0].text()); let n=0;
      for(const [u,v] of Object.entries(data)) if(/^[a-z0-9_]{3,16}$/.test(u)&&typeof v?.hash==='string'&&Array.isArray(v.games)){db[u]=v;n++;}
      save();refresh();showToast(n+' akun dipulihkan');
    }catch(err){showToast('File cadangan tidak valid');}
  };
  $('#inst').onclick=()=>installEvt?installEvt.prompt():showToast('Buka menu browser, lalu Tambahkan ke layar utama');
};
if('serviceWorker' in navigator&&location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(()=>{});

// ===== Avatar dan profil awal =====
const AVS=[['♚\ufe0e','#f2d98d','#a9802f'],['♛\ufe0e','#8be3ef','#2f6f8a'],['♜\ufe0e','#d4bcff','#5a3fa0'],['♝\ufe0e','#ffa8a0','#a33a3a'],['♞\ufe0e','#d5f98a','#3d7a3d'],['♟\ufe0e','#ffc98a','#a8561a'],['🦁','#ffd27a','#b5651d'],['🐉','#8ef0b5','#1f7a4d']];
function av(u,cls=''){
  const d=db[u]?.avatar||'p:0', ph=db[u]?.photo;
  if(d==='img'&&typeof ph==='string'&&ph.startsWith('data:image/jpeg;base64,')) return `<span class="av ${cls}"><img src="${ph}" alt=""></span>`;
  const a=AVS[+d.slice(2)]||AVS[0];
  return `<span class="av ${cls}" style="background:linear-gradient(140deg,${a[1]},${a[2]})">${a[0]}</span>`;
}
let pick='p:0', photoTmp=null, firstSetup=false;
document.body.insertAdjacentHTML('beforeend',`<div class="overlay hidden" id="setup" style="z-index:35"><div class="panel sheet setup">
  <h2>Buat profilmu</h2><p>Pilih avatar atau unggah fotomu.</p>
  <div class="prev" id="prev"></div><div class="avgrid" id="avgrid"></div>
  <button class="action-btn" id="upBtn"><i class="fa-solid fa-image" aria-hidden="true"></i> Unggah gambar (maks. 2 MB)</button>
  <input type="file" id="upFile" accept="image/png,image/jpeg,image/webp" hidden>
  <button class="action-btn primary" id="svAv"><i class="fa-solid fa-check" aria-hidden="true"></i> Simpan dan lanjut</button>
  <button class="subtle-btn" id="skipAv">Lewati dulu</button></div></div>`);
function paintSetup(){
  $('#prev').innerHTML=pick==='img'&&photoTmp?`<span class="av xl"><img src="${photoTmp}" alt=""></span>`:(()=>{const a=AVS[+pick.slice(2)];return `<span class="av xl" style="background:linear-gradient(140deg,${a[1]},${a[2]})">${a[0]}</span>`;})();
  $('#avgrid').innerHTML=AVS.map((a,n)=>`<button type="button" class="${pick==='p:'+n?'on':''}" data-av="${n}" aria-label="Avatar ${n+1}"><span class="av" style="background:linear-gradient(140deg,${a[1]},${a[2]})">${a[0]}</span></button>`).join('');
  on('[data-av]',b=>{pick='p:'+b.dataset.av;paintSetup();});
}
function showSetup(first){
  firstSetup=first; pick=db[me].avatar||'p:0'; photoTmp=db[me].photo||null;
  if(pick==='img'&&!photoTmp) pick='p:0';
  $('#menu').classList.add('hidden'); $('#setup').classList.remove('hidden'); paintSetup();
}
$('#upBtn').onclick=()=>$('#upFile').click();
$('#upFile').onchange=e=>{
  const f=e.target.files[0]; e.target.value=''; if(!f) return;
  if(!/^image\/(png|jpeg|webp)$/.test(f.type)) return showToast('Pakai gambar JPG, PNG, atau WebP');
  if(f.size>2*1024*1024) return showToast('Ukuran gambar maksimal 2 MB');
  const rd=new FileReader();
  rd.onload=()=>{const im=new Image();im.onload=()=>{
    const c=document.createElement('canvas');c.width=c.height=256;const s=Math.min(im.width,im.height);
    c.getContext('2d').drawImage(im,(im.width-s)/2,(im.height-s)/2,s,s,0,0,256,256);
    photoTmp=c.toDataURL('image/jpeg',.85);pick='img';paintSetup();};
    im.onerror=()=>showToast('Gambar tidak bisa dibaca');im.src=rd.result;};
  rd.readAsDataURL(f);
};
function endSetup(){
  save(); $('#setup').classList.add('hidden'); refresh();
  if(firstSetup||!$('#menu').classList.contains('hidden')) showMenu(); else window.onMenu?.();
  showToast('Profil disimpan');
}
$('#svAv').onclick=()=>{db[me].avatar=pick;if(pick==='img')db[me].photo=photoTmp;endSetup();};
$('#skipAv').onclick=()=>{db[me].avatar=db[me].avatar||'p:0';endSetup();};
const baseMenu=showMenu;
showMenu=function(){
  if(me==='akun_demo'&&!db[me].avatar){db[me].avatar='p:0';save();}
  if(!db[me].avatar){showSetup(true);return;}
  baseMenu();
};
$('#menuBtn').onclick=()=>showMenu();
const menuAv=window.onMenu;
window.onMenu=()=>{menuAv();$('#hiAv').innerHTML=av(me,'lg');};
const oldAcc=$('#mAccount').onclick;
$('#mAccount').onclick=()=>{
  oldAcc();
  $('#sheetBody').insertAdjacentHTML('beforeend',btn('id="chAv"','<i class="fa-solid fa-user-pen" aria-hidden="true"></i> Ubah avatar'));
  $('#chAv').onclick=()=>{$('#sheet').classList.add('hidden');showSetup(false);};
};
if(me&&!$('#menu').classList.contains('hidden')) showMenu();

// ===== Navigasi mobile =====
$('#menuBtn').insertAdjacentHTML('beforebegin','<button class="icon-btn burger" id="burger" aria-label="Buka navigasi"><i class="fa-solid fa-bars" aria-hidden="true"></i></button>');
const NAV=[['home','house','Menu utama'],['mPuzzle','puzzle-piece','Puzzle'],['mBoard','trophy','Leaderboard'],['mProfile','id-badge','Profil dan riwayat'],['mStats','chart-column','Statistik'],['mAward','medal','Penghargaan'],['mFriends','user-group','Teman'],['mMsg','envelope','Pesan'],['mTheme','palette','Tema'],['mSet','gear','Pengaturan'],['mHelp','headset','Dukungan'],['mRate','star','Rating dan ulasan'],['mAbout','circle-info','Tentang game'],['avatar','user-pen','Ubah avatar'],['out','right-from-bracket','Keluar']];
document.body.insertAdjacentHTML('beforeend','<div class="overlay hidden" id="drawerWrap"><nav class="drawer" aria-label="Navigasi"><div class="dwho" id="dwho"></div>'+NAV.map(n=>`<button data-nav="${n[0]}"><i class="fa-solid fa-${n[1]}" aria-hidden="true"></i><span>${n[2]}</span></button>`).join('')+'</nav></div>');
const shut=()=>$('#drawerWrap').classList.add('hidden');
$('#burger').onclick=()=>{
  if(!me) return;
  $('#dwho').innerHTML=av(me,'lg')+`<div><b>${me}</b><small>${tier(stats(me).points)}</small></div>`;
  $('#drawerWrap').classList.remove('hidden');
};
$('#drawerWrap').onclick=e=>{if(e.target.id==='drawerWrap')shut();};
on('[data-nav]',b=>{
  shut(); const k=b.dataset.nav;
  if(k==='home') showMenu(); else if(k==='avatar') showSetup(false); else $('#'+k).click();
});
// Getar halus saat kartu ditekan
document.addEventListener('pointerdown',e=>{if(e.target.closest('.cards button,.dock button,.drawer button'))navigator.vibrate?.(12);});

// Tombol navigasi di menu utama
$('#mBurger').onclick=()=>$('#burger').click();

// Cegah halaman bergeser saat papan digambar ulang
$('#board').addEventListener('click',()=>{const y=window.scrollY;requestAnimationFrame(()=>{if(Math.abs(window.scrollY-y)>1)window.scrollTo(0,y);});});

// ===== Menu Tema dengan pratinjau papan =====
THEMES['']=null;
const PVROWS=['♜♞♝♛♚♝♞♜','♟♟♟♟♟♟♟♟','........','........','........','........','♙♙♙♙♙♙♙♙','♖♘♗♕♔♗♘♖'];
function pvHTML(){
  let h='<div class="pv" id="pv" aria-label="Pratinjau papan">';
  PVROWS.forEach((row,r)=>[...row].forEach((p,c)=>{
    const white='♙♖♘♗♕♔'.includes(p), sel=r===6&&c===4, dot=c===4&&(r===5||r===4);
    h+=`<div class="pc ${(r+c)%2?'d':'l'}${sel?' s':''}${dot?' dot':''}">${p==='.'?'':`<span class="${white?'w':'b'}">${p}\ufe0e</span>`}</div>`;
  }));
  return h+'</div>';
}
function paintTheme(key){
  const t=THEMES[key];
  ['--accent','--light-square','--dark-square'].forEach((v,n)=>t?document.body.style.setProperty(v,t[n]):document.body.style.removeProperty(v));
}
$('#mTheme').onclick=()=>{
  let sel=db[me].theme||'';
  const names=['',...Object.keys(THEMES).filter(k=>k)];
  open('<h2>Tema warna</h2><p>Ketuk tema untuk melihat pratinjau papan, lalu tekan Terapkan.</p>'+pvHTML()+'<div class="tgrid">'+names.map(k=>{
    const v=THEMES[k]||['#c6f36a','#eed9b5','#b58863'];
    return `<button class="action-btn swatch${k===sel?' on':''}" data-theme-name="${k}"><span style="background:linear-gradient(90deg,${v[1]} 33%,${v[2]} 33% 66%,${v[0]} 66%)"></span>${k||'Bawaan'}</button>`;
  }).join('')+'</div>'+btn('id="applyTheme"','<i class="fa-solid fa-check" aria-hidden="true"></i> Terapkan tema'));
  on('[data-theme-name]',b=>{
    sel=b.dataset.themeName; paintTheme(sel);
    document.querySelectorAll('[data-theme-name]').forEach(x=>x.classList.toggle('on',x===b));
  });
  $('#applyTheme').onclick=()=>{db[me].theme=sel;save();applyTheme();showToast('Tema diterapkan');$('#sheet').classList.add('hidden');};
};
$('#closeSheet').addEventListener('click',()=>applyTheme());

// ===== Puzzle: pilih soal =====
$('#mPuzzle').onclick=()=>{
  const done=db[me].solved||[];
  open(`<h2>Puzzle skakmat</h2><p>${done.length} dari ${PUZZLES.length} selesai. Putih jalan, skakmat dalam 1 langkah.</p><div class="pgrid">`+PUZZLES.map((_,n)=>`<button data-pz="${n}" class="${done.includes(n)?'ok':''}"><b>${n+1}</b><small>${PZT[n]}</small><em>${done.includes(n)?'✓':''}</em></button>`).join('')+'</div>');
  on('[data-pz]',b=>{$('#sheet').classList.add('hidden');loadPuzzle(+b.dataset.pz);});
};

// ===== Rating dan ulasan =====
const REVIEW_ENDPOINT=''; // Opsional: isi URL Formspree/Google Apps Script agar ulasan juga terkirim ke kamu.
const RKEY='revaldi-reviews', WORDS=['','Buruk','Kurang','Cukup','Bagus','Luar biasa'];
const getRev=()=>{try{return JSON.parse(localStorage.getItem(RKEY))||[];}catch(e){return [];}};
const stars=n=>'★'.repeat(n)+'☆'.repeat(5-n);
function showRating(){
  const rs=getRev(), n=rs.length, avg=n?rs.reduce((a,r)=>a+r.stars,0)/n:0;
  const bars=[5,4,3,2,1].map(k=>{const c=rs.filter(r=>r.stars===k).length;return `<div class="bar"><span>${k}★</span><i><b style="width:${n?c/n*100:0}%"></b></i><em>${c}</em></div>`;}).join('');
  open(`<h2>Rating dan ulasan</h2>
  <div class="score"><div class="big">${n?avg.toFixed(1):'–'}<small>/5</small></div><div><div class="st">${stars(Math.round(avg))}</div><p>${n} ulasan di perangkat ini</p></div></div>${bars}
  <h3>Beri penilaianmu</h3>
  <input id="rvName" maxlength="20" placeholder="Namamu" value="${me&&me!=='akun_demo'?me:''}">
  <div class="starpick" id="starpick">${[1,2,3,4,5].map(k=>`<button type="button" data-s="${k}" aria-label="${k} bintang">★</button>`).join('')}<span id="starTxt">Pilih bintang</span></div>
  <textarea id="rvText" maxlength="300" rows="3" placeholder="Tulis ulasan atau dukunganmu"></textarea>
  ${btn('id="rvSend"','<i class="fa-solid fa-paper-plane" aria-hidden="true"></i> Kirim ulasan')}
  <h3>Ulasan terbaru</h3>`+(n?rs.slice().reverse().slice(0,20).map(r=>`<div class="rv"><div class="rvh"><b>${esc(r.name)}</b><span>${stars(r.stars)} ${r.stars}/5</span></div><p>${esc(r.text)}</p><small>${new Date(r.date).toLocaleDateString('id-ID')}</small></div>`).join(''):'<p class="empty">Belum ada ulasan. Jadilah yang pertama.</p>'));
  let val=0;
  on('[data-s]',b=>{val=+b.dataset.s;document.querySelectorAll('[data-s]').forEach(x=>x.classList.toggle('on',+x.dataset.s<=val));$('#starTxt').textContent=val+'/5 · '+WORDS[val];});
  $('#rvSend').onclick=()=>{
    const name=$('#rvName').value.trim(), text=$('#rvText').value.trim();
    if(name.length<2) return showToast('Isi namamu (min. 2 huruf)');
    if(!val) return showToast('Pilih rating bintang dulu');
    if(text.length<3) return showToast('Tulis ulasan singkat');
    const r={name,stars:val,text,date:Date.now()}, all=getRev().filter(x=>x.name.toLowerCase()!==name.toLowerCase()); all.push(r);
    try{localStorage.setItem(RKEY,JSON.stringify(all.slice(-200)));}catch(e){return showToast('Penyimpanan penuh');}
    if(REVIEW_ENDPOINT) fetch(REVIEW_ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify(r)}).catch(()=>{});
    showToast('Terima kasih atas dukunganmu'); showRating();
  };
}
$('#mRate').onclick=showRating;

// ===== Tentang game =====
$('#mAbout').onclick=()=>{
  const F=[['robot','Bot 3 level','Easy, Medium, Hard'],['user-group','Multiplayer','2 pemain, 1 perangkat'],['stopwatch','Jam catur','Blitz dan Rapid'],['puzzle-piece','Puzzle','Skakmat 1 langkah'],['id-badge','Akun dan profil','Avatar atau foto sendiri'],['trophy','Leaderboard','Poin, waktu, tingkat'],['chart-column','Statistik','Hasil tiap mode'],['medal','Penghargaan','Lencana pencapaian'],['user-group','Teman dan pesan','Antar akun di perangkat'],['palette','Tema papan','Pratinjau langsung'],['floppy-disk','Simpan permainan','Lanjutkan kapan saja'],['cloud-arrow-down','Cadangan data','Ekspor dan impor'],['mobile-screen','Aplikasi PWA','Pasang dan main offline'],['volume-high','Suara langkah','Makan, skak, skakmat'],['star','Rating','Ulasan dan dukungan']];
  const T=['HTML5','CSS3 (Grid, Flexbox, container query)','JavaScript ES2022','Mesin catur sendiri (aturan lengkap)','Minimax dan alpha-beta pruning','Web Crypto SHA-256','localStorage','Web Audio API','Canvas API','Service Worker dan Web App Manifest','Font Awesome','Google Fonts'];
  open(`<div class="dev"><img class="devph" src="developer.jpg" alt="Foto Rahmad Revaldi"><div><h2>Rahmad Revaldi</h2><p>Pengembang dan pembuat Revaldi Chess</p></div></div>
  <nav class="social">${Object.entries(SOSMED).map(([k,v])=>`<a class="${k.toLowerCase()}" href="${v}" target="_blank" rel="noopener"><i class="fa-brands fa-${k.toLowerCase()}" aria-hidden="true"></i><span>${k}</span></a>`).join('')}</nav>
  <h3>Tentang game</h3><p>Revaldi Chess adalah game catur berbasis web yang bisa dimainkan di HP, tablet, dan komputer. Lawan bot dengan tiga tingkat kesulitan, tantang temanmu, asah taktik lewat puzzle, lalu naikkan peringkat dari Pion sampai Raja.</p>
  <h3>Fitur</h3><div class="fgrid">${F.map(f=>`<div><i class="fa-solid fa-${f[0]}" aria-hidden="true"></i><b>${f[1]}</b><small>${f[2]}</small></div>`).join('')}</div>
  <h3>Teknologi</h3><div class="tech">${T.map(t=>`<span>${t}</span>`).join('')}</div>
  <h3>Versi</h3><p>Versi 1.0. Data akun dan permainan tersimpan di perangkatmu. Lihat <a href="kebijakan.html">kebijakan privasi</a>.</p>`);
};
