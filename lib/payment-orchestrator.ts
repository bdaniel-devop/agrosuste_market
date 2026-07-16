/**
 * Payment Orchestrator — Fallback automático PaysGator → Directo
 *
 * Fluxo por método:
 *   mpesa  → PaysGator → Vodacom M-Pesa directo
 *   emola  → PaysGator → e-Mola directo
 *   mkesh  → PaysGator → Mkesh directo
 *
 * Circuit breaker: se PaysGator falhou nos últimos 3 minutos,
 * salta directamente para o provider directo (evita esperar timeout).
 */

import { PaysuitService, PaysuitPaymentRequest, PaysuitResponse } from './paysuit';
import { MpesaVodacomService } from './mpesa-vodacom';
import { EMolaDirectService } from './emola-direct';
import { MkeshDirectService } from './mkesh-direct';

const CIRCUIT_BREAKER_TTL_MS = 3 * 60 * 1000; // 3 minutos

let paysGatorFailedAt: number | null = null;

function isPaysGatorCircuitOpen(): boolean {
  if (!paysGatorFailedAt) return false;
  return Date.now() - paysGatorFailedAt < CIRCUIT_BREAKER_TTL_MS;
}

function recordPaysGatorFailure() {
  paysGatorFailedAt = Date.now();
}

function resetPaysGatorCircuit() {
  paysGatorFailedAt = null;
}

export type PaymentProvider = 'paysuite' | 'vodacom-direct' | 'emola-direct' | 'mkesh-direct';

export interface OrchestratorResponse extends PaysuitResponse {
  provider: PaymentProvider;
  usedFallback: boolean;
}

async function useFallback(
  data: PaysuitPaymentRequest
): Promise<OrchestratorResponse> {
  switch (data.method) {
    case 'mpesa': {
      const r = await MpesaVodacomService.initiateC2B({
        amount: data.amount,
        phoneNumber: data.phoneNumber,
        reference: data.reference,
      });
      return { ...r, provider: 'vodacom-direct', usedFallback: true };
    }
    case 'emola': {
      const r = await EMolaDirectService.initiatePayment({
        amount: data.amount,
        phoneNumber: data.phoneNumber,
        reference: data.reference,
      });
      return { ...r, provider: 'emola-direct', usedFallback: true };
    }
    case 'mkesh': {
      const r = await MkeshDirectService.initiatePayment({
        amount: data.amount,
        phoneNumber: data.phoneNumber,
        reference: data.reference,
      });
      return { ...r, provider: 'mkesh-direct', usedFallback: true };
    }
    default:
      return {
        success: false,
        message: 'Método sem fallback disponível.',
        status: 'failed',
        provider: 'paysuite',
        usedFallback: false,
      };
  }
}

export const PaymentOrchestrator = {
  async initiateTransaction(data: PaysuitPaymentRequest & { returnUrl?: string; cancelUrl?: string }): Promise<OrchestratorResponse> {
    const hasFallback = ['mpesa', 'emola', 'mkesh'].includes(data.method);

    // Circuit breaker aberto → vai directo para fallback
    if (isPaysGatorCircuitOpen() && hasFallback) {
      console.warn('[Orchestrator] Paysuit em circuit-break → usando provider directo.');
      return useFallback(data);
    }

    // Tenta Paysuit primeiro
    let primaryResult: PaysuitResponse;
    try {
      primaryResult = await PaysuitService.initiateTransaction(data);
    } catch (err: any) {
      if (hasFallback) {
        recordPaysGatorFailure();
        console.warn('[Orchestrator] Paysuit lançou excepção → fallback directo.');
        return useFallback(data);
      }
      return {
        success: false,
        message: `Paysuit indisponível: ${err.message}`,
        status: 'failed',
        provider: 'paysuite',
        usedFallback: false,
      };
    }

    // Paysuit OK
    if (primaryResult.success) {
      resetPaysGatorCircuit();
      return { ...primaryResult, provider: 'paysuite', usedFallback: false };
    }

    // Paysuit falhou → fallback directo
    if (hasFallback) {
      recordPaysGatorFailure();
      console.warn(`[Orchestrator] Paysuit falhou (${primaryResult.message}) → fallback directo.`);
      return useFallback(data);
    }

    return { ...primaryResult, provider: 'paysuite', usedFallback: false };
  },

  async getTransactionStatus(
    transactionId: string,
    provider: PaymentProvider
  ): Promise<OrchestratorResponse> {
    switch (provider) {
      case 'vodacom-direct': {
        const r = await MpesaVodacomService.getTransactionStatus(transactionId);
        return { ...r, provider: 'vodacom-direct', usedFallback: true };
      }
      case 'emola-direct': {
        const r = await EMolaDirectService.getTransactionStatus(transactionId);
        return { ...r, provider: 'emola-direct', usedFallback: true };
      }
      case 'mkesh-direct': {
        const r = await MkeshDirectService.getTransactionStatus(transactionId);
        return { ...r, provider: 'mkesh-direct', usedFallback: true };
      }
      default: {
        const r = await PaysuitService.getTransactionStatus(transactionId);
        return { ...r, provider: 'paysuite', usedFallback: false };
      }
    }
  },
};
