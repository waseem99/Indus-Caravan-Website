import * as migration_20261219_141302_initial from './20261219_141302_initial';

export const migrations = [
  {
    up: migration_20261219_141302_initial.up,
    down: migration_20261219_141302_initial.down,
    name: '20261219_141302_initial'
  },
];
