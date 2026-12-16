(()=>{const D=JSON.parse(document.getElementById('project-data').textContent),S=D.slides||[],$=id=>document.getElementById(id);let i=0;
  const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  function draw(){if(!S.length){$('slide').textContent='No slides yet. Add them in the admin.';return}
    const s=S[i];$('slide').innerHTML=`<h2>${esc(s.title)}</h2><ul>${s.points.map(p=>`<li>${esc(p)}</li>`).join('')}</ul>`;
    $('cnt').textContent=`Slide ${i+1} / ${S.length}`;$('pb').firstElementChild.style.width=(i+1)/S.length*100+'%';
    $('dots').innerHTML=S.map((_,j)=>`<button class="${j==i?'a':''}" data-j="${j}" aria-label="Slide ${j+1}"></button>`).join('');
    $('sp').disabled=!i;$('sx').disabled=i==S.length-1}
  $('dots').onclick=e=>{const b=e.target.closest('button');if(b){i=+b.dataset.j;draw()}};
  $('sp').onclick=()=>{if(i>0){i--;draw()}};$('sx').onclick=()=>{if(i<S.length-1){i++;draw()}};draw()})();