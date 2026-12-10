/** @jest-environment node */
/**
 * Proves the schema test harness is hermetic (A11): no network, no .env file, no MongoDB, Supabase or Stripe.
 * Runs only under jest.schema.config.js (`npm run test:schema`); CI's default config doesn't match *.smoke.ts.
 */
import http from "node:http";
import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";
import { MongoClient } from "mongodb";
import mongoose from "mongoose";
import Stripe from "stripe";
import { NETWORK_BLOCKED, assertNoNetworkAttempts, takeBlockedNetworkAttempts } from "@/test/schema/networkGuard";

describe("schema test harness", () => {
  describe("network", () => {
    it("blocks fetch: it rejects, like a real network error", async () => {
      await expect(fetch("https://api.frankfurter.dev/v1/latest?base=USD&symbols=GBP")).rejects.toThrow(
        NETWORK_BLOCKED,
      );
      expect(takeBlockedNetworkAttempts()).toEqual([
        "fetch(https://api.frankfurter.dev/v1/latest?base=USD&symbols=GBP)",
      ]);
    });

    it("blocks raw sockets, so clients that don't use fetch are blocked too", async () => {
      const error = await new Promise<Error>((resolve) => {
        http.get("http://example.com/").on("error", resolve);
      });
      expect(error.message).toContain(NETWORK_BLOCKED);
      expect(takeBlockedNetworkAttempts()).toEqual(["socket connect to example.com:80"]);
    });

    it("fails a test whose code swallowed a blocked call", async () => {
      // Schema code drops and logs instead of throwing (A2 rule 13), so it can hide a blocked call.
      const fetchOrNull = async (url: string): Promise<Response | null> => {
        try {
          return await fetch(url);
        } catch {
          return null;
        }
      };
      expect(await fetchOrNull("https://example.com/")).toBeNull();
      expect(assertNoNetworkAttempts).toThrow(/This test tried to reach the network/);
      expect(takeBlockedNetworkAttempts()).toEqual([]); // the check consumed the attempt
    });
  });

  describe("packages", () => {
    it("stubs mongodb: importing works, using it throws", () => {
      expect(() => new MongoClient("mongodb://localhost:27017")).toThrow("mongodb is blocked in schema tests");
    });

    it("stubs mongoose", () => {
      expect(() => mongoose.connect("mongodb://localhost:27017")).toThrow("mongoose is blocked in schema tests");
    });

    it("stubs @supabase/supabase-js", () => {
      expect(() => createClient("https://project.supabase.co", "fake-key")).toThrow(
        "@supabase/supabase-js is blocked in schema tests",
      );
    });

    it("stubs stripe", () => {
      expect(() => new Stripe("fake-key")).toThrow("stripe is blocked in schema tests");
    });

    it("loads no .env file", () => {
      expect(dotenv.config()).toEqual({ parsed: {} });
    });
  });
});
