import { useId } from 'react';
import Svg, {
  ClipPath,
  Circle,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Path,
  Polygon,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';

import { useTheme } from '../ThemeProvider';
import { glassColors, type GlassTone } from './palette';
import { cleanId, pathOf, ruleOf, VIEWBOX } from './parts';
import { SHAPES, type Shape, type ShapeKey } from './shapes';

/**
 * Principal family: faceted glass. Four-tone body, bounce light from below, a shade on the base,
 * a diagonal facet, a curved highlight, a rim of light and an amber gem. No cast shadows.
 * Everything is gradients and clips (no filters), so it renders the same on every platform.
 */
export function GlassIcon({
  shape,
  source,
  size = 40,
  tone = 'brand',
}: {
  shape: ShapeKey;
  /** Ionicons name it replaces; only labels the node for tests and audits. */
  source?: string;
  size?: number;
  tone?: GlassTone;
}) {
  const t = useTheme();
  const c = glassColors(tone, t.scheme === 'dark');
  const id = cleanId(useId());
  const s = SHAPES[shape] as Shape;
  const body = s.b;
  const gem = s.a ?? [];
  const white = s.w ?? [];
  const sparkle = size >= 24 ? s.s : undefined;
  const g = (n: string) => `${id}_${n}`;
  const ref = (n: string) => `url(#${g(n)})`;
  const US = 'userSpaceOnUse';

  return (
    <Svg
      width={size}
      height={size}
      viewBox={VIEWBOX}
      testID={`icon-${shape}${source ? `:${source}` : ''}`}
    >
      <Defs>
        <LinearGradient id={g('b')} gradientUnits={US} x1="6" y1="2" x2="42" y2="46">
          <Stop offset="0" stopColor={c.body[0]} />
          <Stop offset="0.32" stopColor={c.body[1]} />
          <Stop offset="0.72" stopColor={c.body[2]} />
          <Stop offset="1" stopColor={c.body[3]} />
        </LinearGradient>
        <RadialGradient id={g('r')} gradientUnits={US} cx="24" cy="50" r="34">
          <Stop offset="0" stopColor={c.bounce} stopOpacity="0.8" />
          <Stop offset="0.55" stopColor={c.bounce} stopOpacity="0.14" />
          <Stop offset="1" stopColor={c.bounce} stopOpacity="0" />
        </RadialGradient>
        <LinearGradient id={g('d')} gradientUnits={US} x1="0" y1="20" x2="0" y2="48">
          <Stop offset="0" stopColor={c.deep} stopOpacity="0" />
          <Stop offset="1" stopColor={c.deep} stopOpacity="0.42" />
        </LinearGradient>
        <LinearGradient id={g('f')} gradientUnits={US} x1="0" y1="0" x2="34" y2="40">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.3" />
          <Stop offset="0.5" stopColor="#FFFFFF" stopOpacity="0.06" />
          <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </LinearGradient>
        <LinearGradient id={g('s')} gradientUnits={US} x1="0" y1="0" x2="0" y2="22">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.95" />
          <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </LinearGradient>
        <LinearGradient id={g('rim')} gradientUnits={US} x1="0" y1="0" x2="0" y2="48">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.95" />
          <Stop offset="0.5" stopColor="#E0E7FF" stopOpacity="0.35" />
          <Stop offset="1" stopColor="#F5D0FE" stopOpacity="0.6" />
        </LinearGradient>
        <LinearGradient id={g('in')} gradientUnits={US} x1="0" y1="0" x2="0" y2="48">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.5" />
          <Stop offset="0.6" stopColor="#FFFFFF" stopOpacity="0" />
          <Stop offset="1" stopColor={c.bounce} stopOpacity="0.35" />
        </LinearGradient>
        <LinearGradient id={g('a')} gradientUnits={US} x1="14" y1="6" x2="36" y2="44">
          <Stop offset="0" stopColor={c.gem[0]} />
          <Stop offset="0.35" stopColor={c.gem[1]} />
          <Stop offset="0.75" stopColor={c.gem[2]} />
          <Stop offset="1" stopColor={c.gem[3]} />
        </LinearGradient>
        <LinearGradient id={g('ag')} gradientUnits={US} x1="0" y1="0" x2="0" y2="30">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.6" />
          <Stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </LinearGradient>
        <ClipPath id={g('cb')}>
          {body.map((p, i) => (
            <Path key={i} d={pathOf(p)} clipRule={ruleOf(p)} />
          ))}
        </ClipPath>
        {gem.length ? (
          <ClipPath id={g('ca')}>
            {gem.map((p, i) => (
              <Path key={i} d={pathOf(p)} clipRule={ruleOf(p)} />
            ))}
          </ClipPath>
        ) : null}
      </Defs>

      {body.map((p, i) => (
        <Path key={i} d={pathOf(p)} fillRule={ruleOf(p)} fill={ref('b')} />
      ))}
      <G clipPath={ref('cb')}>
        <Rect x="-3" y="-3" width="54" height="54" fill={ref('r')} />
        <Rect x="-3" y="-3" width="54" height="54" fill={ref('d')} />
        <Rect x="-3" y="-3" width="54" height="54" fill={ref('f')} />
        <Polygon points="30,-3 38,-3 17,51 9,51" fill="#FFFFFF" fillOpacity="0.07" />
        <Ellipse
          cx="17"
          cy="10"
          rx="17"
          ry="8"
          rotation="-18"
          origin="17, 10"
          fill={ref('s')}
          opacity="0.5"
        />
        {body.map((p, i) => (
          <Path
            key={i}
            d={pathOf(p)}
            fillRule={ruleOf(p)}
            fill="none"
            stroke={ref('in')}
            strokeWidth="3.2"
            opacity="0.55"
          />
        ))}
      </G>
      {body.map((p, i) => (
        <Path
          key={i}
          d={pathOf(p)}
          fillRule={ruleOf(p)}
          fill="none"
          stroke={ref('rim')}
          strokeWidth="1.2"
        />
      ))}
      {(s.n ?? []).map((d, i) => (
        <G key={i}>
          <Path
            d={d}
            fill="none"
            stroke={ref('b')}
            strokeWidth="3.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Path
            d={d}
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity="0.45"
            strokeWidth="0.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            translateX="-0.5"
            translateY="-0.6"
          />
        </G>
      ))}
      {white.map((p, i) => (
        <Path key={i} d={pathOf(p)} fillRule={ruleOf(p)} fill="#FFFFFF" fillOpacity="0.96" />
      ))}
      {(s.m ?? []).map((d, i) => (
        <Path
          key={i}
          d={d}
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="3.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
      {gem.map((p, i) => (
        <Path
          key={i}
          d={pathOf(p)}
          fillRule={ruleOf(p)}
          fill={ref('a')}
          stroke={c.gem[3]}
          strokeOpacity="0.5"
          strokeWidth="0.8"
        />
      ))}
      {gem.length ? (
        <G clipPath={ref('ca')}>
          <Rect x="-3" y="-3" width="54" height="30" fill={ref('ag')} />
        </G>
      ) : null}
      {gem.map((p, i) => (
        <Path
          key={i}
          d={pathOf(p)}
          fillRule={ruleOf(p)}
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity="0.7"
          strokeWidth="0.7"
          translateX="-0.3"
          translateY="-0.4"
        />
      ))}
      {sparkle ? (
        <>
          <Circle cx={sparkle[0][0]} cy={sparkle[0][1]} r="1.4" fill="#FFFFFF" fillOpacity="0.95" />
          <Circle cx={sparkle[1][0]} cy={sparkle[1][1]} r="0.7" fill="#FFFFFF" fillOpacity="0.85" />
        </>
      ) : null}
    </Svg>
  );
}
