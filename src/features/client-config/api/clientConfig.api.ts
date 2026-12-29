import { api, unwrap, type Envelope } from '@/core/api';
import { brand } from '@/core/config';
import { ENDPOINTS } from '@/core/endpoints';

import { toClientConfig } from '../mappers/clientConfig.mapper';
import type { ClientConfig, ClientInfoDto } from '../types/clientConfig.types';

export const clientConfigApi = {
  getConfig: async (): Promise<ClientConfig> => {
    const res = await api.get<Envelope<ClientInfoDto>>(ENDPOINTS.CLIENT.INFO, {
      params: { details: true, login: true, logo: true, clientDetails: true },
    });
    return toClientConfig(unwrap(res), brand);
  },
};
