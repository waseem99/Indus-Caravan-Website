import * as migration_20261219_143021_initial from './20261219_143021_initial';
import * as migration_20261219_151348_operations from './20261219_151348_operations';

export const migrations = [
  {
    up: migration_20261219_143021_initial.up,
    down: migration_20261219_143021_initial.down,
    name: '20261219_143021_initial',
  },
  {
    up: migration_20261219_151348_operations.up,
    down: migration_20261219_151348_operations.down,
    name: '20261219_151348_operations'
  },
];
