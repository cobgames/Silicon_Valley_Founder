/**
 * 平台抽象层 - 核心接口定义
 *
 * 目的：为跨平台做准备，抽象所有平台相关 API
 * 支持：Web (Supabase) → Mobile (React Native) → Desktop (Tauri)
 */

// ============================================================================
// 用户相关类型
// ============================================================================

export interface User {
  id: string;
  email?: string;
  phone?: string;
  displayName?: string;
  provider?: AuthProvider;
  region?: ReleaseRegion;
  username?: string;
  avatar_url?: string;
  created_at: string;
  updated_at: string;
}

export type ReleaseRegion = 'cn' | 'global';
export type AuthProvider = 'supabase' | 'sms' | 'wechat' | 'apple' | 'email_test' | 'one_click';
export type OneClickChannel = 'h5' | 'ios';
export type WechatAuthChannel = 'h5' | 'pc' | 'ios';

export interface Session {
  access_token: string;
  refresh_token: string;
  user: User;
  expires_at: number;
  authProvider?: AuthProvider;
  region?: ReleaseRegion;
}

export interface CreateUserDto {
  email: string;
  password: string;
  username?: string;
}

export interface UpdateUserDto {
  username?: string;
  avatar_url?: string;
}

// ============================================================================
// 游戏相关类型
// ============================================================================

export interface Game {
  id: string;
  user_id: string;
  project_id: string;
  name: string;
  description?: string;
  config: any; // 游戏配置 JSON
  is_public: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateGameDto {
  user_id: string;
  project_id: string;
  name: string;
  description?: string;
  config: any;
  is_public?: boolean;
}

export interface UpdateGameDto {
  name?: string;
  description?: string;
  config?: any;
  is_public?: boolean;
}

export interface GameFilters {
  user_id?: string;
  project_id?: string;
  is_public?: boolean;
  limit?: number;
  offset?: number;
}

// ============================================================================
// 内容相关类型
// ============================================================================

export interface Content {
  id: string;
  game_id: string;
  type: 'card' | 'image' | 'story';
  data: any;
  created_at: string;
}

export interface CreateContentDto {
  game_id: string;
  type: 'card' | 'image' | 'story';
  data: any;
}

// ============================================================================
// 数据库接口
// ============================================================================

export interface IDatabase {
  // 用户管理
  getUser(id: string): Promise<User>;
  getUserByEmail(email: string): Promise<User | null>;
  createUser(data: CreateUserDto): Promise<User>;
  updateUser(id: string, data: UpdateUserDto): Promise<User>;
  deleteUser(id: string): Promise<void>;

  // 游戏管理
  getGame(id: string): Promise<Game>;
  listGames(filters: GameFilters): Promise<Game[]>;
  createGame(data: CreateGameDto): Promise<Game>;
  updateGame(id: string, data: UpdateGameDto): Promise<Game>;
  deleteGame(id: string): Promise<void>;

  // 内容管理
  getContent(id: string): Promise<Content>;
  listContent(game_id: string): Promise<Content[]>;
  createContent(data: CreateContentDto): Promise<Content>;
  deleteContent(id: string): Promise<void>;
}

// ============================================================================
// 存储接口
// ============================================================================

export interface IStorage {
  /**
   * 上传文件
   * @param file 文件内容（Buffer 或 Blob）
   * @param path 存储路径（如 'images/card-123.png'）
   * @returns 文件路径
   */
  upload(file: Buffer | Blob, path: string): Promise<string>;

  /**
   * 下载文件
   * @param path 文件路径
   * @returns 文件内容
   */
  download(path: string): Promise<Buffer | Blob>;

  /**
   * 删除文件
   * @param path 文件路径
   */
  delete(path: string): Promise<void>;

  /**
   * 获取文件公开 URL
   * @param path 文件路径
   * @returns 公开访问 URL
   */
  getUrl(path: string): Promise<string>;

  /**
   * 列出目录下的文件
   * @param prefix 目录前缀
   * @returns 文件路径列表
   */
  list(prefix: string): Promise<string[]>;
}

// ============================================================================
// 认证接口
// ============================================================================

export interface IAuth {
  /**
   * 用户注册
   */
  signUp(email: string, password: string): Promise<User>;

  /**
   * 用户登录
   */
  signIn(email: string, password: string): Promise<Session>;

  /**
   * 用户登出
   */
  signOut(): Promise<void>;

  /**
   * 获取当前用户
   */
  getCurrentUser(): Promise<User | null>;

  /**
   * 刷新 Token
   */
  refreshSession(): Promise<Session>;

  /**
   * 验证 Token
   */
  verifyToken(token: string): Promise<User>;

  /**
   * 重置密码
   */
  resetPassword(email: string): Promise<void>;

  /**
   * 更新密码
   */
  updatePassword(newPassword: string): Promise<void>;

  /**
   * 获取认证配置
   */
  getAuthConfig(): Promise<AuthConfig>;

  /**
   * 发送短信验证码（中国区）
   */
  sendSmsCode(phone: string): Promise<SmsSendResponse>;

  /**
   * 短信验证码登录（中国区）
   */
  signInWithSms(phone: string, code: string): Promise<Session>;

  /**
   * 获取微信登录链接（中国区）
   */
  getWechatAuthUrl(
    redirectUri?: string,
    channel?: WechatAuthChannel,
  ): Promise<WechatAuthUrlResponse>;

  /**
   * 微信回调换取会话（中国区）
   */
  signInWithWechat(
    code: string,
    state?: string,
    options?: { channel?: WechatAuthChannel; traceId?: string },
  ): Promise<Session>;

  /**
   * Apple 登录（中国区 iOS）
   */
  signInWithApple(identityToken: string, authorizationCode?: string): Promise<Session>;

  /**
   * 获取一键登录预授权信息（中国区）
   */
  getOneClickPreauth(channel: OneClickChannel): Promise<OneClickPreauthResponse>;

  /**
   * 一键登录（中国区）
   */
  signInWithOneClick(input: OneClickVerifyRequest): Promise<Session>;

  /**
   * Supabase 会话换取平台会话（海外区）
   */
  exchangeSupabaseSession(accessToken: string, refreshToken?: string): Promise<Session>;
}

// ============================================================================
// 平台接口（统一入口）
// ============================================================================

export interface IPlatform {
  type: 'web' | 'mobile' | 'desktop';
  database: IDatabase;
  storage: IStorage;
  auth: IAuth;
}

// ============================================================================
// 配置类型
// ============================================================================

export interface PlatformConfig {
  type: 'web' | 'mobile' | 'desktop';
  backend: 'supabase' | 'postgres';
  region?: ReleaseRegion;
  authStrategy?: 'supabase' | 'cn';
  supabase?: {
    url: string;
    anonKey: string;
  };
  postgres?: {
    host: string;
    port: number;
    database: string;
    user: string;
    password: string;
  };
}

export interface AuthConfig {
  region: ReleaseRegion;
  methods: {
    emailPassword: boolean;
    sms: boolean;
    wechat: boolean;
    apple: boolean;
    oneClick: boolean;
  };
  hints?: {
    smsCountryCode?: string;
    wechatMode?: 'oauth' | 'qr' | 'adaptive';
    wechatEnabledOnH5?: boolean;
    appleEnabledOnIos?: boolean;
    emailTestOnly?: boolean;
    oneClickEnabledOnH5?: boolean;
    oneClickEnabledOnIos?: boolean;
  };
}

export interface SmsSendResponse {
  sent: boolean;
  expiresInSec: number;
  devCode?: string;
}

export interface WechatAuthUrlResponse {
  mode: 'oauth' | 'qr' | 'app';
  state: string;
  traceId?: string;
  url?: string;
  sdkPayload?: Record<string, unknown>;
}

export interface OneClickPreauthResponse {
  vendor: 'aliyun' | 'mock';
  traceId: string;
  expiresInSec: number;
  credentialToken?: string;
  sdkPayload?: Record<string, unknown>;
}

export interface OneClickVerifyRequest {
  credentialToken: string;
  traceId: string;
  channel: OneClickChannel;
}
