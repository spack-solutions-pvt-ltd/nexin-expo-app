import { View } from 'react-native';

export type AppStatusDotProps = {
  color: string;
  size?: number;
};

const DOT = 8;

// Every status mark in the app is this flat rounded square (no glow), so the screens read the same.
const AppStatusDot = ({ color, size = DOT }: AppStatusDotProps) => (
  <View
    style={{
      width: size,
      height: size,
      borderRadius: Math.round(size / 4),
      backgroundColor: color,
    }}
  />
);

export default AppStatusDot;
