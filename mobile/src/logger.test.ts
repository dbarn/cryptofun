import { logger } from "./logger";

describe("logger", () => {
  it("emits structured JSON logs", () => {
    const spy = jest.spyOn(console, "log").mockImplementation(() => undefined);

    logger.info("user.login", { userId: "123" });

    expect(spy).toHaveBeenCalledTimes(1);
    const payload = JSON.parse(spy.mock.calls[0][0] as string);
    expect(payload).toMatchObject({
      level: "info",
      message: "user.login",
      userId: "123",
    });

    spy.mockRestore();
  });
});
