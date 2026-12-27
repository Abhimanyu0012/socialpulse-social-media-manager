(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.SocialPulseDemo = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  async function seedDemoData(db) {
    await db.clearAll();

    const kora = await db.repos.brands.create({
      id: "brand_kora_demo",
      name: "Kora Botanics (Demo)",
      handle: "@korabotanics.demo",
      industry: "D2C Skincare · India",
      platforms: ["Instagram", "YouTube Shorts"],
      isDemo: true
    });

    const veloce = await db.repos.brands.create({
      id: "brand_veloce_demo",
      name: "Veloce Coffee Roasters (Demo)",
      handle: "@velocecoffee.demo",
      industry: "Specialty Coffee & Cafe",
      platforms: ["Instagram", "LinkedIn"],
      isDemo: true
    });

    const p1 = await db.repos.posts.create({
      id: "post_demo_1",
      brandId: kora.id,
      title: "10% Niacinamide Barrier Routine — Reels Hook Test (Demo)",
      platform: "Instagram Reels",
      status: "Scheduled",
      scheduledFor: "2026-12-29 18:30",
      isDemo: true
    });

    const p2 = await db.repos.posts.create({
      id: "post_demo_2",
      brandId: kora.id,
      title: "Humid Weather Sunscreen Myth-Busting Carousel (Demo)",
      platform: "Instagram Carousel",
      status: "Needs Approval",
      scheduledFor: "2026-12-30 11:00",
      isDemo: true
    });

    await db.repos.posts.create({
      id: "post_demo_3",
      brandId: veloce.id,
      title: "Chikmagalur Single-Origin Pour Over Story (Demo)",
      platform: "Instagram Reels",
      status: "Draft",
      scheduledFor: "2026-12-31 09:00",
      isDemo: true
    });

    await db.repos.media.create({ brandId: kora.id, name: "niacinamide-hook-v1.mp4", kind: "video/mp4", sizeKb: 4200, isDemo: true });
    await db.repos.media.create({ brandId: veloce.id, name: "pour-over-hero.webp", kind: "image/webp", sizeKb: 380, isDemo: true });

    await db.repos.campaigns.create({ brandId: kora.id, name: "Winter Barrier Reset (Demo)", status: "Active", goal: "Saves & Profile Visits", isDemo: true });
    await db.repos.campaigns.create({ brandId: veloce.id, name: "Roastery Subscription Launch (Demo)", status: "Planned", goal: "Link Clicks", isDemo: true });

    await db.repos.analytics.create({ brandId: kora.id, date: "2026-12-27", reach: 18400, engagementRate: 4.2, followers: 12450, isDemo: true });
    await db.repos.analytics.create({ brandId: veloce.id, date: "2026-12-27", reach: 6900, engagementRate: 3.6, followers: 4820, isDemo: true });

    await db.repos.hashtags.create({ brandId: kora.id, tag: "#IndianSkincareRoutine", tier: "Niche", isDemo: true });
    await db.repos.hashtags.create({ brandId: veloce.id, tag: "#SpecialtyCoffeeIndia", tier: "Community", isDemo: true });

    await db.repos.competitors.create({ brandId: kora.id, handle: "@minimalist.sample", notes: "High-frequency ingredient education Reels", isDemo: true });
    await db.repos.competitors.create({ brandId: veloce.id, handle: "@bluetokai.sample", notes: "Brew-guide carousels + café reels", isDemo: true });

    await db.repos.approvals.create({ brandId: kora.id, postId: p2.id, reviewer: "Brand Lead (Demo)", state: "Pending", isDemo: true });

    await db.repos.activityLogs.create({ brandId: kora.id, action: "Seeded Kora Botanics demo workspace", actor: "System (Demo)", isDemo: true });
    await db.repos.activityLogs.create({ brandId: veloce.id, action: "Seeded Veloce Coffee demo workspace", actor: "System (Demo)", isDemo: true });
    await db.repos.activityLogs.create({ brandId: kora.id, action: `Queued "${p1.title}" for approval`, actor: "Abhimanyu (Demo)", isDemo: true });
  }

  return { seedDemoData };
});
