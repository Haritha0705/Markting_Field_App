import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import envConfig from './config/env.config';
import { ENV_FILE } from './config/app-env';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserModule } from './modules/users/user.module';
import { AuthModule } from './modules/auth/auth.module';
import { ClientsModule } from './modules/clients/clients.module';
import { dataSourceOptions } from './db/data-source';
import { AuditModule } from './modules/audit/audit.module';
import { MailModule } from './common/mail/mail.module';
import { StorageModule } from './common/storage/storage.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ENV_FILE,
      load: [envConfig],
    }),

    TypeOrmModule.forRootAsync(dataSourceOptions),

    StorageModule,

    AuditModule,

    MailModule,

    UserModule,

    AuthModule,

    ClientsModule,
  ],
})
export class AppModule {}
