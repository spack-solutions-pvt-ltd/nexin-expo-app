import { Platform } from 'react-native';

import { api, statusOf, unwrap, type Envelope } from '@/core/api';
import { ENDPOINTS } from '@/core/endpoints';

import { AUTO_CHARGE_METHOD, AUTO_CHARGE_TYPE } from '../constants/charging.constants';
import {
  isMissingConnector,
  toChargerSummary,
  toActiveSession,
  toRunningSessions,
  toAutoChargeBody,
  toStartedSessionId,
} from '../mappers/charging.mapper';
import type {
  ActiveSession,
  ActiveSessionDto,
  AutoChargeLink,
  ChargerSummary,
  ChargerSummaryDto,
  RunningSession,
} from '../types/charging.types';
import type { StartBody } from '../utils/start';

export const chargerNotFound = () =>
  Object.assign(new Error('Charger not found'), { name: 'ChargerNotFound' });

export const isChargerNotFound = (error: unknown): boolean =>
  (error instanceof Error && error.name === 'ChargerNotFound') || statusOf(error) === 404;

export const unexpectedStartResponse = () =>
  Object.assign(new Error("The charger didn't return a session. Please try again."), {
    name: 'UnexpectedStartResponse',
  });

export const chargingApi = {
  getCharger: async (chargerId: string, connectorId: string): Promise<ChargerSummary> => {
    const res = await api.get<Envelope<ChargerSummaryDto>>(ENDPOINTS.STATIONS.CHARGER(chargerId), {
      params: { connectorId },
    });
    const dto = unwrap(res);
    if (isMissingConnector(dto, connectorId)) throw chargerNotFound();
    return toChargerSummary(dto, { chargerId, connectorId });
  },

  getRunningSessions: async (): Promise<RunningSession[]> => {
    const res = await api.get<Envelope<unknown>>(ENDPOINTS.CHARGING.RUNNING);
    return toRunningSessions(unwrap(res));
  },

  // The list can name finished sessions; a failed check keeps the session.
  getLiveSessions: async (): Promise<RunningSession[]> => {
    const listed = await chargingApi.getRunningSessions();
    const checked = await Promise.all(
      listed.map(item =>
        chargingApi
          .getSession(item.sessionId)
          .then(session => (session.state === 'completed' ? null : { ...item, session }))
          .catch(() => item),
      ),
    );
    return checked.filter((item): item is RunningSession => item !== null);
  },

  getSession: async (sessionId: string): Promise<ActiveSession> => {
    const res = await api.get<Envelope<ActiveSessionDto>>(ENDPOINTS.CHARGING.SESSION(sessionId));
    return toActiveSession(unwrap(res) ?? {}, sessionId);
  },

  // TODO(backend): #38. data.sessionId is logged, not needed.
  stopCharging: async (chargerId: string, transactionId: string): Promise<void> => {
    const body = {
      transactionId: /^\d+$/.test(transactionId) ? Number(transactionId) : transactionId,
    };
    await api.post<Envelope<unknown>>(ENDPOINTS.CHARGING.STOP(chargerId), body, {
      params: { platform: Platform.OS },
    });
  },

  linkAutoCharge: async (vehicleId: string, link: AutoChargeLink): Promise<void> => {
    await api.request({
      method: AUTO_CHARGE_METHOD,
      url: ENDPOINTS.VEHICLES.ITEM(vehicleId),
      params: { type: AUTO_CHARGE_TYPE },
      data: toAutoChargeBody(link),
    });
  },

  startCharging: async (chargerId: string, body: StartBody): Promise<string> => {
    const res = await api.post<Envelope<unknown>>(ENDPOINTS.CHARGING.START(chargerId), body, {
      params: { platform: Platform.OS },
    });
    const sessionId = toStartedSessionId(unwrap(res));
    if (!sessionId) throw unexpectedStartResponse();
    return sessionId;
  },
};
