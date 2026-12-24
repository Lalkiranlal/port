// How the lettering looks at each stop. Two faces only: a serif for the quiet, human scenes and a sans for the
// technical ones. Size, weight and colour follow the scene; colours are the light in it (moon, glass, lamp).
const serif = (size, weight, ink, accent) => ({ font: "'Newsreader Variable',Georgia,serif", size, weight, ink, accent, track: '-.024em' });
const sans = (size, weight, ink, accent) => ({ font: "'Instrument Sans Variable',system-ui,sans-serif", size, weight, ink, accent, track: '-.04em' });
const MOON = '#f3f1ea', LAMP = '#ffbe6b';

export const looks = {
  intro: serif(7, 300, MOON, LAMP),
  about: serif(4.2, 300, '#e6ebf8', '#b4c5f2'),
  'project-0': sans(4.8, 500, '#eef0f8', LAMP),
  'project-1': serif(4.8, 300, '#e2f1f4', '#93d6e2'),
  'project-2': serif(4.6, 400, '#f5e6c8', '#e9bd7b'),
  'project-3': sans(3.9, 400, '#eaf0ee', '#a5d9cb'),
  'project-4': serif(4.4, 300, '#e6f3ea', '#9ddbb8'),
  'project-5': sans(4.6, 600, '#f6ead9', '#f0b678'),
  'project-6': sans(3.6, 500, '#f2e9d8', '#e2bd84'),
  skills: serif(4.6, 300, '#ebe9f6', '#c0bdf0'),
  education: serif(4.0, 400, '#e4f2ee', '#98d8cd'),
  'role-0': serif(3.6, 300, '#f6ecdf', '#f2c48e'),
  'role-1': serif(4.0, 300, '#f8ecdb', '#f5c385'),
  'role-2': serif(4.4, 300, '#fbeed8', '#f9c27a'),
  contact: serif(6, 300, '#fff4e0', '#ffc16b'),
};
export const styleOf = (id) => { const l = looks[id]; return { '--face': l.font, '--size': l.size, '--title': l.ink, '--accent': l.accent, '--weight': l.weight, '--track': l.track }; };
