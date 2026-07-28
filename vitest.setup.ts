import "@testing-library/jest-dom";
import React from "react";
import { vi } from "vitest";

interface ImageProps {
  src?: string;
  alt?: string;
  width?: number;
  height?: number;
  className?: string;
  [key: string]: unknown;
}

// Mock Next.js Image component
vi.mock("next/image", () => ({
  default: (props: ImageProps) => {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { fill, priority, quality, alt = "", ...imgProps } = props;
    return React.createElement("img", { ...imgProps, alt });
  },
}));

// Mock next/font/google
vi.mock("next/font/google", () => ({
  Montserrat: () => ({
    className: "montserrat",
  }),
  Montserrat_Alternates: () => ({
    className: "montserrat-alternates",
  }),
  Geist: () => ({
    className: "geist-sans",
    variable: "--font-geist-sans",
  }),
  Geist_Mono: () => ({
    className: "geist-mono",
    variable: "--font-geist-mono",
  }),
}));
