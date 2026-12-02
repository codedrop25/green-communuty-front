import { apiRequest, jsonBody, sessionRequest, withSessionLock } from "./client";

export type User = {
  user_id: number;
  user_email: string;
  user_nickname: string;
  user_role: "USER" | "ADMIN";
  user_status: number;
  user_created_at: string;
};

export const authApi = {
  sendEmailCode: (email: string) =>
    apiRequest<{ message: string }>("/auth/email/send", jsonBody("POST", { email: email.trim() })),
  verifyEmailCode: (email: string, code: string) =>
    apiRequest<{ message: string }>("/auth/email/verify", jsonBody("POST", { email: email.trim(), code })),
  me: () => apiRequest<User>("/users/me"),
  login: (email: string, password: string) =>
    withSessionLock(() =>
      apiRequest("/auth/login", jsonBody("POST", { email, password })),
    ),
  signup: (email: string, password: string, nickname: string) =>
    apiRequest<User>(
      "/auth/signup",
      jsonBody("POST", {
        user_email: email,
        user_password: password,
        user_nickname: nickname,
      }),
    ),
  logout: () =>
    withSessionLock(() => apiRequest("/auth/logout", { method: "POST" })),
  withdraw: (reason: string) => {
    const value = reason.trim();
    if (!value || value.length > 255)
      return Promise.reject(new Error("탈퇴 사유를 1~255자로 입력해주세요."));
    return sessionRequest<{ message: string }>(
      "/users/me/withdraw",
      jsonBody("PATCH", { user_withdrawal_reason: value }),
    );
  },
  update: (nickname: string) =>
    apiRequest<User>(
      "/users/me",
      jsonBody("PATCH", { user_nickname: nickname }),
    ),
};
