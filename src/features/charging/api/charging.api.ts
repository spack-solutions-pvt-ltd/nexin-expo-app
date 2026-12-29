import { Platform } from 'react-native';

import { api, isApiError, statusOf, unwrap, type Envelope } from '@/core/api';
import { ENDPOINTS } from '@/core/endpoints';
import { log } from '@/core/log';

import { AUTO_CHARGE_METHOD, AUTO_CHARGE_TYPE } from '../constants/charging.constants';
import { CHARGING_LOG } from '../constants/protocol.constants';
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

// Dev builds log every start/stop response for OPEN_QUESTIONS #34.
const logResponse = (label: string, status: number | undefined, data: unknown) =>
  log.info(`${CHARGING_LOG} ${label} <- ${status ?? 'no response'}`, data);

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
    logResponse('running', res.status, res.data);
    return toRunningSessions(unwrap(res));
  },

  // The list can name finished sessions (#37); a failed check keeps the session.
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
    logResponse(`session ${sessionId}`, res.status, res.data);
    return toActiveSession(unwrap(res) ?? {}, sessionId);
  },

  // TODO(backend): #38. data.sessionId is logged, not needed.
  stopCharging: async (chargerId: string, transactionId: string): Promise<void> => {
    const body = {
      transactionId: /^\d+$/.test(transactionId) ? Number(transactionId) : transactionId,
    };
    log.info(`${CHARGING_LOG} stop -> ${chargerId}`, body);
    try {
      const res = await api.post<Envelope<unknown>>(ENDPOINTS.CHARGING.STOP(chargerId), body, {
        params: { platform: Platform.OS },
      });
      logResponse('stop', res.status, res.data);
    } catch (error) {
      if (isApiError(error)) logResponse('stop', error.status, error.data);
      throw error;
    }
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
    log.info(`${CHARGING_LOG} start -> ${chargerId}`, body);
    try {
      const res = await api.post<Envelope<unknown>>(ENDPOINTS.CHARGING.START(chargerId), body, {
        params: { platform: Platform.OS },
      });
      logResponse('start', res.status, res.data);
      const sessionId = toStartedSessionId(unwrap(res));
      if (!sessionId) throw unexpectedStartResponse();
      return sessionId;
    } catch (error) {
      if (isApiError(error)) logResponse('start', error.status, error.data);
      throw error;
    }
  },
};
