-- Branded HTML e-mails. Every message sent through private.send_email now goes out with the Presence
-- header (logo), readable typography and a team signature, plus the plain text as a fallback.
-- Callers do not change: they still pass a plain-text body, and the old closing lines
-- ("— Equipo de Presence", "Este correo es automático.") are replaced by the signature block.
-- The logo is served from the public site (site/brand/logo-email.png, GitHub Pages).

create function private.html_escape(t text) returns text
language sql immutable set search_path = '' as $$
  select replace(replace(replace(replace(coalesce(t, ''), '&', '&amp;'), '<', '&lt;'), '>', '&gt;'),
                 '"', '&quot;');
$$;
revoke all on function private.html_escape(text) from public;

create function private.email_html(title text, body text) returns text
language plpgsql immutable set search_path = '' as $$
declare
  site text := 'https://melvin-ortiz.github.io/presence';
  clean text;
  paragraphs text := '';
  p text;
  preheader text;
  tpl text;
begin
  clean := btrim(regexp_replace(coalesce(body, ''),
    E'(— Equipo de Presence|Este correo es automático\\.)', '', 'g'), E' \n');
  preheader := left(regexp_replace(clean, E'\\s+', ' ', 'g'), 110);

  for p in select btrim(x, E' \n') from regexp_split_to_table(clean, E'\n{2,}') as x loop
    continue when p = '';
    if p like 'Lo que nos contaste:%' then
      paragraphs := paragraphs ||
        '<p style="margin:0 0 6px;font-size:13px;font-weight:600;color:#475569;">Lo que nos contaste</p>' ||
        '<div style="margin:0 0 18px;padding:12px 16px;background:#f1f5f9;border-left:3px solid #4f46e5;' ||
        'border-radius:6px;font-size:14px;line-height:1.55;color:#334155;">' ||
        replace(private.html_escape(btrim(substr(p, length('Lo que nos contaste:') + 1), E' \n')),
                E'\n', '<br>') || '</div>';
    else
      paragraphs := paragraphs ||
        '<p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#0f172a;">' ||
        replace(private.html_escape(p), E'\n', '<br>') || '</p>';
    end if;
  end loop;

  tpl := '<!doctype html><html lang="es"><head><meta charset="utf-8">' ||
    '<meta name="viewport" content="width=device-width,initial-scale=1">' ||
    '<meta name="color-scheme" content="light only"><title>{{TITLE}}</title></head>' ||
    '<body style="margin:0;padding:0;background:#f7f7fb;">' ||
    '<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">{{PRE}}</div>' ||
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f7f7fb;">' ||
    '<tr><td align="center" style="padding:28px 12px;">' ||
    '<table role="presentation" width="560" cellpadding="0" cellspacing="0" ' ||
    'style="width:100%;max-width:560px;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;' ||
    'overflow:hidden;font-family:-apple-system,''Segoe UI'',Roboto,Helvetica,Arial,sans-serif;">' ||
    '<tr><td style="height:4px;background:#4f46e5;font-size:0;line-height:0;">&nbsp;</td></tr>' ||
    '<tr><td style="padding:24px 32px 0;"><table role="presentation" cellpadding="0" cellspacing="0"><tr>' ||
    '<td style="padding-right:12px;"><img src="{{SITE}}/brand/logo-email.png" width="48" height="48" ' ||
    'alt="Presence" style="display:block;border:0;"></td>' ||
    '<td style="font-size:20px;font-weight:700;color:#0f172a;letter-spacing:-0.2px;">Presence</td>' ||
    '</tr></table></td></tr>' ||
    '<tr><td style="padding:22px 32px 8px;">' ||
    '<h1 style="margin:0 0 18px;font-size:22px;line-height:1.3;color:#0f172a;">{{TITLE}}</h1>' ||
    '{{BODY}}</td></tr>' ||
    '<tr><td style="padding:8px 32px 28px;">' ||
    '<p style="margin:0;font-size:15px;line-height:1.5;color:#0f172a;">Un abrazo,<br>' ||
    '<strong>Equipo de Presence</strong></p></td></tr>' ||
    '<tr><td style="padding:18px 32px;background:#f8fafc;border-top:1px solid #e2e8f0;' ||
    'font-size:12px;line-height:1.6;color:#64748b;">' ||
    '<a href="{{SITE}}/ayuda/" style="color:#4f46e5;text-decoration:none;">Centro de ayuda</a>' ||
    ' &nbsp;·&nbsp; ' ||
    '<a href="{{SITE}}/estado/" style="color:#4f46e5;text-decoration:none;">Estado del servicio</a><br>' ||
    'Recibes este mensaje porque usas Presence o nos escribiste para pedir ayuda.' ||
    '</td></tr></table></td></tr></table></body></html>';

  -- The body goes in last so text typed by a person is never scanned for placeholders.
  return replace(replace(replace(replace(tpl,
    '{{TITLE}}', private.html_escape(title)),
    '{{PRE}}', private.html_escape(preheader)),
    '{{SITE}}', site),
    '{{BODY}}', paragraphs);
end;
$$;
revoke all on function private.email_html(text, text) from public;

create or replace function private.send_email(to_email text, subject text, body text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  api_key text := (select value from private.ops_config where key = 'brevo_api_key');
  from_email text := (select value from private.ops_config where key = 'support_from_email');
  from_name text := coalesce((select value from private.ops_config where key = 'support_from_name'),
                             'Presence');
begin
  if api_key is null or from_email is null or to_email is null
     or to_regnamespace('net') is null then
    return false;
  end if;
  execute 'select net.http_post(url := $1, body := $2::jsonb, headers := $3::jsonb)'
    using 'https://api.brevo.com/v3/smtp/email',
          jsonb_build_object(
            'sender', jsonb_build_object('name', from_name, 'email', from_email),
            'to', jsonb_build_array(jsonb_build_object('email', to_email)),
            'subject', left(subject, 150),
            'htmlContent', private.email_html(left(subject, 150), body),
            'textContent', body),
          jsonb_build_object('api-key', api_key, 'Content-Type', 'application/json',
                             'Accept', 'application/json');
  return true;
end;
$$;
revoke all on function private.send_email(text, text, text) from public;
