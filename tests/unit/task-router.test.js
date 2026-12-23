import { describe, it, expect } from "vitest";
import { classifyTask, routeForTask } from "../../src/lib/routing/taskRouter.js";

const routes = {
  code: ["cc/claude-opus", "glm/glm"],
  research: ["cx/gpt", "openrouter/free"],
  general: ["cc/claude-sonnet"],
};

describe("task router", () => {
  it("sends a coding request to the code chain", () => {
    expect(classifyTask("refactor this python function")).toBe("code");
    expect(routeForTask(routes, "fix the bug in the api").models[0]).toBe("cc/claude-opus");
  });

  it("sends research to the research chain and keeps failover order", () => {
    const route = routeForTask(routes, "compare these two libraries and summarize");
    expect(route.task).toBe("research");
    expect(route.models).toEqual(["cx/gpt", "openrouter/free"]);
  });

  it("falls back to general when nothing matches or the task has no chain", () => {
    expect(routeForTask(routes, "hello there").task).toBe("general");
    expect(routeForTask({ general: ["cc/claude-sonnet"] }, "refactor this").models).toEqual(["cc/claude-sonnet"]);
  });

  it("returns null when no route is configured", () => {
    expect(routeForTask({}, "hello")).toBeNull();
  });
});
