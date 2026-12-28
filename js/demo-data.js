(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.SocialPulseDemo = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  async function upsertDemo(repo, record) {
    const existing = await repo.get(record.id);
    if (existing) return existing;
    return repo.create(record);
  }

  async function removeDemoData(db) {
    let removed = 0;
    for (const storeName of db.stores) {
      const rows = await db.repos[storeName].list();
      for (const r of rows) {
        if (r.isDemo === true || /_demo$/.test(String(r.id || "")) || /demo/i.test(String(r.source || ""))) {
          await db.repos[storeName].delete(r.id);
          removed++;
        }
      }
    }
    return removed;
  }

  async function seedDemoData(db, { preserveExisting = false } = {}) {
    if (preserveExisting) {
      await removeDemoData(db);
    } else {
      await db.clearAll();
    }

    const cl1 = await db.repos.clients.create({
      id: "client_kora_demo",
      name: "Kora Botanics Pvt Ltd (Demo)",
      contactName: "Ananya Nair",
      contactEmail: "ananya@korabotanics.example.in",
      contactPhone: "+91 98765 00001",
      industry: "D2C Skincare · India",
      description: "Clean active skincare D2C brand focused on acne-prone and humid-climate routines.",
      audience: "Urban Indian Gen-Z & Millennials (20–34)",
      objectives: "Increase Reels saves, routine education, and product page click-throughs.",
      notes: "Monthly retainer demo client · Prefers clinical proof hooks.",
      startDate: "2026-10-01",
      status: "Active",
      isDemo: true
    });

    const cl2 = await db.repos.clients.create({
      id: "client_veloce_demo",
      name: "Veloce Coffee Roasters (Demo)",
      contactName: "Rohan Menon",
      contactEmail: "rohan@velocecoffee.example.in",
      contactPhone: "+91 98765 00002",
      industry: "Specialty Coffee & Cafe",
      description: "Single-origin Chikmagalur specialty coffee roastery and subscription brand.",
      audience: "Home brewers and remote professionals",
      objectives: "Subscription launches and brew-guide engagement.",
      notes: "Bi-weekly content batching demo client.",
      startDate: "2026-11-01",
      status: "Active",
      isDemo: true
    });

    const kora = await db.repos.brands.create({
      id: "brand_kora_demo",
      clientId: cl1.id,
      name: "Kora Botanics (Demo)",
      handle: "@korabotanics.demo",
      website: "https://korabotanics.example.in",
      industry: "D2C Skincare · India",
      audience: "Urban Indian Gen-Z & Millennials (20–34) with oily/acne-prone skin",
      voice: "Clinical, transparent, ingredient-first, zero exaggerated claims",
      pillars: ["Active Ingredient Education", "3-Step Routines", "UGC Dermatologist Proof"],
      platforms: ["Instagram Reels", "Instagram Carousel", "YouTube Shorts"],
      primaryColor: "#10b981",
      secondaryColor: "#f4bc68",
      guidelines: "Lead every Reel with a 3-second problem hook. Avoid 'fairness' claims.",
      logoDataUrl: "",
      isDemo: true
    });

    const veloce = await db.repos.brands.create({
      id: "brand_veloce_demo",
      clientId: cl2.id,
      name: "Veloce Coffee Roasters (Demo)",
      handle: "@velocecoffee.demo",
      website: "https://velocecoffee.example.in",
      industry: "Specialty Coffee & Cafe",
      audience: "Home brewers, remote tech workers, and cafe regulars in Bengaluru & Chandigarh",
      voice: "Warm, craft-obsessed, approachable barista tone",
      pillars: ["Brew Guides", "Origin Stories", "Roastery Drops"],
      platforms: ["Instagram Reels", "Instagram Carousel", "LinkedIn"],
      primaryColor: "#f4bc68",
      secondaryColor: "#9275e8",
      guidelines: "Show grind size and brew ratios on-screen in the first 5 seconds.",
      logoDataUrl: "",
      isDemo: true
    });

    const m1 = await db.repos.media.create({
      id: "media_demo_1",
      brandId: kora.id,
      name: "niacinamide-hook-v1.svg",
      kind: "image",
      folder: "Reels",
      tags: ["niacinamide", "hook"],
      sizeKb: 14,
      dataUrl: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 600 400'%3E%3Crect width='600' height='400' fill='%230f172a'/%3E%3Ccircle cx='300' cy='180' r='88' fill='%2310b981' opacity='0.22'/%3E%3Ctext x='300' y='185' text-anchor='middle' fill='%2310b981' font-family='sans-serif' font-size='26' font-weight='700'%3E10%25 Niacinamide (Demo)%3C/text%3E%3Ctext x='300' y='220' text-anchor='middle' fill='%2394a3b8' font-family='sans-serif' font-size='15'%3EKora Botanics · Reels Asset%3C/text%3E%3C/svg%3E",
      isDemo: true
    });

    const m2 = await db.repos.media.create({
      id: "media_demo_2",
      brandId: kora.id,
      name: "sunscreen-slide-2.svg",
      kind: "image",
      folder: "Carousels",
      tags: ["sunscreen", "carousel"],
      sizeKb: 12,
      dataUrl: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 600 400'%3E%3Crect width='600' height='400' fill='%23162033'/%3E%3Ctext x='300' y='185' text-anchor='middle' fill='%23f4bc68' font-family='sans-serif' font-size='24' font-weight='700'%3EHumid Weather SPF Guide%3C/text%3E%3Ctext x='300' y='220' text-anchor='middle' fill='%2394a3b8' font-family='sans-serif' font-size='15'%3EKora Botanics · Slide 02%3C/text%3E%3C/svg%3E",
      isDemo: true
    });

    const m3 = await db.repos.media.create({
      id: "media_demo_3",
      brandId: veloce.id,
      name: "pour-over-hero.svg",
      kind: "image",
      folder: "Brand Assets",
      tags: ["v60", "chikmagalur"],
      sizeKb: 13,
      dataUrl: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 600 400'%3E%3Crect width='600' height='400' fill='%231b1510'/%3E%3Ctext x='300' y='185' text-anchor='middle' fill='%23f4bc68' font-family='sans-serif' font-size='24' font-weight='700'%3EChikmagalur Estate V60%3C/text%3E%3Ctext x='300' y='220' text-anchor='middle' fill='%23cbd5e1' font-family='sans-serif' font-size='15'%3EVeloce Coffee (Demo Asset)%3C/text%3E%3C/svg%3E",
      isDemo: true
    });

    const c1 = await db.repos.campaigns.create({ id: "camp_demo_1", brandId: kora.id, name: "Winter Barrier Reset (Demo)", status: "Active", goal: "Saves & Profile Visits", isDemo: true });
    const c2 = await db.repos.campaigns.create({ id: "camp_demo_2", brandId: veloce.id, name: "Roastery Subscription Launch (Demo)", status: "Planned", goal: "Link Clicks", isDemo: true });

    const p1 = await db.repos.posts.create({
      id: "post_demo_1",
      brandId: kora.id,
      title: "10% Niacinamide Barrier Routine — Reels Hook Test (Demo)",
      platform: "Instagram Reels",
      format: "Reel",
      captions: [
        "Stop layering 4 actives on oily skin. Here is why 10% Niacinamide + 1% Zinc calms midday shine in 14 days.",
        "Oily skin in humid weather? Save this 2-step morning barrier routine."
      ],
      hashtags: "#IndianSkincare #NiacinamideSerum #OilySkinRoutine",
      cta: "Comment ROUTINE for the 3-step guide",
      mediaIds: [m1.id],
      campaignId: c1.id,
      notes: "Test Hook A vs Hook B on Reels.",
      status: "Scheduled",
      scheduledDate: "2026-12-28",
      scheduledFor: "2026-12-28 18:30",
      isDemo: true
    });

    const p2 = await db.repos.posts.create({
      id: "post_demo_2",
      brandId: kora.id,
      title: "Humid Weather Sunscreen Myth-Busting Carousel (Demo)",
      platform: "Instagram Carousel",
      format: "Carousel",
      captions: [
        "3 sunscreen myths that trigger closed comedones in Indian humidity — swipe to fix your morning layer."
      ],
      hashtags: "#SunscreenIndia #SkincareMyths",
      cta: "Save this post before your next restock",
      mediaIds: [m1.id, m2.id],
      campaignId: c1.id,
      notes: "Waiting for Brand Lead approval on Slide 3.",
      status: "In Review",
      scheduledDate: "2026-12-29",
      scheduledFor: "2026-12-29 11:00",
      isDemo: true
    });

    await db.repos.posts.create({
      id: "post_demo_3",
      brandId: veloce.id,
      title: "Chikmagalur Single-Origin Pour Over Story (Demo)",
      platform: "Instagram Reels",
      format: "Reel",
      captions: ["15g medium-fine grind, 250ml at 93°C. Taste notes of roasted hazelnut & dark cacao."],
      hashtags: "#SpecialtyCoffeeIndia #V60Recipe",
      cta: "Order fresh roast via link in bio",
      mediaIds: [m3.id],
      campaignId: c2.id,
      notes: "Drafting B-roll timestamps.",
      status: "Draft",
      scheduledDate: "2026-12-30",
      scheduledFor: "2026-12-30 09:00",
      isDemo: true
    });

    await db.repos.analytics.create({ brandId: kora.id, date: "2026-12-20", platform: "Instagram Reels", format: "Reel", campaignId: c1.id, postTitle: "Niacinamide 3s Hook (Demo)", reach: 9200, impressions: 11400, likes: 310, comments: 28, shares: 44, saves: 92, followers: 12050, linkClicks: 85, videoViews: 7800, source: "Demo (Simulated)", isDemo: true });
    await db.repos.analytics.create({ brandId: kora.id, date: "2026-12-24", platform: "Instagram Carousel", format: "Carousel", campaignId: c1.id, postTitle: "Sunscreen Myths Slide (Demo)", reach: 12800, impressions: 15900, likes: 420, comments: 45, shares: 78, saves: 195, followers: 12260, linkClicks: 140, videoViews: 0, source: "Demo (Simulated)", isDemo: true });
    await db.repos.analytics.create({ brandId: kora.id, date: "2026-12-27", platform: "Instagram Reels", format: "Reel", campaignId: c1.id, postTitle: "Winter Barrier Routine (Demo)", reach: 18400, impressions: 22100, likes: 560, comments: 54, shares: 98, saves: 240, followers: 12450, linkClicks: 210, videoViews: 15100, source: "Demo (Simulated)", isDemo: true });
    await db.repos.analytics.create({ brandId: veloce.id, date: "2026-12-27", platform: "Instagram Reels", format: "Reel", campaignId: c2.id, postTitle: "V60 Pour Over (Demo)", reach: 6900, impressions: 8200, likes: 190, comments: 18, shares: 22, saves: 54, followers: 4820, linkClicks: 64, videoViews: 5100, source: "Demo (Simulated)", isDemo: true });

    await db.repos.hashtags.create({ brandId: kora.id, tag: "#IndianSkincareRoutine", tier: "Niche", isDemo: true });
    await db.repos.hashtags.create({ brandId: veloce.id, tag: "#SpecialtyCoffeeIndia", tier: "Community", isDemo: true });

    await db.repos.competitors.create({ brandId: kora.id, handle: "@minimalist.sample", notes: "High-frequency ingredient education Reels", isDemo: true });
    await db.repos.competitors.create({ brandId: veloce.id, handle: "@bluetokai.sample", notes: "Brew-guide carousels + café reels", isDemo: true });

    await db.repos.approvals.create({ brandId: kora.id, postId: p2.id, reviewer: "Brand Lead (Demo)", state: "Pending", isDemo: true });

    await db.repos.activityLogs.create({ brandId: kora.id, action: "Seeded Kora Botanics demo workspace", actor: "System (Demo)", isDemo: true });
    await db.repos.activityLogs.create({ brandId: veloce.id, action: "Seeded Veloce Coffee demo workspace", actor: "System (Demo)", isDemo: true });
    await db.repos.activityLogs.create({ brandId: kora.id, action: `Queued "${p1.title}" (Internal planning status: Scheduled)`, actor: "Abhimanyu (Demo)", isDemo: true });

    await db.repos.tasks.create({
      id: "task_demo_1",
      clientId: cl1.id,
      brandId: kora.id,
      campaignId: c1.id,
      postId: p2.id,
      title: "Finalize Slide 3 sunscreen proof citation (Demo)",
      priority: "High",
      dueDate: "2026-12-29",
      status: "In Progress",
      notes: "Attach dermatologist reference before client approval.",
      completedAt: "",
      isDemo: true
    });
    await db.repos.tasks.create({
      id: "task_demo_2",
      clientId: cl2.id,
      brandId: veloce.id,
      campaignId: c2.id,
      title: "Shoot V60 pour-over B-roll clips (Demo)",
      priority: "Medium",
      dueDate: "2026-12-31",
      status: "To Do",
      notes: "Show 93°C kettle pour and bloom timer.",
      completedAt: "",
      isDemo: true
    });
    await db.repos.tasks.create({
      id: "task_demo_3",
      clientId: cl1.id,
      brandId: kora.id,
      campaignId: c1.id,
      title: "Export December monthly client report (Demo)",
      priority: "Low",
      dueDate: "2026-12-27",
      status: "To Do",
      notes: "Overdue sample task to verify deadline tracking.",
      completedAt: "",
      isDemo: true
    });

    await db.repos.recommendations.create({
      id: "rec_demo_1",
      recKey: `rec_time_${kora.id}`,
      brandId: kora.id,
      title: "Log posting times for Best-Time intelligence",
      status: "New",
      isDemo: true
    });
  }

  return { seedDemoData, removeDemoData };
});
