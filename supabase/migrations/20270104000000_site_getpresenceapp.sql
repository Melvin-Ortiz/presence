-- The public site moves from GitHub Pages to https://getpresenceapp.com (Hostinger), because the
-- repository becomes private on 2027-01-01 and GitHub Pages does not serve private repositories
-- on the free plan. Branded e-mails load the logo from the site, so private.email_html must point
-- to the new address. The function is rewritten from its current definition, so nothing else in
-- it changes.
do $$
declare
  def text;
begin
  select pg_get_functiondef('private.email_html(text, text)'::regprocedure) into def;
  if position('https://melvin-ortiz.github.io/presence' in def) = 0 then
    raise notice 'private.email_html no longer uses the GitHub Pages address; nothing to change';
    return;
  end if;
  execute replace(def, 'https://melvin-ortiz.github.io/presence', 'https://getpresenceapp.com');
end;
$$;
