/**
 * 应用配置（§8.2）。
 * 按 APP_ENV 返回配置；V1.0 无后端，apiBaseUrl=null（数据视角补充的预留位）。
 * 环境来源：APP_ENV 环境变量（EAS build profile 注入），Expo Go 开发默认 development。
 */

export type AppEnv = 'development' | 'staging' | 'production';

export interface AppConfig {
  env: AppEnv;
  appName: string;
  apiBaseUrl: string | null; // 预留配置位，V1.0=null
  enableWeatherApi: boolean; // V1.0=false
  enableCalendar: boolean; // V1.0=false
  logLevel: 'debug' | 'info' | 'warn' | 'error';
}

function readEnv(): AppEnv {
  const raw = process.env.APP_ENV;
  if (raw === 'development' || raw === 'staging' || raw === 'production') {
    return raw;
  }
  // Expo Go 开发默认 development
  return (globalThis as any).__DEV__ ? 'development' : 'production';
}

const CONFIGS: Record<AppEnv, Omit<AppConfig, 'env'>> = {
  development: {
    appName: 'CloudNote (Dev)',
    apiBaseUrl: null,
    enableWeatherApi: false,
    enableCalendar: false,
    logLevel: 'debug',
  },
  staging: {
    appName: 'CloudNote (Staging)',
    apiBaseUrl: null,
    enableWeatherApi: false,
    enableCalendar: false,
    logLevel: 'info',
  },
  production: {
    appName: 'CloudNote',
    apiBaseUrl: null,
    enableWeatherApi: false,
    enableCalendar: false,
    logLevel: 'warn',
  },
};

let cached: AppConfig | null = null;

export function getConfig(): AppConfig {
  if (cached) return cached;
  const env = readEnv();
  cached = { env, ...CONFIGS[env] };
  return cached;
}

/** 测试用：重置配置缓存（换环境时，配合 di.resetDependencies）。 */
export function resetConfig(): void {
  cached = null;
}
