import { AppSegmentedControl } from '@/shared/components';

import { DETAILS_COPY, pad2, type DetailsTab } from '../constants/stations.constants';

type DetailsTabsProps = {
  tab: DetailsTab;
  chargerCount: number;
  onChange: (tab: DetailsTab) => void;
};

const DetailsTabs = ({ tab, chargerCount, onChange }: DetailsTabsProps) => (
  <AppSegmentedControl
    segments={[
      {
        value: 'chargers',
        label: DETAILS_COPY.chargers,
        badge: chargerCount ? pad2(chargerCount) : undefined,
      },
      { value: 'info', label: DETAILS_COPY.info },
    ]}
    value={tab}
    onChange={onChange}
    accessibilityLabel={DETAILS_COPY.sections}
  />
);

export default DetailsTabs;
