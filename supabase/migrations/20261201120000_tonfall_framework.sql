-- Tonfall-Framework je Person: Variationskarte, Spielraum, Spuren, Pruefung.
-- null heisst: aus. Gelesen nur von der Edge Function (Service-Role).
alter table signal_layer.user_asset_settings
  add column if not exists tonfall_framework jsonb;
