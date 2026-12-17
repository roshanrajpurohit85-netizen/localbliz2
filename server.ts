import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { GoogleGenAI } from '@google/genai';
import { SAAS_PLAN_LIST } from './src/config/plans.ts';
import { analyzeCustomerVoice } from './src/engine/customerVoiceEngine.ts';
import type {
  IntegrationConnectionStatus,
  IntegrationHealthRecord,
} from './src/types/business.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;
const ADMIN_EMAIL = 'roshanrajpurohit85@gmail.com';

interface CachedResearchEntry {
  expiresAt: number;
  payload: unknown;
}

const researchCache = new Map<string, CachedResearchEntry>();
const CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  if (rateBuckets.size > 1000) {
    for (const [bucketKey, bucketVal] of rateBuckets.entries()) {
      if (bucketVal.resetAt <= now) {
        rateBuckets.delete(bucketKey);
      }
    }
  }
  const existing = rateBuckets.get(key);
  if (!existing || existing.resetAt <= now) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (existing.count >= maxRequests) {
    return false;
  }
  existing.count += 1;
  return true;
}

function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || 'unknown';
}

function initFirebaseAdminAuth() {
  try {
    const configPath = path.resolve(__dirname, 'firebase-applet-config.json');
    if (!fs.existsSync(configPath)) return null;
    const raw = JSON.parse(fs.readFileSync(configPath, 'utf-8')) as { projectId?: string };
    const projectId = raw.projectId?.trim();
    if (!projectId || projectId === 'remixed-project-id') return null;
    const adminApp = getApps().length ? getApp() : initializeApp({ projectId });
    return getAuth(adminApp);
  } catch {
    return null;
  }
}

const adminAuth = initFirebaseAdminAuth();

interface IntegrationInternalState {
  id: string;
  name: string;
  provider: string;
  configured: boolean;
  status: IntegrationConnectionStatus;
  lastCheckedAt: string | null;
  lastSuccessAt: string | null;
  lastFailureAt: string | null;
  avgLatencyMs: number | null;
  totalCalls: number;
  errorCount: number;
  consecutiveErrors: number;
  rateLimited: boolean;
  lastError: string | null;
  affectedFeatures: string[];
  recommendedAction: string;
}

const integrationRegistry = new Map<string, IntegrationInternalState>([
  [
    'google-maps-places',
    {
      id: 'google-maps-places',
      name: 'Google Maps Places & Geocoding',
      provider: 'Google Maps Platform',
      configured: Boolean(
        process.env.GOOGLE_MAPS_API_KEY?.trim() || process.env.VITE_GOOGLE_MAPS_API_KEY?.trim()
      ),
      status: Boolean(
        process.env.GOOGLE_MAPS_API_KEY?.trim() || process.env.VITE_GOOGLE_MAPS_API_KEY?.trim()
      )
        ? 'Connected'
        : 'Disconnected',
      lastCheckedAt: null,
      lastSuccessAt: null,
      lastFailureAt: null,
      avgLatencyMs: null,
      totalCalls: 0,
      errorCount: 0,
      consecutiveErrors: 0,
      rateLimited: false,
      lastError: null,
      affectedFeatures: ['Area Competitor Discovery', 'Address Geocoding', 'Local Store Pinning'],
      recommendedAction:
        'Configure VITE_GOOGLE_MAPS_API_KEY or GOOGLE_MAPS_API_KEY for full online competitor discovery.',
    },
  ],
  [
    'osm-overpass-photon',
    {
      id: 'osm-overpass-photon',
      name: 'OpenStreetMap Overpass & Photon',
      provider: 'OpenStreetMap Foundation (ODbL)',
      configured: true,
      status: 'Connected',
      lastCheckedAt: null,
      lastSuccessAt: null,
      lastFailureAt: null,
      avgLatencyMs: null,
      totalCalls: 0,
      errorCount: 0,
      consecutiveErrors: 0,
      rateLimited: false,
      lastError: null,
      affectedFeatures: ['Offline Commercial Density Scan', 'Unlisted Market Corridor Heatzones'],
      recommendedAction: 'Automatic fallback across Overpass mirrors and Photon spatial index.',
    },
  ],
  [
    'osm-nominatim',
    {
      id: 'osm-nominatim',
      name: 'OpenStreetMap Nominatim Geocode',
      provider: 'OpenStreetMap Nominatim',
      configured: true,
      status: 'Connected',
      lastCheckedAt: null,
      lastSuccessAt: null,
      lastFailureAt: null,
      avgLatencyMs: null,
      totalCalls: 0,
      errorCount: 0,
      consecutiveErrors: 0,
      rateLimited: false,
      lastError: null,
      affectedFeatures: ['Locality Coordinate Resolution', 'Pin Reverse Geocoding Fallback'],
      recommendedAction: 'Ensure outbound HTTPS connectivity to nominatim.openstreetmap.org.',
    },
  ],
  [
    'gemini-interactions',
    {
      id: 'gemini-interactions',
      name: 'Gemini AI Strategy Engine',
      provider: 'Google GenAI Interactions API',
      configured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      status: Boolean(process.env.GEMINI_API_KEY?.trim()) ? 'Connected' : 'Disconnected',
      lastCheckedAt: null,
      lastSuccessAt: null,
      lastFailureAt: null,
      avgLatencyMs: null,
      totalCalls: 0,
      errorCount: 0,
      consecutiveErrors: 0,
      rateLimited: false,
      lastError: null,
      affectedFeatures: [
        'AI Business Assistant',
        'Deep Competitive Differentiation Synthesis',
        'Customer Voice AI Narrative',
      ],
      recommendedAction:
        'Set GEMINI_API_KEY on the server to unlock live AI narrative synthesis alongside deterministic engines.',
    },
  ],
  [
    'firebase-auth-firestore',
    {
      id: 'firebase-auth-firestore',
      name: 'Firebase Auth & Cloud Storage',
      provider: 'Google Firebase',
      configured: Boolean(adminAuth),
      status: adminAuth ? 'Connected' : 'Disconnected',
      lastCheckedAt: null,
      lastSuccessAt: adminAuth ? new Date().toISOString() : null,
      lastFailureAt: null,
      avgLatencyMs: null,
      totalCalls: 0,
      errorCount: 0,
      consecutiveErrors: 0,
      rateLimited: false,
      lastError: null,
      affectedFeatures: ['Account Sign-In', 'Saved Business Profiles', 'Decision & KPI History'],
      recommendedAction: 'Verify firebase-applet-config.json is present with valid projectId.',
    },
  ],
]);

function recordIntegrationSuccess(id: string, latencyMs: number) {
  const entry = integrationRegistry.get(id);
  if (!entry) return;
  const now = new Date().toISOString();
  entry.configured = true;
  entry.totalCalls += 1;
  entry.consecutiveErrors = 0;
  entry.rateLimited = false;
  entry.lastCheckedAt = now;
  entry.lastSuccessAt = now;
  entry.lastError = null;
  entry.avgLatencyMs =
    entry.avgLatencyMs === null
      ? Math.round(latencyMs)
      : Math.round(entry.avgLatencyMs * 0.65 + latencyMs * 0.35);
  entry.status = latencyMs > 3200 ? 'Delayed' : 'Connected';
}

function recordIntegrationFailure(
  id: string,
  errorMsg: string,
  options?: { rateLimited?: boolean; latencyMs?: number }
) {
  const entry = integrationRegistry.get(id);
  if (!entry) return;
  const now = new Date().toISOString();
  entry.totalCalls += 1;
  entry.errorCount += 1;
  entry.consecutiveErrors += 1;
  entry.rateLimited = Boolean(options?.rateLimited || errorMsg.includes('429'));
  entry.lastCheckedAt = now;
  entry.lastFailureAt = now;
  entry.lastError = errorMsg.slice(0, 180);
  if (typeof options?.latencyMs === 'number') {
    entry.avgLatencyMs = Math.round(options.latencyMs);
  }
  entry.status = !entry.configured
    ? 'Disconnected'
    : entry.consecutiveErrors >= 2 || entry.rateLimited
      ? 'Needs Attention'
      : 'Delayed';
}

function formatFreshnessLabel(entry: IntegrationInternalState): string {
  if (!entry.configured) return 'Not configured';
  if (!entry.lastSuccessAt) return 'Awaiting first live call';
  const diffSec = Math.max(0, Math.round((Date.now() - Date.parse(entry.lastSuccessAt)) / 1000));
  if (diffSec < 60) return `Fresh (${diffSec}s ago)`;
  const diffMin = Math.round(diffSec / 60);
  if (diffMin < 60) return `Fresh (${diffMin}m ago)`;
  const diffHr = Math.round(diffMin / 60);
  return `${diffHr}h ago`;
}

function getIntegrationHealthSnapshot(): IntegrationHealthRecord[] {
  // Refresh dynamic env configuration checks
  const mapsConfigured = Boolean(
    process.env.GOOGLE_MAPS_API_KEY?.trim() || process.env.VITE_GOOGLE_MAPS_API_KEY?.trim()
  );
  const geminiConfigured = Boolean(process.env.GEMINI_API_KEY?.trim());
  const mapsEntry = integrationRegistry.get('google-maps-places');
  if (mapsEntry) {
    mapsEntry.configured = mapsConfigured;
    if (!mapsConfigured) mapsEntry.status = 'Disconnected';
    else if (mapsEntry.status === 'Disconnected') mapsEntry.status = 'Connected';
  }
  const geminiEntry = integrationRegistry.get('gemini-interactions');
  if (geminiEntry) {
    geminiEntry.configured = geminiConfigured;
    if (!geminiConfigured) geminiEntry.status = 'Disconnected';
    else if (geminiEntry.status === 'Disconnected') geminiEntry.status = 'Connected';
  }
  const fbEntry = integrationRegistry.get('firebase-auth-firestore');
  if (fbEntry) {
    fbEntry.configured = Boolean(adminAuth);
    if (!adminAuth) fbEntry.status = 'Disconnected';
  }

  return Array.from(integrationRegistry.values()).map((entry) => ({
    id: entry.id,
    name: entry.name,
    provider: entry.provider,
    configured: entry.configured,
    status: entry.status,
    lastCheckedAt: entry.lastCheckedAt,
    lastSuccessAt: entry.lastSuccessAt,
    lastFailureAt: entry.lastFailureAt,
    avgLatencyMs: entry.avgLatencyMs,
    errorCount: entry.errorCount,
    rateLimited: entry.rateLimited,
    freshnessLabel: formatFreshnessLabel(entry),
    affectedFeatures: entry.affectedFeatures,
    lastError: entry.lastError,
    recommendedAction: entry.recommendedAction,
  }));
}

async function verifyBearerToken(
  req: Request
): Promise<
  | { status: 'valid'; uid: string; email: string | null; emailVerified: boolean }
  | { status: 'missing' }
  | { status: 'invalid' }
> {
  const authHeader = req.headers.authorization;
  if (!authHeader) return { status: 'missing' };
  if (!authHeader.startsWith('Bearer ')) return { status: 'invalid' };
  const token = authHeader.slice(7).trim();
  if (!token || !adminAuth) return { status: 'invalid' };
  const startedAt = Date.now();
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    recordIntegrationSuccess('firebase-auth-firestore', Date.now() - startedAt);
    return {
      status: 'valid',
      uid: decoded.uid,
      email: decoded.email ?? null,
      emailVerified: Boolean(decoded.email_verified),
    };
  } catch (err) {
    recordIntegrationFailure(
      'firebase-auth-firestore',
      err instanceof Error ? err.message : 'Token verification failed',
      { latencyMs: Date.now() - startedAt }
    );
    return { status: 'invalid' };
  }
}

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function createInteractionText(
  ai: GoogleGenAI,
  params: {
    input: string;
    systemInstruction: string;
    jsonMode?: boolean;
    jsonSchema?: Record<string, unknown>;
    attempts?: number;
  }
): Promise<string> {
  const payload: Record<string, unknown> = {
    model: 'gemini-4-hydrogen',
    input: params.input,
    system_instruction: params.systemInstruction,
    generation_config: {
      thinking_level: 'low',
    },
    store: false,
  };
  if (params.jsonMode || params.jsonSchema) {
    payload.response_format = params.jsonSchema
      ? { type: 'text', mime_type: 'application/json', schema: params.jsonSchema }
      : { type: 'text', mime_type: 'application/json' };
  }

  const maxAttempts = params.attempts ?? 2;
  let lastError: unknown;
  for (let i = 0; i < maxAttempts; i++) {
    const startedAt = Date.now();
    try {
      const interaction = (await ai.interactions.create(
        payload as unknown as Parameters<GoogleGenAI['interactions']['create']>[0]
      )) as unknown as { output_text?: string; outputs?: Array<{ text?: string }> };
      recordIntegrationSuccess('gemini-interactions', Date.now() - startedAt);
      if (typeof interaction?.output_text === 'string' && interaction.output_text.trim()) {
        return interaction.output_text;
      }
      if (Array.isArray(interaction?.outputs)) {
        const joined = interaction.outputs.map((o) => o?.text || '').join('\n').trim();
        if (joined) return joined;
      }
      return '';
    } catch (err: unknown) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient = msg.includes('503') || msg.includes('UNAVAILABLE') || msg.includes('429');
      recordIntegrationFailure('gemini-interactions', msg, {
        rateLimited: msg.includes('429'),
        latencyMs: Date.now() - startedAt,
      });
      if (!isTransient || i === maxAttempts - 1) throw err;
      await new Promise((resolve) => setTimeout(resolve, 900 * (i + 1)));
    }
  }
  throw lastError;
}

function sanitizeHttpUrl(raw?: string | null): string | null {
  if (!raw || typeof raw !== 'string') return null;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function normalizeName(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 10) / 10;
}

interface OsmTagSpec {
  keyword: string;
  overpassClauses: string[];
  indirectClauses: string[];
  photonTags: Array<{ q: string; tag: string; type: 'direct' | 'indirect' }>;
}

function mapCategoryToOsmSpec(category: string, products?: string): OsmTagSpec {
  const c = category.toLowerCase();
  if (c.includes('clothing') || c.includes('fashion')) {
    return {
      keyword: products && products.trim().length > 3 ? `${products.trim()} clothing store` : 'clothing store boutique',
      overpassClauses: ['["shop"~"clothes|fashion|boutique|tailor|shoes"]["name"]'],
      indirectClauses: ['["shop"~"mall|department_store"]["name"]'],
      photonTags: [
        { q: 'clothes', tag: 'shop:clothes', type: 'direct' },
        { q: 'boutique', tag: 'shop:boutique', type: 'direct' },
        { q: 'mall', tag: 'shop:mall', type: 'indirect' },
      ],
    };
  }
  if (c.includes('restaurant') || c.includes('cafe')) {
    return {
      keyword: 'restaurant cafe',
      overpassClauses: ['["amenity"~"restaurant|cafe|fast_food|bakery|ice_cream"]["name"]'],
      indirectClauses: ['["amenity"~"food_court"]["name"]', '["shop"~"mall|supermarket"]["name"]'],
      photonTags: [
        { q: 'restaurant', tag: 'amenity:restaurant', type: 'direct' },
        { q: 'cafe', tag: 'amenity:cafe', type: 'direct' },
        { q: 'mall', tag: 'shop:mall', type: 'indirect' },
      ],
    };
  }
  if (c.includes('grocery') || c.includes('retail')) {
    return {
      keyword: 'supermarket grocery store',
      overpassClauses: ['["shop"~"supermarket|convenience|greengrocer|general"]["name"]'],
      indirectClauses: ['["shop"~"mall|department_store|wholesale"]["name"]'],
      photonTags: [
        { q: 'supermarket', tag: 'shop:supermarket', type: 'direct' },
        { q: 'convenience', tag: 'shop:convenience', type: 'direct' },
        { q: 'mall', tag: 'shop:mall', type: 'indirect' },
      ],
    };
  }
  if (c.includes('electronics')) {
    return {
      keyword: 'electronics mobile computer store',
      overpassClauses: ['["shop"~"electronics|mobile_phone|computer|appliance"]["name"]'],
      indirectClauses: ['["shop"~"mall|department_store"]["name"]'],
      photonTags: [
        { q: 'electronics', tag: 'shop:electronics', type: 'direct' },
        { q: 'mobile', tag: 'shop:mobile_phone', type: 'direct' },
        { q: 'mall', tag: 'shop:mall', type: 'indirect' },
      ],
    };
  }
  if (c.includes('beauty')) {
    return {
      keyword: 'beauty salon cosmetics',
      overpassClauses: ['["shop"~"beauty|hairdresser|cosmetics|perfumery"]["name"]'],
      indirectClauses: ['["shop"~"chemist|mall|department_store"]["name"]'],
      photonTags: [
        { q: 'beauty', tag: 'shop:beauty', type: 'direct' },
        { q: 'hairdresser', tag: 'shop:hairdresser', type: 'direct' },
        { q: 'mall', tag: 'shop:mall', type: 'indirect' },
      ],
    };
  }
  if (c.includes('education')) {
    return {
      keyword: 'coaching institute academy training',
      overpassClauses: ['["amenity"~"school|college|training|language_school|music_school|university"]["name"]'],
      indirectClauses: ['["amenity"~"library"]["name"]'],
      photonTags: [
        { q: 'college', tag: 'amenity:college', type: 'direct' },
        { q: 'school', tag: 'amenity:school', type: 'direct' },
      ],
    };
  }
  if (c.includes('professional')) {
    return {
      keyword: 'consulting agency office',
      overpassClauses: ['["office"~"company|accountant|lawyer|consulting|financial|tax_advisor|estate_agent|it"]["name"]'],
      indirectClauses: ['["office"~"coworking"]["name"]', '["amenity"~"bank"]["name"]'],
      photonTags: [
        { q: 'office', tag: 'office:company', type: 'direct' },
      ],
    };
  }
  return {
    keyword: products && products.trim().length > 3 ? products.trim().slice(0, 60) : 'local business store',
    overpassClauses: ['["shop"]["name"]', '["amenity"~"restaurant|cafe|pharmacy|clinic"]["name"]'],
    indirectClauses: ['["shop"~"mall|department_store"]["name"]'],
    photonTags: [
      { q: 'store', tag: 'shop:supermarket', type: 'direct' },
      { q: 'mall', tag: 'shop:mall', type: 'indirect' },
    ],
  };
}

function computeAnalyticalRelevance(params: {
  competitorType: 'direct' | 'indirect';
  distanceKm: number | null;
  hasPublicOfferings: boolean;
  hasPublicPresence: boolean;
  priceMatch: boolean;
}): { score: number; breakdown: string } {
  const productSimilarity = params.competitorType === 'direct' ? 32 : 20;
  const proximity =
    params.distanceKm === null
      ? params.competitorType === 'direct'
        ? 16
        : 10
      : params.distanceKm <= 2
        ? 25
        : params.distanceKm <= 5
          ? 20
          : params.distanceKm <= 12
            ? 14
            : 8;
  const customerOverlap = params.priceMatch ? 18 : 13;
  const evidenceClarity = (params.hasPublicOfferings ? 10 : 5) + (params.hasPublicPresence ? 10 : 4);
  const score = Math.min(98, productSimilarity + proximity + customerOverlap + evidenceClarity);
  return {
    score,
    breakdown: `Product similarity (${productSimilarity}/35) · Proximity (${proximity}/25) · Customer overlap (${customerOverlap}/20) · Evidence clarity (${evidenceClarity}/20)`,
  };
}

async function fetchNominatimGeocode(
  location: string
): Promise<{ lat: number; lon: number; displayName: string } | null> {
  const queries = [location];
  if (location.includes(',')) {
    const parts = location.split(',').map((s) => s.trim()).filter(Boolean);
    if (parts.length > 1) queries.push(parts.slice(-2).join(', '));
  }

  for (const q of queries) {
    const startedAt = Date.now();
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(q)}&format=json&limit=1`;
      const resp = await fetch(url, {
        signal: controller.signal,
        headers: {
          'User-Agent': 'LocalBizAI/4.5 (https://localbiz.ai)',
          Accept: 'application/json',
        },
      });
      clearTimeout(timer);
      if (!resp.ok) {
        recordIntegrationFailure('osm-nominatim', `HTTP ${resp.status}`, {
          rateLimited: resp.status === 429,
          latencyMs: Date.now() - startedAt,
        });
        continue;
      }
      const data = (await resp.json()) as Array<{ lat: string; lon: string; display_name: string }>;
      recordIntegrationSuccess('osm-nominatim', Date.now() - startedAt);
      if (!Array.isArray(data) || data.length === 0) continue;
      const lat = Number(data[0].lat);
      const lon = Number(data[0].lon);
      if (Number.isFinite(lat) && Number.isFinite(lon)) {
        return { lat, lon, displayName: data[0].display_name };
      }
    } catch (err) {
      recordIntegrationFailure(
        'osm-nominatim',
        err instanceof Error ? err.message : 'Nominatim lookup timed out',
        { latencyMs: Date.now() - startedAt }
      );
    }
  }
  return null;
}

interface VerifiedLocalPlace {
  name: string;
  competitorType: 'direct' | 'indirect';
  location: string;
  distanceKm: number | null;
  category: string;
  websiteUrl: string | null;
  openingHours: string | null;
  phone: string | null;
  brand: string | null;
  sourceUrl: string;
  sourceName: string;
}

async function fetchOverpassPlaces(
  center: { lat: number; lon: number },
  locationLabel: string,
  spec: OsmTagSpec
): Promise<VerifiedLocalPlace[]> {
  const directBlock = spec.overpassClauses
    .map((c) => `node${c}(around:4500,${center.lat},${center.lon});way${c}(around:4500,${center.lat},${center.lon});`)
    .join('');
  const indirectBlock = spec.indirectClauses
    .map((c) => `node${c}(around:6500,${center.lat},${center.lon});way${c}(around:6500,${center.lat},${center.lon});`)
    .join('');

  const query = `[out:json][timeout:10];(${directBlock}${indirectBlock});out center 25;`;
  const endpoints = [
    'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
    'https://overpass-api.de/api/interpreter',
  ];

  for (const endpoint of endpoints) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 7500);
      const resp = await fetch(`${endpoint}?data=${encodeURIComponent(query)}`, {
        signal: controller.signal,
        headers: {
          'User-Agent': 'LocalBizAI/4.5 (https://localbiz.ai)',
          Accept: 'application/json',
        },
      });
      clearTimeout(timer);
      if (!resp.ok) continue;
      const text = await resp.text();
      if (!text.trim().startsWith('{')) continue;
      const data = JSON.parse(text) as {
        elements?: Array<{
          type: string;
          id: number;
          lat?: number;
          lon?: number;
          center?: { lat: number; lon: number };
          tags?: Record<string, string>;
        }>;
      };
      const elements = Array.isArray(data.elements) ? data.elements : [];
      if (elements.length === 0) continue;

      return elements
        .filter((el) => Boolean(el.tags?.name && el.tags.name.trim().length > 1))
        .map((el) => {
          const tags = el.tags || {};
          const lat = el.lat ?? el.center?.lat;
          const lon = el.lon ?? el.center?.lon;
          const distanceKm =
            typeof lat === 'number' && typeof lon === 'number'
              ? haversineKm(center.lat, center.lon, lat, lon)
              : null;
          const rawCategory =
            tags.shop || tags.amenity || tags.office || 'local business';
          const isIndirect =
            ['mall', 'department_store', 'food_court', 'wholesale', 'library', 'coworking', 'bank'].includes(
              rawCategory
            ) ||
            (tags.shop === 'supermarket' && !spec.overpassClauses.some((c) => c.includes('supermarket')));
          const streetParts = [tags['addr:housenumber'], tags['addr:street'], tags['addr:suburb'], tags['addr:city']]
            .filter(Boolean)
            .join(', ');
          return {
            name: tags.name!.trim(),
            competitorType: isIndirect ? 'indirect' : 'direct',
            location: streetParts || locationLabel,
            distanceKm,
            category: rawCategory.replace(/_/g, ' '),
            websiteUrl: sanitizeHttpUrl(tags.website || tags['contact:website'] || tags.url),
            openingHours: tags.opening_hours || null,
            phone: tags.phone || tags['contact:phone'] || null,
            brand: tags.brand || null,
            sourceUrl: `https://www.openstreetmap.org/${el.type}/${el.id}`,
            sourceName: 'OpenStreetMap Overpass Directory',
          };
        });
    } catch {
      // try next Overpass endpoint
    }
  }
  return [];
}

async function fetchPhotonPlaces(
  center: { lat: number; lon: number },
  locationLabel: string,
  spec: OsmTagSpec
): Promise<VerifiedLocalPlace[]> {
  const bbox = [center.lon - 0.07, center.lat - 0.07, center.lon + 0.07, center.lat + 0.07].join(',');
  const results: VerifiedLocalPlace[] = [];

  await Promise.all(
    spec.photonTags.slice(0, 3).map(async (item) => {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 5000);
        const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(item.q)}&lat=${center.lat}&lon=${center.lon}&bbox=${bbox}&osm_tag=${encodeURIComponent(item.tag)}&limit=6`;
        const resp = await fetch(url, {
          signal: controller.signal,
          headers: { 'User-Agent': 'LocalBizAI/4.5 (https://localbiz.ai)' },
        });
        clearTimeout(timer);
        if (!resp.ok) return;
        const json = (await resp.json()) as {
          features?: Array<{
            geometry?: { coordinates?: [number, number] };
            properties?: {
              osm_type?: string;
              osm_id?: number;
              name?: string;
              osm_value?: string;
              street?: string;
              district?: string;
              city?: string;
            };
          }>;
        };
        for (const f of json.features || []) {
          const name = f.properties?.name?.trim();
          if (!name || name.length < 2) continue;
          const coords = f.geometry?.coordinates;
          const distanceKm =
            coords && coords.length === 2
              ? haversineKm(center.lat, center.lon, coords[1], coords[0])
              : null;
          const osmTypeWord =
            f.properties?.osm_type === 'W'
              ? 'way'
              : f.properties?.osm_type === 'R'
                ? 'relation'
                : 'node';
          const sourceUrl = f.properties?.osm_id
            ? `https://www.openstreetmap.org/${osmTypeWord}/${f.properties.osm_id}`
            : `https://www.openstreetmap.org/#map=15/${center.lat}/${center.lon}`;
          const addr = [f.properties?.street, f.properties?.district, f.properties?.city]
            .filter(Boolean)
            .join(', ');
          results.push({
            name,
            competitorType: item.type,
            location: addr || locationLabel,
            distanceKm,
            category: (f.properties?.osm_value || item.tag.split(':')[1] || 'local business').replace(/_/g, ' '),
            websiteUrl: null,
            openingHours: null,
            phone: null,
            brand: null,
            sourceUrl,
            sourceName: 'OpenStreetMap Photon Geo-Search',
          });
        }
      } catch {
        // ignore single tag error
      }
    })
  );

  return results;
}

function extractJsonObject(rawText: string): Record<string, unknown> | null {
  try {
    return JSON.parse(rawText) as Record<string, unknown>;
  } catch {
    const fenced = rawText.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenced && fenced[1]) {
      try {
        return JSON.parse(fenced[1].trim()) as Record<string, unknown>;
      } catch {
        // continue
      }
    }
    const firstBrace = rawText.indexOf('{');
    const lastBrace = rawText.lastIndexOf('}');
    if (firstBrace >= 0 && lastBrace > firstBrace) {
      try {
        return JSON.parse(rawText.slice(firstBrace, lastBrace + 1)) as Record<string, unknown>;
      } catch {
        return null;
      }
    }
    return null;
  }
}

async function synthesizeVerifiedCompetitorInsights(params: {
  ai: GoogleGenAI;
  businessName: string;
  category: string;
  location: string;
  productsOrServices: string;
  targetSegment: string;
  verifiedPlaces: VerifiedLocalPlace[];
}) {
  if (params.verifiedPlaces.length === 0) return null;
  try {
    const compactPlaces = params.verifiedPlaces.slice(0, 9).map((p) => ({
      name: p.name,
      competitorType: p.competitorType,
      category: p.category,
      location: p.location,
      distanceKm: p.distanceKm,
      hasWebsite: Boolean(p.websiteUrl),
      openingHours: p.openingHours,
      brand: p.brand,
    }));

    const prompt = `You are a senior local retail & small business consultant analyzing ONLY verified public directory records near ${params.location}.

OWNER BUSINESS PROFILE:
- Name: ${params.businessName || 'Unspecified'}
- Category: ${params.category}
- Main Offerings: ${params.productsOrServices || params.category}
- Target Segment: ${params.targetSegment || 'General local customers'}

VERIFIED NEARBY COMPETITORS FROM OPENSTREETMAP (DO NOT ADD ANY NEW BUSINESS NAMES OR INVENT RATINGS/REVENUES):
${JSON.stringify(compactPlaces, null, 2)}

Return ONLY a valid JSON object:
{
  "marketOverview": "2 crisp consultant sentences summarizing the real competitive pressure between standalone local peers and nearby malls/chains shown above.",
  "underservedNeeds": ["2 to 3 realistic underserved customer gaps in this neighborhood based on the mix of stores above"],
  "annotations": [
    {
      "name": "Exact name from VERIFIED NEARBY COMPETITORS",
      "apparentPositioning": "1-sentence positioning note grounded strictly in its category/brand/store format",
      "strengths": ["1-2 realistic operational strengths based on proximity, brand recognition, mall footfall, or listed hours"],
      "weaknessesOrGaps": ["1-2 realistic competitive gaps (e.g. generic assortment, missing website listing, mall price premium, limited specialization)"],
      "whyRelevant": "1-sentence explanation of why customers comparing ${params.productsOrServices || params.category} consider this competitor"
    }
  ]
}`;

    const text = await createInteractionText(params.ai, {
      systemInstruction:
        'You are a senior local retail & small business consultant analyzing ONLY verified public directory records. Never invent business names, star ratings, or private revenues. Return strict valid JSON.',
      input: prompt,
      jsonMode: true,
    });
    return extractJsonObject(text);
  } catch (err) {
    console.error('Gemini synthesis warning:', err instanceof Error ? err.message : err);
    return null;
  }
}

async function runGroundedCompetitorResearch(params: {
  businessName: string;
  category: string;
  location: string;
  productsOrServices: string;
  targetSegment: string;
}) {
  const ai = getAiClient();
  const center = await fetchNominatimGeocode(params.location);
  const spec = mapCategoryToOsmSpec(params.category, params.productsOrServices);
  const researchedAt = new Date().toISOString();

  let verifiedPlaces: VerifiedLocalPlace[] = [];
  if (center) {
    const [overpassRes, photonRes] = await Promise.all([
      fetchOverpassPlaces(center, params.location, spec),
      fetchPhotonPlaces(center, params.location, spec),
    ]);
    verifiedPlaces = [...overpassRes, ...photonRes];
  }

  // Deduplicate verified places while prioritizing richer metadata & closer distance
  const ownerNorm = normalizeName(params.businessName || '');
  const dedupedRaw = new Map<string, VerifiedLocalPlace>();
  for (const place of verifiedPlaces) {
    const norm = normalizeName(place.name);
    if (!norm || (ownerNorm && norm === ownerNorm)) continue;
    const existing = dedupedRaw.get(norm);
    if (!existing) {
      dedupedRaw.set(norm, place);
    } else {
      const existingRichness =
        (existing.websiteUrl ? 2 : 0) + (existing.openingHours ? 1 : 0) + (existing.distanceKm !== null ? 1 : 0);
      const candidateRichness =
        (place.websiteUrl ? 2 : 0) + (place.openingHours ? 1 : 0) + (place.distanceKm !== null ? 1 : 0);
      if (candidateRichness > existingRichness) {
        dedupedRaw.set(norm, place);
      }
    }
  }

  const directSorted = Array.from(dedupedRaw.values())
    .filter((p) => p.competitorType === 'direct')
    .sort((a, b) => (a.distanceKm ?? 99) - (b.distanceKm ?? 99))
    .slice(0, 6);
  const indirectSorted = Array.from(dedupedRaw.values())
    .filter((p) => p.competitorType === 'indirect')
    .sort((a, b) => (a.distanceKm ?? 99) - (b.distanceKm ?? 99))
    .slice(0, 3);
  const selectedPlaces = [...directSorted, ...indirectSorted];

  let marketOverview = '';
  let underservedNeeds: string[] = [];
  const annotationMap = new Map<string, Record<string, unknown>>();

  if (ai && selectedPlaces.length > 0) {
    const synthesis = await synthesizeVerifiedCompetitorInsights({
      ai,
      businessName: params.businessName,
      category: params.category,
      location: params.location,
      productsOrServices: params.productsOrServices,
      targetSegment: params.targetSegment,
      verifiedPlaces: selectedPlaces,
    });
    if (synthesis) {
      if (typeof synthesis.marketOverview === 'string') {
        marketOverview = synthesis.marketOverview;
      }
      if (Array.isArray(synthesis.underservedNeeds)) {
        underservedNeeds = synthesis.underservedNeeds.filter((x): x is string => typeof x === 'string');
      }
      if (Array.isArray(synthesis.annotations)) {
        for (const a of synthesis.annotations) {
          if (a && typeof a === 'object' && typeof (a as Record<string, unknown>).name === 'string') {
            annotationMap.set(normalizeName(String((a as Record<string, unknown>).name)), a as Record<string, unknown>);
          }
        }
      }
    }
  }

  const sourceReferences: Array<{
    sourceName: string;
    sourceUrl: string;
    dateAccessed: string;
    summary: string;
    confidence: 'High' | 'Medium' | 'Low';
  }> = [];

  const competitors = selectedPlaces.map((place, idx) => {
    const norm = normalizeName(place.name);
    const ann = annotationMap.get(norm);
    const relevance = computeAnalyticalRelevance({
      competitorType: place.competitorType,
      distanceKm: place.distanceKm,
      hasPublicOfferings: Boolean(place.category),
      hasPublicPresence: Boolean(place.websiteUrl || place.openingHours),
      priceMatch: place.competitorType === 'direct',
    });

    const strengths =
      Array.isArray(ann?.strengths) && ann.strengths.length > 0
        ? ann.strengths.map(String)
        : [
            place.distanceKm !== null
              ? `Located ~${place.distanceKm} km from ${params.location}`
              : `Active local presence in ${params.location}`,
            ...(place.openingHours ? [`Published hours: ${place.openingHours}`] : []),
            ...(place.websiteUrl ? ['Public website listed on directory'] : []),
          ];

    const weaknessesOrGaps =
      Array.isArray(ann?.weaknessesOrGaps) && ann.weaknessesOrGaps.length > 0
        ? ann.weaknessesOrGaps.map(String)
        : [
            !place.websiteUrl
              ? 'No public website tagged on OpenStreetMap directory (digital discovery opportunity)'
              : 'Public pricing and customer review ratings are not disclosed in open directory metadata',
          ];

    sourceReferences.push({
      sourceName: `${place.sourceName}: ${place.name}`,
      sourceUrl: place.websiteUrl || place.sourceUrl,
      dateAccessed: researchedAt,
      summary: `Verified ${place.competitorType} ${place.category} record near ${params.location}${place.distanceKm !== null ? ` (${place.distanceKm} km)` : ''}.`,
      confidence: 'High',
    });

    return {
      id: `disc-${norm.slice(0, 16)}-${idx + 1}`,
      name: place.name,
      competitorType: place.competitorType,
      location: place.location,
      distanceKm: place.distanceKm,
      category: place.category,
      websiteUrl: place.websiteUrl,
      publicRating: null,
      reviewCount: null,
      openingHours: place.openingHours,
      pricePositioning: 'Not publicly available',
      mainOfferings: `${place.category}${place.brand ? ` (${place.brand})` : ''} listed in OpenStreetMap`,
      apparentPositioning:
        typeof ann?.apparentPositioning === 'string' && ann.apparentPositioning.trim()
          ? ann.apparentPositioning.trim()
          : place.competitorType === 'indirect'
            ? 'Multi-brand retail or mall destination competing for the same shopper trip'
            : `Local ${place.category} storefront operating in ${params.location}`,
      onlineVisibility: place.websiteUrl ? 'Website Listed' : 'Directory Listed Only',
      strengths,
      weaknessesOrGaps,
      positiveReviewThemes: [],
      negativeReviewThemes: [],
      whyRelevant:
        typeof ann?.whyRelevant === 'string' && ann.whyRelevant.trim()
          ? ann.whyRelevant.trim()
          : place.competitorType === 'indirect'
            ? `Indirect alternative capturing local ${params.category.toLowerCase()} footfall near ${params.location}.`
            : `Direct nearby ${place.category} peer serving overlapping buyers in ${params.location}.`,
      relevanceScore: relevance.score,
      relevanceBreakdown: relevance.breakdown,
      confidence: place.websiteUrl || place.openingHours ? 'High' : 'Medium',
      sources: [
        {
          sourceName: place.sourceName,
          sourceUrl: place.sourceUrl,
          dateAccessed: researchedAt,
          supportingInfo: `Public OpenStreetMap record (${place.category})${place.openingHours ? ` · Hours: ${place.openingHours}` : ''}`,
          confidence: 'High',
        },
        ...(place.websiteUrl
          ? [
              {
                sourceName: 'Official Listed Website',
                sourceUrl: place.websiteUrl,
                dateAccessed: researchedAt,
                supportingInfo: `Publicly tagged website for ${place.name}`,
                confidence: 'High',
              },
            ]
          : []),
      ],
      lastResearchedAt: researchedAt,
    };
  });

  competitors.sort((a, b) => b.relevanceScore - a.relevanceScore);

  const connected = competitors.length > 0;
  const fallbackLinks = [
    {
      label: `Search ${params.category} in ${params.location} on Google Maps`,
      url: `https://www.google.com/maps/search/${encodeURIComponent(`${spec.keyword} in ${params.location}`)}`,
    },
    {
      label: `Browse ${params.location} area on OpenStreetMap`,
      url: center
        ? `https://www.openstreetmap.org/#map=14/${center.lat}/${center.lon}`
        : `https://www.openstreetmap.org/search?query=${encodeURIComponent(params.location)}`,
    },
    {
      label: `Search local business listings on Google`,
      url: `https://www.google.com/search?q=${encodeURIComponent(`${spec.keyword} near ${params.location} reviews`)}`,
    },
  ];

  const researchLimitations = [
    'Private financial metrics (competitor monthly revenue, profit margins, marketing spend, and true market share) are never publicly disclosed and are never fabricated.',
    'Analytical Relevance Score (0–100) is LocalBiz AI’s deterministic composite of category similarity, proximity, customer overlap, and public evidence depth—not a market-share figure.',
    'Verified local competitors are retrieved live from OpenStreetMap Overpass & Photon directories; public star ratings and review counts are left explicitly unavailable because OpenStreetMap does not store customer review scores.',
  ];

  return {
    connected,
    providerSummary: connected
      ? ai && annotationMap.size > 0
        ? 'OpenStreetMap Live Directory + AI Competitive Synthesis'
        : 'OpenStreetMap Live Public Directory (Overpass & Photon)'
      : 'Not Connected',
    statusMessage: connected
      ? `Discovered ${competitors.length} verified direct and indirect local competitors near ${params.location}.`
      : 'Live competitor discovery is not currently connected. The report below uses the available business information and should not be interpreted as live market research.',
    marketOverview:
      marketOverview ||
      (connected
        ? `Live public directory research around ${params.location} verified ${competitors.filter((c) => c.competitorType === 'direct').length} direct neighborhood peers and ${competitors.filter((c) => c.competitorType === 'indirect').length} indirect shopping/anchor destinations.`
        : ''),
    underservedNeeds:
      underservedNeeds.length > 0
        ? underservedNeeds
        : connected
          ? [
              `Clear online pricing & instant WhatsApp inquiry (many nearby ${params.category.toLowerCase()} listings lack a public website)`,
              `Hyper-local personalization & faster fulfillment compared to generic mall/chain outlets around ${params.location}`,
            ]
          : [],
    researchedAt,
    cached: false,
    locationCenter: center,
    competitors,
    sources: sourceReferences.slice(0, 12),
    fallbackLinks,
    researchLimitations,
  };
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'geolocation=(), camera=(), microphone=()');
    next();
  });
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      authVerifierReady: Boolean(adminAuth),
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      mapsKeyServerConfigured: Boolean(
        process.env.VITE_GOOGLE_MAPS_API_KEY?.trim() || process.env.GOOGLE_MAPS_API_KEY?.trim()
      ),
      openDataProvider: 'Google Maps Places JS + Nominatim Geocode Fallback',
    });
  });

  app.get('/api/integrations/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      checkedAt: new Date().toISOString(),
      integrations: getIntegrationHealthSnapshot(),
    });
  });

  app.post('/api/integrations/check', async (req: Request, res: Response) => {
    if (!checkRateLimit(`intcheck:${getClientIp(req)}`, 15, 5 * 60 * 1000)) {
      res.status(429).json({ ok: false, error: 'Too many diagnostics checks. Please wait briefly.' });
      return;
    }

    // 1. Safe Nominatim lightweight probe
    const nomStart = Date.now();
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 3500);
      const r = await fetch('https://nominatim.openstreetmap.org/status.php?format=json', {
        signal: controller.signal,
        headers: { 'User-Agent': 'LocalBizAI/4.5 (https://localbiz.ai)' },
      });
      clearTimeout(timer);
      if (r.ok) {
        recordIntegrationSuccess('osm-nominatim', Date.now() - nomStart);
      } else {
        recordIntegrationFailure('osm-nominatim', `Status ${r.status}`, {
          rateLimited: r.status === 429,
          latencyMs: Date.now() - nomStart,
        });
      }
    } catch (err) {
      recordIntegrationFailure(
        'osm-nominatim',
        err instanceof Error ? err.message : 'Nominatim probe failed',
        { latencyMs: Date.now() - nomStart }
      );
    }

    // 2. Safe Overpass mirror lightweight status check
    const osmStart = Date.now();
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 3500);
      const r = await fetch('https://overpass-api.de/api/status', {
        signal: controller.signal,
        headers: { 'User-Agent': 'LocalBizAI/4.5 (https://localbiz.ai)' },
      });
      clearTimeout(timer);
      if (r.ok) {
        recordIntegrationSuccess('osm-overpass-photon', Date.now() - osmStart);
      } else {
        recordIntegrationFailure('osm-overpass-photon', `Status ${r.status}`, {
          rateLimited: r.status === 429,
          latencyMs: Date.now() - osmStart,
        });
      }
    } catch (err) {
      recordIntegrationFailure(
        'osm-overpass-photon',
        err instanceof Error ? err.message : 'Overpass probe failed',
        { latencyMs: Date.now() - osmStart }
      );
    }

    // 3. Google Maps key server verification probe (only if key configured)
    const mapsKey =
      process.env.GOOGLE_MAPS_API_KEY?.trim() || process.env.VITE_GOOGLE_MAPS_API_KEY?.trim();
    if (mapsKey) {
      const gStart = Date.now();
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 3500);
        const r = await fetch(
          `https://maps.googleapis.com/maps/api/geocode/json?address=Mumbai&key=${encodeURIComponent(mapsKey)}`,
          { signal: controller.signal }
        );
        clearTimeout(timer);
        if (r.ok) {
          const json = (await r.json()) as { status?: string; error_message?: string };
          if (json.status === 'OK' || json.status === 'ZERO_RESULTS') {
            recordIntegrationSuccess('google-maps-places', Date.now() - gStart);
          } else {
            recordIntegrationFailure(
              'google-maps-places',
              json.error_message || json.status || 'Maps key error',
              { rateLimited: json.status === 'OVER_QUERY_LIMIT', latencyMs: Date.now() - gStart }
            );
          }
        } else {
          recordIntegrationFailure('google-maps-places', `HTTP ${r.status}`, {
            rateLimited: r.status === 429,
            latencyMs: Date.now() - gStart,
          });
        }
      } catch (err) {
        recordIntegrationFailure(
          'google-maps-places',
          err instanceof Error ? err.message : 'Google Maps probe failed',
          { latencyMs: Date.now() - gStart }
        );
      }
    }

    res.json({
      ok: true,
      checkedAt: new Date().toISOString(),
      integrations: getIntegrationHealthSnapshot(),
    });
  });

  app.get('/api/plans', (_req: Request, res: Response) => {
    res.json({ ok: true, plans: SAAS_PLAN_LIST });
  });

  app.get('/api/provenance/sources', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      updatedAt: '2026-12-16',
      sources: [
        {
          id: 'google-maps-places',
          name: 'Google Maps Places API (New) & Geocoding API',
          sourceType: 'Online Directory',
          scope: 'Online-listed business names, coordinates, opening hours, categories, and aggregate public rating summaries',
          cachePolicy: 'Session-scoped verbatim review summaries; non-review metadata cached up to 30 minutes',
          licenseOrTerms: 'Google Maps Platform Terms of Service (no training or bulk scraping; reviews stay session-only)',
        },
        {
          id: 'openstreetmap-odbl',
          name: 'OpenStreetMap Overpass API & Photon Spatial Index',
          sourceType: 'Open Geographic Dataset',
          scope: 'Independent retail landuse polygons, commercial buildings, tagged shops, amenities, and high-activity corridors',
          cachePolicy: 'Server memory cache 15 minutes per rounded lat/lng/radius key',
          licenseOrTerms: 'Open Database License (ODbL) © OpenStreetMap contributors',
        },
        {
          id: 'owner-ledgers',
          name: 'Owner-Entered Financial, KPI & Feedback Ledgers',
          sourceType: 'User-Provided',
          scope: 'Monthly revenue, rent, payroll, marketing budget, itemized CSV entries, and permitted owner customer feedback',
          cachePolicy: 'Private per-owner Firestore document storage with explicit deletion & JSON export',
          licenseOrTerms: 'Owned exclusively by the signed-in business account holder',
        },
        {
          id: 'owner-field-surveys',
          name: 'Owner Field Survey Street Observations',
          sourceType: 'Owner Field Survey',
          scope: 'Physical street storefront counts and confirmed online-listing matches calibrating unlisted peer ranges',
          cachePolicy: 'Validated estimate gated on >= 2 independent street segment surveys',
          licenseOrTerms: 'User-submitted local observations',
        },
        {
          id: 'gemini-interactions',
          name: 'Gemini Interactions API (Server-Side Synthesis)',
          sourceType: 'AI Interpretation',
          scope: 'Diagnostic narratives, competitive differentiation synthesis, reply drafts, and owner Q&A grounded strictly in profile context',
          cachePolicy: 'Stateless calls (store: false); never receives Google Maps verbatim review payloads',
          licenseOrTerms: 'AI-assisted advisory output — labeled separately from verified facts',
        },
      ],
    });
  });

  app.get('/api/entitlements/status', async (req: Request, res: Response) => {
    const authResult = await verifyBearerToken(req);
    if (authResult.status !== 'valid') {
      res.status(401).json({ ok: false, error: 'Authentication required.' });
      return;
    }
    res.json({
      ok: true,
      uid: authResult.uid,
      email: authResult.email,
      isAdmin:
        authResult.emailVerified &&
        authResult.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase(),
    });
  });

  app.post('/api/maps/geocode', async (req: Request, res: Response) => {
    if (!checkRateLimit(`geo:${getClientIp(req)}`, 45, 15 * 60 * 1000)) {
      res.status(429).json({ ok: false, error: 'Too many geocoding requests. Please wait briefly.' });
      return;
    }
    const body = req.body as Record<string, unknown>;
    const address = typeof body?.address === 'string' ? body.address.trim().slice(0, 220) : '';
    if (!address) {
      res.status(400).json({ ok: false, error: 'Address or locality is required.' });
      return;
    }

    const mapsKey =
      process.env.GOOGLE_MAPS_API_KEY?.trim() || process.env.VITE_GOOGLE_MAPS_API_KEY?.trim();
    if (mapsKey) {
      const gStart = Date.now();
      try {
        const gRes = await fetch(
          `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(address)}&key=${encodeURIComponent(mapsKey)}`
        );
        if (gRes.ok) {
          const gData = (await gRes.json()) as {
            status?: string;
            error_message?: string;
            results?: Array<{
              formatted_address?: string;
              geometry?: { location?: { lat: number; lng: number } };
              address_components?: Array<{ long_name: string; types: string[] }>;
            }>;
          };
          const first = gData.results?.[0];
          if (gData.status === 'OK' && first?.geometry?.location) {
            recordIntegrationSuccess('google-maps-places', Date.now() - gStart);
            const sub = first.address_components?.find(
              (c) =>
                c.types.includes('sublocality_level_1') ||
                c.types.includes('sublocality') ||
                c.types.includes('locality')
            )?.long_name;
            res.json({
              ok: true,
              lat: first.geometry.location.lat,
              lng: first.geometry.location.lng,
              formattedAddress: first.formatted_address || address,
              locality: sub || first.formatted_address || address,
              provider: 'google-geocoding',
            });
            return;
          }
          if (gData.status && gData.status !== 'ZERO_RESULTS') {
            recordIntegrationFailure(
              'google-maps-places',
              gData.error_message || gData.status,
              { rateLimited: gData.status === 'OVER_QUERY_LIMIT', latencyMs: Date.now() - gStart }
            );
          }
        }
      } catch (err) {
        recordIntegrationFailure(
          'google-maps-places',
          err instanceof Error ? err.message : 'Google geocode failed',
          { latencyMs: Date.now() - gStart }
        );
      }
    }

    const nom = await fetchNominatimGeocode(address);
    if (nom) {
      res.json({
        ok: true,
        lat: nom.lat,
        lng: nom.lon,
        formattedAddress: nom.displayName,
        locality: address,
        provider: 'nominatim',
      });
      return;
    }

    res.status(404).json({ ok: false, error: 'Location could not be resolved.' });
  });

  app.post('/api/maps/reverse-geocode', async (req: Request, res: Response) => {
    if (!checkRateLimit(`revgeo:${getClientIp(req)}`, 60, 15 * 60 * 1000)) {
      res.status(429).json({ ok: false, error: 'Too many reverse-geocoding requests. Please wait briefly.' });
      return;
    }
    const body = req.body as Record<string, unknown>;
    const lat = Number(body?.lat);
    const lng = Number(body?.lng);
    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      res.status(400).json({ ok: false, error: 'Valid latitude (-90..90) and longitude (-180..180) are required.' });
      return;
    }

    const mapsKey =
      process.env.GOOGLE_MAPS_API_KEY?.trim() || process.env.VITE_GOOGLE_MAPS_API_KEY?.trim();
    if (mapsKey) {
      try {
        const gRes = await fetch(
          `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${encodeURIComponent(mapsKey)}`
        );
        if (gRes.ok) {
          const gData = (await gRes.json()) as {
            status?: string;
            results?: Array<{
              formatted_address?: string;
              address_components?: Array<{ long_name: string; types: string[] }>;
            }>;
          };
          const first = gData.results?.[0];
          if (gData.status === 'OK' && first?.formatted_address) {
            const sub = first.address_components?.find(
              (c) =>
                c.types.includes('sublocality_level_1') ||
                c.types.includes('sublocality') ||
                c.types.includes('locality')
            )?.long_name;
            res.json({
              ok: true,
              formattedAddress: first.formatted_address,
              locality: sub || first.formatted_address,
              provider: 'google-geocoding',
            });
            return;
          }
        }
      } catch {
        // Fallback to Nominatim
      }
    }

    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      const nomRes = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`,
        {
          signal: controller.signal,
          headers: {
            'User-Agent': 'LocalBizAI/4.5 (https://localbiz.ai)',
            Accept: 'application/json',
          },
        }
      );
      clearTimeout(timer);
      if (nomRes.ok) {
        const nom = (await nomRes.json()) as {
          display_name?: string;
          address?: Record<string, string>;
        };
        const localityParts = [
          nom.address?.suburb || nom.address?.neighbourhood || nom.address?.road,
          nom.address?.city || nom.address?.town || nom.address?.state_district,
        ].filter(Boolean);
        res.json({
          ok: true,
          formattedAddress: nom.display_name || `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
          locality:
            localityParts.length > 0
              ? localityParts.join(', ')
              : nom.display_name || `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
          provider: 'nominatim',
        });
        return;
      }
    } catch {
      // Fallback to raw coords below
    }

    res.json({
      ok: true,
      formattedAddress: `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
      locality: `Selected Map Pin (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
      provider: 'coordinates',
    });
  });

  /**
   * Independent Geographic Commercial Activity Scan (OpenStreetMap Overpass API, ODbL).
   * Never uses Google Places counts/ratings to fabricate an independent geographic layer.
   */
  const offlineOsmCache = new Map<string, { expiresAt: number; payload: Record<string, unknown> }>();
  const OFFLINE_CACHE_TTL_MS = 15 * 60 * 1000;
  const ALLOWED_OSM_HOSTS = new Set([
    'overpass-api.de',
    'maps.mail.ru',
    'photon.komoot.io',
  ]);
  const OVERPASS_ENDPOINTS = [
    'https://overpass-api.de/api/interpreter',
    'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
  ];

  app.post('/api/market/offline-intelligence', async (req: Request, res: Response) => {
    if (!checkRateLimit(`offline:${getClientIp(req)}`, 30, 15 * 60 * 1000)) {
      res.status(429).json({
        ok: false,
        error: 'Rate limit reached for geographic market scans. Please wait a few minutes.',
      });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const lat = Number(body?.lat);
    const lng = Number(body?.lng);
    const rawRadius = Number(body?.radiusMeters) || 2000;
    const areaLabel =
      typeof body?.areaLabel === 'string' && body.areaLabel.trim()
        ? body.areaLabel.trim().slice(0, 160)
        : 'Selected Locality';

    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      res.status(400).json({
        ok: false,
        error: 'Valid coordinates (lat -90..90, lng -180..180) are required.',
      });
      return;
    }

    const radiusMeters = Math.max(400, Math.min(5000, Math.round(rawRadius)));
    const cacheKey = `${lat.toFixed(3)}:${lng.toFixed(3)}:${radiusMeters}`;
    const cached = offlineOsmCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      res.json({
        ...cached.payload,
        areaLabel,
        cached: true,
      });
      return;
    }

    // Construct clean 3x3 bounding cells inside radiusMeters
    const radiusKm = radiusMeters / 1000;
    const stepKm = radiusKm * 0.68;
    const halfSpanKm = stepKm * 0.5;
    const cosLat = Math.max(0.2, Math.cos((lat * Math.PI) / 180));
    const degPerKmLat = 1 / 111.32;
    const degPerKmLng = 1 / (111.32 * cosLat);
    const cellLabels = [
      ['NW Corridor', 'North Corridor', 'NE Corridor'],
      ['West Corridor', 'Central Market Core', 'East Corridor'],
      ['SW Corridor', 'South Corridor', 'SE Corridor'],
    ];

    const cells = [];
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        const northOffsetKm = (1 - r) * stepKm;
        const eastOffsetKm = (c - 1) * stepKm;
        const cLat = Number((lat + northOffsetKm * degPerKmLat).toFixed(6));
        const cLng = Number((lng + eastOffsetKm * degPerKmLng).toFixed(6));
        cells.push({
          cellId: `cell-${r}-${c}`,
          row: r,
          col: c,
          label: cellLabels[r][c],
          center: { lat: cLat, lng: cLng },
          bounds: {
            north: Number((cLat + halfSpanKm * degPerKmLat).toFixed(6)),
            south: Number((cLat - halfSpanKm * degPerKmLat).toFixed(6)),
            east: Number((cLng + halfSpanKm * degPerKmLng).toFixed(6)),
            west: Number((cLng - halfSpanKm * degPerKmLng).toFixed(6)),
          },
          radiusKm: Number((halfSpanKm * 1.25).toFixed(2)),
          osmRetailLanduseCount: 0,
          osmShopCount: 0,
          osmAmenityCount: 0,
          osmCommercialBuildingCount: 0,
          osmCommercialRoadCount: 0,
        });
      }
    }

    const scanRadius = Math.min(2500, radiusMeters);
    const overpassQuery = `[out:json][timeout:8];(way["landuse"~"retail|commercial"](around:${scanRadius},${lat},${lng});way["building"~"retail|commercial"](around:${scanRadius},${lat},${lng});node["shop"](around:${scanRadius},${lat},${lng});node["amenity"~"marketplace|restaurant|cafe|fast_food|pharmacy|bank"](around:${scanRadius},${lat},${lng}););out center 250;`;

    interface OsmSignalItem {
      uid: string;
      lat: number;
      lng: number;
      isLanduse: boolean;
      isBuilding: boolean;
      isShop: boolean;
      isAmenity: boolean;
      isRoad: boolean;
    }

    const signalsMap = new Map<string, OsmSignalItem>();
    let providerName = 'OpenStreetMap Overpass API';
    let querySucceeded = false;

    for (const rawUrl of OVERPASS_ENDPOINTS) {
      const osmStart = Date.now();
      try {
        const parsedUrl = new URL(rawUrl);
        if (!ALLOWED_OSM_HOSTS.has(parsedUrl.hostname) || parsedUrl.protocol !== 'https:') {
          continue;
        }
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 5000);
        const resp = await fetch(rawUrl, {
          method: 'POST',
          signal: controller.signal,
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
            'User-Agent': 'LocalBizAI/4.5 (https://localbiz.ai)',
          },
          body: `data=${encodeURIComponent(overpassQuery)}`,
        });
        clearTimeout(timer);
        if (!resp.ok) {
          recordIntegrationFailure('osm-overpass-photon', `Overpass HTTP ${resp.status}`, {
            rateLimited: resp.status === 429,
            latencyMs: Date.now() - osmStart,
          });
          continue;
        }
        const text = await resp.text();
        if (!text.trim().startsWith('{')) continue;
        const json = JSON.parse(text) as {
          elements?: Array<{
            type: string;
            id: number;
            lat?: number;
            lon?: number;
            center?: { lat: number; lon: number };
            tags?: Record<string, string>;
          }>;
        };
        if (Array.isArray(json.elements)) {
          querySucceeded = true;
          recordIntegrationSuccess('osm-overpass-photon', Date.now() - osmStart);
          for (const el of json.elements) {
            const elLat = el.lat ?? el.center?.lat;
            const elLng = el.lon ?? el.center?.lon;
            if (typeof elLat !== 'number' || typeof elLng !== 'number') continue;
            const tags = el.tags || {};
            signalsMap.set(`${el.type}:${el.id}`, {
              uid: `${el.type}:${el.id}`,
              lat: elLat,
              lng: elLng,
              isLanduse: tags.landuse === 'retail' || tags.landuse === 'commercial',
              isBuilding: tags.building === 'retail' || tags.building === 'commercial',
              isShop: Boolean(tags.shop),
              isAmenity: Boolean(tags.amenity),
              isRoad: Boolean(tags.highway),
            });
          }
          break;
        }
      } catch (err) {
        recordIntegrationFailure(
          'osm-overpass-photon',
          err instanceof Error ? err.message : 'Overpass timeout',
          { latencyMs: Date.now() - osmStart }
        );
      }
    }

    // Reliable secondary OpenStreetMap ODbL spatial index (Photon) if Overpass mirrors time out or return 406
    if (!querySucceeded) {
      providerName = 'OpenStreetMap Photon Spatial Index (ODbL)';
      const dLat = (radiusMeters / 1000) * degPerKmLat;
      const dLng = (radiusMeters / 1000) * degPerKmLng;
      const bbox = [
        (lng - dLng).toFixed(5),
        (lat - dLat).toFixed(5),
        (lng + dLng).toFixed(5),
        (lat + dLat).toFixed(5),
      ].join(',');

      const areaTokens = areaLabel
        .split(/[,\s]+/)
        .map((s) => s.trim())
        .filter((s) => s.length >= 3);
      const areaHint = areaTokens[0] || 'market';
      const photonQueries: Array<{ q: string; tag: string }> = [
        { q: areaHint, tag: 'shop' },
        { q: areaHint, tag: 'amenity' },
        { q: 'market', tag: 'shop' },
        { q: 'mall', tag: 'shop' },
        { q: 'sector', tag: 'amenity' },
        { q: 'road', tag: 'highway' },
        { q: areaHint, tag: 'landuse' },
      ];

      let photonSuccesses = 0;
      await Promise.all(
        photonQueries.map(async (pq) => {
          try {
            const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(pq.q)}&lat=${lat}&lon=${lng}&bbox=${bbox}&osm_tag=${encodeURIComponent(pq.tag)}&limit=40`;
            const parsed = new URL(url);
            if (!ALLOWED_OSM_HOSTS.has(parsed.hostname) || parsed.protocol !== 'https:') return;
            const controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), 5000);
            const resp = await fetch(url, {
              signal: controller.signal,
              headers: { 'User-Agent': 'LocalBizAI/4.5 (https://localbiz.ai)' },
            });
            clearTimeout(timer);
            if (!resp.ok) return;
            const data = (await resp.json()) as {
              features?: Array<{
                geometry?: { coordinates?: [number, number] };
                properties?: {
                  osm_type?: string;
                  osm_id?: number;
                  osm_key?: string;
                  osm_value?: string;
                };
              }>;
            };
            if (!Array.isArray(data.features)) return;
            photonSuccesses += 1;
            for (const f of data.features) {
              const coords = f.geometry?.coordinates;
              const props = f.properties;
              if (!coords || coords.length < 2 || !props?.osm_id) continue;
              const [fLng, fLat] = coords;
              if (haversineKm(lat, lng, fLat, fLng) > radiusKm * 1.15) continue;
              const uid = `${props.osm_type || 'N'}:${props.osm_id}`;
              const key = props.osm_key || pq.tag;
              const val = props.osm_value || '';
              signalsMap.set(uid, {
                uid,
                lat: fLat,
                lng: fLng,
                isLanduse: key === 'landuse' && (val === 'retail' || val === 'commercial' || val === 'marketplace'),
                isBuilding: key === 'building' && (val === 'retail' || val === 'commercial'),
                isShop: key === 'shop',
                isAmenity:
                  key === 'amenity' &&
                  ['marketplace', 'restaurant', 'cafe', 'fast_food', 'pharmacy', 'bank', 'clinic', 'fuel', 'cinema'].includes(val),
                isRoad: key === 'highway' && !val.includes('bus_stop'),
              });
            }
          } catch {
            // ignore individual query failure
          }
        })
      );

      if (photonSuccesses > 0) {
        querySucceeded = true;
      }
    }

    let totalRetailPolygons = 0;
    let totalShopsAndAmenities = 0;
    let totalCommercialRoads = 0;
    let totalFeaturesObserved = 0;

    if (querySucceeded) {
      for (const sig of signalsMap.values()) {
        if (!sig.isLanduse && !sig.isBuilding && !sig.isShop && !sig.isAmenity && !sig.isRoad) {
          continue;
        }
        totalFeaturesObserved += 1;
        if (sig.isLanduse) totalRetailPolygons += 1;
        if (sig.isShop || sig.isAmenity) totalShopsAndAmenities += 1;
        if (sig.isRoad) totalCommercialRoads += 1;

        let targetCell = cells.find(
          (c) =>
            sig.lat >= c.bounds.south &&
            sig.lat <= c.bounds.north &&
            sig.lng >= c.bounds.west &&
            sig.lng <= c.bounds.east
        );

        if (!targetCell) {
          let bestDist = Infinity;
          for (const c of cells) {
            const d = haversineKm(c.center.lat, c.center.lng, sig.lat, sig.lng);
            if (d < bestDist && d <= c.radiusKm * 1.4) {
              bestDist = d;
              targetCell = c;
            }
          }
        }

        if (targetCell) {
          if (sig.isLanduse) targetCell.osmRetailLanduseCount += 1;
          if (sig.isBuilding) targetCell.osmCommercialBuildingCount += 1;
          if (sig.isShop) targetCell.osmShopCount += 1;
          if (sig.isAmenity) targetCell.osmAmenityCount += 1;
          if (sig.isRoad) targetCell.osmCommercialRoadCount += 1;
        }
      }
    }

    const providerStatus = !querySucceeded
      ? 'unavailable'
      : totalFeaturesObserved < 4
        ? 'limited_coverage'
        : 'live';

    const statusNote = !querySucceeded
      ? 'OpenStreetMap endpoints did not respond in time; coverage marked as Limited Data Coverage with zero fabricated metrics.'
      : totalFeaturesObserved < 4
        ? `${providerName} returned ${totalFeaturesObserved} commercial features within ${(radiusMeters / 1000).toFixed(1)} km. Coverage is currently sparse.`
        : `Observed ${totalFeaturesObserved} independent geographic features via ${providerName} (${totalShopsAndAmenities} mapped shops/amenities, ${totalRetailPolygons} retail/commercial zones, ${totalCommercialRoads} corridor roads) under OpenStreetMap ODbL.`;

    const payload = {
      ok: true,
      providerStatus,
      statusNote,
      collectedAt: new Date().toISOString(),
      areaLabel,
      center: { lat, lng },
      radiusMeters,
      totalFeaturesObserved,
      totalShopsAndAmenities,
      totalRetailPolygons,
      totalCommercialRoads,
      cells,
    };

    if (querySucceeded) {
      if (offlineOsmCache.size > 200) offlineOsmCache.clear();
      offlineOsmCache.set(cacheKey, {
        expiresAt: Date.now() + OFFLINE_CACHE_TTL_MS,
        payload,
      });
    }

    res.json(payload);
  });

  /**
   * Strategic competitive annotation over strictly non-review public metadata
   * (NEVER accepts or sends Google Maps review text or review summaries to LLMs).
   */
  app.post('/api/research/synthesize', async (req: Request, res: Response) => {
    const clientIp =
      (req.headers['x-forwarded-for'] as string | undefined)?.split(',')[0]?.trim() ||
      req.socket?.remoteAddress ||
      'unknown';
    if (!checkRateLimit(`synth-ip:${clientIp}`, 30, 15 * 60 * 1000)) {
      res.status(429).json({ ok: false, error: 'Rate limit reached. Please pause briefly.' });
      return;
    }
    const body = req.body as Record<string, unknown>;
    const businessName =
      typeof body?.businessName === 'string' ? body.businessName.trim().slice(0, 120) : '';
    const category =
      typeof body?.category === 'string' ? body.category.trim().slice(0, 120) : 'Local Business';
    const areaLabel =
      typeof body?.areaLabel === 'string' ? body.areaLabel.trim().slice(0, 160) : 'selected area';
    const radiusKm = Number(body?.radiusKm) || 2;
    const productsOrServices =
      typeof body?.productsOrServices === 'string'
        ? body.productsOrServices.trim().slice(0, 160)
        : category;
    const targetSegment =
      typeof body?.targetSegment === 'string'
        ? body.targetSegment.trim().slice(0, 120)
        : 'Local customers';
    const searchKeywords =
      typeof body?.searchKeywords === 'string' ? body.searchKeywords.trim().slice(0, 140) : '';

    const rawPlaces = Array.isArray(body?.places) ? body.places.slice(0, 14) : [];
    // Whitelist only non-review public metadata
    const cleanPlaces = rawPlaces.map((raw) => {
      const p = (raw || {}) as Record<string, unknown>;
      return {
        name: String(p.name || 'Local Business').slice(0, 100),
        competitorType:
          p.competitorType === 'indirect' || p.competitorType === 'related'
            ? p.competitorType
            : 'direct',
        category: String(p.category || category).slice(0, 80),
        location: String(p.location || areaLabel).slice(0, 140),
        distanceKm: typeof p.distanceKm === 'number' ? p.distanceKm : null,
        publicRating: typeof p.publicRating === 'number' ? p.publicRating : null,
        reviewCount: typeof p.reviewCount === 'number' ? p.reviewCount : null,
        pricePositioning: String(p.pricePositioning || 'Not publicly available').slice(0, 50),
        hasWebsite: Boolean(p.hasWebsite),
        openingHours: typeof p.openingHours === 'string' ? p.openingHours.slice(0, 80) : null,
      };
    });

    if (cleanPlaces.length === 0) {
      res.json({ marketOverview: '', underservedNeeds: [], annotations: [] });
      return;
    }

    const directCount = cleanPlaces.filter((p) => p.competitorType === 'direct').length;
    const indirectCount = cleanPlaces.filter((p) => p.competitorType === 'indirect').length;
    const relatedCount = cleanPlaces.filter((p) => p.competitorType === 'related').length;
    const noWebsiteCount = cleanPlaces.filter((p) => !p.hasWebsite).length;

    const deterministicFallback = {
      marketOverview: `Within ${radiusKm} km of ${areaLabel}, ${cleanPlaces.length} relevant businesses operate across ${directCount} direct peers, ${indirectCount} indirect alternatives, and ${relatedCount} related operators. ${noWebsiteCount > 0 ? `${noWebsiteCount} of these peers do not list a dedicated website, creating a clear digital visibility edge.` : 'Most discovered peers already maintain active digital footprints, making niche specialization and service quality critical.'}`,
      underservedNeeds: [
        `Clear online catalog, transparent pricing & quick WhatsApp inquiry near ${areaLabel} (${noWebsiteCount} nearby peers lack a listed website)`,
        `Personalized curation and repeat-customer benefits tailored to ${targetSegment} within ${radiusKm} km`,
      ],
      annotations: cleanPlaces.map((p) => {
        const evidenceStr = `${p.category}${p.distanceKm !== null ? ` · ${p.distanceKm} km away` : ''}${p.publicRating !== null ? ` · ${p.publicRating}★ (${p.reviewCount ?? 0} ratings)` : ''}${p.hasWebsite ? ' · Website listed' : ' · No website listed'}`;
        return {
          name: p.name,
          apparentPositioning:
            p.competitorType === 'indirect'
              ? `Indirect ${p.category.toLowerCase()} destination capturing broad local traffic near ${areaLabel}.`
              : p.competitorType === 'related'
                ? `Related ${p.category.toLowerCase()} operator addressing adjacent customer trips.`
                : `Direct ${p.category.toLowerCase()} competitor serving ${areaLabel}.`,
          strengths: [
            p.distanceKm !== null
              ? `Convenient ${p.distanceKm} km proximity to ${areaLabel}`
              : `Established footprint inside ${areaLabel}`,
            ...(p.publicRating !== null && p.reviewCount !== null
              ? [`Public rating of ${p.publicRating}★ across ${p.reviewCount} user ratings`]
              : []),
            ...(p.hasWebsite ? ['Public website linked for online pre-visit discovery'] : []),
          ],
          weaknessesOrGaps: [
            ...(!p.hasWebsite
              ? ['No website URI listed on Google Maps (gap in online product discovery)']
              : []),
            ...(p.publicRating !== null && p.publicRating < 4.1
              ? [`Rating of ${p.publicRating}★ leaves room to win on consistent service speed`]
              : ['Broad product/service positioning leaves niche curation open']),
          ],
          whyRelevant: `Overlaps with shoppers seeking ${productsOrServices} within ${radiusKm} km of ${areaLabel}.`,
          competitiveActionPlan: {
            whatTheyDoWell:
              p.publicRating !== null
                ? `Maintains ${p.publicRating}★ public visibility (${p.reviewCount ?? 0} reviews) near ${areaLabel}.`
                : `Visible local presence within ${p.distanceKm ?? radiusKm} km.`,
            publicEvidence: evidenceStr,
            differentiationOpportunity: !p.hasWebsite
              ? 'Publish clear catalog photos, starting prices, and WhatsApp order link on Google Business Profile.'
              : 'Differentiate through faster response time, curated local bundles, and proactive 2nd-visit follow-up.',
            action: !p.hasWebsite
              ? `Complete your Google Business Profile catalog and local search keywords targeting ${areaLabel}.`
              : `Launch a signature bundle and loyalty offer aimed at ${targetSegment} to win repeat visits.`,
            estimatedCostInr: !p.hasWebsite ? '₹500 – ₹1,500' : '₹1,500 – ₹3,500',
            timeline: '14–30 days',
            kpi: 'Google Maps profile actions (calls/directions) & repeat visits',
          },
        };
      }),
    };

    const authResult = await verifyBearerToken(req);
    if (authResult.status === 'invalid') {
      res.status(401).json({ ok: false, error: 'Invalid authentication token.' });
      return;
    }

    const ai = getAiClient();
    if (!ai || authResult.status !== 'valid') {
      res.json(deterministicFallback);
      return;
    }

    if (!checkRateLimit(`synth:${authResult.uid}`, 20, 15 * 60 * 1000)) {
      res.json(deterministicFallback);
      return;
    }

    try {
      const prompt = `You are a senior local retail & small business strategy consultant analyzing ONLY public directory metadata (NO review text is provided or permitted).

OWNER BUSINESS:
- Name: ${businessName || 'Owner Business'}
- Category: ${category}
- Area & Radius: ${areaLabel} (${radiusKm} km radius)
- Main Offerings: ${productsOrServices}
- Search Keywords: ${searchKeywords || productsOrServices}
- Target Customer Segment: ${targetSegment}

DISCOVERED LOCAL BUSINESSES (PUBLIC METADATA ONLY — DO NOT INVENT REVENUES, PROFITS, OR AD SPEND):
${JSON.stringify(cleanPlaces, null, 2)}

Return ONLY valid JSON matching:
{
  "marketOverview": "2-3 crisp sentences summarizing competition across direct, indirect, and related businesses within ${radiusKm} km of ${areaLabel}.",
  "underservedNeeds": ["2 to 3 realistic local market gaps grounded in the metadata above"],
  "annotations": [
    {
      "name": "Exact name from DISCOVERED LOCAL BUSINESSES",
      "apparentPositioning": "1 concise sentence grounded strictly in category, price tier, rating/review count, and website presence",
      "strengths": ["1-2 evidence-backed strengths strictly from distance, rating/review count, website, or opening hours"],
      "weaknessesOrGaps": ["1-2 realistic potential gaps (e.g. missing website, lower review count, generic positioning)"],
      "whyRelevant": "1-sentence explanation of customer overlap for ${productsOrServices}",
      "competitiveActionPlan": {
        "whatTheyDoWell": "1 short phrase grounded in evidence",
        "publicEvidence": "Exact category/distance/rating/website evidence",
        "differentiationOpportunity": "Ethical competitive angle (never fake reviews or harassment)",
        "action": "Concrete step for owner",
        "estimatedCostInr": "e.g. ₹1,000 – ₹3,000",
        "timeline": "e.g. 14–30 days",
        "kpi": "Measurable outcome KPI"
      }
    }
  ]
}`;

      const text = await createInteractionText(ai, {
        systemInstruction:
          'You are a senior local retail & small business strategy consultant analyzing ONLY verified public directory metadata. Never invent private revenues, profits, ad spend, or fake reviews. Return valid JSON.',
        input: prompt,
        jsonMode: true,
      });

      const parsed = extractJsonObject(text);
      if (parsed && Array.isArray(parsed.annotations)) {
        res.json(parsed);
        return;
      }
      res.json(deterministicFallback);
    } catch {
      res.json(deterministicFallback);
    }
  });

  /**
   * Independent / Owner-Supplied Customer Feedback Analyzer
   * Analyzes ONLY owner-entered surveys, testimonials, or permitted notes (never Google Maps reviews).
   */
  app.post('/api/review/independent-analysis', async (req: Request, res: Response) => {
    const authResult = await verifyBearerToken(req);
    if (authResult.status !== 'valid') {
      res.status(401).json({ ok: false, error: 'Sign in required to run feedback synthesis.' });
      return;
    }
    if (!checkRateLimit(`review:${authResult.uid}`, 20, 15 * 60 * 1000)) {
      res.status(429).json({ ok: false, error: 'Rate limit reached. Please wait a few minutes.' });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const businessName =
      typeof body?.businessName === 'string' ? body.businessName.trim().slice(0, 120) : 'Your Business';
    const category =
      typeof body?.category === 'string' ? body.category.trim().slice(0, 100) : 'Local Business';
    const sourceLabel =
      typeof body?.sourceLabel === 'string' && body.sourceLabel.trim()
        ? body.sourceLabel.trim().slice(0, 80)
        : 'Owner Survey / Permitted Customer Notes';
    const feedbackText =
      typeof body?.feedbackText === 'string' ? body.feedbackText.trim().slice(0, 6000) : '';

    if (feedbackText.length < 15) {
      res.status(400).json({
        ok: false,
        error: 'Please enter at least a few lines of customer feedback or survey notes to analyze.',
      });
      return;
    }

    const lines = feedbackText
      .split(/\n+/)
      .map((l) => l.trim())
      .filter((l) => l.length > 3);

    const deterministicThemes = () => {
      const lower = feedbackText.toLowerCase();
      const posChecks: Array<[RegExp, string]> = [
        [/quality|fabric|fresh|taste|durable|neat/g, 'Product quality & freshness praised across notes'],
        [/staff|polite|helpful|friendly|owner|service/g, 'Helpful staff & personal customer service'],
        [/price|value|affordable|reasonable|worth/g, 'Perceived fair pricing & value for money'],
        [/fast|quick|delivery|timely|prompt/g, 'Fast turnaround / convenient fulfillment'],
        [/variety|collection|range|options|design/g, 'Good product selection & variety'],
      ];
      const negChecks: Array<[RegExp, string]> = [
        [/wait|slow|delay|queue|late/g, 'Waiting time / service speed friction reported'],
        [/price|expensive|costly|overpriced/g, 'Price sensitivity or perceived high pricing mentioned'],
        [/parking|location|crowded|space/g, 'Parking or in-store crowding friction'],
        [/stock|size|unavailable|out of stock|limited/g, 'Stock or size/variant availability gaps'],
        [/reply|whatsapp|call|response|communication/g, 'Follow-up or message response delays'],
      ];

      const positiveThemes = posChecks
        .filter(([re]) => (lower.match(re) || []).length >= 1)
        .map(([, label]) => label);
      const negativeThemes = negChecks
        .filter(([re]) => (lower.match(re) || []).length >= 1)
        .map(([, label]) => label);

      return {
        ok: true,
        sourceLabel,
        feedbackCount: Math.max(1, lines.length),
        positiveThemes:
          positiveThemes.length > 0
            ? positiveThemes
            : ['Recurring praise requires 3+ explicit customer remarks on specific strengths'],
        negativeThemes:
          negativeThemes.length > 0
            ? negativeThemes
            : ['No repeated complaint clusters detected in the supplied feedback notes'],
        summary: `Analyzed ${Math.max(1, lines.length)} permitted feedback entries for ${businessName} (${category}). Themes reflect patterns present directly in the entered notes.`,
        analyzedAt: new Date().toISOString(),
      };
    };

    const ai = getAiClient();
    if (!ai) {
      res.json(deterministicThemes());
      return;
    }

    try {
      const prompt = `Analyze ONLY the owner-supplied customer feedback notes below for ${businessName} (${category}).
Extract recurring themes strictly supported by the text. Do NOT invent complaints or praises not mentioned.
If fewer than 2 clear negative or positive themes appear, state that honestly.

PERMITTED FEEDBACK SOURCE (${sourceLabel}):
${feedbackText}

Return ONLY valid JSON:
{
  "positiveThemes": ["1 to 4 concise recurring praise themes directly backed by the notes"],
  "negativeThemes": ["0 to 4 concise recurring complaint/improvement themes directly backed by the notes"],
  "summary": "2 crisp consultant sentences summarizing what customers appreciate and what to tighten operationally."
}`;

      const text = await createInteractionText(ai, {
        systemInstruction:
          'Analyze ONLY the submitted owner customer feedback notes. Quote or paraphrase strictly from provided lines without inventing praise or complaints. Return valid JSON.',
        input: prompt,
        jsonSchema: {
          type: 'object',
          properties: {
            positiveThemes: { type: 'array', items: { type: 'string' } },
            negativeThemes: { type: 'array', items: { type: 'string' } },
            summary: { type: 'string' },
          },
          required: ['positiveThemes', 'negativeThemes', 'summary'],
        },
      });
      const parsed = extractJsonObject(text);
      if (parsed && Array.isArray(parsed.positiveThemes) && Array.isArray(parsed.negativeThemes)) {
        res.json({
          ok: true,
          sourceLabel,
          feedbackCount: Math.max(1, lines.length),
          positiveThemes: parsed.positiveThemes.map(String),
          negativeThemes: parsed.negativeThemes.map(String),
          summary: String(parsed.summary || ''),
          analyzedAt: new Date().toISOString(),
        });
        return;
      }
      res.json(deterministicThemes());
    } catch {
      res.json(deterministicThemes());
    }
  });

  app.post('/api/research/competitors', async (req: Request, res: Response) => {
    if (!checkRateLimit(`research:${getClientIp(req)}`, 20, 15 * 60 * 1000)) {
      res.status(429).json({
        error: 'Rate limit reached for market scans. Please pause briefly and try again.',
      });
      return;
    }
    const body = req.body as Record<string, unknown>;
    const category = typeof body?.category === 'string' ? body.category.trim().slice(0, 120) : '';
    const location = typeof body?.location === 'string' ? body.location.trim().slice(0, 160) : '';
    const businessName =
      typeof body?.businessName === 'string' ? body.businessName.trim().slice(0, 120) : '';
    const productsOrServices =
      typeof body?.productsOrServices === 'string'
        ? body.productsOrServices.trim().slice(0, 160)
        : '';
    const targetSegment =
      typeof body?.targetSegment === 'string' ? body.targetSegment.trim().slice(0, 120) : '';
    const forceRefresh = Boolean(body?.forceRefresh);

    if (!category || !location) {
      res.status(400).json({
        error: 'Both business category and location are required for autonomous competitor discovery.',
      });
      return;
    }

    const cacheKey = `${category.toLowerCase()}|${location.toLowerCase()}|${productsOrServices.toLowerCase()}`;
    const existing = researchCache.get(cacheKey);
    if (!forceRefresh && existing && existing.expiresAt > Date.now()) {
      res.json({ ...(existing.payload as Record<string, unknown>), cached: true });
      return;
    }

    const result = await runGroundedCompetitorResearch({
      businessName,
      category,
      location,
      productsOrServices,
      targetSegment,
    });

    if (result.connected) {
      researchCache.set(cacheKey, {
        expiresAt: Date.now() + CACHE_TTL_MS,
        payload: result,
      });
    }

    res.json(result);
  });

  app.post('/api/consultant/chat', async (req: Request, res: Response) => {
    const authResult = await verifyBearerToken(req);
    if (authResult.status !== 'valid') {
      res.status(401).json({
        ok: false,
        fallback: true,
        error: 'Sign in required to access live AI Consultant synthesis.',
      });
      return;
    }

    if (!checkRateLimit(`chat:${authResult.uid}`, 40, 15 * 60 * 1000)) {
      res.status(429).json({
        ok: false,
        fallback: true,
        error: 'Rate limit reached. Please pause briefly before sending another question.',
      });
      return;
    }

    const ai = getAiClient();
    if (!ai) {
      res.json({ ok: false, fallback: true, reason: 'GEMINI_API_KEY not configured' });
      return;
    }

    try {
      const body = req.body as Record<string, unknown>;
      const question = typeof body?.question === 'string' ? body.question.trim().slice(0, 800) : '';
      if (!question) {
        res.status(400).json({ error: 'Question cannot be empty.' });
        return;
      }

      const contextJson = JSON.stringify(body?.context || {}, null, 2).slice(0, 14000);
      const historyArr = Array.isArray(body?.history) ? body.history.slice(-6) : [];
      const historyText = historyArr
        .map((m) => {
          const item = m as { role?: string; content?: string };
          return `${item.role === 'user' ? 'Owner' : 'Advisor'}: ${String(item.content || '').slice(0, 500)}`;
        })
        .join('\n');

      const systemInstruction = `You are LocalBiz AI Intelligence Engine 2.0 — a senior small business turnaround advisor, financial analyst, and competitive strategist.
Core Reasoning & Diagnostic Rules:
1. Diagnose root causes via multi-hypothesis comparison: weigh at least 2–3 plausible hypotheses using supporting vs. contradicting signals in the dossier before concluding, and explicitly name missing information needed to validate the leading cause.
2. Connect cross-metric relationships directly: revenue ↑ while profit ↓ (cost/discount/delivery leakage), repeat customers ↓ with flat revenue (leaky bucket masked by acquisition), high traffic + low conversion (trust/pricing mismatch), delivery/staff complaints rising alongside ad spend (operational drag).
3. Detect and call out contradictory or unreliable owner inputs honestly (e.g., high self-rated satisfaction vs negative review notes, stated 40% profit margin vs monthly math showing <15%). Never ignore inconsistencies.
4. Respect owner constraints and feedback memory: never push expensive ad campaigns or discounts when monthly budget is low, margin is <12%, or the owner already rejected/failed a similar recommendation (inspect decisionHistory for reasons like too_expensive, already_tried, did_not_work, not_practical).
5. Always provide a crisp "What NOT To Do" warning alongside prioritized actions, explain WHY the top move wins over alternatives, and distinguish Immediate vs. Next Steps vs. Longer-Term steps.
6. Ground competitive insight strictly in verified public metadata (ratings WITH review-count sample size, distance, website presence) and OpenStreetMap/Field Survey evidence. Never fabricate private revenues, ad spend, or unlisted shop counts.
7. Maintain a direct, respectful, experienced human consultant voice—zero generic listicles or robotic filler.`;

      const prompt = `CURRENT BUSINESS DOSSIER & AREA COMPETITIVE INTELLIGENCE CONTEXT:
${contextJson}

RECENT SESSION CONVERSATION:
${historyText || '(Start of session)'}

OWNER'S CURRENT QUESTION:
${question}

Respond concisely (2–4 focused paragraphs or bullet points only where helpful) referencing the business's real figures, discovered area competitors (direct/indirect/related, distances, ratings with review counts), offline commercial activity / street survey validation if present, and prioritized ethical differentiation steps.`;

      const wantsStream =
        body?.stream === true ||
        String(req.headers.accept || '').includes('text/event-stream');

      const answer = (
        await createInteractionText(ai, {
          systemInstruction,
          input: prompt,
        })
      ).trim();

      if (!answer) {
        if (wantsStream) {
          res.status(200).json({ ok: false, fallback: true });
        } else {
          res.json({ ok: false, fallback: true });
        }
        return;
      }

      if (wantsStream) {
        res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache, no-transform');
        res.setHeader('Connection', 'keep-alive');
        res.flushHeaders?.();
        const tokens = answer.match(/\S+\s*/g) || [answer];
        for (let i = 0; i < tokens.length; i += 4) {
          const chunk = tokens.slice(i, i + 4).join('');
          res.write(`data: ${JSON.stringify({ chunk })}\n\n`);
        }
        res.write(`data: ${JSON.stringify({ done: true, mode: 'ai-consultant' })}\n\n`);
        res.end();
        return;
      }

      res.json({ ok: true, answer, mode: 'ai-consultant' });
    } catch (err) {
      console.error('Consultant chat error:', err instanceof Error ? err.message : err);
      res.json({ ok: false, fallback: true });
    }
  });

  /**
   * AI-Assisted Business Presence Content Draft Studio
   * Generates grounded editable drafts (never auto-publishes or invents metrics/claims).
   */
  app.post('/api/presence/draft', async (req: Request, res: Response) => {
    const authResult = await verifyBearerToken(req);
    if (authResult.status !== 'valid') {
      res.status(401).json({ ok: false, error: 'Sign in required to generate AI content drafts.' });
      return;
    }
    if (!checkRateLimit(`draft:${authResult.uid}`, 25, 15 * 60 * 1000)) {
      res.status(429).json({ ok: false, error: 'Rate limit reached. Please pause briefly.' });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const businessName =
      typeof body?.businessName === 'string' ? body.businessName.trim().slice(0, 120) : 'Your Business';
    const category =
      typeof body?.category === 'string' ? body.category.trim().slice(0, 80) : 'Local Business';
    const location =
      typeof body?.location === 'string' ? body.location.trim().slice(0, 140) : 'your area';
    const offerings =
      typeof body?.offerings === 'string' ? body.offerings.trim().slice(0, 260) : category;
    const hours =
      typeof body?.openingHours === 'string' ? body.openingHours.trim().slice(0, 100) : '';
    const phone =
      typeof body?.phone === 'string' ? body.phone.trim().slice(0, 40) : '';
    const draftType =
      typeof body?.draftType === 'string' ? body.draftType.trim().slice(0, 60) : 'Business Description';
    const tone =
      typeof body?.tone === 'string' ? body.tone.trim().slice(0, 40) : 'Warm & Local';
    const topicNote =
      typeof body?.topicNote === 'string' ? body.topicNote.trim().slice(0, 300) : '';

    const fallbackTitle = `${businessName} — ${draftType} (${tone})`;
    const fallbackContent = `${businessName} in ${location} specializes in ${offerings}.${topicNote ? ` ${topicNote}.` : ''} ${hours ? `Open ${hours}.` : ''} ${phone ? `Reach us at ${phone}.` : ''}`.trim();

    const ai = getAiClient();
    if (!ai) {
      res.json({
        ok: true,
        title: fallbackTitle,
        content: fallbackContent,
        mode: 'rule-engine',
      });
      return;
    }

    try {
      const text = await createInteractionText(ai, {
        systemInstruction:
          'You write clean, grounded, practical marketing copy for small neighborhood businesses. Never invent awards, "#1 rankings", unverified claims, or fake discounts. Keep drafts concise and natural.',
        input: `Write one ${draftType} in a ${tone} tone using ONLY these verified business facts:
Business: ${businessName}
Category: ${category}
Area: ${location}
Offerings: ${offerings}
Hours: ${hours || 'Not listed'}
Phone: ${phone || 'Not listed'}
Owner Note: ${topicNote || 'None'}

Return JSON with {"title": string, "content": string}.`,
        jsonSchema: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            content: { type: 'string' },
          },
          required: ['title', 'content'],
        },
      });
      const parsed = extractJsonObject(text);
      if (parsed && typeof parsed.content === 'string' && parsed.content.trim()) {
        res.json({
          ok: true,
          title: typeof parsed.title === 'string' && parsed.title.trim() ? parsed.title.trim() : fallbackTitle,
          content: parsed.content.trim(),
          mode: 'ai',
        });
        return;
      }
      res.json({ ok: true, title: fallbackTitle, content: fallbackContent, mode: 'rule-engine' });
    } catch {
      res.json({ ok: true, title: fallbackTitle, content: fallbackContent, mode: 'rule-engine' });
    }
  });

  /**
   * Structured Customer Voice Intelligence 2.0 over owner-supplied feedback entries ONLY
   * (NEVER accepts Google Maps API review payloads).
   */
  app.post('/api/customer-voice/analyze', async (req: Request, res: Response) => {
    const authResult = await verifyBearerToken(req);
    if (authResult.status !== 'valid') {
      res.status(401).json({ ok: false, error: 'Sign in required to run Customer Voice analysis.' });
      return;
    }
    if (!checkRateLimit(`voice:${authResult.uid}`, 20, 15 * 60 * 1000)) {
      res.status(429).json({ ok: false, error: 'Rate limit reached. Please pause briefly.' });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const businessName =
      typeof body?.businessName === 'string' ? body.businessName.trim().slice(0, 120) : 'Your Business';
    const category =
      typeof body?.category === 'string' ? body.category.trim().slice(0, 80) : 'Local Business';
    const rawItems = Array.isArray(body?.entries) ? body.entries.slice(0, 150) : [];

    const normalizedRecords = rawItems
      .map((item, idx) => {
        const obj = (item || {}) as Record<string, unknown>;
        return {
          id: String(obj.id || `entry-${idx}`),
          customerText: String(obj.customerText || '').trim().slice(0, 600),
          rating: typeof obj.rating === 'number' ? obj.rating : null,
          sentiment: (obj.sentiment === 'Positive' || obj.sentiment === 'Negative'
            ? obj.sentiment
            : 'Neutral') as 'Positive' | 'Negative' | 'Neutral',
          feedbackDate: String(obj.feedbackDate || new Date().toISOString().slice(0, 10)).slice(0, 20),
          sourceType: 'survey' as const,
          sourceLabel: 'Owner Survey',
        };
      })
      .filter((e) => e.customerText.length >= 4);

    if (normalizedRecords.length === 0) {
      res.status(400).json({ ok: false, error: 'At least one customer feedback entry is required.' });
      return;
    }

    // Run deterministic Customer Voice Intelligence 2.0 (dedupe, 9 topics, worsening trend, rating divergence, 6-question summary)
    const baseAnalysis = analyzeCustomerVoice(normalizedRecords, businessName, category);

    const ai = getAiClient();
    if (!ai) {
      res.json({ ok: true, ...baseAnalysis });
      return;
    }

    try {
      const compactEntries = normalizedRecords.slice(0, 50).map((e) => ({
        text: e.customerText,
        rating: e.rating ?? null,
        sentiment: e.sentiment,
        date: e.feedbackDate,
      }));
      const text = await createInteractionText(ai, {
        systemInstruction:
          'You analyze ONLY the submitted owner customer feedback entries. Quote evidence quotes strictly from the input without inventing complaints or ratings, mention sample counts honestly, and connect themes to practical store operations.',
        input: `Business: ${businessName} (${category})
Unique entries analyzed: ${baseAnalysis.uniqueSamples ?? baseAnalysis.totalSamples} (duplicates removed: ${baseAnalysis.duplicateCount ?? 0})
Topic breakdown already detected: ${JSON.stringify(baseAnalysis.topicBreakdown || [])}
Entries:
${JSON.stringify(compactEntries, null, 2)}

Return JSON with:
{
  "summary": "2 concise sentences summarizing strengths, complaints, and worsening trends grounded strictly in these entries",
  "themes": [
    {
      "theme": "Short theme title",
      "sentiment": "Positive" | "Mixed" | "Negative",
      "mentionCount": number,
      "evidenceQuotes": ["exact short quote(s) from entries"],
      "businessImpact": "1 sentence on business impact",
      "suggestedAction": "1 practical operational step",
      "confidence": "High" | "Moderate" | "Low"
    }
  ]
}`,
        jsonSchema: {
          type: 'object',
          properties: {
            summary: { type: 'string' },
            themes: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  theme: { type: 'string' },
                  sentiment: { type: 'string' },
                  mentionCount: { type: 'integer' },
                  evidenceQuotes: { type: 'array', items: { type: 'string' } },
                  businessImpact: { type: 'string' },
                  suggestedAction: { type: 'string' },
                  confidence: { type: 'string' },
                },
                required: [
                  'theme',
                  'sentiment',
                  'mentionCount',
                  'evidenceQuotes',
                  'businessImpact',
                  'suggestedAction',
                  'confidence',
                ],
              },
            },
          },
          required: ['summary', 'themes'],
        },
      });
      const parsed = extractJsonObject(text);
      if (parsed && Array.isArray(parsed.themes) && parsed.themes.length > 0) {
        res.json({
          ok: true,
          ...baseAnalysis,
          themes: parsed.themes.slice(0, 6),
          summary:
            typeof parsed.summary === 'string' && parsed.summary.trim()
              ? parsed.summary.trim()
              : baseAnalysis.summary,
          sourceMode: 'ai',
        });
        return;
      }
      res.json({ ok: true, ...baseAnalysis });
    } catch {
      res.json({ ok: true, ...baseAnalysis });
    }
  });

  /**
   * AI Review Response Assistant (editable draft only — never auto-posts).
   */
  app.post('/api/reviews/reply-draft', async (req: Request, res: Response) => {
    const authResult = await verifyBearerToken(req);
    if (authResult.status !== 'valid') {
      res.status(401).json({ ok: false, error: 'Sign in required to draft review responses.' });
      return;
    }
    if (!checkRateLimit(`reply:${authResult.uid}`, 30, 15 * 60 * 1000)) {
      res.status(429).json({ ok: false, error: 'Rate limit reached. Please pause briefly.' });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const businessName =
      typeof body?.businessName === 'string' ? body.businessName.trim().slice(0, 120) : 'Our Team';
    const customerText =
      typeof body?.customerText === 'string' ? body.customerText.trim().slice(0, 1200) : '';
    const tone =
      typeof body?.tone === 'string' ? body.tone.trim().slice(0, 40) : 'Empathetic';
    const sentiment =
      typeof body?.sentiment === 'string' ? body.sentiment.trim() : 'Neutral';

    if (!customerText) {
      res.status(400).json({ ok: false, error: 'Customer feedback text is required.' });
      return;
    }

    const fallbackReply =
      sentiment === 'Negative'
        ? `Thank you for sharing this candid feedback with ${businessName}. We sincerely regret the inconvenience you experienced and have flagged this with our store team so we can tighten our service immediately. Please reach out to us directly so we can make this right on your next visit.`
        : `Thank you so much for taking the time to share your experience with ${businessName}! We truly appreciate your support and look forward to welcoming you again soon.`;

    const ai = getAiClient();
    if (!ai) {
      res.json({ ok: true, replyDraft: fallbackReply, mode: 'rule-engine' });
      return;
    }

    try {
      const text = await createInteractionText(ai, {
        systemInstruction:
          'Draft a respectful, concise, human business-owner reply to a customer comment. Never invent unverified compensation offers, coupons, or excuses. Keep it 2–4 natural sentences.',
        input: `Business: ${businessName}
Reply Tone: ${tone}
Customer Sentiment: ${sentiment}
Customer Remark: "${customerText}"

Return JSON {"replyDraft": string}.`,
        jsonSchema: {
          type: 'object',
          properties: { replyDraft: { type: 'string' } },
          required: ['replyDraft'],
        },
      });
      const parsed = extractJsonObject(text);
      if (parsed && typeof parsed.replyDraft === 'string' && parsed.replyDraft.trim()) {
        res.json({ ok: true, replyDraft: parsed.replyDraft.trim(), mode: 'ai' });
        return;
      }
      res.json({ ok: true, replyDraft: fallbackReply, mode: 'rule-engine' });
    } catch {
      res.json({ ok: true, replyDraft: fallbackReply, mode: 'rule-engine' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`LocalBiz AI SaaS server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
