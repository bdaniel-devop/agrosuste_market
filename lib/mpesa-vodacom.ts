/**
 * Vodacom M-Pesa Direct API — C2B Integration
 *
 * Preenche as credenciais após aprovação no portal:
 * https://developer.mpesa.vm.co.mz
 *
 * Em produção, as chamadas passam pelo mpesa-proxy.php no Hostinger
 * para esconder a API Key e evitar CORS.
 */

const MPESA_API_KEY  = 'SUA_MPESA_API_KEY';   // Do portal developer.mpesa.vm.co.mz
const MPESA_PUBLIC_KEY = 'SUA_PUBLIC_KEY';     // Chave pública para encriptar o bearer token
const MPESA_SERVICE_PROVIDER_CODE = 'SEU_CODIGO'; // Código atribuído pela Vodacom

const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';

const getProxyUrl = () =>
  isLocal ? '/api/mpesa-proxy' : '/mpesa-proxy.php';

export interface MpesaDirectResponse {
  success: boolean;
  transactionId?: string;
  conversationId?: string;
  message: string;
  status: 'pending' | 'completed' | 'failed';
  provider: 'vodacom-direct';
}

export const MpesaVodacomService = {
  /**
   * Inicia pagamento C2B (Customer to Business) — STK Push
   * O cliente recebe um pedido de PIN no telemóvel
   */
  async initiateC2B(data: {
    amount: number;
    phoneNumber: string;
    reference: string;
  }): Promise<MpesaDirectResponse> {

    // Modo simulação local
    if (isLocal) {
      return new Promise(resolve =>
        setTimeout(() => resolve({
          success: true,
          transactionId: `voda_${data.reference}`,
          message: '[Vodacom Direct] STK Push simulado (modo dev).',
          status: 'pending',
          provider: 'vodacom-direct',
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
          op: 'c2b',
          amount: String(data.amount),
          msisdn: `258${data.phoneNumber}`,
          reference: data.reference,
          thirdPartyReference: data.reference,
          serviceProviderCode: MPESA_SERVICE_PROVIDER_CODE,
        }),
      });

      clearTimeout(timeout);
      const result = await response.json();

      const ok = response.ok && (result.output_ResponseCode === 'INS-0' || result.success);
      return {
        success: ok,
        transactionId: result.output_TransactionID || result.transactionId,
        conversationId: result.output_ConversationID,
        message: ok
          ? 'Pedido de PIN enviado via Vodacom M-Pesa.'
          : result.output_ResponseDesc || result.message || 'Erro no M-Pesa directo.',
        status: ok ? 'pending' : 'failed',
        provider: 'vodacom-direct',
      };
    } catch (err: any) {
      clearTimeout(timeout);
      return {
        success: false,
        message: err.name === 'AbortError'
          ? 'Timeout Vodacom M-Pesa (20s). Tente novamente.'
          : `Erro Vodacom: ${err.message}`,
        status: 'failed',
        provider: 'vodacom-direct',
      };
    }
  },

  /**
   * Consulta o estado de uma transacção (polling)
   */
  async getTransactionStatus(transactionId: string): Promise<MpesaDirectResponse> {
    if (isLocal) {
      return { success: true, transactionId, message: 'Aguardando PIN...', status: 'pending', provider: 'vodacom-direct' };
    }

    try {
      const response = await fetch(`${getProxyUrl()}?op=status&id=${transactionId}`);
      const result = await response.json();
      const completed = result.output_ResponseCode === 'INS-0' || result.status === 'completed';
      return {
        success: true,
        transactionId,
        message: completed ? 'Pagamento confirmado!' : 'Aguardando confirmação...',
        status: completed ? 'completed' : 'pending',
        provider: 'vodacom-direct',
      };
    } catch {
      return { success: false, message: 'Não foi possível verificar o estado.', status: 'pending', provider: 'vodacom-direct' };
    }
  },
};
