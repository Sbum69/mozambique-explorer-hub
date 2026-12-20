# Read-only source inventory

Baseline mobile-prod 88afb7a6cace8dafe1bd78fcda6e4494acc14637, clean and tracking origin/mobile-prod before work.
Existing mobile/www/icon.png SHA256 84AF33A7154EF3CDDA898929421F55E43DC15BD8D1B622E354CEC588E750A07E and offline.html C872395B43DBB92821DB24A18ED55E1294C6C6B42121D546EA5E59D6E85F8AA9.

Static inventory of pages, components, server functions and SDK calls. Literal matches are navigation aids, including possible Array.from and dynamic argument names. See FEATURE_PARITY for implementation status.

| File | UI and domain imports | Direct calls |
|---|---|---|
| components/home/DestinationsRail.tsx | components/PhotoCredit, lib/atlas, lib/destinations |  |
| components/home/HomeCta.tsx | lib/home-cta, lib/page-texts |  |
| components/ui/accordion.tsx | lib/utils |  |
| components/ui/alert-dialog.tsx | components/ui/button, lib/utils |  |
| components/ui/alert.tsx | lib/utils |  |
| components/ui/aspect-ratio.tsx |  |  |
| components/ui/avatar.tsx | lib/utils |  |
| components/ui/badge.tsx | lib/utils |  |
| components/ui/breadcrumb.tsx | lib/utils |  |
| components/ui/button.tsx | lib/utils |  |
| components/ui/calendar.tsx | components/ui/button, lib/utils |  |
| components/ui/card.tsx | lib/utils |  |
| components/ui/carousel.tsx | components/ui/button, lib/utils |  |
| components/ui/checkbox.tsx | lib/utils |  |
| components/ui/collapsible.tsx |  |  |
| components/ui/command.tsx | components/ui/dialog, lib/utils |  |
| components/ui/context-menu.tsx | lib/utils |  |
| components/ui/dialog.tsx | lib/utils |  |
| components/ui/drawer.tsx | lib/utils |  |
| components/ui/dropdown-menu.tsx | lib/utils |  |
| components/ui/form.tsx | components/ui/label, lib/utils |  |
| components/ui/hover-card.tsx | lib/utils |  |
| components/ui/input-otp.tsx | lib/utils |  |
| components/ui/input.tsx | lib/utils |  |
| components/ui/label.tsx | lib/utils |  |
| components/ui/menubar.tsx | lib/utils |  |
| components/ui/navigation-menu.tsx | lib/utils |  |
| components/ui/pagination.tsx | components/ui/button, lib/utils |  |
| components/ui/popover.tsx | lib/utils |  |
| components/ui/progress.tsx | lib/utils |  |
| components/ui/radio-group.tsx | lib/utils |  |
| components/ui/resizable.tsx | lib/utils |  |
| components/ui/scroll-area.tsx | lib/utils |  |
| components/ui/select.tsx | lib/utils |  |
| components/ui/separator.tsx | lib/utils |  |
| components/ui/sheet.tsx | lib/utils |  |
| components/ui/sidebar.tsx | components/ui/button, components/ui/input, components/ui/separator, components/ui/sheet, components/ui/skeleton, components/ui/tooltip, hooks/use-mobile, lib/utils |  |
| components/ui/skeleton.tsx | lib/utils |  |
| components/ui/slider.tsx | lib/utils |  |
| components/ui/sonner.tsx |  |  |
| components/ui/switch.tsx | lib/utils |  |
| components/ui/table.tsx | lib/utils |  |
| components/ui/tabs.tsx | lib/utils |  |
| components/ui/textarea.tsx | lib/utils |  |
| components/ui/toggle-group.tsx | components/ui/toggle, lib/utils |  |
| components/ui/toggle.tsx | lib/utils |  |
| components/ui/tooltip.tsx | lib/utils |  |
| components/AchievementsSections.tsx | components/RewardImage, components/ui/badge, components/ui/button, components/ui/card, components/ui/skeleton, hooks/usePersonalPrefs, hooks/useProvinces, lib/badge-icons, lib/games, lib/maputo-date, lib/page-texts, lib/points, lib/reward-province, lib/rewards | .from |
| components/AdminAssistant.tsx | components/ui/badge, components/ui/button, components/ui/card, components/ui/input, components/ui/label, components/ui/switch, components/ui/textarea, lib/assistant/engine, lib/assistant/faq, lib/page-texts |  |
| components/AdminBookings.tsx | components/ui/badge, components/ui/button, components/ui/dialog, components/ui/input, components/ui/textarea, lib/admin, lib/bookings |  |
| components/AdminBroadcasts.tsx | components/ConfirmDialog, components/ui/badge, components/ui/button, components/ui/dialog, components/ui/input, components/ui/textarea, lib/admin, lib/admin-texts, lib/platform-users.functions |  |
| components/AdminBusinesses.tsx | components/BusinessProofsPanel, components/ConfirmDialog, components/ui/badge, components/ui/button, components/ui/dialog, components/ui/input, components/ui/textarea, lib/admin, lib/business-proof | .from(businesses, .rpc(admin_business_owner_emails, .rpc(admin_decide_business |
| components/AdminCommercial.tsx | components/ConfirmDialog, components/ui/button, components/ui/card, components/ui/input, components/ui/label, lib/commission, lib/page-texts | .from(business_commercial_terms, .from(businesses |
| components/AdminContent.tsx | components/ContentChecklist, components/ContentPhotos, components/ui/button, components/ui/card, components/ui/dialog, components/ui/input, components/ui/label, components/ui/textarea, hooks/useExperiences, lib/admin, lib/content, lib/page-texts | .from(businesses, .from(destinations, .from(experience_availability, .from(experiences |
| components/AdminExperiences.tsx | components/ui/badge, components/ui/button, components/ui/dialog, components/ui/input, lib/admin, lib/price |  |
| components/AdminFeedback.tsx | components/ui/button, lib/feedback, lib/page-texts, lib/utils |  |
| components/AdminLaunchStatus.tsx | components/ContentChecklist, components/ui/button, components/ui/card, lib/launch, lib/page-texts |  |
| components/AdminLeads.tsx | components/ConfirmDialog, components/ui/badge, components/ui/button, lib/content, lib/leads, lib/page-texts |  |
| components/AdminRewards.tsx | components/ui/badge, components/ui/button, components/ui/dialog, lib/rewards |  |
| components/AdminRouteProgress.tsx | components/ui/badge, components/ui/button, components/ui/dialog, components/ui/input, components/ui/progress, lib/geo, lib/routes | .from(route_progress |
| components/AdminSponsored.tsx | components/ConfirmDialog, components/ui/badge, components/ui/button, components/ui/card, components/ui/input, components/ui/label, components/ui/textarea, lib/commission, lib/page-texts, lib/sponsored |  |
| components/AppSidebar.tsx | components/AppSidebarPanel, components/ui/button, components/ui/sheet |  |
| components/AppSidebarPanel.tsx | components/BrandLogo, components/LegalFooterLinks, components/SupportSection, components/ui/button, lib/native, lib/page-texts |  |
| components/AssistantLauncher.tsx | components/AssistantPanel, lib/page-texts |  |
| components/AssistantPanel.tsx | components/ui/button, components/ui/input, lib/app-info, lib/assistant/engine, lib/assistant/faq, lib/assistant/provider, lib/guide, lib/page-texts, lib/price |  |
| components/BackButton.tsx | components/ui/button, lib/nav, lib/utils |  |
| components/BrandLogo.tsx | lib/brand, lib/brand-domain, lib/utils |  |
| components/BusinessFreeActivities.tsx | components/CommunityExperienceCard, components/ui/card, lib/community-experiences |  |
| components/BusinessManagement.tsx | components/CommissionCard, components/ConfirmDialog, components/ContentChecklist, components/ContentPhotos, components/SponsoredSection, components/ui/badge, components/ui/button, components/ui/dialog, components/ui/input, components/ui/select, components/ui/switch, components/ui/textarea, hooks/useExperiences, lib/business-dashboard, lib/business-management, lib/business-management.functions, lib/content, lib/native, lib/page-texts, lib/price |  |
| components/BusinessMark.tsx | lib/utils |  |
| components/BusinessProofFields.tsx | lib/business-proof, lib/page-texts | .from(e |
| components/BusinessProofsPanel.tsx | components/ConfirmDialog, components/ui/badge, components/ui/button, lib/business-proof, lib/page-texts |  |
| components/BusinessRewards.tsx | components/RewardCodesPanel, components/RewardImage, components/ui/badge, components/ui/button, components/ui/dialog, components/ui/input, components/ui/label, components/ui/textarea, lib/maputo-date, lib/page-texts, lib/reward-images, lib/reward-offer, lib/rewards |  |
| components/ChoiceSelect.tsx | components/ui/select |  |
| components/CommissionCard.tsx | components/ui/button, components/ui/card, lib/commission, lib/page-texts |  |
| components/community-pin.ts |  |  |
| components/CommunityExperienceCard.tsx | components/CommunityExperienceDialog, components/InterestIcon, components/PhotoCredit, components/ui/badge, components/ui/card, lib/community-experiences, lib/page-texts, lib/photo-credits |  |
| components/CommunityExperienceDialog.tsx | components/CommunityExperienceCard, components/CommunityMiniMap, components/DirectionsButtons, components/InterestIcon, components/ui/badge, components/ui/button, components/ui/dialog, lib/community-experiences, lib/visits |  |
| components/CommunityMiniMap.tsx | components/community-pin, lib/map-tiles |  |
| components/CommunityPostEditor.tsx | components/ui/button, components/ui/input, components/ui/textarea, lib/community, lib/destinations, lib/experiences, lib/provinces, lib/routes |  |
| components/CommunitySubmitDialog.tsx | components/InterestIcon, components/ui/badge, components/ui/button, components/ui/dialog, components/ui/input, components/ui/textarea, hooks/useProvinces, lib/community-experiences |  |
| components/ConfirmDialog.tsx | components/ConfirmDialogView |  |
| components/ConfirmDialogView.tsx | components/ConfirmDialog, components/ui/alert-dialog, components/ui/button, components/ui/textarea, lib/admin |  |
| components/ContentChecklist.tsx | components/ui/button, lib/content, lib/page-texts |  |
| components/ContentPhotos.tsx | components/ui/button, lib/content, lib/page-texts | .from(businesses, .from(experiences |
| components/CurrencyConverter.tsx | components/ui/button, components/ui/input, lib/exchange |  |
| components/DirectionsButtons.tsx | components/ui/button, lib/visits |  |
| components/EarnedBadges.tsx | components/ui/button, components/ui/skeleton, lib/badge-icons, lib/games, lib/page-texts |  |
| components/FavoriteButton.tsx | lib/utils |  |
| components/FeedbackDialog.tsx | components/ui/button, components/ui/dialog, components/ui/textarea, lib/feedback, lib/page-texts, lib/utils |  |
| components/GamesByProvince.tsx | hooks/useProvinces, lib/games, lib/page-texts |  |
| components/GameTaskFields.tsx | components/ui/button, hooks/useExperiences, lib/brand-domain, lib/native, lib/page-texts |  |
| components/HeroImage.tsx | lib/photo-credits |  |
| components/HomePage.tsx | components/AppSidebar, components/BrandLogo, components/CommunityExperienceCard, components/HeroImage, components/home/DestinationsRail, components/home/HomeCta, components/LanguageToggle, components/LazyChoiceSelect, components/LegalFooterLinks, components/NotificationsBell, components/OnboardingModal, components/PhotoCredit, components/SponsoredStrip, components/ThemeToggle, components/ui/badge, components/ui/button, components/ui/card, components/UserMenu, hooks/useDestinations, hooks/useExperiences, hooks/useNearViewport, hooks/useRecommendations, hooks/useRoutes, lib/atlas, lib/brand-domain, lib/community-experiences, lib/experiences, lib/interest-icons, lib/news.functions, lib/page-texts, lib/points, lib/price, lib/recommendations, lib/routes, lib/visitor-choice |  |
| components/InteractiveMap.tsx | components/community-pin, components/InterestIcon, lib/community-experiences, lib/destinations, lib/map-tiles, lib/visits |  |
| components/InterestIcon.tsx | lib/interest-icons, lib/utils |  |
| components/ItineraryMap.tsx | components/ui/button, lib/itinerary-routing, lib/map-tiles, lib/native, lib/routes, lib/visits |  |
| components/JoinRovumaCard.tsx | components/ui/button, components/ui/card, lib/page-texts |  |
| components/LanguageToggle.tsx | components/ui/button, lib/utils |  |
| components/LazyChoiceSelect.tsx | components/ChoiceSelect, lib/utils |  |
| components/LegalAcceptanceGate.tsx | components/ui/alert-dialog, components/ui/button, lib/legal/versions, lib/page-texts | .from(legal_acceptances, .rpc(accept_legal_documents |
| components/LegalDocument.tsx | components/BackButton, components/LanguageToggle, components/ThemeToggle, components/ui/card, lib/legal/privacy, lib/legal/terms, lib/legal/versions, lib/page-texts |  |
| components/LegalFooterLinks.tsx | components/FeedbackDialog, lib/app-info, lib/page-texts, lib/utils |  |
| components/MfaChallengeGate.tsx | components/ui/alert-dialog, components/ui/button, components/ui/input, components/ui/label, lib/mfa, lib/page-texts |  |
| components/MfaSettings.tsx | components/ConfirmDialog, components/ui/button, components/ui/input, components/ui/label, lib/mfa, lib/page-texts |  |
| components/NotificationsBell.tsx | components/NotificationsPanel, components/ui/button, components/ui/sheet, lib/utils |  |
| components/NotificationsPanel.tsx | components/ui/badge, components/ui/button, lib/notifications, lib/utils |  |
| components/OnboardingGuide.tsx | components/ui/button, lib/guide |  |
| components/OnboardingModal.tsx | components/InterestIcon, components/ui/badge, components/ui/button, components/ui/dialog, components/ui/slider, hooks/useDestinations, hooks/useProvinces, lib/utils | .from |
| components/OpenSourceCredits.tsx | components/ui/button, lib/map-tiles, lib/weather |  |
| components/PersonalRoutes.tsx | components/ui/button, components/ui/card, hooks/usePersonalPrefs, hooks/useProvinces, lib/routes |  |
| components/PhotoChallengeCapture.tsx | components/ui/button |  |
| components/PhotoCredit.tsx | lib/photo-credits, lib/utils |  |
| components/PointsCard.tsx | components/ui/button, components/ui/card, components/ui/skeleton, lib/points | .from |
| components/ProvincePassports.tsx | components/ui/badge, hooks/useProvinces, lib/games |  |
| components/ReportDialog.tsx | components/ui/button, components/ui/textarea, lib/community |  |
| components/ResendConfirmation.tsx | components/ui/button, components/ui/input, components/ui/label, lib/app-url | .auth.resend |
| components/ResetPrefsButton.tsx | components/ui/button |  |
| components/RewardCodesPanel.tsx | components/ConfirmDialog, components/ui/badge, components/ui/button, components/ui/label, components/ui/textarea, lib/business-proof, lib/page-texts, lib/reward-codes |  |
| components/RewardImage.tsx | components/ui/button, lib/utils |  |
| components/RouteExportButton.tsx | components/ui/button, lib/app-info, lib/app-url, lib/bookings, lib/native, lib/page-texts, lib/route-pdf, lib/route-pdf-data, lib/routes |  |
| components/RoutePassportCard.tsx | components/ui/button, lib/games, lib/routes |  |
| components/RouteStopExtras.tsx | lib/routes |  |
| components/ShareButton.tsx | components/ui/button, components/ui/popover, lib/native |  |
| components/SponsoredSection.tsx | components/ConfirmDialog, components/ui/badge, components/ui/button, components/ui/card, components/ui/dialog, components/ui/input, components/ui/label, components/ui/textarea, hooks/useProvinces, lib/commission, lib/page-texts, lib/sponsored |  |
| components/SponsoredStrip.tsx | lib/page-texts, lib/sponsored |  |
| components/StorageNotice.tsx | components/ui/button |  |
| components/StorageNoticeGate.tsx | components/StorageNotice |  |
| components/SupportSection.tsx | lib/page-texts, lib/support |  |
| components/ThemeMenu.tsx | components/ui/dropdown-menu, lib/theme |  |
| components/ThemeToggle.tsx | components/ThemeMenu, components/ui/button, lib/utils |  |
| components/TreasureStopPicker.tsx | lib/page-texts |  |
| components/UserMenu.tsx | components/UserMenuDropdown, lib/utils |  |
| components/UserMenuDropdown.tsx | components/ui/dropdown-menu, lib/page-texts |  |
| contexts/AuthContext.tsx | components/ui/button, lib/app-url, lib/auth, lib/legal/versions | .auth.onAuthStateChange, .auth.signInWithPassword, .auth.signOut, .auth.signUp, .from(profile_provinces, .from(profiles, .from(user_roles, .rpc(save_my_preferences |
| integrations/supabase/auth-attacher.ts |  | .auth.getSession |
| integrations/supabase/auth-middleware.ts |  | .auth.getClaims(token |
| lib/assistant/engine.ts |  | .from |
| lib/assistant/faq.ts | lib/assistant/engine, lib/rpc-null | .from, .from(assistant_faq_entries, .from(assistant_feedback, .from(assistant_unanswered, .from(experiences, .rpc(admin_mark_unanswered, .rpc(admin_save_faq_entry, .rpc(assistant_log_unanswered, .rpc(assistant_rate_answer, .rpc(get_experience_availability |
| lib/payments/rpc.ts |  | .rpc(fn |
| lib/payments/stripe-signature.ts |  | .from(sig |
| lib/account-deletion.ts |  | .from(bucket |
| lib/account.functions.ts |  | .from(bookings, .from(community_experiences, .from(community_post_reactions, .from(community_posts, .from(favorites, .from(platform_feedback, .from(points_ledger, .from(profile_provinces, .from(profiles, .from(reward_redemptions, .from(routes, .from(user_roles, .rpc(delete_my_account |
| lib/admin.ts | lib/bookings, lib/rpc-null | .from(bookings, .from(experiences, .rpc(admin_assign_business_owner, .rpc(admin_list_broadcasts, .rpc(admin_send_notification, .rpc(admin_set_business_status, .rpc(admin_set_internal, .rpc(admin_set_user_role |
| lib/auth.ts |  | .auth.getSession, .auth.getUser, .from(profiles, .from(user_roles |
| lib/bookings.ts | lib/destinations | .auth.getUser, .from(bookings, .from(businesses, .from(experience_availability, .from(experiences, .from(new, .rpc(business_decide_booking, .rpc(cancel_my_booking |
| lib/business-management.functions.ts | lib/business-management, lib/read-all | .from(business_categories, .from(businesses, .from(destinations, .from(experience_availability, .from(experiences, .from(provinces |
| lib/business-proof.ts |  | .from(business_documents, .from(BUSINESS_PROOFS_BUCKET, .rpc(admin_decide_business_document |
| lib/business-registration.functions.ts | lib/business-registration | .from(business_categories, .from(businesses, .from(provinces, .from(user_roles |
| lib/businesses.ts |  | .auth.getUser, .from(businesses |
| lib/commission.ts |  | .from(admin_audit, .from(business_commercial_terms, .from(commercial_configs, .rpc(admin_set_commercial_config, .rpc(admin_set_founder |
| lib/community-experiences.ts |  | .from(community_experiences, .from(COMMUNITY_PHOTOS_BUCKET, .from(profiles |
| lib/community.ts |  | .auth.getSession, .from(community_categories, .from(community_post_authors, .from(community_post_reactions, .from(community_posts, .from(community_reports |
| lib/content.ts |  | .from(CONTENT_BUCKET, .rpc(admin_create_business_invite, .rpc(admin_import_content, .rpc(business_invite_preview, .rpc(claim_business_invite, .rpc(content_readiness |
| lib/dashboard.functions.ts |  | .from(bookings, .from(businesses, .from(user_roles, .rpc(admin_platform_summary, .rpc(has_role |
| lib/destinations.ts |  | .from(destinations |
| lib/exchange.ts |  | .from(exchange_rates |
| lib/experiences.ts | lib/destinations | .auth.getUser, .from(businesses, .from(experience_availability, .from(experiences, .rpc(get_experience_availability |
| lib/favorites.ts | lib/destinations, lib/experiences, lib/routes | .from(favorites |
| lib/feedback.ts |  | .from(platform_feedback, .rpc(submit_platform_feedback |
| lib/games.ts | lib/geo, lib/maputo-date | .from(game_catalog, .from(game_completions, .from(GAME_PROOFS_BUCKET, .from(game_quiz_attempts, .from(game_steps, .from(points_ledger, .from(reward_redemptions, .from(rewards, .rpc(answer_game_quiz, .rpc(claim_route_games, .rpc(finish_game_quiz, .rpc(points_leaderboard, .rpc(redeem_reward, .rpc(start_game_quiz, .rpc(submit_game_step |
| lib/guide.ts | lib/texts/reward-offer | .from(profiles, .rpc(set_my_guide |
| lib/impact-stats.ts |  | .rpc(platform_impact_stats |
| lib/launch.ts | lib/app-info, lib/content | .from(app_errors, .rpc(admin_launch_status, .rpc(log_app_error |
| lib/leads.ts | lib/content, lib/rpc-null | .from(business_leads, .rpc(admin_set_lead_status, .rpc(founder_places_left, .rpc(submit_business_lead |
| lib/local-businesses.ts |  | .from(businesses |
| lib/news-engagement.ts |  | .from(event_participations, .from(news_likes, .rpc(event_participant_counts, .rpc(news_like_counts |
| lib/news.functions.ts |  |  |
| lib/notifications.ts |  | .from(notifications |
| lib/page-meta.ts | lib/brand-domain | .from(businesses, .from(experiences, .from(routes |
| lib/payments.functions.ts | lib/app-info, lib/payments/config, lib/payments/rpc, lib/payments/stripe-api |  |
| lib/platform-users.functions.ts |  | .from(businesses, .from(profiles, .from(user_roles, .rpc(has_role |
| lib/points.ts |  | .from(points_ledger, .rpc(my_points_summary |
| lib/provinces.ts |  | .from(business_categories, .from(provinces |
| lib/reward-codes.ts | lib/texts/reward-codes | .from(reward_codes |
| lib/reward-images.ts |  | .from(REWARD_IMAGES_BUCKET |
| lib/rewards.ts | lib/maputo-date, lib/reward-images, lib/texts/reward-codes | .from(businesses, .from(rewards, .rpc(validate_voucher |
| lib/routes.ts | lib/destinations, lib/geo, lib/itinerary-routing, lib/photo-credits | .auth.getUser, .from(route_progress, .from(ROUTE_PROOFS_BUCKET, .from(route_stop_progress, .from(routes, .rpc(reset_my_route_progress, .rpc(review_stop_proof, .rpc(save_route_plan, .rpc(submit_stop_proof |
| lib/sitemap-entries.ts | lib/seo | .from(businesses, .from(experiences, .from(routes |
| lib/sponsored.ts | lib/rpc-null | .from(manual_payment_configs, .from(sponsored_placements, .rpc(active_sponsored, .rpc(admin_decide_placement, .rpc(admin_set_manual_payment, .rpc(admin_set_sponsored_limits, .rpc(cancel_my_placement, .rpc(request_sponsored_placement |
| lib/visits.ts |  | .from(destination_visits |
| lib/weather.functions.ts |  | .from(destinations |
| lib/weather.ts | lib/app-info | .from |
| routes/api/stripe/webhook.ts | lib/payments/config, lib/payments/rpc, lib/payments/webhook |  |
| routes/auth/callback.tsx | components/LanguageToggle, components/ResendConfirmation, components/ThemeToggle, components/ui/button, components/ui/card, lib/auth, lib/password-reset | .auth.exchangeCodeForSession(code, .auth.getSession, .auth.getUser, .auth.verifyOtp |
| routes/lovable/email/auth/preview.ts | lib/brand-domain, lib/email-templates/email-change, lib/email-templates/invite, lib/email-templates/magic-link, lib/email-templates/reauthentication, lib/email-templates/recovery, lib/email-templates/signup |  |
| routes/lovable/email/auth/webhook.ts | lib/brand-domain, lib/email-templates/copy, lib/email-templates/email-change, lib/email-templates/invite, lib/email-templates/magic-link, lib/email-templates/reauthentication, lib/email-templates/recovery, lib/email-templates/signup |  |
| routes/[.]well-known/apple-app-site-association.ts | lib/app-links |  |
| routes/[.]well-known/assetlinks[.]json.ts | lib/app-links |  |
| routes/admin.tsx | components/AdminAssistant, components/AdminBookings, components/AdminBroadcasts, components/AdminBusinesses, components/AdminCommercial, components/AdminContent, components/AdminExperiences, components/AdminFeedback, components/AdminLaunchStatus, components/AdminLeads, components/AdminRewards, components/AdminRouteProgress, components/AdminSponsored, components/ConfirmDialog, components/InterestIcon, components/LanguageToggle, components/ThemeToggle, components/ui/button, components/ui/dialog, components/UserMenu, lib/admin, lib/admin-texts, lib/auth, lib/community, lib/community-experiences, lib/dashboard.functions, lib/destinations, lib/experiences, lib/platform-users.functions, lib/provinces, lib/routes | .auth.getUser |
| routes/apagar-conta.tsx | components/BackButton, components/LanguageToggle, components/LegalFooterLinks, components/ThemeToggle, components/ui/button, lib/app-info, lib/page-texts |  |
| routes/bookings.tsx | components/AppSidebar, components/BackButton, components/LanguageToggle, components/NotificationsBell, components/ThemeToggle, components/ui/alert-dialog, components/ui/badge, components/ui/button, components/ui/card, components/ui/dialog, components/ui/tabs, components/UserMenu, lib/auth, lib/bookings, lib/maputo-date |  |
| routes/business-dashboard.tsx | components/BusinessManagement, components/BusinessRewards, components/LanguageToggle, components/NotificationsBell, components/OnboardingGuide, components/ThemeToggle, components/ui/badge, components/ui/button, components/ui/dialog, components/ui/textarea, components/UserMenu, hooks/useGuide, lib/auth, lib/bookings, lib/business-dashboard, lib/dashboard.functions, lib/guide, lib/reward-offer |  |
| routes/business-register.tsx | components/BusinessProofFields, components/CommissionCard, components/LanguageToggle, components/ThemeToggle, components/ui/button, components/UserMenu, hooks/useProvinces, lib/business-proof, lib/business-registration, lib/business-registration.functions, lib/nav, lib/page-texts, lib/reward-offer |  |
| routes/business.$id.tsx | components/BackButton, components/BusinessFreeActivities, components/BusinessMark, components/DirectionsButtons, components/LanguageToggle, components/ThemeToggle, components/ui/button, components/ui/card, components/UserMenu, lib/atlas, lib/experiences, lib/local-businesses, lib/page-meta, lib/price | .from(experiences |
| routes/businesses.tsx | components/AppSidebar, components/BackButton, components/BusinessMark, components/JoinRovumaCard, components/LanguageToggle, components/ResetPrefsButton, components/SponsoredStrip, components/ThemeToggle, components/ui/button, components/ui/card, components/ui/input, components/ui/select, components/UserMenu, hooks/usePersonalPrefs, hooks/usePrefilledFilters, hooks/useProvinces, lib/local-businesses, lib/page-texts, lib/pref-filters |  |
| routes/community-experiences.tsx | components/AppSidebar, components/BackButton, components/CommunityExperienceCard, components/CommunitySubmitDialog, components/InterestIcon, components/LanguageToggle, components/ThemeToggle, components/ui/button, components/ui/card, components/ui/input, components/ui/select, components/UserMenu, hooks/usePersonalPrefs, hooks/useProvinces, lib/community-experiences, lib/recommendations |  |
| routes/community.$postId.tsx | components/AppSidebar, components/BackButton, components/LanguageToggle, components/ReportDialog, components/ThemeToggle, components/ui/button, components/ui/card, components/UserMenu, lib/community |  |
| routes/community.tsx | components/AppSidebar, components/BackButton, components/CommunityPostEditor, components/ConfirmDialog, components/LanguageToggle, components/NotificationsBell, components/ReportDialog, components/ThemeToggle, components/ui/button, components/ui/card, components/ui/input, components/ui/textarea, components/UserMenu, lib/community, lib/destinations, lib/experiences, lib/provinces, lib/routes |  |
| routes/convite.$token.tsx | components/LanguageToggle, components/ThemeToggle, components/ui/button, components/ui/card, lib/content, lib/page-texts |  |
| routes/creditos.tsx | components/BackButton, components/LanguageToggle, components/OpenSourceCredits, components/ThemeToggle, components/UserMenu, lib/page-texts, lib/photo-credits |  |
| routes/culture-history.tsx | components/BackButton, components/LanguageToggle, components/PhotoCredit, components/ThemeToggle, components/ui/badge, components/ui/button, components/UserMenu, lib/photo-credits |  |
| routes/dashboard.tsx | components/AppSidebar, components/BrandLogo, components/EarnedBadges, components/LanguageToggle, components/NotificationsBell, components/OnboardingGuide, components/OnboardingModal, components/PointsCard, components/ThemeToggle, components/ui/badge, components/ui/button, components/ui/card, components/ui/skeleton, components/UserMenu, hooks/useDestinations, hooks/useGuide, hooks/usePersonalPrefs, hooks/useRoutes, lib/auth, lib/guide, lib/points, lib/routes, lib/visits |  |
| routes/experience.$id.tsx | components/BackButton, components/LanguageToggle, components/PhotoCredit, components/ThemeToggle, components/ui/badge, components/ui/button, components/ui/card, components/UserMenu, lib/experiences, lib/page-meta, lib/price |  |
| routes/experiences.tsx | components/AppSidebar, components/BackButton, components/FavoriteButton, components/InterestIcon, components/JoinRovumaCard, components/LanguageToggle, components/NotificationsBell, components/PhotoCredit, components/ResetPrefsButton, components/SponsoredStrip, components/ThemeToggle, components/ui/badge, components/ui/button, components/ui/card, components/ui/dialog, components/ui/input, components/ui/label, components/ui/textarea, components/UserMenu, hooks/useExperiences, hooks/usePersonalPrefs, hooks/usePrefilledFilters, hooks/useProvinces, lib/bookings, lib/experiences, lib/page-texts, lib/pref-filters, lib/price |  |
| routes/favorites.tsx | components/AppSidebar, components/BackButton, components/LanguageToggle, components/NotificationsBell, components/ThemeToggle, components/ui/badge, components/ui/button, components/ui/card, components/ui/input, components/UserMenu, lib/auth, lib/price, lib/utils |  |
| routes/forgot-password.tsx | components/LanguageToggle, components/ThemeToggle, components/ui/button, components/ui/card, components/ui/input, components/ui/label, lib/app-url, lib/page-texts, lib/password-reset | .auth.resetPasswordForEmail(email |
| routes/games.tsx | components/BackButton, components/GamesByProvince, components/GameTaskFields, components/LanguageToggle, components/PhotoChallengeCapture, components/ProvincePassports, components/ThemeToggle, components/TreasureStopPicker, components/ui/badge, components/ui/button, components/ui/progress, components/UserMenu, lib/auth, lib/badge-icons, lib/games, lib/geo, lib/page-texts | .from |
| routes/gamification.tsx | components/AchievementsSections, components/AppSidebar, components/BackButton, components/LanguageToggle, components/PointsCard, components/ThemeToggle, components/ui/card, components/UserMenu, lib/auth, lib/points |  |
| routes/home.tsx | components/HomePage, lib/home-head |  |
| routes/impact.tsx | components/AppSidebar, components/BackButton, components/LanguageToggle, components/NotificationsBell, components/ThemeToggle, components/ui/button, components/ui/card, components/UserMenu, lib/impact-stats |  |
| routes/index.tsx | components/HomePage, lib/auth, lib/home-head |  |
| routes/itineraries.tsx | components/AppSidebar, components/BackButton, components/ConfirmDialog, components/FavoriteButton, components/InterestIcon, components/LanguageToggle, components/NotificationsBell, components/PersonalRoutes, components/PhotoCredit, components/ResetPrefsButton, components/ShareButton, components/ThemeToggle, components/ui/badge, components/ui/button, components/ui/card, components/ui/dialog, components/ui/input, components/ui/label, components/ui/select, components/ui/switch, components/ui/textarea, components/UserMenu, hooks/useDestinations, hooks/useExperiences, hooks/usePersonalPrefs, hooks/usePrefilledFilters, hooks/useProvinces, hooks/useRoutes, lib/community-experiences, lib/page-texts, lib/pref-filters, lib/routes |  |
| routes/itinerary.$id.tsx | components/BackButton, components/ConfirmDialog, components/DirectionsButtons, components/FavoriteButton, components/ItineraryMap, components/LanguageToggle, components/PhotoCredit, components/RouteExportButton, components/RoutePassportCard, components/RouteStopExtras, components/ShareButton, components/ThemeToggle, components/ui/badge, components/ui/button, components/ui/card, components/ui/dialog, components/UserMenu, hooks/useRoutes, lib/games, lib/geo, lib/page-meta, lib/page-texts, lib/routes | .from |
| routes/login.tsx | components/BrandLogo, components/HeroImage, components/LanguageToggle, components/PhotoCredit, components/ResendConfirmation, components/ThemeToggle, components/ui/button, components/ui/input, components/ui/label, lib/auth, lib/page-texts |  |
| routes/map.tsx | components/AppSidebar, components/BackButton, components/FavoriteButton, components/InteractiveMap, components/InterestIcon, components/LanguageToggle, components/NotificationsBell, components/PhotoCredit, components/ThemeToggle, components/ui/badge, components/ui/button, components/UserMenu, hooks/useDestinations, hooks/usePersonalPrefs, hooks/usePrefilledFilters, hooks/useWhenVisible, lib/atlas, lib/community-experiences, lib/destinations, lib/native, lib/pref-filters, lib/visits |  |
| routes/news-alerts.tsx | components/AppSidebar, components/BackButton, components/LanguageToggle, components/NotificationsBell, components/ShareButton, components/ThemeToggle, components/ui/badge, components/ui/button, components/ui/card, components/ui/dialog, components/ui/input, components/UserMenu, lib/news.functions, lib/news-engagement, lib/utils, lib/weather, lib/weather.functions |  |
| routes/onboarding.tsx | components/OnboardingModal, lib/auth, lib/visitor-choice |  |
| routes/para-negocios.tsx | components/BackButton, components/CommissionCard, components/LanguageToggle, components/LegalFooterLinks, components/ThemeToggle, components/ui/button, components/ui/card, components/ui/input, components/ui/label, components/ui/textarea, hooks/useProvinces, lib/app-info, lib/commission, lib/leads, lib/native, lib/page-texts |  |
| routes/precos-e-reembolsos.tsx | components/BackButton, components/CommissionCard, components/LanguageToggle, components/LegalFooterLinks, components/ThemeToggle, components/ui/button, components/ui/card, lib/app-info, lib/commission, lib/native, lib/pricing-texts |  |
| routes/preferences.tsx | components/OnboardingModal, lib/auth |  |
| routes/privacy.tsx | components/LegalDocument |  |
| routes/recibo.$id.tsx | components/BackButton, components/ui/button, components/ui/card, lib/app-info, lib/auth, lib/commission, lib/page-texts, lib/sponsored | .from(sponsored_placements |
| routes/reset-password.tsx | components/LanguageToggle, components/ThemeToggle, components/ui/button, components/ui/card, components/ui/input, components/ui/label, lib/auth, lib/page-texts, lib/password-reset | .auth.updateUser |
| routes/settings.tsx | components/AppSidebar, components/BackButton, components/ConfirmDialog, components/EarnedBadges, components/LanguageToggle, components/MfaSettings, components/NotificationsBell, components/OnboardingModal, components/ThemeToggle, components/ui/button, components/ui/card, components/ui/input, components/ui/label, components/ui/radio-group, components/ui/switch, components/UserMenu, hooks/useProvinces, lib/account.functions, lib/app-info, lib/app-url, lib/auth, lib/native, lib/page-texts, lib/password-reset, lib/theme | .auth.signInWithPassword, .auth.updateUser, .from(AVATAR_BUCKET, .from(profiles |
| routes/signup.tsx | components/BrandLogo, components/LanguageToggle, components/ThemeToggle, components/ui/card, components/ui/checkbox, components/ui/input, components/ui/label, lib/auth, lib/page-texts, lib/password-reset |  |
| routes/sitemap[.]xml.ts | lib/seo, lib/sitemap-entries |  |
| routes/terms.tsx | components/LegalDocument |  |
| routes/useful-info.tsx | components/AppSidebar, components/CurrencyConverter, components/LanguageToggle, components/ThemeToggle, components/ui/button, components/UserMenu, lib/nav |  |
| routes/voucher.$rewardId.tsx | components/BackButton, components/LanguageToggle, components/RewardImage, components/ThemeToggle, components/ui/card, components/ui/skeleton, components/UserMenu, lib/auth, lib/maputo-date, lib/page-texts | .from(reward_redemptions |
| routes/__root.tsx | components/AssistantLauncher, components/LegalAcceptanceGate, components/MfaChallengeGate, components/StorageNoticeGate, components/ui/sonner, lib/app-info, lib/brand-fonts, lib/lang-pref, lib/launch, lib/native, lib/security-headers, lib/seo, lib/theme |  |
