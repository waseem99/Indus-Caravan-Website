import * as migration_20261219_143021_initial from './20261219_143021_initial';

export const migrations = [
  {
    up: migration_20261219_143021_initial.up,
    down: migration_20261219_143021_initial.down,
    name: '20261219_143021_initial'
  },
];
