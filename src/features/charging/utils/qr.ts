import { QR_CHARGER_SEGMENT, QR_CONNECTOR_PARAM } from '../constants/charging.constants';

export type ChargerQr = { ok: true; chargerId: string; connectorId: string } | { ok: false };

const INVALID: ChargerQr = { ok: false };

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const CHARGER_PATH = new RegExp(`/${escape(QR_CHARGER_SEGMENT)}/([^/?#]+)/?(?:[?#]|$)`);
const CONNECTOR = new RegExp(`[?&]${escape(QR_CONNECTOR_PARAM)}=([^&#]*)`);

function decode(value: string): string | null {
  try {
    return decodeURIComponent(value).trim();
  } catch {
    return null;
  }
}

// TODO(backend): #30. If codes carry the display id, map it here.
export function parseChargerQr(text: string): ChargerQr {
  const raw = text.trim();
  if (!/^https?:\/\//i.test(raw)) return INVALID;

  const charger = CHARGER_PATH.exec(raw);
  const connector = CONNECTOR.exec(raw);
  if (!charger || !connector) return INVALID;

  const chargerId = decode(charger[1]);
  const connectorId = decode(connector[1]);
  if (!chargerId || !connectorId || !/^\d+$/.test(connectorId)) return INVALID;

  return { ok: true, chargerId, connectorId };
}
