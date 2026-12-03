import { Router } from "express";
import { User, Notification } from "../models/index.js";
import { requireAuth } from "../middleware/auth.js";
import { birthdayCardSvg, isBirthdayToday, ageTurning } from "../utils/birthdayCard.js";

const r = Router();

r.get("/status", requireAuth, (req, res) => {
  const u = req.user;
  res.json({
    hasDob: !!u.dateOfBirth,
    isToday: isBirthdayToday(u.dateOfBirth),
    age: u.dateOfBirth ? ageTurning(u.dateOfBirth) : null,
  });
});

r.get("/card.svg", requireAuth, (req, res) => {
  res.type("image/svg+xml");
  res.set("Cache-Control", "no-store");
  res.send(birthdayCardSvg(req.user));
});

// Runs on boot and hourly: notifies each user once per year on their birthday.
export async function runBirthdayChecks() {
  try {
    const now = new Date();
    const year = now.getFullYear();
    const users = await User.find({
      dateOfBirth: { $ne: null },
      $or: [{ lastBirthdayYear: { $ne: year } }, { lastBirthdayYear: { $exists: false } }],
    }).select("name dateOfBirth lastBirthdayYear");
    for (const u of users) {
      const d = new Date(u.dateOfBirth);
      if (d.getMonth() === now.getMonth() && d.getDate() === now.getDate()) {
        await Notification.create({
          recipientId: u._id,
          type: "birthday",
          message: `Happy Birthday, ${u.name}! Your personalized card for ${year} is ready on your dashboard.`,
        });
        u.lastBirthdayYear = year;
        await u.save();
      }
    }
  } catch (e) {
    console.error("Birthday check failed:", e.message);
  }
}

export default r;
