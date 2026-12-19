// Connect-all catalog: every platform, how it connects, what the owner must
// create (developer app / review) and which env vars hold credentials.
// Code covers everything code can; app review approval is the platform's call.
//
// Dawa sach (chunk B): dm/publish/analytics booleans native-engine coverage()
// se milte hain — test cross-check karta hai, drift ho to test fail.
//   publish=true   <=> coverage publish "native" (20; manual 3, unsupported 2)
//   dm=true        <=> coverage dmSend "native" (9)
//   analytics=true <=> coverage analytics "live" AUR follower/audience
//                      metrics asal mein ate hain. Partial wale (LinkedIn
//                      Profile, WordPress, WhatsApp, Blogger) false hain,
//                      wajah coverage analyticsNote mein hai.
"use strict";
const C = (platform, auth, review, env, dm, publish, analytics, note) =>
  ({ platform, auth, developerApp: review !== "none", appReview: review, env, dm, publish, analytics, note: note || "" });
const CONNECT_CATALOG = [
  C("Instagram","oauth_meta","meta_review",["META_APP_ID","META_APP_SECRET"],true,true,true,"Business/Creator account linked to Facebook Page."),
  C("Facebook Page","oauth_meta","meta_review",["META_APP_ID","META_APP_SECRET"],true,true,true),
  C("Facebook Group","manual","none",[],false,false,false,"Meta removed group publishing API; manual copy-post route only."),
  C("LinkedIn Profile","oauth","linkedin_review",["LINKEDIN_CLIENT_ID","LINKEDIN_CLIENT_SECRET"],false,true,false,"DM API not public. Analytics partial: profile only, no follower counts."),
  C("LinkedIn Page","oauth","linkedin_review",["LINKEDIN_CLIENT_ID","LINKEDIN_CLIENT_SECRET"],false,true,true),
  C("YouTube","oauth_google","google_verification",["GOOGLE_CLIENT_ID","GOOGLE_CLIENT_SECRET"],false,true,true),
  C("TikTok","oauth","tiktok_audit",["TIKTOK_CLIENT_KEY","TIKTOK_CLIENT_SECRET"],false,true,true,"Unaudited apps post private-only until audit passes."),
  C("X","oauth2","x_access_tiers",["X_CLIENT_ID","X_CLIENT_SECRET"],true,true,true,"DM + analytics need paid API tier."),
  C("Threads","oauth_meta","meta_review",["THREADS_APP_ID","THREADS_APP_SECRET"],false,true,true),
  C("Pinterest","oauth","pinterest_review",["PINTEREST_APP_ID","PINTEREST_APP_SECRET"],false,true,true),
  C("Snapchat","manual","none",[],false,false,false,"No public organic posting API; manual route."),
  C("WhatsApp Business","meta_api_or_qr","meta_review",["WHATSAPP_TOKEN","WHATSAPP_PHONE_NUMBER_ID"],true,true,false,"Premium automation; QR scan or Meta API. Analytics partial: number health only."),
  C("Telegram","bot_token","none",["TELEGRAM_BOT_TOKEN"],true,true,true,"Bot must be admin of channel/group."),
  C("Discord","bot_token","none",["DISCORD_BOT_TOKEN"],true,true,true,"Member/online counts via guild API."),
  C("Reddit","oauth","reddit_app",["REDDIT_CLIENT_ID","REDDIT_CLIENT_SECRET"],true,true,true,"Subscriber/karma counts."),
  C("Google Business Profile","oauth_google","google_verification",["GOOGLE_CLIENT_ID","GOOGLE_CLIENT_SECRET"],false,true,true),
  C("Bluesky","app_password","none",[],true,true,true,"App password, no developer review."),
  C("Mastodon","oauth_instance","none",[],true,true,true,"Per-instance app registration in code."),
  C("Tumblr","oauth","tumblr_app",["TUMBLR_CONSUMER_KEY","TUMBLR_CONSUMER_SECRET"],false,false,false,"Publish unsupported: OAuth 1.0a signing not in native engine yet."),
  C("WordPress","app_password","none",[],false,true,false,"Analytics partial: post count only, views need Jetpack."),
  C("Medium","manual","none",[],false,false,false,"Integration tokens closed to new apps; manual/import route."),
  C("Dev.to","api_key","none",["DEVTO_API_KEY"],false,true,true),
  C("Hashnode","api_key","none",["HASHNODE_TOKEN"],false,true,true,"Follower counts via GraphQL."),
  C("Twitch","oauth","twitch_app",["TWITCH_CLIENT_ID","TWITCH_CLIENT_SECRET"],false,false,true,"Clips/analytics; live streaming not a post."),
  C("Blogger","oauth_google","google_verification",["GOOGLE_CLIENT_ID","GOOGLE_CLIENT_SECRET"],false,true,false,"Analytics partial: post count only."),
];
// Onboarding ek-click sach: connectMode batata hai asal mein kitna kaam hai.
//   one_click_oauth       credentials mojood, sirf OAuth redirect/approve
//   paste_token           user apna token/app-password paste kare (ek step)
//   qr_scan_or_meta_api   WhatsApp premium: QR scan ya Meta API setup
//   developer_app_first   pehle developer app + review, ek-click NAHI hai
//   manual_route          API hi nahi, manual copy-post
function connectMode(c, credentialsPresent) {
  if (c.auth === "manual") return "manual_route";
  if (c.platform === "WhatsApp Business") return "qr_scan_or_meta_api";
  if (c.developerApp && !credentialsPresent) return "developer_app_first";
  if (["bot_token", "app_password", "api_key"].includes(c.auth)) return "paste_token";
  return "one_click_oauth";
}
function connectStatus(env = process.env) {
  return CONNECT_CATALOG.map(c => {
    const credentialsPresent = c.env.length === 0 || c.env.every(k => !!env[k]);
    const mode = connectMode(c, credentialsPresent);
    return { ...c, credentialsPresent, connectMode: mode,
      oneClick: mode === "one_click_oauth",
      oneStep: mode === "one_click_oauth" || mode === "paste_token",
      status: c.auth === "manual" ? "manual_route"
        : credentialsPresent ? "ready_to_connect" : "needs_developer_app_credentials" };
  });
}
module.exports = { CONNECT_CATALOG, connectStatus, connectMode };
