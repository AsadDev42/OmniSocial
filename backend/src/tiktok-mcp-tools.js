'use strict';
/* The tools TikTok lists for its TikTok for Business MCP server.
   Source: business-api.tiktok.com, "Available tools in TikTok for Business MCP Server", read on 25 December 2026.
   This list only gives groups, words and care. Which tools a person sees is what TikTok answers for their own login.
   Care: r reads, w changes something, l can spend money, a changes rights or terms, d cannot be undone, m moves money (never done from here). */
const GROUPS = [
  { id: 'report', name: 'Results', about: 'Numbers, reports and advice.' },
  { id: 'ads', name: 'Ads', about: 'Campaigns, ad groups and ads.' },
  { id: 'people', name: 'Audiences', about: 'Who sees your ads.' },
  { id: 'media', name: 'Pictures and videos', about: 'Files, designs and TikTok posts for ads.' },
  { id: 'comments', name: 'Comments', about: 'Comments under your ads.' },
  { id: 'catalog', name: 'Catalog', about: 'Products and TikTok Shop.' },
  { id: 'signals', name: 'Pixel and leads', about: 'What your website, app and forms report.' },
  { id: 'business', name: 'Account', about: 'Ad accounts, people and Business Center.' },
  { id: 'log', name: 'History', about: 'Who changed what in the ad account.' },
];
const LIST = `
report|Reports: creative_report_get report_ad_benchmark_get report_integrated_get report_task_cancel report_task_check report_task_create report_task_download report_video_performance_get
report|Advice: tiktok_ads_diagnosis_agent
ads|Campaigns: campaign_copy_task_check campaign_copy_task_create campaign_create campaign_get campaign_quota_info_get campaign_status_update campaign_update
ads|Ad groups: adgroup_appeal adgroup_budget_update adgroup_get adgroup_quota_get adgroup_review_info_get adgroup_rf_create adgroup_rf_estimated_info_get adgroup_rf_update rf_contract_query_get rf_delivery_timezone_get rf_inventory_estimate rf_order_cancel adgroup_status_update adgroup_create adgroup_update
ads|Ads: ad_audience_size_estimate ad_create ad_get ad_review_info_get ad_status_update ad_update
ads|Smart+: smart_plus_ad_appeal smart_plus_ad_create smart_plus_ad_get smart_plus_ad_creative_get smart_plus_creative_auto_select_get smart_plus_ad_material_status_update smart_plus_ad_preview smart_plus_ad_review_info_get smart_plus_ad_status_update smart_plus_ad_update smart_plus_adgroup_budget_update smart_plus_adgroup_create smart_plus_adgroup_get smart_plus_adgroup_status_update smart_plus_adgroup_update smart_plus_campaign_quota_get smart_plus_campaign_create smart_plus_campaign_get smart_plus_campaign_status_update smart_plus_campaign_update smart_plus_campaign_copy_task_check smart_plus_campaign_copy_task_create smart_plus_material_review_info_get smart_plus_material_report_breakdown_run smart_plus_material_report_overview_run
ads|GMV Max: campaign_gmv_max_create campaign_gmv_max_info_get campaign_gmv_max_session_create campaign_gmv_max_session_delete campaign_gmv_max_session_get campaign_gmv_max_session_list_get campaign_gmv_max_session_update campaign_gmv_max_update campaign_gmv_max_status_update gmv_max_bid_recommend_get gmv_max_campaign_get gmv_max_exclusive_authorization_create gmv_max_exclusive_authorization_get gmv_max_identity_get gmv_max_occupied_custom_shop_ads_list_check gmv_max_report_get gmv_max_store_list_get gmv_max_store_shop_ad_usage_check_check gmv_max_video_get gmv_max_creative_update gmv_max_creation_custom_anchor_video_list_create gmv_max_creation_custom_anchor_video_list_delete gmv_max_creation_custom_anchor_video_list_get gmv_max_creation_shop_video_video_anchors
ads|Split tests: split_test_create split_test_end_get split_test_promote_run split_test_result_get split_test_update
ads|Test designs: tiktok_ads_creative_testing_agent
ads|Words to leave out: search_ad_negative_keyword_add search_ad_negative_keyword_delete search_ad_negative_keyword_get search_ad_negative_keyword_update
ads|Automatic rules: optimizer_rule_batch_bind_get optimizer_rule_get optimizer_rule_list_get optimizer_rule_result_get optimizer_rule_result_list_get optimizer_rule_update_status_update
people|Audiences: audience_insight_info_get audience_insight_overlap_get dmp_custom_audience_apply dmp_custom_audience_apply_log_get dmp_custom_audience_create dmp_custom_audience_delete dmp_custom_audience_get dmp_custom_audience_list_get dmp_custom_audience_lookalike_create dmp_custom_audience_lookalike_update dmp_custom_audience_rule_create dmp_custom_audience_share_get dmp_custom_audience_share_cancel dmp_custom_audience_share_log_get dmp_custom_audience_update dmp_saved_audience_create dmp_saved_audience_delete dmp_saved_audience_list_get pangle_audience_package_get pangle_block_list_get pangle_block_list_update audience_segment_operate
people|Targeting and lists: campaign_label_get minis_get search_region_get tool_bid_recommend tool_diagnosis_get tool_search_diagnosis_health_get tool_open_url_get tool_search_keyword_idea_get tool_search_keyword_recommend tool_timezone_get tool_url_validate tool_vbo_status_check tool_language_get tool_os_version_get tool_phone_region_code_get tool_region_get targeting_search tiktok_inventory_filters_get tiktok_inventory_filters_update tool_action_category_get tool_brand_safety_partner_authorize_status_get tool_carrier_get tool_content_exclusion_get tool_content_exclusion_info_get tool_contextual_tag_get tool_contextual_tag_info_get tool_device_model_get tool_hashtag_get tool_hashtag_recommend_search tool_interest_category_get tool_interest_keyword_get tool_interest_keyword_recommend_search tool_targeting_info_get tool_targeting_list_get tool_targeting_search tool_targeting_category_recommend_get report_bid_protection_detail_get report_bid_protection_status_get tool_available_attribution_source tool_attribution_window
media|Files: file_image_ad_info_get file_image_ad_search file_image_ad_update file_image_ad_upload file_music_get file_music_upload file_name_check file_temporarily_upload file_video_ad_info_get file_video_ad_search file_video_ad_update file_video_ad_upload file_video_suggestcover_get
media|Designs: creative_ads_preview_create creative_asset_delete creative_asset_share_get creative_auto_message_create creative_auto_message_get creative_cta_recommend_get creative_image_edit_get creative_portfolio_create creative_portfolio_delete creative_portfolio_get creative_portfolio_list_get creative_smart_text_get video_fix_task_create video_fix_task_get creative_pre_review_task_create creative_pre_review_task_get
media|Playable ads: playable_get playable_save playable_validate
media|TikTok accounts for ads: identity_get identity_info_get identity_live_get identity_music_authorization_get identity_video_get identity_video_info_get identity_native_series_get
media|Spark Ads posts: tt_video_authorize_apply tt_video_info_get tt_video_list_get tt_video_unbind
media|Showcase: showcase_identity_get showcase_product_get showcase_region_get
comments|Comments: comment_delete comment_list_get comment_post_create comment_reference_get comment_status_update comment_task_check comment_task_create comment_task_download
comments|Blocked words: blockedword_check blockedword_create blockedword_delete blockedword_list_get blockedword_task_check blockedword_task_create blockedword_task_download blockedword_update
catalog|Catalog: catalog_available_country_get catalog_capitalize_migrate catalog_create catalog_delete catalog_eventsource_bind catalog_eventsource_unbind catalog_eventsource_bind_get catalog_feed_create catalog_feed_delete catalog_feed_get catalog_feed_log_get catalog_feed_switch_update catalog_feed_update catalog_get catalog_insight_category_get catalog_insight_filter_get catalog_insight_product_get catalog_lexicon_get catalog_location_currency_get catalog_overview_get catalog_product_delete catalog_product_file_upload catalog_product_get catalog_product_log_get catalog_product_update catalog_product_upload catalog_set_create catalog_set_delete catalog_set_get catalog_set_product_get catalog_set_update catalog_update catalog_video_delete catalog_video_file_upload catalog_video_get catalog_video_log_get catalog_video_package_get
catalog|Catalog problems: diagnostic_catalog_get diagnostic_catalog_eventsource_issue_get diagnostic_catalog_eventsource_metric_get diagnostic_catalog_product_task_create diagnostic_catalog_product_task_get
catalog|TikTok Shop: store_list_get store_product_get
signals|Pixels: pixel_create pixel_event_create pixel_event_delete pixel_event_update pixel_instant_page_event_get pixel_list_get pixel_update
signals|Custom conversions: custom_conversion_create custom_conversion_delete custom_conversion_get custom_conversion_list_get custom_conversion_update
signals|Apps: app_create app_info_get app_list_get app_optimization_event_get app_optimization_event_retargeting_get app_update
signals|Offline events: offline_create offline_delete offline_get offline_update
signals|CRM events: crm_list_get crm_create ctm_message_event_set_get
signals|Leads: lead_field_get lead_get
signals|Forms and pages: page_field_get page_get page_lead_task_create page_lead_task_download page_library_get page_library_transfer
business|Ad accounts: advertiser_balance_get advertiser_info_get advertiser_transaction_get advertiser_update auth_advertiser_get
business|Business Center: asset_bind_quota_get bc_account_budget_changelog_get bc_account_cost_get bc_account_transaction_get bc_advertiser_attribute_get bc_advertiser_access_request_create bc_industry_get bc_advertiser_create bc_advertiser_disable bc_advertiser_qualification_get bc_advertiser_unionpay_info_check bc_advertiser_unionpay_info_submit bc_asset_account_authorization_get bc_asset_admin_delete bc_asset_admin_get bc_asset_advertiser_assign bc_asset_advertiser_assigned_get bc_asset_advertiser_unassign bc_asset_assign bc_asset_get bc_asset_member_get bc_asset_partner_get bc_asset_unassign bc_asset_group_create bc_asset_group_delete bc_asset_group_get bc_asset_group_list bc_asset_group_update bc_balance_get bc_billing_group_advertiser_list bc_billing_group_create bc_billing_group_get bc_billing_group_update bc_get bc_create bc_invoice_get bc_invoice_task_create bc_invoice_task_get bc_invoice_task_list bc_invoice_unpaid_get bc_member_delete bc_member_get bc_member_invite bc_member_update bc_partner_add bc_partner_asset_delete bc_partner_asset_get bc_partner_delete bc_partner_get bc_pixel_link_get bc_pixel_link_update bc_pixel_transfer bc_transaction_get bc_transfer
business|Payment portfolio: payment_portfolio_advertiser_get payment_portfolio_advertiser_update payment_portfolio_create payment_portfolio_credit_line_update payment_portfolio_get payment_portfolio_user_get
business|My login: user_info_get
business|Terms: term_check term_confirm term_get
log|Changes: changelog_get changelog_task_check changelog_task_create changelog_task_download
`;
/* Names that do not read well when they are put together from the name of the tool. */
const LABELS = {
  ad_audience_size_estimate: 'How many people an ad can reach', ad_get: 'My ads', adgroup_get: 'My ad groups', campaign_get: 'My campaigns', auth_advertiser_get: 'My ad accounts', advertiser_info_get: 'About an ad account',
  advertiser_balance_get: 'Balance', advertiser_transaction_get: 'Payments made', report_integrated_get: 'Report with numbers', report_task_create: 'Start a large report', report_task_check: 'Is the large report ready', report_task_download: 'Get the large report',
  report_task_cancel: 'Stop the large report', report_ad_benchmark_get: 'Compare with similar ads', report_video_performance_get: 'How videos perform', creative_report_get: 'How designs perform', tiktok_ads_diagnosis_agent: 'Ask TikTok why an ad does badly',
  tiktok_ads_creative_testing_agent: 'Ask TikTok to test designs', rf_inventory_estimate: 'Reach and price for a booking', rf_contract_query_get: 'Booking contracts', rf_order_cancel: 'Cancel a booking', rf_delivery_timezone_get: 'Time zone of a booking',
  adgroup_rf_create: 'New reach booking', adgroup_rf_update: 'Change a reach booking', adgroup_rf_estimated_info_get: 'Estimate of a reach booking', bc_get: 'My Business Centers', bc_create: 'New Business Center', comment_post_create: 'Write a reply', comment_status_update: 'Show or hide a comment', comment_list_get: 'Comments under my ads', comment_reference_get: 'Comments that belong together', creative_ads_preview_create: 'Preview an ad design', crm_list_get: 'All CRM event sets', crm_create: 'New CRM event set', ctm_message_event_set_get: 'Message event sets', offline_get: 'Offline event sets', offline_create: 'New offline event set', offline_update: 'Change offline event set', offline_delete: 'Delete offline event set', lead_get: 'A lead', lead_field_get: 'Fields of a lead form', page_get: 'My forms and pages', page_field_get: 'Fields of a form', page_lead_task_create: 'Prepare leads for download', page_lead_task_download: 'Download leads', changelog_get: 'Changes in the ad account', changelog_task_create: 'Prepare the list of changes', changelog_task_check: 'Is the list of changes ready', changelog_task_download: 'Download the list of changes', campaign_copy_task_create: 'Copy a campaign', campaign_copy_task_check: 'Is the copy ready', smart_plus_campaign_copy_task_create: 'Copy a Smart+ campaign', smart_plus_campaign_copy_task_check: 'Is the Smart+ copy ready', file_temporarily_upload: 'Upload a file for a short time', store_list_get: 'My shops', store_product_get: 'Products of a shop', identity_get: 'TikTok accounts I can use', tt_video_authorize_apply: 'Use a TikTok post as an ad', optimizer_rule_update_status_update: 'Switch a rule on or off', bc_transfer: 'Move money between accounts', user_info_get: 'Who is logged in',
  term_get: 'Read the terms', term_check: 'Are the terms accepted', term_confirm: 'Accept the terms', dmp_custom_audience_apply: 'Use an audience in ad groups', dmp_custom_audience_apply_log_get: 'Where an audience is used', audience_segment_operate: 'Add or remove people',
  dmp_custom_audience_get: 'About an audience', dmp_custom_audience_list_get: 'My audiences', campaign_gmv_max_session_create: 'New GMV Max boost', bc_asset_assign: 'Give a person access', bc_asset_unassign: 'Take away access of a person',
  bc_asset_advertiser_assign: 'Give access to an ad account', bc_asset_advertiser_unassign: 'Take away access to an ad account', bc_pixel_transfer: 'Move a pixel to a Business Center', page_library_transfer: 'Move forms to a Business Center',
  split_test_promote_run: 'Run the winner', split_test_end_get: 'End a split test', catalog_capitalize_migrate: 'Move a catalog to a Business Center', gmv_max_store_shop_ad_usage_check_check: 'Can the shop use GMV Max',
  gmv_max_occupied_custom_shop_ads_list_check: 'Shop ads already in use', smart_plus_material_report_overview_run: 'Numbers of designs', smart_plus_material_report_breakdown_run: 'Numbers of designs in detail', file_name_check: 'Is a file name free',
};
const SAY = [['smart_plus_ad_material', 'smart_plus_design'], ['dmp_custom_audience', 'audience'], ['dmp_saved_audience', 'saved audience'], ['adgroup', 'ad group'], ['advertiser', 'ad account'], ['bc_', 'Business Center '], ['blockedword', 'blocked words'],
  ['campaign_gmv_max', 'GMV Max campaign'], ['gmv_max', 'GMV Max'], ['smart_plus', 'Smart+'], ['optimizer_rule', 'rule'], ['file_', ''], ['image_ad', 'picture'], ['video_ad', 'video'], ['tool_', ''], ['tt_video', 'TikTok post'], ['eventsource', 'event source'],
  ['search_ad_negative_keyword', 'word to leave out'], ['creative_', 'design '], ['material', 'design'], ['suggestcover', 'cover ideas'], ['url', 'link'], ['cta', 'button text'], ['vbo', 'value goal'], ['tiktok', 'TikTok'], ['pangle', 'Pangle'], ['os_', 'system '], ['lookalike', 'similar people'], ['appeal', 'appeal']];
const VERBS = { create: 'New ', add: 'Add ', update: 'Change ', delete: 'Delete ', get: '', check: 'Check ', download: 'Download ', upload: 'Upload ', search: 'Search ', cancel: 'Cancel ', invite: 'Invite ', bind: 'Link ', unbind: 'Unlink ', appeal: 'Appeal ', disable: 'Switch off ', validate: 'Check ', save: 'Save ', apply: 'Use ', recommend: 'Ideas ', preview: 'Preview ', unassign: 'Take away ', assign: 'Give ', submit: 'Send ', estimate: 'Estimate ', list: 'All ' };
function labelOf(name) {
  if (LABELS[name]) return LABELS[name];
  const m = /^(.*?)_([a-z]+)$/.exec(name) || [0, name, 'get'], verb = Object.hasOwn(VERBS, m[2]) ? m[2] : 'get';
  let what = verb === m[2] ? m[1] : name;
  const onOff = verb === 'update' && /_(?:status|switch)$/.test(what);
  const all = verb === 'get' && /_list$/.test(what), more = verb === 'get' && /_info$/.test(what);
  what = what.replace(/_(?:status|switch|info|list)$/, '');
  for (const [a, b] of SAY) what = what.split(a).join(b);
  what = what.replace(/_/g, ' ').replace(/\s+/g, ' ').trim();
  const s = onOff ? `Switch ${what} on or off` : (all ? 'All ' : VERBS[verb]) + what + (all && !/s$/.test(what) ? 's' : more ? ' details' : '');
  return s.charAt(0).toUpperCase() + s.slice(1);
}
const MONEY = new Set(['bc_transfer', 'bc_advertiser_unionpay_info_submit', 'payment_portfolio_create', 'payment_portfolio_advertiser_update', 'payment_portfolio_credit_line_update']);
const READS = /_(?:get|list|check|search|estimate|validate|download|recommend|preview)$|^(?:bc_asset_group_list|creative_ads_preview_create|report_task_create|report_task_cancel|changelog_task_create|comment_task_create|blockedword_task_create|bc_invoice_task_create|page_lead_task_create|diagnostic_catalog_product_task_create|creative_pre_review_task_create|tool_available_attribution_source|tool_attribution_window|smart_plus_material_report_\w+_run|tiktok_ads_diagnosis_agent)$/;
function careFor(name, group) {
  if (MONEY.has(name)) return 'm';
  if (name === 'split_test_end_get') return 'd';
  if (READS.test(name)) return 'r';
  if (/delete|unbind|cancel|disable|migrate|_transfer$/.test(name)) return 'd';
  if (group === 'business') return 'a';
  if (/budget|status_update$|bid|promote|rf_|split_test|optimizer_rule|session|testing_agent/.test(name) && !/^comment|material/.test(name)) return 'l';
  if (/^(?:campaign|adgroup|ad|smart_plus_\w+|campaign_gmv_max|campaign_copy_task)_create$/.test(name)) return 'l';
  return 'w';
}
const TOOLS = new Map();
for (const line of LIST.trim().split('\n')) {
  const [, group, part, names] = /^(\w+)\|(.+?): (.+)$/.exec(line);
  for (const name of names.split(' ')) TOOLS.set(name, { name, group, part, care: careFor(name, group), label: labelOf(name) });
}
module.exports = { GROUPS, TOOLS };
