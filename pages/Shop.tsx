
import React, { useState, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CATEGORIES } from '../constants';
import { Product, User } from '../types';
import { useLanguage } from '../LanguageContext';
import { ShoppingCart, Store, Search, ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';

const CERT_LABELS: Record<string, string> = {
  '1': 'Secagem Natural', '2': 'Rastreável', '3': 'Orgânico',
  '4': 'Regenerativo',    '5': 'Nativo',     '6': 'Agro-Tech',
};

/** Retorna label + cores do papel operacional com base na entidade do vendedor */
function getSellerRoleInfo(seller?: { entityType?: string; role?: string; entityName?: string; fullName?: string })
  : { label: string; color: string; bg: string } {
  if (!seller) return { label: 'Produtor', color: '#2E7D32', bg: '#E8F5E9' };
  const ent = (seller.entityType as string) || '';
  const role = (seller.role as string) || '';
  if (ent === 'ong_internacional') return { label: 'ONG', color: '#B71C1C', bg: '#FFEBEE' };
  if (ent === 'associacao')        return { label: 'Associação', color: '#E65100', bg: '#FFF3E0' };
  if (ent === 'cooperativa')       return { label: 'Cooperativa', color: '#4527A0', bg: '#EDE7F6' };
  if (ent === 'empresa')           return { label: 'Organização', color: '#6A1B9A', bg: '#F3E5F5' };
  if (ent === 'individual') {
    if (role === 'produtor')      return { label: 'Produtor Individual', color: '#2E7D32', bg: '#E8F5E9' };
    if (role === 'extensionista') return { label: 'Extensionista', color: '#00695C', bg: '#E0F2F1' };
    return { label: 'Produtor Local', color: '#388E3C', bg: '#F1F8E9' };
  }
  if (role === 'transportador')        return { label: 'Transportador', color: '#1565C0', bg: '#E3F2FD' };
  if (role === 'parceiro_estrategico') return { label: 'Parceiro Estratégico', color: '#6A1B9A', bg: '#F3E5F5' };
  if (role === 'extensionista')        return { label: 'Extensionista', color: '#00695C', bg: '#E0F2F1' };
  return { label: 'Produtor', color: '#2E7D32', bg: '#E8F5E9' };
}

const ROLE_PILLS = [
  { key: 'todos',       label: 'Todos' },
  { key: 'produtor',    label: 'Produtor' },
  { key: 'vendedor',    label: 'Vendedor' },
  { key: 'logistica',   label: 'Logística' },
  { key: 'organizacao', label: 'Organização' },
  { key: 'ong',         label: 'ONG' },
];

interface ShopProps {
  addToCart: (p: Product) => void;
  products: Product[];
  sellers: User[];
}

const SECTION_SIZE = 4;

const Shop: React.FC<ShopProps> = ({ addToCart, products, sellers }) => {
  const { t } = useLanguage();
  const [searchParams] = useSearchParams();

  const [searchQuery, setSearchQuery] = useState('');
  const [activeRole, setActiveRole] = useState('todos');
  const [sectionPages, setSectionPages] = useState<Record<string, number>>({});

  const getSectionPage = (key: string) => sectionPages[key] ?? 0;
  const setSectionPage = (key: string, page: number) =>
    setSectionPages(prev => ({ ...prev, [key]: page }));

  const getSellerInfo = (producerId?: string) =>
    sellers.find(s => s.id === producerId);

  const getProductRole = (p: Product): string => {
    const seller = getSellerInfo(p.producerId);
    if (!seller) return 'produtor'; // orphan products → plataforma (produtor section)
    const ent = (seller.entityType as string) || '';
    const role = (seller.role as string) || '';
    if (ent === 'ong_internacional')              return 'ong';
    if (ent === 'associacao' || ent === 'cooperativa') return 'associacao';
    if (ent === 'empresa')                        return 'organizacao';
    if (role === 'transportador')                 return 'logistica';
    if (role === 'produtor' || ent === 'individual') return 'produtor';
    return 'vendedor';
  };

  const baseFiltered = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return products.filter(p => {
      if (!q) return true;
      const seller = getSellerInfo(p.producerId);
      const name = seller ? (seller.entityName || seller.fullName || '') : 'AgroSuste Market';
      return p.name.toLowerCase().includes(q) || name.toLowerCase().includes(q);
    });
  }, [products, searchQuery, sellers]);

  const producerProducts  = useMemo(() => baseFiltered.filter(p => getProductRole(p) === 'produtor'),    [baseFiltered, sellers]);
  const associacaoProducts = useMemo(() => baseFiltered.filter(p => getProductRole(p) === 'associacao'), [baseFiltered, sellers]);
  const orgProducts       = useMemo(() => baseFiltered.filter(p => getProductRole(p) === 'organizacao'), [baseFiltered, sellers]);
  const ongProducts       = useMemo(() => baseFiltered.filter(p => getProductRole(p) === 'ong'),         [baseFiltered, sellers]);
  const sellerProducts = useMemo(() =>
    baseFiltered.filter(p => getProductRole(p) === 'vendedor'), [baseFiltered, sellers]);
  const logisticsProducts = useMemo(() =>
    baseFiltered.filter(p => getProductRole(p) === 'logistica'), [baseFiltered, sellers]);

  const roleFiltered = useMemo(() => {
    if (activeRole === 'todos')       return null;
    if (activeRole === 'produtor')    return producerProducts;
    if (activeRole === 'vendedor')    return sellerProducts;
    if (activeRole === 'logistica')   return logisticsProducts;
    if (activeRole === 'organizacao') return [...orgProducts, ...associacaoProducts];
    if (activeRole === 'ong')         return ongProducts;
    return baseFiltered;
  }, [activeRole, producerProducts, sellerProducts, logisticsProducts, orgProducts, associacaoProducts, ongProducts, baseFiltered]);

  const displayProducts: Product[] | null = roleFiltered ?? (searchQuery ? baseFiltered : null);

  const renderCard = (product: Product) => {
    const seller = getSellerInfo(product.producerId);
    const producerName = seller
      ? (seller.entityName || seller.fullName || '')
      : (product.producerName || '');
    const province = seller?.province || '';
    const catLabel = CATEGORIES.find(c => c.id === product.categoryId);
    const roleInfo = getSellerRoleInfo(seller as any);
    return (
      <div key={product.id}
        className="group/card bg-white rounded-2xl overflow-hidden border border-[#EBEBEB] hover:shadow-[0_12px_40px_rgba(0,0,0,0.10)] hover:-translate-y-1 transition-all duration-300 flex flex-col">
        <Link to={`/product/${product.id}`}
          className="block relative overflow-hidden bg-[#F5F5F0]"
          style={{ aspectRatio: '4/3' }}>
          <img
            src={product.images[0]} alt={product.name}
            className="w-full h-full object-cover group-hover/card:scale-105 transition-transform duration-500"
            onError={e => { e.currentTarget.src = 'https://images.unsplash.com/photo-1551754655-cd27e38d2076?auto=format&fit=crop&q=80'; }}
          />
          <div className="absolute top-2.5 left-2.5">
            <span className="text-[9px] font-bold px-2 py-1 rounded-full bg-white/92 backdrop-blur-sm text-[#333] uppercase tracking-wide">
              {catLabel ? catLabel.icon + ' ' + catLabel.name : 'Produto'}
            </span>
          </div>
          {product.stock <= 0 ? (
            <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
              <span className="bg-red-600 text-white text-[9px] font-bold px-2.5 py-1 rounded-full">Esgotado</span>
            </div>
          ) : (
            <div className="absolute bottom-2.5 right-2.5">
              <span className="text-[9px] font-bold px-2 py-1 rounded-full bg-black/50 backdrop-blur-sm text-white">
                {product.stock} em stock
              </span>
            </div>
          )}
        </Link>
        <div className="p-4 flex flex-col flex-grow">
          <p className="text-[#2E7D32] text-[9px] font-black uppercase tracking-[0.18em] mb-1.5">
            {catLabel ? catLabel.name : 'Produto'}
          </p>
          <Link to={`/product/${product.id}`}>
            <h4 className="font-poppins font-bold text-[#1C1C1C] text-[14px] leading-snug mb-1.5 group-hover/card:text-[#2E7D32] transition-colors line-clamp-2">
              {product.name}
            </h4>
          </Link>
          {product.description && (
            <p className="text-[#888] text-[11px] leading-relaxed mb-2 line-clamp-2">{product.description}</p>
          )}
          <div className="flex items-center gap-2 mb-2">
            <span className="text-[10px] font-bold px-2.5 py-1 rounded-full leading-none"
              style={{ background: roleInfo.bg, color: roleInfo.color }}>
              {roleInfo.label}
            </span>
          </div>
          {producerName && (
            <p className="text-[#555] text-[11px] font-semibold mb-0.5 line-clamp-1">
              👤 {producerName}
            </p>
          )}
          {province && (
            <p className="text-[#AAAAAA] text-[10px] mb-3">📍 {province}</p>
          )}
          {!province && producerName && <div className="mb-3" />}
          <div className="flex items-center justify-between mt-auto">
            <div>
              <span className="font-poppins font-bold text-[#2E7D32] text-[16px]">
                {product.price.toLocaleString()}
              </span>
              <span className="text-[10px] font-medium text-[#AAAAAA] ml-1">MZN/{product.unit}</span>
            </div>
            <button
              onClick={e => { e.preventDefault(); addToCart(product); }}
              disabled={product.stock <= 0}
              className="w-9 h-9 rounded-full flex items-center justify-center transition-all active:scale-90 disabled:opacity-30"
              style={{ background: '#1C1C1C' }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = '#2E7D32'; }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = '#1C1C1C'; }}
            >
              <ShoppingCart size={15} className="text-white" />
            </button>
          </div>
        </div>
      </div>
    );
  };

  const renderSection = (
    sectionKey: string,
    title: string,
    subtitle: string,
    sectionProducts: Product[],
  ) => {
    if (sectionProducts.length === 0) return null;
    const page = getSectionPage(sectionKey);
    const totalPages = Math.ceil(sectionProducts.length / SECTION_SIZE);
    const visible = sectionProducts.slice(page * SECTION_SIZE, (page + 1) * SECTION_SIZE);
    return (
      <div className="mb-20" key={sectionKey}>
        <div className="flex items-end justify-between mb-8">
          <div>
            <h2 className="font-poppins font-bold text-[#1C1C1C]" style={{ fontSize: 'clamp(20px, 2.2vw, 30px)' }}>
              {title}
            </h2>
            <p className="text-[#888] text-[13px] mt-1">{subtitle}</p>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0 ml-8">
            <button onClick={() => setSectionPage(sectionKey, Math.max(0, page - 1))} disabled={page === 0}
              className="w-9 h-9 rounded-full border border-[#E8E8E8] bg-white flex items-center justify-center text-[#888] hover:border-[#2E7D32] hover:text-[#2E7D32] transition-all disabled:opacity-30">
              <ChevronLeft size={15} />
            </button>
            <button onClick={() => setSectionPage(sectionKey, Math.min(totalPages - 1, page + 1))} disabled={page >= totalPages - 1}
              className="w-9 h-9 rounded-full border border-[#E8E8E8] bg-white flex items-center justify-center text-[#888] hover:border-[#2E7D32] hover:text-[#2E7D32] transition-all disabled:opacity-30">
              <ChevronRight size={15} />
            </button>
          </div>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
          {visible.map(p => renderCard(p))}
        </div>
        {totalPages > 1 && (
          <div className="flex justify-center gap-2 mt-6">
            {Array.from({ length: totalPages }).map((_, i) => (
              <button key={i} onClick={() => setSectionPage(sectionKey, i)}
                className="rounded-full transition-all duration-300"
                style={{ width: page === i ? '24px' : '7px', height: '7px', background: page === i ? '#2E7D32' : '#D0D0D0' }} />
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div style={{ background: '#FAFAF8', minHeight: '100vh' }}>
      <div className="max-w-7xl mx-auto px-6 md:px-16 xl:px-20 py-12">

        {/* ── Search + filter pills ── */}
        <div className="mb-12">
          <div className="flex items-center gap-3 mb-6">
            <div className="relative flex-1 max-w-2xl">
              <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#AAAAAA] pointer-events-none" />
              <input
                value={searchQuery}
                onChange={e => { setSearchQuery(e.target.value); setActiveRole('todos'); }}
                placeholder="Pesquisar produtos, fazendas ou cooperativas..."
                className="w-full bg-white border border-[#E8E8E8] rounded-2xl pl-10 pr-4 py-4 text-[14px] text-[#1C1C1C] outline-none shadow-sm focus:border-[#2E7D32] transition-colors"
              />
            </div>
            <button
              className="px-6 py-4 rounded-2xl text-[14px] font-bold text-white whitespace-nowrap flex-shrink-0 transition-opacity hover:opacity-90"
              style={{ background: '#1B5E20' }}
            >
              Buscar
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {ROLE_PILLS.map(pill => (
              <button key={pill.key}
                onClick={() => { setActiveRole(pill.key); setSearchQuery(''); }}
                className="px-5 py-2 rounded-full text-[12px] font-bold transition-all duration-200"
                style={activeRole === pill.key
                  ? { background: '#1C1C1C', color: 'white' }
                  : { background: 'white', color: '#555', border: '1px solid #E0E0E0' }
                }
              >
                {pill.label}
              </button>
            ))}
          </div>
        </div>

        {/* ── Content ── */}
        {displayProducts ? (
          displayProducts.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24 gap-5">
              <div className="w-16 h-16 rounded-2xl bg-[#F3F8F3] border border-[#E0EEE0] flex items-center justify-center">
                <Store size={28} className="text-[#A5D6A7]" />
              </div>
              <p className="font-poppins font-semibold text-[#4A4A4A] text-[15px]">Nenhum produto encontrado.</p>
              <button onClick={() => { setSearchQuery(''); setActiveRole('todos'); }}
                className="text-[#2E7D32] font-bold text-sm underline hover:no-underline">
                Limpar filtros
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
              {displayProducts.map(p => renderCard(p))}
            </div>
          )
        ) : (
          <>
            {products.length === 0 && (
              <div className="flex flex-col items-center justify-center py-24 gap-5">
                <div className="w-16 h-16 rounded-2xl bg-[#F3F8F3] border border-[#E0EEE0] flex items-center justify-center">
                  <Store size={28} className="text-[#A5D6A7]" />
                </div>
                <p className="font-poppins font-semibold text-[#4A4A4A] text-[15px]">Os produtores estão a preparar as suas colheitas.</p>
              </div>
            )}

            {renderSection('producers', 'Produtores de Pequena Escala', 'Colheita directa, individual — focada em agricultura regenerativa.', producerProducts)}
            {renderSection('associacoes', 'Associações de Produtores', 'Cooperativas e associações que trabalham em conjunto pela sustentabilidade.', associacaoProducts)}

            {/* Logistics banner */}
            {products.length > 0 && (
              <div className="mb-20 rounded-3xl overflow-hidden"
                style={{ background: 'linear-gradient(135deg, #1B5E20 0%, #2E7D32 55%, #33691E 100%)' }}>
                <div className="flex flex-col md:flex-row">
                  <div className="p-8 md:p-10 flex-1 flex flex-col justify-center">
                    <p className="text-[#A5D6A7] text-[10px] font-black uppercase tracking-[0.22em] mb-2">Serviços de Logística</p>
                    <h3 className="font-poppins font-bold text-white mb-2"
                      style={{ fontSize: 'clamp(18px, 2vw, 28px)', lineHeight: 1.2 }}>
                      AgroTrans: Entregas<br />Carbono Zero
                    </h3>
                    <p className="text-white/60 text-[13px] leading-relaxed mb-5 max-w-sm">
                      Transporte refrigerado com frota eléctrica do campo à mesa, sem impacto ambiental.
                    </p>
                    <div className="flex gap-5 mb-6">
                      {[['100% Eléctrico', '⚡'], ['Climatizado', '❄️']].map(([label, icon]) => (
                        <div key={label} className="flex items-center gap-2">
                          <span>{icon}</span>
                          <span className="text-white/80 text-[12px] font-semibold">{label}</span>
                        </div>
                      ))}
                    </div>
                    <Link to="/auth?role=transportador"
                      className="self-start inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-[13px] font-bold text-[#1B5E20] hover:scale-105 transition-transform"
                      style={{ background: 'white' }}>
                      Agendar Coleta <ArrowRight size={14} />
                    </Link>
                  </div>
                  <div className="hidden md:block flex-1 relative overflow-hidden" style={{ minHeight: '200px' }}>
                    <img
                      src="https://images.unsplash.com/photo-1416879595882-3373a0480b5b?auto=format&fit=crop&q=80&w=800"
                      alt="Logística agrícola"
                      className="absolute inset-0 w-full h-full object-cover opacity-40 mix-blend-luminosity"
                    />
                    <div className="absolute inset-0"
                      style={{ background: 'linear-gradient(to right, #2E7D32 0%, transparent 60%)' }} />
                  </div>
                </div>
              </div>
            )}

            {renderSection('orgs', 'Organizações', 'Empresas e organizações que promovem a cadeia de valor agrícola.', orgProducts)}
            {renderSection('ongs', 'Organizações e ONGs', 'Sementes crioulas, impacto comunitário e projectos de conservação.', ongProducts)}
            {renderSection('sellers', 'Vendedores Locais', 'O melhor da curadoria artesanal e comercial da nossa região.', sellerProducts)}
          </>
        )}
      </div>
    </div>
  );
};

export default Shop;
