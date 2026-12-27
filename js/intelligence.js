(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.SocialPulseIntelligence = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const PLATFORM_RULES = {
    "Instagram Reels": {
      idealMin: 60, idealMax: 350, maxLen: 2200,
      minTags: 3, maxTags: 8, hookMax: 95,
      note: "Short hook before truncation + 3–8 relevant tags + Save/Comment CTA."
    },
    "Instagram Carousel": {
      idealMin: 120, idealMax: 900, maxLen: 2200,
      minTags: 3, maxTags: 8, hookMax: 100,
      note: "Slide-ready structure with line breaks, 3–8 tags, and a Save CTA."
    },
    "Instagram Post": {
      idealMin: 80, idealMax: 600, maxLen: 2200,
      minTags: 3, maxTags: 8, hookMax: 100,
      note: "Clear 1-line opener, scannable spacing, and 3–8 focused tags."
    },
    "Facebook": {
      idealMin: 60, idealMax: 450, maxLen: 63206,
      minTags: 1, maxTags: 3, hookMax: 110,
      note: "Conversational opener, 1–3 hashtags max, and a share or question CTA."
    },
    "LinkedIn": {
      idealMin: 180, idealMax: 1300, maxLen: 3000,
      minTags: 2, maxTags: 5, hookMax: 120,
      note: "2-line hook before 'see more', short paragraphs, and 2–5 niche tags."
    },
    "X / Twitter": {
      idealMin: 40, idealMax: 240, maxLen: 280,
      minTags: 0, maxTags: 2, hookMax: 140,
      note: "Punchy single claim under 280 chars; 0–2 tags max."
    },
    "YouTube Shorts": {
      idealMin: 25, idealMax: 90, maxLen: 100,
      minTags: 2, maxTags: 4, hookMax: 70,
      note: "Searchable title under 100 chars with outcome upfront."
    }
  };

  function getPlatformRule(platform) {
    return PLATFORM_RULES[platform] || PLATFORM_RULES["Instagram Reels"];
  }

  function parseHashtags(raw = "") {
    const matches = String(raw || "").match(/#[a-zA-Z0-9_]+/g) || [];
    const seen = new Set();
    const unique = [];
    for (const m of matches) {
      const low = m.toLowerCase();
      if (!seen.has(low)) {
        seen.add(low);
        unique.push(m);
      }
    }
    return unique;
  }

  function tokenize(text = "") {
    return String(text || "")
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length >= 3);
  }

  /**
   * Deterministic, explainable Content Quality Scoring Engine (0–100).
   */
  function scorePostContent({
    title = "",
    caption = "",
    hashtags = "",
    cta = "",
    platform = "Instagram Reels",
    format = "Reel",
    brand = null
  } = {}) {
    const rule = getPlatformRule(platform);
    const cleanCap = String(caption || "").trim();
    const cleanTitle = String(title || "").trim();
    const cleanCta = String(cta || "").trim();
    const tags = parseHashtags(hashtags);

    const strengths = [];
    const weaknesses = [];
    const recommendations = [];

    // 1. Hook Strength (20 pts)
    const lines = cleanCap.split(/\n+/).map((l) => l.trim()).filter(Boolean);
    const firstLine = lines[0] || "";
    let hookScore = 0;
    if (firstLine.length > 0) {
      hookScore += 6;
      if (firstLine.length <= rule.hookMax) {
        hookScore += 5;
      } else {
        weaknesses.push(`Opening line is ${firstLine.length} chars (over ${rule.hookMax}-char fold target).`);
        recommendations.push(`Tighten the first line under ${rule.hookMax} characters so it hooks before truncation.`);
      }
      if (/[?!]|\d+|stop|why|how|mistake|truth|avoid|tested|save|fix|secret|checklist/i.test(firstLine)) {
        hookScore += 6;
        strengths.push("Opening line uses a clear curiosity, number, or problem trigger.");
      } else {
        recommendations.push("Lead the first line with a specific number, question, or customer pain point.");
      }
      if (firstLine.split(/\s+/).length >= 4) hookScore += 3;
    } else {
      weaknesses.push("Caption is empty — no opening hook detected.");
      recommendations.push("Write a strong 1-line hook to open your post.");
    }

    // 2. Readability & Structure (20 pts)
    let readScore = 0;
    const words = cleanCap ? cleanCap.split(/\s+/).filter(Boolean) : [];
    if (words.length >= 8) {
      readScore += 6;
      if (lines.length >= 2 || platform === "X / Twitter" || platform === "YouTube Shorts") {
        readScore += 6;
        if (lines.length >= 2) strengths.push("Multi-paragraph spacing improves mobile scannability.");
      } else {
        weaknesses.push("Single block of text without line breaks.");
        recommendations.push("Break the caption into 2–3 short lines for mobile readability.");
      }
      const avgLineLen = lines.length ? cleanCap.length / lines.length : cleanCap.length;
      if (avgLineLen <= 140) readScore += 4;
      else recommendations.push("Shorten long paragraphs to under 140 characters each.");

      const capsRatio = (cleanCap.match(/[A-Z]/g) || []).length / Math.max(1, cleanCap.length);
      if (capsRatio < 0.35) readScore += 4;
      else weaknesses.push("Heavy uppercase text reduces readability.");
    } else if (cleanCap.length > 0) {
      readScore += 5;
      recommendations.push("Expand the body slightly with 1 concrete proof point or takeaway.");
    }

    // 3. CTA Clarity (15 pts)
    let ctaScore = 0;
    const ctaText = `${cleanCta} ${cleanCap}`;
    const hasCtaVerb = /\b(save|comment|share|click|dm|follow|link|reply|subscribe|download|read|try|book|shop|tag)\b/i.test(ctaText);
    if (cleanCta.length >= 5 && hasCtaVerb) {
      ctaScore = 15;
      strengths.push("Clear, action-oriented CTA is defined.");
    } else if (cleanCta.length > 0 || hasCtaVerb) {
      ctaScore = 9;
      recommendations.push("Make the CTA explicit (e.g., 'Save this checklist' or 'Comment GUIDE').");
    } else {
      weaknesses.push("Missing call-to-action (CTA).");
      recommendations.push("Add a specific CTA telling the reader what to do next.");
    }

    // 4. Hashtag Relevance & Quantity (15 pts)
    let tagScore = 0;
    const bodyTokens = new Set([
      ...tokenize(cleanCap),
      ...tokenize(cleanTitle),
      ...tokenize(brand?.industry || ""),
      ...(brand?.pillars || []).flatMap((p) => tokenize(p))
    ]);
    if (tags.length >= rule.minTags && tags.length <= rule.maxTags) {
      tagScore += 9;
      strengths.push(`Hashtag count (${tags.length}) fits ${platform} guidance (${rule.minTags}–${rule.maxTags}).`);
    } else if (tags.length === 0 && rule.minTags === 0) {
      tagScore += 9;
    } else if (tags.length === 0) {
      weaknesses.push(`No hashtags added (recommended ${rule.minTags}–${rule.maxTags} for ${platform}).`);
      recommendations.push(`Add ${rule.minTags}–${rule.maxTags} niche & branded hashtags.`);
    } else if (tags.length > rule.maxTags) {
      tagScore += 4;
      weaknesses.push(`${tags.length} hashtags exceeds ${platform} guidance (${rule.minTags}–${rule.maxTags}).`);
      recommendations.push(`Trim hashtags to ${rule.maxTags} focused tags for ${platform}.`);
    } else {
      tagScore += 5;
      recommendations.push(`Add ${rule.minTags - tags.length} more relevant hashtag(s) for ${platform}.`);
    }

    if (tags.length > 0) {
      const relevantCount = tags.filter((t) => {
        const bare = t.slice(1).toLowerCase();
        for (const tok of bodyTokens) {
          if (bare.includes(tok) || tok.includes(bare)) return true;
        }
        return false;
      }).length;
      if (relevantCount > 0) tagScore += 6;
      else if (bodyTokens.size > 0) {
        tagScore += 2;
        recommendations.push("Align hashtags closer to your caption topic or brand pillars.");
      } else {
        tagScore += 4;
      }
    } else if (rule.minTags === 0) {
      tagScore += 6;
    }

    // 5. Platform & Length Fit (15 pts)
    let lenScore = 0;
    const len = cleanCap.length;
    if (len === 0) {
      lenScore = 0;
    } else if (len > rule.maxLen) {
      lenScore = 2;
      weaknesses.push(`Exceeds ${platform} max limit (${len}/${rule.maxLen} chars).`);
      recommendations.push(`Shorten caption by ${len - rule.maxLen} characters to fit ${platform}.`);
    } else if (len >= rule.idealMin && len <= rule.idealMax) {
      lenScore = 15;
      strengths.push(`Length (${len} chars) is in the ideal ${platform} sweet spot (${rule.idealMin}–${rule.idealMax}).`);
    } else if (len < rule.idealMin) {
      lenScore = 8;
      recommendations.push(`Caption is short (${len} chars); aim for ${rule.idealMin}–${rule.idealMax} chars on ${platform}.`);
    } else {
      lenScore = 10;
    }

    // 6. Brand & Audience Alignment (15 pts)
    let brandScore = 8; // Neutral baseline when brand metadata is sparse
    if (brand) {
      const brandTokens = new Set([
        ...tokenize(brand.name || ""),
        ...tokenize(brand.industry || ""),
        ...tokenize(brand.audience || ""),
        ...(brand.pillars || []).flatMap((p) => tokenize(p))
      ]);
      const combinedTokens = tokenize(`${cleanTitle} ${cleanCap} ${tags.join(" ")}`);
      const matches = combinedTokens.filter((t) => brandTokens.has(t)).length;
      if (brandTokens.size === 0) {
        brandScore = 10;
      } else if (matches >= 2) {
        brandScore = 15;
        strengths.push(`Aligned with ${brand.name} audience & content pillars.`);
      } else if (matches === 1) {
        brandScore = 11;
      } else {
        brandScore = 6;
        recommendations.push(`Tie the copy closer to ${brand.name}'s pillars (${(brand.pillars || []).slice(0, 2).join(", ") || brand.industry || "brand voice"}).`);
      }
    }

    const total = Math.max(0, Math.min(100, hookScore + readScore + ctaScore + tagScore + lenScore + brandScore));
    const grade = total >= 85 ? "Strong" : total >= 65 ? "Good" : total >= 45 ? "Needs Work" : "Weak";

    return {
      score: total,
      grade,
      platform,
      format,
      categories: [
        { key: "hook", label: "Hook Strength", score: hookScore, max: 20 },
        { key: "readability", label: "Readability & Structure", score: readScore, max: 20 },
        { key: "cta", label: "CTA Clarity", score: ctaScore, max: 15 },
        { key: "hashtags", label: "Hashtag Fit", score: tagScore, max: 15 },
        { key: "length", label: "Platform Length", score: lenScore, max: 15 },
        { key: "brand", label: "Brand & Audience", score: brandScore, max: 15 }
      ],
      strengths,
      weaknesses,
      recommendations: recommendations.slice(0, 4),
      methodology: "Deterministic 100-pt rubric: Hook (20) + Structure (20) + CTA (15) + Hashtags (15) + Length Fit (15) + Brand Alignment (15)."
    };
  }

  /**
   * Deterministic Hashtag Intelligence (No fabricated live search volume).
   */
  function suggestHashtags({
    topic = "",
    platform = "Instagram Reels",
    brand = null,
    existingHashtags = ""
  } = {}) {
    const rule = getPlatformRule(platform);
    const existingSet = new Set(parseHashtags(existingHashtags).map((t) => t.toLowerCase()));
    const topicTokens = tokenize(topic);
    const slugTokens = topicTokens.map((w) => w.charAt(0).toUpperCase() + w.slice(1));
    const joinedTopic = slugTokens.slice(0, 2).join("");

    const rawNiche = [];
    if (joinedTopic) {
      rawNiche.push(`#${joinedTopic}`, `#${joinedTopic}Tips`, `#${joinedTopic}Guide`, `#${joinedTopic}India`);
    }
    slugTokens.slice(0, 3).forEach((tok) => {
      rawNiche.push(`#${tok}Strategy`, `#${tok}Checklist`);
    });
    if (brand?.pillars?.length) {
      brand.pillars.slice(0, 2).forEach((p) => {
        const pSlug = tokenize(p).slice(0, 2).map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join("");
        if (pSlug) rawNiche.push(`#${pSlug}`);
      });
    }

    const industryTokens = tokenize(brand?.industry || "");
    const rawBroad = [
      ...(industryTokens.slice(0, 2).map((w) => `#${w.charAt(0).toUpperCase() + w.slice(1)}`)),
      "#DigitalMarketing", "#ContentStrategy", "#GrowthMarketing", "#BrandBuilding"
    ];
    if (platform.includes("Instagram")) rawBroad.push("#ReelsIndia", "#CreatorTips");
    if (platform === "LinkedIn") rawBroad.push("#B2BMarketing", "#MarketingOps");
    if (platform === "Facebook") rawBroad.push("#SmallBusinessIndia", "#CommunityGrowth");
    if (platform === "X / Twitter") rawBroad.push("#MarketingTwitter");

    const brandHandleClean = String(brand?.handle || "").replace(/^@/, "").replace(/[^a-zA-Z0-9]/g, "");
    const brandNameSlug = tokenize(brand?.name || "").filter((w) => w !== "demo").slice(0, 2).map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join("");
    const rawBranded = [];
    if (brandNameSlug) rawBranded.push(`#${brandNameSlug}`, `#${brandNameSlug}Community`);
    if (brandHandleClean && brandHandleClean.toLowerCase() !== brandNameSlug.toLowerCase()) {
      rawBranded.push(`#${brandHandleClean}`);
    }
    if (!rawBranded.length) rawBranded.push("#YourBrand", "#BrandPlaybook");

    const scoreTag = (tag, category) => {
      const bare = tag.slice(1).toLowerCase();
      let rel = category === "niche" ? 82 : category === "branded" ? 88 : 66;
      const hits = topicTokens.filter((t) => bare.includes(t)).length;
      rel += Math.min(15, hits * 8);
      return Math.min(99, rel);
    };

    const dedupe = (arr, category) => {
      const seen = new Set();
      return arr.filter((t) => {
        const low = t.toLowerCase();
        if (seen.has(low) || !/^#[a-zA-Z0-9_]{2,}$/.test(t)) return false;
        seen.add(low);
        return true;
      }).slice(0, 6).map((tag) => ({
        tag,
        category,
        relevanceScore: scoreTag(tag, category),
        isDuplicate: existingSet.has(tag.toLowerCase())
      }));
    };

    const niche = dedupe(rawNiche, "niche");
    const broad = dedupe(rawBroad, "broad");
    const branded = dedupe(rawBranded, "branded");
    const all = [...niche, ...broad, ...branded].sort((a, b) => b.relevanceScore - a.relevanceScore);

    return {
      platform,
      recommendedRange: `${rule.minTags}–${rule.maxTags} tags`,
      guidance: rule.note,
      disclaimer: "Relevance scores reflect keyword & brand-pillar alignment only (not live search volume).",
      categories: { niche, broad, branded },
      all
    };
  }

  return {
    PLATFORM_RULES,
    getPlatformRule,
    parseHashtags,
    scorePostContent,
    suggestHashtags
  };
});
