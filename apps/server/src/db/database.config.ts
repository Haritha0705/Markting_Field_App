import { ConfigModule, ConfigService } from '@nestjs/config';
import { DataSource } from 'typeorm';
import { buildDataSourceOptions } from './data-source';
import { ENV_FILE } from '../config/app-env';

ConfigModule.forRoot({
  isGlobal: true,
  envFilePath: ENV_FILE,
});

export default new DataSource(buildDataSourceOptions(new ConfigService()));
