import React, { useState } from 'react';
import { X, Star, CheckCircle2 } from 'lucide-react';
import { RatingsService } from '../lib/ratings';
import { RatingCategory, User } from '../types';

interface Props {
  user: User | null;
  orderId?: string;
  onClose: () => void;
}

const CATEGORIES: { id: RatingCategory; label: string; emoji: string }[] = [
  { id: 'plataforma', label: 'Plataforma',  emoji: '🌐' },
  { id: 'produtos',   label: 'Produtos',    emoji: '🌿' },
  { id: 'entrega',    label: 'Entrega',     emoji: '🚚' },
  { id: 'suporte',    label: 'Suporte',     emoji: '💬' },
];

const STAR_LABELS = ['', 'Muito mau', 'Mau', 'Razoável', 'Bom', 'Excelente'];

export const RatingModal: React.FC<Props> = ({ user, orderId, onClose }) => {
  const [stars, setStars] = useState(0);
  const [hovered, setHovered] = useState(0);
  const [category, setCategory] = useState<RatingCategory>('plataforma');
  const [comment, setComment] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!stars) return;
    setSubmitting(true);
    await new Promise(r => setTimeout(r, 400));
    RatingsService.submit({
      userId:   user?.id,
      userName: user?.fullName || 'Utilizador Anónimo',
      userRole: user?.role,
      orderId,
      stars,
      category,
      comment: comment.trim(),
    });
    setSubmitted(true);
    setSubmitting(false);
    setTimeout(onClose, 2200);
  };

  const active = hovered || stars;

  return (
    <div
      className="fixed inset-0 z-[500] flex items-end sm:items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(4px)' }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden animate-in slide-in-from-bottom-4 duration-300">

        {/* Header */}
        <div className="relative bg-gradient-to-br from-[#1B5E20] to-[#2E7D32] px-7 pt-8 pb-6 text-white text-center">
          <button onClick={onClose} className="absolute top-4 right-4 p-2 hover:bg-white/10 rounded-xl transition-colors">
            <X size={18} />
          </button>
          {!submitted ? (
            <>
              <div className="text-4xl mb-3">⭐</div>
              <h2 className="font-poppins font-bold text-xl leading-tight">A sua opinião importa</h2>
              <p className="text-white/70 text-sm mt-1">Ajude-nos a melhorar a plataforma AgroSuste</p>
            </>
          ) : (
            <>
              <CheckCircle2 size={48} className="mx-auto mb-3 text-white" strokeWidth={1.5} />
              <h2 className="font-poppins font-bold text-xl">Obrigado pelo feedback!</h2>
              <p className="text-white/70 text-sm mt-1">A sua avaliação foi registada com sucesso.</p>
            </>
          )}
        </div>

        {!submitted && (
          <div className="p-7 space-y-6">

            {/* Stars */}
            <div className="text-center">
              <p className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-3">Classificação geral</p>
              <div className="flex justify-center gap-2 mb-2" onMouseLeave={() => setHovered(0)}>
                {[1, 2, 3, 4, 5].map(n => (
                  <button
                    key={n}
                    onMouseEnter={() => setHovered(n)}
                    onClick={() => setStars(n)}
                    className="transition-all duration-150 hover:scale-125 active:scale-110"
                  >
                    <Star
                      size={36}
                      className="transition-colors duration-150"
                      fill={n <= active ? '#F59E0B' : 'none'}
                      stroke={n <= active ? '#F59E0B' : '#D1D5DB'}
                      strokeWidth={1.5}
                    />
                  </button>
                ))}
              </div>
              <p className={`text-sm font-bold transition-all duration-200 ${active ? 'text-amber-500' : 'text-gray-300'}`}>
                {active ? STAR_LABELS[active] : 'Toque numa estrela para avaliar'}
              </p>
            </div>

            {/* Category */}
            <div>
              <p className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-3">O que está a avaliar?</p>
              <div className="grid grid-cols-2 gap-2">
                {CATEGORIES.map(c => (
                  <button
                    key={c.id}
                    onClick={() => setCategory(c.id)}
                    className={`flex items-center gap-2.5 px-4 py-3 rounded-2xl border-2 text-sm font-bold transition-all ${
                      category === c.id
                        ? 'border-[#2E7D32] bg-[#F3FAF3] text-[#1B5E20]'
                        : 'border-[#EBEBEB] text-gray-500 hover:border-[#C8E6C9]'
                    }`}
                  >
                    <span className="text-lg">{c.emoji}</span> {c.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Comment */}
            <div>
              <p className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-2">Comentário <span className="normal-case text-gray-300 font-normal">(opcional)</span></p>
              <textarea
                value={comment}
                onChange={e => setComment(e.target.value)}
                maxLength={400}
                rows={3}
                placeholder="Conte-nos a sua experiência na plataforma..."
                className="w-full px-4 py-3 rounded-xl border border-[#E8E8E8] text-sm text-[#1C1C1C] placeholder-gray-300 resize-none outline-none focus:border-[#2E7D32] focus:ring-2 focus:ring-[#2E7D32]/10 transition-all"
              />
              <p className="text-[11px] text-gray-300 text-right mt-1">{comment.length}/400</p>
            </div>

            {/* Actions */}
            <div className="flex gap-3 pt-1">
              <button
                onClick={onClose}
                className="flex-1 py-3.5 rounded-2xl font-semibold text-sm text-gray-400 bg-gray-50 hover:bg-gray-100 transition-all"
              >
                Mais tarde
              </button>
              <button
                onClick={handleSubmit}
                disabled={!stars || submitting}
                className="flex-[2] py-3.5 rounded-2xl font-poppins font-bold text-sm text-white transition-all active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed"
                style={{ background: 'linear-gradient(135deg,#2E7D32,#1B5E20)', boxShadow: '0 4px 16px rgba(46,125,50,0.3)' }}
              >
                {submitting ? 'A enviar...' : 'Enviar Avaliação'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
