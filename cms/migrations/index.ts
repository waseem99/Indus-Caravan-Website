import * as migration_20261219_143021_initial from './20261219_143021_initial';
import * as migration_20261219_151348_operations from './20261219_151348_operations';
import * as migration_20261230_082723_journal from './20261230_082723_journal';

export const migrations = [
  {
    up: migration_20261219_143021_initial.up,
    down: migration_20261219_143021_initial.down,
    name: '20261219_143021_initial',
  },
  {
    up: migration_20261219_151348_operations.up,
    down: migration_20261219_151348_operations.down,
    name: '20261219_151348_operations',
  },
  {
    up: migration_20261230_082723_journal.up,
    down: migration_20261230_082723_journal.down,
    name: '20261230_082723_journal'
  },
];
