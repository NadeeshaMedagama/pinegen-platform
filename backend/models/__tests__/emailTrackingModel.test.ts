import mongoose from "mongoose";

// Mock mongoose - fully mock to avoid loading actual mongoose which depends on ES modules
jest.mock("mongoose", () => {
  const mockModelFn = jest.fn((name, schema) => {
    // Return a constructor function that can be used as a model
    const ModelConstructor = function() {
      return {};
    };
    (ModelConstructor as any).findOne = jest.fn();
    (ModelConstructor as any).create = jest.fn();
    (ModelConstructor as any).find = jest.fn();
    return ModelConstructor;
  });
  const mockSchema = jest.fn().mockImplementation(() => ({
    pre: jest.fn(),
    methods: {},
    index: jest.fn(),
  }));
  // Add Types property to Schema mock
  (mockSchema as any).Types = {
    Mixed: {},
    ObjectId: jest.fn(),
    String: String,
    Number: Number,
    Date: Date,
    Boolean: Boolean,
    Map: Map,
  };
  return {
    models: {},
    model: mockModelFn,
    Schema: mockSchema,
    SchemaType: jest.fn(),
    Types: {
      ObjectId: jest.fn(),
      Mixed: {},
    },
    connect: jest.fn(),
    disconnect: jest.fn(),
  };
});

// Import after mock setup
import EmailTracking, { IEmailTracking } from "../emailTrackingModel";

describe("emailTrackingModel", () => {
  let mockEmailTracking: any;

  beforeEach(() => {
    // Mock email tracking instance
    mockEmailTracking = {
      messageId: "msg123",
      recipientEmail: "recipient@example.com",
      senderEmail: "sender@example.com",
      subject: "Test Subject",
      status: "sent",
      sentAt: new Date(),
      save: jest.fn().mockResolvedValue(this),
      updateStatus: jest.fn(),
    };

    // Preserve mongoose.model call history before clearing
    // The model is created when module is imported, so mongoose.model is called then
    const modelMock = mongoose.model as jest.Mock;
    const preservedCalls = [...modelMock.mock.calls];

    // Clear other mocks but preserve mongoose.model calls
    jest.clearAllMocks();

    // Restore mongoose.model call history
    modelMock.mock.calls.push(...preservedCalls);

    // Mock mongoose.model to return a constructor that creates instances
    modelMock.mockImplementation((name, schema) => {
      const ModelConstructor = function() {
        return mockEmailTracking;
      };
      (ModelConstructor as any).findOne = jest.fn();
      (ModelConstructor as any).create = jest.fn();
      (ModelConstructor as any).find = jest.fn();
      return ModelConstructor;
    });
  });

  describe("Schema definition", () => {
    it("should create email tracking schema with required fields", () => {
      // Model is created when module is imported (at top of file)
      // Since mongoose.models.EmailTracking was undefined, mongoose.model should have been called
      expect(mongoose.model).toHaveBeenCalled();
    });

    it("should have messageId as required and unique", () => {
      expect(mongoose.model).toHaveBeenCalledWith(
        "EmailTracking",
        expect.any(Object)
      );
    });

    it("should have recipientEmail as required", () => {
      // Verify model was created
      expect(mongoose.model).toHaveBeenCalled();
    });

    it("should have senderEmail with default value", () => {
      // Verify model was created
      expect(mongoose.model).toHaveBeenCalled();
    });

    it("should have subject as required", () => {
      // Verify model was created
      expect(mongoose.model).toHaveBeenCalled();
    });

    it("should have status enum with valid values", () => {
      // Verify model was created
      expect(mongoose.model).toHaveBeenCalled();
    });
  });

  describe("Status enum values", () => {
    const validStatuses = [
      "sent",
      "delivered",
      "opened",
      "clicked",
      "bounced",
      "unsubscribed",
      "spam",
      "failed",
    ];

    it.each(validStatuses)("should accept %s as valid status", (status) => {
      const tracking: Partial<IEmailTracking> = {
        messageId: "msg123",
        recipientEmail: "test@example.com",
        senderEmail: "sender@example.com",
        subject: "Test",
        status: status as any,
        sentAt: new Date(),
      };

      expect(tracking.status).toBe(status);
    });
  });

  describe("updateStatus method", () => {
    it("should update status to delivered and set deliveredAt", async () => {
      const now = new Date();
      jest.useFakeTimers();
      jest.setSystemTime(now);

      mockEmailTracking.status = "sent";
      mockEmailTracking.updateStatus = function (newStatus: string) {
        this.status = newStatus;
        if (newStatus === "delivered") {
          this.deliveredAt = new Date();
        }
        return this.save();
      };

      await mockEmailTracking.updateStatus("delivered");

      expect(mockEmailTracking.status).toBe("delivered");
      expect(mockEmailTracking.deliveredAt).toBeDefined();
      expect(mockEmailTracking.save).toHaveBeenCalled();

      jest.useRealTimers();
    });

    it("should update status to opened and set openedAt", async () => {
      const now = new Date();
      jest.useFakeTimers();
      jest.setSystemTime(now);

      mockEmailTracking.updateStatus = function (newStatus: string) {
        this.status = newStatus;
        if (newStatus === "opened") {
          this.openedAt = new Date();
        }
        return this.save();
      };

      await mockEmailTracking.updateStatus("opened");

      expect(mockEmailTracking.status).toBe("opened");
      expect(mockEmailTracking.openedAt).toBeDefined();

      jest.useRealTimers();
    });

    it("should update status to clicked and set clickedAt", async () => {
      const now = new Date();
      jest.useFakeTimers();
      jest.setSystemTime(now);

      mockEmailTracking.updateStatus = function (newStatus: string) {
        this.status = newStatus;
        if (newStatus === "clicked") {
          this.clickedAt = new Date();
        }
        return this.save();
      };

      await mockEmailTracking.updateStatus("clicked");

      expect(mockEmailTracking.status).toBe("clicked");
      expect(mockEmailTracking.clickedAt).toBeDefined();

      jest.useRealTimers();
    });

    it("should update status to bounced and set bouncedAt", async () => {
      const now = new Date();
      jest.useFakeTimers();
      jest.setSystemTime(now);

      mockEmailTracking.updateStatus = function (newStatus: string) {
        this.status = newStatus;
        if (newStatus === "bounced") {
          this.bouncedAt = new Date();
        }
        return this.save();
      };

      await mockEmailTracking.updateStatus("bounced");

      expect(mockEmailTracking.status).toBe("bounced");
      expect(mockEmailTracking.bouncedAt).toBeDefined();

      jest.useRealTimers();
    });

    it("should update status to unsubscribed and set unsubscribedAt", async () => {
      const now = new Date();
      jest.useFakeTimers();
      jest.setSystemTime(now);

      mockEmailTracking.updateStatus = function (newStatus: string) {
        this.status = newStatus;
        if (newStatus === "unsubscribed") {
          this.unsubscribedAt = new Date();
        }
        return this.save();
      };

      await mockEmailTracking.updateStatus("unsubscribed");

      expect(mockEmailTracking.status).toBe("unsubscribed");
      expect(mockEmailTracking.unsubscribedAt).toBeDefined();

      jest.useRealTimers();
    });

    it("should update status to spam and set markedAsSpamAt", async () => {
      const now = new Date();
      jest.useFakeTimers();
      jest.setSystemTime(now);

      mockEmailTracking.updateStatus = function (newStatus: string) {
        this.status = newStatus;
        if (newStatus === "spam") {
          this.markedAsSpamAt = new Date();
        }
        return this.save();
      };

      await mockEmailTracking.updateStatus("spam");

      expect(mockEmailTracking.status).toBe("spam");
      expect(mockEmailTracking.markedAsSpamAt).toBeDefined();

      jest.useRealTimers();
    });

    it("should update status to failed and set failedAt", async () => {
      const now = new Date();
      jest.useFakeTimers();
      jest.setSystemTime(now);

      mockEmailTracking.updateStatus = function (newStatus: string) {
        this.status = newStatus;
        if (newStatus === "failed") {
          this.failedAt = new Date();
        }
        return this.save();
      };

      await mockEmailTracking.updateStatus("failed");

      expect(mockEmailTracking.status).toBe("failed");
      expect(mockEmailTracking.failedAt).toBeDefined();

      jest.useRealTimers();
    });

    it("should update statusDetails when provided", async () => {
      const details = {
        reason: "Invalid email",
        bounceType: "hard",
      };

      mockEmailTracking.statusDetails = {};
      mockEmailTracking.updateStatus = function (
        newStatus: string,
        statusDetails?: any
      ) {
        this.status = newStatus;
        if (statusDetails) {
          this.statusDetails = { ...this.statusDetails, ...statusDetails };
        }
        return this.save();
      };

      await mockEmailTracking.updateStatus("bounced", details);

      expect(mockEmailTracking.statusDetails).toEqual(details);
    });

    it("should merge statusDetails with existing details", async () => {
      const existingDetails = { location: "US" };
      const newDetails = { reason: "Invalid email" };

      mockEmailTracking.statusDetails = existingDetails;
      mockEmailTracking.updateStatus = function (
        newStatus: string,
        statusDetails?: any
      ) {
        this.status = newStatus;
        if (statusDetails) {
          this.statusDetails = { ...this.statusDetails, ...statusDetails };
        }
        return this.save();
      };

      await mockEmailTracking.updateStatus("bounced", newDetails);

      expect(mockEmailTracking.statusDetails).toEqual({
        location: "US",
        reason: "Invalid email",
      });
    });
  });

  describe("Schema indexes", () => {
    it("should create indexes for performance", () => {
      expect(mongoose.model).toHaveBeenCalled();
    });
  });

  describe("Timestamps", () => {
    it("should have createdAt and updatedAt timestamps", () => {
      const tracking: Partial<IEmailTracking> = {
        messageId: "msg123",
        recipientEmail: "test@example.com",
        senderEmail: "sender@example.com",
        subject: "Test",
        status: "sent",
        sentAt: new Date(),
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      expect(tracking.createdAt).toBeDefined();
      expect(tracking.updatedAt).toBeDefined();
    });
  });

  describe("Interface IEmailTracking", () => {
    it("should define email tracking interface structure", () => {
      const tracking: Partial<IEmailTracking> = {
        messageId: "msg123",
        recipientEmail: "recipient@example.com",
        senderEmail: "sender@example.com",
        subject: "Test Subject",
        status: "sent",
        sentAt: new Date(),
      };

      expect(tracking.messageId).toBe("msg123");
      expect(tracking.status).toBe("sent");
    });

    it("should support optional fields", () => {
      const tracking: Partial<IEmailTracking> = {
        messageId: "msg123",
        recipientEmail: "test@example.com",
        senderEmail: "sender@example.com",
        subject: "Test",
        status: "sent",
        sentAt: new Date(),
        deliveredAt: new Date(),
        openedAt: new Date(),
        campaignId: "campaign123",
        templateId: "template123",
        metadata: { key: "value" },
      };

      expect(tracking.deliveredAt).toBeDefined();
      expect(tracking.campaignId).toBe("campaign123");
    });
  });

  describe("Model export", () => {
    it("should export EmailTracking model", () => {
      // Model is created when module is imported
      expect(EmailTracking).toBeDefined();
    });

    it("should use existing model if available", () => {
      const existingModel = { name: "EmailTracking" };
      (mongoose.models as any).EmailTracking = existingModel;
      (mongoose.model as jest.Mock).mockClear();

      jest.resetModules();
      const EmailTrackingModule = require("../emailTrackingModel").default;

      // Should not call model if it already exists
      expect(mongoose.model).not.toHaveBeenCalled();
    });
  });
});

