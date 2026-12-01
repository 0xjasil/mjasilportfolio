import "@testing-library/jest-dom/vitest";
import os from "node:os";
import path from "node:path";

// The CMS store resolves `CMS_DATA_DIR` against cwd. Point tests at the OS temp
// folder so running them never creates or mutates a `.data/` folder in the repo.
process.env["CMS_DATA_DIR"] = path.join(os.tmpdir(), "asa-cms-tests");

Object.defineProperty(window, "scrollTo", {
  writable: true,
  value: () => {},
});

Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => {},
  }),
});
