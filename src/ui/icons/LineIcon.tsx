import { useId } from 'react';
import Svg, { ClipPath, Defs, Ellipse, G, LinearGradient, Path, Stop } from 'react-native-svg';

import { useTheme } from '../ThemeProvider';
import { lineColors } from './palette';
import { cleanId, pathOf, ruleOf, VIEWBOX } from './parts';
import { SHAPES, type Shape, type ShapeKey } from './shapes';

/**
 * Secondary family: glass line. A gradient outline (indigo to violet), a translucent glass fill,
 * an inner line of light and the amber gem. With a `color` that is not the brand colour (white on
 * a button, red on a destructive row, grey in a hint) it keeps the same drawing in that one colour.
 */
export function LineIcon({
  shape,
  source,
  size = 24,
  color,
}: {
  shape: ShapeKey;
  /** Ionicons name it replaces; only labels the node for tests and audits. */
  source?: string;
  size?: number;
  /** Omit for the brand look. */
  color?: string;
}) {
  const t = useTheme();
  const brand = !color || color === t.colors.primary;
  const lc = lineColors(t.scheme === 'dark');
  const id = cleanId(useId());
  const s = SHAPES[shape] as Shape;
  const g = (n: string) => `${id}_${n}`;
  const ref = (n: string) => `url(#${g(n)})`;
  const US = 'userSpaceOnUse';
  // Keep the line about 1.5 px wide on small icons.
  const sw = Math.max(2.5, (1.5 * 54) / size);
  const detail = size >= 24;
  const stroke = brand ? ref('s') : color;
  const fill = brand ? ref('f') : color;
  const fillOpacity = brand ? 1 : 0.14;
  const gem = s.a ?? [];

  return (
    <Svg
      width={size}
      height={size}
      viewBox={VIEWBOX}
      testID={`icon-${shape}${source ? `:${source}` : ''}`}
    >
      <Defs>
        <LinearGradient id={g('s')} gradientUnits={US} x1="6" y1="2" x2="42" y2="46">
          <Stop offset="0" stopColor={lc.stroke[0]} />
          <Stop offset="0.55" stopColor={lc.stroke[1]} />
          <Stop offset="1" stopColor={lc.stroke[2]} />
        </LinearGradient>
        <LinearGradient id={g('f')} gradientUnits={US} x1="0" y1="2" x2="0" y2="46">
          <Stop offset="0" stopColor={lc.fillTop} stopOpacity={lc.fillTopOpacity} />
          <Stop offset="1" stopColor={lc.fillBottom} stopOpacity={lc.fillBottomOpacity} />
        </LinearGradient>
        <LinearGradient id={g('a')} gradientUnits={US} x1="14" y1="6" x2="36" y2="44">
          <Stop offset="0" stopColor="#FFFBEB" />
          <Stop offset="0.4" stopColor="#FCD34D" />
          <Stop offset="1" stopColor="#F97316" />
        </LinearGradient>
        <ClipPath id={g('cb')}>
          {s.b.map((p, i) => (
            <Path key={i} d={pathOf(p)} clipRule={ruleOf(p)} />
          ))}
        </ClipPath>
      </Defs>

      {s.b.map((p, i) => (
        <Path key={i} d={pathOf(p)} fillRule={ruleOf(p)} fill={fill} fillOpacity={fillOpacity} />
      ))}
      {detail && brand ? (
        <G clipPath={ref('cb')}>
          <Ellipse
            cx="18"
            cy="9"
            rx="17"
            ry="7"
            rotation="-18"
            origin="18, 9"
            fill="#FFFFFF"
            fillOpacity={lc.shine}
          />
          {s.b.map((p, i) => (
            <Path
              key={i}
              d={pathOf(p)}
              fillRule={ruleOf(p)}
              fill="none"
              stroke="#FFFFFF"
              strokeOpacity={lc.rim}
              strokeWidth="1"
              strokeLinejoin="round"
              translateX="1.1"
              translateY="1.2"
            />
          ))}
        </G>
      ) : null}
      {s.b.map((p, i) => (
        <Path
          key={i}
          d={pathOf(p)}
          fillRule={ruleOf(p)}
          fill="none"
          stroke={stroke}
          strokeWidth={sw}
          strokeLinejoin="round"
        />
      ))}
      {[...(s.m ?? []), ...(s.n ?? [])].map((d, i) => (
        <Path
          key={i}
          d={d}
          fill="none"
          stroke={stroke}
          strokeWidth={sw}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
      {(s.w ?? []).map((p, i) => (
        <Path
          key={i}
          d={pathOf(p)}
          fillRule={ruleOf(p)}
          fill="none"
          stroke={stroke}
          strokeWidth={sw}
          strokeLinejoin="round"
        />
      ))}
      {gem.map((p, i) => (
        <G key={i}>
          <Path
            d={pathOf(p)}
            fillRule={ruleOf(p)}
            fill={brand ? ref('a') : color}
            stroke={brand ? '#C2410C' : color}
            strokeOpacity={brand ? 0.35 : 1}
            strokeWidth={brand ? 0.7 : sw * 0.5}
            strokeLinejoin="round"
          />
          {detail && brand ? (
            <Path
              d={pathOf(p)}
              fillRule={ruleOf(p)}
              fill="none"
              stroke="#FFFFFF"
              strokeOpacity="0.75"
              strokeWidth="0.7"
              translateX="-0.3"
              translateY="-0.4"
            />
          ) : null}
        </G>
      ))}
    </Svg>
  );
}
