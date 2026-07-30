import { describe, it, expect } from "vitest";
import {
  sanitizeKudoHtml,
  kudoHtmlToText,
  isAllowedKudoLink,
} from "./sanitize-kudo-html";

describe("sanitizeKudoHtml — allowed markup", () => {
  it("should preserve paragraphs", () => {
    const html = "<p>Hello</p><p>World</p>";
    expect(sanitizeKudoHtml(html)).toBe("<p>Hello</p><p>World</p>");
  });

  it("should preserve line breaks", () => {
    const html = "<p>Hello<br>World</p>";
    const result = sanitizeKudoHtml(html);
    // sanitize-html normalizes to <br /> format
    expect(result).toBe("<p>Hello<br />World</p>");
  });

  it("should preserve strong/b tags", () => {
    expect(sanitizeKudoHtml("<strong>bold</strong>")).toBe("<strong>bold</strong>");
    expect(sanitizeKudoHtml("<b>bold</b>")).toBe("<b>bold</b>");
  });

  it("should preserve em/i tags", () => {
    expect(sanitizeKudoHtml("<em>italic</em>")).toBe("<em>italic</em>");
    expect(sanitizeKudoHtml("<i>italic</i>")).toBe("<i>italic</i>");
  });

  it("should preserve strikethrough tags", () => {
    expect(sanitizeKudoHtml("<s>strikethrough</s>")).toBe("<s>strikethrough</s>");
    expect(sanitizeKudoHtml("<strike>strikethrough</strike>")).toBe(
      "<strike>strikethrough</strike>"
    );
    expect(sanitizeKudoHtml("<del>strikethrough</del>")).toBe(
      "<del>strikethrough</del>"
    );
  });

  it("should preserve ordered lists with items", () => {
    const html = "<ol><li>Item 1</li><li>Item 2</li></ol>";
    expect(sanitizeKudoHtml(html)).toBe("<ol><li>Item 1</li><li>Item 2</li></ol>");
  });

  it("should preserve unordered lists with items", () => {
    const html = "<ul><li>Item 1</li><li>Item 2</li></ul>";
    expect(sanitizeKudoHtml(html)).toBe("<ul><li>Item 1</li><li>Item 2</li></ul>");
  });

  it("should preserve blockquotes", () => {
    const html = "<blockquote>A quote</blockquote>";
    expect(sanitizeKudoHtml(html)).toBe("<blockquote>A quote</blockquote>");
  });

  it("should preserve links with http/https href", () => {
    const html = '<a href="https://example.com">Link</a>';
    expect(sanitizeKudoHtml(html)).toBe('<a href="https://example.com">Link</a>');
  });

  it("should preserve links with mailto", () => {
    const html = '<a href="mailto:test@example.com">Email</a>';
    expect(sanitizeKudoHtml(html)).toBe('<a href="mailto:test@example.com">Email</a>');
  });

  it("should preserve spans with mention attributes", () => {
    const html = '<span data-type="mention" data-id="user-123" data-label="John">@John</span>';
    expect(sanitizeKudoHtml(html)).toBe(
      '<span data-type="mention" data-id="user-123" data-label="John">@John</span>'
    );
  });

  it("should handle target attribute from links (allowed attribute)", () => {
    const html = '<a href="https://example.com" target="_blank">Link</a>';
    const result = sanitizeKudoHtml(html);
    expect(result).toContain("https://example.com");
    // target is in the allowedAttributes list for <a> tags
    expect(result).toContain('target="_blank"');
  });
});

describe("sanitizeKudoHtml — disallowed markup", () => {
  it("should completely remove script tags and their content", () => {
    const html = "<p>Text</p><script>alert('xss')</script><p>More</p>";
    const result = sanitizeKudoHtml(html);

    expect(result).not.toContain("<script>");
    expect(result).not.toContain("alert");
    expect(result).not.toContain("xss");
    expect(result).toContain("<p>Text</p>");
    expect(result).toContain("<p>More</p>");
  });

  it("should strip h1 tags but keep content", () => {
    const html = "<h1>Heading</h1>";
    const result = sanitizeKudoHtml(html);
    expect(result).not.toContain("<h1>");
    expect(result).not.toContain("</h1>");
  });

  it("should strip h2 tags but keep content", () => {
    const html = "<h2>Heading</h2>";
    const result = sanitizeKudoHtml(html);
    expect(result).not.toContain("<h2>");
  });

  it("should strip iframe tags completely", () => {
    const html = '<p>Text</p><iframe src="https://evil.com"></iframe><p>More</p>';
    const result = sanitizeKudoHtml(html);

    expect(result).not.toContain("<iframe>");
    expect(result).toContain("<p>Text</p>");
    expect(result).toContain("<p>More</p>");
  });

  it("should strip style tags and content", () => {
    const html = "<style>body { display: none; }</style><p>Text</p>";
    const result = sanitizeKudoHtml(html);

    expect(result).not.toContain("<style>");
    expect(result).not.toContain("display: none");
  });

  it("should strip form tags", () => {
    const html = '<form><input type="text" /></form>';
    const result = sanitizeKudoHtml(html);

    expect(result).not.toContain("<form>");
    expect(result).not.toContain("<input>");
  });

  it("should strip input tags", () => {
    const html = '<input type="password" />';
    const result = sanitizeKudoHtml(html);

    expect(result).not.toContain("<input>");
  });

  it("should strip noscript tags", () => {
    const html = "<noscript>No script</noscript>";
    const result = sanitizeKudoHtml(html);

    expect(result).not.toContain("<noscript>");
  });
});

describe("sanitizeKudoHtml — event handlers", () => {
  it("should remove onclick attribute", () => {
    const html = '<div onclick="alert(1)">Click me</div>';
    const result = sanitizeKudoHtml(html);

    expect(result).not.toContain("onclick");
    expect(result).not.toContain("alert");
  });

  it("should remove onerror attribute", () => {
    const html = '<img src="x" onerror="alert(1)">';
    const result = sanitizeKudoHtml(html);

    expect(result).not.toContain("onerror");
    expect(result).not.toContain("alert");
  });

  it("should remove onload attribute", () => {
    const html = '<body onload="alert(1)">Content</body>';
    const result = sanitizeKudoHtml(html);

    expect(result).not.toContain("onload");
  });

  it("should remove multiple on* handlers", () => {
    const html = '<div onmouseover="x()" onclick="y()" onload="z()">Text</div>';
    const result = sanitizeKudoHtml(html);

    expect(result).not.toContain("onmouseover");
    expect(result).not.toContain("onclick");
    expect(result).not.toContain("onload");
  });
});

describe("sanitizeKudoHtml — attack vectors", () => {
  it("should remove javascript: protocol (ID-31)", () => {
    const html = '<a href="javascript:alert(1)">Click</a>';
    const result = sanitizeKudoHtml(html);

    expect(result).not.toContain("javascript:");
    // The link element should still exist but without the dangerous href
    expect(result).toContain("<a");
  });

  it("should remove data: URIs", () => {
    const html = '<a href="data:text/html,<script>alert(1)</script>">Click</a>';
    const result = sanitizeKudoHtml(html);

    expect(result).not.toContain("data:");
  });

  it("should remove img tags entirely (not allowed)", () => {
    const html = '<img src="x" onerror="alert(1)">';
    const result = sanitizeKudoHtml(html);

    expect(result).not.toContain("<img");
    expect(result).not.toContain("onerror");
  });

  it("should strip dangerous attributes from allowed elements", () => {
    const html = '<p onclick="bad()">Safe content</p>';
    const result = sanitizeKudoHtml(html);

    expect(result).not.toContain("onclick");
    expect(result).toContain("<p>Safe content</p>");
  });

  it("should handle mixed content attacks", () => {
    const html =
      "<p>Safe</p><script>bad()</script><p>More</p><div onclick='x()'>Text</div>";
    const result = sanitizeKudoHtml(html);

    expect(result).not.toContain("<script>");
    expect(result).not.toContain("bad()");
    expect(result).not.toContain("onclick");
    expect(result).toContain("<p>Safe</p>");
    expect(result).toContain("<p>More</p>");
  });
});

describe("sanitizeKudoHtml — target=_blank handling", () => {
  it("should add noopener noreferrer when target=_blank", () => {
    const html = '<a href="https://example.com" target="_blank">Link</a>';
    const result = sanitizeKudoHtml(html);

    expect(result).toContain('rel="noopener noreferrer"');
  });

  it("should not add noopener rel when target is not _blank", () => {
    const html = '<a href="https://example.com">Link</a>';
    const result = sanitizeKudoHtml(html);

    // Without target="_blank", noopener should not be added
    expect(result).not.toContain("noopener");
  });

  it("should not add rel when href is mailto", () => {
    const html = '<a href="mailto:test@example.com">Email</a>';
    const result = sanitizeKudoHtml(html);

    expect(result).not.toContain("noopener");
  });
});

describe("kudoHtmlToText", () => {
  it("should extract plain text from HTML", () => {
    const html = "<p>Hello <strong>World</strong></p>";
    expect(kudoHtmlToText(html)).toBe("Hello World");
  });

  it("should handle line breaks", () => {
    const html = "<p>Line 1<br>Line 2</p>";
    const result = kudoHtmlToText(html);
    // Line breaks become spaces
    expect(result).toContain("Line 1");
    expect(result).toContain("Line 2");
  });

  it("should collapse multiple spaces to single space", () => {
    const html = "<p>Hello    World</p>";
    expect(kudoHtmlToText(html)).toBe("Hello World");
  });

  it("should decode HTML entities", () => {
    const html = "<p>&lt;test&gt;</p>";
    expect(kudoHtmlToText(html)).toBe("<test>");
  });

  it("should decode quote entities", () => {
    const html = '<p>He said &quot;hello&quot;</p>';
    expect(kudoHtmlToText(html)).toBe('He said "hello"');
  });

  it("should decode apostrophe entities", () => {
    const html = "<p>It&#39;s working</p>";
    expect(kudoHtmlToText(html)).toBe("It's working");
  });

  it("should decode nbsp entities", () => {
    const html = "<p>Hello&nbsp;World</p>";
    expect(kudoHtmlToText(html)).toBe("Hello World");
  });

  it("should decode ampersand (last)", () => {
    const html = "<p>Tom &amp; Jerry</p>";
    expect(kudoHtmlToText(html)).toBe("Tom & Jerry");
  });

  it("should handle &amp;lt; ordering correctly", () => {
    // This tests the critical ordering: decode &amp; last so &amp;lt; becomes &lt; not <
    const html = "<p>&amp;lt;</p>";
    expect(kudoHtmlToText(html)).toBe("&lt;");
  });

  it("should handle list items", () => {
    const html = "<ul><li>Item 1</li><li>Item 2</li></ul>";
    const result = kudoHtmlToText(html);
    expect(result).toContain("Item 1");
    expect(result).toContain("Item 2");
  });

  it("should handle blockquotes", () => {
    const html = "<blockquote>A quote</blockquote>";
    expect(kudoHtmlToText(html)).toBe("A quote");
  });

  it("should strip mention spans but keep content", () => {
    const html = '<p>Hello <span data-type="mention">@John</span></p>';
    expect(kudoHtmlToText(html)).toBe("Hello @John");
  });

  it("should handle mixed content", () => {
    const html =
      "<p>This is <strong>bold</strong> and <em>italic</em>, with &amp; entities.</p>";
    expect(kudoHtmlToText(html)).toBe(
      "This is bold and italic, with & entities."
    );
  });

  it("should trim leading and trailing whitespace", () => {
    const html = "<p>   Trimmed   </p>";
    expect(kudoHtmlToText(html)).toBe("Trimmed");
  });

  it("should handle empty HTML", () => {
    expect(kudoHtmlToText("<p></p>")).toBe("");
  });

  it("should handle nested tags", () => {
    const html = "<p><strong><em>nested</em></strong></p>";
    expect(kudoHtmlToText(html)).toBe("nested");
  });
});

describe("isAllowedKudoLink", () => {
  describe("allowed schemes", () => {
    it("should allow http", () => {
      expect(isAllowedKudoLink("http://example.com")).toBe(true);
    });

    it("should allow https", () => {
      expect(isAllowedKudoLink("https://example.com")).toBe(true);
    });

    it("should allow mailto", () => {
      expect(isAllowedKudoLink("mailto:test@example.com")).toBe(true);
    });
  });

  describe("disallowed schemes", () => {
    it("should reject javascript", () => {
      expect(isAllowedKudoLink("javascript:alert(1)")).toBe(false);
    });

    it("should reject data URIs", () => {
      expect(isAllowedKudoLink("data:text/html,<script>alert(1)</script>")).toBe(
        false
      );
    });

    it("should reject file URLs", () => {
      expect(isAllowedKudoLink("file:///etc/passwd")).toBe(false);
    });

    it("should reject ftp", () => {
      expect(isAllowedKudoLink("ftp://example.com")).toBe(false);
    });

    it("should reject custom protocols", () => {
      expect(isAllowedKudoLink("custom://anything")).toBe(false);
    });
  });

  describe("edge cases", () => {
    it("should handle whitespace around URL", () => {
      expect(isAllowedKudoLink("  https://example.com  ")).toBe(true);
    });

    it("should reject invalid URLs", () => {
      expect(isAllowedKudoLink("not a url at all")).toBe(false);
    });

    it("should reject empty string", () => {
      expect(isAllowedKudoLink("")).toBe(false);
    });

    it("should handle URLs with paths and query strings", () => {
      expect(isAllowedKudoLink("https://example.com/path?query=value")).toBe(true);
    });

    it("should handle URLs with fragments", () => {
      expect(isAllowedKudoLink("https://example.com#section")).toBe(true);
    });

    it("should be case-insensitive for protocol", () => {
      expect(isAllowedKudoLink("HTTPS://example.com")).toBe(true);
    });

    it("should reject javascript with mixed case", () => {
      expect(isAllowedKudoLink("JavaScript:alert(1)")).toBe(false);
    });
  });
});
