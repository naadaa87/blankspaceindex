/* Projection in image coordinates. The three links open worked examples. */
const lattice = [
 ['3F','손익분기점','53','회 / 월',1027,318,'1027,318 1175,158 1290,158'],
 ['2F','방문 후 계약','0','/ 7팀',536,479,'536,479 370,402 196,402'],
 ['1F','월 유효임대료','332.5','만 원',1098,666,'1098,666 1216,788 1315,788']
];
const bounds=[
  'M210 168 775 96 1328 168 1280 335 850 426 253 323Z',
  'M258 368 455 363 850 427 1170 350 1278 377 1278 507 850 624 257 499Z',
  'M247 538 398 533 850 627 1190 528 1293 550 1293 707 850 860 245 680Z'
];
function twin(){
 return `<figure class="twin" aria-label="층별 진단 사례">
   <img fetchpriority="high" src="/assets/img/blue/twin.webp" width="1510" height="1041" alt="층별 진단 예시를 살펴볼 수 있는 3층 건물의 입체 투시도">
   <svg class="scan" viewBox="0 0 1510 1041" aria-hidden="true">
    <defs><linearGradient id="radar" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#25ffef" stop-opacity="0"/><stop offset="1" stop-color="#5fd9ff" stop-opacity=".31"/></linearGradient>
     <clipPath id="frame-scan"><path d="M256 193 849 260 1280 188 1280 687 849 842 256 673Z"/></clipPath>
    </defs>
    <g clip-path="url(#frame-scan)"><g class="laser"><path d="M235 -78 849 26 1304 -78V48L849 155 235 48Z" fill="url(#radar)"/><path d="M235 48 849 155 1304 48" fill="none" stroke="#a9fffa" stroke-width="3"/></g></g>
    ${lattice.map(([f,t,num,unit,x,y,pts],i)=>`<g class="connector ch${i}"><polyline points="${pts}" fill="none" stroke="currentColor" stroke-width="2.1"/><circle cx="${x}" cy="${y}" r="17" stroke="white" stroke-width="2" fill="currentColor" fill-opacity=".45"/><circle cx="${x}" cy="${y}" r="8" fill="white"/><circle class="ping" cx="${x}" cy="${y}" r="22" fill="none" stroke="currentColor" stroke-width="2.5"/></g>`).join('')}
    ${bounds.map((d,i)=>`<path d="${d}" data-hit="${2-i}" class="floor-hit ch${i}"/>`).join('')}
   </svg>
   ${lattice.map(([f,t,num,unit],i)=>`<a href="#ax-preview" data-example="${2-i}" class="twin-tag ch${i}" aria-label="${3-i}층 ${t} 예시 열기"><small><b>${f}</b>${t}</small><strong><span data-floor-stat="${2-i}">${num}</span> <em>${unit}</em></strong></a>`).join('')}
   <figcaption>가상 건물 · 층을 선택하면 진단 예시가 열립니다</figcaption>
 </figure>`
}
const many=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
function glyph(n){
 const id='mini'+n, line='url(#'+id+')';
 const hex=(r,f)=>many(6,i=>(54+Math.sin(i*Math.PI/3)*r*f[i]).toFixed(1)+','+(48-Math.cos(i*Math.PI/3)*r*f[i]).toFixed(1)+' ');
 const shell=[1,1,1,1,1,1],h=hex(44,[.98,.66,.91,.82,.7,.96]);
 const drawer=[
   many(4,i=>{let x=7+i*8,y=9+i*19,w=94-i*16;return `<g transform="translate(${x} ${y})"><path d="M0 6l12-6h${w-12}l-12 6z" fill="currentColor"/><path d="M0 6h${w-12}v8H0Z" fill="${line}"/><path d="M${w-12} 6l12-6v8l-12 6z" fill="currentColor" opacity=".6"/></g>`}),
   many(4,i=>`<polygon points="${hex(11*(i+1),shell)}" stroke="currentColor" stroke-opacity=".35" fill="none"/>`)+many(6,i=>`<path d="M54 48V4" transform="rotate(${i*60} 54 48)" stroke="currentColor" stroke-opacity=".4"/>`)+`<polygon points="${h}" fill="${line}" stroke="currentColor" stroke-width="2.5" fill-opacity=".65"/>`+h.trim().split(' ').map(p=>`<circle cx="${p.split(',')[0]}" cy="${p.split(',')[1]}" r="3" fill="#d3feff"/>`).join(''),
   [24,40,34,58,75].map((h,i)=>`<g transform="translate(${6+i*20} ${86-h})"><path d="M0 4 7 0h10l-7 4z" fill="currentColor"/><path d="M0 4h10v${h}H0Z" fill="${line}"/><path d="M10 4 17 0v${h}l-7 4z" fill="currentColor" fill-opacity=".54"/></g>`).join(''),
   many(32,i=>`<path d="M54 6v10" transform="rotate(${i*11.25} 54 48)" stroke="currentColor" stroke-width="4.6" opacity="${.24+.76*(i/32)}"/>`)+`<path d="M39 47l11 11 20-22" stroke="currentColor" fill="none" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"/>`
 ];
 return `<svg class="signal" viewBox="0 0 108 96" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" x2=".9" y1="0" y2="1"><stop stop-color="currentColor"/><stop offset="1" stop-color="currentColor" stop-opacity=".18"/></linearGradient></defs>${drawer[n]}</svg>`;
}
module.exports={twin,glyph};
