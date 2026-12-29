import { QR_CHARGER_SEGMENT } from '../constants/charging.constants';

export type ChargerQr = { ok: true; chargerId: string; connectorId: string } | { ok: false };

const INVALID: ChargerQr = { ok: false };

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const CHARGER_PATH = new RegExp(`/${escape(QR_CHARGER_SEGMENT)}/([^/?#]+)`);
const NAMED_CONNECTOR = /[?&]connector[\w-]*=(\d+)/i;
// Same as the old app: otherwise the connector is the number ending the query, whatever its name.
const TRAILING_CONNECTOR = /\?[^#]*?(\d+)\s*(?:#.*)?$/;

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

  const charger = CHARGER_PATH.exec(raw);
  const connector = NAMED_CONNECTOR.exec(raw) ?? TRAILING_CONNECTOR.exec(raw);
  if (!charger || !connector) return INVALID;

  const chargerId = decode(charger[1]);
  if (!chargerId) return INVALID;

  return { ok: true, chargerId, connectorId: String(Number(connector[1])) };
}
