
import React, { useState, useEffect } from 'react';
import { User, CartItem, PaymentMethod, Order, OrderStatus, DeliveryStatus, DeliveryRequest, UserRole } from '../types';
import { PLATFORM_COMMISSION_RATE } from '../constants';
import { Link } from 'react-router-dom';
import { PaymentOrchestrator } from '../lib/payment-orchestrator';
import { useLanguage } from '../LanguageContext';
import MapLocationPicker from '../components/MapLocationPicker';
import { mockDb } from '../lib/mock_db';
import { ShoppingBag, Truck, CreditCard, Smartphone, ArrowLeft, ArrowRight, ShieldCheck, CheckCircle2, X, FileText, Download } from 'lucide-react';
import { generateInvoice, generateQuote } from '../lib/pdf-generator';
import { RatingModal } from '../components/RatingModal';
import { ProducerFinancesService } from '../lib/producer-finances';

interface CheckoutProps {
  cart: CartItem[];
  user: User | null;
  removeFromCart: (id: string) => void;
  clearCart: () => void;
  onComplete: (total: number) => void;
}

/* ── Reusable Order Summary Panel ─────────────────────────── */
const OrderSummary: React.FC<{
  cart: CartItem[];
  total: number;
  commission: number;
  cta?: React.ReactNode;
}> = ({ cart, total, commission, cta }) => (
  <div className="bg-white rounded-2xl border border-[#EBEBEB] overflow-hidden">
    <div className="px-5 py-4 border-b border-[#F0F0F0]">
      <h3 className="font-poppins font-bold text-[#1C1C1C] text-[15px]">Resumo do Pedido</h3>
    </div>
    <div className="p-5 space-y-3">
      {cart.map(item => (
        <div key={item.id} className="flex items-center gap-3 text-[13px]">
          <img
            src={item.images[0]}
            alt={item.name}
            className="w-10 h-10 rounded-xl object-cover flex-shrink-0 border border-[#F0F0F0]"
            onError={e => { e.currentTarget.style.opacity = '0'; }}
          />
          <span className="flex-grow text-[#3D3D3D] font-medium line-clamp-1">{item.name}</span>
          <span className="font-semibold text-[#1C1C1C] flex-shrink-0">{(item.price * item.quantity).toLocaleString()} MZN</span>
        </div>
      ))}

      <div className="border-t border-[#F5F5F5] pt-3 space-y-2 text-[13px]">
        <div className="flex justify-between text-[#6D6D6D]">
          <span>Subtotal</span>
          <span>{total.toLocaleString()} MZN</span>
        </div>
        <div className="flex justify-between text-[#6D6D6D]">
          <span>Comissão plataforma (5%)</span>
          <span>{commission.toLocaleString()} MZN</span>
        </div>
        <div className="flex justify-between font-poppins font-bold text-[16px] text-[#1C1C1C] border-t border-[#EBEBEB] pt-2.5 mt-1">
          <span>Total</span>
          <span className="text-[#2E7D32]">{total.toLocaleString()} MZN</span>
        </div>
      </div>

      {cta && <div className="pt-2">{cta}</div>}
    </div>
    <div className="px-5 pb-4">
      <div className="flex items-center gap-2 text-[11px] text-[#9A9A9A]">
        <ShieldCheck size={13} className="text-[#2E7D32] flex-shrink-0" />
        Pagamento seguro e encriptado pela plataforma AgroSuste
      </div>
    </div>
  </div>
);

/* ── Step indicator ───────────────────────────────────────── */
const Steps: React.FC<{ current: 'review' | 'payment' | 'waiting_pin' | 'success' }> = ({ current }) => {
  const steps = [
    { id: 'review', label: 'Revisão' },
    { id: 'payment', label: 'Pagamento' },
    { id: 'waiting_pin', label: 'Confirmação' },
  ];
  const idx = steps.findIndex(s => s.id === current);
  return (
    <div className="flex items-center gap-0 mb-8">
      {steps.map((s, i) => (
        <React.Fragment key={s.id}>
          <div className="flex items-center gap-2">
            <div className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold flex-shrink-0 transition-all ${i < idx || current === 'success' ? 'bg-[#2E7D32] text-white' : i === idx ? 'bg-[#1C1C1C] text-white' : 'bg-[#F0F0F0] text-[#A0A0A0]'}`}>
              {i < idx || current === 'success' ? '✓' : i + 1}
            </div>
            <span className={`text-[12px] font-semibold hidden sm:block ${i === idx ? 'text-[#1C1C1C]' : 'text-[#A0A0A0]'}`}>{s.label}</span>
          </div>
          {i < steps.length - 1 && (
            <div className={`flex-grow h-0.5 mx-3 rounded-full transition-all ${i < idx || current === 'success' ? 'bg-[#2E7D32]' : 'bg-[#E8E8E8]'}`} />
          )}
        </React.Fragment>
      ))}
    </div>
  );
};

const PENDING_KEY = 'agro_suste_pending_checkout';

const Checkout: React.FC<CheckoutProps> = ({ cart, user, removeFromCart, clearCart, onComplete }) => {
  const { t } = useLanguage();
  const [step, setStep] = useState<'review' | 'payment' | 'waiting_pin' | 'success'>('review');
  const [method, setMethod] = useState<PaymentMethod>(PaymentMethod.MPESA);
  const [errorMessage, setErrorMessage] = useState('');
  const [elapsedTime, setElapsedTime] = useState(0);
  const [paymentId, setPaymentId] = useState<string | null>(null);
  const [needsDelivery, setNeedsDelivery] = useState(false);
  const [deliveryLocation, setDeliveryLocation] = useState<{ lat?: number; lng?: number; address: string }>({ address: '' });
  const [lastOrder, setLastOrder] = useState<Order | null>(null);
  const [showRating, setShowRating] = useState(false);
  const [redirecting, setRedirecting] = useState(false);
  const [verifyingReturn, setVerifyingReturn] = useState(false);

  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const commission = total * PLATFORM_COMMISSION_RATE;
  const subtotal = total - commission;

  // Detectar retorno do Paysuite na montagem do componente
  useEffect(() => {
    const raw = localStorage.getItem(PENDING_KEY);
    if (!raw) return;
    let pending: any;
    try { pending = JSON.parse(raw); } catch { return; }
    if (!pending?.paymentId) return;

    const ageMs = Date.now() - new Date(pending.createdAt).getTime();
    if (ageMs > 30 * 60 * 1000) { // expirou (30 min)
      localStorage.removeItem(PENDING_KEY);
      return;
    }

    setVerifyingReturn(true);
    setStep('waiting_pin');
    setPaymentId(pending.paymentId);

    PaymentOrchestrator.getTransactionStatus(pending.paymentId, 'paysuite').then(status => {
      setVerifyingReturn(false);
      if (status.status === 'completed') {
        finalizeFromPending(pending);
      }
      // se ainda pendente, fica no waiting_pin com polling abaixo
    }).catch(() => setVerifyingReturn(false));
  }, []);

  // Polling enquanto em waiting_pin
  useEffect(() => {
    if (step !== 'waiting_pin' || verifyingReturn) return;

    const pollId = paymentId ? window.setInterval(async () => {
      const raw = localStorage.getItem(PENDING_KEY);
      const pending = raw ? JSON.parse(raw) : null;
      const status = await PaymentOrchestrator.getTransactionStatus(paymentId, 'paysuite');
      if (status.status === 'completed') {
        clearInterval(pollId);
        clearInterval(timerId);
        if (pending) finalizeFromPending(pending);
        else handleSimulatePinSuccess();
      }
    }, 15000) : undefined;

    const timerId = window.setInterval(() => {
      setElapsedTime(prev => {
        if (prev >= 599) {
          clearInterval(timerId);
          if (pollId) clearInterval(pollId);
          localStorage.removeItem(PENDING_KEY);
          setErrorMessage('Tempo limite atingido (10 min). Tente novamente.');
          setStep('payment');
          return 0;
        }
        return prev + 1;
      });
    }, 1000);

    return () => { clearInterval(timerId); if (pollId) clearInterval(pollId); };
  }, [step, paymentId, verifyingReturn]);

  const finalizeFromPending = (pending: any) => {
    const orderId = `ORD-${Date.now()}`;
    const newOrder: Order = {
      id: orderId,
      buyerId: pending.userId,
      buyerName: pending.buyerName,
      buyerPhone: pending.buyerPhone,
      items: pending.cart,
      subtotal: pending.subtotal,
      commission: pending.commission,
      total: pending.total,
      status: OrderStatus.PAID,
      paymentMethod: pending.method,
      province: pending.province,
      district: pending.district,
      createdAt: new Date().toISOString(),
    };
    const existing: Order[] = JSON.parse(localStorage.getItem('agro_suste_orders') || '[]');
    existing.push(newOrder);
    localStorage.setItem('agro_suste_orders', JSON.stringify(existing));
    ProducerFinancesService.recordSale(newOrder);
    localStorage.removeItem(PENDING_KEY);

    if (pending.needsDelivery && pending.cart.length > 0) {
      const deliveryRequest: DeliveryRequest = {
        id: `DEL-${Date.now()}`,
        order_id: orderId,
        created_by: pending.userId || 'visitor',
        pickup_name: 'Fornecedor',
        pickup_phone: '',
        pickup_address: 'Armazém do Fornecedor',
        delivery_name: pending.buyerName,
        delivery_phone: pending.buyerPhone,
        delivery_address: pending.deliveryLocation?.address || '',
        delivery_lat: pending.deliveryLocation?.lat,
        delivery_lng: pending.deliveryLocation?.lng,
        status: DeliveryStatus.PENDENTE,
        created_at: new Date().toISOString(),
      };
      mockDb.saveDeliveryRequest(deliveryRequest);
    }

    setLastOrder(newOrder);
    setStep('success');
    onComplete(pending.subtotal);
    clearCart();
    setTimeout(() => setShowRating(true), 1800);
  };

  const handleGoToPaysuite = async () => {
    setErrorMessage('');
    setRedirecting(true);
    const shortReference = `AS${Math.floor(100000000 + Math.random() * 900000000)}`;
    const payMethod = method === PaymentMethod.EMOLA ? 'emola' : method === PaymentMethod.BANK_LOCAL ? 'bank_local' : 'mpesa';

    const pendingData = {
      reference: shortReference,
      cart: [...cart],
      total,
      commission,
      subtotal,
      method,
      userId: user?.id,
      buyerName: user?.fullName || 'Visitante',
      buyerPhone: user?.phone || '',
      province: user?.province,
      district: user?.district,
      createdAt: new Date().toISOString(),
      needsDelivery,
      deliveryLocation,
      paymentId: null as string | null,
    };
    localStorage.setItem(PENDING_KEY, JSON.stringify(pendingData));

    const returnBase = `${window.location.origin}/#/checkout`;
    const response = await PaymentOrchestrator.initiateTransaction({
      method: payMethod,
      amount: total,
      phoneNumber: user?.phone?.replace(/\D/g, '').slice(-9) || undefined,
      reference: shortReference,
      returnUrl: returnBase,
      cancelUrl: returnBase,
    });

    if (response.success && (response as any).checkoutUrl) {
      pendingData.paymentId = response.transactionId || null;
      localStorage.setItem(PENDING_KEY, JSON.stringify(pendingData));
      setPaymentId(response.transactionId || null);
      // Redireccionamento na mesma tab
      window.location.href = (response as any).checkoutUrl;
    } else {
      localStorage.removeItem(PENDING_KEY);
      setRedirecting(false);
      setErrorMessage(response.message || 'Erro ao iniciar pagamento. Tente novamente.');
    }
  };

  const handleSimulatePinSuccess = () => {
    const orderId = `ORD-${Date.now()}`;
    const newOrder: Order = {
      id: orderId,
      buyerId: user?.id,
      buyerName: user?.fullName || 'Visitante',
      buyerPhone: user?.phone || '',
      items: [...cart],
      subtotal,
      commission,
      total,
      status: OrderStatus.PAID,
      paymentMethod: method,
      province: user?.province,
      district: user?.district,
      createdAt: new Date().toISOString(),
    };
    const existing: Order[] = JSON.parse(localStorage.getItem('agro_suste_orders') || '[]');
    existing.push(newOrder);
    localStorage.setItem('agro_suste_orders', JSON.stringify(existing));
    ProducerFinancesService.recordSale(newOrder);
    setLastOrder(newOrder);
    setTimeout(() => setShowRating(true), 1800);

    if (needsDelivery) {
      const producerId = cart[0].producerId;
      const producer = mockDb.getUsers().find(u => u.id === producerId);
      const deliveryRequest: DeliveryRequest = {
        id: `DEL-${Date.now()}`,
        order_id: orderId,
        created_by: user?.id || 'visitor',
        pickup_name: producer?.fullName || 'Fornecedor',
        pickup_phone: producer?.phone || '',
        pickup_address: producer?.location || producer?.district || 'Armazém do Fornecedor',
        delivery_name: user?.fullName || 'Cliente',
        delivery_phone: user?.phone || '',
        delivery_address: deliveryLocation.address,
        delivery_lat: deliveryLocation.lat,
        delivery_lng: deliveryLocation.lng,
        status: DeliveryStatus.PENDENTE,
        created_at: new Date().toISOString(),
      };
      mockDb.saveDeliveryRequest(deliveryRequest);
    }
    setStep('success');
    onComplete(subtotal);
    clearCart();
  };

  /* ── Empty cart ─────────────────────────────────────────── */
  if (cart.length === 0 && step !== 'success') {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center bg-[#FAFAF8] text-center px-6">
        <div className="w-24 h-24 bg-[#F0F0F0] rounded-3xl flex items-center justify-center mb-6">
          <ShoppingBag size={36} className="text-[#C0C0C0]" />
        </div>
        <h2 className="font-poppins font-bold text-2xl text-[#1C1C1C] mb-2">{t('checkout_empty_title')}</h2>
        <p className="text-[#9A9A9A] text-[14px] mb-8">O teu carrinho está vazio. Descobre os nossos produtos frescos.</p>
        <Link to="/shop" className="inline-flex items-center gap-2 bg-[#2E7D32] text-white px-8 py-3.5 rounded-2xl font-poppins font-bold text-[14px] hover:bg-[#1B5E20] transition-all shadow-[0_4px_16px_rgba(46,125,50,0.28)]">
          {t('checkout_empty_btn')} <ArrowRight size={16} />
        </Link>
      </div>
    );
  }

  return (
    <>
    <div className="bg-[#FAFAF8] min-h-screen">
      <div className="max-w-[1100px] mx-auto px-5 xl:px-8 py-10">

        {/* Page header */}
        <div className="flex items-center gap-4 mb-6">
          {step !== 'success' && (
            <button
              onClick={() => step === 'payment' ? setStep('review') : window.history.back()}
              className="w-9 h-9 bg-white border border-[#E8E8E8] rounded-xl flex items-center justify-center text-[#6D6D6D] hover:border-[#2E7D32] hover:text-[#2E7D32] transition-all"
            >
              <ArrowLeft size={16} />
            </button>
          )}
          <div>
            <h1 className="font-poppins font-bold text-[#1C1C1C] text-[22px] leading-none">Checkout</h1>
            <p className="text-[#9A9A9A] text-[12px] mt-0.5">Finalizar encomenda com segurança</p>
          </div>
        </div>

        {step !== 'success' && <Steps current={step} />}

        {/* ── STEP 1: REVIEW ──────────────────────────────── */}
        {step === 'review' && (
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-6">

            {/* Left column */}
            <div className="space-y-4">

              {/* Cart items */}
              <div className="bg-white rounded-2xl border border-[#EBEBEB] overflow-hidden">
                <div className="px-5 py-4 border-b border-[#F0F0F0] flex items-center justify-between">
                  <h2 className="font-poppins font-bold text-[#1C1C1C] text-[15px] flex items-center gap-2">
                    <ShoppingBag size={16} className="text-[#2E7D32]" />
                    Itens do Pedido <span className="text-[#9A9A9A] font-medium text-[13px]">({cart.length})</span>
                  </h2>
                </div>

                <div className="divide-y divide-[#F5F5F5]">
                  {cart.map(item => (
                    <div key={item.id} className="flex items-center gap-4 px-5 py-4">
                      <img
                        src={item.images[0]}
                        alt={item.name}
                        className="w-16 h-16 rounded-xl object-cover flex-shrink-0 border border-[#F0F0F0]"
                        onError={e => { e.currentTarget.style.opacity = '0'; }}
                      />
                      <div className="flex-grow min-w-0">
                        <h3 className="font-semibold text-[#1C1C1C] text-[14px] leading-snug line-clamp-1">{item.name}</h3>
                        <p className="text-[#9A9A9A] text-[12px] font-medium mt-0.5">{item.quantity} × {item.price.toLocaleString()} MZN</p>
                      </div>
                      <div className="flex items-center gap-4 flex-shrink-0">
                        <span className="font-poppins font-bold text-[#1C1C1C] text-[15px]">
                          {(item.price * item.quantity).toLocaleString()} MZN
                        </span>
                        <button
                          onClick={() => removeFromCart(item.id)}
                          className="w-7 h-7 rounded-lg border border-[#F0F0F0] hover:bg-red-50 hover:border-red-100 flex items-center justify-center text-[#C0C0C0] hover:text-red-500 transition-all"
                        >
                          <X size={13} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Delivery */}
              <div className="bg-white rounded-2xl border border-[#EBEBEB] p-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3.5">
                    <div className="w-11 h-11 bg-[#E8F5E9] rounded-xl flex items-center justify-center flex-shrink-0">
                      <Truck size={20} className="text-[#2E7D32]" />
                    </div>
                    <div>
                      <p className="font-semibold text-[#1C1C1C] text-[14px]">Necessita de entrega?</p>
                      <p className="text-[#9A9A9A] text-[12px]">Entrega rápida via transportador parceiro</p>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer flex-shrink-0">
                    <input
                      type="checkbox"
                      className="sr-only peer"
                      checked={needsDelivery}
                      onChange={e => setNeedsDelivery(e.target.checked)}
                    />
                    <div className="w-11 h-6 bg-[#E0E0E0] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#2E7D32] after:shadow-sm" />
                  </label>
                </div>

                {needsDelivery && (
                  <div className="mt-5 pt-5 border-t border-[#F0F0F0]">
                    <MapLocationPicker
                      label="Endereço de Entrega"
                      onLocationSelect={(lat, lng, addr) => setDeliveryLocation({ lat, lng, address: addr })}
                    />
                  </div>
                )}
              </div>

            </div>

            {/* Right column — sticky summary */}
            <div className="lg:sticky lg:top-[90px] h-fit">
              <OrderSummary
                cart={cart}
                total={total}
                commission={commission}
                cta={
                  <button
                    onClick={() => setStep('payment')}
                    className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl font-poppins font-bold text-[14px] text-white transition-all active:scale-[0.98]"
                    style={{ background: 'linear-gradient(135deg,#2E7D32,#1B5E20)', boxShadow: '0 4px 16px rgba(46,125,50,0.28)' }}
                  >
                    Método de Pagamento <ArrowRight size={16} />
                  </button>
                }
              />
              <button
                onClick={() => generateQuote(cart, user, total, commission)}
                className="w-full flex items-center justify-center gap-2 mt-3 py-2.5 rounded-xl border border-[#C8E6C9] text-[#2E7D32] font-semibold text-[13px] hover:bg-[#F3FAF3] transition-all"
              >
                <FileText size={14} /> Baixar Cotação (PDF)
              </button>
              <Link to="/shop" className="flex items-center justify-center gap-1.5 mt-2 text-[12px] text-[#9A9A9A] font-medium hover:text-[#2E7D32] transition-colors">
                <ArrowLeft size={13} /> Continuar a comprar
              </Link>
            </div>
          </div>
        )}

        {/* ── STEP 2: PAYMENT ─────────────────────────────── */}
        {step === 'payment' && (
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-6">

            {/* Left column */}
            <div className="space-y-5">

              {errorMessage && (
                <div className="bg-red-50 border border-red-100 text-red-600 px-5 py-3.5 rounded-xl text-[13px] font-semibold flex items-center gap-2">
                  <span className="flex-shrink-0">⚠️</span> {errorMessage}
                </div>
              )}

              {/* Method selector */}
              <div className="bg-white rounded-2xl border border-[#EBEBEB] overflow-hidden">
                <div className="px-5 py-4 border-b border-[#F0F0F0]">
                  <h2 className="font-poppins font-bold text-[#1C1C1C] text-[15px] flex items-center gap-2">
                    <CreditCard size={16} className="text-[#2E7D32]" />
                    Escolha o método de pagamento
                  </h2>
                </div>
                <div className="p-5">
                  <div className="grid grid-cols-3 gap-3">
                    {[
                      { id: PaymentMethod.MPESA,      label: 'M-PESA',  sub: 'Vodacom', icon: <Smartphone size={26} className="text-[#E03D38]" /> },
                      { id: PaymentMethod.EMOLA,      label: 'e-Mola',  sub: 'Tmcel',   icon: <Smartphone size={26} className="text-[#F57F17]" /> },
                      { id: PaymentMethod.BANK_LOCAL, label: 'Cartão',  sub: 'Visa/MC', icon: <CreditCard  size={26} className="text-[#1565C0]" /> },
                    ].map(m => (
                      <button
                        key={m.id}
                        onClick={() => setMethod(m.id)}
                        className={`flex flex-col items-center gap-2 py-5 px-3 rounded-2xl border-2 transition-all duration-200 ${method === m.id ? 'border-[#2E7D32] bg-[#F3FAF3] shadow-[0_0_0_4px_rgba(46,125,50,0.08)]' : 'border-[#EBEBEB] hover:border-[#C8E6C9]'}`}
                      >
                        <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${method === m.id ? 'bg-white shadow-sm' : 'bg-[#F8F8F8]'}`}>
                          {m.icon}
                        </div>
                        <span className="text-[13px] font-bold text-[#1C1C1C]">{m.label}</span>
                        <span className="text-[10px] text-[#9A9A9A] font-medium">{m.sub}</span>
                        {method === m.id && <span className="w-2 h-2 bg-[#2E7D32] rounded-full" />}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Paysuite info card */}
              <div className="bg-white rounded-2xl border border-[#EBEBEB] p-5">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 bg-[#E8F5E9] rounded-xl flex items-center justify-center flex-shrink-0">
                    <ShieldCheck size={22} className="text-[#2E7D32]" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-poppins font-bold text-[#1C1C1C] text-[14px]">Pagamento seguro via Paysuite</h3>
                    <p className="text-[#6D6D6D] text-[13px] mt-1 leading-relaxed">
                      Ao clicar em <strong>Ir para Pagamento</strong>, será redireccionado para a página oficial e segura do <strong>Paysuite</strong> onde inserirá o seu número{' '}
                      {method === PaymentMethod.MPESA ? 'M-PESA' : method === PaymentMethod.EMOLA ? 'e-Mola' : 'de cartão'} e aprovará com o PIN.
                      Após a confirmação, regressará automaticamente à AgroSuste.
                    </p>
                    <div className="flex flex-wrap gap-2 mt-3">
                      <span className="bg-[#F3FAF3] text-[#2E7D32] text-[11px] font-bold px-3 py-1 rounded-full">🔒 SSL Encriptado</span>
                      <span className="bg-[#F3FAF3] text-[#2E7D32] text-[11px] font-bold px-3 py-1 rounded-full">✓ Paysuite Certified</span>
                      <span className="bg-[#F3FAF3] text-[#2E7D32] text-[11px] font-bold px-3 py-1 rounded-full">🇲🇿 Processamento Local</span>
                    </div>
                  </div>
                </div>
              </div>

            </div>

            {/* Right — sticky summary with CTA */}
            <div className="lg:sticky lg:top-[90px] h-fit">
              <OrderSummary
                cart={cart}
                total={total}
                commission={commission}
                cta={
                  <button
                    onClick={handleGoToPaysuite}
                    disabled={redirecting}
                    className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl font-poppins font-bold text-[14px] text-white transition-all active:scale-[0.98] disabled:opacity-60"
                    style={{ background: 'linear-gradient(135deg,#2E7D32,#1B5E20)', boxShadow: '0 4px 16px rgba(46,125,50,0.28)' }}
                  >
                    {redirecting
                      ? <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> A redirecionar...</>
                      : <>{method === PaymentMethod.MPESA ? '📱' : method === PaymentMethod.EMOLA ? '📲' : '💳'} Ir para Pagamento — {total.toLocaleString()} MZN</>
                    }
                  </button>
                }
              />
            </div>
          </div>
        )}

        {/* ── STEP 3: AGUARDANDO / VERIFICANDO ────────────── */}
        {step === 'waiting_pin' && (
          <div className="max-w-lg mx-auto">
            <div className="bg-white rounded-3xl border border-[#EBEBEB] p-10 text-center">

              {/* Spinner */}
              <div className="relative w-24 h-24 mx-auto mb-8">
                <div className="w-24 h-24 border-4 border-[#E8F5E9] border-t-[#2E7D32] rounded-full animate-spin" />
                <div className="absolute inset-0 flex items-center justify-center text-3xl">
                  {verifyingReturn ? '🔍' : '🔒'}
                </div>
              </div>

              {verifyingReturn ? (
                <>
                  <h3 className="font-poppins font-bold text-[#1C1C1C] text-2xl mb-2">A verificar pagamento...</h3>
                  <p className="text-[#2E7D32] font-semibold text-[12px] animate-pulse mb-6">
                    Consultando o estado da transacção no Paysuite
                  </p>
                </>
              ) : (
                <>
                  <h3 className="font-poppins font-bold text-[#1C1C1C] text-2xl mb-2">A aguardar confirmação</h3>
                  <p className="text-[#6D6D6D] text-[13px] mb-6 leading-relaxed">
                    Se ainda não concluiu o pagamento no Paysuite, o processo está em curso.<br />
                    A confirmação é automática assim que o pagamento for aprovado.
                  </p>
                </>
              )}

              {/* Info card */}
              <div className="bg-[#F8FAF8] border border-[#E8F0E8] rounded-2xl p-5 text-left space-y-3 mb-6">
                <div className="flex justify-between text-[12px]">
                  <span className="text-[#9A9A9A] font-medium">Método</span>
                  <span className="font-bold text-[#1C1C1C] uppercase">
                    {method === PaymentMethod.MPESA ? 'M-PESA' : method === PaymentMethod.EMOLA ? 'e-Mola' : 'Cartão'}
                  </span>
                </div>
                <div className="flex justify-between text-[12px]">
                  <span className="text-[#9A9A9A] font-medium">Valor</span>
                  <span className="font-poppins font-black text-[#2E7D32] text-[18px]">
                    {(localStorage.getItem(PENDING_KEY) ? JSON.parse(localStorage.getItem(PENDING_KEY)!).total : total).toLocaleString()} MZN
                  </span>
                </div>
                {!verifyingReturn && (
                  <div className="text-[11px] text-[#9A9A9A] text-center pt-1 border-t border-[#EEF2EE]">
                    Tempo decorrido: {Math.floor(elapsedTime / 60)}m {elapsedTime % 60}s
                  </div>
                )}
              </div>

              <button
                onClick={() => { localStorage.removeItem(PENDING_KEY); setStep('payment'); setElapsedTime(0); }}
                className="text-[12px] text-[#9A9A9A] hover:text-[#2E7D32] transition-colors font-medium"
              >
                Cancelar e tentar novamente
              </button>
            </div>
          </div>
        )}

        {/* ── STEP 4: SUCCESS ──────────────────────────────── */}
        {step === 'success' && (
          <div className="max-w-lg mx-auto text-center">
            <div className="bg-white rounded-3xl border border-[#EBEBEB] p-12">
              <div className="w-20 h-20 bg-[#E8F5E9] rounded-3xl flex items-center justify-center mx-auto mb-7">
                <CheckCircle2 size={40} className="text-[#2E7D32]" strokeWidth={1.5} />
              </div>
              <h2 className="font-poppins font-bold text-[#1C1C1C] text-[28px] leading-tight mb-3">
                {t('checkout_success_title')}
              </h2>
              <p className="text-[#6D6D6D] text-[14px] leading-relaxed mb-8 max-w-sm mx-auto">
                {t('checkout_success_desc')}
              </p>
              {lastOrder && (
                <button
                  onClick={() => generateInvoice(lastOrder)}
                  className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl font-poppins font-bold text-[14px] text-[#2E7D32] border-2 border-[#2E7D32] hover:bg-[#F3FAF3] transition-all mb-3"
                >
                  <Download size={16} /> Baixar Fatura (PDF)
                </button>
              )}
              <div className="flex flex-col sm:flex-row gap-3">
                <Link
                  to="/shop"
                  className="flex-1 py-3.5 rounded-xl font-poppins font-bold text-[14px] text-white text-center transition-all hover:opacity-90"
                  style={{ background: 'linear-gradient(135deg,#2E7D32,#1B5E20)' }}
                >
                  {t('checkout_buy_more')}
                </Link>
                <Link
                  to="/profile"
                  className="flex-1 py-3.5 rounded-xl font-poppins font-bold text-[14px] text-[#6D6D6D] bg-[#F5F5F0] hover:bg-[#EBEBEB] text-center transition-all"
                >
                  {t('checkout_view_profile')}
                </Link>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>

    {showRating && (
      <RatingModal
        user={user}
        orderId={lastOrder?.id}
        onClose={() => setShowRating(false)}
      />
    )}
    </>
  );
};

export default Checkout;
