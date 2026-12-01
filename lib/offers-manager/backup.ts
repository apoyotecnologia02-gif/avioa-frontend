import type { OffersPayload } from '../offers-manager-native';
import { clone } from './offer-draft';
export function visibleBackup(payload: OffersPayload, now = new Date()) {
  return {version: 1, origin: 'AVIOA_PORTAL_DEMO', generatedAt: now.toISOString(), offers: clone(payload.offers), removedPilotIds: clone(payload.removedPilotIds || []), productoDefaults: clone(payload.productoDefaults)};
}
// EXT-00140/00196 effective import: do not regenerate historic pilots.
export function readBackup(text: string, current: OffersPayload): OffersPayload {
  const val = JSON.parse(text), next = Array.isArray(val) ? val : val.offers;
  if (!Array.isArray(next) || !next.every(x => x && typeof x.id === 'string' && Array.isArray(x.periods) && Array.isArray(x.variants))) throw Error('Formato de ofertas no reconocido');
  return {...clone(current), offers: clone(next).filter((o: any) => o.source !== 'CAZADOR_PILOTO' && !/^CAZ-/.test(o.id)), removedPilotIds: Array.isArray(val?.removedPilotIds) ? val.removedPilotIds : [], productoDefaults: !Array.isArray(val) && val.productoDefaults ? clone(val.productoDefaults) : clone(current.productoDefaults)};
}
export function downloadFile(name: string, text: string, mime = 'application/json') {
  const url = URL.createObjectURL(new Blob([text], {type: mime}));
  const a = document.createElement('a'); a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 0);
}
