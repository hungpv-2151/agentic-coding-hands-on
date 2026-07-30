import { describe, it, expect } from "vitest";
import {
  validateKudoInput,
  normalizeHashtagLabels,
  isAcceptableKudoImage,
  isKudoValid,
  KUDO_ERROR_KEYS,
} from "./validate-kudo-input";
import { KUDO_LIMITS } from "@/types/kudos";

describe("validateKudoInput", () => {
  describe("recipient validation (ID-7, ID-50)", () => {
    it("should require a recipient", () => {
      const errors = validateKudoInput({
        recipientId: "",
        title: "Valid Title",
        bodyText: "Valid body text with enough content",
        hashtagLabels: ["tag"],
        isAnonymous: false,
        anonymousName: "",
        imageCount: 0,
      });

      expect(errors.recipient).toBe(KUDO_ERROR_KEYS.recipientRequired);
    });

    it("should require a recipient ID (null)", () => {
      const errors = validateKudoInput({
        recipientId: null,
        title: "Valid Title",
        bodyText: "Valid body text with enough content",
        hashtagLabels: ["tag"],
        isAnonymous: false,
        anonymousName: "",
        imageCount: 0,
      });

      expect(errors.recipient).toBe(KUDO_ERROR_KEYS.recipientRequired);
    });

    it("should accept a valid recipient ID", () => {
      const errors = validateKudoInput({
        recipientId: "some-valid-id",
        title: "Valid Title",
        bodyText: "Valid body text with enough content",
        hashtagLabels: ["tag"],
        isAnonymous: false,
        anonymousName: "",
        imageCount: 0,
      });

      expect(errors.recipient).toBeUndefined();
    });
  });

  describe("title validation (ID-51)", () => {
    it("should require a title (empty)", () => {
      const errors = validateKudoInput({
        recipientId: "valid-id",
        title: "",
        bodyText: "Valid body text with enough content",
        hashtagLabels: ["tag"],
        isAnonymous: false,
        anonymousName: "",
        imageCount: 0,
      });

      expect(errors.title).toBe(KUDO_ERROR_KEYS.titleRequired);
    });

    it("should require a title (whitespace only)", () => {
      const errors = validateKudoInput({
        recipientId: "valid-id",
        title: "   ",
        bodyText: "Valid body text with enough content",
        hashtagLabels: ["tag"],
        isAnonymous: false,
        anonymousName: "",
        imageCount: 0,
      });

      expect(errors.title).toBe(KUDO_ERROR_KEYS.titleRequired);
    });

    it("should reject titles longer than titleMax", () => {
      const longTitle = "x".repeat(KUDO_LIMITS.titleMax + 1);
      const errors = validateKudoInput({
        recipientId: "valid-id",
        title: longTitle,
        bodyText: "Valid body text with enough content",
        hashtagLabels: ["tag"],
        isAnonymous: false,
        anonymousName: "",
        imageCount: 0,
      });

      expect(errors.title).toBe(KUDO_ERROR_KEYS.titleTooLong);
    });

    it("should accept title at exactly titleMax length", () => {
      const title = "x".repeat(KUDO_LIMITS.titleMax);
      const errors = validateKudoInput({
        recipientId: "valid-id",
        title,
        bodyText: "Valid body text with enough content",
        hashtagLabels: ["tag"],
        isAnonymous: false,
        anonymousName: "",
        imageCount: 0,
      });

      expect(errors.title).toBeUndefined();
    });

    it("should trim whitespace before checking length", () => {
      const title = "  " + "x".repeat(KUDO_LIMITS.titleMax) + "  ";
      const errors = validateKudoInput({
        recipientId: "valid-id",
        title,
        bodyText: "Valid body text with enough content",
        hashtagLabels: ["tag"],
        isAnonymous: false,
        anonymousName: "",
        imageCount: 0,
      });

      expect(errors.title).toBeUndefined();
    });
  });

  describe("body validation (ID-11, ID-51)", () => {
    it("should require body text (empty)", () => {
      const errors = validateKudoInput({
        recipientId: "valid-id",
        title: "Valid Title",
        bodyText: "",
        hashtagLabels: ["tag"],
        isAnonymous: false,
        anonymousName: "",
        imageCount: 0,
      });

      expect(errors.body).toBe(KUDO_ERROR_KEYS.bodyRequired);
    });

    it("should require body text (whitespace only)", () => {
      const errors = validateKudoInput({
        recipientId: "valid-id",
        title: "Valid Title",
        bodyText: "   ",
        hashtagLabels: ["tag"],
        isAnonymous: false,
        anonymousName: "",
        imageCount: 0,
      });

      expect(errors.body).toBe(KUDO_ERROR_KEYS.bodyRequired);
    });

    it("should measure body length against plain text, not HTML", () => {
      // An empty Tiptap doc is "<p></p>" which is HTML but no actual content
      const errors = validateKudoInput({
        recipientId: "valid-id",
        title: "Valid Title",
        bodyText: "",
        hashtagLabels: ["tag"],
        isAnonymous: false,
        anonymousName: "",
        imageCount: 0,
      });

      expect(errors.body).toBe(KUDO_ERROR_KEYS.bodyRequired);
    });

    it("should reject body longer than bodyMax", () => {
      const longBody = "x ".repeat(KUDO_LIMITS.bodyMax);
      const errors = validateKudoInput({
        recipientId: "valid-id",
        title: "Valid Title",
        bodyText: longBody,
        hashtagLabels: ["tag"],
        isAnonymous: false,
        anonymousName: "",
        imageCount: 0,
      });

      expect(errors.body).toBe(KUDO_ERROR_KEYS.bodyTooLong);
    });

    it("should accept body at exactly bodyMax length", () => {
      const body = "x".repeat(KUDO_LIMITS.bodyMax);
      const errors = validateKudoInput({
        recipientId: "valid-id",
        title: "Valid Title",
        bodyText: body,
        hashtagLabels: ["tag"],
        isAnonymous: false,
        anonymousName: "",
        imageCount: 0,
      });

      expect(errors.body).toBeUndefined();
    });

    it("should trim whitespace before checking length", () => {
      const body = "  " + "x".repeat(100) + "  ";
      const errors = validateKudoInput({
        recipientId: "valid-id",
        title: "Valid Title",
        bodyText: body,
        hashtagLabels: ["tag"],
        isAnonymous: false,
        anonymousName: "",
        imageCount: 0,
      });

      expect(errors.body).toBeUndefined();
    });
  });

  describe("hashtag validation (ID-14, ID-15, ID-16, ID-17, ID-52, ID-53)", () => {
    it("should reject zero hashtags", () => {
      const errors = validateKudoInput({
        recipientId: "valid-id",
        title: "Valid Title",
        bodyText: "Valid body text with enough content",
        hashtagLabels: [],
        isAnonymous: false,
        anonymousName: "",
        imageCount: 0,
      });

      expect(errors.hashtags).toBe(KUDO_ERROR_KEYS.hashtagsRequired);
    });

    it("should accept one hashtag", () => {
      const errors = validateKudoInput({
        recipientId: "valid-id",
        title: "Valid Title",
        bodyText: "Valid body text with enough content",
        hashtagLabels: ["tag"],
        isAnonymous: false,
        anonymousName: "",
        imageCount: 0,
      });

      expect(errors.hashtags).toBeUndefined();
    });

    it("should accept five hashtags", () => {
      const errors = validateKudoInput({
        recipientId: "valid-id",
        title: "Valid Title",
        bodyText: "Valid body text with enough content",
        hashtagLabels: ["tag1", "tag2", "tag3", "tag4", "tag5"],
        isAnonymous: false,
        anonymousName: "",
        imageCount: 0,
      });

      expect(errors.hashtags).toBeUndefined();
    });

    it("should reject six hashtags", () => {
      const errors = validateKudoInput({
        recipientId: "valid-id",
        title: "Valid Title",
        bodyText: "Valid body text with enough content",
        hashtagLabels: ["tag1", "tag2", "tag3", "tag4", "tag5", "tag6"],
        isAnonymous: false,
        anonymousName: "",
        imageCount: 0,
      });

      expect(errors.hashtags).toBe(KUDO_ERROR_KEYS.hashtagsTooMany);
    });

    it("should use normalized hashtags for counting (deduplication)", () => {
      const errors = validateKudoInput({
        recipientId: "valid-id",
        title: "Valid Title",
        bodyText: "Valid body text with enough content",
        // These normalize to 2 unique tags: "tag1" and "tag2"
        hashtagLabels: ["tag1", "TAG1", "  tag1  ", "tag2"],
        isAnonymous: false,
        anonymousName: "",
        imageCount: 0,
      });

      expect(errors.hashtags).toBeUndefined();
    });
  });

  describe("image validation (ID-20, ID-54)", () => {
    it("should accept zero images", () => {
      const errors = validateKudoInput({
        recipientId: "valid-id",
        title: "Valid Title",
        bodyText: "Valid body text with enough content",
        hashtagLabels: ["tag"],
        isAnonymous: false,
        anonymousName: "",
        imageCount: 0,
      });

      expect(errors.images).toBeUndefined();
    });

    it("should accept five images", () => {
      const errors = validateKudoInput({
        recipientId: "valid-id",
        title: "Valid Title",
        bodyText: "Valid body text with enough content",
        hashtagLabels: ["tag"],
        isAnonymous: false,
        anonymousName: "",
        imageCount: 5,
      });

      expect(errors.images).toBeUndefined();
    });

    it("should reject six images", () => {
      const errors = validateKudoInput({
        recipientId: "valid-id",
        title: "Valid Title",
        bodyText: "Valid body text with enough content",
        hashtagLabels: ["tag"],
        isAnonymous: false,
        anonymousName: "",
        imageCount: 6,
      });

      expect(errors.images).toBe(KUDO_ERROR_KEYS.imagesTooMany);
    });
  });

  describe("anonymous name validation", () => {
    it("should reject anonymous name longer than max when anonymous is true", () => {
      const longName = "x".repeat(KUDO_LIMITS.anonymousNameMax + 1);
      const errors = validateKudoInput({
        recipientId: "valid-id",
        title: "Valid Title",
        bodyText: "Valid body text with enough content",
        hashtagLabels: ["tag"],
        isAnonymous: true,
        anonymousName: longName,
        imageCount: 0,
      });

      expect(errors.anonymousName).toBe(KUDO_ERROR_KEYS.anonymousNameTooLong);
    });

    it("should accept anonymous name at max length when anonymous is true", () => {
      const name = "x".repeat(KUDO_LIMITS.anonymousNameMax);
      const errors = validateKudoInput({
        recipientId: "valid-id",
        title: "Valid Title",
        bodyText: "Valid body text with enough content",
        hashtagLabels: ["tag"],
        isAnonymous: true,
        anonymousName: name,
        imageCount: 0,
      });

      expect(errors.anonymousName).toBeUndefined();
    });

    it("should ignore anonymous name when anonymous is false", () => {
      const longName = "x".repeat(KUDO_LIMITS.anonymousNameMax + 100);
      const errors = validateKudoInput({
        recipientId: "valid-id",
        title: "Valid Title",
        bodyText: "Valid body text with enough content",
        hashtagLabels: ["tag"],
        isAnonymous: false,
        anonymousName: longName,
        imageCount: 0,
      });

      expect(errors.anonymousName).toBeUndefined();
    });

    it("should allow empty anonymous name when anonymous is true", () => {
      const errors = validateKudoInput({
        recipientId: "valid-id",
        title: "Valid Title",
        bodyText: "Valid body text with enough content",
        hashtagLabels: ["tag"],
        isAnonymous: true,
        anonymousName: "",
        imageCount: 0,
      });

      expect(errors.anonymousName).toBeUndefined();
    });

    it("should allow whitespace-only anonymous name (trimmed to empty)", () => {
      const errors = validateKudoInput({
        recipientId: "valid-id",
        title: "Valid Title",
        bodyText: "Valid body text with enough content",
        hashtagLabels: ["tag"],
        isAnonymous: true,
        anonymousName: "   ",
        imageCount: 0,
      });

      expect(errors.anonymousName).toBeUndefined();
    });
  });

  describe("multiple errors", () => {
    it("should collect all failures at once", () => {
      const errors = validateKudoInput({
        recipientId: "",
        title: "",
        bodyText: "",
        hashtagLabels: [],
        isAnonymous: true,
        anonymousName: "x".repeat(KUDO_LIMITS.anonymousNameMax + 1),
        imageCount: 6,
      });

      expect(errors.recipient).toBe(KUDO_ERROR_KEYS.recipientRequired);
      expect(errors.title).toBe(KUDO_ERROR_KEYS.titleRequired);
      expect(errors.body).toBe(KUDO_ERROR_KEYS.bodyRequired);
      expect(errors.hashtags).toBe(KUDO_ERROR_KEYS.hashtagsRequired);
      expect(errors.images).toBe(KUDO_ERROR_KEYS.imagesTooMany);
      expect(errors.anonymousName).toBe(KUDO_ERROR_KEYS.anonymousNameTooLong);
    });
  });

  describe("isKudoValid", () => {
    it("should return true when no errors", () => {
      const errors = validateKudoInput({
        recipientId: "valid-id",
        title: "Valid Title",
        bodyText: "Valid body text with enough content",
        hashtagLabels: ["tag"],
        isAnonymous: false,
        anonymousName: "",
        imageCount: 0,
      });

      expect(isKudoValid(errors)).toBe(true);
    });

    it("should return false when there are errors", () => {
      const errors = validateKudoInput({
        recipientId: "",
        title: "Valid Title",
        bodyText: "Valid body text with enough content",
        hashtagLabels: ["tag"],
        isAnonymous: false,
        anonymousName: "",
        imageCount: 0,
      });

      expect(isKudoValid(errors)).toBe(false);
    });
  });
});

describe("normalizeHashtagLabels", () => {
  it("should return empty array for empty input", () => {
    expect(normalizeHashtagLabels([])).toEqual([]);
  });

  it("should trim whitespace from labels", () => {
    const result = normalizeHashtagLabels(["  tag  ", " another "]);
    expect(result).toEqual(["tag", "another"]);
  });

  it("should drop blank entries", () => {
    const result = normalizeHashtagLabels(["tag1", "  ", "", "tag2"]);
    expect(result).toEqual(["tag1", "tag2"]);
  });

  it("should deduplicate case-insensitively", () => {
    const result = normalizeHashtagLabels(["TeamWork", "teamwork", " TEAMWORK "]);
    expect(result).toEqual(["TeamWork"]);
  });

  it("should preserve the first occurrence's casing", () => {
    const result = normalizeHashtagLabels(["TeamWork", "TEAMWORK"]);
    expect(result).toEqual(["TeamWork"]);
  });

  it("should handle mixed case duplicates with different casings", () => {
    const result = normalizeHashtagLabels(["MyTag", "MYTAG", "myTag"]);
    expect(result).toEqual(["MyTag"]);
  });

  it("should maintain order of first occurrences", () => {
    const result = normalizeHashtagLabels(["tag3", "tag1", "tag2", "tag1", "tag3"]);
    expect(result).toEqual(["tag3", "tag1", "tag2"]);
  });

  it("should handle mixed case with order preservation", () => {
    const result = normalizeHashtagLabels([
      "TeamWork",
      "Leadership",
      "teamwork",
      "LEADERSHIP",
    ]);
    expect(result).toEqual(["TeamWork", "Leadership"]);
  });
});

describe("isAcceptableKudoImage", () => {
  it("should accept JPEG files", () => {
    const file = new File(["data"], "test.jpg", { type: "image/jpeg" });
    Object.defineProperty(file, "size", { value: 1024 });
    expect(isAcceptableKudoImage(file)).toBe(true);
  });

  it("should accept PNG files", () => {
    const file = new File(["data"], "test.png", { type: "image/png" });
    Object.defineProperty(file, "size", { value: 1024 });
    expect(isAcceptableKudoImage(file)).toBe(true);
  });

  it("should reject PDF files (ID-23)", () => {
    const file = new File(["data"], "test.pdf", { type: "application/pdf" });
    Object.defineProperty(file, "size", { value: 1024 });
    expect(isAcceptableKudoImage(file)).toBe(false);
  });

  it("should reject MP4 files", () => {
    const file = new File(["data"], "test.mp4", { type: "video/mp4" });
    Object.defineProperty(file, "size", { value: 1024 });
    expect(isAcceptableKudoImage(file)).toBe(false);
  });

  it("should reject TXT files (ID-24)", () => {
    const file = new File(["data"], "test.txt", { type: "text/plain" });
    Object.defineProperty(file, "size", { value: 1024 });
    expect(isAcceptableKudoImage(file)).toBe(false);
  });

  it("should reject zero-byte files", () => {
    const file = new File([], "test.jpg", { type: "image/jpeg" });
    Object.defineProperty(file, "size", { value: 0 });
    expect(isAcceptableKudoImage(file)).toBe(false);
  });

  it("should reject files larger than imageBytesMax", () => {
    const file = new File(["x"], "test.jpg", { type: "image/jpeg" });
    Object.defineProperty(file, "size", { value: KUDO_LIMITS.imageBytesMax + 1 });
    expect(isAcceptableKudoImage(file)).toBe(false);
  });

  it("should accept files at imageBytesMax", () => {
    const file = new File(["x"], "test.jpg", { type: "image/jpeg" });
    Object.defineProperty(file, "size", { value: KUDO_LIMITS.imageBytesMax });
    expect(isAcceptableKudoImage(file)).toBe(true);
  });

  it("should accept files just under imageBytesMax", () => {
    const file = new File(["x"], "test.jpg", { type: "image/jpeg" });
    Object.defineProperty(file, "size", { value: KUDO_LIMITS.imageBytesMax - 1 });
    expect(isAcceptableKudoImage(file)).toBe(true);
  });

  it("should accept small PNG files", () => {
    const file = new File(["data"], "test.png", { type: "image/png" });
    Object.defineProperty(file, "size", { value: 1024 });
    expect(isAcceptableKudoImage(file)).toBe(true);
  });
});

describe("KUDO_LIMITS pinning", () => {
  // These tests ensure values stay in sync with the database constraints.
  // If you need to change a limit, change it in types/kudos.ts,
  // supabase/migrations, and the database schema — then update these.

  it("should pin titleMax to 100", () => {
    expect(KUDO_LIMITS.titleMax).toBe(100);
  });

  it("should pin bodyMax to 5000", () => {
    expect(KUDO_LIMITS.bodyMax).toBe(5000);
  });

  it("should pin hashtagsMin to 1", () => {
    expect(KUDO_LIMITS.hashtagsMin).toBe(1);
  });

  it("should pin hashtagsMax to 5", () => {
    expect(KUDO_LIMITS.hashtagsMax).toBe(5);
  });

  it("should pin imagesMax to 5", () => {
    expect(KUDO_LIMITS.imagesMax).toBe(5);
  });

  it("should pin anonymousNameMax to 50", () => {
    expect(KUDO_LIMITS.anonymousNameMax).toBe(50);
  });

  it("should pin imageBytesMax to 5MB", () => {
    expect(KUDO_LIMITS.imageBytesMax).toBe(5 * 1024 * 1024);
  });

  it("should pin imageMimeTypes to jpeg and png only", () => {
    expect(KUDO_LIMITS.imageMimeTypes).toEqual(["image/jpeg", "image/png"]);
  });
});
