export const APP = {
  name: 'JH SlideCraft',
  company: 'JH Soft Corporation',
  version: '1.3.10',
  buildChannel: __BUILD_CHANNEL__,
  tagline: 'Editable decks, quietly made.',
  repoUrl: 'https://github.com/reviewtopperjhanik-a11y/jh-slidecraft',
  releasesUrl: 'https://github.com/reviewtopperjhanik-a11y/jh-slidecraft/releases',
  issuesUrl: 'https://github.com/reviewtopperjhanik-a11y/jh-slidecraft/issues',
  year: new Date().getFullYear(),
} as const;

export const APP_VERSION = APP.version;
