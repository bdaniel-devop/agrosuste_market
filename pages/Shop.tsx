
import React, { useState, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CATEGORIES, MOZ_GEOGRAPHY } from '../constants';
import { Product, User, UserRole } from '../types';
import { useLanguage } from '../LanguageContext';
import { ShoppingCart, MapPin, Package, Leaf, Store, SlidersHorizontal, X, Plus, ChevronLeft, ChevronRight } from 'lucide-react';

const ENTITY_META: Record<string, { label: string; color: string; bg: string }> = {
  individual:        { label: 'Produtor Individual', color: '#2E7D32', bg: '#E8F5E9' },
  associacao:        { label: 'Associação',          color: '#0277BD', bg: '#E1F5FE' },
  cooperativa:       { label: 'Cooperativa',         color: '#00695C', bg: '#E0F2F1' },
  empresa:           { label: 'Empresa',             color: '#6A1B9A', bg: '#F3E5F5' },
  ong_internacional: { label: 'ONG Internacional',   color: '#E65100', bg: '#FFF3E0' },
  outro:             { label: 'Entidade',            color: '#455A64', bg: '#ECEFF1' },
};

const ROLE_META: Record<string, { label: string; color: string; bg: string }> = {
  produtor:             { label: 'Produtor',             color: '#2E7D32', bg: '#E8F5E9' },
  administrador:        { label: 'Administrador',        color: '#5D4037', bg: '#EFEBE9' },
  transportador:        { label: 'Transportador',        color: '#1565C0', bg: '#E3F2FD' },
  parceiro_estrategico: { label: 'Parceiro Estratégico', color: '#6A1B9A', bg: '#F3E5F5' },
  extensionista:        { label: 'Extensionista',        color: '#00695C', bg: '#E0F2F1' },
};

const CERT_LABELS: Record<string, string> = {
  '1': 'Secagem Natural', '2': 'Rastreável', '3': 'Orgânico',
  '4': 'Regenerativo',    '5': 'Nativo',     '6': 'Agro-Tech',
};

interface ProducerGroup {
  key: string;
  isAdmin: boolean;
  name: string;
  fullName: string;
  role: string;
  entityType?: string;
  logo?: string;
  province?: string;
  products: Product[];
}

interface ShopProps {
  addToCart: (p: Product) => void;
  products: Product[];
  sellers: User[];
}

const Shop: React.FC<ShopProps> = ({ addToCart, products, sellers }) => {
  const { t } = useLanguage();
  const [searchParams] = useSearchParams();
  const initCat = searchParams.get('category');

  const [selectedCategories, setSelectedCategories] = useState<string[]>(initCat ? [initCat] : []);
  const [priceMin, setPriceMin] = useState('');
  const [priceMax, setPriceMax] = useState('');
  const [sortBy, setSortBy] = useState('featured');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const scrollRefs = React.useRef<Map<string, HTMLDivElement>>(new Map());
  const scrollGroup = (key: string, dir: 'left' | 'right') => {
    const el = scrollRefs.current.get(key);
    if (el) el.scrollBy({ left: dir === 'right' ? 260 : -260, behavior: 'smooth' });
  };

  const toggleCategory = (id: string) => {
    setSelectedCategories(prev => prev.includes(id) ? prev.filter(c => c !== id) : [...prev, id]);
  };

  const filtered = useMemo(() => products.filter(p => {
    const catOk = selectedCategories.length === 0 || selectedCategories.includes(p.categoryId);
    const minOk = !priceMin || p.price >= Number(priceMin);
    const maxOk = !priceMax || p.price <= Number(priceMax);
    return catOk && minOk && maxOk;
  }), [products, selectedCategories, priceMin, priceMax]);

  const sorted = useMemo(() => [...filtered].sort((a, b) => {
    if (sortBy === 'price_asc') return a.price - b.price;
    if (sortBy === 'price_desc') return b.price - a.price;
    if (sortBy === 'name') return a.name.localeCompare(b.name);
    return 0;
  }), [filtered, sortBy]);

  const productGroups = useMemo((): ProducerGroup[] => {
    if (sorted.length === 0) return [];
    const map = new Map<string, ProducerGroup>();
    sorted.forEach(p => {
      const profile = sellers.find(s => s.id === p.producerId);
      const key = p.producerId || '__agrosuste__';
      if (!map.has(key)) {
        const noProfile = !profile;
        const hasEntity = !!(profile?.entityName);
        const displayName = noProfile
          ? 'AgroSuste Market'
          : (profile.entityName || profile.fullName || 'AgroSuste Market');
        const isPlatform = noProfile || (profile.role === UserRole.ADMIN && !hasEntity);
        map.set(key, {
          key, isAdmin: isPlatform,
          name: displayName,
          fullName: profile?.fullName || '',
          role: profile?.role || UserRole.ADMIN,
          entityType: profile?.entityType as string | undefined,
          logo: profile?.logo,
          province: profile?.province,
          products: [],
        });
      }
      map.get(key)!.products.push(p);
    });
    return [...map.values()].sort((a, b) => {
      if (a.isAdmin && !b.isAdmin) return -1;
      if (!a.isAdmin && b.isAdmin) return 1;
      return b.products.length - a.products.length;
    });
  }, [sorted, sellers]);

  const hasFilters = selectedCategories.length > 0 || !!priceMin || !!priceMax;
  const totalGroups = productGroups.length;

  const FiltersPanel = () => (
    <div className="space-y-6">
      {/* Categorias */}
      <div>
        <h3 className="font-poppins font-bold text-[10px] text-[#9A9080] uppercase tracking-[0.20em] mb-4">Categorias</h3>
        <div className="space-y-3">
          {CATEGORIES.map(cat => (
            <label key={cat.id} className="flex items-center gap-2.5 cursor-pointer group">
              <input
                type="checkbox"
                checked={selectedCategories.includes(cat.id)}
                onChange={() => toggleCategory(cat.id)}
                className="w-4 h-4 rounded accent-[#1A1A1A]"
              />
              <span className="text-[13px] text-[#3D3020] font-medium group-hover:text-[#1A1A1A] transition-colors leading-tight">
                {cat.icon} {t(cat.name as any)}
              </span>
            </label>
          ))}
        </div>
      </div>

      <div style={{ height: '1px', background: '#C8C0B0' }} />

      {/* Preço */}
      <div>
        <h3 className="font-poppins font-bold text-[10px] text-[#9A9080] uppercase tracking-[0.20em] mb-4">Intervalo de Preço</h3>
        <div className="flex items-center gap-2">
          <input
            type="number"
            placeholder="MÍN"
            value={priceMin}
            onChange={e => setPriceMin(e.target.value)}
            className="w-full text-[12px] font-medium border border-[#C8C0B0] rounded-lg px-3 py-2 outline-none focus:border-[#1A1A1A] bg-white/70"
          />
          <span className="text-[#C0B8A8] text-sm font-bold">—</span>
          <input
            type="number"
            placeholder="MÁX"
            value={priceMax}
            onChange={e => setPriceMax(e.target.value)}
            className="w-full text-[12px] font-medium border border-[#C8C0B0] rounded-lg px-3 py-2 outline-none focus:border-[#1A1A1A] bg-white/70"
          />
        </div>
      </div>

      {hasFilters && (
        <button
          onClick={() => { setSelectedCategories([]); setPriceMin(''); setPriceMax(''); }}
          className="w-full flex items-center justify-center gap-2 py-2 rounded-lg border border-[#C8C0B0] text-[#7A7060] font-bold text-[11px] hover:bg-[#E8E3DB] transition-colors uppercase tracking-wider"
        >
          <X size={11} /> Limpar filtros
        </button>
      )}
    </div>
  );

  return (
    <div className="min-h-screen" style={{ background: '#F4F1EB' }}>

      {/* ── Mobile filters overlay ── */}
      {mobileFiltersOpen && (
        <>
          <div className="lg:hidden fixed inset-0 bg-black/40 z-[90]" onClick={() => setMobileFiltersOpen(false)} />
          <div className="lg:hidden fixed bottom-0 left-0 right-0 z-[91] rounded-t-3xl p-6 max-h-[80vh] overflow-y-auto shadow-2xl" style={{ background: '#F4F1EB' }}>
            <div className="flex items-center justify-between mb-5">
              <span className="font-poppins font-bold text-[#1C1C1C] text-[16px]">Filtros</span>
              <button onClick={() => setMobileFiltersOpen(false)} className="w-8 h-8 rounded-full bg-[#E8E3DB] flex items-center justify-center">
                <X size={16} />
              </button>
            </div>
            <FiltersPanel />
          </div>
        </>
      )}

      <div className="max-w-[1320px] mx-auto px-5 xl:px-8 py-12">
        <div className="flex gap-8">

          {/* ─── Sidebar (desktop) ─── */}
          <aside className="w-56 flex-shrink-0 hidden lg:block">
            <div className="sticky top-[88px]">
              <FiltersPanel />
            </div>
          </aside>

          {/* ─── Main Content ─── */}
          <div className="flex-grow min-w-0">

            {/* ── Page header ── */}
            <div className="mb-10">
              <div className="flex items-start justify-between gap-4 mb-6">
                <div>
                  <h1 className="font-poppins font-bold text-[#1A1A1A] leading-tight mb-2" style={{ fontSize: 'clamp(28px, 3.5vw, 44px)' }}>
                    {t('shop_curated')}
                  </h1>
                  <p className="text-[#7A7060] text-[14px] leading-relaxed max-w-lg">
                    {t('shop_curated_desc')}
                  </p>
                </div>
                <button
                  onClick={() => setMobileFiltersOpen(true)}
                  className="lg:hidden flex-shrink-0 flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#D8D0C3] bg-white/70 text-[#3D3D3D] font-semibold text-[13px]"
                >
                  <SlidersHorizontal size={14} />
                  Filtros
                  {hasFilters && <span className="w-4 h-4 bg-[#1A1A1A] text-white text-[9px] font-black rounded-full flex items-center justify-center">{selectedCategories.length + (priceMin ? 1 : 0) + (priceMax ? 1 : 0)}</span>}
                </button>
              </div>

              <div className="flex items-center justify-between flex-wrap gap-3 pb-5 border-b border-[#D8D0C3]">
                <span className="text-[13px] text-[#7A7060]">
                  <strong className="text-[#1A1A1A] font-semibold">{totalGroups}</strong> {totalGroups === 1 ? 'curadoria encontrada' : 'curadorias encontradas'}
                  {hasFilters && <span className="ml-3 px-2.5 py-0.5 bg-[#1A1A1A] text-white text-[9px] font-bold rounded-full">Filtros activos</span>}
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-[#9A9060] font-medium uppercase tracking-[0.1em]">Ordenar</span>
                  <select
                    value={sortBy}
                    onChange={e => setSortBy(e.target.value)}
                    className="text-[13px] font-semibold text-[#1A1A1A] border border-[#D8D0C3] rounded-lg px-3 py-1.5 outline-none focus:border-[#1A1A1A] bg-white/80"
                  >
                    <option value="featured">Destaques da Temporada</option>
                    <option value="price_asc">{t('shop_sort_price_asc')}</option>
                    <option value="price_desc">{t('shop_sort_price_desc')}</option>
                    <option value="name">{t('shop_sort_name')}</option>
                  </select>
                </div>
              </div>
            </div>

            {/* ── Active category chips ── */}
            {selectedCategories.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-8">
                {selectedCategories.map(id => {
                  const cat = CATEGORIES.find(c => c.id === id);
                  if (!cat) return null;
                  return (
                    <button key={id} onClick={() => toggleCategory(id)}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#1A1A1A] text-white text-[11px] font-bold hover:bg-[#333] transition-colors"
                    >
                      {cat.icon} {t(cat.name as any)} <X size={11} />
                    </button>
                  );
                })}
              </div>
            )}

            {/* ── Product groups ── */}
            {productGroups.length > 0 ? (
              <div className="space-y-14">
                {productGroups.map(group => {
                  const entityMeta = group.entityType ? ENTITY_META[group.entityType] : null;
                  const initials = group.name.split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase();
                  const typeLine = [
                    group.isAdmin ? 'PLATAFORMA OFICIAL' : (entityMeta?.label.toUpperCase() || 'PRODUTOR LOCAL'),
                    group.province?.toUpperCase() || 'MOÇAMBIQUE',
                  ].join(' · ');
                  const ctaLabel = group.isAdmin ? 'VER TODOS OS PRODUTOS' : 'EXPLORAR CATÁLOGO COMPLETO';

                  return (
                    <div key={group.key}>
                      {/* ─── Producer header — minimal text style ─── */}
                      <div className="flex items-end justify-between mb-5 pb-4" style={{ borderBottom: '1px solid #C8C0B0' }}>
                        <div>
                          <h3 className="font-poppins font-bold text-[#1A1A1A] mb-1" style={{ fontSize: 'clamp(18px, 2vw, 22px)' }}>
                            {group.name}
                          </h3>
                          <p className="text-[#9A9080] text-[10px] font-bold uppercase tracking-[0.14em]">
                            {group.name.toUpperCase()} · {typeLine}
                          </p>
                        </div>
                        <div className="flex items-center gap-3 flex-shrink-0">
                          <button onClick={() => scrollGroup(group.key, 'left')}
                            className="w-8 h-8 rounded-full border border-[#C8C0B0] bg-white/60 flex items-center justify-center hover:bg-white hover:border-[#1A1A1A] transition-all">
                            <ChevronLeft size={14} className="text-[#1A1A1A]" />
                          </button>
                          <button onClick={() => scrollGroup(group.key, 'right')}
                            className="w-8 h-8 rounded-full border border-[#C8C0B0] bg-white/60 flex items-center justify-center hover:bg-white hover:border-[#1A1A1A] transition-all">
                            <ChevronRight size={14} className="text-[#1A1A1A]" />
                          </button>
                          <Link to="/shop" className="text-[#7A7060] text-[10px] font-bold uppercase tracking-[0.1em] hover:text-[#1A1A1A] transition-colors ml-1">
                            {ctaLabel} →
                          </Link>
                        </div>
                      </div>

                      {/* ─── Product cards horizontal scroll ─── */}
                      <div
                        ref={el => { if (el) scrollRefs.current.set(group.key, el); }}
                        className="flex gap-5 overflow-x-auto pb-2 snap-x snap-mandatory"
                        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' } as React.CSSProperties}
                      >
                        {group.products.map(product => (
                          <div
                            key={product.id}
                            className="flex-shrink-0 snap-start bg-white overflow-hidden flex flex-col group/card"
                            style={{ width: '220px', borderRadius: '16px', boxShadow: '0 2px 12px rgba(0,0,0,0.06)', border: '1px solid rgba(200,192,176,0.5)' }}
                          >
                            <Link to={`/product/${product.id}`} className="relative block overflow-hidden" style={{ height: '230px', background: '#EDE9E2' }}>
                              <img
                                src={product.images[0]}
                                alt={product.name}
                                className="w-full h-full object-cover group-hover/card:scale-105 transition-transform duration-500"
                                onError={e => { e.currentTarget.src = 'https://images.unsplash.com/photo-1551754655-cd27e38d2076?auto=format&fit=crop&q=80'; }}
                              />
                              {/* Cert badges bottom of image */}
                              <div className="absolute bottom-3 left-3 flex flex-wrap gap-1.5">
                                <span className="text-[8px] font-black px-2 py-0.5 rounded-full backdrop-blur-sm" style={{ background: 'rgba(255,255,255,0.90)', color: '#1A1A1A', letterSpacing: '0.06em' }}>
                                  {CERT_LABELS[product.categoryId] || 'VERIFICADO'}
                                </span>
                                {group.entityType === 'cooperativa' && (
                                  <span className="text-[8px] font-black px-2 py-0.5 rounded-full backdrop-blur-sm" style={{ background: 'rgba(255,255,255,0.90)', color: '#2E7D32', letterSpacing: '0.06em' }}>FAIR TRADE</span>
                                )}
                                {group.entityType === 'individual' && (
                                  <span className="text-[8px] font-black px-2 py-0.5 rounded-full backdrop-blur-sm" style={{ background: 'rgba(255,255,255,0.90)', color: '#5D4037', letterSpacing: '0.06em' }}>ARTESANAL</span>
                                )}
                                {group.isAdmin && (
                                  <span className="text-[8px] font-black px-2 py-0.5 rounded-full backdrop-blur-sm" style={{ background: 'rgba(255,255,255,0.90)', color: '#1565C0', letterSpacing: '0.06em' }}>NATIVO</span>
                                )}
                              </div>
                              {product.stock <= 0 && (
                                <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                                  <span className="bg-white text-[#1A1A1A] text-[9px] font-black px-3 py-1 rounded-full uppercase tracking-wider">Esgotado</span>
                                </div>
                              )}
                            </Link>

                            <div className="p-4 flex flex-col flex-grow">
                              <Link to={`/product/${product.id}`} className="block mb-auto">
                                <h4 className="font-poppins font-bold text-[#1A1A1A] text-[14px] leading-snug mb-1 line-clamp-2">{product.name}</h4>
                                <p className="text-[#9A9080] text-[11px] italic leading-relaxed line-clamp-2">
                                  {product.description || `Processado em ${group.province || 'Moçambique'} · ${product.unit}`}
                                </p>
                              </Link>
                              <div className="flex items-center justify-between mt-4 pt-3" style={{ borderTop: '1px solid #EDE9E2' }}>
                                <div>
                                  <span className="font-poppins font-bold text-[#1A1A1A] text-[17px]">{product.price.toLocaleString()}</span>
                                  <span className="text-[#9A9080] text-[10px] ml-1.5 uppercase tracking-wide">{product.unit}</span>
                                </div>
                                <button
                                  onClick={() => addToCart(product)}
                                  disabled={product.stock <= 0}
                                  className="w-8 h-8 rounded-full flex items-center justify-center transition-all duration-200 disabled:opacity-30 hover:scale-110 active:scale-95"
                                  style={{ background: '#1A1A1A', color: 'white' }}
                                  title={t('add_to_cart')}
                                >
                                  <Plus size={14} />
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-24 text-center">
                <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-5" style={{ background: '#E8E3DB', border: '1px solid #D8D0C3' }}>
                  <Store size={28} className="text-[#9A9080]" />
                </div>
                <h3 className="font-poppins font-bold text-[#1A1A1A] text-xl mb-2">
                  {hasFilters ? t('shop_no_products') : 'Nenhum produto disponível'}
                </h3>
                <p className="text-[#7A7060] text-sm mb-6">
                  {hasFilters ? t('shop_adjust_filters') : 'Os produtores estão a preparar as suas colheitas.'}
                </p>
                {hasFilters && (
                  <button onClick={() => { setSelectedCategories([]); setPriceMin(''); setPriceMax(''); }}
                    className="text-[#1A1A1A] font-bold text-sm underline hover:no-underline">
                    {t('shop_clear_filters')}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Shop;
