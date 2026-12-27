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
    "Instagram Post": { limit: 2200, guidance: "Strong 1-line opener before the fold, short spacing, 3–8 niche hashtags, and a Save CTA." },
    "Facebook": { limit: 63206, guidance: "Conversational opener with a relatable question, 1–3 hashtags max, and a share or comment prompt." },
    "LinkedIn": { limit: 3000, guidance: "Strong 2-line opener before the 'see more' fold. Use short paragraphs and end with a discussion question." },
    "X / Twitter": { limit: 280, guidance: "One sharp claim or contrarian insight under 280 chars; move supporting proof into replies." },
    "YouTube Shorts": { limit: 100, guidance: "Title under 60–100 chars with searchable keywords; front-load the outcome in the first 2 seconds." }
  };

  const TONE_SUGGESTIONS = ["Clinical & Proof-Led", "Warm & Conversational", "Direct & Contrarian", "Educational Step-by-Step"];
  const OBJECTIVES = ["Awareness", "Engagement", "Traffic", "Leads", "Sales", "Community Growth"];
  const CTA_SUGGESTIONS = [
    "Save this checklist for your next restock",
    "Comment 'GUIDE' if you want the full breakdown",
    "Share with a teammate who needs this workflow",
    "Check the link in bio for full specs"
  ];
  const OBJECTIVE_CTAS = {
    Awareness: "Share this with someone who needs a clearer starting point.",
    Engagement: "Comment your biggest challenge below so we can break it down next.",
    Traffic: "Read the full step-by-step guide via the link in bio.",
    Leads: "Comment 'GUIDE' and we will share the checklist link.",
    Sales: "Tap the product link to compare specs and pick your fit.",
    "Community Growth": "Follow along for weekly behind-the-scenes teardowns."
  };
  const PILLAR_SUGGESTIONS = ["Problem-Solution Education", "Myth-Busting", "Behind-the-Scenes Process", "Customer Proof & Case Study"];

  class RuleBasedProvider {
    constructor() {
      this.id = "rule-based";
      this.label = "Local Rule-Based Engine (No external AI model connected)";
      this.isRealAi = false;
    }

    async generate({
      topic = "Product Launch",
      platform = "Instagram Reels",
      tone = "Direct & Contrarian",
      pillar = "Problem-Solution Education",
      audience = "Target buyers",
      objective = "Engagement",
      brandVoice = "",
      brandName = ""
    } = {}) {
      const cleanTopic = (topic || "your topic").trim();
      const cleanAudience = (audience || "target buyers").trim();
      const cleanVoice = (brandVoice || tone || "Clear").trim();
      const guide = PLATFORM_GUIDANCE[platform] || PLATFORM_GUIDANCE["Instagram Reels"];
      const ctaLine = OBJECTIVE_CTAS[objective] || CTA_SUGGESTIONS[0];
      const brandPrefix = brandName ? `${brandName} · ` : "";

      const ideas = [
        `3 mistakes ${cleanAudience} make with ${cleanTopic} (and the 10-second fix)`,
        `Before vs. After: What changed when we simplified ${cleanTopic}`,
        `Myth vs. Fact: The truth about ${cleanTopic} for ${cleanAudience}`
      ];

      const hooks = [
        `Stop overcomplicating ${cleanTopic} — here is what actually works for ${cleanAudience}.`,
        `3 things I wish ${cleanAudience} knew before testing ${cleanTopic}.`,
        `Why most ${cleanTopic} advice fails (and the ${pillar.toLowerCase()} fix).`,
        `Quick ${cleanTopic} teardown: what moved the numbers this week.`
      ];

      const shortVariations = [
        `${hooks[0]}\n\n${ctaLine}`,
        `${hooks[1]}\n\nFocus on one repeatable habit in ${cleanTopic} today.\n\n${ctaLine}`,
        `[${tone}] ${cleanTopic}: skip the fluff and measure one outcome for ${cleanAudience}.\n\n${ctaLine}`
      ];

      const longVariations = [
        `${hooks[0]}\n\nMost ${cleanAudience} get stuck because they change too many variables at once.\n\nHere is our ${pillar.toLowerCase()} checklist (${brandPrefix}voice: ${cleanVoice}):\n1. Define the single baseline metric first.\n2. Cut the noise and test one ${cleanTopic} angle for 48 hours.\n3. Review saves, replies, and actual clicks before scaling.\n\n${ctaLine}`,
        `${hooks[2]}\n\nWhen we audited ${cleanTopic} for ${cleanAudience}, two gaps kept showing up: unclear positioning in line 1 and a weak next step.\n\nFix those two lines first before touching formats or budgets.\n\n${ctaLine}`
      ];

      const templates = [
        { name: "Hook → Proof → CTA", body: `Stop guessing with ${cleanTopic}.\n\nHere is the simple ${pillar.toLowerCase()} framework we use for ${cleanAudience}.\n\n${ctaLine}` },
        { name: "PAS (Problem-Agitate-Solve)", body: `Struggling with ${cleanTopic}? Most ${cleanAudience} waste time on tactics that don't move the needle.\n\nFocus on one measurable shift today.\n\n${ctaLine}` }
      ];

      const variations = [...shortVariations];

      return {
        providerLabel: this.label,
        isRealAi: false,
        platformGuidance: guide,
        objective,
        brandVoice: cleanVoice,
        ideas,
        hooks,
        shortVariations,
        longVariations,
        templates,
        variations,
        tones: TONE_SUGGESTIONS,
        objectives: OBJECTIVES,
        ctas: [ctaLine, ...CTA_SUGGESTIONS.filter((c) => c !== ctaLine)],
        pillars: PILLAR_SUGGESTIONS
      };
    }

    rewriteCaption({ caption = "", tone = "Direct & Contrarian", platform = "Instagram Reels", objective = "Engagement", brandVoice = "" } = {}) {
      const raw = String(caption || "").trim();
      if (!raw) {
        return {
          rewritten: "",
          notes: ["Enter a draft caption first to rewrite or adjust tone."],
          isRealAi: false
        };
      }
      const guide = PLATFORM_GUIDANCE[platform] || PLATFORM_GUIDANCE["Instagram Reels"];
      const sentences = raw.split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter(Boolean);
      const opener = sentences[0] || raw;
      const body = sentences.slice(1).join("\n\n");
      const cta = OBJECTIVE_CTAS[objective] || CTA_SUGGESTIONS[0];

      let adjustedOpener = opener;
      if (tone === "Direct & Contrarian" && !/^stop|why|most/i.test(opener)) {
        adjustedOpener = `Stop scrolling: ${opener.charAt(0).toLowerCase() + opener.slice(1)}`;
      } else if (tone === "Warm & Conversational" && !/^(quick|hey|here)/i.test(opener)) {
        adjustedOpener = `Quick note — ${opener.charAt(0).toLowerCase() + opener.slice(1)}`;
      } else if (tone === "Educational Step-by-Step" && !/^(how|step|3)/i.test(opener)) {
        adjustedOpener = `How it works: ${opener}`;
      } else if (tone === "Clinical & Proof-Led") {
        adjustedOpener = opener.replace(/!+/g, ".");
      }

      let rewritten = [adjustedOpener, body, cta].filter(Boolean).join("\n\n");
      if (rewritten.length > guide.limit) {
        rewritten = rewritten.slice(0, Math.max(40, guide.limit - 3)).trim() + "...";
      }

      return {
        rewritten,
        notes: [
          `Adjusted opener for "${tone}" tone${brandVoice ? ` (brand voice: ${brandVoice})` : ""}.`,
          `Formatted with mobile line breaks and ${objective} CTA within ${guide.limit}-char ${platform} limit.`
        ],
        isRealAi: false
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
    OBJECTIVES,
    CTA_SUGGESTIONS,
    OBJECTIVE_CTAS,
    PILLAR_SUGGESTIONS,
    RuleBasedProvider,
    createContentProvider
  };
});
