import { RedisModule } from '@nestjs-modules/ioredis';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';

import { RedisModule as LocalRedisModule } from '@/core/redis/redis.module';
import { AuthController } from '@/modules/auth/auth.controller';
import { AuthService } from '@/modules/auth/auth.service';
import { RefreshToken } from '@/modules/auth/entity/refresh-token.entity';
import { RefreshTokenService } from '@/modules/auth/refresh-token.service';
import { RevocationService } from '@/modules/auth/revocation.service';
import { GoogleStrategy } from '@/modules/auth/strategies/google.strategy';
import { JwtStrategy } from '@/modules/auth/strategies/jwt.strategy';
import { JwtRefreshStrategy } from '@/modules/auth/strategies/jwtRefreshStrategy';
import { UserModule } from '@/modules/user/user.module';
import { TypeOrmModule } from '@nestjs/typeorm';

@Module({
  imports: [
    UserModule,
    ConfigModule,
    TypeOrmModule.forFeature([RefreshToken]),
    LocalRedisModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: async (cs: ConfigService) => ({
        secret: cs.get<string>('JWT_SECRET'),
        signOptions: {
          //  expiresIn: '15m'
          expiresIn:
            parseInt(cs.get<string>('ACCESS_TTL_MS') || '900000') / 1000,
        },
      }),
    }),
    PassportModule.register({ defaultStrategy: 'jwt' }),
    RedisModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (cs: ConfigService) => {
        const host = cs.get<string>('REDIS_HOST', '127.0.0.1');
        const port = cs.get<string>('REDIS_PORT', '6379');
        const password = cs.get<string>('REDIS_PASSWORD');
        const url = password
          ? `redis://:${password}@${host}:${port}`
          : `redis://${host}:${port}`;
        return { type: 'single', url };
      },
    }),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    GoogleStrategy,
    JwtStrategy,
    RevocationService,
    RefreshTokenService,
    JwtRefreshStrategy,
  ],
  exports: [AuthService, RevocationService, RefreshTokenService],
})
export class AuthModule {}
