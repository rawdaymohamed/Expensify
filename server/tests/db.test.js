import { beforeEach, describe, expect, it, vi } from "vitest";
import mongoose from "mongoose";

vi.mock("mongoose", () => ({
  default: { connection: { readyState: 0 }, connect: vi.fn() },
}));

const uri = "mongodb://127.0.0.1:27017/expensify-test";
let connectDB;

beforeEach(async () => {
  vi.resetModules();
  vi.stubEnv("MONGODB_URI", uri);
  mongoose.connection.readyState = 0;
  vi.mocked(mongoose.connect).mockReset().mockResolvedValue({ connection: mongoose.connection });
  ({ default: connectDB } = await import("../config/db.js"));
});

describe("MongoDB connection lifecycle", () => {
  it("opens a database connection when the app has not connected yet", async () => {
    await expect(connectDB()).resolves.toBe(mongoose.connection);
    expect(mongoose.connect).toHaveBeenCalledExactlyOnceWith(uri, { serverSelectionTimeoutMS: 5000 });
  });

  it("reuses an active connection without opening another one", async () => {
    mongoose.connection.readyState = 1;
    await expect(connectDB()).resolves.toBe(mongoose.connection);
    expect(mongoose.connect).not.toHaveBeenCalled();
  });

  it("shares one pending connection across concurrent requests", async () => {
    let resolveConnection;
    const pending = new Promise((resolve) => { resolveConnection = resolve; });
    vi.mocked(mongoose.connect).mockReturnValue(pending);

    const first = connectDB();
    const second = connectDB();
    expect(mongoose.connect).toHaveBeenCalledTimes(1);

    mongoose.connection.readyState = 1;
    resolveConnection({ connection: mongoose.connection });
    await expect(Promise.all([first, second])).resolves.toEqual([mongoose.connection, mongoose.connection]);
    await connectDB();
    expect(mongoose.connect).toHaveBeenCalledTimes(1);
  });

  it("allows a later request to retry a failed connection", async () => {
    vi.mocked(mongoose.connect).mockRejectedValueOnce(new Error("Connection unavailable"));
    await expect(connectDB()).rejects.toThrow("Connection unavailable");
    await expect(connectDB()).resolves.toBe(mongoose.connection);
    expect(mongoose.connect).toHaveBeenCalledTimes(2);
  });

  it("reconnects after a previously successful connection is lost", async () => {
    await connectDB();
    mongoose.connection.readyState = 1;
    await connectDB();
    expect(mongoose.connect).toHaveBeenCalledTimes(1);

    mongoose.connection.readyState = 0;
    await connectDB();
    expect(mongoose.connect).toHaveBeenCalledTimes(2);
  });

  it("reports missing configuration without trying to connect or exiting", async () => {
    vi.stubEnv("MONGODB_URI", "");
    await expect(connectDB()).rejects.toThrow("MONGODB_URI is not configured");
    expect(mongoose.connect).not.toHaveBeenCalled();
  });
});
