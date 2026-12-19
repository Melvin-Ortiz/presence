import { guideFor, issueDetail } from './errorGuide';

describe('guideFor', () => {
  it('explains the background location service error', () => {
    const g = guideFor(
      'Error',
      "Call to function 'ExpoLocation.startLocationUpdatesAsync' has been rejected. Foreground service cannot be started when the application is in the background",
    );
    expect(g.cause).toMatch(/segundo plano/);
  });
  it('explains the map camera error of a view that is gone', () => {
    const g = guideFor(
      'java.lang.Throwable',
      '`reactTag` 9636 resolved to `view` null which is null or a wrong type',
    );
    expect(g.cause).toMatch(/cámara/);
  });
  it('recognizes network, session and database errors', () => {
    expect(guideFor('TypeError', 'Network request failed').cause).toMatch(/conexión/);
    expect(guideFor('AuthApiError', 'Invalid Refresh Token').cause).toMatch(/sesión/);
    expect(guideFor('PostgrestError', 'new row violates row-level security').cause).toMatch(
      /reglas/,
    );
  });
  it('gives the general steps for anything else', () => {
    expect(guideFor('Error', 'algo raro').fix).toMatch(/client_errors/);
  });
  it('builds the dialog text', () => {
    expect(issueDetail('Error', 'algo raro')).toMatch(/^algo raro\n\nQué pasa: .+\n\nQué hacer: /);
  });
});
