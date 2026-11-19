-- Underground Archive: a sixth storefront theme.
alter table public.store_settings drop constraint if exists store_settings_theme_check;
alter table public.store_settings add constraint store_settings_theme_check
  check (theme in ('vintage_editorial', 'minimal_streetwear', 'playful_thrift', 'y2k_archive', 'indie_sleaze', 'underground_archive'));
