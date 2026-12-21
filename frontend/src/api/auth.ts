import { apiClient } from "./client";

export interface AuthUser {
  id: string;
  email: string;
  role: string;
  is_admin: boolean;
  is_verified?: boolean;
  organization_id: string;
  organization_name: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: AuthUser;
}

export interface RegisterResponse {
  verification_required: boolean;
  email: string;
  email_sent: boolean;
  message: string;
  dev_verification_code?: string;
}

export interface RegisteredUserRecord {
  id: string;
  email: string;
  organization_name: string;
  organization_id: string;
  role: string;
  is_verified: boolean;
  is_active: boolean;
  created_at: string | null;
}

function storeSession(data: AuthResponse) {
  if (typeof window !== "undefined") {
    localStorage.setItem("token", data.access_token);
    localStorage.setItem("privguard_user", JSON.stringify(data.user));
  }
}

export const authApi = {
  login: async (email: string, password: string, rememberMe = false): Promise<AuthResponse> => {
    const params = new URLSearchParams();
    params.append("username", email.trim());
    params.append("password", password);
    params.append("remember_me", rememberMe ? "true" : "false");
    const { data } = await apiClient.post<AuthResponse>("/auth/login", params, {
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
    });
    storeSession(data);
    return data;
  },

  forgotPassword: async (email: string): Promise<{ message: string; dev_reset_code?: string }> => {
    const { data } = await apiClient.post("/auth/forgot-password", { email: email.trim() });
    return data;
  },

  resetPassword: async (email: string, code: string, newPassword: string): Promise<{ message: string }> => {
    const { data } = await apiClient.post("/auth/reset-password", {
      email: email.trim(),
      code: code.trim(),
      new_password: newPassword,
    });
    return data;
  },

  register: async (email: string, password: string, organizationName: string): Promise<RegisterResponse> => {
    const { data } = await apiClient.post<RegisterResponse>("/auth/register", {
      email: email.trim(),
      password,
      organization_name: organizationName.trim(),
    });
    return data;
  },

  verifyEmail: async (email: string, code: string): Promise<AuthResponse> => {
    const { data } = await apiClient.post<AuthResponse>("/auth/verify-email", {
      email: email.trim(),
      code: code.trim(),
    });
    storeSession(data);
    return data;
  },

  resendCode: async (email: string): Promise<{ email_sent: boolean; message: string; dev_verification_code?: string }> => {
    const { data } = await apiClient.post("/auth/resend-code", { email: email.trim() });
    return data;
  },

  me: async (): Promise<AuthUser> => {
    const { data } = await apiClient.get<AuthUser>("/auth/me");
    if (typeof window !== "undefined") {
      localStorage.setItem("privguard_user", JSON.stringify(data));
    }
    return data;
  },

  getAdminUsers: async (): Promise<RegisteredUserRecord[]> => {
    const { data } = await apiClient.get<RegisteredUserRecord[]>("/auth/admin/users");
    return data;
  },

  deleteAdminUser: async (userId: string): Promise<void> => {
    await apiClient.delete(`/auth/admin/users/${userId}`);
  },

  logout: () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem("token");
      localStorage.removeItem("privguard_user");
    }
  },
};
