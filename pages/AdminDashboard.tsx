import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { User, UserRole, EntityType, Order, ActivityLog, LogType } from '../types';
import { MOZ_GEOGRAPHY, PLATFORM_COMMISSION_RATE, CATEGORIES } from '../constants';
import { mockDb } from '../lib/mock_db';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { TrendingUp, Users, ShoppingBag, PieChart, ShieldCheck, LayoutDashboard, UserCheck, Truck, Package, Folder, Star, Settings, FileText, CheckCircle, Ban, Store, MapPin, Eye, XCircle, ArrowRight, Plus, LogOut, Activity, BarChart2, DollarSign, Navigation2, RefreshCw, X, Info, ChevronRight, Layers, Globe, Upload, Building2, Menu, Pencil, Download, Calendar, EyeOff, Trash2, MessageSquare, Wallet, Send, ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import { RatingsService } from '../lib/ratings';
import { ProducerFinancesService } from '../lib/producer-finances';
import type { PlatformRating, RatingCategory, ProducerBalance, ProducerTransaction } from '../types';
import { useLanguage } from '../LanguageContext';
import Logo from '../components/Logo';
import NotificationBell from '../components/NotificationBell';
import { DeliveryRequest, DeliveryStatus } from '../types';
import DeliveryStatusTimeline from '../components/DeliveryStatusTimeline';

interface AdminDashboardProps {
  products: any[];
  user: User | null;
  onAddProduct?: (p: any) => void;
  onUpdateProduct?: (p: any) => void;
  onDeleteProduct?: (id: string) => void;
}

type TabId = 'dashboard' | 'users' | 'suppliers' | 'buyers' | 'transporters' | 'partners' | 'products' | 'categories' | 'orders' | 'logistics' | 'ratings' | 'settings' | 'reports' | 'finances';

const InputField = ({ label, ...props }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) => (
  <div>
    <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5 block">{label}</label>
    <input {...props} className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-[#2E7D32] focus:ring-2 focus:ring-[#2E7D32]/10 outline-none text-sm font-medium transition-all bg-white" />
  </div>
);

const TextareaField = ({ label, ...props }: { label: string } & React.TextareaHTMLAttributes<HTMLTextAreaElement>) => (
  <div>
    <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5 block">{label}</label>
    <textarea {...props} className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-[#2E7D32] focus:ring-2 focus:ring-[#2E7D32]/10 outline-none text-sm font-medium transition-all bg-white resize-none" />
  </div>
);

const AdminDashboard: React.FC<AdminDashboardProps> = ({ products, user, onAddProduct, onUpdateProduct, onDeleteProduct }) => {
  const { t, language } = useLanguage();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<TabId>('dashboard');
  const [users, setUsers] = useState<User[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [deliveryRequests, setDeliveryRequests] = useState<DeliveryRequest[]>([]);
  const [selectedDelivery, setSelectedDelivery] = useState<DeliveryRequest | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [newUser, setNewUser] = useState({ email: '', fullName: '', phone: '', role: UserRole.BUYER, province: '', district: '', entityType: EntityType.INDIVIDUAL });
  const [newProduct, setNewProduct] = useState({ name: '', price: '', stock: '', unit: 'Kg', categoryId: '1', description: '', isDried: false, image: '' });
  const [categories, setCategories] = useState(() => { const s = localStorage.getItem('agro_suste_categories'); return s ? JSON.parse(s) : CATEGORIES; });
  const [newCategory, setNewCategory] = useState({ name: '', icon: '📦' });
  const [newPartner, setNewPartner] = useState({ entityName: '', entityType: EntityType.NGO_INTL, email: '', phone: '', province: '', district: '', website: '', mission: '', nuit: '', logo: '' });
  const [editPartnerData, setEditPartnerData] = useState<{ entityName: string; entityType: string; email: string; phone: string; province: string; district: string; website: string; nuit: string; logo: string; } | null>(null);
  const [editingProduct, setEditingProduct] = useState<any | null>(null);
  const [editProd, setEditProd] = useState({ name: '', price: '', stock: '', unit: 'Kg', categoryId: '1', description: '', image: '' });
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [filterProvince, setFilterProvince] = useState('');
  const [filterMonth, setFilterMonth] = useState(new Date().getMonth() + 1);
  const [filterYear, setFilterYear] = useState(new Date().getFullYear());
  const [reportType, setReportType] = useState<'general' | 'weekly' | 'monthly'>('general');
  const [ratings, setRatings] = useState<PlatformRating[]>(() => RatingsService.getAll());
  const [ratingFilter, setRatingFilter] = useState<number | null>(null);
  const [ratingCatFilter, setRatingCatFilter] = useState<RatingCategory | 'all'>('all');
  const [auditPeriod, setAuditPeriod] = useState<'today' | 'week' | 'month' | 'custom'>('month');
  const [auditFrom, setAuditFrom] = useState(() => { const d = new Date(); d.setDate(1); return d.toISOString().slice(0, 10); });
  const [auditTo, setAuditTo] = useState(() => new Date().toISOString().slice(0, 10));

  // Finances tab state
  const [producerBalances, setProducerBalances] = useState<ProducerBalance[]>(() => ProducerFinancesService.getBalances());
  const [finTxns, setFinTxns] = useState<ProducerTransaction[]>(() => ProducerFinancesService.getTransactions());
  const [finSelectedProducer, setFinSelectedProducer] = useState<string | null>(null);
  const [transferModal, setTransferModal] = useState<{ balance: ProducerBalance } | null>(null);
  const [transferAmount, setTransferAmount] = useState('');
  const [transferPhone, setTransferPhone] = useState('');
  const [transferMethod, setTransferMethod] = useState<'mpesa' | 'emola' | 'manual'>('mpesa');
  const [transferring, setTransferring] = useState(false);

  const isAuthorized = user && [UserRole.ADMIN, UserRole.STRATEGIC_PARTNER].includes(user.role as UserRole);
  const isAdmin = user && user.role === UserRole.ADMIN;

  useEffect(() => {
    if (selectedUser?.role === UserRole.STRATEGIC_PARTNER) {
      setEditPartnerData({
        entityName: selectedUser.entityName || selectedUser.fullName || '',
        entityType: selectedUser.entityType || EntityType.NGO_INTL,
        email: selectedUser.email || '',
        phone: selectedUser.commercialPhone || selectedUser.phone || '',
        province: selectedUser.province || '',
        district: selectedUser.district || '',
        website: (selectedUser as any).location || '',
        nuit: (selectedUser as any).documents?.nuit || '',
        logo: selectedUser.logo || '',
      });
    } else {
      setEditPartnerData(null);
    }
  }, [selectedUser]);

  const handleSavePartner = async () => {
    if (!selectedUser || !editPartnerData) return;
    const updated = {
      ...selectedUser,
      entityName: editPartnerData.entityName,
      fullName: editPartnerData.entityName,
      entityType: editPartnerData.entityType as EntityType,
      email: editPartnerData.email,
      phone: editPartnerData.phone,
      commercialPhone: editPartnerData.phone,
      province: editPartnerData.province,
      district: editPartnerData.district,
      location: editPartnerData.website,
      logo: editPartnerData.logo || undefined,
      documents: { nuit: editPartnerData.nuit },
    };
    await supabase.from('profiles').update({
      full_name: editPartnerData.entityName,
      entity_name: editPartnerData.entityName,
      entity_type: editPartnerData.entityType,
      email: editPartnerData.email,
      phone: editPartnerData.phone,
      commercial_phone: editPartnerData.phone,
      province: editPartnerData.province,
      district: editPartnerData.district,
      logo: editPartnerData.logo || null,
    }).eq('id', selectedUser.id);
    mockDb.saveUser(updated as any);
    setUsers(prev => prev.map(u => u.id === selectedUser.id ? updated as any : u));
    setSelectedUser(updated as any);
  };

  useEffect(() => {
    if (!isAuthorized) return;
    fetchOperationalData();
    const ch1 = supabase.channel('admin-profiles').on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, fetchOperationalData).subscribe();
    const ch2 = supabase.channel('admin-products').on('postgres_changes', { event: '*', schema: 'public', table: 'products' }, fetchOperationalData).subscribe();
    return () => { ch1.unsubscribe(); ch2.unsubscribe(); };
  }, [isAuthorized]);

  const handleLogout = async () => {
    if (user?.id) await supabase.from('profiles').update({ status: 'offline' }).eq('id', user.id);
    localStorage.removeItem('mock_user');
    await supabase.auth.signOut();
    window.location.href = '/';
  };

  const fetchOperationalData = async () => {
    setLoading(true);
    let supabaseUsers: User[] = [];
    try {
      const { data: allRows, error } = await supabase.rpc('get_all_profiles');
      if (!error && allRows?.length > 0) {
        supabaseUsers = allRows.map((u: any): User => ({
          id: u.id, email: u.email || '', fullName: u.full_name || 'Utilizador', phone: u.phone || '',
          commercialPhone: u.commercial_phone || u.phone || '', country: u.country || 'Moçambique',
          province: u.province, district: u.district, posto: u.posto_administrativo, localidade: u.localidade_bairro,
          role: (u.role as UserRole) || UserRole.BUYER, entityType: (u.entity_type as EntityType) || EntityType.INDIVIDUAL,
          entityName: u.entity_name, status: u.status || 'offline', isApproved: u.isapproved ?? false,
          balance: Number(u.balance) || 0, linkedAccounts: Array.isArray(u.linked_accounts) ? u.linked_accounts : [], logo: u.logo,
        }));
      }
    } catch (e: any) { console.error('[Admin]', e?.message); }
    const local = mockDb.getUsers();
    const merged = [...supabaseUsers];
    local.forEach(lu => { if (!merged.find(u => u.id === lu.id || (lu.email && u.email === lu.email))) merged.push(lu); });
    setUsers(merged);
    setActivityLogs(mockDb.getLogs());
    setDeliveryRequests(mockDb.getDeliveryRequests());
    const saved = localStorage.getItem('agro_suste_orders');
    if (saved) { try { setOrders(JSON.parse(saved)); } catch {} }
    setLoading(false);
  };

  useEffect(() => {
    const refresh = () => setRatings(RatingsService.getAll());
    window.addEventListener('ratings-changed', refresh);
    return () => window.removeEventListener('ratings-changed', refresh);
  }, []);

  useEffect(() => {
    const refresh = () => {
      setProducerBalances(ProducerFinancesService.getBalances());
      setFinTxns(ProducerFinancesService.getTransactions());
    };
    window.addEventListener('producer-finances-changed', refresh);
    return () => window.removeEventListener('producer-finances-changed', refresh);
  }, []);

  const generatePDF = async () => {
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const W = 210, H = 297, M = 14, CW = W - M * 2;
    const now = new Date();
    const dateStr = now.toLocaleDateString('pt-MZ', { day: '2-digit', month: 'long', year: 'numeric' });
    const timeStr = now.toLocaleString('pt-MZ');

    // ── Palette ──────────────────────────────────────────────────────
    const DG: [number,number,number] = [27, 94, 32];
    const MG: [number,number,number] = [46, 125, 50];
    const LG: [number,number,number] = [76, 175, 80];
    const VLG: [number,number,number] = [232, 245, 232];
    const GOLD: [number,number,number] = [195, 148, 60];
    const BLU: [number,number,number] = [37, 99, 235];
    const PUR: [number,number,number] = [109, 40, 217];
    const AMB: [number,number,number] = [202, 100, 6];
    const TEA: [number,number,number] = [15, 118, 110];
    const WH: [number,number,number] = [255,255,255];
    const BLK: [number,number,number] = [22, 22, 22];
    const GRY: [number,number,number] = [100, 110, 120];
    const LGR: [number,number,number] = [245, 247, 245];
    const MGR: [number,number,number] = [210, 215, 210];

    const sf = (c: [number,number,number]) => doc.setFillColor(c[0], c[1], c[2]);
    const sc = (c: [number,number,number]) => doc.setTextColor(c[0], c[1], c[2]);
    const fr = (x: number, y: number, w: number, h: number, r = 0) => {
      if (r > 0) doc.roundedRect(x, y, w, h, r, r, 'F');
      else doc.rect(x, y, w, h, 'F');
    };

    // ── Logo real (AgroSuste leaf) → canvas → base64 ─────────────────
    const logoImgData = await new Promise<string>((resolve) => {
      const svgMarkup = `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" fill="none"><rect width="100" height="100" rx="22" fill="#1B5E20"/><path stroke="white" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" d="M50 85C50 85 32 78 20 60C8 42 10 25 10 25C10 25 28 22 42 35C56 48 60 65 60 65"/><path stroke="white" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" d="M48 28C48 28 65 15 85 18C105 21 95 45 95 45"/><path stroke="white" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" d="M68 45C68 45 78 35 88 38C98 41 90 60 90 60C90 60 75 75 55 85"/></svg>`;
      const blob = new Blob([svgMarkup], { type: 'image/svg+xml' });
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = 200; canvas.height = 200;
        const ctx = canvas.getContext('2d');
        if (ctx) ctx.drawImage(img, 0, 0, 200, 200);
        URL.revokeObjectURL(url);
        resolve(canvas.toDataURL('image/png'));
      };
      img.onerror = () => { URL.revokeObjectURL(url); resolve(''); };
      img.src = url;
    });

    // ── Data ─────────────────────────────────────────────────────────
    const salesVol = filteredOrders.reduce((s, o) => s + o.total, 0);
    const commission = filteredOrders.reduce((s, o) => s + (o.commission || 0), 0);
    const totalU = filteredUsers.length;
    const sellers = filteredUsers.filter(u => u.role === UserRole.SELLER).length;
    const buyers = filteredUsers.filter(u => u.role === UserRole.BUYER).length;
    const transporters = filteredUsers.filter(u => u.role === UserRole.TRANSPORTER).length;
    const partners = filteredUsers.filter(u => u.role === UserRole.STRATEGIC_PARTNER).length;
    const approved = users.filter(u => u.isApproved).length;
    const approvalRate = totalU > 0 ? Math.round((approved / totalU) * 100) : 0;
    const avgOrder = filteredOrders.length > 0 ? Math.round(salesVol / filteredOrders.length) : 0;

    const provMap: Record<string, number> = {};
    users.forEach(u => { if (u.province) provMap[u.province] = (provMap[u.province] || 0) + 1; });
    const topProvs = Object.entries(provMap).sort((a, b) => b[1] - a[1]).slice(0, 5);

    const rTypeMap: Record<string, string> = { general: 'RELATÓRIO GERAL', weekly: 'RELATÓRIO SEMANAL', monthly: 'RELATÓRIO MENSAL' };
    const rLabel = rTypeMap[reportType] || 'RELATÓRIO';

    // ════════════════════════════════════════════════════════════════
    // HEADER
    // ════════════════════════════════════════════════════════════════
    sf([20, 76, 24]); fr(0, 0, W, 28);
    sf(DG); fr(0, 28, W, 26);

    // Decorative orbs
    sf([36, 106, 40]); doc.circle(196, 8, 32, 'F');
    sf([30, 96, 34]); doc.circle(196, 8, 22, 'F');
    sf([22, 82, 26]); doc.circle(12, 56, 18, 'F');
    sf([46, 128, 52]); doc.circle(78, -3, 13, 'F');
    sf([54, 140, 58]); doc.circle(152, 58, 9, 'F');

    // Logo mark — AgroSuste leaf logo
    const lx = M + 9, ly = 27;
    if (logoImgData) {
      doc.addImage(logoImgData, 'PNG', lx - 10, ly - 10, 20, 20);
    } else {
      sf(DG); fr(lx - 10, ly - 10, 20, 20, 4);
    }

    // Title
    sc(WH);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(20);
    doc.text('AGRO-SUSTE MARKET', M + 23, 20);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5);
    sc([160, 215, 162]);
    doc.text('Plataforma Oficial de Escoamento Agrícola · Moçambique', M + 23, 28.5);

    // Report type badge
    sf([0, 55, 4]); fr(M + 23, 33, 64, 11, 3);
    sf(GOLD); fr(M + 23, 33, 2.5, 11);
    sc(GOLD); doc.setFont('helvetica', 'bold'); doc.setFontSize(7.5);
    doc.text(rLabel, M + 57, 40, { align: 'center' });

    // Date (top-right)
    sc([195, 230, 196]); doc.setFont('helvetica', 'normal'); doc.setFontSize(7);
    doc.text(dateStr, W - M, 22, { align: 'right' });
    sc([155, 200, 157]); doc.setFontSize(6.5);
    doc.text(timeStr, W - M, 29.5, { align: 'right' });

    // Gold accent separator
    sf(GOLD); fr(0, 54, W, 1.6);

    // ── Meta info bar ────────────────────────────────────────────────
    sf(LGR); fr(0, 55.6, W, 15);
    doc.setDrawColor(210, 215, 210); doc.setLineWidth(0.2);
    doc.line(0, 70.6, W, 70.6);

    const metaItems: [string, string][] = [
      ['TIPO', { general: 'Geral', weekly: 'Semanal', monthly: 'Mensal' }[reportType] || 'Geral'],
      ['FILTRO', filterProvince || 'Nacional'],
      ['UTILIZADORES', totalU.toString()],
      ['ENCOMENDAS', filteredOrders.length.toString()],
    ];
    metaItems.forEach(([k, v], i) => {
      const mx = M + i * (CW / 4) + CW / 8;
      sc(GRY); doc.setFont('helvetica', 'normal'); doc.setFontSize(6);
      doc.text(k, mx, 62, { align: 'center' });
      sc(DG); doc.setFont('helvetica', 'bold'); doc.setFontSize(8.5);
      doc.text(v, mx, 68, { align: 'center' });
      if (i < 3) { sf(MGR); fr(M + (i + 1) * (CW / 4) - 0.2, 58.5, 0.4, 9); }
    });

    // ════════════════════════════════════════════════════════════════
    // KPI CARDS
    // ════════════════════════════════════════════════════════════════
    let y = 78;
    sc(BLK); doc.setFont('helvetica', 'bold'); doc.setFontSize(9);
    doc.text('SUMÁRIO EXECUTIVO', M, y);
    sf(LG); fr(M, y + 2, 44, 0.7);
    y += 8;

    const kpis: Array<{ lbl: string; val: string; sub: string; color: [number,number,number] }> = [
      { lbl: 'Total Utilizadores', val: totalU.toString(), sub: 'registados', color: BLU },
      { lbl: 'Volume de Vendas', val: salesVol >= 1000 ? `${(salesVol / 1000).toFixed(1)}k` : salesVol.toString(), sub: 'MZN', color: MG },
      { lbl: 'Comissão Total', val: commission >= 1000 ? `${(commission / 1000).toFixed(1)}k` : commission.toString(), sub: 'MZN', color: PUR },
      { lbl: 'Taxa de Aprovação', val: `${approvalRate}%`, sub: 'contas validadas', color: AMB },
    ];

    const kW = (CW - 9) / 4;
    kpis.forEach((k, i) => {
      const kx = M + i * (kW + 3);
      // Drop shadow
      sf(MGR); fr(kx + 0.7, y + 0.7, kW, 30, 4);
      // Card body
      sf(WH); fr(kx, y, kW, 30, 4);
      // Color stripe
      sf(k.color); fr(kx, y, kW, 4, 3); fr(kx, y + 2, kW, 2);
      // Value
      sc(k.color); doc.setFont('helvetica', 'bold'); doc.setFontSize(18);
      doc.text(k.val, kx + kW / 2, y + 16.5, { align: 'center' });
      // Sub label
      sc(GRY); doc.setFont('helvetica', 'normal'); doc.setFontSize(6);
      doc.text(k.sub, kx + kW / 2, y + 21.5, { align: 'center' });
      // Title
      sc(BLK); doc.setFont('helvetica', 'bold'); doc.setFontSize(6.8);
      doc.text(k.lbl, kx + kW / 2, y + 27.5, { align: 'center' });
    });
    y += 38;

    // ════════════════════════════════════════════════════════════════
    // CHARTS ROW  (bar chart left | quick stats right)
    // ════════════════════════════════════════════════════════════════
    sc(BLK); doc.setFont('helvetica', 'bold'); doc.setFontSize(9);
    doc.text('ANÁLISE DE PERFIS', M, y);
    sf(GOLD); fr(M, y + 2, 38, 0.7);
    y += 8;

    const chartColW = 116, statsColW = CW - chartColW - 4, chartH = 50;

    // Bar chart card
    sf(LGR); fr(M, y, chartColW, chartH, 4);
    sf(DG); fr(M, y, chartColW, 7, 4); fr(M, y + 4, chartColW, 3);
    sc(WH); doc.setFont('helvetica', 'bold'); doc.setFontSize(6.5);
    doc.text('DISTRIBUIÇÃO POR FUNÇÃO', M + chartColW / 2, y + 4.8, { align: 'center' });

    const barRoles = [
      { name: 'Produtores',     n: sellers,     c: MG  },
      { name: 'Compradores',    n: buyers,       c: BLU },
      { name: 'Transportadores',n: transporters, c: AMB },
      { name: 'Parceiros',      n: partners,     c: PUR },
    ];
    const maxN = Math.max(...barRoles.map(r => r.n), 1);
    const maxBW = chartColW - 56;

    barRoles.forEach((r, i) => {
      const by = y + 10 + i * 10;
      const bw = Math.max((r.n / maxN) * maxBW, r.n > 0 ? 1.5 : 0);
      const pct = totalU > 0 ? Math.round((r.n / totalU) * 100) : 0;

      sc(BLK); doc.setFont('helvetica', 'bold'); doc.setFontSize(6.5);
      doc.text(r.name, M + 4, by + 4.8);

      sf(MGR); fr(M + 40, by + 1, maxBW, 6, 2);
      if (bw > 0) { sf(r.c); fr(M + 40, by + 1, bw, 6, 2); }

      // Value pill
      sf(r.c); fr(M + 40 + maxBW + 2, by + 1, 18, 6, 2);
      sc(WH); doc.setFont('helvetica', 'bold'); doc.setFontSize(5.8);
      doc.text(`${r.n} · ${pct}%`, M + 40 + maxBW + 11, by + 5, { align: 'center' });
    });

    // Stats card (right column)
    const sx = M + chartColW + 4;
    sf(DG); fr(sx, y, statsColW, chartH, 4);
    sf(WH); fr(sx + 2, y + 2, statsColW - 4, chartH - 4, 3);

    sc(DG); doc.setFont('helvetica', 'bold'); doc.setFontSize(7);
    doc.text('MÉTRICAS-CHAVE', sx + statsColW / 2, y + 7, { align: 'center' });
    sf(LG); fr(sx + 8, y + 9, statsColW - 16, 0.5);

    const qStats = [
      { lbl: 'Activos / Online', val: users.filter(u => ['active','online'].includes(u.status)).length.toString() },
      { lbl: 'Encomendas totais', val: filteredOrders.length.toString() },
      { lbl: 'Receita média/encom.', val: `${avgOrder.toLocaleString()} MZN` },
      { lbl: 'Contas aprovadas', val: `${approved} (${approvalRate}%)` },
    ];
    qStats.forEach((s, i) => {
      const qy = y + 13 + i * 9;
      sf(i % 2 === 0 ? VLG : WH); fr(sx + 3, qy, statsColW - 6, 8, 2);
      sc(GRY); doc.setFont('helvetica', 'normal'); doc.setFontSize(6.2);
      doc.text(s.lbl, sx + 6, qy + 5.2);
      sc(DG); doc.setFont('helvetica', 'bold'); doc.setFontSize(7.2);
      doc.text(s.val, sx + statsColW - 5, qy + 5.2, { align: 'right' });
    });

    y += chartH + 8;

    // ════════════════════════════════════════════════════════════════
    // GEOGRAPHIC DISTRIBUTION
    // ════════════════════════════════════════════════════════════════
    if (topProvs.length > 0) {
      if (y + 45 > H - 15) { doc.addPage(); y = M + 5; }
      sc(BLK); doc.setFont('helvetica', 'bold'); doc.setFontSize(9);
      doc.text('DISTRIBUIÇÃO GEOGRÁFICA', M, y);
      sf(TEA); fr(M, y + 2, 54, 0.7);
      y += 8;

      const provH = topProvs.length * 9 + 10;
      sf(LGR); fr(M, y, CW, provH, 4);
      sf(TEA); fr(M, y, CW, 7, 4); fr(M, y + 4, CW, 3);
      sc(WH); doc.setFont('helvetica', 'bold'); doc.setFontSize(6.5);
      doc.text('TOP PROVÍNCIAS POR VOLUME DE UTILIZADORES', M + CW / 2, y + 4.8, { align: 'center' });

      const maxPU = topProvs[0][1];
      const provBW = CW - 58;
      const provColors: [number,number,number][] = [DG, MG, LG, [129,199,132], [165,214,167]];

      topProvs.forEach(([prov, cnt], i) => {
        const py = y + 10 + i * 9;
        const pw = Math.max((cnt / maxPU) * provBW, cnt > 0 ? 2 : 0);
        const pct = totalU > 0 ? Math.round((cnt / totalU) * 100) : 0;

        sc(BLK); doc.setFont('helvetica', 'bold'); doc.setFontSize(7);
        doc.text(`${i + 1}.  ${prov}`, M + 3, py + 5);

        sf(MGR); fr(M + 44, py, provBW, 7, 2);
        sf(provColors[i]); fr(M + 44, py, pw, 7, 2);

        if (pw > 10) {
          sc(WH); doc.setFont('helvetica', 'bold'); doc.setFontSize(5.5);
          doc.text(`${cnt}`, M + 44 + pw - 5, py + 4.8);
        }
        sc(GRY); doc.setFont('helvetica', 'normal'); doc.setFontSize(6.2);
        doc.text(`${pct}%`, M + 44 + provBW + 3, py + 5);
      });

      y += provH + 8;
    }

    // ════════════════════════════════════════════════════════════════
    // USERS DIRECTORY TABLE
    // ════════════════════════════════════════════════════════════════
    if (y + 50 > H - 15) { doc.addPage(); y = M + 5; }
    sc(BLK); doc.setFont('helvetica', 'bold'); doc.setFontSize(9);
    doc.text('DIRECTÓRIO DE UTILIZADORES', M, y);
    sf(LG); fr(M, y + 2, 60, 0.7);
    y += 6;

    autoTable(doc, {
      startY: y,
      margin: { left: M, right: M },
      showHead: 'everyPage',
      rowPageBreak: 'avoid',
      head: [['Nome Completo', 'Função', 'Província', 'Contacto', 'Estado']],
      body: filteredUsers.map(u => [
        u.fullName || '—',
        u.role || '—',
        u.province || '—',
        u.phone || u.email || '—',
        (u.status || '—').toUpperCase(),
      ]),
      theme: 'grid',
      headStyles: {
        fillColor: DG,
        textColor: [255, 255, 255],
        fontSize: 7.5,
        fontStyle: 'bold',
        halign: 'center',
        cellPadding: 3.5,
      },
      alternateRowStyles: { fillColor: [248, 252, 248] },
      bodyStyles: { fontSize: 7, cellPadding: 3, textColor: BLK },
      columnStyles: {
        0: { fontStyle: 'bold', cellWidth: 45 },
        1: { cellWidth: 32, halign: 'center' },
        2: { cellWidth: 28, halign: 'center' },
        3: { cellWidth: 43 },
        4: { cellWidth: 24, halign: 'center' },
      },
      didParseCell: (data) => {
        if (data.section !== 'body') return;
        if (data.column.index === 4) {
          const st = ((data.cell.raw as string) || '').toUpperCase();
          const ok = ['ACTIVE', 'ONLINE', 'APPROVED'].some(s => st.includes(s));
          const blocked = st.includes('BLOCK');
          data.cell.styles.fillColor = ok ? [220, 242, 220] : blocked ? [254, 220, 220] : [245, 246, 247];
          data.cell.styles.textColor = (ok ? DG : blocked ? [185, 28, 28] : GRY) as [number,number,number];
          data.cell.styles.fontStyle = 'bold';
        }
        if (data.column.index === 1) {
          const role = data.cell.raw as string;
          const cm: Record<string, [number,number,number]> = {
            [UserRole.SELLER]: MG,
            [UserRole.BUYER]: BLU,
            [UserRole.TRANSPORTER]: AMB,
            [UserRole.ADMIN]: PUR,
            [UserRole.STRATEGIC_PARTNER]: [79, 70, 229],
            [UserRole.EXTENSIONIST]: TEA,
          };
          data.cell.styles.textColor = cm[role] || GRY;
          data.cell.styles.fontStyle = 'bold';
        }
      },
    });

    // ════════════════════════════════════════════════════════════════
    // FOOTER — applied to every page
    // ════════════════════════════════════════════════════════════════
    const totalPages = (doc as any).internal.getNumberOfPages();
    for (let p = 1; p <= totalPages; p++) {
      doc.setPage(p);
      const fY = H - 11;
      sf(DG); fr(0, fY, W, 11);
      sf(GOLD); fr(0, fY, W, 0.9);
      // Left
      sc(WH); doc.setFont('helvetica', 'normal'); doc.setFontSize(6.5);
      doc.text('AGRO-SUSTE MARKET  ·  Documento Oficial Confidencial  ·  © 2025', M, fY + 5.5);
      // Center page number
      sc(GOLD); doc.setFont('helvetica', 'bold'); doc.setFontSize(7.5);
      doc.text(`${p} / ${totalPages}`, W / 2, fY + 5.5, { align: 'center' });
      // Right
      sc([160, 210, 162]); doc.setFont('helvetica', 'normal'); doc.setFontSize(6.5);
      doc.text('agrosuste.co.mz  ·  Maputo, Moçambique', W - M, fY + 5.5, { align: 'right' });
    }

    doc.save(`AgroSuste_${rLabel.replace(/ /g, '_')}_${now.toISOString().split('T')[0]}.pdf`);
  };

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const cat = { id: (categories.length + 1).toString(), name: newCategory.name, icon: newCategory.icon, is_active: true };
    const updated = [...categories, cat];
    setCategories(updated);
    localStorage.setItem('agro_suste_categories', JSON.stringify(updated));
    setNewCategory({ name: '', icon: '📦' });
    setShowAddModal(false);
  };

  const openEditProduct = (p: any) => {
    setEditingProduct(p);
    setEditProd({
      name: p.name,
      price: String(p.price),
      stock: String(p.stock),
      unit: p.unit,
      categoryId: p.categoryId,
      description: p.description || '',
      image: p.images?.[0] || '',
    });
  };

  const handleEditProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    const fallbackImg = 'https://images.unsplash.com/photo-1551754655-cd27e38d2076?auto=format&fit=crop&q=80';
    const updated = {
      ...editingProduct,
      name: editProd.name,
      description: editProd.description || editProd.name,
      price: Number(editProd.price),
      unit: editProd.unit,
      stock: Number(editProd.stock),
      categoryId: editProd.categoryId,
      images: [editProd.image || editingProduct.images?.[0] || fallbackImg],
    };
    if (onUpdateProduct) onUpdateProduct(updated);
    setEditingProduct(null);

    (async () => {
      let finalImg = editProd.image || editingProduct.images?.[0] || fallbackImg;
      if (editProd.image?.startsWith('data:')) {
        try {
          const res = await fetch(editProd.image);
          const blob = await res.blob();
          const path = `products/${Date.now()}_${Math.random().toString(36).slice(2, 7)}.jpg`;
          const { data: upData, error: upErr } = await supabase.storage.from('product-images').upload(path, blob, { contentType: 'image/jpeg' });
          if (!upErr && upData) finalImg = supabase.storage.from('product-images').getPublicUrl(upData.path).data.publicUrl;
        } catch {}
      }
      await supabase.from('products').upsert({
        id: updated.id,
        producer_id: updated.producerId,
        category_id: updated.categoryId,
        name: updated.name,
        description: updated.description,
        price: updated.price,
        unit: updated.unit,
        stock: updated.stock,
        images: [finalImg],
        is_dried: updated.isDried || false,
      }, { onConflict: 'id' });
    })();
  };

  const handleAddNewEntity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (activeTab === 'products') {
      setSaving(true);
      setSaveError(null);
      try {
        const imageBase64 = newProduct.image;
        const fallbackImg = 'https://images.unsplash.com/photo-1551754655-cd27e38d2076?auto=format&fit=crop&q=80';

        // Upload image to storage if base64
        let finalImageUrl = (imageBase64 && !imageBase64.startsWith('data:')) ? imageBase64 : fallbackImg;
        if (imageBase64?.startsWith('data:')) {
          try {
            const res = await fetch(imageBase64);
            const blob = await res.blob();
            const path = `products/${Date.now()}_${Math.random().toString(36).slice(2, 7)}.jpg`;
            const { data: upData, error: upErr } = await supabase.storage.from('product-images').upload(path, blob, { contentType: 'image/jpeg' });
            if (!upErr && upData) finalImageUrl = supabase.storage.from('product-images').getPublicUrl(upData.path).data.publicUrl;
          } catch {}
        }

        const newId = crypto.randomUUID();
        const prod = {
          id: newId,
          producerId: user?.id || '',
          producerName: user?.fullName || 'AgroSuste',
          categoryId: newProduct.categoryId,
          name: newProduct.name,
          description: newProduct.description || newProduct.name,
          price: Number(newProduct.price),
          unit: newProduct.unit,
          stock: Number(newProduct.stock),
          images: [finalImageUrl],
          isDried: newProduct.isDried,
        };

        // Optimistic update — show product immediately
        if (onAddProduct) onAddProduct(prod);
        setShowAddModal(false);
        setSaveError(null);
        setNewProduct({ name: '', price: '', stock: '', unit: 'Kg', categoryId: '1', description: '', isDried: false, image: '' });
        mockDb.logActivity({ userId: user?.id || 'admin', userName: user?.fullName || 'Admin', userRole: UserRole.ADMIN, type: LogType.PRODUCT_ADD, description: `Publicou: ${prod.name}` });

        // Persist to Supabase — same pattern as Profile.tsx which works
        const { error: sbErr } = await supabase.from('products').upsert({
          id: prod.id,
          producer_id: prod.producerId,
          producer_name: prod.producerName,
          category_id: prod.categoryId,
          name: prod.name,
          description: prod.description,
          price: prod.price,
          unit: prod.unit,
          stock: prod.stock,
          images: prod.images,
          is_dried: prod.isDried,
        }, { onConflict: 'id' });

        if (sbErr) {
          console.error('[AdminDashboard] upsert error:', sbErr.code, sbErr.message, sbErr.details, sbErr.hint);
          setSaveError(`Produto adicionado localmente mas não guardado na base de dados: ${sbErr.message}`);
          setSaving(false);
          return;
        }
      } catch (err: any) {
        console.error('[AdminDashboard] unexpected error:', err);
        setSaveError(`Erro inesperado: ${err?.message || String(err)}`);
      } finally {
        setSaving(false);
      }
    } else if (activeTab === 'categories') {
      handleAddCategory(e);
    } else if (activeTab === 'partners') {
      const newId = crypto.randomUUID();
      const partner = {
        id: newId,
        email: newPartner.email,
        fullName: newPartner.entityName,
        phone: newPartner.phone,
        commercialPhone: newPartner.phone,
        role: UserRole.STRATEGIC_PARTNER,
        entityType: newPartner.entityType,
        entityName: newPartner.entityName,
        province: newPartner.province,
        district: newPartner.district,
        country: 'Moçambique',
        status: 'active',
        isApproved: true,
        balance: 0,
        linkedAccounts: [],
        logo: newPartner.logo || undefined,
        documents: { nuit: newPartner.nuit },
        location: newPartner.website,
      };
      const { error: sbErr } = await supabase.from('profiles').insert({
        id: newId,
        email: newPartner.email,
        full_name: newPartner.entityName,
        phone: newPartner.phone,
        commercial_phone: newPartner.phone,
        role: UserRole.STRATEGIC_PARTNER,
        entity_type: newPartner.entityType,
        entity_name: newPartner.entityName,
        province: newPartner.province,
        district: newPartner.district,
        country: 'Moçambique',
        status: 'active',
        isapproved: true,
        balance: 0,
        linked_accounts: [],
        logo: newPartner.logo || null,
      });
      if (sbErr) mockDb.saveUser(partner as any);
      setUsers(prev => [...prev, partner as any]);
      setShowAddModal(false);
      setNewPartner({ entityName: '', entityType: EntityType.NGO_INTL, email: '', phone: '', province: '', district: '', website: '', mission: '', nuit: '', logo: '' });
    } else {
      let fixedRole = newUser.role;
      if (activeTab === 'suppliers') fixedRole = UserRole.SELLER;
      if (activeTab === 'buyers') fixedRole = UserRole.BUYER;
      if (activeTab === 'transporters') fixedRole = UserRole.TRANSPORTER;
      const u: User = { ...newUser, role: fixedRole, id: `admin-reg-${Date.now()}`, commercialPhone: newUser.phone, country: 'Moçambique', status: 'active', isApproved: true, balance: 0, linkedAccounts: [], entityName: newUser.fullName };
      mockDb.saveUser(u);
      setUsers(prev => [...prev, u]);
      setShowAddModal(false);
      setNewUser({ email: '', fullName: '', phone: '', role: UserRole.BUYER, province: '', district: '', entityType: EntityType.INDIVIDUAL });
    }
  };

  const handleDeleteUser = async (userId: string, userName: string) => {
    if (!window.confirm(`Eliminar ${userName}? Esta acção é irreversível.`)) return;
    await supabase.from('profiles').delete().eq('id', userId);
    mockDb.deleteUser(userId);
    setUsers(prev => prev.filter(u => u.id !== userId));
  };

  const handleDeleteProduct = async (productId: string, productName: string) => {
    if (!window.confirm(`Eliminar "${productName}"? Esta acção é irreversível.`)) return;
    await supabase.from('products').delete().eq('id', productId);
    mockDb.deleteProduct(productId, user?.id || '', UserRole.ADMIN);
    if (onDeleteProduct) onDeleteProduct(productId);
    mockDb.logActivity({ userId: user?.id || 'admin', userName: user?.fullName || 'Admin', userRole: UserRole.ADMIN, type: LogType.PRODUCT_DEL, description: `Eliminou produto: ${productName}` });
  };

  const handleTogglePartnerStatus = (partnerId: string) => {
    setUsers(prev => prev.map(u => {
      if (u.id !== partnerId) return u;
      const next = { ...u, status: u.status === 'inactive' ? 'active' : 'inactive' } as typeof u;
      supabase.from('profiles').update({ status: next.status }).eq('id', partnerId).then(() => {});
      mockDb.saveUser(next as any);
      return next;
    }));
  };

  const stats = {
    total: users.length,
    sellers: users.filter(u => u.role === UserRole.SELLER).length,
    buyers: users.filter(u => u.role === UserRole.BUYER).length,
    transporters: users.filter(u => u.role === UserRole.TRANSPORTER).length,
    partners: users.filter(u => u.role === UserRole.STRATEGIC_PARTNER).length,
  };

  const filteredUsers = users.filter(u => !filterProvince || u.province === filterProvince);
  const filteredOrders = orders.filter(o => {
    if (filterProvince && o.province !== filterProvince) return false;
    if (reportType === 'monthly') { const d = new Date(o.createdAt); if (d.getMonth() + 1 !== filterMonth || d.getFullYear() !== filterYear) return false; }
    return true;
  });
  const totalPlatformCommission = orders.reduce((s, o) => s + (o.total * PLATFORM_COMMISSION_RATE), 0);

  const applyAuditPeriod = (period: 'today' | 'week' | 'month' | 'custom') => {
    setAuditPeriod(period);
    const now = new Date();
    if (period === 'today') {
      const today = now.toISOString().slice(0, 10);
      setAuditFrom(today); setAuditTo(today);
    } else if (period === 'week') {
      const from = new Date(now); from.setDate(now.getDate() - 6);
      setAuditFrom(from.toISOString().slice(0, 10)); setAuditTo(now.toISOString().slice(0, 10));
    } else if (period === 'month') {
      const from = new Date(now.getFullYear(), now.getMonth(), 1);
      setAuditFrom(from.toISOString().slice(0, 10)); setAuditTo(now.toISOString().slice(0, 10));
    }
  };

  const auditOrders = orders.filter(o => {
    const d = new Date(o.createdAt);
    return d >= new Date(auditFrom + 'T00:00:00') && d <= new Date(auditTo + 'T23:59:59');
  });
  const auditTotal = auditOrders.reduce((s, o) => s + o.total, 0);
  const auditCommission = auditOrders.reduce((s, o) => s + (o.commission || o.total * PLATFORM_COMMISSION_RATE), 0);

  const dailyMap = new Map<string, { count: number; total: number; commission: number }>();
  auditOrders.forEach(o => {
    const day = o.createdAt.slice(0, 10);
    const e = dailyMap.get(day) || { count: 0, total: 0, commission: 0 };
    dailyMap.set(day, { count: e.count + 1, total: e.total + o.total, commission: e.commission + (o.commission || o.total * PLATFORM_COMMISSION_RATE) });
  });
  const dailyRows = Array.from(dailyMap.entries()).sort((a, b) => a[0].localeCompare(b[0]));

  const producerMap = new Map<string, { name: string; units: number; total: number; commission: number }>();
  auditOrders.forEach(o => {
    o.items.forEach(item => {
      const pid = item.producerId || 'unknown';
      const e = producerMap.get(pid) || { name: item.producerName || 'Produtor', units: 0, total: 0, commission: 0 };
      const itemTotal = item.price * item.quantity;
      producerMap.set(pid, { name: e.name, units: e.units + item.quantity, total: e.total + itemTotal, commission: e.commission + itemTotal * PLATFORM_COMMISSION_RATE });
    });
  });
  const producerRows = Array.from(producerMap.values()).sort((a, b) => b.total - a.total);

  const generateAuditPDF = () => {
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const W = doc.internal.pageSize.getWidth();
    const GREEN_C: [number, number, number] = [46, 125, 50];

    doc.setFillColor(...GREEN_C);
    doc.rect(0, 0, W, 36, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(20);
    doc.text('Agro-Suste', 14, 15);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(8);
    doc.text('Relatório Financeiro / Auditoria', 14, 21);
    doc.text(`Período: ${auditFrom} a ${auditTo}`, 14, 27);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(10);
    doc.text(`${auditOrders.length} encomendas  |  ${auditTotal.toLocaleString()} MZN  |  Comissão: ${auditCommission.toLocaleString()} MZN`, W - 14, 22, { align: 'right' });

    autoTable(doc, {
      startY: 44,
      head: [['Data', 'Encomendas', 'Total Vendido', 'Comissão 5%', 'Líquido Produtores']],
      body: dailyRows.map(([day, d]) => [
        new Date(day + 'T12:00:00').toLocaleDateString('pt-MZ', { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' }),
        d.count,
        d.total.toLocaleString() + ' MZN',
        d.commission.toLocaleString() + ' MZN',
        (d.total - d.commission).toLocaleString() + ' MZN',
      ]),
      foot: [['TOTAL', auditOrders.length, auditTotal.toLocaleString() + ' MZN', auditCommission.toLocaleString() + ' MZN', (auditTotal - auditCommission).toLocaleString() + ' MZN']],
      headStyles: { fillColor: GREEN_C, textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 9 },
      footStyles: { fillColor: [245, 245, 240], fontStyle: 'bold', fontSize: 9 },
      styles: { fontSize: 9 },
      margin: { left: 14, right: 14 },
    });

    const y2 = (doc as any).lastAutoTable.finalY + 10;
    doc.setFont('helvetica', 'bold'); doc.setFontSize(11); doc.setTextColor(28, 28, 28);
    doc.text('Acerto por Produtor', 14, y2);
    autoTable(doc, {
      startY: y2 + 4,
      head: [['Produtor', 'Unid.', 'Total Bruto', 'Comissão AgroSuste', 'A Transferir']],
      body: producerRows.map(p => [p.name, p.units, p.total.toLocaleString() + ' MZN', p.commission.toLocaleString() + ' MZN', (p.total - p.commission).toLocaleString() + ' MZN']),
      headStyles: { fillColor: [109, 40, 217], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 9 },
      styles: { fontSize: 9 },
      margin: { left: 14, right: 14 },
    });

    const y3 = (doc as any).lastAutoTable.finalY + 10;
    doc.setFont('helvetica', 'bold'); doc.setFontSize(11); doc.setTextColor(28, 28, 28);
    doc.text('Detalhe de Encomendas', 14, y3);
    autoTable(doc, {
      startY: y3 + 4,
      head: [['Referência', 'Data', 'Cliente', 'Produtos', 'Método', 'Total', 'Comissão']],
      body: [...auditOrders].reverse().map(o => [
        o.id.slice(-10),
        new Date(o.createdAt).toLocaleDateString('pt-MZ', { day: '2-digit', month: '2-digit', year: 'numeric' }),
        o.buyerName,
        o.items.map(i => `${i.quantity}× ${i.name}`).join(', '),
        o.paymentMethod.toUpperCase(),
        o.total.toLocaleString() + ' MZN',
        (o.commission || o.total * PLATFORM_COMMISSION_RATE).toLocaleString() + ' MZN',
      ]),
      headStyles: { fillColor: [30, 30, 50], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 8 },
      styles: { fontSize: 8 },
      columnStyles: { 3: { cellWidth: 50 } },
      margin: { left: 14, right: 14 },
    });

    const H = doc.internal.pageSize.getHeight();
    doc.setFontSize(7.5); doc.setTextColor(150, 150, 150); doc.setFont('helvetica', 'normal');
    doc.text(`Gerado em ${new Date().toLocaleString('pt-MZ')} — Agro-Suste, Lda. NUIT: 401930248`, W / 2, H - 8, { align: 'center' });
    doc.save(`AuditFinanceira_${auditFrom}_${auditTo}.pdf`);
  };

  if (!isAuthorized && !loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center p-12 text-center gap-6">
        <div className="w-24 h-24 bg-rose-50 rounded-3xl flex items-center justify-center text-5xl">🔒</div>
        <div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">{t('hero_cta_auth')}</h2>
          <p className="text-gray-400 text-sm max-w-md">{t('admin_no_records')}</p>
        </div>
        <a href="#/auth" className="bg-[#1B5E20] text-white px-8 py-3 rounded-2xl font-bold text-sm shadow-lg hover:bg-[#0D3B12] transition-all">{t('admin_login_manager')}</a>
      </div>
    );
  }

  const handleTransfer = async () => {
    if (!transferModal) return;
    const amount = parseFloat(transferAmount);
    if (!amount || amount <= 0) return;
    setTransferring(true);
    await new Promise(r => setTimeout(r, 700));
    const phone = transferPhone.trim() || transferModal.balance.phone || '';
    if (phone && transferModal.balance.producerId) {
      ProducerFinancesService.setProducerPhone(transferModal.balance.producerId, phone);
    }
    const ref = transferMethod !== 'manual' ? `AUTO-${Date.now()}` : undefined;
    ProducerFinancesService.recordWithdrawal(transferModal.balance.producerId, amount, transferMethod, ref);
    setTransferring(false);
    setTransferModal(null);
    setTransferAmount('');
    setTransferPhone('');
  };

  const sidebarSections = [
    { label: null, items: [{ id: 'dashboard' as TabId, icon: <LayoutDashboard size={18} />, label: t('admin_dashboard') }] },
    { label: t('admin_profiles'), items: [
      { id: 'users' as TabId, icon: <Users size={18} />, label: t('admin_users') },
      { id: 'suppliers' as TabId, icon: <Store size={18} />, label: t('admin_suppliers') },
      { id: 'buyers' as TabId, icon: <ShoppingBag size={18} />, label: t('admin_buyers') },
      { id: 'transporters' as TabId, icon: <Truck size={18} />, label: t('admin_transporters') },
      { id: 'partners' as TabId, icon: <ShieldCheck size={18} />, label: t('admin_partners_nav') },
    ]},
    { label: t('admin_ops_title_nav'), items: [
      { id: 'products' as TabId, icon: <Package size={18} />, label: t('admin_products') },
      { id: 'categories' as TabId, icon: <Folder size={18} />, label: t('admin_categories') },
      { id: 'orders' as TabId, icon: <FileText size={18} />, label: t('admin_orders') },
      { id: 'logistics' as TabId, icon: <Navigation2 size={18} />, label: t('admin_logistics_nav') },
    ]},
    { label: t('admin_system'), items: [
      { id: 'reports' as TabId, icon: <PieChart size={18} />, label: t('admin_reports_finance') },
      { id: 'finances' as TabId, icon: <Wallet size={18} />, label: 'Carteiras Produtores' },
      { id: 'ratings' as TabId, icon: <Star size={18} />, label: t('admin_ratings') },
    ]},
  ];

  const roleColors: Record<string, string> = { [UserRole.SELLER]: 'bg-emerald-50 text-emerald-700', [UserRole.BUYER]: 'bg-blue-50 text-blue-700', [UserRole.TRANSPORTER]: 'bg-amber-50 text-amber-700', [UserRole.ADMIN]: 'bg-purple-50 text-purple-700', [UserRole.STRATEGIC_PARTNER]: 'bg-indigo-50 text-indigo-700', [UserRole.EXTENSIONIST]: 'bg-teal-50 text-teal-700' };
  const statusColors: Record<string, string> = { online: 'text-emerald-600 bg-emerald-50', offline: 'text-gray-500 bg-gray-100', blocked: 'text-red-600 bg-red-50', active: 'text-emerald-600 bg-emerald-50', inactive: 'text-gray-500 bg-gray-100' };

  return (
    <div className="flex h-screen bg-[#F5F5F0] font-inter overflow-hidden">
      {/* SIDEBAR */}
      <aside className="w-[240px] bg-white border-r border-gray-100 hidden md:flex flex-col h-full shrink-0 shadow-sm">
        <div className="h-[72px] border-b border-gray-100 flex items-center px-5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 bg-gradient-to-br from-[#1B5E20] to-[#2E7D32] rounded-xl flex items-center justify-center shadow-[0_4px_12px_rgba(27,94,32,0.3)]">
              <Logo className="w-5 h-5" color="white" />
            </div>
            <div>
              <p className="font-bold text-[#1C1C1C] text-sm leading-none">AgroSuste</p>
              <p className="text-[9px] text-[#2E7D32] font-bold uppercase tracking-widest mt-0.5">Admin Panel</p>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto py-4 px-3 space-y-1" style={{ scrollbarWidth: 'none' }}>
          {sidebarSections.map((section, si) => (
            <div key={si} className={si > 0 ? 'mt-2' : ''}>
              {section.label && <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest px-3 py-2">{section.label}</p>}
              {section.items.map(item => (
                <button key={item.id} onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all text-sm font-semibold ${activeTab === item.id ? 'bg-[#1B5E20] text-white shadow-[0_4px_12px_rgba(27,94,32,0.25)]' : 'text-gray-500 hover:bg-gray-50 hover:text-[#1B5E20]'}`}>
                  <span className={activeTab === item.id ? 'text-white' : 'text-gray-400'}>{item.icon}</span>
                  {item.label}
                </button>
              ))}
            </div>
          ))}
        </div>

        <div className="p-4 border-t border-gray-100 space-y-3">
          <button onClick={handleLogout} className="w-full flex items-center gap-2 py-2.5 px-3 rounded-xl text-red-500 hover:bg-red-50 transition-colors font-bold text-sm border border-red-100">
            <LogOut size={16} /> Sair da Conta
          </button>
          <div className="flex items-center gap-3 bg-gray-50 px-3 py-2.5 rounded-xl border border-gray-100">
            <div className="w-8 h-8 bg-gradient-to-br from-[#1B5E20] to-[#2E7D32] rounded-lg flex items-center justify-center text-white font-bold text-xs">{user?.fullName?.[0] || 'A'}</div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#1C1C1C] truncate">{user?.fullName || 'Admin'}</p>
              <p className="text-[9px] text-gray-400 truncate">{user?.email}</p>
            </div>
          </div>
        </div>
      </aside>

      {/* MOBILE SIDEBAR OVERLAY */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-0 z-[150] bg-black/50 backdrop-blur-sm" onClick={() => setMobileMenuOpen(false)}>
          <div className="absolute left-0 top-0 bottom-0 w-[280px] bg-white flex flex-col shadow-2xl animate-in slide-in-from-left duration-250" onClick={e => e.stopPropagation()}>
            <div className="h-[60px] border-b border-gray-100 flex items-center justify-between px-4">
              <div className="flex items-center gap-2">
                <Logo className="w-7 h-7" color="#2E7D32" />
                <span className="font-bold text-sm text-[#1C1C1C]">AgroSuste <span className="text-[#2E7D32]">Admin</span></span>
              </div>
              <button onClick={() => setMobileMenuOpen(false)} className="p-2 rounded-xl hover:bg-gray-50 transition-colors"><X size={18} className="text-gray-500" /></button>
            </div>
            <div className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
              {sidebarSections.map((section, si) => (
                <div key={si} className={si > 0 ? 'mt-2' : ''}>
                  {section.label && <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest px-3 py-2">{section.label}</p>}
                  {section.items.map(item => (
                    <button key={item.id} onClick={() => { setActiveTab(item.id); setMobileMenuOpen(false); }}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all text-sm font-semibold ${activeTab === item.id ? 'bg-[#1B5E20] text-white shadow-[0_4px_12px_rgba(27,94,32,0.25)]' : 'text-gray-500 hover:bg-gray-50 hover:text-[#1B5E20]'}`}>
                      <span className={activeTab === item.id ? 'text-white' : 'text-gray-400'}>{item.icon}</span>
                      {item.label}
                    </button>
                  ))}
                </div>
              ))}
            </div>
            <div className="p-4 border-t border-gray-100">
              <button onClick={handleLogout} className="w-full flex items-center gap-2 py-2.5 px-3 rounded-xl text-red-500 hover:bg-red-50 transition-colors font-bold text-sm border border-red-100">
                <LogOut size={16} /> Sair da Conta
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MOBILE HEADER */}
      <div className="md:hidden fixed top-0 left-0 right-0 bg-white border-b border-gray-100 h-[60px] flex items-center justify-between px-4 z-[100] shadow-sm">
        <div className="flex items-center gap-2">
          <button onClick={() => setMobileMenuOpen(true)} className="p-2 -ml-2 rounded-xl hover:bg-gray-50 transition-colors" aria-label="Abrir menu">
            <Menu size={20} className="text-gray-600" />
          </button>
          <Logo className="w-6 h-6" color="#2E7D32" />
          <span className="font-bold text-sm text-[#1C1C1C]">AgroSuste <span className="text-[#2E7D32]">Admin</span></span>
        </div>
        <div className="flex items-center gap-2">
          <NotificationBell userId={user?.id} />
          <span className="text-xs font-bold text-gray-500 bg-gray-100 px-2 py-1 rounded-lg capitalize">{activeTab}</span>
        </div>
      </div>

      {/* MAIN */}
      <main className="flex-1 overflow-y-auto h-full bg-[#F5F5F0] mt-[60px] md:mt-0" style={{ scrollbarWidth: 'none' }}>
        <div className="p-4 md:p-6 lg:p-8 max-w-7xl mx-auto">
          {/* PAGE HEADER */}
          <header className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-8 gap-4">
            <div>
              <h1 className="text-2xl font-bold text-[#1C1C1C] capitalize">{t(`admin_${activeTab}` as any) || activeTab.replace('_', ' ')}</h1>
              <p className="text-sm text-gray-400 mt-0.5">{t('admin_subtitle')}</p>
            </div>
            <div className="flex items-center gap-3">
              <button onClick={fetchOperationalData} className="p-2.5 bg-white rounded-xl border border-gray-200 text-gray-400 hover:text-[#2E7D32] hover:border-[#2E7D32]/30 transition-all shadow-sm" title="Actualizar">
                <RefreshCw size={16} />
              </button>
              <NotificationBell userId={user?.id} />
              {isAdmin && (
                <button onClick={() => setShowAddModal(true)} className="flex items-center gap-2 bg-[#1B5E20] hover:bg-[#0D3B12] text-white px-5 py-2.5 rounded-xl text-sm font-bold shadow-[0_4px_12px_rgba(27,94,32,0.3)] transition-all active:scale-95">
                  <Plus size={16} /> {t('admin_add_new')}
                </button>
              )}
            </div>
          </header>

          {/* DASHBOARD TAB */}
          {activeTab === 'dashboard' && (
            <div className="space-y-8 animate-in fade-in duration-400">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 items-stretch">
                {[
                  { icon: <Users size={20} />, label: t('admin_total_users'), value: loading ? '...' : stats.total, gradient: 'from-[#1A3A5C] to-[#0F2340]', sub: `${stats.sellers} prod. · ${stats.buyers} comp.` },
                  { icon: <Package size={20} />, label: t('admin_active_products'), value: loading ? '...' : products.length, gradient: 'from-[#1B5E20] to-[#0D3B12]', sub: 'No catálogo activo' },
                  { icon: <FileText size={20} />, label: t('admin_orders_count'), value: loading ? '...' : orders.length, gradient: 'from-slate-600 to-slate-700', sub: `${orders.filter(o => o.status !== 'entregue').length} pendentes` },
                  { icon: <DollarSign size={20} />, label: 'Comissão Plataforma', value: loading ? '...' : `${totalPlatformCommission.toLocaleString()} MZN`, gradient: 'from-[#2D1B69] to-[#1A0F3D]', sub: `Taxa: ${(PLATFORM_COMMISSION_RATE * 100).toFixed(0)}%` },
                ].map(card => (
                  <div key={card.label} className={`relative overflow-hidden rounded-2xl p-6 text-white bg-gradient-to-br ${card.gradient} shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300`}>
                    <div className="absolute top-0 right-0 w-24 h-24 bg-white/10 rounded-full -translate-y-10 translate-x-10" />
                    <div className="relative z-10">
                      <div className="p-2 bg-white/20 rounded-lg w-fit mb-3">{card.icon}</div>
                      <h3 className="text-2xl font-bold leading-none mb-1">{card.value}</h3>
                      <p className="text-white/70 text-[10px] font-bold uppercase tracking-widest">{card.label}</p>
                      {card.sub && <p className="text-white/50 text-[10px] mt-1">{card.sub}</p>}
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* ACTIVITY FEED */}
                <div className="lg:col-span-2 bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
                  <div className="px-6 py-5 border-b border-gray-50 flex justify-between items-center">
                    <h4 className="font-bold text-[#1C1C1C] flex items-center gap-2"><Activity size={16} className="text-[#2E7D32]" /> {t('admin_recent_activity')}</h4>
                    <button onClick={fetchOperationalData} className="text-xs font-bold text-[#2E7D32] bg-emerald-50 px-3 py-1.5 rounded-lg hover:bg-emerald-100 transition-colors">{t('profile_update')}</button>
                  </div>
                  <div className="p-6 space-y-4">
                    {activityLogs.slice(0, 6).map(log => {
                      const colors: Record<string, string> = { [LogType.SIGNUP]: 'bg-blue-100 text-blue-600', [LogType.LOGIN]: 'bg-emerald-100 text-emerald-600', [LogType.PRODUCT_ADD]: 'bg-amber-100 text-amber-600', [LogType.SYSTEM]: 'bg-purple-100 text-purple-600' };
                      const color = colors[log.type] || 'bg-gray-100 text-gray-500';
                      return (
                        <div key={log.id} className="flex gap-3 items-start">
                          <div className={`p-1.5 rounded-lg mt-0.5 flex-shrink-0 ${color}`}><ArrowRight size={12} /></div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm text-[#1C1C1C]"><span className="font-bold">{log.userName}</span>: {log.description}</p>
                            <p className="text-[10px] text-gray-400 mt-0.5">{new Date(log.timestamp).toLocaleString('pt-MZ')}</p>
                          </div>
                        </div>
                      );
                    })}
                    {activityLogs.length === 0 && !loading && <p className="text-gray-400 text-sm text-center py-6">{t('admin_no_activity')}</p>}
                  </div>
                </div>

                {/* QUICK STATS */}
                <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 space-y-4">
                  <h4 className="font-bold text-[#1C1C1C] flex items-center gap-2"><BarChart2 size={16} className="text-[#2E7D32]" /> Distribuição</h4>
                  {[
                    { label: 'Produtores', value: stats.sellers, total: stats.total, color: 'bg-emerald-600' },
                    { label: 'Compradores', value: stats.buyers, total: stats.total, color: 'bg-[#1A3A5C]' },
                    { label: 'Transportadores', value: stats.transporters, total: stats.total, color: 'bg-slate-500' },
                    { label: 'Parceiros', value: stats.partners, total: stats.total, color: 'bg-[#2D1B69]' },
                  ].map(item => (
                    <div key={item.label}>
                      <div className="flex justify-between items-center mb-1.5">
                        <p className="text-xs font-semibold text-gray-600">{item.label}</p>
                        <p className="text-xs font-bold text-[#1C1C1C]">{item.value}</p>
                      </div>
                      <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                        <div className={`h-full ${item.color} rounded-full transition-all duration-700`} style={{ width: item.total > 0 ? `${(item.value / item.total) * 100}%` : '0%' }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* USERS / SUPPLIERS / BUYERS / TRANSPORTERS */}
          {(['users', 'suppliers', 'buyers', 'transporters'] as TabId[]).includes(activeTab) && (
            <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden animate-in fade-in duration-300">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-gray-50/80 border-b border-gray-100">
                      {[t('admin_table_id'), t('admin_table_role'), t('admin_table_contact'), t('admin_table_status'), t('admin_table_actions')].map((h, i) => (
                        <th key={h} className={`py-4 px-6 text-[10px] font-bold text-gray-400 uppercase tracking-widest ${i === 4 ? 'text-right' : 'text-left'}`}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {users.filter(u => {
                      if (activeTab === 'suppliers') return u.role === UserRole.SELLER;
                      if (activeTab === 'buyers') return u.role === UserRole.BUYER;
                      if (activeTab === 'transporters') return u.role === UserRole.TRANSPORTER;
                      return true;
                    }).map(u => (
                      <tr key={u.id} className="hover:bg-gray-50/50 transition-colors group">
                        <td className="py-4 px-6">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#1B5E20]/10 to-[#2E7D32]/20 text-[#2E7D32] flex items-center justify-center font-bold text-sm flex-shrink-0">{u.fullName[0]}</div>
                            <div className="min-w-0">
                              <p className="font-bold text-sm text-[#1C1C1C] truncate">{u.fullName}</p>
                              <p className="text-[10px] text-gray-400 truncate">{u.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-6">
                          <span className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase ${roleColors[u.role] || 'bg-gray-100 text-gray-500'}`}>{u.role}</span>
                        </td>
                        <td className="py-4 px-6">
                          <p className="text-xs font-semibold text-[#1C1C1C]">{u.commercialPhone || u.phone || '—'}</p>
                          <p className="text-[10px] text-gray-400">{u.province || u.country}</p>
                        </td>
                        <td className="py-4 px-6">
                          <div className="space-y-1">
                            <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold ${statusColors[u.status] || 'bg-gray-100 text-gray-500'}`}>
                              <span className={`w-1.5 h-1.5 rounded-full ${u.status === 'online' ? 'bg-emerald-500 animate-pulse' : u.status === 'blocked' ? 'bg-red-500' : 'bg-gray-400'}`} />
                              {u.status}
                            </span>
                            {!u.isApproved && <span className="block text-[9px] font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded w-fit">{t('admin_pending')}</span>}
                          </div>
                        </td>
                        <td className="py-4 px-6 text-right">
                          <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button onClick={() => setSelectedUser(u)} className="p-2 bg-emerald-50 text-emerald-600 hover:bg-emerald-100 rounded-xl transition-colors border border-emerald-100" title="Ver"><UserCheck size={15} /></button>
                            {isAdmin && u.id !== user?.id && (
                              <button onClick={() => handleDeleteUser(u.id, u.fullName)} className="p-2 bg-red-50 text-red-500 hover:bg-red-100 rounded-xl transition-colors border border-red-100" title="Remover"><Ban size={15} /></button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                    {users.length === 0 && !loading && (
                      <tr><td colSpan={5} className="py-16 text-center text-gray-400 text-sm">{t('admin_no_users')}</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* PARTNERS */}
          {activeTab === 'partners' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-in fade-in duration-300">
              {filteredUsers.filter(u => u.role === UserRole.STRATEGIC_PARTNER).map(u => {
                const isInactive = u.status === 'inactive';
                const entityLabel = u.entityType === EntityType.NGO_INTL ? 'ONG Internacional'
                  : u.entityType === EntityType.ASSOCIATION ? 'Associação'
                  : u.entityType === EntityType.COOPERATIVE ? 'Cooperativa'
                  : u.entityType === EntityType.COMPANY ? 'Empresa'
                  : 'Parceiro';
                return (
                  <div key={u.id} className={`relative p-6 rounded-3xl border shadow-lg transition-all duration-300 flex flex-col ${isInactive ? 'bg-[#0A0F1A] border-[#1A2130] opacity-60' : 'bg-[#0F1729] border-[#1E2A3B] hover:shadow-2xl hover:-translate-y-1 hover:border-[#2A3B52]'}`}>
                    {/* Faixa inactivo */}
                    {isInactive && (
                      <div className="absolute top-3 right-3 flex items-center gap-1 bg-red-900/40 text-red-400 text-[9px] font-bold px-2 py-1 rounded-lg border border-red-800/40 uppercase tracking-widest">
                        <Ban size={9} /> Inactivo
                      </div>
                    )}

                    <div className="flex items-start justify-between mb-5">
                      <div className="w-14 h-14 rounded-2xl border border-white/10 flex items-center justify-center p-2 bg-white/5 overflow-hidden">
                        {u.logo ? <img src={u.logo} alt={u.entityName} className="max-w-full max-h-full object-contain" /> : <ShieldCheck size={26} className="text-white/30" />}
                      </div>
                      {!isInactive && (
                        <span className="text-[9px] bg-white/10 text-white/60 font-bold px-2.5 py-1 rounded-lg border border-white/10 tracking-widest uppercase">Verificado</span>
                      )}
                    </div>

                    <h4 className="font-bold text-white text-base mb-0.5 leading-snug">{u.entityName || u.fullName}</h4>
                    <p className="text-[10px] text-indigo-400/80 font-semibold mb-1 uppercase tracking-wider">{entityLabel}</p>
                    <p className="text-xs text-white/40 mb-5">{[u.district, u.province].filter(Boolean).join(', ') || 'Global'}</p>

                    <div className="mt-auto pt-4 border-t border-white/8 space-y-2.5">
                      <div className="flex justify-between text-xs"><span className="text-white/40">Contacto</span><span className="font-semibold text-white/80">{u.commercialPhone || '—'}</span></div>
                      <div className="flex justify-between text-xs"><span className="text-white/40">Email</span><span className="font-semibold text-white/80 truncate ml-2">{u.email}</span></div>
                      {u.location && (
                        <div className="flex justify-between text-xs items-center gap-1">
                          <span className="text-white/40 flex items-center gap-1"><Globe size={10} />Web</span>
                          <a href={u.location} target="_blank" rel="noopener noreferrer" className="font-semibold text-indigo-400 hover:text-indigo-300 truncate ml-2 max-w-[160px]">{u.location.replace(/^https?:\/\//, '')}</a>
                        </div>
                      )}
                    </div>

                    {/* Botões de acção */}
                    <div className="mt-4 flex gap-2">
                      <button
                        onClick={() => setSelectedUser(u)}
                        className="flex-1 py-2.5 rounded-xl border border-white/20 text-white/70 font-bold text-xs hover:bg-white/10 hover:text-white hover:border-white/40 transition-all"
                      >
                        {t('admin_partner_manage')}
                      </button>
                      <button
                        onClick={() => handleTogglePartnerStatus(u.id)}
                        title={isInactive ? 'Activar parceiro' : 'Desactivar parceiro'}
                        className={`px-3 py-2.5 rounded-xl border font-bold text-xs transition-all ${isInactive ? 'border-emerald-700/50 text-emerald-400 hover:bg-emerald-900/30' : 'border-amber-700/40 text-amber-400 hover:bg-amber-900/30'}`}
                      >
                        {isInactive ? <CheckCircle size={15} /> : <Ban size={15} />}
                      </button>
                      {isAdmin && (
                        <button
                          onClick={() => handleDeleteUser(u.id, u.entityName || u.fullName)}
                          title="Eliminar parceiro"
                          className="px-3 py-2.5 rounded-xl border border-red-800/40 text-red-400 hover:bg-red-900/30 font-bold text-xs transition-all"
                        >
                          <XCircle size={15} />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
              {filteredUsers.filter(u => u.role === UserRole.STRATEGIC_PARTNER).length === 0 && (
                <div className="col-span-3 bg-[#0F1729] rounded-3xl p-16 text-center border border-[#1E2A3B]">
                  <div className="w-16 h-16 bg-white/5 rounded-2xl flex items-center justify-center mx-auto mb-4"><ShieldCheck size={28} className="text-white/20" /></div>
                  <p className="text-white/40">Nenhum parceiro estratégico registado.</p>
                </div>
              )}
            </div>
          )}

          {/* PRODUCTS */}
          {activeTab === 'products' && (
            <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden animate-in fade-in duration-300">
              {saveError && (
                <div className="mx-4 mt-4 px-4 py-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700 font-medium flex items-start justify-between gap-3">
                  <span>{saveError}</span>
                  <button onClick={() => setSaveError(null)} className="shrink-0 text-red-400 hover:text-red-600 font-bold">✕</button>
                </div>
              )}
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-gray-50/80 border-b border-gray-100">
                      {[t('admin_products'), t('admin_categories'), t('profile_price_mzn'), t('profile_active_stock'), t('admin_table_actions')].map((h, i) => (
                        <th key={h} className={`py-4 px-6 text-[10px] font-bold text-gray-400 uppercase tracking-widest ${i === 4 ? 'text-right' : 'text-left'}`}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {products.map(p => {
                      const cat = categories.find((c: any) => c.id === p.categoryId);
                      return (
                        <tr key={p.id} className="hover:bg-gray-50/50 transition-colors group">
                          <td className="py-4 px-6">
                            <div className="flex items-center gap-3">
                              <div className="w-12 h-12 rounded-xl overflow-hidden bg-gray-100 flex-shrink-0"><img src={p.images[0]} className="w-full h-full object-cover" /></div>
                              <div>
                                <p className="font-bold text-sm text-[#1C1C1C]">{p.name}</p>
                                <p className="text-[10px] text-gray-400">{p.producerName}</p>
                              </div>
                            </div>
                          </td>
                          <td className="py-4 px-6"><span className="text-xs bg-gray-100 text-gray-600 px-2.5 py-1 rounded-lg font-semibold">{cat?.icon} {cat ? t(cat.name as any) : 'Geral'}</span></td>
                          <td className="py-4 px-6"><p className="font-bold text-sm text-[#1C1C1C]">{p.price.toLocaleString()} <span className="text-gray-400 font-normal">MZN</span></p></td>
                          <td className="py-4 px-6">
                            <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold ${p.stock > 10 ? 'bg-emerald-50 text-emerald-700' : p.stock > 0 ? 'bg-amber-50 text-amber-700' : 'bg-red-50 text-red-600'}`}>
                              <span className={`w-1.5 h-1.5 rounded-full ${p.stock > 10 ? 'bg-emerald-500' : p.stock > 0 ? 'bg-amber-500' : 'bg-red-500'}`} />
                              {p.stock} {p.unit}
                            </span>
                          </td>
                          <td className="py-4 px-6">
                            <div className="flex items-center justify-end gap-2">
                              <button onClick={() => openEditProduct(p)} title="Editar produto" className="opacity-0 group-hover:opacity-100 p-2 bg-blue-50 text-blue-400 hover:text-blue-600 rounded-xl transition-all"><Pencil size={15} /></button>
                              <button onClick={() => handleDeleteProduct(p.id, p.name)} title="Eliminar produto" className="opacity-0 group-hover:opacity-100 p-2 bg-red-50 text-red-400 hover:text-red-600 rounded-xl transition-all"><XCircle size={16} /></button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                    {products.length === 0 && <tr><td colSpan={5} className="py-16 text-center text-gray-400 text-sm">Nenhum produto no catálogo.</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* CATEGORIES */}
          {activeTab === 'categories' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 animate-in fade-in duration-300">
              {categories.map((c: any) => (
                <div key={c.id} className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm hover:shadow-md hover:-translate-y-0.5 hover:border-[#2E7D32]/20 transition-all group flex items-center gap-4">
                  <div className="w-12 h-12 bg-gradient-to-br from-gray-50 to-gray-100 rounded-2xl flex items-center justify-center text-2xl flex-shrink-0">{c.icon}</div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-sm text-[#1C1C1C]">{t(c.name as any)}</p>
                    <span className="text-[9px] bg-emerald-50 text-emerald-700 font-bold px-2 py-0.5 rounded-md">Ativa</span>
                  </div>
                  <button className="opacity-0 group-hover:opacity-100 p-2 bg-gray-50 text-gray-400 hover:text-[#2E7D32] rounded-xl transition-all"><Settings size={15} /></button>
                </div>
              ))}
            </div>
          )}

          {/* ORDERS */}
          {activeTab === 'orders' && (
            <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden animate-in fade-in duration-300">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-gray-50/80 border-b border-gray-100">
                      {['ID', t('admin_table_date'), t('admin_table_total'), t('profile_status'), t('admin_table_actions')].map((h, i) => (
                        <th key={h} className={`py-4 px-6 text-[10px] font-bold text-gray-400 uppercase tracking-widest ${i === 4 ? 'text-right' : 'text-left'}`}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {orders.map(o => (
                      <tr key={o.id} className="hover:bg-gray-50/50 transition-colors">
                        <td className="py-4 px-6 font-bold text-sm text-[#1C1C1C]">{o.id}</td>
                        <td className="py-4 px-6 text-xs text-gray-500">{new Date(o.createdAt).toLocaleDateString('pt-MZ')}</td>
                        <td className="py-4 px-6"><p className="font-bold text-sm text-[#1C1C1C]">{o.total.toLocaleString()} <span className="text-gray-400 font-normal text-xs">MZN</span></p></td>
                        <td className="py-4 px-6">
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase ${o.status === 'entregue' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${o.status === 'entregue' ? 'bg-emerald-500' : 'bg-amber-500'}`} />{o.status}
                          </span>
                        </td>
                        <td className="py-4 px-6 text-right"><button onClick={() => setSelectedOrder(o)} className="p-2 text-gray-400 hover:text-[#2E7D32] hover:bg-emerald-50 rounded-xl transition-colors"><Eye size={15} /></button></td>
                      </tr>
                    ))}
                    {orders.length === 0 && <tr><td colSpan={5} className="py-16 text-center text-gray-400 text-sm">{t('admin_no_orders')}</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* LOGISTICS */}
          {activeTab === 'logistics' && (
            <div className="space-y-6 animate-in fade-in duration-300">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                {[
                  { label: t('admin_log_pickup_delivery'), value: deliveryRequests.length, gradient: 'from-[#1A3A5C] to-[#0F2340]', icon: <Layers size={20} /> },
                  { label: t('admin_log_transit'), value: deliveryRequests.filter(r => r.status === DeliveryStatus.EM_ROTA).length, gradient: 'from-slate-600 to-slate-700', icon: <Truck size={20} /> },
                  { label: t('admin_log_finished'), value: deliveryRequests.filter(r => r.status === DeliveryStatus.ENTREGUE).length, gradient: 'from-[#1B5E20] to-[#0D3B12]', icon: <CheckCircle size={20} /> },
                ].map(s => (
                  <div key={s.label} className={`relative overflow-hidden rounded-2xl p-6 text-white bg-gradient-to-br ${s.gradient} shadow-lg`}>
                    <div className="absolute top-0 right-0 w-20 h-20 bg-white/10 rounded-full -translate-y-8 translate-x-8" />
                    <div className="relative z-10">
                      <div className="p-2 bg-white/20 rounded-lg w-fit mb-3">{s.icon}</div>
                      <h4 className="text-2xl font-bold">{s.value}</h4>
                      <p className="text-white/70 text-[10px] font-bold uppercase tracking-widest mt-0.5">{s.label}</p>
                    </div>
                  </div>
                ))}
              </div>
              <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
                <div className="px-6 py-5 border-b border-gray-50"><h4 className="font-bold text-[#1C1C1C] flex items-center gap-2"><Navigation2 size={16} className="text-[#2E7D32]" /> {t('admin_log_global_routes')}</h4></div>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="bg-gray-50/80 border-b border-gray-100">
                        {[t('admin_guide'), t('admin_origin_destination'), t('admin_status'), t('admin_details')].map((h, i) => (
                          <th key={h} className={`py-4 px-6 text-[10px] font-bold text-gray-400 uppercase tracking-widest ${i === 3 ? 'text-right' : 'text-left'}`}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {deliveryRequests.map(r => (
                        <tr key={r.id} className="hover:bg-gray-50/50 transition-colors">
                          <td className="py-4 px-6 font-bold text-sm text-[#1C1C1C]">{r.id}</td>
                          <td className="py-4 px-6">
                            <div className="flex items-center gap-2 text-sm">
                              <span className="text-red-500">📍</span><span className="text-gray-600 truncate max-w-[120px]">{r.pickup_address}</span>
                              <span className="text-gray-300">→</span>
                              <span className="text-emerald-500">🏁</span><span className="text-gray-600 truncate max-w-[120px]">{r.delivery_address}</span>
                            </div>
                          </td>
                          <td className="py-4 px-6">
                            <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase ${r.status === DeliveryStatus.ENTREGUE ? 'bg-emerald-50 text-emerald-700' : r.status === DeliveryStatus.CANCELADO ? 'bg-red-50 text-red-700' : r.status === DeliveryStatus.EM_ROTA ? 'bg-amber-50 text-amber-700' : 'bg-blue-50 text-blue-700'}`}>
                              <span className={`w-1.5 h-1.5 rounded-full ${r.status === DeliveryStatus.ENTREGUE ? 'bg-emerald-500' : r.status === DeliveryStatus.EM_ROTA ? 'bg-amber-500 animate-pulse' : 'bg-blue-500'}`} />{r.status}
                            </span>
                          </td>
                          <td className="py-4 px-6 text-right">
                            <button onClick={() => setSelectedDelivery(r)} className="p-2 bg-emerald-50 text-emerald-600 hover:bg-emerald-100 rounded-xl transition-colors"><Eye size={15} /></button>
                          </td>
                        </tr>
                      ))}
                      {deliveryRequests.length === 0 && <tr><td colSpan={4} className="py-12 text-center text-gray-400 text-sm">Nenhuma rota registada.</td></tr>}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* REPORTS / AUDITORIA FINANCEIRA */}
          {activeTab === 'reports' && (
            <div className="space-y-6 animate-in fade-in duration-300">

              {/* Filter bar */}
              <div className="bg-white p-5 rounded-3xl border border-gray-100 shadow-sm">
                <div className="flex flex-wrap items-end gap-4">
                  <div>
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2 flex items-center gap-1.5"><Calendar size={11} /> Período</p>
                    <div className="flex gap-2">
                      {(['today', 'week', 'month', 'custom'] as const).map(p => (
                        <button key={p} onClick={() => applyAuditPeriod(p)}
                          className={`px-3 py-2 rounded-xl text-xs font-bold transition-all ${auditPeriod === p ? 'bg-[#1B5E20] text-white shadow-md' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
                          {p === 'today' ? 'Hoje' : p === 'week' ? '7 Dias' : p === 'month' ? 'Este Mês' : 'Personalizado'}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex gap-2 items-end">
                    <div>
                      <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">De</p>
                      <input type="date" value={auditFrom} onChange={e => { setAuditFrom(e.target.value); setAuditPeriod('custom'); }}
                        className="px-3 py-2.5 rounded-xl border border-gray-200 text-sm font-medium focus:border-[#2E7D32] outline-none" />
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">Até</p>
                      <input type="date" value={auditTo} onChange={e => { setAuditTo(e.target.value); setAuditPeriod('custom'); }}
                        className="px-3 py-2.5 rounded-xl border border-gray-200 text-sm font-medium focus:border-[#2E7D32] outline-none" />
                    </div>
                  </div>
                  <button onClick={generateAuditPDF}
                    className="ml-auto flex items-center gap-2 bg-[#1B5E20] text-white px-5 py-3 rounded-xl text-sm font-bold shadow-[0_4px_12px_rgba(27,94,32,0.3)] hover:bg-[#0D3B12] transition-all active:scale-95">
                    <Download size={15} /> Exportar PDF
                  </button>
                </div>
              </div>

              {/* KPI cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Total Vendido', value: auditTotal.toLocaleString() + ' MZN', icon: <TrendingUp size={18} />, gradient: 'from-emerald-500 to-teal-600' },
                  { label: 'Comissão AgroSuste (5%)', value: auditCommission.toLocaleString() + ' MZN', icon: <DollarSign size={18} />, gradient: 'from-purple-500 to-violet-600' },
                  { label: 'Líquido para Produtores', value: (auditTotal - auditCommission).toLocaleString() + ' MZN', icon: <Users size={18} />, gradient: 'from-blue-500 to-indigo-600' },
                  { label: 'Encomendas', value: auditOrders.length, icon: <ShoppingBag size={18} />, gradient: 'from-orange-400 to-red-500' },
                ].map(card => (
                  <div key={card.label} className={`relative overflow-hidden rounded-2xl p-5 text-white bg-gradient-to-br ${card.gradient} shadow-lg`}>
                    <div className="absolute top-0 right-0 w-16 h-16 bg-white/10 rounded-full -translate-y-6 translate-x-6" />
                    <div className="relative z-10">
                      <div className="p-2 bg-white/20 rounded-lg w-fit mb-3">{card.icon}</div>
                      <h4 className="text-xl font-bold leading-tight">{card.value}</h4>
                      <p className="text-white/70 text-[10px] font-bold uppercase tracking-widest mt-1">{card.label}</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Daily breakdown */}
              <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-50">
                  <h3 className="font-bold text-[#1C1C1C]">Vendas por Dia</h3>
                  <p className="text-xs text-gray-400 mt-0.5">{dailyRows.length} dias com vendas no período</p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="bg-gray-50">
                        <th className="py-3 px-6 text-left text-[10px] font-bold text-gray-400 uppercase tracking-widest">Data</th>
                        <th className="py-3 px-4 text-center text-[10px] font-bold text-gray-400 uppercase tracking-widest">Encomendas</th>
                        <th className="py-3 px-4 text-right text-[10px] font-bold text-gray-400 uppercase tracking-widest">Total Vendido</th>
                        <th className="py-3 px-4 text-right text-[10px] font-bold text-gray-400 uppercase tracking-widest">Comissão 5%</th>
                        <th className="py-3 px-4 text-right text-[10px] font-bold text-gray-400 uppercase tracking-widest">Líquido Produtores</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {dailyRows.length === 0
                        ? <tr><td colSpan={5} className="py-12 text-center text-gray-400 text-sm">Nenhuma venda no período seleccionado</td></tr>
                        : dailyRows.map(([day, d]) => (
                          <tr key={day} className="hover:bg-gray-50/50 transition-colors">
                            <td className="py-3.5 px-6 font-bold text-sm text-[#1C1C1C]">
                              {new Date(day + 'T12:00:00').toLocaleDateString('pt-MZ', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })}
                            </td>
                            <td className="py-3.5 px-4 text-center">
                              <span className="bg-gray-100 text-gray-700 font-bold text-xs px-2.5 py-1 rounded-lg">{d.count}</span>
                            </td>
                            <td className="py-3.5 px-4 text-right font-bold text-[#1C1C1C] text-sm">{d.total.toLocaleString()} MZN</td>
                            <td className="py-3.5 px-4 text-right font-semibold text-purple-600 text-sm">{d.commission.toLocaleString()} MZN</td>
                            <td className="py-3.5 px-4 text-right font-bold text-emerald-700 text-sm">{(d.total - d.commission).toLocaleString()} MZN</td>
                          </tr>
                        ))
                      }
                    </tbody>
                    {dailyRows.length > 0 && (
                      <tfoot className="bg-gray-50 border-t-2 border-gray-200">
                        <tr>
                          <td className="py-3.5 px-6 font-black text-[11px] uppercase text-gray-500 tracking-widest">TOTAL</td>
                          <td className="py-3.5 px-4 text-center font-bold text-[#1C1C1C]">{auditOrders.length}</td>
                          <td className="py-3.5 px-4 text-right font-black text-[#1C1C1C]">{auditTotal.toLocaleString()} MZN</td>
                          <td className="py-3.5 px-4 text-right font-black text-purple-700">{auditCommission.toLocaleString()} MZN</td>
                          <td className="py-3.5 px-4 text-right font-black text-emerald-700">{(auditTotal - auditCommission).toLocaleString()} MZN</td>
                        </tr>
                      </tfoot>
                    )}
                  </table>
                </div>
              </div>

              {/* Producer breakdown */}
              <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-50">
                  <h3 className="font-bold text-[#1C1C1C]">Acerto por Produtor</h3>
                  <p className="text-xs text-gray-400 mt-0.5">Valor líquido a transferir a cada produtor após comissão</p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="bg-gray-50">
                        <th className="py-3 px-6 text-left text-[10px] font-bold text-gray-400 uppercase tracking-widest">Produtor</th>
                        <th className="py-3 px-4 text-center text-[10px] font-bold text-gray-400 uppercase tracking-widest">Unid. Vendidas</th>
                        <th className="py-3 px-4 text-right text-[10px] font-bold text-gray-400 uppercase tracking-widest">Total Bruto</th>
                        <th className="py-3 px-4 text-right text-[10px] font-bold text-gray-400 uppercase tracking-widest">Comissão AgroSuste</th>
                        <th className="py-3 px-4 text-right text-[10px] font-bold text-gray-400 uppercase tracking-widest">A Transferir</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {producerRows.length === 0
                        ? <tr><td colSpan={5} className="py-12 text-center text-gray-400 text-sm">Sem dados para o período</td></tr>
                        : producerRows.map((p, i) => (
                          <tr key={i} className="hover:bg-gray-50/50 transition-colors">
                            <td className="py-3.5 px-6">
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 bg-emerald-50 rounded-xl flex items-center justify-center font-bold text-emerald-700 text-sm flex-shrink-0">{p.name[0]}</div>
                                <span className="font-bold text-sm text-[#1C1C1C]">{p.name}</span>
                              </div>
                            </td>
                            <td className="py-3.5 px-4 text-center font-semibold text-gray-600 text-sm">{p.units}</td>
                            <td className="py-3.5 px-4 text-right font-bold text-[#1C1C1C] text-sm">{p.total.toLocaleString()} MZN</td>
                            <td className="py-3.5 px-4 text-right font-semibold text-purple-600 text-sm">− {p.commission.toLocaleString()} MZN</td>
                            <td className="py-3.5 px-4 text-right">
                              <span className="bg-emerald-50 text-emerald-800 font-black text-sm px-3 py-1.5 rounded-xl inline-block">{(p.total - p.commission).toLocaleString()} MZN</span>
                            </td>
                          </tr>
                        ))
                      }
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Order detail */}
              <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-50">
                  <h3 className="font-bold text-[#1C1C1C]">Detalhe das Encomendas</h3>
                  <p className="text-xs text-gray-400 mt-0.5">Registo completo para auditoria — {auditOrders.length} encomendas</p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="bg-gray-50">
                        <th className="py-3 px-6 text-left text-[10px] font-bold text-gray-400 uppercase tracking-widest">Referência</th>
                        <th className="py-3 px-4 text-left text-[10px] font-bold text-gray-400 uppercase tracking-widest">Data / Hora</th>
                        <th className="py-3 px-4 text-left text-[10px] font-bold text-gray-400 uppercase tracking-widest">Cliente</th>
                        <th className="py-3 px-4 text-left text-[10px] font-bold text-gray-400 uppercase tracking-widest">Produtos</th>
                        <th className="py-3 px-4 text-center text-[10px] font-bold text-gray-400 uppercase tracking-widest">Método</th>
                        <th className="py-3 px-4 text-right text-[10px] font-bold text-gray-400 uppercase tracking-widest">Total</th>
                        <th className="py-3 px-4 text-right text-[10px] font-bold text-gray-400 uppercase tracking-widest">Comissão</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {auditOrders.length === 0
                        ? <tr><td colSpan={7} className="py-12 text-center text-gray-400 text-sm">Nenhuma encomenda no período</td></tr>
                        : [...auditOrders].reverse().map((o, i) => (
                          <tr key={i} className="hover:bg-gray-50/50 transition-colors text-sm">
                            <td className="py-3 px-6 font-mono text-[11px] text-gray-500">{o.id.slice(-12)}</td>
                            <td className="py-3 px-4 text-gray-600 text-[12px] whitespace-nowrap">
                              {new Date(o.createdAt).toLocaleDateString('pt-MZ', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                              <br /><span className="text-gray-400 text-[11px]">{new Date(o.createdAt).toLocaleTimeString('pt-MZ', { hour: '2-digit', minute: '2-digit' })}</span>
                            </td>
                            <td className="py-3 px-4">
                              <p className="font-semibold text-[#1C1C1C] text-[12px]">{o.buyerName}</p>
                              <p className="text-gray-400 text-[11px]">{o.buyerPhone}</p>
                            </td>
                            <td className="py-3 px-4 max-w-[180px]">
                              {o.items.map((item, j) => (
                                <span key={j} className="inline-block bg-gray-100 text-gray-600 text-[10px] font-semibold px-2 py-0.5 rounded-md mr-1 mb-1">{item.quantity}× {item.name}</span>
                              ))}
                            </td>
                            <td className="py-3 px-4 text-center">
                              <span className="bg-gray-100 text-gray-700 text-[10px] font-bold px-2.5 py-1 rounded-lg uppercase">{o.paymentMethod}</span>
                            </td>
                            <td className="py-3 px-4 text-right font-bold text-[#1C1C1C]">{o.total.toLocaleString()} MZN</td>
                            <td className="py-3 px-4 text-right font-semibold text-purple-600">{(o.commission || o.total * PLATFORM_COMMISSION_RATE).toLocaleString()} MZN</td>
                          </tr>
                        ))
                      }
                    </tbody>
                  </table>
                </div>
              </div>

            </div>
          )}

          {/* FINANCES — CARTEIRAS PRODUTORES */}
          {activeTab === 'finances' && (() => {
            const escrow = ProducerFinancesService.totalEscrow();
            const paidOut = ProducerFinancesService.totalPaidOut();
            const totalCommission = orders.reduce((s, o) => s + (o.commission || o.total * PLATFORM_COMMISSION_RATE), 0);
            const visibleTxns = finSelectedProducer
              ? finTxns.filter(t => t.producerId === finSelectedProducer)
              : finTxns;

            return (
              <div className="space-y-6 animate-in fade-in duration-300">

                {/* KPI row */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {[
                    { label: 'Em Escrow (a pagar)', value: escrow.toLocaleString() + ' MZN', icon: <Wallet size={20} />, color: 'from-blue-500 to-indigo-600' },
                    { label: 'Total Pago a Produtores', value: paidOut.toLocaleString() + ' MZN', icon: <ArrowUpRight size={20} />, color: 'from-emerald-500 to-teal-600' },
                    { label: 'Comissão AgroSuste (5%)', value: totalCommission.toLocaleString() + ' MZN', icon: <DollarSign size={20} />, color: 'from-purple-500 to-violet-600' },
                  ].map(c => (
                    <div key={c.label} className={`relative overflow-hidden rounded-2xl p-5 text-white bg-gradient-to-br ${c.color} shadow-lg`}>
                      <div className="absolute top-0 right-0 w-16 h-16 bg-white/10 rounded-full -translate-y-6 translate-x-6" />
                      <div className="relative z-10">
                        <div className="p-2 bg-white/20 rounded-lg w-fit mb-3">{c.icon}</div>
                        <h4 className="text-xl font-bold leading-tight">{c.value}</h4>
                        <p className="text-white/70 text-[10px] font-bold uppercase tracking-widest mt-1">{c.label}</p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Producer balances table */}
                <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
                  <div className="px-6 py-4 border-b border-gray-50 flex items-center justify-between">
                    <div>
                      <h3 className="font-bold text-[#1C1C1C]">Saldo por Produtor</h3>
                      <p className="text-xs text-gray-400 mt-0.5">Valor líquido acumulado após dedução da comissão de 5%</p>
                    </div>
                    {finSelectedProducer && (
                      <button onClick={() => setFinSelectedProducer(null)} className="text-xs text-gray-400 hover:text-gray-600 flex items-center gap-1">
                        <X size={12} /> Ver todos
                      </button>
                    )}
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="bg-gray-50">
                          <th className="py-3 px-6 text-left text-[10px] font-bold text-gray-400 uppercase tracking-widest">Produtor</th>
                          <th className="py-3 px-4 text-right text-[10px] font-bold text-gray-400 uppercase tracking-widest">Total Ganho</th>
                          <th className="py-3 px-4 text-right text-[10px] font-bold text-gray-400 uppercase tracking-widest">Já Pago</th>
                          <th className="py-3 px-4 text-right text-[10px] font-bold text-gray-400 uppercase tracking-widest">Saldo Disponível</th>
                          <th className="py-3 px-4 text-center text-[10px] font-bold text-gray-400 uppercase tracking-widest">Acção</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-50">
                        {producerBalances.length === 0 ? (
                          <tr><td colSpan={5} className="py-12 text-center text-gray-400 text-sm">Nenhuma venda registada ainda. Os saldos aparecem automaticamente após cada compra.</td></tr>
                        ) : producerBalances.map(b => (
                          <tr key={b.producerId} className={`hover:bg-gray-50/50 transition-colors ${finSelectedProducer === b.producerId ? 'bg-blue-50/30' : ''}`}>
                            <td className="py-3.5 px-6">
                              <div className="flex items-center gap-3">
                                <div className="w-9 h-9 bg-emerald-50 rounded-xl flex items-center justify-center font-bold text-emerald-700 text-sm flex-shrink-0">
                                  {b.producerName[0]?.toUpperCase()}
                                </div>
                                <div>
                                  <button onClick={() => setFinSelectedProducer(finSelectedProducer === b.producerId ? null : b.producerId)} className="font-bold text-sm text-[#1C1C1C] hover:text-[#2E7D32] transition-colors text-left">{b.producerName}</button>
                                  {b.phone && <p className="text-[11px] text-gray-400">{b.phone}</p>}
                                </div>
                              </div>
                            </td>
                            <td className="py-3.5 px-4 text-right text-sm font-semibold text-gray-600">{b.totalEarned.toLocaleString()} MZN</td>
                            <td className="py-3.5 px-4 text-right text-sm font-semibold text-purple-600">{b.totalWithdrawn.toLocaleString()} MZN</td>
                            <td className="py-3.5 px-4 text-right">
                              <span className={`font-black text-sm px-3 py-1.5 rounded-xl inline-block ${b.available > 0 ? 'bg-emerald-50 text-emerald-800' : 'bg-gray-100 text-gray-500'}`}>
                                {b.available.toLocaleString()} MZN
                              </span>
                            </td>
                            <td className="py-3.5 px-4 text-center">
                              <button
                                disabled={b.available <= 0}
                                onClick={() => { setTransferModal({ balance: b }); setTransferAmount(b.available.toFixed(2)); setTransferPhone(b.phone || ''); }}
                                className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all bg-[#1B5E20] text-white hover:bg-[#0D3B12] disabled:opacity-30 disabled:cursor-not-allowed shadow-sm mx-auto"
                              >
                                <Send size={12} /> Transferir
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Transaction history */}
                <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
                  <div className="px-6 py-4 border-b border-gray-50">
                    <h3 className="font-bold text-[#1C1C1C]">Histórico de Movimentos</h3>
                    <p className="text-xs text-gray-400 mt-0.5">{finSelectedProducer ? `${producerBalances.find(b => b.producerId === finSelectedProducer)?.producerName} — ` : ''}Todas as entradas e saídas</p>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="bg-gray-50">
                          <th className="py-3 px-6 text-left text-[10px] font-bold text-gray-400 uppercase tracking-widest">Data</th>
                          <th className="py-3 px-4 text-left text-[10px] font-bold text-gray-400 uppercase tracking-widest">Produtor</th>
                          <th className="py-3 px-4 text-left text-[10px] font-bold text-gray-400 uppercase tracking-widest">Tipo</th>
                          <th className="py-3 px-4 text-left text-[10px] font-bold text-gray-400 uppercase tracking-widest">Referência</th>
                          <th className="py-3 px-4 text-right text-[10px] font-bold text-gray-400 uppercase tracking-widest">Valor</th>
                          <th className="py-3 px-4 text-center text-[10px] font-bold text-gray-400 uppercase tracking-widest">Estado</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-50">
                        {visibleTxns.length === 0 ? (
                          <tr><td colSpan={6} className="py-10 text-center text-gray-400 text-sm">Sem movimentos</td></tr>
                        ) : visibleTxns.slice(0, 50).map(t => (
                          <tr key={t.id} className="hover:bg-gray-50/40 transition-colors text-sm">
                            <td className="py-3 px-6 text-gray-500 text-[12px] whitespace-nowrap">
                              {new Date(t.createdAt).toLocaleDateString('pt-MZ', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                              <br /><span className="text-gray-400 text-[10px]">{new Date(t.createdAt).toLocaleTimeString('pt-MZ', { hour: '2-digit', minute: '2-digit' })}</span>
                            </td>
                            <td className="py-3 px-4 font-semibold text-[#1C1C1C]">{t.producerName}</td>
                            <td className="py-3 px-4">
                              {t.type === 'credit' ? (
                                <span className="flex items-center gap-1.5 text-emerald-700 font-bold text-[11px]">
                                  <ArrowDownLeft size={13} /> Crédito de Venda
                                </span>
                              ) : (
                                <span className="flex items-center gap-1.5 text-purple-700 font-bold text-[11px]">
                                  <ArrowUpRight size={13} /> Levantamento
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-4 text-gray-400 text-[11px] font-mono">{t.orderId || t.transferRef || '—'}</td>
                            <td className={`py-3 px-4 text-right font-bold ${t.net > 0 ? 'text-emerald-700' : 'text-red-600'}`}>
                              {t.net > 0 ? '+' : ''}{t.net.toLocaleString()} MZN
                            </td>
                            <td className="py-3 px-4 text-center">
                              <span className={`text-[10px] font-bold px-2.5 py-1 rounded-lg ${t.status === 'completed' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                                {t.status === 'completed' ? 'Concluído' : 'Pendente'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

              </div>
            );
          })()}

          {/* RATINGS */}
          {activeTab === 'ratings' && (() => {
            const stats = RatingsService.stats(ratings);
            const filtered = ratings.filter(r =>
              (ratingFilter === null || r.stars === ratingFilter) &&
              (ratingCatFilter === 'all' || r.category === ratingCatFilter)
            );
            const CAT_LABELS: Record<string, string> = { plataforma: '🌐 Plataforma', produtos: '🌿 Produtos', entrega: '🚚 Entrega', suporte: '💬 Suporte' };

            return (
              <div className="space-y-6 animate-in fade-in duration-300">

                {/* Summary */}
                <div className="grid grid-cols-1 lg:grid-cols-[auto_1fr] gap-5">

                  {/* Score card */}
                  <div className="bg-gradient-to-br from-amber-400 to-orange-400 rounded-3xl p-8 text-white text-center min-w-[200px] shadow-lg">
                    <p className="text-white/70 text-[11px] font-bold uppercase tracking-widest mb-2">Média Geral</p>
                    <div className="text-7xl font-black leading-none mb-2">{stats.avg.toFixed(1)}</div>
                    <div className="flex justify-center gap-1 mb-3">
                      {[1,2,3,4,5].map(n => (
                        <Star key={n} size={18} fill={n <= Math.round(stats.avg) ? 'white' : 'transparent'} stroke="white" strokeWidth={1.5} />
                      ))}
                    </div>
                    <p className="text-white/80 text-sm font-semibold">{stats.total} avaliações publicadas</p>
                  </div>

                  {/* Distribution bars */}
                  <div className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 space-y-3">
                    <p className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-4">Distribuição por estrelas</p>
                    {stats.dist.map(({ stars: s, count }) => {
                      const pct = stats.total > 0 ? Math.round((count / stats.total) * 100) : 0;
                      return (
                        <div key={s} className="flex items-center gap-3">
                          <button onClick={() => setRatingFilter(ratingFilter === s ? null : s)} className="flex items-center gap-1 w-16 flex-shrink-0 hover:opacity-70 transition-opacity">
                            <span className="text-sm font-bold text-gray-600">{s}</span>
                            <Star size={13} fill="#F59E0B" stroke="#F59E0B" />
                          </button>
                          <div className="flex-1 bg-gray-100 rounded-full h-2.5 overflow-hidden">
                            <div className="h-full rounded-full bg-amber-400 transition-all duration-500" style={{ width: `${pct}%` }} />
                          </div>
                          <span className="text-xs font-bold text-gray-500 w-10 text-right">{count}</span>
                          <span className="text-xs text-gray-300 w-8 text-right">{pct}%</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Filters */}
                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm px-5 py-4 flex flex-wrap items-center gap-3">
                  <span className="text-[11px] font-bold text-gray-400 uppercase tracking-widest">Filtrar:</span>
                  {[null, 5, 4, 3, 2, 1].map(s => (
                    <button key={s ?? 'all'} onClick={() => setRatingFilter(s)}
                      className={`flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${ratingFilter === s ? 'bg-amber-400 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
                      {s === null ? 'Todas' : <>{s} <Star size={11} fill="currentColor" stroke="currentColor" /></>}
                    </button>
                  ))}
                  <div className="w-px h-5 bg-gray-200 mx-1" />
                  {(['all', 'plataforma', 'produtos', 'entrega', 'suporte'] as const).map(c => (
                    <button key={c} onClick={() => setRatingCatFilter(c)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${ratingCatFilter === c ? 'bg-[#1B5E20] text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
                      {c === 'all' ? 'Todas as cat.' : CAT_LABELS[c]}
                    </button>
                  ))}
                  <span className="ml-auto text-xs text-gray-400">{filtered.length} resultado{filtered.length !== 1 ? 's' : ''}</span>
                </div>

                {/* Reviews list */}
                {filtered.length === 0 ? (
                  <div className="bg-white rounded-3xl border-2 border-dashed border-gray-100 py-20 text-center">
                    <MessageSquare size={36} className="text-gray-200 mx-auto mb-3" />
                    <p className="text-gray-400 font-semibold">Nenhuma avaliação encontrada</p>
                    <p className="text-gray-300 text-sm mt-1">Quando os utilizadores avaliarem a plataforma, aparece aqui.</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {filtered.map(r => (
                      <div key={r.id} className={`bg-white rounded-2xl border shadow-sm p-5 transition-all ${r.status === 'hidden' ? 'border-gray-100 opacity-60' : 'border-gray-100'}`}>
                        <div className="flex items-start gap-4">
                          {/* Avatar */}
                          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center font-bold text-white text-lg flex-shrink-0">
                            {r.userName[0]?.toUpperCase()}
                          </div>

                          {/* Content */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center flex-wrap gap-2 mb-1">
                              <span className="font-bold text-[#1C1C1C] text-sm">{r.userName}</span>
                              {r.userRole && <span className="text-[10px] bg-gray-100 text-gray-500 px-2 py-0.5 rounded-md font-semibold uppercase">{r.userRole}</span>}
                              <span className="text-[10px] bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-md font-bold">{CAT_LABELS[r.category]}</span>
                              {r.status === 'hidden' && <span className="text-[10px] bg-red-50 text-red-500 px-2 py-0.5 rounded-md font-bold">OCULTA</span>}
                            </div>

                            {/* Stars */}
                            <div className="flex items-center gap-1 mb-2">
                              {[1,2,3,4,5].map(n => (
                                <Star key={n} size={14} fill={n <= r.stars ? '#F59E0B' : 'none'} stroke={n <= r.stars ? '#F59E0B' : '#D1D5DB'} strokeWidth={1.5} />
                              ))}
                              <span className="text-[11px] text-gray-400 ml-1">
                                {new Date(r.createdAt).toLocaleDateString('pt-MZ', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                              </span>
                            </div>

                            {r.comment && <p className="text-sm text-gray-600 leading-relaxed">{r.comment}</p>}
                          </div>

                          {/* Actions */}
                          <div className="flex gap-2 flex-shrink-0">
                            <button
                              onClick={() => { RatingsService.toggleStatus(r.id); setRatings(RatingsService.getAll()); }}
                              title={r.status === 'published' ? 'Ocultar' : 'Publicar'}
                              className="p-2.5 rounded-xl border border-gray-200 hover:border-gray-300 text-gray-400 hover:text-gray-600 transition-all"
                            >
                              {r.status === 'published' ? <EyeOff size={15} /> : <Eye size={15} />}
                            </button>
                            <button
                              onClick={() => { if (confirm('Eliminar esta avaliação?')) { RatingsService.remove(r.id); setRatings(RatingsService.getAll()); } }}
                              title="Eliminar"
                              className="p-2.5 rounded-xl border border-gray-200 hover:border-red-200 hover:bg-red-50 text-gray-400 hover:text-red-500 transition-all"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })()}

          {/* PLACEHOLDER TABS */}
          {(['settings'] as TabId[]).includes(activeTab) && (
            <div className="min-h-[50vh] flex flex-col items-center justify-center bg-white rounded-3xl border-2 border-dashed border-gray-100 animate-in fade-in">
              <div className="w-16 h-16 bg-gray-50 rounded-2xl flex items-center justify-center mb-4 text-2xl">🚧</div>
              <h3 className="font-bold text-[#1C1C1C]">{t('admin_dev_module')}</h3>
              <p className="text-sm text-gray-400 max-w-sm text-center mt-2">{t('admin_dev_module_desc')}</p>
            </div>
          )}
        </div>
      </main>

      {/* MODAL: TRANSFERÊNCIA PARA PRODUTOR */}
      {transferModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[300] flex items-center justify-center p-4" onClick={e => { if (e.target === e.currentTarget) setTransferModal(null); }}>
          <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">

            <div className="bg-gradient-to-br from-[#1B5E20] to-[#2E7D32] px-7 pt-7 pb-6 text-white">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center font-bold text-xl">
                    {transferModal.balance.producerName[0]?.toUpperCase()}
                  </div>
                  <div>
                    <h3 className="font-poppins font-bold text-lg leading-none">{transferModal.balance.producerName}</h3>
                    <p className="text-white/60 text-xs mt-1">Saldo disponível: {transferModal.balance.available.toLocaleString()} MZN</p>
                  </div>
                </div>
                <button onClick={() => setTransferModal(null)} className="p-2 hover:bg-white/10 rounded-xl transition-colors"><X size={18} /></button>
              </div>
            </div>

            <div className="p-7 space-y-5">
              <div>
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2 block">Valor a Transferir (MZN)</label>
                <input
                  type="number"
                  value={transferAmount}
                  onChange={e => setTransferAmount(e.target.value)}
                  max={transferModal.balance.available}
                  min={1}
                  className="w-full px-4 py-3.5 rounded-xl border border-gray-200 focus:border-[#2E7D32] focus:ring-2 focus:ring-[#2E7D32]/10 outline-none text-lg font-bold text-[#1C1C1C]"
                />
                <button onClick={() => setTransferAmount(transferModal.balance.available.toFixed(2))} className="text-[11px] text-[#2E7D32] font-semibold mt-1.5 hover:underline">
                  Usar saldo total ({transferModal.balance.available.toLocaleString()} MZN)
                </button>
              </div>

              <div>
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2 block">Método de Pagamento</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['mpesa', 'emola', 'manual'] as const).map(m => (
                    <button key={m} onClick={() => setTransferMethod(m)}
                      className={`py-3 rounded-xl border-2 text-xs font-bold transition-all ${transferMethod === m ? 'border-[#2E7D32] bg-[#F3FAF3] text-[#1B5E20]' : 'border-gray-200 text-gray-500 hover:border-gray-300'}`}>
                      {m === 'mpesa' ? 'M-PESA' : m === 'emola' ? 'e-Mola' : 'Manual'}
                    </button>
                  ))}
                </div>
              </div>

              {transferMethod !== 'manual' && (
                <div>
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2 block">Número do Produtor</label>
                  <div className="flex gap-2 items-center">
                    <span className="bg-[#F3FAF3] border border-[#C8E6C9] px-4 py-3 rounded-xl text-[#2E7D32] font-bold text-sm flex-shrink-0">+258</span>
                    <input
                      type="tel"
                      value={transferPhone}
                      onChange={e => setTransferPhone(e.target.value.replace(/\D/g, '').slice(0, 9))}
                      placeholder="84 XXX XXXX"
                      className="flex-1 px-4 py-3 rounded-xl border border-gray-200 focus:border-[#2E7D32] outline-none text-sm font-semibold"
                    />
                  </div>
                  <p className="text-[11px] text-amber-600 mt-1.5 font-medium">
                    ⚠️ Verifique o número antes de confirmar. A transferência não é reversível.
                  </p>
                </div>
              )}

              {transferMethod === 'manual' && (
                <div className="bg-amber-50 border border-amber-100 rounded-xl p-4 text-[12px] text-amber-800 font-medium">
                  A transferência será registada como manual. Certifique-se de efectuar o pagamento por outros meios (banco, numerário, etc.) e clique em confirmar para actualizar o saldo.
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button onClick={() => setTransferModal(null)} className="flex-1 py-3.5 rounded-2xl font-semibold text-sm text-gray-400 bg-gray-50 hover:bg-gray-100 transition-all">
                  Cancelar
                </button>
                <button
                  onClick={handleTransfer}
                  disabled={!transferAmount || parseFloat(transferAmount) <= 0 || parseFloat(transferAmount) > transferModal.balance.available || transferring}
                  className="flex-[2] py-3.5 rounded-2xl font-poppins font-bold text-sm text-white transition-all active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  style={{ background: 'linear-gradient(135deg,#2E7D32,#1B5E20)', boxShadow: '0 4px 16px rgba(46,125,50,0.3)' }}
                >
                  {transferring ? 'A processar...' : <><Send size={14} /> Confirmar Transferência</>}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: USER PROFILE */}
      {selectedUser && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">

            {/* Header */}
            {selectedUser.role === UserRole.STRATEGIC_PARTNER ? (
              <div className="bg-gradient-to-r from-[#1A0545] to-[#2D1B69] p-6 text-white flex justify-between items-center">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 bg-white/10 rounded-2xl flex items-center justify-center overflow-hidden border border-white/20">
                    {selectedUser.logo
                      ? <img src={selectedUser.logo} alt="" className="w-full h-full object-contain" />
                      : <ShieldCheck size={24} className="text-white/50" />}
                  </div>
                  <div>
                    <h3 className="font-bold text-lg leading-none">{selectedUser.entityName || selectedUser.fullName}</h3>
                    <p className="text-white/60 text-xs mt-1">
                      {selectedUser.entityType === EntityType.NGO_INTL ? 'ONG Internacional'
                        : selectedUser.entityType === EntityType.ASSOCIATION ? 'Associação'
                        : selectedUser.entityType === EntityType.COOPERATIVE ? 'Cooperativa'
                        : selectedUser.entityType === EntityType.COMPANY ? 'Empresa'
                        : 'Parceiro Estratégico'}
                      {' · '}
                      <span className={selectedUser.status === 'inactive' ? 'text-red-400' : 'text-emerald-400'}>
                        {selectedUser.status === 'inactive' ? 'Inactivo' : 'Activo'}
                      </span>
                    </p>
                  </div>
                </div>
                <button onClick={() => setSelectedUser(null)} className="p-2 hover:bg-white/10 rounded-xl transition-colors"><X size={20} /></button>
              </div>
            ) : (
              <div className="bg-gradient-to-r from-[#1B5E20] to-[#2E7D32] p-6 text-white flex justify-between items-center">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center font-bold text-xl">{selectedUser.fullName[0]}</div>
                  <div>
                    <h3 className="font-bold text-lg leading-none">{selectedUser.fullName}</h3>
                    <p className="text-white/70 text-xs mt-1">{selectedUser.role} · {selectedUser.status}</p>
                  </div>
                </div>
                <button onClick={() => setSelectedUser(null)} className="p-2 hover:bg-white/10 rounded-xl transition-colors"><X size={20} /></button>
              </div>
            )}

            {/* Body */}
            <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
              {selectedUser.role === UserRole.STRATEGIC_PARTNER && editPartnerData ? (
                <>
                  {/* Logo */}
                  <div>
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 block">Logótipo</label>
                    <div className="flex items-center gap-4">
                      <div className="w-20 h-20 rounded-2xl border-2 border-dashed border-gray-200 flex items-center justify-center bg-gray-50 overflow-hidden shrink-0">
                        {editPartnerData.logo
                          ? <img src={editPartnerData.logo} alt="logo" className="w-full h-full object-contain" />
                          : <Building2 size={28} className="text-gray-300" />}
                      </div>
                      <label className="flex-1 cursor-pointer">
                        <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-200 hover:border-[#2E7D32] hover:bg-green-50/50 transition-all text-sm text-gray-500 font-medium">
                          <Upload size={16} className="text-gray-400" />
                          <span>{editPartnerData.logo ? 'Trocar imagem' : 'Carregar logótipo'}</span>
                        </div>
                        <input type="file" accept="image/*" className="hidden" onChange={e => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const reader = new FileReader();
                            reader.onload = ev => setEditPartnerData(p => p ? { ...p, logo: ev.target?.result as string } : p);
                            reader.readAsDataURL(file);
                          }
                        }} />
                      </label>
                    </div>
                  </div>

                  {/* Informação básica */}
                  <div className="space-y-3">
                    <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest border-b border-gray-100 pb-1.5">Informação Básica</p>
                    <InputField
                      label="Nome da Organização"
                      value={editPartnerData.entityName}
                      onChange={e => setEditPartnerData(p => p ? { ...p, entityName: e.target.value } : p)}
                    />
                    <div>
                      <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5 block">Tipo de Entidade</label>
                      <select
                        className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-[#2E7D32] focus:ring-2 focus:ring-[#2E7D32]/10 outline-none text-sm font-medium bg-white"
                        value={editPartnerData.entityType}
                        onChange={e => setEditPartnerData(p => p ? { ...p, entityType: e.target.value } : p)}
                      >
                        <option value={EntityType.NGO_INTL}>ONG Internacional</option>
                        <option value={EntityType.ASSOCIATION}>Associação</option>
                        <option value={EntityType.COOPERATIVE}>Cooperativa</option>
                        <option value={EntityType.COMPANY}>Empresa / Companhia</option>
                        <option value={EntityType.OTHER}>Outro</option>
                      </select>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <InputField
                        label="Email Corporativo"
                        type="email"
                        value={editPartnerData.email}
                        onChange={e => setEditPartnerData(p => p ? { ...p, email: e.target.value } : p)}
                      />
                      <InputField
                        label="Contacto Oficial"
                        value={editPartnerData.phone}
                        onChange={e => setEditPartnerData(p => p ? { ...p, phone: e.target.value } : p)}
                      />
                    </div>
                    <InputField
                      label="Website / Página Oficial"
                      type="url"
                      value={editPartnerData.website}
                      onChange={e => setEditPartnerData(p => p ? { ...p, website: e.target.value } : p)}
                      placeholder="https://..."
                    />
                  </div>

                  {/* Localização */}
                  <div className="space-y-3">
                    <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest border-b border-gray-100 pb-1.5">Localização</p>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5 block">Província</label>
                        <select
                          className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-[#2E7D32] focus:ring-2 focus:ring-[#2E7D32]/10 outline-none text-sm font-medium bg-white"
                          value={editPartnerData.province}
                          onChange={e => setEditPartnerData(p => p ? { ...p, province: e.target.value, district: '' } : p)}
                        >
                          <option value="">Seleccionar...</option>
                          {Object.keys(MOZ_GEOGRAPHY).map(prov => <option key={prov} value={prov}>{prov}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5 block">Distrito</label>
                        <select
                          className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-[#2E7D32] focus:ring-2 focus:ring-[#2E7D32]/10 outline-none text-sm font-medium bg-white"
                          value={editPartnerData.district}
                          onChange={e => setEditPartnerData(p => p ? { ...p, district: e.target.value } : p)}
                          disabled={!editPartnerData.province}
                        >
                          <option value="">Seleccionar...</option>
                          {(MOZ_GEOGRAPHY[editPartnerData.province] || []).map(d => <option key={d} value={d}>{d}</option>)}
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Documentação */}
                  <div className="space-y-3">
                    <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest border-b border-gray-100 pb-1.5">Documentação</p>
                    <InputField
                      label="NUIT"
                      value={editPartnerData.nuit}
                      onChange={e => setEditPartnerData(p => p ? { ...p, nuit: e.target.value } : p)}
                      placeholder="Ex: 400000000"
                    />
                  </div>

                  {/* Botões */}
                  <div className="flex gap-3 pt-1">
                    <button
                      onClick={handleSavePartner}
                      className="flex-1 py-3 bg-[#1B5E20] text-white font-bold rounded-2xl text-sm shadow-[0_4px_12px_rgba(27,94,32,0.25)] hover:bg-[#0D3B12] transition-all flex items-center justify-center gap-2"
                    >
                      <CheckCircle size={16} /> Guardar Alterações
                    </button>
                  </div>

                  {/* Separador */}
                  <div className="border-t border-gray-100 pt-3 flex gap-3">
                    <button
                      onClick={() => {
                        handleTogglePartnerStatus(selectedUser.id);
                        setSelectedUser(prev => prev ? { ...prev, status: prev.status === 'inactive' ? 'active' : 'inactive' } as any : null);
                      }}
                      className={`flex-1 py-2.5 font-bold rounded-xl text-sm flex items-center justify-center gap-2 transition-all border ${selectedUser.status === 'inactive' ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100' : 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100'}`}
                    >
                      {selectedUser.status === 'inactive' ? <><CheckCircle size={15} /> Activar</> : <><Ban size={15} /> Desactivar</>}
                    </button>
                    {isAdmin && (
                      <button
                        onClick={() => { handleDeleteUser(selectedUser.id, selectedUser.entityName || selectedUser.fullName); setSelectedUser(null); }}
                        className="px-5 py-2.5 bg-red-50 text-red-600 font-bold rounded-xl text-sm border border-red-200 hover:bg-red-100 transition-all flex items-center gap-2"
                      >
                        <XCircle size={15} /> Eliminar
                      </button>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    {[['Email', selectedUser.email], ['Telefone', selectedUser.phone || '—'], ['Província', selectedUser.province || 'N/A'], ['Localidade', selectedUser.localidade || selectedUser.district || 'N/A']].map(([l, v]) => (
                      <div key={l} className="p-4 bg-gray-50 rounded-2xl border border-gray-100">
                        <p className="text-[9px] font-bold text-gray-400 uppercase tracking-wider mb-1">{l}</p>
                        <p className="text-sm font-semibold text-[#1C1C1C] truncate">{v}</p>
                      </div>
                    ))}
                  </div>
                  <div className="pt-2">
                    {selectedUser.isApproved ? (
                      <div className="py-3 bg-emerald-50 text-emerald-700 text-sm font-bold rounded-2xl flex items-center justify-center gap-2 border border-emerald-100">
                        <CheckCircle size={16} /> Conta Aprovada
                      </div>
                    ) : (
                      <button id="btn-aprovar-registo" onClick={async () => {
                        const btn = document.getElementById('btn-aprovar-registo') as HTMLButtonElement;
                        if (btn) { btn.textContent = 'A aprovar...'; btn.disabled = true; }
                        const { error } = await supabase.rpc('approve_profile', { target_user_id: selectedUser.id });
                        if (error) { if (btn) { btn.textContent = '✕ Erro — tente novamente'; btn.disabled = false; } return; }
                        const updated = { ...selectedUser, isApproved: true, status: 'active' as const };
                        mockDb.saveUser(updated);
                        setUsers(prev => prev.map(u => u.id === selectedUser.id ? updated : u));
                        setSelectedUser(updated);
                      }} className="w-full py-3 bg-[#1B5E20] text-white font-bold rounded-2xl text-sm shadow-[0_4px_12px_rgba(27,94,32,0.3)] hover:bg-[#0D3B12] transition-all flex items-center justify-center gap-2">
                        <CheckCircle size={16} /> Aprovar Registo
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: ADD ENTITY */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[300] flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95">
            <div className="bg-gradient-to-r from-[#1B5E20] to-[#2E7D32] p-6 text-white flex justify-between items-center">
              <h3 className="font-bold text-lg">{t('admin_manual_reg')}</h3>
              <button onClick={() => { setShowAddModal(false); setSaveError(null); }} className="p-2 hover:bg-white/10 rounded-xl transition-colors"><X size={20} /></button>
            </div>

            {activeTab === 'products' && (
              <form onSubmit={handleAddNewEntity} className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <InputField label="Nome do Produto" required value={newProduct.name} onChange={e => setNewProduct({ ...newProduct, name: e.target.value })} placeholder="Ex: Batata Reno" />
                  <div>
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5 block">Categoria</label>
                    <select required className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-[#2E7D32] outline-none text-sm font-medium bg-white" value={newProduct.categoryId} onChange={e => setNewProduct({ ...newProduct, categoryId: e.target.value })}>
                      {categories.map((c: any) => <option key={c.id} value={c.id}>{c.icon} {t(c.name as any)}</option>)}
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <InputField label={t('profile_price_mzn')} type="number" required value={newProduct.price} onChange={e => setNewProduct({ ...newProduct, price: e.target.value })} />
                  <InputField label="Unidade" required value={newProduct.unit} onChange={e => setNewProduct({ ...newProduct, unit: e.target.value })} placeholder="Kg, Saco" />
                  <InputField label="Stock" type="number" required value={newProduct.stock} onChange={e => setNewProduct({ ...newProduct, stock: e.target.value })} />
                </div>
                <div>
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5 block">Imagem do Produto</label>
                  <div className="flex gap-4 items-center">
                    <div className="w-16 h-16 bg-gray-50 border-2 border-dashed border-gray-200 rounded-2xl flex items-center justify-center overflow-hidden flex-shrink-0">
                      {newProduct.image ? <img src={newProduct.image} className="w-full h-full object-cover" /> : <Package size={20} className="text-gray-300" />}
                    </div>
                    <input type="file" accept="image/*" onChange={e => { const f = e.target.files?.[0]; if (f) { const r = new FileReader(); r.onloadend = () => setNewProduct({ ...newProduct, image: r.result as string }); r.readAsDataURL(f); } }} className="text-xs text-gray-400 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-emerald-50 file:text-emerald-700 hover:file:bg-emerald-100 cursor-pointer" />
                  </div>
                </div>
                {saveError && (
                  <div className="px-4 py-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700 font-medium break-all">
                    {saveError}
                  </div>
                )}
                <button type="submit" disabled={saving} className="w-full py-3.5 bg-[#1B5E20] text-white rounded-xl font-bold text-sm shadow-[0_4px_12px_rgba(27,94,32,0.3)] hover:bg-[#0D3B12] transition-all disabled:opacity-60 flex items-center justify-center gap-2">
                  {saving ? (
                    <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> A guardar...</>
                  ) : t('admin_prod_publish_btn')}
                </button>
              </form>
            )}

            {activeTab === 'categories' && (
              <form onSubmit={handleAddNewEntity} className="p-6 space-y-4">
                <InputField label={t('admin_cat_name')} required value={newCategory.name} onChange={e => setNewCategory({ ...newCategory, name: e.target.value })} placeholder="Ex: Hortícolas Frescos" />
                <InputField label={t('admin_cat_icon')} required value={newCategory.icon} onChange={e => setNewCategory({ ...newCategory, icon: e.target.value })} placeholder="Ex: 🍎, 🥦" />
                <button type="submit" className="w-full py-3.5 bg-[#1B5E20] text-white rounded-xl font-bold text-sm">Criar Categoria</button>
              </form>
            )}

            {activeTab === 'partners' && (
              <form onSubmit={handleAddNewEntity} className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">

                {/* Logo upload */}
                <div>
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 block">Logótipo da Organização</label>
                  <div className="flex items-center gap-4">
                    <div className="w-20 h-20 rounded-2xl border-2 border-dashed border-gray-200 flex items-center justify-center bg-gray-50 overflow-hidden shrink-0">
                      {newPartner.logo
                        ? <img src={newPartner.logo} alt="logo" className="w-full h-full object-contain" />
                        : <Building2 size={28} className="text-gray-300" />}
                    </div>
                    <label className="flex-1 cursor-pointer">
                      <div className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-gray-200 hover:border-[#2E7D32] hover:bg-green-50/50 transition-all text-sm text-gray-500 font-medium">
                        <Upload size={16} className="text-gray-400" />
                        <span>{newPartner.logo ? 'Trocar imagem' : 'Carregar logótipo (PNG, JPG)'}</span>
                      </div>
                      <input type="file" accept="image/*" className="hidden" onChange={e => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onload = ev => setNewPartner(p => ({ ...p, logo: ev.target?.result as string }));
                          reader.readAsDataURL(file);
                        }
                      }} />
                    </label>
                  </div>
                </div>

                {/* Secção: Informação Básica */}
                <div className="space-y-3">
                  <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest border-b border-gray-100 pb-2">Informação Básica</p>
                  <InputField label="Nome da Organização / Parceiro" required value={newPartner.entityName} onChange={e => setNewPartner(p => ({ ...p, entityName: e.target.value }))} placeholder="Ex: FAO Moçambique, CARE Internacional" />
                  <div>
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5 block">Tipo de Entidade</label>
                    <select
                      className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-[#2E7D32] focus:ring-2 focus:ring-[#2E7D32]/10 outline-none text-sm font-medium bg-white"
                      value={newPartner.entityType}
                      onChange={e => setNewPartner(p => ({ ...p, entityType: e.target.value as EntityType }))}
                    >
                      <option value={EntityType.NGO_INTL}>ONG Internacional</option>
                      <option value={EntityType.ASSOCIATION}>Associação</option>
                      <option value={EntityType.COOPERATIVE}>Cooperativa</option>
                      <option value={EntityType.COMPANY}>Empresa / Companhia</option>
                      <option value={EntityType.OTHER}>Outro</option>
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <InputField label="Email Corporativo" type="email" required value={newPartner.email} onChange={e => setNewPartner(p => ({ ...p, email: e.target.value }))} />
                    <InputField label="Contacto Oficial" required value={newPartner.phone} onChange={e => setNewPartner(p => ({ ...p, phone: e.target.value }))} placeholder="+258 8x xxx xxxx" />
                  </div>
                  <InputField label="Website / Página Oficial" type="url" value={newPartner.website} onChange={e => setNewPartner(p => ({ ...p, website: e.target.value }))} placeholder="https://..." />
                </div>

                {/* Secção: Localização */}
                <div className="space-y-3">
                  <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest border-b border-gray-100 pb-2">Localização / Sede</p>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5 block">Província</label>
                      <select
                        className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-[#2E7D32] focus:ring-2 focus:ring-[#2E7D32]/10 outline-none text-sm font-medium bg-white"
                        value={newPartner.province}
                        onChange={e => setNewPartner(p => ({ ...p, province: e.target.value, district: '' }))}
                      >
                        <option value="">Seleccionar...</option>
                        {Object.keys(MOZ_GEOGRAPHY).map(prov => <option key={prov} value={prov}>{prov}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5 block">Distrito</label>
                      <select
                        className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-[#2E7D32] focus:ring-2 focus:ring-[#2E7D32]/10 outline-none text-sm font-medium bg-white"
                        value={newPartner.district}
                        onChange={e => setNewPartner(p => ({ ...p, district: e.target.value }))}
                        disabled={!newPartner.province}
                      >
                        <option value="">Seleccionar...</option>
                        {(MOZ_GEOGRAPHY[newPartner.province] || []).map(d => <option key={d} value={d}>{d}</option>)}
                      </select>
                    </div>
                  </div>
                </div>

                {/* Secção: Documentos */}
                <div className="space-y-3">
                  <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest border-b border-gray-100 pb-2">Documentação</p>
                  <InputField label="NUIT (Número de Identificação Fiscal)" value={newPartner.nuit} onChange={e => setNewPartner(p => ({ ...p, nuit: e.target.value }))} placeholder="Ex: 400000000" />
                </div>

                {/* Secção: Missão */}
                <div className="space-y-3">
                  <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest border-b border-gray-100 pb-2">Missão / Descrição</p>
                  <TextareaField label="Missão e Objectivos" rows={3} value={newPartner.mission} onChange={e => setNewPartner(p => ({ ...p, mission: e.target.value }))} placeholder="Descreva brevemente a missão da organização e como colabora com a AgroSuste..." />
                </div>

                <button type="submit" className="w-full py-3.5 bg-indigo-600 text-white rounded-xl font-bold text-sm shadow-[0_4px_12px_rgba(79,70,229,0.3)] hover:bg-indigo-700 transition-all">{t('admin_partner_reg_btn')}</button>
              </form>
            )}

            {(['users', 'suppliers', 'buyers', 'transporters', 'dashboard'] as TabId[]).includes(activeTab) && (
              <form onSubmit={handleAddNewEntity} className="p-6 space-y-4">
                <InputField label="Nome Completo" required value={newUser.fullName} onChange={e => setNewUser({ ...newUser, fullName: e.target.value })} />
                <div className="grid grid-cols-2 gap-4">
                  <InputField label="Email" type="email" required value={newUser.email} onChange={e => setNewUser({ ...newUser, email: e.target.value })} />
                  <InputField label="Telefone" required value={newUser.phone} onChange={e => setNewUser({ ...newUser, phone: e.target.value })} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <InputField label="Província" required value={newUser.province} onChange={e => setNewUser({ ...newUser, province: e.target.value })} />
                  <InputField label="Distrito" required value={newUser.district} onChange={e => setNewUser({ ...newUser, district: e.target.value })} />
                </div>
                {activeTab === 'users' && (
                  <div>
                    <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5 block">Papel</label>
                    <select required className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-[#2E7D32] outline-none text-sm font-medium bg-white" value={newUser.role} onChange={e => setNewUser({ ...newUser, role: e.target.value as any })}>
                      <option value={UserRole.SELLER}>Fornecedor/Vendedor</option>
                      <option value={UserRole.BUYER}>Comprador</option>
                      <option value={UserRole.TRANSPORTER}>Transportador</option>
                    </select>
                  </div>
                )}
                <button type="submit" className="w-full py-3.5 bg-[#1B5E20] text-white rounded-xl font-bold text-sm shadow-[0_4px_12px_rgba(27,94,32,0.3)] hover:bg-[#0D3B12] transition-all">{t('admin_user_add_btn')}</button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* MODAL: ORDER DETAILS */}
      {selectedOrder && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[250] flex items-center justify-center p-4" onClick={() => setSelectedOrder(null)}>
          <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95" onClick={e => e.stopPropagation()}>
            <div className={`p-6 text-white flex justify-between items-center ${selectedOrder.status === 'entregue' ? 'bg-gradient-to-r from-[#1B5E20] to-[#2E7D32]' : 'bg-gradient-to-r from-amber-600 to-amber-500'}`}>
              <div>
                <h3 className="font-bold text-lg">Encomenda {selectedOrder.id}</h3>
                <p className="text-white/70 text-xs mt-0.5">{new Date(selectedOrder.createdAt).toLocaleString('pt-MZ')}</p>
              </div>
              <button onClick={() => setSelectedOrder(null)} className="p-2 hover:bg-white/10 rounded-xl transition-colors"><X size={20} /></button>
            </div>
            <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
              <div className="space-y-2">
                {(selectedOrder.items || []).map((item: any, i: number) => (
                  <div key={i} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                    <div className="flex items-center gap-3">
                      {item.images?.[0] && <img src={item.images[0]} className="w-10 h-10 rounded-lg object-cover" />}
                      <div>
                        <p className="font-bold text-sm text-[#1C1C1C]">{item.name}</p>
                        <p className="text-xs text-gray-400">{item.quantity} × {Number(item.price).toLocaleString()} MZN</p>
                      </div>
                    </div>
                    <p className="font-bold text-sm text-[#1C1C1C]">{(item.quantity * item.price).toLocaleString()} MZN</p>
                  </div>
                ))}
              </div>
              <div className="bg-gray-50 rounded-2xl p-4 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-500">Subtotal</span>
                  <span className="font-bold">{selectedOrder.total.toLocaleString()} MZN</span>
                </div>
                {selectedOrder.commission != null && (
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Comissão plataforma</span>
                    <span className="font-bold text-purple-600">{Number(selectedOrder.commission).toLocaleString()} MZN</span>
                  </div>
                )}
                <div className="flex justify-between text-sm font-bold pt-2 border-t border-gray-200">
                  <span>Total pago</span>
                  <span className="text-[#1B5E20]">{selectedOrder.total.toLocaleString()} MZN</span>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase ${selectedOrder.status === 'entregue' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>{selectedOrder.status}</span>
                {selectedOrder.paymentMethod && <span className="text-xs text-gray-400">{selectedOrder.paymentMethod}</span>}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: DELIVERY DETAILS */}
      {selectedDelivery && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[250] flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95">
            <div className="bg-gradient-to-r from-[#1B5E20] to-[#2E7D32] p-6 text-white flex justify-between items-center">
              <div>
                <h3 className="font-bold text-lg">Guia: {selectedDelivery.id}</h3>
                <p className="text-white/70 text-xs mt-0.5">{new Date(selectedDelivery.created_at).toLocaleString('pt-MZ')}</p>
              </div>
              <button onClick={() => setSelectedDelivery(null)} className="p-2 hover:bg-white/10 rounded-xl transition-colors"><X size={20} /></button>
            </div>
            <div className="p-6 space-y-6">
              <DeliveryStatusTimeline status={selectedDelivery.status} />
              <div className="grid grid-cols-2 gap-6">
                {[{ label: 'Origem (Recolha)', address: selectedDelivery.pickup_address, name: selectedDelivery.pickup_name, phone: selectedDelivery.pickup_phone, color: 'red' }, { label: 'Destino (Entrega)', address: selectedDelivery.delivery_address, name: selectedDelivery.delivery_name, phone: selectedDelivery.delivery_phone, color: 'emerald' }].map(s => (
                  <div key={s.label} className="bg-gray-50 rounded-2xl p-4 border border-gray-100">
                    <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest mb-3">{s.label}</p>
                    <div className="flex items-start gap-2 mb-2">
                      <MapPin size={14} className={`text-${s.color}-500 mt-0.5 flex-shrink-0`} />
                      <p className="font-bold text-sm text-[#1C1C1C]">{s.address}</p>
                    </div>
                    <p className="text-xs text-gray-500 pl-5">{s.name} · {s.phone}</p>
                  </div>
                ))}
              </div>
              {selectedDelivery.notes && (
                <div className="bg-amber-50 p-4 rounded-2xl border border-amber-100 flex gap-3">
                  <Info size={15} className="text-amber-600 flex-shrink-0 mt-0.5" />
                  <p className="text-xs text-amber-800">{selectedDelivery.notes}</p>
                </div>
              )}
              <div className="flex gap-3 pt-2">
                <button onClick={() => { if (window.confirm(t('admin_cancel_delivery') + '?')) { mockDb.updateDeliveryStatus(selectedDelivery.id, DeliveryStatus.CANCELADO); setSelectedDelivery(null); fetchOperationalData(); } }} className="flex-1 py-3 text-sm font-bold text-red-600 bg-red-50 rounded-2xl hover:bg-red-100 transition-colors border border-red-100">{t('admin_cancel_delivery')}</button>
                <button onClick={() => setSelectedDelivery(null)} className="flex-1 py-3 bg-[#1B5E20] text-white text-sm font-bold rounded-2xl shadow-[0_4px_12px_rgba(27,94,32,0.3)]">{t('profile_close')}</button>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* MODAL: EDITAR PRODUTO */}
      {editingProduct && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[300] flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95">
            <div className="bg-gradient-to-r from-[#1565C0] to-[#1976D2] p-6 text-white flex justify-between items-center">
              <h3 className="font-bold text-lg">Editar Produto</h3>
              <button onClick={() => setEditingProduct(null)} className="p-2 hover:bg-white/10 rounded-xl transition-colors"><X size={20} /></button>
            </div>
            <form onSubmit={handleEditProduct} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <InputField label="Nome do Produto" required value={editProd.name} onChange={e => setEditProd({ ...editProd, name: e.target.value })} placeholder="Ex: Batata Reno" />
                <div>
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5 block">Categoria</label>
                  <select required className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:border-[#2E7D32] outline-none text-sm font-medium bg-white" value={editProd.categoryId} onChange={e => setEditProd({ ...editProd, categoryId: e.target.value })}>
                    {categories.map((c: any) => <option key={c.id} value={c.id}>{c.icon} {t(c.name as any)}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <InputField label="Preço (MZN)" type="number" required value={editProd.price} onChange={e => setEditProd({ ...editProd, price: e.target.value })} />
                <InputField label="Unidade" required value={editProd.unit} onChange={e => setEditProd({ ...editProd, unit: e.target.value })} placeholder="Kg, Saco" />
                <InputField label="Stock" type="number" required value={editProd.stock} onChange={e => setEditProd({ ...editProd, stock: e.target.value })} />
              </div>
              <InputField label="Descrição" value={editProd.description} onChange={e => setEditProd({ ...editProd, description: e.target.value })} placeholder="Descreva o produto..." />
              <div>
                <label className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5 block">Imagem do Produto</label>
                <div className="flex gap-4 items-center">
                  <div className="w-16 h-16 bg-gray-50 border-2 border-dashed border-gray-200 rounded-2xl flex items-center justify-center overflow-hidden flex-shrink-0">
                    {editProd.image ? <img src={editProd.image} className="w-full h-full object-cover" onError={e => { e.currentTarget.src = 'https://images.unsplash.com/photo-1551754655-cd27e38d2076?auto=format&fit=crop&q=80'; }} /> : <Package size={20} className="text-gray-300" />}
                  </div>
                  <input type="file" accept="image/*" onChange={e => { const f = e.target.files?.[0]; if (f) { const r = new FileReader(); r.onloadend = () => setEditProd(prev => ({ ...prev, image: r.result as string })); r.readAsDataURL(f); } }} className="text-xs text-gray-400 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer" />
                </div>
              </div>
              <button type="submit" className="w-full py-3.5 bg-[#1565C0] text-white rounded-xl font-bold text-sm shadow-[0_4px_12px_rgba(21,101,192,0.3)] hover:bg-[#0D47A1] transition-all">Guardar Alterações</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
