import Svg, { Circle, Path } from 'react-native-svg';

import { useTheme } from '@/theme/ThemeProvider';

/** The Digital Mohalla mark (house with two neighbours), from the prototype. */
export function Logo({ size = 32, color }: { size?: number; color?: string }) {
  const { c } = useTheme();
  const col = color ?? c.primary;
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" fill="none" aria-hidden>
      <Path d="M13 95V46L50 11l37 35v49" stroke={col} strokeWidth={11} strokeLinejoin="round" />
      <Circle cx={36} cy={40} r={8} fill={col} />
      <Circle cx={64} cy={38} r={9} fill={col} />
      <Path
        d="M25 95V62c0-6 5-11 11-11h4l12 13-6 6-6-6v31zM75 95V62c0-7-5-12-12-12h-5L46 63l6 6 7-7v33z"
        fill={col}
      />
    </Svg>
  );
}
