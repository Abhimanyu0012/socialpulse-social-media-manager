(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.SocialPulseAssistant = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const PLATFORM_GUIDANCE = {
    "Instagram Reels": { limit: 2200, guidance: "Open with a 3-second visual/text hook. Keep on-screen captions concise and end with a save/comment CTA." },
    "Instagram Carousel": { limit: 2200, guidance: "Slide 1 = bold curiosity/problem hook. Slides 2–5 = 1 clear takeaway per slide. Final slide = save CTA." },
    "LinkedIn": { limit: 3000, guidance: "Strong 2-line opener before the 'see more' fold. Use short paragraphs and end with a discussion question." },
    "X / Twitter": { limit: 280, guidance: "One sharp claim or contrarian insight under 280 chars; move supporting proof into replies." },
    "YouTube Shorts": { limit: 100, guidance: "Title under 60–100 chars with searchable keywords; front-load the outcome in the first 2 seconds." }
  };

  const TONE_SUGGESTIONS = ["Clinical & Proof-Led", "Warm & Conversational", "Direct & Contrarian", "Educational Step-by-Step"];
  const CTA_SUGGESTIONS = [
    "Save this checklist for your next restock",
    "Comment 'GUIDE' if you want the full breakdown",
    "Share with a teammate who needs this workflow",
    "Check the link in bio for full specs"
  ];
  const PILLAR_SUGGESTIONS = ["Problem-Solution Education", "Myth-Busting", "Behind-the-Scenes Process", "Customer Proof & Case Study"];

  class RuleBasedProvider {
    constructor() {
      this.id = "rule-based";
      this.label = "Local Rule-Based Engine (No external AI model connected)";
      this.isRealAi = false;
    }

    async generate({ topic = "Product Launch", platform = "Instagram Reels", tone = "Direct", pillar = "Education", audience = "Target buyers" } = {}) {
      const cleanTopic = (topic || "your topic").trim();
      const guide = PLATFORM_GUIDANCE[platform] || PLATFORM_GUIDANCE["Instagram Reels"];

      const ideas = [
        `3 mistakes ${audience} make with ${cleanTopic} (and the 10-second fix)`,
        `Before vs. After: What changed when we simplified ${cleanTopic}`,
        `Myth vs. Fact: The truth about ${cleanTopic} in 2026`
      ];

      const templates = [
        { name: "Hook → Proof → CTA", body: `Stop guessing with ${cleanTopic}.\n\nHere is the simple ${pillar.toLowerCase()} framework we use for ${audience}.\n\nSave this post to test it this week.` },
        { name: "PAS (Problem-Agitate-Solve)", body: `Struggling with ${cleanTopic}? Most ${audience} waste time on tactics that don't move the needle.\n\nFocus on one measurable shift today.` }
      ];

      const variations = [
        `[Direct Hook · ${tone}] ${cleanTopic}: the 1 change that actually matters for ${audience}.`,
        `[Storytelling · ${tone}] We audited 10 workflows around ${cleanTopic} — here is the pattern nobody talks about.`,
        `[Checklist · ${tone}] Save this 3-step ${cleanTopic} playbook before your next campaign.`
      ];

      return {
        providerLabel: this.label,
        isRealAi: false,
        platformGuidance: guide,
        ideas,
        templates,
        variations,
        tones: TONE_SUGGESTIONS,
        ctas: CTA_SUGGESTIONS,
        pillars: PILLAR_SUGGESTIONS
      };
    }
  }

  function createContentProvider(config = {}) {
    if (config.mode === "custom" && config.adapter && typeof config.adapter.generate === "function") {
      return config.adapter;
    }
    return new RuleBasedProvider();
  }

  return {
    PLATFORM_GUIDANCE,
    TONE_SUGGESTIONS,
    CTA_SUGGESTIONS,
    PILLAR_SUGGESTIONS,
    RuleBasedProvider,
    createContentProvider
  };
});
