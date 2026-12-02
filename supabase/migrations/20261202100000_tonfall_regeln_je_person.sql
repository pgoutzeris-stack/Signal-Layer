-- LinkedIn-Regeln (Handwerk) und Caption-Regeln (Laenge, Sprache, Formatierung)
-- je Person. Leer bzw. null heisst: der bisherige Standard gilt.
alter table signal_layer.user_asset_settings
  add column if not exists linkedin_regeln text not null default '',
  add column if not exists caption_regeln jsonb;
