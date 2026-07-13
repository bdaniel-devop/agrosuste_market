import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Order, CartItem } from '../types';
import type { User } from '../types';

const COMPANY = {
  name: 'Agro-Suste, Lda.',
  nuit: 'NUIT: 401930248',
  address: 'Av. Kenneth Kaunda, Maputo, Moçambique',
  email: 'administration@agrosuste.org',
  phone: '+258 84 764 8242',
  website: 'market.agrosuste.org',
};

const GREEN: [number, number, number] = [46, 125, 50];
const DARK: [number, number, number]  = [28, 28, 28];
const GREY: [number, number, number]  = [109, 109, 109];
const LIGHT: [number, number, number] = [245, 245, 240];

const IVA = 0.17;

function fmtDate(iso?: string) {
  return new Date(iso ?? Date.now()).toLocaleDateString('pt-MZ', {
    day: '2-digit', month: '2-digit', year: 'numeric',
  });
}

function fmtMZN(v: number) {
  return v.toLocaleString('pt-MZ', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' MZN';
}

function buildBase(type: 'FATURA' | 'COTAÇÃO', docNumber: string): [jsPDF, number] {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const W = doc.internal.pageSize.getWidth();

  // Green header band
  doc.setFillColor(...GREEN);
  doc.rect(0, 0, W, 40, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.text('Agro-Suste', 14, 17);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text('Marketplace Agrícola de Moçambique', 14, 23);
  doc.text(`${COMPANY.website}  |  ${COMPANY.email}`, 14, 28);
  doc.text(`Tel: ${COMPANY.phone}  |  ${COMPANY.nuit}`, 14, 33);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(24);
  doc.text(type, W - 14, 19, { align: 'right' });
  doc.setFontSize(9);
  doc.text(`Nº ${docNumber}`, W - 14, 27, { align: 'right' });

  return [doc, 50];
}

function drawInfoBlock(
  doc: jsPDF,
  y: number,
  leftLabel: string,
  leftName: string,
  leftSub: string[],
  rightPairs: [string, string, boolean?][],
) {
  const W = doc.internal.pageSize.getWidth();
  doc.setFillColor(...LIGHT);
  doc.roundedRect(14, y, W - 28, 38, 3, 3, 'F');

  // Left
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(...GREY);
  doc.text(leftLabel, 20, y + 9);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...DARK);
  doc.text(leftName, 20, y + 17);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(...GREY);
  leftSub.forEach((line, i) => doc.text(line, 20, y + 24 + i * 6));

  // Right columns
  const colW = 55;
  rightPairs.forEach(([label, val, isGreen], idx) => {
    const cx = W / 2 + 5 + Math.floor(idx / 2) * colW;
    const cy = y + (idx % 2 === 0 ? 9 : 26);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...GREY);
    doc.text(label, cx, cy);
    doc.setFont('helvetica', isGreen ? 'bold' : 'normal');
    doc.setFontSize(9);
    doc.setTextColor(isGreen ? GREEN[0] : DARK[0], isGreen ? GREEN[1] : DARK[1], isGreen ? GREEN[2] : DARK[2]);
    doc.text(val, cx, cy + 7);
  });
}

function drawTotals(doc: jsPDF, y: number, rows: [string, string][], total: number): number {
  const W = doc.internal.pageSize.getWidth();
  const bW = 95;
  const bX = W - 14 - bW;
  const rowH = 9;
  const bH = rows.length * rowH + 18;

  doc.setFillColor(...LIGHT);
  doc.roundedRect(bX, y, bW, bH, 3, 3, 'F');

  rows.forEach(([label, val], i) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(...GREY);
    doc.text(label, bX + 6, y + 8 + i * rowH);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...DARK);
    doc.text(val, bX + bW - 6, y + 8 + i * rowH, { align: 'right' });
  });

  const ty = y + rows.length * rowH + 7;
  doc.setFillColor(...GREEN);
  doc.roundedRect(bX, ty - 4, bW, 15, 3, 3, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('TOTAL A PAGAR', bX + 6, ty + 6);
  doc.text(fmtMZN(total), bX + bW - 6, ty + 6, { align: 'right' });

  return ty + 20;
}

function drawFooter(doc: jsPDF) {
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  doc.setDrawColor(210, 210, 210);
  doc.line(14, H - 18, W - 14, H - 18);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(...GREY);
  doc.text(
    'Documento emitido electronicamente por AgroSuste Market. Válido sem assinatura manuscrita.',
    W / 2, H - 12, { align: 'center' },
  );
  doc.text(`${COMPANY.address}  |  ${COMPANY.email}  |  ${COMPANY.phone}`, W / 2, H - 7, { align: 'center' });
}

export function generateInvoice(order: Order): void {
  const [doc, startY] = buildBase('FATURA', order.id);

  drawInfoBlock(doc, startY, 'FATURAR A', order.buyerName, [
    `Tel: ${order.buyerPhone || '—'}`,
    order.province ? `${order.district ?? ''}, ${order.province}` : '',
  ], [
    ['DATA DE EMISSÃO', fmtDate(order.createdAt)],
    ['ESTADO', 'PAGO', true],
    ['MÉTODO', order.paymentMethod.toUpperCase()],
    ['REFERÊNCIA', order.id.slice(-12)],
  ]);

  const tableStart = startY + 46;
  autoTable(doc, {
    startY: tableStart,
    head: [['Descrição', 'Und.', 'Qtd.', 'Preço Unit.', 'Total']],
    body: order.items.map(item => [
      item.name,
      item.unit || 'un',
      item.quantity,
      fmtMZN(item.price),
      fmtMZN(item.price * item.quantity),
    ]),
    styles: { fontSize: 9, cellPadding: 4, textColor: DARK },
    headStyles: { fillColor: GREEN, textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 9 },
    alternateRowStyles: { fillColor: [248, 252, 248] },
    columnStyles: {
      0: { cellWidth: 'auto' },
      1: { cellWidth: 22, halign: 'center' },
      2: { cellWidth: 16, halign: 'center' },
      3: { cellWidth: 38, halign: 'right' },
      4: { cellWidth: 38, halign: 'right' },
    },
    margin: { left: 14, right: 14 },
  });

  const afterTable = (doc as any).lastAutoTable.finalY + 8;
  const base = order.total / (1 + IVA);
  drawTotals(doc, afterTable, [
    ['Subtotal sem IVA:', fmtMZN(base)],
    ['IVA (17%):', fmtMZN(order.total - base)],
  ], order.total);

  drawFooter(doc);
  doc.save(`Fatura_${order.id}.pdf`);
}

export function generateQuote(items: CartItem[], user: User | null, total: number, commission: number): void {
  const quoteNum = `COT${Date.now().toString().slice(-9)}`;
  const [doc, startY] = buildBase('COTAÇÃO', quoteNum);

  const validUntil = new Date();
  validUntil.setDate(validUntil.getDate() + 30);

  drawInfoBlock(doc, startY, 'PARA', user?.fullName || 'Cliente', [
    `Tel: ${user?.phone || '—'}`,
    user?.province ? `${user.district ?? ''}, ${user.province}` : '',
  ], [
    ['DATA DE EMISSÃO', fmtDate()],
    ['VÁLIDA ATÉ', fmtDate(validUntil.toISOString())],
    ['ESTADO', 'PENDENTE'],
    ['PLATAFORMA', 'AgroSuste Market'],
  ]);

  const tableStart = startY + 46;
  autoTable(doc, {
    startY: tableStart,
    head: [['Produto', 'Und.', 'Qtd.', 'Preço Unit.', 'Total']],
    body: items.map(item => [
      item.name,
      item.unit || 'un',
      item.quantity,
      fmtMZN(item.price),
      fmtMZN(item.price * item.quantity),
    ]),
    styles: { fontSize: 9, cellPadding: 4, textColor: DARK },
    headStyles: { fillColor: GREEN, textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 9 },
    alternateRowStyles: { fillColor: [248, 252, 248] },
    columnStyles: {
      0: { cellWidth: 'auto' },
      1: { cellWidth: 22, halign: 'center' },
      2: { cellWidth: 16, halign: 'center' },
      3: { cellWidth: 38, halign: 'right' },
      4: { cellWidth: 38, halign: 'right' },
    },
    margin: { left: 14, right: 14 },
  });

  const afterTable = (doc as any).lastAutoTable.finalY + 8;
  const base = total / (1 + IVA);
  const afterTotals = drawTotals(doc, afterTable, [
    ['Subtotal sem IVA:', fmtMZN(base)],
    ['IVA (17%):', fmtMZN(total - base)],
    ['Comissão de plataforma (5%):', fmtMZN(commission)],
  ], total);

  // Validity note
  const W = doc.internal.pageSize.getWidth();
  doc.setFillColor(255, 248, 215);
  doc.roundedRect(14, afterTotals, W - 28, 14, 2, 2, 'F');
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8.5);
  doc.setTextColor(133, 77, 14);
  doc.text(
    'Esta cotação tem validade de 30 dias. Para confirmar, proceda ao pagamento na plataforma AgroSuste.',
    W / 2, afterTotals + 9, { align: 'center' },
  );

  drawFooter(doc);
  doc.save(`Cotacao_${quoteNum}.pdf`);
}
