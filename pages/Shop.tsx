
import React, { useState, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CATEGORIES, MOZ_GEOGRAPHY } from '../constants';
import { Product, User, UserRole } from '../types';
import { useLanguage } from '../LanguageContext';
import { ShoppingCart, MapPin, Package, Leaf, Store, SlidersHorizontal, X, ChevronDown, ChevronUp } from 'lucide-react';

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
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(new Set());

  const toggleCategory = (id: string) => {
    setSelectedCategories(prev => prev.includes(id) ? prev.filter(c => c !== id) : [...prev, id]);
  };

  const toggleGroup = (key: string) => {
    setCollapsedGroups(prev => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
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
  const totalProducers = productGroups.filter(g => !g.isAdmin).length;

  const FiltersPanel = () => (
    <div className="space-y-4">
      {/* Categorias */}
      <div className="bg-white rounded-2xl border border-[#EBEBEB] p-5">
        <h3 className="font-poppins font-bold text-[10px] text-[#9A9A9A] uppercase tracking-[0.18em] mb-4">{t('shop_cat_header')}</h3>
        <div className="space-y-2.5">
          {CATEGORIES.map(cat => (
            <label key={cat.id} className="flex items-center gap-2.5 cursor-pointer group">
              <input
                type="checkbox"
                checked={selectedCategories.includes(cat.id)}
                onChange={() => toggleCategory(cat.id)}
                className="w-4 h-4 rounded accent-[#2E7D32]"
              />
              <span className="text-[13px] text-[#3D3D3D] font-medium group-hover:text-[#2E7D32] transition-colors leading-tight">
                {cat.icon} {t(cat.name as any)}
              </span>
            </label>
          ))}
        </div>
      </div>

      {/* Preço */}
      <div className="bg-white rounded-2xl border border-[#EBEBEB] p-5">
        <h3 className="font-poppins font-bold text-[10px] text-[#9A9A9A] uppercase tracking-[0.18em] mb-4">{t('shop_price_range_header')}</h3>
        <div className="flex items-center gap-2">
          <input
            type="number"
            placeholder={t('shop_price_min')}
            value={priceMin}
            onChange={e => setPriceMin(e.target.value)}
            className="w-full text-[12px] font-medium border border-[#E0E0E0] rounded-xl px-3 py-2 outline-none focus:border-[#2E7D32] bg-[#FAFAFA]"
          />
          <span className="text-[#C0C0C0] text-sm font-bold">—</span>
          <input
            type="number"
            placeholder={t('shop_price_max')}
            value={priceMax}
            onChange={e => setPriceMax(e.target.value)}
            className="w-full text-[12px] font-medium border border-[#E0E0E0] rounded-xl px-3 py-2 outline-none focus:border-[#2E7D32] bg-[#FAFAFA]"
          />
        </div>
      </div>

      {hasFilters && (
        <button
          onClick={() => { setSelectedCategories([]); setPriceMin(''); setPriceMax(''); }}
          className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border border-red-200 bg-red-50 text-red-500 font-bold text-[12px] hover:bg-red-100 transition-colors"
        >
          <X size={13} /> Limpar filtros
        </button>
      )}
    </div>
  );

  return (
    <div className="bg-[#FAFAF8] min-h-screen">

      {/* ── Mobile filters overlay ── */}
      {mobileFiltersOpen && (
        <>
          <div className="lg:hidden fixed inset-0 bg-black/40 z-[90]" onClick={() => setMobileFiltersOpen(false)} />
          <div className="lg:hidden fixed bottom-0 left-0 right-0 z-[91] bg-[#FAFAF8] rounded-t-3xl p-6 max-h-[80vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between mb-5">
              <span className="font-poppins font-bold text-[#1C1C1C] text-[16px]">Filtros</span>
              <button onClick={() => setMobileFiltersOpen(false)} className="w-8 h-8 rounded-full bg-[#F0F0F0] flex items-center justify-center">
                <X size={16} />
              </button>
            </div>
            <FiltersPanel />
          </div>
        </>
      )}

      <div className="max-w-[1320px] mx-auto px-5 xl:px-8 py-10">
        <div className="flex gap-7">

          {/* ─── Sidebar (desktop) ─── */}
          <aside className="w-60 flex-shrink-0 hidden lg:block">
            <div className="sticky top-[88px]">
              <FiltersPanel />
            </div>
          </aside>

          {/* ─── Main Content ─── */}
          <div className="flex-grow min-w-0">

            {/* ── Page header ── */}
            <div className="mb-8">
              <div className="flex items-start justify-between gap-4 mb-4">
                <div>
                  <h1 className="font-poppins font-bold text-[#1C1C1C] text-[26px] md:text-[32px] leading-tight mb-1">
                    {t('shop_curated')}
                  </h1>
                  <p className="text-[#6D6D6D] text-[13px] leading-relaxed">
                    {t('shop_curated_desc')}
                  </p>
                </div>
                {/* Mobile filter button */}
                <button
                  onClick={() => setMobileFiltersOpen(true)}
                  className="lg:hidden flex-shrink-0 flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#E0E0E0] bg-white text-[#3D3D3D] font-semibold text-[13px] hover:border-[#2E7D32] hover:text-[#2E7D32] transition-colors"
                >
                  <SlidersHorizontal size={14} />
                  Filtros
                  {hasFilters && <span className="w-4 h-4 bg-[#2E7D32] text-white text-[9px] font-black rounded-full flex items-center justify-center">{selectedCategories.length + (priceMin ? 1 : 0) + (priceMax ? 1 : 0)}</span>}
                </button>
              </div>

              {/* Stats bar */}
              <div className="flex items-center justify-between flex-wrap gap-3 pb-5 border-b border-[#F0F0F0]">
                <div className="flex items-center gap-4 flex-wrap">
                  <span className="text-[13px] text-[#6D6D6D]">
                    <strong className="text-[#1C1C1C] font-semibold">{sorted.length}</strong> produtos
                    {totalProducers > 0 && (
                      <> · <strong className="text-[#1C1C1C] font-semibold">{totalProducers}</strong> {totalProducers === 1 ? 'produtor' : 'produtores'}</>
                    )}
                  </span>
                  {hasFilters && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#FFF3E0] text-[#E65100] text-[10px] font-bold rounded-full border border-[#FFE0B2]">
                      Filtros activos
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[12px] text-[#9A9A9A] font-medium">{t('shop_sort_by')}</span>
                  <select
                    value={sortBy}
                    onChange={e => setSortBy(e.target.value)}
                    className="text-[13px] font-semibold text-[#1C1C1C] border border-[#E0E0E0] rounded-lg px-3 py-1.5 outline-none focus:border-[#2E7D32] bg-white"
                  >
                    <option value="featured">{t('shop_sort_featured')}</option>
                    <option value="price_asc">{t('shop_sort_price_asc')}</option>
                    <option value="price_desc">{t('shop_sort_price_desc')}</option>
                    <option value="name">{t('shop_sort_name')}</option>
                  </select>
                </div>
              </div>
            </div>

            {/* ── Active category chips ── */}
            {selectedCategories.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-6">
                {selectedCategories.map(id => {
                  const cat = CATEGORIES.find(c => c.id === id);
                  if (!cat) return null;
                  return (
                    <button
                      key={id}
                      onClick={() => toggleCategory(id)}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#E8F5E9] border border-[#2E7D32]/25 text-[#2E7D32] text-[11px] font-bold hover:bg-[#C8E6C9] transition-colors"
                    >
                      {cat.icon} {t(cat.name as any)} <X size={11} />
                    </button>
                  );
                })}
              </div>
            )}

            {/* ── Product groups ── */}
            {productGroups.length > 0 ? (
              <div className="space-y-10">
                {productGroups.map(group => {
                  const entityMeta = group.entityType ? ENTITY_META[group.entityType] : null;
                  const initials = group.name.split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase();
                  const isCollapsed = collapsedGroups.has(group.key);

                  return (
                    <div key={group.key}>

                      {/* Producer header */}
                      {group.isAdmin ? (
                        <div
                          className="relative overflow-hidden rounded-2xl p-5 md:p-6 mb-5 flex flex-col sm:flex-row sm:items-center gap-4 cursor-pointer"
                          style={{ background: 'linear-gradient(135deg, #1B5E20 0%, #2E7D32 55%, #33691E 100%)', boxShadow: '0 6px 28px rgba(27,94,32,0.25)' }}
                          onClick={() => toggleGroup(group.key)}
                        >
                          <div className="absolute inset-0 pointer-events-none" style={{ backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.12) 1px, transparent 1px)', backgroundSize: '22px 22px', opacity: 0.25 }} />
                          <div className="absolute top-[-40px] right-[5%] w-[220px] h-[220px] rounded-full pointer-events-none" style={{ background: 'radial-gradient(circle, rgba(110,217,115,0.18) 0%, transparent 70%)' }} />

                          <div className="relative flex items-center gap-4 flex-1 min-w-0">
                            <div className="flex-shrink-0 w-12 h-12 rounded-2xl bg-white/15 border border-white/30 flex items-center justify-center shadow-md">
                              <Leaf size={22} className="text-white" />
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 mb-1 flex-wrap">
                                <h3 className="font-poppins font-bold text-white text-[16px] leading-tight">{group.name}</h3>
                                <span className="px-2.5 py-0.5 rounded-full bg-white/18 border border-white/28 text-[9px] font-black text-white uppercase tracking-wider">✓ Plataforma Oficial</span>
                              </div>
                              <div className="flex items-center gap-3 flex-wrap">
                                <span className="flex items-center gap-1 text-[#A5D6A7] text-[11px] font-semibold">
                                  <Package size={11} /> {group.products.length} {group.products.length === 1 ? 'produto' : 'produtos'}
                                </span>
                                <span className="flex items-center gap-1 text-white/55 text-[11px]">
                                  <MapPin size={11} /> Moçambique
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="relative flex-shrink-0 text-white/70">
                            {isCollapsed ? <ChevronDown size={20} /> : <ChevronUp size={20} />}
                          </div>
                        </div>
                      ) : (
                        <div
                          className="bg-white rounded-2xl border border-[#EBEBEB] p-5 md:p-6 mb-5 flex flex-col sm:flex-row sm:items-center gap-4 hover:shadow-[0_4px_20px_rgba(0,0,0,0.06)] hover:border-[#2E7D32]/20 transition-all duration-300 cursor-pointer"
                          style={{ borderLeft: '4px solid #2E7D32' }}
                          onClick={() => toggleGroup(group.key)}
                        >
                          <div className="flex-shrink-0 w-12 h-12 rounded-2xl overflow-hidden bg-[#F3F8F3] border border-[#E0EEE0] flex items-center justify-center shadow-sm">
                            {group.logo ? (
                              <img src={group.logo} alt={group.name} className="w-full h-full object-cover" />
                            ) : (
                              <span className="font-poppins font-black text-[16px] text-[#2E7D32]">{initials}</span>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1 flex-wrap">
                              <h3 className="font-poppins font-bold text-[#1C1C1C] text-[15px] leading-tight">{group.name}</h3>
                              {entityMeta && (
                                <span className="px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider" style={{ background: entityMeta.bg, color: entityMeta.color }}>
                                  {entityMeta.label}
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-3 flex-wrap">
                              <span className="flex items-center gap-1 text-[#2E7D32] text-[11px] font-semibold">
                                <Package size={11} /> {group.products.length} {group.products.length === 1 ? 'produto' : 'produtos'}
                              </span>
                              {group.province && (
                                <>
                                  <span className="text-[#D0D0D0] text-[10px]">·</span>
                                  <span className="flex items-center gap-1 text-[#888] text-[11px]">
                                    <MapPin size={11} /> {group.province}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                          <div className="flex-shrink-0 text-[#AAAAAA]">
                            {isCollapsed ? <ChevronDown size={18} /> : <ChevronUp size={18} />}
                          </div>
                        </div>
                      )}

                      {/* Product grid (collapsible) */}
                      {!isCollapsed && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                          {group.products.map(product => (
                            <div key={product.id} className="group bg-white rounded-2xl border border-[#EBEBEB] overflow-hidden hover:shadow-[0_10px_32px_rgba(0,0,0,0.08)] hover:-translate-y-1 transition-all duration-300 flex flex-col">
                              <Link to={`/product/${product.id}`} className="block relative overflow-hidden bg-[#F5F5F0]" style={{ height: '200px' }}>
                                <img
                                  src={product.images[0]}
                                  alt={product.name}
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                  onError={e => { e.currentTarget.src = 'https://images.unsplash.com/photo-1551754655-cd27e38d2076?auto=format&fit=crop&q=80'; }}
                                />
                                <div className="absolute top-3 left-3">
                                  <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-white/92 backdrop-blur-sm text-[#2E7D32] shadow-sm border border-[#E8F5E9]">
                                    {CERT_LABELS[product.categoryId] || t('shop_verified')}
                                  </span>
                                </div>
                                {product.stock <= 0 && (
                                  <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                                    <span className="bg-red-600 text-white text-[11px] font-bold px-3 py-1.5 rounded-full">{t('shop_out_of_stock')}</span>
                                  </div>
                                )}
                              </Link>
                              <div className="p-4 flex flex-col flex-grow">
                                <Link to={`/product/${product.id}`} className="block mb-auto">
                                  <h3 className="font-poppins font-bold text-[#1C1C1C] text-[14px] leading-snug mb-1 group-hover:text-[#2E7D32] transition-colors line-clamp-2">
                                    {product.name}
                                  </h3>
                                  <p className="text-[#B0B0B0] text-[10px] font-semibold uppercase tracking-widest mb-3">
                                    {product.unit}
                                  </p>
                                  {/* Seller identity tag */}
                                  <div className="pt-3 border-t border-[#F0F0F0]">
                                    <div className="flex items-start gap-2.5">
                                      {/* Avatar */}
                                      <div
                                        className="w-10 h-10 rounded-xl flex items-center justify-center overflow-hidden flex-shrink-0 shadow-sm"
                                        style={group.isAdmin
                                          ? { background: 'linear-gradient(135deg,#1B5E20,#2E7D32)', border: '2px solid #1B5E20' }
                                          : { background: '#F0FAF0', border: '2px solid #CCE8CC' }}
                                      >
                                        {group.logo
                                          ? <img src={group.logo} alt="" className="w-full h-full object-cover" />
                                          : group.isAdmin
                                            ? <span className="text-white text-[14px]">🌿</span>
                                            : <span className="font-black text-[13px] text-[#2E7D32]">{initials.slice(0, 2)}</span>
                                        }
                                      </div>
                                      {/* Info */}
                                      <div className="min-w-0 flex-1">
                                        <p className="text-[12px] font-bold text-[#1A1A1A] truncate leading-tight mb-1.5">
                                          {group.isAdmin ? 'AgroSuste Market' : group.name}
                                        </p>
                                        <div className="flex flex-wrap gap-1">
                                          {group.isAdmin ? (
                                            <span className="inline-flex items-center gap-1 text-[9px] font-black px-2 py-0.5 rounded-full bg-[#E8F5E9] text-[#1B5E20]">✓ Plataforma Oficial</span>
                                          ) : (
                                            <>
                                              {entityMeta && (
                                                <span className="text-[9px] font-black px-2 py-0.5 rounded-full" style={{ background: entityMeta.bg, color: entityMeta.color }}>
                                                  {entityMeta.label}
                                                </span>
                                              )}
                                              {ROLE_META[group.role] && (
                                                <span className="text-[9px] font-bold px-2 py-0.5 rounded-full" style={{ background: ROLE_META[group.role].bg, color: ROLE_META[group.role].color }}>
                                                  {ROLE_META[group.role].label}
                                                </span>
                                              )}
                                            </>
                                          )}
                                        </div>
                                        {!group.isAdmin && group.fullName && group.fullName !== group.name && (
                                          <p className="text-[10px] text-[#888] mt-1.5 truncate">
                                            Registado por{' '}
                                            <span className="font-semibold text-[#555]">{group.fullName}</span>
                                          </p>
                                        )}
                                        {!group.isAdmin && group.province && (
                                          <p className="text-[9px] text-[#AAAAAA] mt-0.5 flex items-center gap-1 truncate">
                                            <MapPin size={9} /> {group.province}
                                          </p>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                </Link>
                                <div className="flex items-center justify-between mt-3">
                                  <Link to={`/product/${product.id}`} className="font-poppins font-bold text-[#2E7D32] text-[16px]">
                                    {product.price.toLocaleString()}
                                    <span className="text-[10px] font-semibold text-[#A0A0A0] ml-1">MZN</span>
                                  </Link>
                                  <button
                                    onClick={() => addToCart(product)}
                                    disabled={product.stock <= 0}
                                    className="w-8 h-8 bg-[#E8F5E9] hover:bg-[#2E7D32] text-[#2E7D32] hover:text-white rounded-full flex items-center justify-center transition-all duration-200 disabled:opacity-30 disabled:cursor-not-allowed"
                                    title={t('add_to_cart')}
                                  >
                                    <ShoppingCart size={14} />
                                  </button>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-24 text-center">
                <div className="w-16 h-16 rounded-2xl bg-[#F3F8F3] border border-[#E0EEE0] flex items-center justify-center mb-5">
                  <Store size={28} className="text-[#A5D6A7]" />
                </div>
                <h3 className="font-poppins font-bold text-[#1C1C1C] text-xl mb-2">
                  {hasFilters ? t('shop_no_products') : 'Nenhum produto disponível'}
                </h3>
                <p className="text-[#6D6D6D] text-sm mb-6">
                  {hasFilters ? t('shop_adjust_filters') : 'Os produtores estão a preparar as suas colheitas.'}
                </p>
                {hasFilters && (
                  <button
                    onClick={() => { setSelectedCategories([]); setPriceMin(''); setPriceMax(''); }}
                    className="text-[#2E7D32] font-bold text-sm underline hover:no-underline"
                  >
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
