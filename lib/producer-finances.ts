import { Order, ProducerBalance, ProducerTransaction } from '../types';
import { PLATFORM_COMMISSION_RATE } from '../constants';

const BALANCE_KEY = 'agro_suste_producer_balances';
const TXN_KEY = 'agro_suste_producer_transactions';

function loadBalances(): Record<string, ProducerBalance> {
  try { return JSON.parse(localStorage.getItem(BALANCE_KEY) || '{}'); } catch { return {}; }
}

function saveBalances(data: Record<string, ProducerBalance>) {
  localStorage.setItem(BALANCE_KEY, JSON.stringify(data));
  window.dispatchEvent(new Event('producer-finances-changed'));
}

function loadTxns(): ProducerTransaction[] {
  try { return JSON.parse(localStorage.getItem(TXN_KEY) || '[]'); } catch { return []; }
}

function saveTxns(data: ProducerTransaction[]) {
  localStorage.setItem(TXN_KEY, JSON.stringify(data));
}

export const ProducerFinancesService = {
  recordSale(order: Order) {
    const balances = loadBalances();
    const txns = loadTxns();

    // Group items by producer
    const producerTotals = new Map<string, { name: string; gross: number }>();
    order.items.forEach(item => {
      const pid = item.producerId || 'unknown';
      const prev = producerTotals.get(pid) || { name: item.producerName || 'Produtor', gross: 0 };
      prev.gross += item.price * item.quantity;
      producerTotals.set(pid, prev);
    });

    producerTotals.forEach(({ name, gross }, pid) => {
      const commission = gross * PLATFORM_COMMISSION_RATE;
      const net = gross - commission;

      const b: ProducerBalance = balances[pid] || {
        producerId: pid,
        producerName: name,
        totalEarned: 0,
        totalWithdrawn: 0,
        available: 0,
        lastUpdated: new Date().toISOString(),
      };

      b.producerName = name;
      b.totalEarned += net;
      b.available += net;
      b.lastUpdated = new Date().toISOString();
      balances[pid] = b;

      txns.push({
        id: `TXN-${Date.now()}-${pid.slice(-4)}`,
        producerId: pid,
        producerName: name,
        orderId: order.id,
        type: 'credit',
        gross,
        commission,
        net,
        createdAt: new Date().toISOString(),
        status: 'completed',
      });
    });

    saveBalances(balances);
    saveTxns(txns);
  },

  getBalances(): ProducerBalance[] {
    return Object.values(loadBalances()).sort((a, b) => b.available - a.available);
  },

  getBalance(producerId: string): ProducerBalance | null {
    return loadBalances()[producerId] || null;
  },

  recordWithdrawal(producerId: string, amount: number, method?: string, ref?: string): boolean {
    const balances = loadBalances();
    const b = balances[producerId];
    if (!b || amount <= 0 || b.available < amount - 0.01) return false;

    b.available -= amount;
    b.totalWithdrawn += amount;
    b.lastUpdated = new Date().toISOString();
    balances[producerId] = b;

    const txns = loadTxns();
    txns.push({
      id: `WIT-${Date.now()}`,
      producerId,
      producerName: b.producerName,
      type: 'withdrawal',
      net: -amount,
      createdAt: new Date().toISOString(),
      status: ref ? 'completed' : 'pending_transfer',
      transferRef: ref,
      method,
    });

    saveBalances(balances);
    saveTxns(txns);
    return true;
  },

  setProducerPhone(producerId: string, phone: string) {
    const balances = loadBalances();
    if (balances[producerId]) {
      balances[producerId].phone = phone;
      saveBalances(balances);
    }
  },

  getTransactions(producerId?: string): ProducerTransaction[] {
    const all = loadTxns();
    const list = producerId ? all.filter(t => t.producerId === producerId) : all;
    return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  totalEscrow(): number {
    return Object.values(loadBalances()).reduce((s, b) => s + b.available, 0);
  },

  totalPaidOut(): number {
    return Object.values(loadBalances()).reduce((s, b) => s + b.totalWithdrawn, 0);
  },
};
