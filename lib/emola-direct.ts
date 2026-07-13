/**
 * e-Mola Direct API — Movitel Moçambique
 *
 * Preenche as credenciais após aprovação no portal e-Mola:
 * https://developer.emola.co.mz (ou contacto directo Movitel)
 *
 * Em produção, as chamadas passam pelo emola-proxy.php no Hostinger.
 */

const EMOLA_API_KEY     = 'SUA_EMOLA_API_KEY';
const EMOLA_MERCHANT_ID = 'SEU_EMOLA_MERCHANT_ID';
const EMOLA_API_URL     = 'https://api.emola.co.mz/v1'; // confirmar com Movitel

const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';

const getProxyUrl = () =>
  isLocal ? '/api/emola-proxy' : '/emola-proxy.php';

export interface EMolaDirectResponse {
  success: boolean;
  transactionId?: string;
  message: string;
  status: 'pending' | 'completed' | 'failed';
  provider: 'emola-direct';
}

export const EMolaDirectService = {
  async initiatePayment(data: {
    amount: number;
    phoneNumber: string;
    reference: string;
  }): Promise<EMolaDirectResponse> {

    if (isLocal) {
      return new Promise(resolve =>
        setTimeout(() => resolve({
          success: true,
          transactionId: `emola_${data.reference}`,
          message: '[e-Mola Direct] Pagamento simulado (modo dev).',
          status: 'pending',
          provider: 'emola-direct',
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
          merchantId: EMOLA_MERCHANT_ID,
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
          ? 'Pedido de PIN enviado via e-Mola.'
          : result.message || 'Erro no e-Mola directo.',
        status: ok ? 'pending' : 'failed',
        provider: 'emola-direct',
      };
    } catch (err: any) {
      clearTimeout(timeout);
      return {
        success: false,
        message: err.name === 'AbortError'
          ? 'Timeout e-Mola (20s). Tente novamente.'
          : `Erro e-Mola: ${err.message}`,
        status: 'failed',
        provider: 'emola-direct',
      };
    }
  },

  async getTransactionStatus(transactionId: string): Promise<EMolaDirectResponse> {
    if (isLocal) {
      return { success: true, transactionId, message: 'Aguardando PIN...', status: 'pending', provider: 'emola-direct' };
    }

    try {
      const response = await fetch(`${getProxyUrl()}?op=status&id=${transactionId}`);
      const result = await response.json();
      const completed = result.status === 'completed' || result.status === 'success';
      return {
        success: true,
        transactionId,
        message: completed ? 'Pagamento e-Mola confirmado!' : 'Aguardando confirmação...',
        status: completed ? 'completed' : 'pending',
        provider: 'emola-direct',
      };
    } catch {
      return { success: false, message: 'Não foi possível verificar o estado.', status: 'pending', provider: 'emola-direct' };
    }
  },
};
