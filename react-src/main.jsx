import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { createRoot } from 'react-dom/client';

const CART_KEY = 'pace-cart';
const FAVORITES_KEY = 'pace-favorites';
const COMPARE_KEY = 'pace-compare';
const RECENT_KEY = 'pace-recent';
const STORE_EVENT = 'pace-store-change';
const money = value => new Intl.NumberFormat('ru-RU').format(value) + ' ₽';
const price = product => product.finalPrice ?? product.price - Math.round(product.price * (product.discountPercent || 0) / 100);
const read = (key, fallback = []) => {
  try {
    const value = JSON.parse(localStorage.getItem(key) || 'null');
    return Array.isArray(value) ? value : fallback;
  } catch {
    return fallback;
  }
};
const write = (key, value) => {
  localStorage.setItem(key, JSON.stringify(value));
  window.dispatchEvent(new Event(STORE_EVENT));
};
const subscribe = callback => {
  window.addEventListener(STORE_EVENT, callback);
  window.addEventListener('storage', callback);
  return () => {
    window.removeEventListener(STORE_EVENT, callback);
    window.removeEventListener('storage', callback);
  };
};
const snapshot = key => () => localStorage.getItem(key) || '[]';
const useStored = key => {
  const raw = useSyncExternalStore(subscribe, snapshot(key));
  try { return JSON.parse(raw); } catch { return []; }
};
const toggleId = (key, id, limit = Infinity) => {
  const values = read(key);
  write(key, values.includes(id) ? values.filter(value => value !== id) : [...values, id].slice(-limit));
};
const addCart = id => {
  const cart = read(CART_KEY);
  const item = cart.find(entry => entry.id === id);
  if (item) item.quantity += 1;
  else cart.push({ id, quantity: 1 });
  write(CART_KEY, cart);
};

function ProductPrice({ product }) {
  return <span className="product-price"><strong>{money(price(product))}</strong>{product.discountPercent > 0 && <><s className="product-price-original"><span className="sr-only">Исходная цена: </span>{money(product.price)}</s><span className="product-price-discount">−{product.discountPercent}%</span></>}</span>;
}

function Icon({ name }) {
  const paths = {
    heart: <path d="M20.8 8.1c0 4.4-8.8 10-8.8 10s-8.8-5.6-8.8-10a5 5 0 0 1 8.8-3.2 5 5 0 0 1 8.8 3.2Z" />,
    compare: <><rect x="3.5" y="5" width="7" height="14" rx="1.5" /><rect x="13.5" y="5" width="7" height="14" rx="1.5" /><path d="M7 9h0m10 6h0" strokeLinecap="round" strokeWidth="2.5" /></>,
    eye: <><path d="M2.5 12s3.5-5.5 9.5-5.5 9.5 5.5 9.5 5.5-3.5 5.5-9.5 5.5S2.5 12 2.5 12Z" /><circle cx="12" cy="12" r="2.5" /></>
  };
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{paths[name]}</svg>;
}

function ProductActions({ product, onQuickView }) {
  const favorites = useStored(FAVORITES_KEY);
  const compare = useStored(COMPARE_KEY);
  const saved = favorites.includes(product.id);
  const comparing = compare.includes(product.id);
  return <div className="react-product-actions">
    <button type="button" className={`react-icon-button ${saved ? 'is-selected' : ''}`} aria-pressed={saved} aria-label={`${saved ? 'Убрать из избранного' : 'В избранное'}: ${product.name}`} title={saved ? 'Убрать из избранного' : 'В избранное'} onClick={() => toggleId(FAVORITES_KEY, product.id)}><Icon name="heart" /></button>
    <button type="button" className={`react-compare-button ${comparing ? 'is-selected' : ''}`} aria-pressed={comparing} aria-label={`${comparing ? 'Убрать из сравнения' : 'Сравнить'}: ${product.name}`} onClick={() => toggleId(COMPARE_KEY, product.id, 3)}><Icon name="compare" /><span>{comparing ? 'В сравнении' : 'Сравнить'}</span></button>
    {onQuickView && <button className="react-icon-button react-quick-view" type="button" onClick={() => onQuickView(product)} aria-label={`Быстрый просмотр ${product.name}`} title="Быстрый просмотр"><Icon name="eye" /></button>}
  </div>;
}

function ProductCard({ product, onQuickView }) {
  const [added, setAdded] = useState(false);
  return <article className="product-card">
    <a className="product-image" href={`product.html?id=${product.id}`} aria-label={`Подробнее о модели ${product.name}`}><img src={product.image} alt={product.imageAlt} width="800" height="650" loading="lazy" /><span className="product-category">{product.brand} · {product.category}</span></a>
    <div className="product-card-info"><div><span className="product-code">PACE / {String(product.id + 1).padStart(2, '0')}</span><h2><a href={`product.html?id=${product.id}`}>{product.name}</a></h2><p>{product.color}</p><small>{product.stock > 0 ? `В наличии: ${product.stock} пар` : 'Нет в наличии'}</small></div>
      <div className="product-card-bottom"><ProductPrice product={product} /></div>
      <ProductActions product={product} onQuickView={onQuickView} />
      <button className="button button-dark add-to-cart" type="button" disabled={product.stock < 1} onClick={() => { addCart(product.id); setAdded(true); }}>{added ? 'Добавлено ✓' : 'В корзину'}</button>
    </div>
  </article>;
}

function QuickView({ product, onClose }) {
  const closeRef = useRef(null);
  useEffect(() => {
    const previous = document.activeElement;
    closeRef.current?.focus();
    const handleKey = event => { if (event.key === 'Escape') onClose(); };
    document.addEventListener('keydown', handleKey);
    return () => { document.removeEventListener('keydown', handleKey); previous?.focus(); };
  }, [onClose]);
  return <div className="product-modal" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}><div className="product-modal-box" role="dialog" aria-modal="true" aria-labelledby="modal-title"><button ref={closeRef} className="modal-close" type="button" aria-label="Закрыть окно" onClick={onClose}>×</button><img src={product.image} alt={product.imageAlt} width="800" height="650" /><span className="eyebrow">{product.brand} · {product.category}</span><h2 id="modal-title">{product.name}</h2><p>{product.stock > 0 ? `В наличии: ${product.stock} пар` : 'Нет в наличии'}</p><ProductPrice product={product} /><ProductActions product={product} /><button className="button button-dark" type="button" disabled={product.stock < 1} onClick={() => addCart(product.id)}>Добавить в корзину</button><a className="text-link" href={`product.html?id=${product.id}`}>Подробности модели →</a></div></div>;
}

function useQuickView() {
  const [quick, setQuick] = useState(null);
  return [setQuick, quick && <QuickView product={quick} onClose={() => setQuick(null)} />];
}

function Featured({ products }) {
  const [openQuick, modal] = useQuickView();
  return <>{products.slice(0, 3).map(product => <ProductCard key={product.id} product={product} onQuickView={openQuick} />)}{modal}</>;
}

function Compare({ products }) {
  const ids = useStored(COMPARE_KEY);
  const selected = ids.map(id => products.find(product => product.id === id)).filter(Boolean);
  if (!selected.length) return null;
  const rows = [['Цена', product => money(price(product))], ['Назначение', product => product.category], ['Размеры', product => product.sizes.join(', ')], ['Верх', product => product.material], ['Посадка', product => product.fit], ['Наличие', product => `${product.stock} пар`]];
  return <section className="react-compare" aria-labelledby="compare-title"><div className="react-section-head"><div><span className="eyebrow">ВЫБОР PACE</span><h2 id="compare-title">Сравнение моделей ({selected.length}/3)</h2></div><button type="button" className="reset-button" onClick={() => write(COMPARE_KEY, [])}>Очистить</button></div><div className="table-wrapper" tabIndex="0" aria-label="Сравнение кроссовок"><table className="product-table"><thead><tr><th scope="col">Характеристика</th>{selected.map(product => <th scope="col" key={product.id}>{product.name}<button className="react-remove" type="button" onClick={() => toggleId(COMPARE_KEY, product.id)} aria-label={`Убрать ${product.name} из сравнения`}>×</button></th>)}</tr></thead><tbody>{rows.map(([label, getValue]) => <tr key={label}><th scope="row">{label}</th>{selected.map(product => <td key={product.id}>{getValue(product)}</td>)}</tr>)}</tbody></table></div></section>;
}

function Catalog({ products }) {
  const query = new URLSearchParams(location.search);
  const [search, setSearch] = useState('');
  const [kinds, setKinds] = useState(query.has('type') ? [query.get('type')] : []);
  const [size, setSize] = useState('');
  const [sort, setSort] = useState('popular');
  const [maxPrice, setMaxPrice] = useState(30000);
  const [inStock, setInStock] = useState(false);
  const [favoritesOnly, setFavoritesOnly] = useState(query.get('view') === 'favorites');
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const favorites = useStored(FAVORITES_KEY);
  const [openQuick, modal] = useQuickView();
  const suggestions = search.trim() ? products.filter(product => `${product.brand} ${product.name}`.toLocaleLowerCase('ru').includes(search.trim().toLocaleLowerCase('ru'))).slice(0, 4) : [];
  const visible = useMemo(() => {
    const text = search.trim().toLocaleLowerCase('ru');
    const found = products.filter(product => (!text || `${product.brand} ${product.name} ${product.category} ${product.color}`.toLocaleLowerCase('ru').includes(text)) && (!kinds.length || kinds.includes(product.kind)) && (!size || product.sizes.includes(Number(size))) && price(product) <= maxPrice && (!inStock || product.stock > 0) && (!favoritesOnly || favorites.includes(product.id)));
    return found.sort((a, b) => sort === 'price-up' ? price(a) - price(b) : sort === 'price-down' ? price(b) - price(a) : sort === 'name' ? a.name.localeCompare(b.name, 'ru') : 0);
  }, [products, search, kinds, size, sort, maxPrice, inStock, favoritesOnly, favorites]);
  const reset = () => { setSearch(''); setKinds([]); setSize(''); setSort('popular'); setMaxPrice(30000); setInStock(false); setFavoritesOnly(false); history.replaceState({}, '', location.pathname); };
  return <><aside className="filter-panel" aria-label="Фильтры каталога"><div className="filter-head"><h2>Фильтры</h2><button type="button" className="reset-button" onClick={reset}>Сбросить</button></div>
    <label className="field-label" htmlFor="productSearch">Поиск</label><div className="react-search"><input className="field-control" id="productSearch" type="search" placeholder="Название или модель" value={search} onChange={event => { setSearch(event.target.value); setSuggestionsOpen(true); }} onBlur={() => window.setTimeout(() => setSuggestionsOpen(false), 120)} />{suggestionsOpen && suggestions.length > 0 && <div className="react-suggestions" role="listbox" aria-label="Подсказки поиска">{suggestions.map(product => <button type="button" role="option" aria-selected="false" key={product.id} onMouseDown={event => event.preventDefault()} onClick={() => { setSearch(product.name); setSuggestionsOpen(false); }}>{product.brand} {product.name}</button>)}</div>}</div>
    <fieldset className="filter-group"><legend>Назначение</legend>{[['городские', 'Городские'], ['беговые', 'Беговые'], ['классика', 'Классика']].map(([value, label]) => <label key={value}><input type="checkbox" checked={kinds.includes(value)} onChange={() => setKinds(kinds.includes(value) ? kinds.filter(kind => kind !== value) : [...kinds, value])} /> {label}</label>)}</fieldset>
    <fieldset className="filter-group"><legend>Размер</legend><div className="size-filter">{[38, 39, 40, 41, 42, 43, 44].map(value => <button type="button" key={value} className={size === String(value) ? 'is-selected' : ''} aria-pressed={size === String(value)} onClick={() => setSize(size === String(value) ? '' : String(value))}>{value}</button>)}</div></fieldset>
    <label className="field-label" htmlFor="maxPrice">Цена до: {money(maxPrice)}</label><input className="react-price-range" id="maxPrice" type="range" min="10000" max="30000" step="1000" value={maxPrice} onChange={event => setMaxPrice(Number(event.target.value))} />
    <label className="react-check"><input type="checkbox" checked={inStock} onChange={event => setInStock(event.target.checked)} /> Только в наличии</label>
    <label className="react-check"><input type="checkbox" checked={favoritesOnly} onChange={event => setFavoritesOnly(event.target.checked)} /> Только избранное ({favorites.length})</label>
    <label className="field-label" htmlFor="sortBy">Сортировка</label><select className="field-control" id="sortBy" value={sort} onChange={event => setSort(event.target.value)}><option value="popular">Популярные</option><option value="price-up">Сначала дешевле</option><option value="price-down">Сначала дороже</option><option value="name">По названию</option></select>
  </aside><div className="catalog-results"><div className="catalog-toolbar"><p aria-live="polite">Найдено моделей: {visible.length}</p><span>Цены указаны для учебного макета</span></div>{visible.length ? <div className="product-grid">{visible.map(product => <ProductCard key={product.id} product={product} onQuickView={openQuick} />)}</div> : <p className="empty-state">По этим параметрам кроссовки не найдены. Измени фильтры и попробуй ещё раз.</p>}<Compare products={products} /></div>{modal}</>;
}

function ProductDetail({ products }) {
  const id = Number(new URLSearchParams(location.search).get('id'));
  const product = products.find(item => item.id === id) || products[0];
  const recent = useStored(RECENT_KEY);
  const [shareStatus, setShareStatus] = useState('');
  const [openQuick, modal] = useQuickView();
  useEffect(() => { if (product) write(RECENT_KEY, [product.id, ...read(RECENT_KEY).filter(value => value !== product.id)].slice(0, 4)); }, [product?.id]);
  if (!product) return null;
  const related = products.filter(item => item.id !== product.id && item.kind === product.kind).slice(0, 3);
  const seen = recent.filter(value => value !== product.id).map(value => products.find(item => item.id === value)).filter(Boolean);
  const rows = [['Назначение', product.category], ['Цвет', product.color], ['Материал верха', product.material], ['Особенности конструкции', product.weight], ['Посадка', product.fit], ['Размеры в наличии', product.sizes.join(', ')]];
  const copyLink = async () => { try { await navigator.clipboard.writeText(location.href); setShareStatus('Ссылка скопирована'); } catch { setShareStatus('Скопируйте адрес страницы из браузера'); } };
  return <><div className="product-detail-image"><img src={product.image} alt={product.imageAlt} width="800" height="650" /></div><div className="product-detail-copy"><span className="eyebrow">PACE / {String(product.id + 1).padStart(2, '0')} · {product.brand} · {product.category.toUpperCase()}</span><h1>{product.name}</h1><p className="product-detail-color">{product.color}</p><p className="product-description">{product.description}</p><div className="detail-price"><ProductPrice product={product} /></div><p>{product.stock > 0 ? `В наличии: ${product.stock} пар` : 'Нет в наличии'}</p><div className="detail-sizes"><span>Размеры:</span> {product.sizes.join(' · ')}</div><ProductActions product={product} /><button className="button button-dark" type="button" disabled={product.stock < 1} onClick={() => addCart(product.id)}>В корзину</button> <a className="button button-dark" href={`order.html?product=${product.id}`}>Оставить заявку →</a><button className="react-share" type="button" onClick={copyLink}>Скопировать ссылку ↗</button><span role="status" className="react-share-status">{shareStatus}</span><p className="product-note">Наличие и подходящий размер уточним по телефону.</p></div><section className="specs-section"><span className="eyebrow">ХАРАКТЕРИСТИКИ</span><h2>Подробности модели</h2><div className="table-wrapper" tabIndex="0" aria-label="Таблица характеристик модели"><table className="product-table"><caption className="sr-only">Характеристики модели {product.name}</caption><tbody>{rows.map(([label, value]) => <tr key={label}><th scope="row">{label}</th><td>{value}</td></tr>)}</tbody></table></div></section>{related.length > 0 && <section className="react-related"><span className="eyebrow">ПОХОЖИЕ ПАРЫ</span><h2>Может понравиться</h2><div className="product-grid">{related.map(item => <ProductCard key={item.id} product={item} onQuickView={openQuick} />)}</div></section>}{seen.length > 0 && <section className="react-related"><span className="eyebrow">ИСТОРИЯ ПРОСМОТРОВ</span><h2>Вы недавно смотрели</h2><div className="product-grid">{seen.map(item => <ProductCard key={item.id} product={item} onQuickView={openQuick} />)}</div></section>}{modal}</>;
}

function Cart({ products }) {
  const cart = useStored(CART_KEY).filter(item => products.some(product => product.id === item.id));
  const updateQuantity = (id, delta) => write(CART_KEY, read(CART_KEY).map(item => item.id === id ? { ...item, quantity: item.quantity + delta } : item).filter(item => item.quantity > 0));
  const remove = id => write(CART_KEY, read(CART_KEY).filter(item => item.id !== id));
  if (!cart.length) return <p className="empty-state">Корзина пока пуста. <a href="catalog.html">Перейти в каталог →</a></p>;
  const total = cart.reduce((sum, item) => sum + price(products.find(product => product.id === item.id)) * item.quantity, 0);
  return <><div className="cart-list">{cart.map(item => { const product = products.find(entry => entry.id === item.id); return <article className="cart-item" key={item.id}><img src={product.image} alt="" width="120" height="100" /><div><h2>{product.name}</h2><p>{money(price(product))} · Количество: <button type="button" onClick={() => updateQuantity(item.id, -1)} aria-label={`Уменьшить количество ${product.name}`}>−</button> {item.quantity} <button type="button" onClick={() => updateQuantity(item.id, 1)} aria-label={`Увеличить количество ${product.name}`}>+</button></p></div><button type="button" onClick={() => remove(item.id)}>Удалить</button></article>; })}</div><div className="cart-total"><strong>Итого: {money(total)}</strong><a className="button button-dark" href="order.html">Оформить заявку →</a></div></>;
}

function CartBadge() {
  const cart = useStored(CART_KEY);
  return <>{cart.reduce((sum, item) => sum + item.quantity, 0)}</>;
}

async function loadProducts() {
  if (!window.PACE_CATALOG_URL) return window.PACE_PRODUCTS || [];
  const response = await fetch(window.PACE_CATALOG_URL);
  if (!response.ok) throw new Error(`Catalog request failed: ${response.status}`);
  return response.json();
}

loadProducts().then(products => {
  const mount = (selector, component) => { const node = document.querySelector(selector); if (node) createRoot(node).render(component); };
  mount('[data-featured]', <Featured products={products} />);
  mount('[data-react-catalog]', <Catalog products={products} />);
  mount('[data-product]', <ProductDetail products={products} />);
  mount('[data-cart]', <Cart products={products} />);
  document.querySelectorAll('[data-cart-count]').forEach(node => createRoot(node).render(<CartBadge />));
}).catch(error => {
  console.error('PACE: не удалось загрузить каталог', error);
  const main = document.querySelector('main');
  if (main) { const message = document.createElement('p'); message.className = 'container empty-state'; message.setAttribute('role', 'alert'); message.textContent = 'Не удалось загрузить каталог. Обновите страницу или проверьте сервер.'; main.prepend(message); }
});
