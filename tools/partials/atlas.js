/* BSI front elevation. The three stories are projections of a fictional
 * building. xy = lot coordinates, z = height. No outside map requests. */
module.exports = function atlas() {
  const xy = (x,y,z=0) => [+(282+x-y*.84).toFixed(1),+(294+(x+y)*.385-z).toFixed(1)];
  const series = (n,fn) => Array.from({length:n},(_,i)=>fn(i)).join('');
  const path = (...a)=>a.map(p=>xy(...p).join(',')).join(' ');
  const line = (a,b,c='currentColor',w=.65,extra='') => '<polyline points="'+path(a,b)+'" stroke="'+c+'" stroke-width="'+w+'" fill="none" '+extra+'/>';
  const face = (a,fill,s='currentColor',w=.8) => '<polygon points="'+path(...a)+'" fill="'+fill+'" stroke="'+s+'" stroke-width="'+w+'" stroke-linejoin="round"/>';
  const slab = (x,y,z,w,d,h,f='url(#facade)',l='url(#side)',t='url(#deck)',c='currentColor',sw=.8)=>
    face([[x,y+d,z],[x+w,y+d,z],[x+w,y+d,z+h],[x,y+d,z+h]],f,c,sw)+
    face([[x+w,y+d,z],[x+w,y,z],[x+w,y,z+h],[x+w,y+d,z+h]],l,c,sw)+
    face([[x,y,z+h],[x+w,y,z+h],[x+w,y+d,z+h],[x,y+d,z+h]],t,c,sw);
  const grid=series(21,i=>line([-560,50*i-500],[560,50*i-500])+line([50*i-500,-560],[50*i-500,560]));
  function block(x,y,w,d,h) {
    return slab(x,y,0,w,d,h,'#103c4d','#082d40','#194456','#709eac',.9)+
      series(Math.trunc(h/15),i=>line([x,y+d,15*i],[x+w,y+d,15*i])+line([x+w,y,15*i],[x+w,y+d,15*i]))+
      series(Math.trunc(w/16),i=>line([x+i*16,y+d,0],[x+i*16,y+d,h]))+
      series(Math.trunc(d/16),i=>line([x+w,y+i*16,0],[x+w,y+i*16,h]));
  }
  const site = [[-285,-150,83,80,100],[-192,-150,65,70,67],[-143,-290,108,92,116],[22,-266,82,100,82],[122,-270,132,110,73],
    [-320,-27,107,125,87],[-206,-34,50,110,64],[151,-146,98,82,79],[268,-110,52,56,118],[261,19,89,82,62],
    [-190,167,117,105,72],[-45,198,91,100,44],[165,140,80,140,38]];
  const street = series(8,i=>face([[138,34+i*7],[172,34+i*7],[172,37+i*7],[138,37+i*7]],'#96d2cf','none'))+
    series(7,i=>face([[-107+i*7,112],[-104+i*7,112],[-104+i*7,148],[-107+i*7,148]],'#96d2cf','none'))+
    line([-400,131],[400,131],'#88d4c7',1.5,'stroke-dasharray="10 8"')+
    line([154,-350],[154,320],'#88d4c7',1.5,'stroke-dasharray="10 8"');
  function story(n) {
    const z = 6+(n-1)*80;
    const windows = series(10,i=>line([-97+i*21,84,z+4],[-97+i*21,84,z+63],'#97c2ce',1.1)+
       line([-98+i*21,84,z+4],[-98+i*21,84,z+63],'#092737',1.3))+
       series(8,i=>line([104,-75+i*21,z+4],[104,-75+i*21,z+63],'#81b0c1',.95))+
       series(4,i=>line([-99,84,z+11+i*12],[102,84,z+11+i*12],'#d3eeef',.45)+line([104,-79,z+11+i*12],[104,84,z+11+i*12],'#a3ded5',.4));
    const detail = n===1? slab(-40,86,z+5,55,2,47,'#113c46','#335762','#b2efe2')+
       line([-12,88,z+5],[-12,88,z+52],'#e4fff5',1.4)+slab(-50,84,z+49,75,22,3,'#92d7d4','#397079','#589497'):
      series(4,i=>slab(-82+46*i,64,z+9,26,17,9,'#afd0cf','#749ba8','#e0fbfa','none'));
    return '<g class="ax-floor ax-f'+n+'">'+slab(-109,-86,z,218,175,5)+
      slab(-102,-79,z+5,206,163,58,'url(#glass)','url(#tint)','#326573','#a3cddb')+
      '<g class="ax-light">'+slab(-102,-79,z+5,206,163,58,'url(#light)','url(#shade)','#80f4d0','#98fada',1.7)+'</g>'+
      '<g opacity=".49">'+detail+'</g>'+windows+
      series(4,i=>slab(-104+68*i,84,z+5,5,2,58,'#8ba9ae','#4e7581','#c9e2de','none'))+
      slab(-108,-85,z+63,217,174,6)+
      '<g class="ax-light">'+line([-108,89,z+65],[109,89,z+65],'#b0fff0',2)+line([109,89,z+65],[109,-85,z+65],'#99f6dc',2)+'</g></g>';
  }
  const roof=slab(-93,-69,235,117,73,21)+slab(-59,-41,256,38,20,6)+slab(-85,-48,256,16,18,6)+
    series(3,i=>slab(40,-60+i*25,235,37,19,11)+series(6,k=>line([43+k*6,-58+i*25,246],[43+k*6,-43+i*25,246],'#25495a',1)))+
    series(4,i=>line([-80,17+i*14,235],[90,17+i*14,235],'#83aebb',.9))+
    line([-79,-57,256],[-79,-57,298],'#d9fff6',1.3)+line([-72,-59,256],[-72,-59,280],'#d9fff6',.8);
  const grad=(id,a,b)=>'<linearGradient id="'+id+'" x1="0" y1="0" x2="1" y2="1"><stop stop-color="'+a+'"/><stop offset="1" stop-color="'+b+'"/></linearGradient>';
  return `<svg class="ax-city" viewBox="0 -62 620 522" aria-hidden="true" fill="none" xmlns="http://www.w3.org/2000/svg">
    <defs>
    ${grad('facade','#9aaeb3','#b4d7da')}${grad('side','#4f8797','#245263')}${grad('deck','#e2f3f4','#98c0cc')}
    ${grad('glass','#1e475d','#428195')}${grad('tint','#0d2d40','#215c70')}
    ${grad('light','#0e947e','#82ffdc')}${grad('shade','#4cd9b6','#137965')}
    <radialGradient id="fade"><stop offset=".25" stop-color="white"/><stop offset="1" stop-color="black"/></radialGradient>
    <mask id="edges"><ellipse cx="300" cy="223" rx="352" ry="280" fill="url(#fade)"/></mask>
    </defs>
    <g mask="url(#edges)" color="#81aec2"><g opacity=".35">${grid}</g><g opacity=".55">${site.map(a=>block(...a)).join('')}${street}</g></g>
    <g color="#d1eeee">${slab(-130,-102,-4,260,207,7,'#467c84','#477579','#235366','#94dbcf')}
      ${slab(-117,-92,3,235,186,3)}${[1,2,3].map(story).join('')}${roof}</g>
    <g stroke="#8bb9c1" opacity=".55" stroke-dasharray="3 4"><path d="M94 80V312M145 52V346M465 54V324"/></g>
    ${[1,2,3].map(i=>`<g class="ax-call ax-call-${i}" transform="translate(351 ${316-(i-1)*80})">
      <path d="M0 0L62 -38H123" stroke="#95f9d9" stroke-width="1.4"/>
      <circle r="9" stroke="#b1ffe7" fill="#073541" fill-opacity=".52"/><circle r="3.8" fill="#edfff9"/>
    </g>`).join('')}
  </svg>`;
};
