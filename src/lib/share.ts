import type { Question } from '../types';

export interface SharePayload {
  v: 1;
  name: string;
  ids: string[];
  custom?: Question[];
  homework?: { due?: string; note?: string };
  settings?: { shuffle?: boolean };
}

function b64url(bytes: Uint8Array): string {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function fromB64url(s: string): Uint8Array {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const out = new Blob([bytes as BlobPart]).stream().pipeThrough(stream);
  return new Uint8Array(await new Response(out).arrayBuffer());
}

/** Encode a collection into a URL-safe string (deflate when available). */
export async function encodeShare(p: SharePayload): Promise<string> {
  const raw = new TextEncoder().encode(JSON.stringify(p));
  if (typeof CompressionStream !== 'undefined') return 'z' + b64url(await pipe(raw, new CompressionStream('deflate-raw')));
  return 'j' + b64url(raw);
}

export async function decodeShare(s: string): Promise<SharePayload> {
  const kind = s[0];
  const bytes = fromB64url(s.slice(1));
  const raw = kind === 'z' ? await pipe(bytes, new DecompressionStream('deflate-raw')) : bytes;
  const data = JSON.parse(new TextDecoder().decode(raw));
  if (data?.v !== 1 || !Array.isArray(data.ids)) throw new Error('Invalid link');
  return data as SharePayload;
}

export function shareUrl(code: string) {
  const base = window.location.href.split('#')[0];
  return `${base}#/shared?d=${code}`;
}
