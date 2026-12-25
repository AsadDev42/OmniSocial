'use strict';
/* Every tool Meta lists for its ads MCP server, with the words OmniSocial uses for it.
   Source: developers.facebook.com, "Ads MCP Server", read on 24 December 2026.
   This list only gives names, groups and care. Which tools a person sees is what Meta answers for their own login.
   Care: r reads, w makes or changes something that does not run yet, l can spend money, d cannot be undone. */
const GROUPS = [
  { id: 'report', name: 'Results', about: 'Numbers, trends and advice for your ads.' },
  { id: 'ads', name: 'Ads', about: 'Campaigns, ad sets, ads, pictures and audiences.' },
  { id: 'catalog', name: 'Catalog', about: 'Products, product sets and feeds.' },
  { id: 'signals', name: 'Pixel', about: 'What your website reports to Meta.' },
  { id: 'tests', name: 'Tests', about: 'A/B tests and lift studies.' },
  { id: 'log', name: 'History', about: 'Who changed what in the ad account.' },
  { id: 'help', name: 'Help', about: 'Errors that stop ads, and Meta help articles.' },
];
const LIST = `
report|Campaign numbers
ads_get_ad_entities|r|Campaigns, ad sets and ads with numbers
ads_get_opportunity_score|r|Score and advice from Meta
ads_insights_performance_trend|r|Trend over time
ads_insights_anomaly_signal|r|Unusual changes
ads_insights_auction_ranking_benchmarks|r|Best ads in the auction
ads_insights_industry_benchmark|r|Compare with similar advertisers
ads_insights_advertiser_context|r|Business summary and best goal
ads|Accounts and Pages
ads_get_ad_accounts|r|My ad accounts
ads_get_ad_account_pages|r|Pages used by this ad account
ads_get_pages_for_business|r|Pages of a business
ads_get_user_pages|r|All my Pages
ads_get_field_context|r|Look up a field name
ads|Make and change ads
ads_create_campaign|w|New campaign
ads_create_ad_set|w|New ad set
ads_create_ad|w|New ad
ads_update_entity|w|Change a campaign, ad set or ad
ads_activate_entity|l|Switch on a campaign, ad set or ad
ads|Pictures, videos and designs
ads_create_creative|w|New ad design
ads_get_creatives|r|Ad designs
ads_get_creative_ads|r|Ads that use a design
ads_get_ad_images|r|Pictures
ads_get_ad_videos|r|Videos
ads_get_ad_preview|r|Preview an ad
ads_library_search|r|Search the public Ad Library
ads|Instagram and partners
ads_get_ig_accounts|r|Instagram accounts
ads_get_ig_media|r|Instagram posts you can boost
ads_boost_ig_post|w|Boost an Instagram post
ads_ig_partnership_permission_manager|w|Instagram partner permission
ads_fb_partner_permission_manager|w|Facebook partner permission
ads|Audiences
ads_get_ad_account_custom_audiences|r|My audiences
ads_get_custom_audience|r|One audience
ads_get_custom_audience_adsets|r|Ad sets that use an audience
ads_create_custom_audience|w|New audience
ads_update_custom_audience|w|Change an audience
ads_update_custom_audience_users|w|Add or remove people
ads_delete_custom_audience|d|Delete an audience
catalog|Catalogs
ads_catalog_list_catalogs|r|My catalogs
ads_catalog_create|w|New catalog
ads_catalog_update_catalog|w|Change a catalog
ads_catalog_list_dpa_eligible_catalogs|r|Catalogs ready for ads
ads_catalog_get_diagnostics|r|Problems in a catalog
ads_catalog_get_dynamic_ads_health|r|Is the catalog ready for ads
ads_catalog_get_data_sources|r|Where the products come from
catalog|Products
ads_catalog_list_products|r|Products
ads_catalog_product_create|w|New product
ads_catalog_update_product|w|Change a product
ads_catalog_delete_product|d|Delete a product
ads_create_upload_url|w|Upload address for a picture or video
catalog|Product sets
ads_catalog_list_product_sets|r|Product sets
ads_catalog_get_suggested_filter|r|Turn words into a filter
ads_catalog_create_product_set|w|New product set
ads_catalog_update_product_set|w|Change a product set
ads_catalog_product_set_delete|d|Delete a product set
catalog|Product feeds
ads_catalog_list_product_feeds|r|Product feeds
ads_catalog_create_product_feed|w|New product feed
ads_catalog_update_product_feed|w|Change a product feed
ads_catalog_product_feed_delete|d|Delete a product feed
ads_catalog_get_product_feed_upload_sessions|r|Uploads of a feed
ads_catalog_create_product_feed_upload_session|w|Start an upload for a feed
ads_catalog_get_feed_rules|r|Rules of a feed
ads_catalog_create_feed_rule|w|New rule for a feed
ads_catalog_product_feed_delete_rule|d|Delete a rule
catalog|Pixels and apps of a catalog
ads_catalog_event_source_get|r|Connected pixels and apps
ads_catalog_event_source_get_catalogs|r|Catalogs of a pixel or app
ads_catalog_event_source_get_health|r|Match rate and setup problems
ads_catalog_event_source_get_recommendations|r|Pixels and apps to connect
ads_catalog_event_source_connect|w|Connect a pixel or app
ads_catalog_event_source_disconnect|w|Disconnect a pixel or app
catalog|Product videos
ads_catalog_list_guidance|r|Guide for product videos
ads_catalog_list_video_template_assets|r|Backgrounds, overlays and music
ads_catalog_list_video_templates|r|Video templates
ads_catalog_create_video_template|w|New video template
ads_catalog_delete_video_template|d|Delete a video template
signals|Pixels
ads_get_datasets|r|My pixels
ads_get_dataset_details|r|One pixel
ads_get_dataset_stats|r|Events received
ads_get_dataset_quality|r|Match quality
ads_get_customconversions|r|Custom conversions
signals|Events
ads_pixel_event_read|r|Event rules
ads_pixel_event_create|w|New event rule
ads_pixel_event_update|w|Switch an event rule on or off
ads_pixel_event_delete|d|Delete an event rule
signals|Event details
ads_pixel_parameter_read|r|Details an event sends
ads_pixel_parameter_create|w|New detail
ads_pixel_parameter_update|w|Change a detail
ads_pixel_parameter_delete|d|Delete a detail
tests|Find tests
ads_experiment_list_tests|r|My tests
ads_experiment_check_eligibility|r|Can I run a test
tests|A/B tests
ads_experiment_abtest_create_test|l|New A/B test
ads_experiment_abtest_get_test|r|Result of an A/B test
ads_experiment_abtest_update_test|l|Change or cancel an A/B test
tests|Lift studies
ads_experiment_lift_create_test|l|New lift study
ads_experiment_lift_get_test|r|Result of a lift study
log|History
ads_account_get_activity_logs|r|Changes in the ad account
help|Help
ads_get_errors|r|Errors that stop ads
ads_get_help_article|r|Search Meta help
`;
const TOOLS = new Map();
let group = '', part = '';
for (const line of LIST.trim().split('\n')) {
  const [a, b, c] = line.split('|');
  if (c) TOOLS.set(a, { name: a, group, part, care: b, label: c }); else { group = a; part = b; }
}

module.exports = { GROUPS, TOOLS };
