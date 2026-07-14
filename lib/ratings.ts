import { PlatformRating, RatingCategory } from '../types';

const KEY = 'agro_suste_ratings';

function load(): PlatformRating[] {
  try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; }
}

function save(list: PlatformRating[]) {
  localStorage.setItem(KEY, JSON.stringify(list));
  window.dispatchEvent(new Event('ratings-changed'));
}

export const RatingsService = {
  getAll(): PlatformRating[] {
    return load().sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  submit(data: {
    userId?: string;
    userName: string;
    userRole?: string;
    orderId?: string;
    stars: number;
    category: RatingCategory;
    comment: string;
  }): PlatformRating {
    const rating: PlatformRating = {
      id: `RAT-${Date.now()}`,
      ...data,
      createdAt: new Date().toISOString(),
      status: 'published',
    };
    const list = load();
    list.push(rating);
    save(list);
    return rating;
  },

  toggleStatus(id: string) {
    const list = load().map(r =>
      r.id === id ? { ...r, status: r.status === 'published' ? 'hidden' : 'published' } as PlatformRating : r
    );
    save(list);
  },

  remove(id: string) {
    save(load().filter(r => r.id !== id));
  },

  stats(list: PlatformRating[]) {
    const pub = list.filter(r => r.status === 'published');
    const avg = pub.length ? pub.reduce((s, r) => s + r.stars, 0) / pub.length : 0;
    const dist = [5, 4, 3, 2, 1].map(s => ({ stars: s, count: pub.filter(r => r.stars === s).length }));
    return { avg, total: pub.length, dist };
  },
};
