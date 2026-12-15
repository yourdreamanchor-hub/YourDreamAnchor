import * as migration_20261008_155138_initial from './20261008_155138_initial';
import * as migration_20261008_173324_inquiry_ip_hash from './20261008_173324_inquiry_ip_hash';
import * as migration_20261008_183949_whatsapp_settings from './20261008_183949_whatsapp_settings';
import * as migration_20261009_060538_cms_editor_controls from './20261009_060538_cms_editor_controls';
import * as migration_20261009_135015_youtube_films from './20261009_135015_youtube_films';
import * as migration_20261009_150226_social_feedback from './20261009_150226_social_feedback';
import * as migration_20261009_222548_seo_city_pages from './20261009_222548_seo_city_pages';
import * as migration_20261019_214116_hero_mehendi_film from './20261019_214116_hero_mehendi_film';
import * as migration_20261210_101715_reel_categories from './20261210_101715_reel_categories';
import * as migration_20261210_102948_hero_sufi_film from './20261210_102948_hero_sufi_film';
import * as migration_20261210_104332_about_portrait_scroll from './20261210_104332_about_portrait_scroll';
import * as migration_20261210_112014_game_reels from './20261210_112014_game_reels';
import * as migration_20261210_115508_remove_portrait_wide from './20261210_115508_remove_portrait_wide';
import * as migration_20261215_102302_hero_haldi_films from './20261215_102302_hero_haldi_films';
import * as migration_20261215_121541_blog_posts from './20261215_121541_blog_posts';

export const migrations = [
  {
    up: migration_20261008_155138_initial.up,
    down: migration_20261008_155138_initial.down,
    name: '20261008_155138_initial',
  },
  {
    up: migration_20261008_173324_inquiry_ip_hash.up,
    down: migration_20261008_173324_inquiry_ip_hash.down,
    name: '20261008_173324_inquiry_ip_hash',
  },
  {
    up: migration_20261008_183949_whatsapp_settings.up,
    down: migration_20261008_183949_whatsapp_settings.down,
    name: '20261008_183949_whatsapp_settings',
  },
  {
    up: migration_20261009_060538_cms_editor_controls.up,
    down: migration_20261009_060538_cms_editor_controls.down,
    name: '20261009_060538_cms_editor_controls',
  },
  {
    up: migration_20261009_135015_youtube_films.up,
    down: migration_20261009_135015_youtube_films.down,
    name: '20261009_135015_youtube_films',
  },
  {
    up: migration_20261009_150226_social_feedback.up,
    down: migration_20261009_150226_social_feedback.down,
    name: '20261009_150226_social_feedback',
  },
  {
    up: migration_20261009_222548_seo_city_pages.up,
    down: migration_20261009_222548_seo_city_pages.down,
    name: '20261009_222548_seo_city_pages',
  },
  {
    up: migration_20261019_214116_hero_mehendi_film.up,
    down: migration_20261019_214116_hero_mehendi_film.down,
    name: '20261019_214116_hero_mehendi_film',
  },
  {
    up: migration_20261210_101715_reel_categories.up,
    down: migration_20261210_101715_reel_categories.down,
    name: '20261210_101715_reel_categories',
  },
  {
    up: migration_20261210_102948_hero_sufi_film.up,
    down: migration_20261210_102948_hero_sufi_film.down,
    name: '20261210_102948_hero_sufi_film',
  },
  {
    up: migration_20261210_104332_about_portrait_scroll.up,
    down: migration_20261210_104332_about_portrait_scroll.down,
    name: '20261210_104332_about_portrait_scroll',
  },
  {
    up: migration_20261210_112014_game_reels.up,
    down: migration_20261210_112014_game_reels.down,
    name: '20261210_112014_game_reels',
  },
  {
    up: migration_20261210_115508_remove_portrait_wide.up,
    down: migration_20261210_115508_remove_portrait_wide.down,
    name: '20261210_115508_remove_portrait_wide',
  },
  {
    up: migration_20261215_102302_hero_haldi_films.up,
    down: migration_20261215_102302_hero_haldi_films.down,
    name: '20261215_102302_hero_haldi_films',
  },
  {
    up: migration_20261215_121541_blog_posts.up,
    down: migration_20261215_121541_blog_posts.down,
    name: '20261215_121541_blog_posts'
  },
];
