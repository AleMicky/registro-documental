export interface MyTwoFactorCredential {
  id: string;
  label: string;
  createdAt: string | null;
}

export interface MyTwoFactorStatus {
  enabled: boolean;
  setupRequired: boolean;
  credentials: MyTwoFactorCredential[];
  accountConsoleUrl: string;
  adminApiAvailable: boolean;
}

export interface MyProfileGroup {
  id: string;
  name: string;
  path: string;
}

export interface MyProfileResponse {
  user: {
    sub: string;
    username: string;
    email: string;
    name: string;
    roles: string[];
  };
  firstName: string;
  lastName: string;
  emailVerified: boolean;
  createdAt: string | null;
  groups: MyProfileGroup[];
  twoFactor: MyTwoFactorStatus;
}
