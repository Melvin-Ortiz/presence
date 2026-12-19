// What an error means and what the admin can do about it, shown when an open issue is tapped in
// Métricas. Known patterns first; anything else gets the general steps.

export type ErrorGuide = { cause: string; fix: string };

const RULES: { test: RegExp; guide: ErrorGuide }[] = [
  {
    test: /foreground service.*background|startLocationUpdatesAsync/i,
    guide: {
      cause: 'Android no deja reiniciar el servicio de ubicación con la app en segundo plano.',
      fix: 'Corregido desde el 12 dic: el cambio se aplica al volver a la app. Si sale en una versión posterior, revisa src/location/service.ts. Márcalo como resuelto.',
    },
  },
  {
    test: /reacttag.*resolved/i,
    guide: {
      cause:
        'El mapa intentó mover la cámara cuando su vista ya no existía (pantalla cerrada o en segundo plano).',
      fix: 'Corregido el 19 dic: los movimientos de cámara pasan por moveCamera (src/features/map/camera.ts). Si vuelve a salir en una versión posterior, busca una llamada a la cámara o al mapa fuera de moveCamera. Márcalo como resuelto.',
    },
  },
  {
    test: /network request failed|failed to fetch|timeout|timed out|aborterror|offline/i,
    guide: {
      cause: 'Sin conexión o el servidor tardó demasiado.',
      fix: 'Revisa la página de estado y status.supabase.com. Si afecta a una sola persona, es su red: ignóralo.',
    },
  },
  {
    test: /jwt|refresh.?token|session.*(missing|expired)|invalid claim/i,
    guide: {
      cause: 'La sesión venció o es inválida.',
      fix: 'La app pide entrar de nuevo. Si afecta a muchas personas a la vez, revisa Auth en Supabase.',
    },
  },
  {
    test: /row-level security|42501|permission denied for/i,
    guide: {
      cause: 'Las reglas de la base de datos bloquearon una operación.',
      fix: 'Es un fallo de la app o de una regla. Busca la consulta en la pila, prueba con esa cuenta y corrige la migración o la función.',
    },
  },
  {
    test: /rate.?limit|53400|too many requests|429/i,
    guide: {
      cause: 'Se alcanzó un límite de uso.',
      fix: 'Es normal ante abuso. Si son personas reales, revisa el límite en la función que lo aplica.',
    },
  },
  {
    test: /permission|not granted|denied/i,
    guide: {
      cause: 'La persona negó un permiso del teléfono.',
      fix: 'La app ya lo explica con un aviso. Ignóralo salvo que crezca mucho.',
    },
  },
  {
    test: /native module|cannot find native|requirenativecomponent|nativemodule/i,
    guide: {
      cause: 'Falta un módulo nativo en esa versión instalada.',
      fix: 'Requiere una APK nueva: sube la versión y corre el workflow "Android APK".',
    },
  },
  {
    test: /undefined is not|null is not|cannot read propert|is not a function|typeerror/i,
    guide: {
      cause: 'Un fallo de código: se usó un dato que no existía.',
      fix: 'Busca la pila completa en client_errors, ubica el archivo y la línea, corrígelo y márcalo como resuelto.',
    },
  },
];

const GENERAL: ErrorGuide = {
  cause: 'Error sin causa conocida.',
  fix: '1) Mira versión y personas. 2) Lee la pila completa en client_errors. 3) Reprodúcelo. 4) Corrige y márcalo como resuelto. Si no se repite en la versión nueva, ignóralo.',
};

export function guideFor(name: string, message: string): ErrorGuide {
  const text = `${name} ${message}`;
  return RULES.find((r) => r.test.test(text))?.guide ?? GENERAL;
}

/** Text for the issue dialog: the error, then what it means and what to do. */
export function issueDetail(name: string, message: string): string {
  const g = guideFor(name, message);
  return `${message}\n\nQué pasa: ${g.cause}\n\nQué hacer: ${g.fix}`;
}
