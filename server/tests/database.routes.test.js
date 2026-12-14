import { beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import app from "../app.js";
import connectDB from "../config/db.js";
import User from "../models/User.js";

vi.mock("../config/db.js", () => ({ default: vi.fn() }));

const credentials = { email: "test@example.com", password: "test-password" };
const secret = "database-request-test-secret";
let user;
let findUser;

beforeEach(() => {
  vi.stubEnv("JWT_SECRET", secret);
  vi.stubEnv("JWT_EXPIRES_IN", "1h");
  user = { _id: new mongoose.Types.ObjectId(), name: "Test User", ...credentials, password: "hashed-password" };
  vi.mocked(connectDB).mockReset().mockResolvedValue({});
  findUser = vi.spyOn(User, "findOne").mockResolvedValue(user);
  vi.spyOn(bcrypt, "compare").mockResolvedValue(true);
  vi.spyOn(console, "error").mockImplementation(() => {});
});

const holdConnection = () => {
  let resolveConnection;
  let markStarted;
  const started = new Promise((resolve) => { markStarted = resolve; });
  const ready = new Promise((resolve) => { resolveConnection = resolve; });
  vi.mocked(connectDB).mockImplementation(() => {
    markStarted();
    return ready;
  });
  return { started, resolveConnection };
};

describe("Database initialization through the exported Express app", () => {
  it("keeps the public root available without opening a database connection", async () => {
    await request(app).get("/").expect(200, "Hello, World!");
    expect(connectDB).not.toHaveBeenCalled();
  });

  it("waits for MongoDB before logging in when index.js has not been run", async () => {
    const { started, resolveConnection } = holdConnection();
    const response = request(app).post("/api/auth/login").send(credentials).then((result) => result);
    await started;
    expect(findUser).not.toHaveBeenCalled();

    resolveConnection({});
    const result = await response;
    expect(result.status).toBe(200);
    expect(findUser).toHaveBeenCalledWith({ email: credentials.email });
    expect(jwt.verify(result.body.token, secret).id).toBe(user._id.toString());
    expect(result.body.user).toEqual({ id: user._id.toString(), name: user.name, email: credentials.email });
    expect(result.body.user).not.toHaveProperty("password");
  });

  it("waits for MongoDB before looking up or creating a registered user", async () => {
    const { started, resolveConnection } = holdConnection();
    findUser.mockResolvedValue(null);
    const createUser = vi.spyOn(User, "create").mockResolvedValue(user);
    vi.spyOn(bcrypt, "hash").mockResolvedValue("hashed-password");
    const response = request(app).post("/api/auth/register")
      .send({ ...credentials, name: user.name }).then((result) => result);
    await started;
    expect(findUser).not.toHaveBeenCalled();
    expect(createUser).not.toHaveBeenCalled();

    resolveConnection({});
    const result = await response;
    expect(result.status).toBe(201);
    expect(createUser).toHaveBeenCalledWith({ name: user.name, email: credentials.email, password: "hashed-password" });
    expect(jwt.verify(result.body.token, secret).id).toBe(user._id.toString());
  });

  it.each(["login", "register"])("returns 503 without querying users when the database is unavailable during %s", async (route) => {
    vi.mocked(connectDB).mockRejectedValue(new Error("Internal connection details"));
    const result = await request(app).post(`/api/auth/${route}`).send({ ...credentials, name: user.name });
    expect(result.status).toBe(503);
    expect(result.body).toEqual({ message: "Database temporarily unavailable. Please try again." });
    expect(findUser).not.toHaveBeenCalled();
  });

  it("returns a database outage response before auth middleware can reject a valid token", async () => {
    vi.mocked(connectDB).mockRejectedValue(new Error("Connection unavailable"));
    const findById = vi.spyOn(User, "findById");
    const token = jwt.sign({ id: user._id.toString() }, secret, { expiresIn: "1h" });
    const result = await request(app).get("/api/transactions/summary").set("Authorization", `Bearer ${token}`);
    expect(result.status).toBe(503);
    expect(findById).not.toHaveBeenCalled();
  });

  it("can serve the next request after a connection failure", async () => {
    vi.mocked(connectDB).mockRejectedValueOnce(new Error("Connection unavailable"));
    await request(app).post("/api/auth/login").send(credentials).expect(503);
    await request(app).post("/api/auth/login").send(credentials).expect(200);
    expect(connectDB).toHaveBeenCalledTimes(2);
    expect(findUser).toHaveBeenCalledTimes(1);
  });
});
