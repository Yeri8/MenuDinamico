/* Frontend script with optional server persistence.
   Server API (Express) endpoints:
   GET  /api/menu    -> returns { menu: [...] }
   POST /api/menu    -> accepts { menu: [...] } and saves to server
*/
(function(){
  const MENU_JSON = 'menu.json';
  const SERVER_API = '/api/menu';
  const STORAGE_KEY = 'menu_dynamic_v1';
  let menuData = [];

  const $ = id => document.getElementById(id);
  const status = msg => { if($('status')) $('status').textContent = msg; console.log('[menu] '+msg); };

  function tryLoad(){
    const local = localStorage.getItem(STORAGE_KEY);
    if(local){
      try { menuData = JSON.parse(local).menu || JSON.parse(local); status('Cargado desde localStorage'); return Promise.resolve(); }
      catch(e){ console.warn('local parse error', e); }
    }
    return fetch(MENU_JSON).then(r=>{
      if(!r.ok) throw new Error('menu.json no encontrado');
      return r.json();
    }).then(data=>{
      menuData = data.menu || data;
      localStorage.setItem(STORAGE_KEY, JSON.stringify({menu: menuData}));
      status('menu.json cargado');
    }).catch(err=>{
      console.warn(err);
      menuData = [];
      status('menu.json no disponible - usando vacío');
    });
  }

  function saveLocal(){ localStorage.setItem(STORAGE_KEY, JSON.stringify({menu: menuData})); }

  function buildMap(list){
    const map = Object.create(null);
    list.forEach(i => map[i.id] = Object.assign({}, i, {children: []}));
    return map;
  }

  function buildTree(list){
    const map = buildMap(list);
    const roots = [];
    list.forEach(i => {
      if(i.parent && map[i.parent]) map[i.parent].children.push(map[i.id]);
      else roots.push(map[i.id]);
    });
    (function sortRec(arr){ arr.sort((a,b)=> (Number(a.order)||0)-(Number(b.order)||0)); arr.forEach(x=>sortRec(x.children)); })(roots);
    return roots;
  }

  function renderTopNav(){
    const top = $('topNavList'); if(!top) return;
    top.innerHTML = '';
    const roots = menuData.filter(i=>!i.parent).sort((a,b)=> (Number(a.order)||0)-(Number(b.order)||0));
    roots.forEach(item=>{
      const li = document.createElement('li');
      const a = document.createElement('a');

      const hrefRaw = (item.link || item.href || ('#'+item.id)).toString();
      let hrefFinal = '#'+item.id; // fallback
      if(/^https?:\/\//i.test(hrefRaw)){
        hrefFinal = hrefRaw;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
      } else if(hrefRaw.startsWith('/')){
        hrefFinal = hrefRaw;
      } else if(hrefRaw.startsWith('#')){
        hrefFinal = hrefRaw;
      } else {
        hrefFinal = hrefRaw.startsWith('#') ? hrefRaw : ('#' + hrefRaw);
      }

      a.href = hrefFinal;
      a.textContent = item.name || item.title || item.id;

      a.addEventListener('click', (e)=>{
        const href = hrefRaw;
        if(/^https?:\/\//i.test(href)){
          // external — let default (opens in new tab because target set)
          return;
        }
        e.preventDefault();
        const target = href.replace(/^\/+/, '').replace(/^#/, '') || item.id;
        const el = document.getElementById(target);
        if(el){
          el.scrollIntoView({behavior:'smooth', block:'start'});
          el.setAttribute('tabindex','-1');
          el.focus({preventScroll:true});
        } else {
          location.hash = target;
        }
      });

      li.appendChild(a);
      top.appendChild(li);
    });
  }

  function renderMenu(){
    const root = $('menuView'); if(!root) return;
    root.innerHTML = '';
    const tree = buildTree(menuData);
    const ul = document.createElement('ul'); ul.className = 'menu-list';

    function renderNode(node){
      const li = document.createElement('li'); li.className = 'menu-item'; li.tabIndex = 0; li.setAttribute('role','menuitem');
      const left = document.createElement('div'); left.className = 'left';
      const title = document.createElement('div'); title.className = 'title';

      // --- SECURITY: use textContent to avoid XSS ---
      title.textContent = node.name || node.title || node.id;
      if(node.link || node.href){
        const span = document.createElement('span');
        span.className = 'muted';
        span.textContent = ' ' + (node.link || node.href);
        title.appendChild(span);
      }
      left.appendChild(title);

      const right = document.createElement('div');
      const btnE = document.createElement('button'); btnE.className='btn white'; btnE.textContent='Editar'; btnE.addEventListener('click', (ev)=>{ev.stopPropagation(); fillForm(node.id);});
      const btnD = document.createElement('button'); btnD.className='btn white danger'; btnD.textContent='Borrar'; btnD.addEventListener('click', (ev)=>{ev.stopPropagation(); removeItem(node.id);});
      right.appendChild(btnE); right.appendChild(btnD);

      li.appendChild(left); li.appendChild(right);

      if(node.children && node.children.length){
        const container = document.createElement('div'); container.className='submenu';
        node.children.forEach(ch => container.appendChild(renderNode(ch)));
        li.appendChild(container);
      }
      return li;
    }

    tree.forEach(n => ul.appendChild(renderNode(n)));
    root.appendChild(ul);
    populateParentOptions();
  }

  function populateParentOptions(){
    const sel = $('fldParent'); if(!sel) return;
    const cur = sel.value;
    sel.innerHTML = '<option value="">-- raíz (nivel 1) --</option>';
    menuData.forEach(i => {
      const opt = document.createElement('option');
      opt.value = i.id;
      opt.textContent = (i.name||i.title||i.id);
      sel.appendChild(opt);
    });
    if(cur) sel.value = cur;
  }

  function fillForm(id){
    const it = menuData.find(x=>x.id===id); if(!it) return;
    $('fldId').value = it.id || ''; $('fldName').value = it.name || it.title || ''; $('fldLink').value = it.link || it.href || ''; $('fldParent').value = it.parent || ''; $('fldOrder').value = it.order || 1;
    $('fldId').disabled = true;
  }

  function clearForm(){
    ['fldId','fldName','fldLink','fldParent','fldOrder'].forEach(id => { const el = $(id); if(el){ el.value = ''; el.disabled = false; } });
  }

  function addItem(){
    const id = $('fldId').value.trim(); const name = $('fldName').value.trim(); const link = $('fldLink').value.trim(); const parent = $('fldParent').value || null; const order = Number($('fldOrder').value) || 0;
    if(!id || !name){ status('ID y Nombre requeridos'); return; }
    if(menuData.some(x=>x.id===id)){ status('ID ya existe'); return; }
    if(link && !isValidLink(link)){ status('Enlace inválido'); return; }
    menuData.push({id, name, link, parent, order});
    saveLocal(); renderMenu(); renderTopNav(); status('Elemento agregado'); clearForm();
  }

  function updateItem(){
    const id = $('fldId').value.trim(); const idx = menuData.findIndex(x=>x.id===id);
    if(idx<0){ status('ID no encontrado'); return; }
    const name = $('fldName').value.trim(); const link = $('fldLink').value.trim(); const parent = $('fldParent').value || null; const order = Number($('fldOrder').value) || 0;
    if(!name){ status('Nombre requerido'); return; }
    if(link && !isValidLink(link)){ status('Enlace inválido'); return; }
    if(parent){
      let p = parent;
      while(p){
        if(p === id){ status('No puede asignarse como padre propio'); return; }
        const par = menuData.find(x=>x.id===p);
        p = par ? par.parent : null;
      }
    }
    menuData[idx] = Object.assign({}, menuData[idx], {name, link, parent, order});
    saveLocal(); renderMenu(); renderTopNav(); status('Elemento actualizado'); clearForm();
  }

  function removeItem(id){
    if(!confirm('Eliminar elemento y sus descendientes?')) return;
    const toRemove = new Set();
    function collect(v){ toRemove.add(v); menuData.filter(x=>x.parent===v).forEach(c=>collect(c.id)); }
    const root = menuData.find(x=>x.id===id); if(!root) return;
    collect(root.id);
    menuData = menuData.filter(x=>!toRemove.has(x.id));
    saveLocal(); renderMenu(); renderTopNav(); status('Elemento eliminado'); clearForm();
  }

  function isValidLink(u){
    if(!u) return true;
    if(u.startsWith('#')) return true;
    if(u.startsWith('/')) return true;
    if(/^mailto:/i.test(u)) return true;
    try{ const url = new URL(u); return url.protocol === 'http:' || url.protocol === 'https:'; } catch(e){ return false; }
  }

  function exportJSON(){
    const payload = { menu: menuData };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {type:'application/json'});
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'menu-export.json'; a.click();
  }

  function importJSONFile(file){
    const fr = new FileReader();
    fr.onload = ()=> {
      try{
        const data = JSON.parse(fr.result);
        const arr = data.menu || data;
        if(!Array.isArray(arr)){ status('JSON inválido'); return; }
        menuData = arr;
        saveLocal(); renderMenu(); renderTopNav(); status('JSON importado');
      } catch(err){ status('Error importando JSON'); console.error(err); }
    };
    fr.readAsText(file);
  }

  // Server interactions
  function loadFromServer(){
    fetch(SERVER_API).then(r=>{
      if(!r.ok) throw new Error('no server data');
      return r.json();
    }).then(data=>{
      const arr = data.menu || data;
      if(!Array.isArray(arr)){ status('Servidor devolvió formato inválido'); return; }
      menuData = arr;
      saveLocal(); renderMenu(); renderTopNav(); status('Cargado desde servidor');
    }).catch(err=>{
      console.error(err);
      status('Error cargando desde servidor');
    });
  }

  function saveToServer(){
    fetch(SERVER_API, {
      method: 'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify({ menu: menuData })
    }).then(r=>{
      if(!r.ok) throw new Error('save failed');
      return r.json();
    }).then(resp=>{
      status('Guardado en servidor (DB) correctamente');
    }).catch(err=>{
      console.error(err);
      status('Error al guardar en servidor');
    });
  }

  function resetFromFile(){
    fetch(MENU_JSON).then(r=>r.json()).then(data=>{
      menuData = data.menu || data || [];
      saveLocal(); renderMenu(); renderTopNav(); status('Restablecido desde menu.json');
    }).catch(err=>{ status('No se pudo restablecer: menu.json faltante'); console.error(err); });
  }

  function wire(){
    $('btnAdd').addEventListener('click', addItem);
    $('btnUpdate').addEventListener('click', updateItem);
    $('btnDelete').addEventListener('click', ()=>{ const id = $('fldId').value.trim(); if(id) removeItem(id); });
    $('btnClear').addEventListener('click', clearForm);
    $('btnExport').addEventListener('click', exportJSON);
    $('btnImport').addEventListener('click', ()=>$('fileImport').click());
    $('fileImport').addEventListener('change', (e)=>{ const f = e.target.files[0]; if(f) importJSONFile(f); });
    $('btnReset').addEventListener('click', ()=>{ if(confirm('Restablecer desde menu.json?')) resetFromFile(); });
    $('btnLoadServer').addEventListener('click', ()=>{ loadFromServer(); });
    $('btnSaveServer').addEventListener('click', ()=>{ if(confirm('Enviar menú actual al servidor (sobrescribirá)?')) saveToServer(); });

    // mobile nav toggle
    const navToggle = $('navToggle');
    if(navToggle){
      navToggle.addEventListener('click', ()=>{
        const nav = document.querySelector('.main-nav .nav-list');
        if(!nav) return;
        const isHidden = !(nav.classList && nav.classList.contains('visible'));
        if(isHidden) nav.classList.add('visible'); else nav.classList.remove('visible');
        navToggle.setAttribute('aria-expanded', String(isHidden));
      });
    }
  }

  tryLoad().then(()=>{ renderMenu(); renderTopNav(); wire(); });

})();
