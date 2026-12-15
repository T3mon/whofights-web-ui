import { addYears, subYears } from "date-fns";
import type { EventDetail, EventListItem, Promotion, PromotionFollows, Ranking } from "./types";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:5080";

const eventDetailCache = new Map<string, Promise<EventDetail>>();
const rankingsCache = new Map<string, Promise<Ranking[]>>();

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, init);
  if (!response.ok) {
    throw new Error(`${path} returned ${response.status}`);
  }
  return response.json() as Promise<T>;
}

function cachedGet<T>(cache: Map<string, Promise<T>>, key: string, path: string): Promise<T> {
  let pending = cache.get(key);
  if (!pending) {
    pending = requestJson<T>(path).catch((err) => {
      cache.delete(key);
      throw err;
    });
    cache.set(key, pending);
  }
  return pending;
}

function withBearer(token: string, init: RequestInit & { headers?: Record<string, string> } = {}): RequestInit {
  return { ...init, headers: { ...init.headers, Authorization: `Bearer ${token}` } };
}

export function fetchPromotions(): Promise<Promotion[]> {
  return requestJson<Promotion[]>("/api/promotions");
}

export function fetchEvents(): Promise<EventListItem[]> {
  // Round to UTC day boundaries so the query URL is stable across the day
  // instead of cache-busting server OutputCache and browser HTTP cache every millisecond.
  const todayUtc = new Date();
  todayUtc.setUTCHours(0, 0, 0, 0);
  const from = subYears(todayUtc, 1).toISOString();
  const to = addYears(todayUtc, 1).toISOString();
  return requestJson<EventListItem[]>(`/api/events?from=${from}&to=${to}&take=500`);
}

export function fetchRankings(list: string): Promise<Ranking[]> {
  return cachedGet(rankingsCache, list, `/api/rankings?list=${encodeURIComponent(list)}`);
}

export function fetchEventDetail(slug: string): Promise<EventDetail> {
  return cachedGet(eventDetailCache, slug, `/api/events/${slug}`);
}

export async function fetchFollows(token: string): Promise<string[]> {
  const result = await requestJson<PromotionFollows>("/api/me/follows", withBearer(token));
  return result.promotionKeys;
}

export async function saveFollows(token: string, promotionKeys: string[]): Promise<string[]> {
  const result = await requestJson<PromotionFollows>(
    "/api/me/follows",
    withBearer(token, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ promotionKeys } satisfies PromotionFollows),
    }),
  );
  return result.promotionKeys;
}
