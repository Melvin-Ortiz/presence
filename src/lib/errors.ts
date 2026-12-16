/** Maps Supabase / network errors to short Spanish messages for the UI. */
export function toUserMessage(error: unknown): string {
  const raw =
    typeof error === 'object' && error !== null && 'message' in error
      ? String((error as { message: unknown }).message)
      : String(error ?? '');
  const message = raw.toLowerCase();

  if (message.includes('family_guardian_must_be_adult'))
    return 'Los tutores deben ser mayores de edad. Si no lo has hecho, agrega tu año de nacimiento en tu perfil.';
  if (message.includes('family_child_must_be_minor'))
    return 'Este código es para un menor de edad. Pide un código de tutor.';
  if (message.includes('family_blocked'))
    return 'No puedes unirte: hay un bloqueo entre tú y alguien de esta familia.';
  if (message.includes('family_child_cannot_leave'))
    return 'En un círculo familiar, tus tutores deciden. Puedes pedirles una pausa.';
  if (message.includes('family_pause_locked'))
    return 'Tus tutores deciden las pausas. Puedes pedirles una pausa.';
  if (message.includes('family_hide_locked'))
    return 'Tus tutores siempre ven tu ubicación. Puedes pedirles una pausa.';
  if (message.includes('family_block_locked'))
    return 'No se puede bloquear a alguien de tu círculo familiar.';
  if (message.includes('family_roles_fixed'))
    return 'En un círculo familiar los tutores son admins y los menores no.';
  if (message.includes('use_family_invite'))
    return 'En un círculo familiar se invita como tutor o como menor.';
  if (message.includes('pause_request_pending'))
    return 'Ya pediste una pausa. Espera la respuesta de tus tutores.';
  if (message.includes('not_guardian')) return 'Solo los tutores pueden hacer esto.';
  if (message.includes('not_family_child'))
    return 'Esto es solo para menores de un círculo familiar.';
  if (message.includes('invalid_invite')) return 'El código no existe, ya se usó o caducó.';
  if (message.includes('too_many_attempts')) return 'Demasiados intentos. Espera 15 minutos.';
  if (message.includes('not_circle_admin'))
    return 'Solo quien administra el círculo puede hacer esto.';
  if (message.includes('not_circle_mate')) return 'Solo con tus amigos o tus círculos.';
  if (message.includes('profiles_username_key')) return 'Ese usuario ya está en uso.';
  if (message.includes('username_reserved')) return 'Ese nombre está reservado.';
  if (message.includes('username_cooldown')) return 'Puedes cambiar tu usuario cada 14 días.';
  if (message.includes('birth_year_locked')) return 'El año de nacimiento no se puede cambiar.';
  if (message.includes('search_requires_adult'))
    return 'Agrega tu año de nacimiento; las búsquedas son para mayores.';
  if (message.includes('rate_limited')) return 'Vas muy rápido. Espera un momento.';
  if (message.includes('messages_closed')) return 'Esta persona no recibe mensajes.';
  if (message.includes('account_restricted')) return 'Tu cuenta tiene una restricción.';
  if (message.includes('slow_down')) return 'Vas muy rápido. Espera unos segundos.';
  if (message.includes('spam_suspected')) return 'Parece spam: no envíes lo mismo a todos.';
  if (message.includes('links_not_allowed')) return 'Sin enlaces hasta que acepten tu mensaje.';
  if (message.includes('self_report')) return 'No puedes reportarte a ti.';
  if (message.includes('report_limit')) return 'Llegaste al límite de reportes de hoy.';
  if (message.includes('invalid_reason')) return 'Elige un motivo.';
  if (message.includes('already_appealed')) return 'Ya apelaste esta medida.';
  if (message.includes('appeal_closed')) return 'Ya no se puede apelar.';
  if (message.includes('appeal_length')) return 'Explica un poco más.';
  if (message.includes('not_moderator')) return 'Solo para el equipo de moderación.';
  if (message.includes('note_required')) return 'Explica a la persona por qué.';
  if (message.includes('invalid_days')) return 'Elige cuántos días.';
  if (message.includes('same_moderator')) return 'Que otra persona del equipo lo decida.';
  if (message.includes('already_decided')) return 'Esa apelación ya se decidió.';
  if (message.includes('invalid_title')) return 'El nombre debe tener entre 1 y 60 caracteres.';
  if (message.includes('no_members')) return 'Elige al menos una persona.';
  if (message.includes('too_many_members')) return 'Un grupo admite hasta 50 personas.';
  if (message.includes('location_imprecise'))
    return 'Tu ubicación todavía no es precisa. Espera unos segundos al aire libre y vuelve a intentarlo.';
  if (message.includes('location_unavailable'))
    return 'No se pudo leer tu ubicación. Revisa que esté encendida.';
  if (message.includes('too_many_links'))
    return 'Ya tienes 5 enlaces activos. Espera a que venzan.';
  if (message.includes('invalid_duration')) return 'Elige entre 15 minutos y 24 horas.';
  if (message.includes('invalid_location')) return 'No se pudo leer tu ubicación. Prueba de nuevo.';
  if (message.includes('location_permission_missing'))
    return 'Permite el acceso a tu ubicación para compartirla.';
  if (message.includes('self_request')) return 'No puedes enviarte una solicitud a ti.';
  if (message.includes('already_friends')) return 'Ya son amigos.';
  if (message.includes('requests_closed')) return 'Esta persona no acepta solicitudes.';
  if (message.includes('cooldown')) return 'Espera unos días para volver a intentarlo.';
  if (message.includes('daily_limit')) return 'Llegaste al límite de solicitudes de hoy.';
  if (message.includes('too_many_pending')) return 'Tienes demasiadas solicitudes sin responder.';
  if (message.includes('not_pending')) return 'Esa solicitud ya no está pendiente.';
  if (message.includes('not_friend')) return 'Solo puedes invitar a tus amigos.';
  if (message.includes('not_admin')) return 'Solo quien administra el círculo puede hacer esto.';
  if (message.includes('self_block')) return 'No puedes bloquearte a ti.';
  if (message.includes('request_not_found')) return 'Esa invitación ya no existe.';
  if (message.includes('not_found')) return 'No encontramos a esa persona.';
  if (message.includes('row-level security') || message.includes('permission denied'))
    return 'No tienes permiso para hacer esto.';
  if (message.includes('jwt expired') || message.includes('invalid jwt'))
    return 'Tu sesión caducó. Vuelve a iniciar sesión.';
  if (message.includes('not_a_group')) return 'Solo puedes salir de grupos que creaste a mano.';
  if (message.includes('image_too_large')) return 'La foto pesa más de 5 MB. Elige otra.';
  if (message.includes('image_type_unsupported'))
    return 'Formato de foto no compatible. Usa JPG, PNG o WebP.';
  if (message.includes('voice_too_large'))
    return 'La nota de voz pesa demasiado. Grábala más corta.';
  if (message.includes('voice_too_short')) return 'La nota de voz es muy corta.';
  if (message.includes('voice_too_long')) return 'Las notas de voz duran como máximo 10 minutos.';
  if (message.includes('voice_empty')) return 'La grabación quedó vacía. Prueba de nuevo.';
  if (message.includes('attachment_type_unsupported'))
    return 'Ese tipo de archivo no se puede enviar.';
  if (message.includes('attachment_too_large')) return 'El archivo pesa más de 25 MB.';
  if (message.includes('attachment_empty')) return 'El archivo está vacío.';
  if (message.includes('video_too_long') || message.includes('invalid_video'))
    return 'El video dura más de 5 minutos.';
  if (message.includes('invalid_file')) return 'No se pudo enviar el documento.';
  if (message.includes('invalid_voice_note') || message.includes('invalid_media_path'))
    return 'No se pudo enviar la nota de voz. Prueba de nuevo.';
  if (message.includes('reply_to must be')) return 'No se puede responder a ese mensaje.';
  if (message.includes('ntfy')) return 'No se pudo contactar con ntfy. Vuelve a intentarlo.';
  if (message.includes('timeout') || message.includes('timed out')) {
    return 'La conexión tardó demasiado. Vuelve a intentarlo.';
  }
  if (message.includes('invalid login credentials')) return 'Correo o contraseña incorrectos.';
  if (message.includes('user already registered') || message.includes('already been registered')) {
    return 'Ya existe una cuenta con ese correo.';
  }
  if (message.includes('password should be') || message.includes('weak password')) {
    return 'La contraseña es demasiado débil.';
  }
  if (message.includes('rate limit') || message.includes('too many requests')) {
    return 'Demasiados intentos. Espera un momento y vuelve a probar.';
  }
  if (message.includes('network request failed') || message.includes('failed to fetch')) {
    return 'Sin conexión. Revisa tu internet y vuelve a intentarlo.';
  }
  return 'Algo salió mal. Vuelve a intentarlo.';
}

export type ErrorKind = 'offline' | 'session' | 'permission' | 'server' | 'generic';

/** Groups an error into the few situations the UI explains differently. */
export function errorKind(error: unknown): ErrorKind {
  if (typeof error !== 'object' || error === null) return 'generic';
  const e = error as { message?: unknown; status?: unknown; statusCode?: unknown; code?: unknown };
  const message = String(e.message ?? '').toLowerCase();
  const status = Number(e.status ?? e.statusCode);
  if (
    message.includes('network request failed') ||
    message.includes('failed to fetch') ||
    message.includes('timed out') ||
    message.includes('timeout')
  )
    return 'offline';
  if (message.includes('jwt expired') || message.includes('invalid jwt') || status === 401)
    return 'session';
  if (
    message.includes('row-level security') ||
    message.includes('permission denied') ||
    status === 403
  )
    return 'permission';
  if (status >= 500 || status === 429 || /^PGRST00[0-3]$/.test(String(e.code ?? '')))
    return 'server';
  return 'generic';
}
