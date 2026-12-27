(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.SocialPulseIntegrations = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const PLATFORM_ADAPTERS = [
    {
      id: "instagram",
      name: "Instagram Graph API",
      status: "Architecture Ready (Backend Required)",
      capabilities: ["Reels & Carousel Publishing", "Reach/Saves Insights Sync", "Comment Moderation"],
      requiredPermissions: ["instagram_basic", "instagram_content_publish", "instagram_manage_insights", "pages_show_list"],
      backendRequirements: "Requires Meta App Review, server-side OAuth token exchange, encrypted token vault, and cron publisher."
    },
    {
      id: "facebook",
      name: "Facebook Pages API",
      status: "Architecture Ready (Backend Required)",
      capabilities: ["Page Post Scheduling", "Page Insights Sync", "Ad Creative Preview"],
      requiredPermissions: ["pages_manage_posts", "pages_read_engagement", "pages_show_list"],
      backendRequirements: "Requires Meta Business Verification and server-side long-lived Page Access Token storage."
    },
    {
      id: "linkedin",
      name: "LinkedIn Marketing / Share API",
      status: "Architecture Ready (Backend Required)",
      capabilities: ["Company Page Posts", "Org Follower & Share Metrics"],
      requiredPermissions: ["w_organization_social", "r_organization_social", "rw_organization_admin"],
      backendRequirements: "Requires LinkedIn OAuth 2.0 3-legged flow and server-side refresh token rotation."
    },
    {
      id: "x",
      name: "X (Twitter) API v2",
      status: "Architecture Ready (Backend Required)",
      capabilities: ["Post / Thread Publishing", "Impression & Engagement Pulls"],
      requiredPermissions: ["tweet.read", "tweet.write", "users.read", "offline.access"],
      backendRequirements: "Requires X API Paid Tier + OAuth 2.0 PKCE backend proxy to protect client secrets."
    }
  ];

  function getAdapters() {
    return PLATFORM_ADAPTERS.map((a) => ({ ...a }));
  }

  return { PLATFORM_ADAPTERS, getAdapters };
});
