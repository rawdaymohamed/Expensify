import { beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import app from "../app.js";
import User from "../models/User.js";
import Transaction from "../models/Transaction.js";
import connectDB from "../config/db.js";

vi.mock("../config/db.js", () => ({ default: vi.fn() }));

const endpoint = "/api/transactions/daily-spending";
const jwtSecret = "daily-spending-test-secret";
let userId;
let token;
let aggregate;
let findUser;

beforeEach(() => {
  vi.mocked(connectDB).mockResolvedValue({});
  vi.stubEnv("JWT_SECRET", jwtSecret);
  userId = new mongoose.Types.ObjectId();
  token = jwt.sign({ id: userId.toString() }, jwtSecret, { expiresIn: "1h" });
  findUser = vi.spyOn(User, "findById").mockReturnValue({
    select: vi.fn().mockResolvedValue({ _id: userId }),
  });
  aggregate = vi.spyOn(Transaction, "aggregate").mockResolvedValue([]);
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("GET /api/transactions/daily-spending", () => {
  it("returns daily totals for the selected range through the protected route", async () => {
    aggregate.mockResolvedValue([
      { date: "2026-12-01", totalAmount: 75 },
      { date: "2026-12-03", totalAmount: 25 },
    ]);
    const response = await request(app)
      .get(endpoint)
      .set("Authorization", `Bearer ${token}`)
      .query({ startDate: "2026-12-01", endDate: "2026-12-03", page: 2, limit: 6 })
      .expect("Content-Type", /json/)
      .expect(200);

    expect(response.body).toEqual({
      startDate: "2026-12-01",
      endDate: "2026-12-03",
      totalExpense: 100,
      dailySpending: [
        { date: "2026-12-01", totalAmount: 75 },
        { date: "2026-12-02", totalAmount: 0 },
        { date: "2026-12-03", totalAmount: 25 },
      ],
    });
    expect(findUser).toHaveBeenCalledWith(userId.toString());
    const pipeline = aggregate.mock.calls[0][0];
    expect(pipeline[0].$match).toEqual({
      user: userId,
      type: "expense",
      date: {
        $gte: new Date("2026-12-01T00:00:00.000Z"),
        $lte: new Date("2026-12-03T23:59:59.999Z"),
      },
    });
    expect(pipeline.some((stage) => stage.$limit || stage.$skip)).toBe(false);
  });

  it("keeps queries scoped to the authenticated user despite supplied user or type filters", async () => {
    const otherUser = new mongoose.Types.ObjectId().toString();
    await request(app)
      .get(endpoint)
      .set("Authorization", `Bearer ${token}`)
      .query({ user: otherUser, type: "income", q: "Food" })
      .expect(200);

    expect(aggregate.mock.calls[0][0][0].$match).toEqual({ user: userId, type: "expense" });
  });

  it("returns empty history without invalid date values", async () => {
    const response = await request(app)
      .get(endpoint)
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(response.body).toEqual({
      dailySpending: [], startDate: null, endDate: null, totalExpense: 0,
    });
  });

  it("rejects a request without a token before querying the database", async () => {
    const response = await request(app).get(endpoint).expect(401);
    expect(response.body.message).toBe("Not authorized, token missing");
    expect(findUser).not.toHaveBeenCalled();
    expect(aggregate).not.toHaveBeenCalled();
  });

  it.each([
    ["expired", () => jwt.sign({ id: userId.toString() }, jwtSecret, { expiresIn: -1 }), "Token expired"],
    ["invalid", () => "invalid-token", "Not authorized, token invalid"],
    ["incorrectly signed", () => jwt.sign({ id: userId.toString() }, "wrong-secret"), "Not authorized, token invalid"],
  ])("rejects an %s token", async (_label, makeToken, message) => {
    const response = await request(app)
      .get(endpoint)
      .set("Authorization", `Bearer ${makeToken()}`)
      .expect(401);

    expect(response.body.message).toBe(message);
    expect(findUser).not.toHaveBeenCalled();
    expect(aggregate).not.toHaveBeenCalled();
  });

  it("rejects a valid token when its user no longer exists", async () => {
    findUser.mockReturnValue({ select: vi.fn().mockResolvedValue(null) });
    const response = await request(app)
      .get(endpoint)
      .set("Authorization", `Bearer ${token}`)
      .expect(401);

    expect(response.body.message).toBe("Not authorized, user not found");
    expect(aggregate).not.toHaveBeenCalled();
  });

  it.each([
    { startDate: "bad-date" },
    { startDate: "2026-02-30" },
    { startDate: "2026-12-03", endDate: "2026-12-01" },
  ])("returns 400 for an invalid date range: %j", async (query) => {
    const response = await request(app)
      .get(endpoint)
      .set("Authorization", `Bearer ${token}`)
      .query(query)
      .expect(400);

    expect(response.body.message).toEqual(expect.any(String));
    expect(aggregate).not.toHaveBeenCalled();
  });

  it("returns a server error when aggregation fails", async () => {
    aggregate.mockRejectedValue(new Error("Database unavailable"));
    const response = await request(app)
      .get(endpoint)
      .set("Authorization", `Bearer ${token}`)
      .expect(500);

    expect(response.body).toEqual({ message: "Server error" });
  });
});
