import etherpad from 'eslint-config-etherpad/flat/plugin.js';

export default [
  {
    // Third-party code, not linted.
    ignores: ['static/js/adapter.js'],
  },
  ...etherpad,
];
