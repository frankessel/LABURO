import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, beforeEach } from "vitest";
import { useAppStore } from "./useAppStore";

describe("manual authentication", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("registers a user and requires email confirmation before login", () => {
    const { result } = renderHook(() => useAppStore());

    let registrationResult: { ok: boolean; error?: string; requiresVerification?: boolean } | undefined;

    act(() => {
      registrationResult = result.current.registerUser({
        firstName: "Juan",
        lastName: "Pérez",
        email: "juan@empresa.com",
        password: "123456",
      });
    });

    expect(registrationResult).toMatchObject({
      ok: true,
      requiresVerification: true,
    });

    let loginResult = false;

    act(() => {
      loginResult = result.current.loginWithCredentials("juan@empresa.com", "123456");
    });

    expect(loginResult).toBe(false);

    const verificationCode = result.current.getPendingVerificationCode("juan@empresa.com");
    expect(verificationCode).toBeTruthy();

    let confirmed = false;

    act(() => {
      confirmed = result.current.confirmUserRegistration("juan@empresa.com", verificationCode ?? "");
    });

    expect(confirmed).toBe(true);

    act(() => {
      loginResult = result.current.loginWithCredentials("juan@empresa.com", "123456");
    });

    expect(loginResult).toBe(true);
    expect(result.current.user).toMatchObject({
      firstName: "Juan",
      lastName: "Pérez",
      email: "juan@empresa.com",
    });
  });

  it("rejects duplicate emails during registration", () => {
    const { result } = renderHook(() => useAppStore());

    act(() => {
      result.current.registerUser({
        firstName: "Ana",
        lastName: "García",
        email: "ana@empresa.com",
        password: "abcdef",
      });
    });

    let secondRegistration: { ok: boolean; error?: string } | undefined;

    act(() => {
      secondRegistration = result.current.registerUser({
        firstName: "Ana",
        lastName: "Otro",
        email: "ana@empresa.com",
        password: "123456",
      });
    });

    expect(secondRegistration).toEqual({
      ok: false,
      error: "Ya existe una cuenta con ese correo electrónico.",
    });
  });
});
