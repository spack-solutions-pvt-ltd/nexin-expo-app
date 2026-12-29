import AccessBadge from './AccessBadge';
import LegendRow from './LegendRow';

import { ACCESS_LEGEND, LEGEND_BOX } from '../constants/stations.constants';
import type { StationAccessType } from '../types/stations.types';

type AccessLegendItemProps = {
  access: StationAccessType;
};

const AccessLegendItem = ({ access }: AccessLegendItemProps) => {
  const { title, body } = ACCESS_LEGEND[access];
  return (
    <LegendRow mark={<AccessBadge access={access} size={LEGEND_BOX} />} title={title} body={body} />
  );
};

export default AccessLegendItem;
