import Joi from "joi";
import {
  commonSchemas,
  validateRequest,
  validateQuery,
  ValidationError,
  withValidation,
} from "../validation";
import { NextRequest, NextResponse } from "next/server";

describe("validation", () => {
  describe("commonSchemas", () => {
    describe("email", () => {
      it("should validate correct email", async () => {
        const schema = Joi.object({ email: commonSchemas.email });
        const result = await schema.validateAsync({ email: "test@example.com" });

        expect(result.email).toBe("test@example.com");
      });

      it("should reject invalid email", async () => {
        const schema = Joi.object({ email: commonSchemas.email });

        await expect(
          schema.validateAsync({ email: "invalid-email" })
        ).rejects.toThrow();
      });

      it("should sanitize email", async () => {
        const schema = Joi.object({ email: commonSchemas.email });
        const result = await schema.validateAsync({
          email: "  TEST@EXAMPLE.COM  ",
        });

        expect(result.email).toBe("test@example.com");
      });

      it("should reject email with SQL injection patterns", async () => {
        const schema = Joi.object({ email: commonSchemas.email });

        await expect(
          schema.validateAsync({ email: "test'; DROP TABLE users--" })
        ).rejects.toThrow();
      });

      it("should reject email with XSS patterns", async () => {
        const schema = Joi.object({ email: commonSchemas.email });

        await expect(
          schema.validateAsync({ email: "<script>alert('xss')</script>" })
        ).rejects.toThrow();
      });

      it("should require email field", async () => {
        const schema = Joi.object({ email: commonSchemas.email });

        await expect(schema.validateAsync({})).rejects.toThrow();
      });
    });

    describe("password", () => {
      it("should validate correct password", async () => {
        const schema = Joi.object({ password: commonSchemas.password });
        const result = await schema.validateAsync({
          password: "Password123",
        });

        expect(result.password).toBe("Password123");
      });

      it("should reject password shorter than 8 characters", async () => {
        const schema = Joi.object({ password: commonSchemas.password });

        await expect(
          schema.validateAsync({ password: "Pass1" })
        ).rejects.toThrow();
      });

      it("should reject password without uppercase letter", async () => {
        const schema = Joi.object({ password: commonSchemas.password });

        await expect(
          schema.validateAsync({ password: "password123" })
        ).rejects.toThrow();
      });

      it("should reject password without lowercase letter", async () => {
        const schema = Joi.object({ password: commonSchemas.password });

        await expect(
          schema.validateAsync({ password: "PASSWORD123" })
        ).rejects.toThrow();
      });

      it("should reject password without number", async () => {
        const schema = Joi.object({ password: commonSchemas.password });

        await expect(
          schema.validateAsync({ password: "Password" })
        ).rejects.toThrow();
      });

      it("should reject password with SQL injection", async () => {
        const schema = Joi.object({ password: commonSchemas.password });

        await expect(
          schema.validateAsync({ password: "Password123'; DROP TABLE--" })
        ).rejects.toThrow();
      });
    });

    describe("passwordLogin", () => {
      it("should validate any non-empty password", async () => {
        const schema = Joi.object({ password: commonSchemas.passwordLogin });
        const result = await schema.validateAsync({ password: "anypassword" });

        expect(result.password).toBe("anypassword");
      });

      it("should reject empty password", async () => {
        const schema = Joi.object({ password: commonSchemas.passwordLogin });

        await expect(
          schema.validateAsync({ password: "" })
        ).rejects.toThrow();
      });
    });

    describe("firstName and lastName", () => {
      it("should validate correct name", async () => {
        const schema = Joi.object({ firstName: commonSchemas.firstName });
        const result = await schema.validateAsync({ firstName: "John" });

        expect(result.firstName).toBe("John");
      });

      it("should reject name with numbers", async () => {
        const schema = Joi.object({ firstName: commonSchemas.firstName });

        await expect(
          schema.validateAsync({ firstName: "John123" })
        ).rejects.toThrow();
      });

      it("should allow hyphens and apostrophes", async () => {
        const schema = Joi.object({ firstName: commonSchemas.firstName });
        const result = await schema.validateAsync({
          firstName: "Mary-Jane O'Connor",
        });

        expect(result.firstName).toBe("Mary-Jane O'Connor");
      });

      it("should reject name with special characters", async () => {
        const schema = Joi.object({ firstName: commonSchemas.firstName });

        await expect(
          schema.validateAsync({ firstName: "John@Doe" })
        ).rejects.toThrow();
      });
    });

    describe("phone", () => {
      it("should validate correct phone number", async () => {
        const schema = Joi.object({ phone: commonSchemas.phone });
        const result = await schema.validateAsync({
          phone: "+1 (555) 123-4567",
        });

        expect(result.phone).toBe("+1 (555) 123-4567");
      });

      it("should allow empty phone number", async () => {
        const schema = Joi.object({ phone: commonSchemas.phone });
        const result = await schema.validateAsync({ phone: "" });

        expect(result.phone).toBe("");
      });

      it("should reject phone with letters", async () => {
        const schema = Joi.object({ phone: commonSchemas.phone });

        await expect(
          schema.validateAsync({ phone: "abc-123" })
        ).rejects.toThrow();
      });
    });

    describe("message", () => {
      it("should validate message", async () => {
        const schema = Joi.object({ message: commonSchemas.message });
        const result = await schema.validateAsync({
          message: "Hello, world!",
        });

        expect(result.message).toBe("Hello, world!");
      });

      it("should reject empty message", async () => {
        const schema = Joi.object({ message: commonSchemas.message });

        await expect(
          schema.validateAsync({ message: "" })
        ).rejects.toThrow();
      });

      it("should reject message longer than 10000 characters", async () => {
        const schema = Joi.object({ message: commonSchemas.message });
        const longMessage = "a".repeat(10001);

        await expect(
          schema.validateAsync({ message: longMessage })
        ).rejects.toThrow();
      });
    });

    describe("objectId", () => {
      it("should validate correct MongoDB ObjectId", async () => {
        const schema = Joi.object({ id: commonSchemas.objectId });
        const validId = "507f1f77bcf86cd799439011";
        const result = await schema.validateAsync({ id: validId });

        expect(result.id).toBe(validId);
      });

      it("should reject invalid ObjectId", async () => {
        const schema = Joi.object({ id: commonSchemas.objectId });

        await expect(
          schema.validateAsync({ id: "invalid-id" })
        ).rejects.toThrow();
      });

      it("should reject ObjectId with wrong length", async () => {
        const schema = Joi.object({ id: commonSchemas.objectId });

        await expect(
          schema.validateAsync({ id: "507f1f77bcf86cd79943901" })
        ).rejects.toThrow();
      });
    });

    describe("verificationToken", () => {
      it("should validate correct verification token", async () => {
        const schema = Joi.object({
          token: commonSchemas.verificationToken,
        });
        const validToken = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.valid.payload";
        const result = await schema.validateAsync({ token: validToken });

        expect(result.token).toBe(validToken);
      });

      it("should reject token that is too short", async () => {
        const schema = Joi.object({
          token: commonSchemas.verificationToken,
        });

        await expect(
          schema.validateAsync({ token: "short" })
        ).rejects.toThrow();
      });

      it("should reject token that is too long", async () => {
        const schema = Joi.object({
          token: commonSchemas.verificationToken,
        });
        const tooLongToken = "a".repeat(2050);

        await expect(
          schema.validateAsync({ token: tooLongToken })
        ).rejects.toThrow();
      });
    });

    describe("url", () => {
      it("should validate correct URL", async () => {
        const schema = Joi.object({ url: commonSchemas.url });
        const result = await schema.validateAsync({
          url: "https://example.com",
        });

        expect(result.url).toBe("https://example.com");
      });

      it("should reject invalid URL", async () => {
        const schema = Joi.object({ url: commonSchemas.url });

        await expect(
          schema.validateAsync({ url: "not-a-url" })
        ).rejects.toThrow();
      });

      it("should reject URL with non-http/https scheme", async () => {
        const schema = Joi.object({ url: commonSchemas.url });

        await expect(
          schema.validateAsync({ url: "ftp://example.com" })
        ).rejects.toThrow();
      });
    });

    describe("safeString", () => {
      it("should validate string within min and max", async () => {
        const schema = Joi.object({
          text: commonSchemas.safeString(1, 100),
        });
        const result = await schema.validateAsync({ text: "Hello" });

        expect(result.text).toBe("Hello");
      });

      it("should allow normal prompts containing English words like 'Create'", async () => {
        const schema = Joi.object({
          text: commonSchemas.safeString(1, 200),
        });

        const result = await schema.validateAsync({
          text: "Create a moving average crossover strategy",
        });

        expect(result.text).toBe("Create a moving average crossover strategy");
      });

      it("should reject SQL-like query patterns", async () => {
        const schema = Joi.object({
          text: commonSchemas.safeString(1, 500),
        });

        await expect(
          schema.validateAsync({ text: "SELECT * FROM users WHERE email='a@b.com'" })
        ).rejects.toThrow();
      });

      it("should reject string shorter than min", async () => {
        const schema = Joi.object({
          text: commonSchemas.safeString(5, 100),
        });

        await expect(
          schema.validateAsync({ text: "Hi" })
        ).rejects.toThrow();
      });

      it("should reject string longer than max", async () => {
        const schema = Joi.object({
          text: commonSchemas.safeString(1, 10),
        });

        await expect(
          schema.validateAsync({ text: "This is too long" })
        ).rejects.toThrow();
      });
    });
  });

  describe("validateRequest", () => {
    it("should return validated data for valid input", async () => {
      const schema = Joi.object({
        email: commonSchemas.email,
        name: Joi.string().required(),
      });

      const data = {
        email: "test@example.com",
        name: "Test User",
      };

      const result = await validateRequest(schema, data);

      expect(result).toEqual(data);
    });

    it("should throw ValidationError for invalid input", async () => {
      const schema = Joi.object({
        email: commonSchemas.email,
        name: Joi.string().required(),
      });

      const data = {
        email: "invalid-email",
        name: "Test User",
      };

      await expect(validateRequest(schema, data)).rejects.toThrow(
        ValidationError
      );
    });

    it("should strip unknown fields", async () => {
      const schema = Joi.object({
        email: commonSchemas.email,
      });

      const data = {
        email: "test@example.com",
        unknownField: "should be removed",
      };

      const result = await validateRequest(schema, data);

      expect(result).not.toHaveProperty("unknownField");
      expect(result.email).toBe("test@example.com");
    });

    it("should return all validation errors", async () => {
      const schema = Joi.object({
        email: commonSchemas.email,
        password: commonSchemas.password,
      });

      const data = {
        email: "invalid",
        password: "short",
      };

      try {
        await validateRequest(schema, data);
      } catch (error) {
        expect(error).toBeInstanceOf(ValidationError);
        expect((error as ValidationError).details.length).toBeGreaterThan(1);
      }
    });
  });

  describe("ValidationError", () => {
    it("should create ValidationError with message and details", () => {
      const details: Joi.ValidationErrorItem[] = [
        {
          message: "Email is required",
          path: ["email"],
          type: "any.required",
        },
      ];

      const error = new ValidationError("Validation failed", details);

      expect(error.message).toBe("Validation failed");
      expect(error.details).toEqual(details);
      expect(error.name).toBe("ValidationError");
    });
  });

  describe("validateQuery", () => {
    it("should validate query parameters", async () => {
      const schema = Joi.object({
        page: Joi.number().required(),
        limit: Joi.number().required(),
      });

      const queryParams = {
        page: "1",
        limit: "10",
      };

      const result = await validateQuery(schema, queryParams);

      expect(result.page).toBe(1);
      expect(result.limit).toBe(10);
    });

    it("should handle array query parameters", async () => {
      const schema = Joi.object({
        tags: Joi.array().items(Joi.string()),
      });

      const queryParams: Record<string, string | string[]> = {
        tags: ["tag1", "tag2"],
      };

      const result = await validateQuery(schema, queryParams);

      expect(result.tags).toEqual(["tag1", "tag2"]);
    });

    it("should take first value from array", async () => {
      const schema = Joi.object({
        page: Joi.string().required(),
      });

      const queryParams = {
        page: ["1", "2"],
      };

      const result = await validateQuery(schema, queryParams);

      expect(result.page).toBe("1");
    });
  });

  describe("withValidation", () => {
    it("should validate request body and call handler", async () => {
      const schema = Joi.object({
        email: commonSchemas.email,
      });

      const handler = jest.fn().mockResolvedValue(
        NextResponse.json({ success: true })
      );

      const wrappedHandler = withValidation(schema, handler);

      const request = new NextRequest("http://localhost:3000/api/test", {
        method: "POST",
        body: JSON.stringify({ email: "test@example.com" }),
      });

      await wrappedHandler(request);

      expect(handler).toHaveBeenCalledWith(
        request,
        expect.objectContaining({ email: "test@example.com" })
      );
    });

    it("should return 400 for invalid request body", async () => {
      const schema = Joi.object({
        email: commonSchemas.email,
      });

      const handler = jest.fn();

      const wrappedHandler = withValidation(schema, handler);

      const request = new NextRequest("http://localhost:3000/api/test", {
        method: "POST",
        body: JSON.stringify({ email: "invalid-email" }),
      });

      const response = await wrappedHandler(request);

      expect(response.status).toBe(400);
      expect(handler).not.toHaveBeenCalled();
    });

    it("should return 400 for invalid JSON", async () => {
      const schema = Joi.object({
        email: commonSchemas.email,
      });

      const handler = jest.fn();

      const wrappedHandler = withValidation(schema, handler);

      const request = new NextRequest("http://localhost:3000/api/test", {
        method: "POST",
        body: "invalid json",
      });

      const response = await wrappedHandler(request);

      expect(response.status).toBe(400);
      expect(handler).not.toHaveBeenCalled();
    });

    it("should validate query parameters for GET requests", async () => {
      const schema = Joi.object({
        page: Joi.string().required(),
      });

      const handler = jest.fn().mockResolvedValue(
        NextResponse.json({ success: true })
      );

      const wrappedHandler = withValidation(schema, handler);

      const request = new NextRequest(
        "http://localhost:3000/api/test?page=1",
        {
          method: "GET",
        }
      );

      await wrappedHandler(request);

      expect(handler).toHaveBeenCalledWith(
        request,
        expect.objectContaining({ page: "1" })
      );
    });

    it("should call handler without validation for GET without query params", async () => {
      const schema = Joi.object({});

      const handler = jest.fn().mockResolvedValue(
        NextResponse.json({ success: true })
      );

      const wrappedHandler = withValidation(schema, handler);

      const request = new NextRequest("http://localhost:3000/api/test", {
        method: "GET",
      });

      await wrappedHandler(request);

      expect(handler).toHaveBeenCalledWith(request, {});
    });
  });
});

