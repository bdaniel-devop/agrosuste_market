/**
 * Paysuite Integration — paysuite.tech
 * A chave é injectada pelo Vite proxy (dev) e pelo paysuite-proxy.php (produção)
 */

const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';

const getUrl = (id?: string) =>
  isLocal
    ? id ? `/api/paysuite/payments/${id}` : `/api/paysuite/payments`
    : id ? `/paysuite-proxy.php?op=status&id=${id}` : `/paysuite-proxy.php?op=pay`;

export interface PaysuitPaymentRequest {
  method: 'mpesa' | 'emola' | 'mkesh' | 'bank_local';
  amount: number;
  phoneNumber?: string;
  reference: string;
  returnUrl?: string;
  cancelUrl?: string;
}

export interface PaysuitResponse {
  success: boolean;
  transactionId?: string;
  checkoutUrl?: string;
  message: string;
  status: 'pending' | 'completed' | 'failed';
}

export const PaysuitService = {
  async initiateTransaction(data: PaysuitPaymentRequest): Promise<PaysuitResponse> {
    // Referência sem traços — exigência da API Paysuite
    const ref = data.reference.replace(/[^a-zA-Z0-9]/g, '');

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);

    try {
      const response = await fetch(getUrl(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          amount: data.amount,
          currency: 'MZN',
          method: data.method,
          ...(data.phoneNumber ? { phone: `258${data.phoneNumber}` } : {}),
          reference: ref,
          description: `Compra AgroSuste ${ref}`,
          return_url: data.returnUrl || `${window.location.origin}/#/checkout`,
          cancel_url: data.cancelUrl || `${window.location.origin}/#/checkout`,
          // Branding AgroSuste (suportado se o Paysuite aceitar)
          merchant_name: 'Agro-Suste Market',
          color: '#2E7D32',
          logo_url: `${window.location.origin}/logo-agrosuste.png`,
        }),
      });

      clearTimeout(timeout);
      const text = await response.text();
      let result: any;
      try { result = JSON.parse(text); } catch {
        console.error('[PAYSUITE] Resposta não-JSON:', response.status, text);
        return { success: false, message: `Erro ${response.status}: ${text.slice(0, 100)}`, status: 'failed' };
      }
      console.log('[PAYSUITE] Resposta:', response.status, result);

      const ok = result.status === 'success' && result.data?.id;
      return {
        success: ok,
        transactionId: result.data?.id,
        checkoutUrl: result.data?.checkout_url,
        message: ok ? 'Sessão de pagamento criada.' : result.message || 'Erro no Paysuite.',
        status: ok ? 'pending' : 'failed',
      };
    } catch (err: any) {
      clearTimeout(timeout);
      return {
        success: false,
        message: err.name === 'AbortError' ? 'Timeout (15s). Tente novamente.' : `Erro: ${err.message}`,
        status: 'failed',
      };
    }
  },

  async getTransactionStatus(transactionId: string): Promise<PaysuitResponse> {
    try {
      const response = await fetch(getUrl(transactionId));
      const result = await response.json();
      const completed = result.data?.transaction?.status === 'success'
        || result.data?.transaction?.status === 'completed';
      return {
        success: true,
        transactionId,
        message: completed ? 'Pagamento confirmado!' : 'Aguardando pagamento...',
        status: completed ? 'completed' : 'pending',
      };
    } catch {
      return { success: false, message: 'Não foi possível verificar o estado.', status: 'pending' };
    }
  },
};
