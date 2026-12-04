import { z } from "zod";
import { userSchema } from "@/entities/user";
import { fetchJson } from "@/shared/api/http";
import type { LoginValues, RegisterValues } from "./schemas";

const authResponse = z.object({ user: userSchema });
const post = (body: unknown): RequestInit => ({
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

export const login = (values: LoginValues) => fetchJson("/api/auth/login", authResponse, post(values));

export const register = ({ phone, ...rest }: RegisterValues) =>
  fetchJson("/api/auth/register", authResponse, post({ ...rest, phone: phone || undefined }));

export const logout = () => fetchJson("/api/auth/logout", z.object({ ok: z.boolean() }), { method: "POST" });
