/**
 * Mkesh Direct API — Mcel Moçambique
 *
 * Preenche as credenciais após aprovação no portal Mkesh:
 * https://mkesh.co.mz/developers (ou contacto directo Mcel)
 *
 * Em produção, as chamadas passam pelo mkesh-proxy.php no Hostinger.
 */

const MKESH_API_KEY     = 'SUA_MKESH_API_KEY';
const MKESH_MERCHANT_ID = 'SEU_MKESH_MERCHANT_ID';
const MKESH_API_URL     = 'https://api.mkesh.co.mz/v1'; // confirmar com Mcel

const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';

const getProxyUrl = () =>
  isLocal ? '/api/mkesh-proxy' : '/mkesh-proxy.php';

export interface MkeshDirectResponse {
  success: boolean;
  transactionId?: string;
  message: string;
  status: 'pending' | 'completed' | 'failed';
  provider: 'mkesh-direct';
}

export const MkeshDirectService = {
  async initiatePayment(data: {
    amount: number;
    phoneNumber: string;
    reference: string;
  }): Promise<MkeshDirectResponse> {

    if (isLocal) {
      return new Promise(resolve =>
        setTimeout(() => resolve({
          success: true,
          transactionId: `mkesh_${data.reference}`,
          message: '[Mkesh Direct] Pagamento simulado (modo dev).',
          status: 'pending',
          provider: 'mkesh-direct',
        }), 800)
      );
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);

    try {
      const response = await fetch(getProxyUrl(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          op: 'pay',
          merchantId: MKESH_MERCHANT_ID,
          amount: data.amount,
          msisdn: `258${data.phoneNumber}`,
          reference: data.reference,
          description: `Compra AgroSuste - ${data.reference}`,
        }),
      });

      clearTimeout(timeout);
      const result = await response.json();
      const ok = response.ok && (result.success || result.status === 'pending');

      return {
        success: ok,
        transactionId: result.transactionId || result.transaction_id,
        message: ok
          ? 'Pedido de PIN enviado via Mkesh.'
          : result.message || 'Erro no Mkesh directo.',
        status: ok ? 'pending' : 'failed',
        provider: 'mkesh-direct',
      };
    } catch (err: any) {
      clearTimeout(timeout);
      return {
        success: false,
        message: err.name === 'AbortError'
          ? 'Timeout Mkesh (20s). Tente novamente.'
          : `Erro Mkesh: ${err.message}`,
        status: 'failed',
        provider: 'mkesh-direct',
      };
    }
  },

  async getTransactionStatus(transactionId: string): Promise<MkeshDirectResponse> {
    if (isLocal) {
      return { success: true, transactionId, message: 'Aguardando PIN...', status: 'pending', provider: 'mkesh-direct' };
    }

    try {
      const response = await fetch(`${getProxyUrl()}?op=status&id=${transactionId}`);
      const result = await response.json();
      const completed = result.status === 'completed' || result.status === 'success';
      return {
        success: true,
        transactionId,
        message: completed ? 'Pagamento Mkesh confirmado!' : 'Aguardando confirmação...',
        status: completed ? 'completed' : 'pending',
        provider: 'mkesh-direct',
      };
    } catch {
      return { success: false, message: 'Não foi possível verificar o estado.', status: 'pending', provider: 'mkesh-direct' };
    }
  },
};
