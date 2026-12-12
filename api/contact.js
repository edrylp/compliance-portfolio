import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

function escapeHtml(value = "") {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { name, email, message } = req.body || {};
    const cleanName = name?.trim();
    const cleanEmail = email?.trim();
    const cleanMessage = message?.trim();

    if (!cleanName || !cleanEmail || !cleanMessage) {
      return res.status(400).json({ error: "Missing required fields." });
    }

    const safeName = escapeHtml(cleanName);
    const safeEmail = escapeHtml(cleanEmail);
    const safeMessage = escapeHtml(cleanMessage).replace(/\n/g, "<br />");

    const { data, error } = await resend.emails.send({
      from: process.env.RESEND_FROM_EMAIL || "Compliance_Portfolio <onboarding@resend.dev>",
      to: process.env.EMAIL_USER,
      replyTo: cleanEmail,
      subject: `New message from ${cleanName} via Compliance Porfolio`,
      html: `
        <div>
          <h1>New Contact Form Message</h1>
          <p><strong>Name: </strong>${safeName}</p>
          <p><strong>Email: </strong>${safeEmail}</p>
          <p><strong>Message: </strong><br />${safeMessage}</p>
        </div>
      `,
    });

    if (error) {
      console.error("Resend Error:", error);
      return res.status(400).json({ error });
    }

    return res.status(200).json({
      success: true,
      message: "Email sent successfully!",
      id: data?.id,
    });
  } catch (error) {
    console.error("Error sending email:", error);
    return res
      .status(500)
      .json({ error: "Failed to send email. Please try again later." });
  }
}
