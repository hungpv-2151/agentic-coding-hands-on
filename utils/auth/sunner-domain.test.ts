import { describe, it, expect } from "vitest";
import {
  AUTH_ERROR_DOMAIN,
  AUTH_ERROR_PARAM,
  SUNNER_EMAIL_DOMAIN,
  isSunnerEmail,
} from "./sunner-domain";

/**
 * The login domain rule. This predicate is one of three enforcement points and
 * the only one a unit test can reach — the other two are Google's `hd` hint and
 * the `profiles_email_is_sunner` CHECK constraint. The SQL function
 * `public.is_allowed_sunner_email` must agree with every case below.
 */
describe("isSunnerEmail", () => {
  it("accepts a Sun* address", () => {
    expect(isSunnerEmail("pham.van.hung@sun-asterisk.com")).toBe(true);
  });

  it("is case-insensitive and tolerates surrounding whitespace", () => {
    expect(isSunnerEmail("  Pham.Van.Hung@Sun-Asterisk.COM ")).toBe(true);
  });

  it.each([
    ["a personal address", "someone@gmail.com"],
    ["a lookalike parent domain", "someone@asterisk.com"],
    ["a subdomain", "someone@mail.sun-asterisk.com"],
    ["the domain as a prefix of another", "someone@sun-asterisk.com.attacker.io"],
    ["the domain only in the local part", "sun-asterisk.com@gmail.com"],
    ["a bare domain with no local part", "@sun-asterisk.com"],
  ])("rejects %s", (_label, email) => {
    expect(isSunnerEmail(email)).toBe(false);
  });

  it.each([null, undefined, ""])("rejects %s", (value) => {
    expect(isSunnerEmail(value)).toBe(false);
  });

  it("exposes the domain and the callback's query-param contract", () => {
    // The toast keys off these exact values; drift here silently stops the
    // rejection message from ever rendering.
    expect(SUNNER_EMAIL_DOMAIN).toBe("sun-asterisk.com");
    expect(AUTH_ERROR_PARAM).toBe("auth_error");
    expect(AUTH_ERROR_DOMAIN).toBe("domain");
  });
});
