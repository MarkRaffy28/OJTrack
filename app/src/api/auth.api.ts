import {
  ChangePasswordRequest,
  ChangePasswordRequestSchema,
  CommonRegistrationRequest,
  CommonRegistrationRequestSchema,
  ForgotPasswordRequest,
  ForgotPasswordRequestSchema,
  LoginRequest,
  LoginRequestSchema,
  LoginResponseSchema,
  SendEmailLinkResponseSchema,
  StudentRegistrationRequest,
  StudentRegistrationRequestSchema,
} from "@/schemas/auth.schema";
import { UserResponseSchema } from "@/schemas/user.schema";
import { get, patch, post } from "./request.api";

export const login = async (data: LoginRequest) =>
  post("/auth/login", data, LoginRequestSchema, LoginResponseSchema);

export const me = async () => get("auth/me", UserResponseSchema);

export const registerStudent = async (data: StudentRegistrationRequest) =>
  post(
    "/auth/register/student",
    data,
    StudentRegistrationRequestSchema,
    UserResponseSchema,
  );

export const registerSupervisor = async (data: CommonRegistrationRequest) =>
  post(
    "/auth/register/supervisor",
    data,
    CommonRegistrationRequestSchema,
    UserResponseSchema,
  );

export const changePassword = async (data: ChangePasswordRequest) =>
  patch("/auth/password", data, ChangePasswordRequestSchema);

export const sendEmailVerificationLink = async () =>
  post("/auth/email/verification-link", undefined, undefined, SendEmailLinkResponseSchema);

export const sendPasswordResetLink = async (data: ForgotPasswordRequest) =>
  post("/auth/password/forgot", data, ForgotPasswordRequestSchema, SendEmailLinkResponseSchema);