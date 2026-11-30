
const $  = (s, r=document) => r.querySelector(s);
const $$ = (s, r=document) => [...r.querySelectorAll(s)];
const fmt = n => n.toLocaleString('ru-RU') + ' ₽';

const getCategory       = slug => CATEGORIES.find(c => c.slug === slug);
const getChildren       = slug => CATEGORIES.filter(c => c.parent === slug);
const getTopLevelCats   = ()   => CATEGORIES.filter(c => c.parent === null);
const getProduct        = slug => PRODUCTS.find(p => p.slug === slug);

function getCategoryProducts(slug) {
  const cat = getCategory(slug);
  if (!cat) return [];
  const allowed = new Set([slug, ...getChildren(slug).map(c => c.slug)]);
  return PRODUCTS.filter(p => allowed.has(p.category));
}

function getBrands(products) {
  return ['Все производители', ...new Set(products.map(p => p.brand))];
}

const POWER_RANGES = ['Любая мощность','до 10 кВт','10–18 кВт','18–25 кВт','25–40 кВт','более 40 кВт'];
function matchesPower(product, range) {
  if (!range || range === 'Любая мощность') return true;
  const powers = Array.isArray(product.variants) && product.variants.length
    ? product.variants.map(v => Number(v.power)).filter(Number.isFinite)
    : [Number(product.power)].filter(Number.isFinite);
  if (!powers.length) return false;
  if (range === 'до 10 кВт') return powers.some(p => p < 10);
  if (range === '10–18 кВт') return powers.some(p => p >= 10 && p <= 18);
  if (range === '18–25 кВт') return powers.some(p => p >= 18 && p <= 25);
  if (range === '25–40 кВт') return powers.some(p => p >= 25 && p <= 40);
  if (range === 'более 40 кВт') return powers.some(p => p > 40);
  return true;
}


function productCardHTML(p) {
  const specs = Object.entries(p.shortSpecs || {})
    .map(([k,v]) => `<div><span class="lbl">${k}</span><span class="val">${v}</span></div>`).join('');
  const suffix = p.priceSuffix ? `<span style="font-size:14px;font-weight:500;color:var(--muted);margin-left:4px">${p.priceSuffix}</span>` : '';
  const priceText = p.price != null ? fmt(p.price) : 'Цена по запросу';
  const alt = p.altPrice ? `<div class="product-alt">${p.altPrice}</div>` : '';
  const photo = p.image
    ? `<img src="${p.image}" alt="${p.name}" loading="lazy" onerror="this.remove()">`
    : '';
  return `
    <a href="product.html?slug=${p.slug}" class="product-card">
      <div class="product-photo" data-placeholder="Фото: ${p.name}">${photo}</div>
      <div class="product-brand">
        <span class="brand">${p.brand}</span>
        <span class="cat">${getCategory(p.category)?.name || ''}</span>
      </div>
      <h4>${p.name}</h4>
      <div class="product-specs">${specs}</div>
      <div class="product-price">${priceText}${suffix}</div>
      ${alt}
      <span class="product-cta">Запросить цену →</span>
    </a>`;
}


function categoryCardHTML(cat) {
  const count = getCategoryProducts(cat.slug).length;
  const brands = (cat.brands || []).map(b => `<span>${b}</span>`).join('');
  return `
    <a href="category.html?cat=${cat.slug}" class="cat-card">
      <div>
        <div class="cat-photo" data-placeholder="Фото: ${cat.name} · 800×500"></div>
        <h3>${cat.name}</h3>
        <p>${cat.description}</p>
        <div class="cat-brands">${brands}</div>
      </div>
      <div class="cat-arrow">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14M13 5l7 7-7 7"/></svg>
      </div>
    </a>`;
}


function initCatalogPage() {
  
  $('#catGrid').innerHTML = getTopLevelCats().map(categoryCardHTML).join('');

  
  const allBrands = getBrands(PRODUCTS);
  const brandSel = $('#brandSelect');
  brandSel.innerHTML = allBrands.map(b => `<option>${b}</option>`).join('');

  const powerSel = $('#powerSelect');
  powerSel.innerHTML = POWER_RANGES.map(p => `<option>${p}</option>`).join('');

  const search = $('#searchInput');
  const reset  = $('#resetBtn');
  const grid   = $('#productGrid');

  function render() {
    const q    = (search.value || '').toLowerCase().trim();
    const br   = brandSel.value;
    const pow  = powerSel.value;

    const filtered = PRODUCTS.filter(p => {
      if (q && !p.name.toLowerCase().includes(q)) return false;
      if (br !== 'Все производители' && p.brand !== br) return false;
      if (!matchesPower(p, pow)) return false;
      return true;
    });

    grid.innerHTML = filtered.map(productCardHTML).join('');
    $('#resultsCount').textContent = filtered.length;
    $('#noResults').style.display = filtered.length ? 'none' : 'block';
  }

  [search, brandSel, powerSel].forEach(el =>
    el.addEventListener(el.tagName === 'INPUT' ? 'input' : 'change', render));
  reset?.addEventListener('click', () => {
    search.value = ''; brandSel.value = allBrands[0]; powerSel.value = POWER_RANGES[0];
    render();
  });
  render();
}


function initCategoryPage() {
  const params  = new URLSearchParams(location.search);
  const catSlug = params.get('cat') || 'kotly';
  const cat     = getCategory(catSlug);
  if (!cat) { document.body.innerHTML = '<p style="padding:60px;text-align:center">Категория не найдена. <a href="index.html">Вернуться в каталог</a></p>'; return; }

  document.title = cat.name + ' — ТЕРРАТЕРМ';
  $('#catTitle').innerHTML = cat.name.replace(/(отопления|котлы|оборудование|пол|конвекторы|КИП|баки)/i,
    '<span class="accent">$1</span>');
  $('#catLead').textContent = cat.description;
  $('#breadcrumbCurrent').textContent = cat.name;

  const products = getCategoryProducts(catSlug);
  const children = getChildren(catSlug);

  
  if (children.length) {
    const qf = $('#quickFilters');
    qf.style.display = 'grid';
    qf.innerHTML = `
      <button class="quick-filter-btn active" data-cat="${catSlug}">
        <h3>${cat.shortName || cat.name}</h3><p>Все модели</p>
      </button>
      ${children.map(ch => `
        <button class="quick-filter-btn" data-cat="${ch.slug}">
          <h3>${ch.shortName}</h3><p>${ch.name}</p>
        </button>`).join('')}`;
    qf.addEventListener('click', e => {
      const btn = e.target.closest('.quick-filter-btn'); if (!btn) return;
      location.href = `category.html?cat=${btn.dataset.cat}`;
    });
  }

  
  const typeSel = $('#categorySelect');
  if (children.length) {
    typeSel.innerHTML = `
      <option value="${catSlug}">Все (${cat.shortName})</option>
      ${children.map(ch => `<option value="${ch.slug}">${ch.name}</option>`).join('')}`;
    typeSel.closest('.filter-group').style.display = '';
  } else {
    typeSel.closest('.filter-group').style.display = 'none';
  }

  
  const brandSel = $('#brandSelect');
  brandSel.innerHTML = getBrands(products).map(b => `<option>${b}</option>`).join('');
  const powerSel = $('#powerSelect');
  powerSel.innerHTML = POWER_RANGES.map(p => `<option>${p}</option>`).join('');

  const search = $('#searchInput');
  const grid   = $('#productGrid');

  function render() {
    const q   = (search.value || '').toLowerCase().trim();
    const sub = typeSel.closest('.filter-group').style.display === 'none' ? catSlug : typeSel.value;
    const br  = brandSel.value;
    const pw  = powerSel.value;

    const filtered = getCategoryProducts(sub).filter(p => {
      if (q && !p.name.toLowerCase().includes(q)) return false;
      if (br !== 'Все производители' && p.brand !== br) return false;
      if (!matchesPower(p, pw)) return false;
      return true;
    });

    grid.innerHTML = filtered.map(productCardHTML).join('');
    $('#resultsCount').textContent = filtered.length;
    $('#noResults').style.display = filtered.length ? 'none' : 'block';
  }

  typeSel.addEventListener('change', () => {
    
    const list = getCategoryProducts(typeSel.value);
    const all  = getBrands(list);
    brandSel.innerHTML = all.map(b => `<option>${b}</option>`).join('');
    render();
  });
  [search, brandSel, powerSel].forEach(el =>
    el.addEventListener(el.tagName === 'INPUT' ? 'input' : 'change', render));
  $('#resetBtn')?.addEventListener('click', () => {
    if (children.length) typeSel.value = catSlug;
    brandSel.selectedIndex = 0; powerSel.selectedIndex = 0; search.value = '';
    render();
  });

  render();
}


function initProductPage() {
  const params = new URLSearchParams(location.search);
  const slug = params.get('slug');
  const p = getProduct(slug);
  if (!p) {
    document.body.innerHTML = '<p style="padding:60px;text-align:center">Товар не найден. <a href="index.html">Вернуться в каталог</a></p>';
    return;
  }

  const variantBox = $('#productVariantBox');
  const variantSelect = $('#productVariantSelect');
  let currentVariant = null;

  function currentName(variant) {
    return variant?.name || p.name;
  }

  function renderGallery(variant) {
    const sources = (variant?.images?.length ? variant.images : (p.images?.length ? p.images : [p.image].filter(Boolean)))
      .map((item) => typeof item === 'string' ? { src: item, alt: currentName(variant) } : item)
      .filter(item => item && item.src);
    const mainImg = $('#mainImage');
    const galleryMain = $('#galleryMain');
    const thumbs = $('#galleryThumbs');
    let activeIndex = 0;

    if (!sources.length) {
      mainImg.hidden = true;
      galleryMain.classList.add('gallery-main--empty');
      galleryMain.querySelector('.gallery-empty-note')?.remove();
      galleryMain.insertAdjacentHTML('beforeend', '<span class="gallery-empty-note">Фотографии товара скоро появятся</span>');
      thumbs.innerHTML = '';
      thumbs.hidden = true;
      return;
    }

    mainImg.hidden = false;
    galleryMain.classList.remove('gallery-main--empty');
    galleryMain.querySelector('.gallery-empty-note')?.remove();
    thumbs.hidden = sources.length < 2;
    thumbs.innerHTML = sources.length > 1 ? sources.map((item, index) => `
      <button type="button" class="thumb${index === 0 ? ' active' : ''}" data-gallery-index="${index}" aria-label="Фото ${index + 1}" aria-pressed="${index === 0}">
        <img src="${item.src}" alt="${item.alt || currentName(variant)} — фото ${index + 1}" loading="lazy">
      </button>`).join('') : '';

    function showImage(index) {
      const item = sources[index];
      if (!item) return;
      activeIndex = index;
      mainImg.hidden = false;
      mainImg.alt = item.alt || currentName(variant);
      mainImg.onerror = () => {
        mainImg.onerror = null;
        mainImg.hidden = true;
        galleryMain.classList.add('gallery-main--empty');
        galleryMain.querySelector('.gallery-empty-note')?.remove();
        galleryMain.insertAdjacentHTML('beforeend', '<span class="gallery-empty-note">Не удалось загрузить фото. Проверьте ссылку или замените изображение в каталоге.</span>');
      };
      mainImg.src = item.src;
      thumbs.querySelectorAll('.thumb').forEach((button) => {
        const isActive = Number(button.dataset.galleryIndex) === index;
        button.classList.toggle('active', isActive);
        button.setAttribute('aria-pressed', String(isActive));
      });
    }

    thumbs.onclick = (event) => {
      const button = event.target.closest('[data-gallery-index]');
      if (!button) return;
      showImage(Number(button.dataset.galleryIndex));
    };
    thumbs.querySelectorAll('.thumb img').forEach(img => {
      img.addEventListener('error', () => img.closest('.thumb')?.remove(), { once: true });
    });
    showImage(0);
  }

  function renderSpecs(specs) {
    $('#tabSpecs').innerHTML = `<table class="specs-table"><tbody>${Object.entries(specs || {})
      .map(([key, value]) => `<tr><td>${key}</td><td>${value}</td></tr>`).join('')}</tbody></table>`;
  }

  function renderDocuments(docs) {
    $('#tabDocs').innerHTML = docs?.length
      ? `<div class="docs-list">${docs.map(doc => {
          const link = doc.url
            ? `<a href="${doc.url}" class="doc-item" target="_blank" rel="noopener noreferrer">`
            : '<div class="doc-item doc-item--unavailable">';
          const close = doc.url ? '</a>' : '</div>';
          return `${link}
            <div class="doc-icon" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
            </div>
            <div class="doc-info"><h4>${doc.name}</h4><span>${doc.size || (doc.url ? 'Открыть документ' : 'По запросу')}</span></div>
            <div class="doc-download">${doc.url ? 'Открыть ↗' : 'По запросу'}</div>
          ${close}`;
        }).join('')}</div>`
      : '<p class="product-docs-empty">Документы для выбранного исполнения предоставляются по запросу.</p>';
  }

  function renderVariant(variant) {
    currentVariant = variant || null;
    const name = currentName(currentVariant);
    const sku = currentVariant?.sku || p.sku || '—';
    const price = currentVariant && Object.prototype.hasOwnProperty.call(currentVariant, 'price')
      ? currentVariant.price : p.price;

    document.title = name + ' — ТЕРРАТЕРМ';
    $('#breadcrumbCurrent').textContent = name;
    $('#prodCountry').textContent = p.country || '';
    $('#prodTitle').textContent = name;
    $('#prodSku').textContent = 'Артикул: ' + sku;
    $('#tabDesc').innerHTML = currentVariant?.description || p.description || '<p>Описание уточняется.</p>';
    renderSpecs(currentVariant?.specs || p.specs || {});
    renderDocuments(currentVariant?.documents || p.documents || []);
    renderGallery(currentVariant);
    $('#prodPrice').textContent = price != null ? fmt(price) : 'Цена по запросу';

    const orderText = `Интересует товар: ${name} (арт. ${sku})${price != null ? ' — ' + fmt(price) : ''}`;
    const prodOrderBtn = $('#prodOrderBtn');
    if (prodOrderBtn) prodOrderBtn.dataset.prefill = orderText;
    const ctaBtn = $('#ctaRequest');
    if (ctaBtn) {
      ctaBtn.removeAttribute('href');
      ctaBtn.setAttribute('data-open-callback', '');
      ctaBtn.dataset.prefill = `Запрос цены и наличия: ${name} (арт. ${sku})`;
    }

    if (currentVariant && params.get('variant') !== currentVariant.id) {
      const next = new URL(location.href);
      next.searchParams.set('variant', currentVariant.id);
      history.replaceState({}, '', next);
      params.set('variant', currentVariant.id);
    }
  }

  if (Array.isArray(p.variants) && p.variants.length > 1 && variantBox && variantSelect) {
    variantBox.hidden = false;
    variantSelect.innerHTML = p.variants.map(variant =>
      `<option value="${variant.id}">${variant.label || variant.name}</option>`
    ).join('');
    const preferred = params.get('variant') || p.defaultVariant || p.variants[0].id;
    const initial = p.variants.find(variant => String(variant.id) === String(preferred)) || p.variants[0];
    variantSelect.value = initial.id;
    variantSelect.addEventListener('change', () => {
      const selected = p.variants.find(variant => String(variant.id) === String(variantSelect.value));
      if (selected) renderVariant(selected);
    });
    renderVariant(initial);
  } else {
    if (variantBox) variantBox.hidden = true;
    renderVariant(null);
  }
}

window.openTab = (ev, id) => {
  $$('.tab-btn').forEach(b => b.classList.remove('active'));
  $$('.tab-content').forEach(c => c.classList.remove('active'));
  ev.currentTarget.classList.add('active');
  $('#' + id).classList.add('active');
};