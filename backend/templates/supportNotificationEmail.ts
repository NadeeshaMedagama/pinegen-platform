interface SupportNotificationData {
  userEmail: string;
  userName?: string;
  message: string;
  userType: "verified" | "anonymous";
  timestamp: string;
  userId?: string;
  anonId?: string;
}

export const supportNotificationEmailTemplate = (
  data: SupportNotificationData,
) => {
  const { userEmail, userName, message, userType, timestamp, userId, anonId } =
    data;

  // Truncate message if too long for email
  const truncatedMessage =
    message.length > 200 ? message.substring(0, 200) + "..." : message;

  // Format timestamp
  const formattedTime = new Date(timestamp).toLocaleString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZoneName: "short",
  });

  return `
          <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8" />
        <title>New Support Message - PineGen AI</title>
        <style>
          body {
            margin: 0;
            padding: 0;
            background: linear-gradient(135deg, #0f172a, #1e293b);
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            color: #f1f5f9;
            text-align: center;
          }
      
          .container {
            max-width: 600px;
            margin: 60px auto;
            padding: 40px;
            border-radius: 20px;
            background: rgba(255, 255, 255, 0.06);
            box-shadow: 0 8px 30px rgba(0, 0, 0, 0.4);
            backdrop-filter: blur(12px);
            -webkit-backdrop-filter: blur(12px);
          }
      
          .logo {
            width: 72px;
            height: 72px;
            border-radius: 50%;
            object-fit: cover;
            margin-bottom: 20px;
            border: 2px solid rgba(255,255,255,0.2);
          }
      
          h1 {
            font-size: 24px;
            font-weight: 700;
            margin-bottom: 16px;
            color: rgb(239, 68, 68);
          }
      
          .user-info {
            background: rgba(255, 255, 255, 0.1);
            border-radius: 12px;
            padding: 20px;
            margin: 20px 0;
            text-align: left;
          }
      
          .user-info h3 {
            margin: 0 0 10px 0;
            color: #f1f5f9;
            font-size: 16px;
          }
      
          .user-info p {
            margin: 5px 0;
            color: #cbd5e1;
            font-size: 14px;
          }
      
          .message-preview {
            background: rgba(255, 255, 255, 0.1);
            border-radius: 12px;
            padding: 20px;
            margin: 20px 0;
            text-align: left;
            border-left: 4px solid #7e0093;
          }
      
          .message-preview h4 {
            margin: 0 0 10px 0;
            color: #f1f5f9;
            font-size: 16px;
          }
      
          .message-text {
            color: #e2e8f0;
            font-size: 14px;
            line-height: 1.6;
            background: rgba(0, 0, 0, 0.3);
            padding: 15px;
            border-radius: 8px;
            margin-top: 10px;
            white-space: pre-wrap;
          }
      
          .button {
            display: inline-block;
            margin-top: 30px;
            padding: 14px 36px;
            background: linear-gradient(to right, #7e0093, #ff00e5);
            color: white;
            font-size: 16px;
            font-weight: 600;
            text-decoration: none;
            border-radius: 999px;
            box-shadow: 0 0 12px rgba(126, 0, 147, 0.5);
          }
      
          .button:hover {
            opacity: 0.95;
          }
      
          .meta-info {
            margin-top: 30px;
            font-size: 12px;
            color: #94a3b8;
            line-height: 1.5;
          }
      
          .footer {
            margin-top: 30px;
            font-size: 12px;
            color: #94a3b8;
          }
      
          .badge {
            display: inline-block;
            padding: 4px 8px;
            border-radius: 6px;
            font-size: 12px;
            font-weight: 600;
          }
      
          .badge-verified {
            background: rgba(34, 197, 94, 0.2);
            color: #22c55e;
          }
      
          .badge-anonymous {
            background: rgba(251, 191, 36, 0.2);
            color: #fbbf24;
          }
        </style>
      </head>
      <body>
        <center>
          <div class="container">
            <img src="https://cms.pinegen.ai/uploads/logo_secondary_65fb034436.png" alt="PineGen AI Logo" class="logo" />
      
            <h1>🚨 New Support Message</h1>
            
            <div class="user-info">
              <h3>User Information</h3>
              <p><strong>Email:</strong> ${userEmail || "Not provided"}</p>
              <p><strong>Name:</strong> ${userName || "Not provided"}</p>
              <p><strong>User Type:</strong> <span class="badge ${userType === "verified" ? "badge-verified" : "badge-anonymous"}">${userType.toUpperCase()}</span></p>
              <p><strong>Time:</strong> ${formattedTime}</p>
              ${userId ? `<p><strong>User ID:</strong> ${userId}</p>` : ""}
              ${anonId ? `<p><strong>Anonymous ID:</strong> ${anonId}</p>` : ""}
            </div>
      
            <div class="message-preview">
              <h4>Message Content</h4>
              <div class="message-text">${truncatedMessage}</div>
              ${message.length > 200 ? '<p style="color: #94a3b8; font-size: 12px; margin-top: 10px;">Message truncated. View full message in support system.</p>' : ""}
            </div>

            <div class="meta-info">
              This email was automatically generated when a new support message was received.<br>
              Please respond to the user through the support system.
            </div>
      
            <div class="footer">
              &copy; 2025 PineGen AI - Support Team Notification
            </div>
          </div>
        </center>
      </body>
      </html>
        `;
};
