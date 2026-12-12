import {
  distanceToLine,
  etaText,
  MIN_REROUTE_MS,
  needsReroute,
  parseRoute,
  REFRESH_MS,
  routeProfile,
  routeUrl,
  straightLine,
  type Route,
} from './route';

const A = { lat: 4.711, lng: -74.0721 };
const B = { lat: 4.716, lng: -74.065 };

const route: Route = {
  coords: [
    [A.lng, A.lat],
    [-74.0721, 4.716],
    [B.lng, B.lat],
  ],
  distance: 1_400,
  duration: 1_050,
  profile: 'foot',
};

describe('routeProfile', () => {
  it('walks for short distances and drives for long ones', () => {
    expect(routeProfile(A, B)).toBe('foot');
    expect(routeProfile(A, { lat: 4.8, lng: -74.0 })).toBe('car');
  });
});

describe('routeUrl', () => {
  it('asks the public OSRM server with lng,lat pairs and GeoJSON output', () => {
    const url = routeUrl(A, B, 'foot');
    expect(url).toContain('https://routing.openstreetmap.de/routed-foot/route/v1/driving/');
    expect(url).toContain('-74.072100,4.711000;-74.065000,4.716000');
    expect(url).toContain('geometries=geojson');
    expect(routeUrl(A, B, 'car')).toContain('/routed-car/');
  });
});

describe('parseRoute', () => {
  it('reads the first route', () => {
    const json = {
      code: 'Ok',
      routes: [{ distance: 1312, duration: 1051, geometry: { coordinates: route.coords } }],
    };
    expect(parseRoute(json, 'foot')).toEqual({
      coords: route.coords,
      distance: 1312,
      duration: 1051,
      profile: 'foot',
    });
  });

  it('rejects errors and malformed answers', () => {
    expect(parseRoute({ code: 'NoRoute' }, 'foot')).toBeNull();
    expect(parseRoute(null, 'foot')).toBeNull();
    expect(parseRoute({ code: 'Ok', routes: [] }, 'foot')).toBeNull();
    expect(
      parseRoute(
        { code: 'Ok', routes: [{ distance: 1, duration: 1, geometry: { coordinates: [[1, 2]] } }] },
        'foot',
      ),
    ).toBeNull();
  });
});

describe('distanceToLine', () => {
  it('is zero on the line and grows away from it', () => {
    expect(distanceToLine(A, route.coords)).toBeLessThan(1);
    // Halfway up the first (north-going) segment, ~100 m east of it.
    const off = distanceToLine({ lat: 4.7135, lng: -74.0712 }, route.coords);
    expect(off).toBeGreaterThan(90);
    expect(off).toBeLessThan(110);
  });

  it('handles empty and single-point lines', () => {
    expect(distanceToLine(A, [])).toBe(Infinity);
    expect(distanceToLine(A, [[A.lng, A.lat]])).toBeLessThan(1);
  });
});

describe('needsReroute', () => {
  const now = 1_000_000;
  const at = now - MIN_REROUTE_MS;

  it('routes at once when there is none', () => {
    expect(needsReroute({ route: null, from: A, to: B, lastAt: 0, now })).toBe(true);
  });

  it('keeps the route while both ends stay on it', () => {
    expect(needsReroute({ route, from: A, to: B, lastAt: at, now })).toBe(false);
  });

  it('reroutes when either person leaves the line', () => {
    const away = { lat: 4.7135, lng: -74.0712 };
    expect(needsReroute({ route, from: away, to: B, lastAt: at, now })).toBe(true);
    expect(needsReroute({ route, from: A, to: away, lastAt: at, now })).toBe(true);
  });

  it('never asks the server too often', () => {
    const away = { lat: 4.7135, lng: -74.0712 };
    expect(needsReroute({ route, from: away, to: B, lastAt: now - 1_000, now })).toBe(false);
    expect(needsReroute({ route: null, from: A, to: B, lastAt: now - 1_000, now })).toBe(false);
  });

  it('refreshes now and then to keep the time honest', () => {
    expect(needsReroute({ route, from: A, to: B, lastAt: now - REFRESH_MS, now })).toBe(true);
  });
});

describe('etaText', () => {
  it('says minutes and hours by mode', () => {
    expect(etaText(20, 'foot')).toBe('1 min a pie');
    expect(etaText(1051, 'foot')).toBe('18 min a pie');
    expect(etaText(3_900, 'car')).toBe('1 h 5 min en auto');
    expect(etaText(3_600, 'car')).toBe('1 h en auto');
  });
});

describe('straightLine', () => {
  it('joins both people', () => {
    expect(straightLine(A, B)).toEqual([
      [A.lng, A.lat],
      [B.lng, B.lat],
    ]);
  });
});
