import { describe, expect, it } from "vitest";
import { groupIntoLines } from "@/features/skills/resume/pdf";

describe("groupIntoLines", () => {
  it("orders lines top to bottom and joins fragments left to right", () => {
    const lines = groupIntoLines([
      { text: "Python,", x: 10, y: 500 },
      { text: "Skills", x: 10, y: 700 },
      { text: "Docker", x: 80, y: 501 },
      { text: "  ", x: 40, y: 500 },
    ]);
    expect(lines).toEqual(["Skills", "Python, Docker"]);
  });
});
