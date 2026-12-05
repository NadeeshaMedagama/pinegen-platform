import { EmailService } from "@/lib/emailService";
import { supportNotificationEmailTemplate } from "@/backend/templates/supportNotificationEmail";
import { serverLogger } from "@/lib/serverLogger";

interface SupportNotificationData {
  userEmail: string;
  userName?: string;
  message: string;
  userType: "verified" | "anonymous";
  timestamp: string;
  userId?: string;
  anonId?: string;
}

export class SupportNotificationService {
  private static readonly ADMIN_EMAILS = [
    "asanthilokuge8@gmail.com",
    "pinescriptsai@gmail.com",
  ];

  public static async sendNewMessageNotification(
    data: SupportNotificationData
  ): Promise<boolean> {
    try {
      if (!process.env.RESEND_API_KEY) {
        await serverLogger.error(
          "RESEND_API_KEY is not set - cannot send support notification",
          new Error("Email service configuration error"),
          { module: "supportNotificationService" }
        );
        return false;
      }

      const htmlContent = supportNotificationEmailTemplate(data);

      const result = await EmailService.sendEmail({
        from: "PineGen AI Support <no-reply@pinegen.ai>",
        to: this.ADMIN_EMAILS,
        subject: `🚨 New Support Message from ${data.userEmail || "Anonymous User"}`,
        html: htmlContent,
      });

      if (result.success) {
        return true;
      } else {
        await serverLogger.error(
          "Failed to send support notification email",
          new Error(result.error || "Unknown error"),
          { module: "supportNotificationService" }
        );
        return false;
      }
    } catch (error) {
      await serverLogger.error(
        "Failed to send support notification email",
        error instanceof Error ? error : new Error(String(error)),
        { module: "supportNotificationService" }
      );
      return false;
    }
  }
}
