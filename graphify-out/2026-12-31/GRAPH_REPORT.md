# Graph Report - f2m_svelte  (2026-12-31)

## Corpus Check
- 392 files · ~335,843 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 60 file(s) not represented in the graph (top: .csv 53, (none) 3, .example 1)

## Summary
- 3386 nodes · 7488 edges · 225 communities (162 shown, 63 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 218 edges (avg confidence: 0.86)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `ff271607`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- validate_data.py
- .__init__
- scripts/core.py
- design_system.py
- seed.js
- gray
- Billing Reminder Service
- billingService.ts
- projectService.ts
- financeBillingService.ts
- slide_search_core.py
- pathlib
- test_data_contracts.py
- Finance PO Rows
- Auth Access Control
- Project Excel Exporter
- Banner Design Reference
- Billing KPI Contracts
- Billing Totals & Terms
- authenticate.ts
- NumericInput
- requireUser
- Icon Generation Scripts
- seed.ts
- AppShell.svelte
- HTML Token Validator
- read-all/+server.ts
- Tailwind Config Generator Tests
- Accessibility Patterns Reference
- Cash Flow Chart Series
- roles.ts
- po/+page.svelte
- financePoService.ts
- Procurement Budget Schemas
- listProcurementMatrix
- generate slide
- design tokens starter
- DesignSystemGenerator
- errorMessage
- dto.ts
- SvelteKit Layout Types
- docker compose
- test_style_taxonomy.py
- roles.ts
- csv
- design tokens starter 2
- billing/+page.svelte
- logo/search.py
- Button.svelte
- token
- errors.ts
- design tokens starter 3
- paymentTermService.ts
- slides layout patterns
- tailwind config gen
- extract colors
- cip/core.py
- test catalog refresh
- procurement/+page.svelte
- liquidityEngine.ts
- bits-ui
- project
- cn.ts
- validate asset
- radius
- test web stack freshness
- common.ts
- design tokens starter 5
- test tailwind config gen
- Modal.svelte
- test core
- test core 2
- dependencies
- devDependencies
- package 3
- tsconfig
- po/+page.svelte
- cip design
- test_text_layout_resilience.py
- embed tokens
- validate tokens
- card
- cashflow/+page.svelte
- cip style guide
- icon design
- inject brand context
- test_native_desktop_stack_freshness.py
- PurchaseOrderDialog.svelte
- cip/generate.py
- _check_provenance
- user
- logo design
- sync brand to tokens
- generate tokens
- closing/+page.svelte
- design tokens starter 8
- cashFlowService.ts
- slides copywriting formulas
- test_core_data_quality.py
- cashInCalculator.ts
- svelte
- slides html template
- services/index.ts
- render-html.py
- read_rows
- shadcn components
- cip deliverable guide
- slides strategies
- social photos design
- SKILL
- tagihan/+page.svelte
- UI/UX Specification — F2M Schedule MOS & Cash Flow
- button
- RENCANA REWRITE SVELTEKIT
- logo style guide
- LICENSE
- canvas design system
- logo/core.py
- 6. Halaman & Spesifikasi Detail
- RENCANA REWRITE SVELTEKIT 2
- search
- 7. Katalog Dialog & Alur Form
- money.ts
- xl
- po/export/+server.ts
- button.svelte
- sheet-content.svelte
- aliases
- Period
- env stub
- none
- input
- package.json
- tailwind utilities
- 6.4 `/projects/[id]` — Workspace Proyek
- 3. Design System
- alert-description.svelte
- $type
- radius
- lg
- finance.ts
- sm
- financeBillingExcelExporter.ts
- padding-y
- 16
- design tokens starter 25
- 1
- RENCANA REWRITE SVELTEKIT 3
- RENCANA REWRITE SVELTEKIT 4
- 5. App Shell & Navigasi
- 1. Konteks Produk
- banner sizes and styles
- brand guideline template
- semantic tokens
- AGENTS
- tailwind customization
- requirements
- README
- app
- 4. Komponen UI (Spesifikasi)
- approval checklist
- asset organization
- consistency checklist
- logo usage rules
- logo usage rules 2
- messaging framework
- messaging framework 2
- typography specifications
- typography specifications 2
- update
- voice framework
- voice framework 2
- brand guidelines starter
- SKILL 3
- SKILL 4
- SKILL 5
- SKILL 6
- component specs
- component tokens
- primitive tokens
- primitive tokens 2
- semantic tokens 2
- states and variants
- states and variants 2
- tailwind integration
- token architecture
- token architecture 2
- RENCANA REWRITE SVELTEKIT 5
- RENCANA REWRITE SVELTEKIT 6
- ProgressBar.svelte
- 0. Cara Memakai Dokumen Ini (untuk AI Agent)
- activityService.ts
- 3
- 8
- destructive
- destructive-foreground
- test_core.py
- muted
- primary-foreground
- dropdown-menu-content.svelte
- tabs-content.svelte
- svelte-sonner
- secondary-foreground
- billing.ts
- cashflow.ts
- BM25
- _get_bm25
- BM25
- _domain_keywords
- billingPeriods.ts
- _stack_row_filter
- serializers.ts
- tsx@^4.23.18
- @types/node@^24.19.5

## God Nodes (most connected - your core abstractions)
1. `requireUser()` - 107 edges
2. `toErrorResponse()` - 88 edges
3. `svelte` - 72 edges
4. `cn()` - 56 edges
5. `@sveltejs/kit` - 52 edges
6. `errorMessage()` - 47 edges
7. `apiRequest()` - 45 edges
8. `Period` - 40 edges
9. `requireRoleUser()` - 38 edges
10. `roundMoney()` - 36 edges

## Surprising Connections (you probably didn't know these)
- `10. Copywriting & Bahasa` --references--> `apiRequest()`  [INFERRED]
  UI_UX_SPEC.md → src/lib/api.ts
- `7.1 Tambah Proyek Baru (NewProjectDialog)` --references--> `fieldErrorMessage()`  [INFERRED]
  UI_UX_SPEC.md → src/lib/api.ts
- `4.11 Grafik (Recharts)` --references--> `formatCurrency()`  [INFERRED]
  UI_UX_SPEC.md → src/lib/format.ts
- `3.6 Format Data & Angka` --references--> `formatCurrencyExact()`  [INFERRED]
  UI_UX_SPEC.md → src/lib/format.ts
- `3.6 Format Data & Angka` --references--> `formatDecimal()`  [INFERRED]
  UI_UX_SPEC.md → src/lib/format.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **CIP Workflow (brief to Gemini mockups to HTML presentation)** — _opencode_skills_design_references_cip_design_cip_brief_search, _opencode_skills_design_references_cip_design_gemini_mockup_generation, _opencode_skills_design_references_cip_design_html_presentation_rendering, _opencode_skills_design_references_cip_deliverable_guide_cip_deliverable_guide, _opencode_skills_design_references_cip_prompt_engineering_cip_mockup_prompt_engineering [EXTRACTED 1.00]
- **F2M Rewrite Server Architecture & Business Rules** — rencana_rewrite_sveltekit_layered_architecture, rencana_rewrite_sveltekit_pure_engine_rule, rencana_rewrite_sveltekit_hmac_session_auth, rencana_rewrite_sveltekit_rbac_matrix_and_project_membership, rencana_rewrite_sveltekit_cash_out_single_source_popaymentterm [EXTRACTED 1.00]
- **Logo Design Toolchain (brief and generation plus style, color and prompt references)** — _opencode_skills_design_references_logo_design_logo_design_reference, _opencode_skills_design_references_logo_style_guide_logo_style_guide, _opencode_skills_design_references_logo_color_psychology_logo_color_psychology, _opencode_skills_design_references_logo_prompt_engineering_logo_ai_prompt_engineering [EXTRACTED 1.00]
- **shadcn/ui Accessibility Stack** — opencode_skills_ui_styling_references_shadcn_accessibility_radix_ui_primitives, opencode_skills_ui_styling_references_shadcn_accessibility_keyboard_navigation, opencode_skills_ui_styling_references_shadcn_accessibility_screen_reader_support, opencode_skills_ui_styling_references_shadcn_accessibility_form_accessibility [EXTRACTED 1.00]
- **Slides Knowledge Base (layout, HTML template/Chart.js, copywriting, strategies)** — _opencode_skills_slides_references_layout_patterns_layout_patterns, _opencode_skills_slides_references_html_template_html_slide_template, _opencode_skills_slides_references_copywriting_formulas_copywriting_formulas, _opencode_skills_slides_references_slide_strategies_slide_strategies [EXTRACTED 1.00]
- **Three-Layer Token System** — _opencode_skills_design_system_references_token_architecture_token_architecture, _opencode_skills_design_system_references_primitive_tokens_primitive_tokens, _opencode_skills_design_system_references_semantic_tokens_semantic_tokens, _opencode_skills_design_system_references_component_tokens_component_tokens [EXTRACTED 1.00]
- **Banner Design Workflow** — _opencode_skills_banner_design_skill_banner_design_system, _opencode_skills_banner_design_references_banner_sizes_and_styles_banner_sizes_and_styles, _opencode_skills_banner_design_references_banner_sizes_and_styles_art_direction_styles, _opencode_skills_banner_design_references_banner_sizes_and_styles_safe_zones [INFERRED 0.85]
- **Brand Identity System** — _opencode_skills_brand_skill_brand_skill, _opencode_skills_brand_references_voice_framework_brand_voice_framework, _opencode_skills_brand_references_visual_identity_visual_identity_basics, _opencode_skills_brand_references_messaging_framework_messaging_framework, _opencode_skills_brand_references_consistency_checklist_brand_consistency_checklist [INFERRED 0.85]
- **UI Styling Reference System (Tailwind + shadcn/ui)** — opencode_skills_ui_styling_references_tailwind_customization_tailwind_customization, opencode_skills_ui_styling_references_shadcn_components_shadcn_component_reference, opencode_skills_ui_styling_references_shadcn_theming_shadcn_theming_customization, opencode_skills_ui_styling_references_shadcn_accessibility_shadcn_accessibility_patterns [INFERRED 0.85]

## Communities (225 total, 63 thin omitted)

### Community 0 - "validate_data.py"
Cohesion: 0.12
Nodes (26): _catalog_date(), _check_app_interface_contract(), _check_catalog_contract(), _check_catalog_summary(), _check_chart_contract(), _check_color_contract(), _check_core_data_contract(), _check_font_catalog() (+18 more)

### Community 1 - ".__init__"
Cohesion: 0.05
Nodes (3): main(), ShadcnInstaller, TestShadcnInstaller

### Community 2 - "scripts/core.py"
Cohesion: 0.15
Nodes (11): _exact_stack_identifier(), _legacy_successor_guidance(), _load_rows_or_empty(), _passes_threshold(), _project_row(), _query_coverage(), _search_csv(), _search_csv_detailed() (+3 more)

### Community 3 - "design_system.py"
Cohesion: 0.05
Nodes (24): ansi_ljust(), _contrast_ratio(), _derive_dark_palette(), _detect_page_type(), _filter_anti_patterns_for_mode(), format_ascii_box(), format_master_md(), format_page_override_md() (+16 more)

### Community 4 - "seed.js"
Cohesion: 0.23
Nodes (24): aggregatePeriodAmounts(), assertPercentageRange(), assertPeriod(), calculateContractCashIn(), calculateLiquidityMatrix(), calculatePortfolioCashIn(), calculateProgressAmountMonths(), calculateProgressCashInAmount() (+16 more)

### Community 5 - "gray"
Cohesion: 0.05
Nodes (53): $type, $value, $type, $value, $type, $value, $type, $value (+45 more)

### Community 6 - "Billing Reminder Service"
Cohesion: 0.06
Nodes (44): BILLING_REMINDER_OFFSET_DAYS, billingPlanToDTO(), BillingReminderDispatchResult, BillingReminderInput, BillingReminderPlanItem, buildBillingDueReminderPlan(), buildOverdueReminderPlan(), computeOverdueCycle() (+36 more)

### Community 7 - "billingService.ts"
Cohesion: 0.14
Nodes (23): BillingPeriodOption, AppError, ConflictError, NotFoundError, ServiceUnavailableError, decimalToPercentString(), BillingPeriodOptionsDTO, BillingWithContract (+15 more)

### Community 8 - "projectService.ts"
Cohesion: 0.20
Nodes (31): hashPassword(), withTransaction(), authorizeGlobalAccess(), logActivity(), assertFieldPermissions(), deleteContractBilling(), createPeriodSnapshot(), deleteBudgetItem() (+23 more)

### Community 9 - "financeBillingService.ts"
Cohesion: 0.17
Nodes (23): billingDisplayStatus(), compareFinanceBillingRows(), daysUntilDue(), FinanceBillingCalcRow, FinanceBillingDisplayStatus, FinanceBillingKpiSummary, FinanceBillingProjectSummary, isBillingOverdue() (+15 more)

### Community 10 - "slide_search_core.py"
Cohesion: 0.08
Nodes (17): format_context(), format_result(), main(), BM25, calculate_pattern_break(), detect_domain(), get_background_config(), get_color_for_emotion() (+9 more)

### Community 11 - "pathlib"
Cohesion: 0.08
Nodes (10): test_sync_parses_bundled_starter_template(), format_brief(), format_results(), main(), main(), _run(), test_flags_hardcoded_hex_sharing_line_with_token(), test_token_only_line_reports_no_violation() (+2 more)

### Community 12 - "test_data_contracts.py"
Cohesion: 0.29
Nodes (3): split_values(), style_identities(), TestStyleIdentityContract

### Community 13 - "Finance PO Rows"
Cohesion: 0.14
Nodes (18): compareFinancePoRows(), daysBetweenDateOnly(), FINANCE_PO_DUE_SOON_DAYS, FINANCE_PO_STATUS_PRIORITY, FINANCE_PO_STATUSES, FinancePoKpiInput, FinancePoPaymentMethod, FinancePoPaymentType (+10 more)

### Community 14 - "Auth Access Control"
Cohesion: 0.08
Nodes (40): @prisma/client, AuthUser, db, DbClient, globalForPrisma, TRANSACTION_OPTIONS, ForbiddenError, AccessMode (+32 more)

### Community 15 - "Project Excel Exporter"
Cohesion: 0.14
Nodes (38): addHeaderRow(), addInfoRow(), addKpiRow(), addSectionRow(), addSpannedRow(), addTitleBlock(), addTotalRow(), borderRange() (+30 more)

### Community 16 - "Banner Design Reference"
Cohesion: 0.08
Nodes (37): Banner Sizes and Art Direction Styles Reference, Banner Safe Zones, Banner Design Multi-Format Creative System, Asset Approval Checklist, Asset Organization Guide, Asset Metadata Schema, Brand Guidelines Template, Brand Color Compliance Validation (+29 more)

### Community 17 - "Billing KPI Contracts"
Cohesion: 0.10
Nodes (32): date-fns, BillingKpiContractInput, BillingKpiContractSummary, BillingKpiEntryInput, BillingKpiInput, BillingKpiResult, BillingPeriodContext, BillingStatusValue (+24 more)

### Community 18 - "Billing Totals & Terms"
Cohesion: 0.10
Nodes (34): sum(), MONEY_DECIMAL_PLACES, PERCENT_DECIMAL_PLACES, percentOf(), roundMoney(), sumMoney(), toDecimal(), toMoneyString() (+26 more)

### Community 19 - "authenticate.ts"
Cohesion: 0.13
Nodes (14): App, Error, Locals, PageData, GENERIC_LOGIN_ERROR, login(), LoginInput, normalizeUsername() (+6 more)

### Community 20 - "NumericInput"
Cohesion: 0.11
Nodes (27): BillingPeriodContextInput, BillingRealizationMonthInput, BillingMatrixEntryInput, ContractCashInConfig, ProgressPlanInput, HUNDRED, NumericInput, roundPercent() (+19 more)

### Community 21 - "requireUser"
Cohesion: 0.09
Nodes (46): @sveltejs/kit, variables, requireRoleUser(), requireUser(), toErrorResponse(), listAssignableUsers(), markNotificationRead(), syncRemindersForUser() (+38 more)

### Community 22 - "Icon Generation Scripts"
Cohesion: 0.10
Nodes (13): apply_color(), apply_viewbox_size(), extract_svgs(), generate_batch(), generate_icon(), generate_sizes(), load_env(), main() (+5 more)

### Community 23 - "seed.ts"
Cohesion: 0.13
Nodes (18): BCRYPT_COST, BUDGET_ITEMS, CONTRACTS, DEMO_USERS, DemoUser, DIVISIONS, prisma, PROGRESS_PLANS (+10 more)

### Community 24 - "AppShell.svelte"
Cohesion: 0.04
Nodes (26): visibleNavigationFor(), canMarkAll, collapsed, confirmPw, currentPw, groups, initials, loadNotifications() (+18 more)

### Community 25 - "HTML Token Validator"
Cohesion: 0.13
Nodes (12): get_context(), is_allowed_exception(), is_allowed_rgba(), is_inside_block(), load_css_variables(), main(), print_result(), print_summary() (+4 more)

### Community 26 - "read-all/+server.ts"
Cohesion: 0.40
Nodes (4): listNotifications(), markAllNotificationsRead(), POST(), GET()

### Community 28 - "Accessibility Patterns Reference"
Cohesion: 0.09
Nodes (23): Form Accessibility, Keyboard Navigation & Focus Management, Radix UI Primitives foundation, Screen Reader Support (semantic HTML, ARIA, live regions), shadcn/ui Accessibility Patterns, WCAG Color Contrast (AA 4.5:1, AAA 7:1), Component Customization via cva variants & className override, CSS Variable Theming System (HSL vars, :root/.dark) (+15 more)

### Community 29 - "Cash Flow Chart Series"
Cohesion: 0.16
Nodes (20): addAmount(), aggregateCashFlowSeries(), buildCashFlowChartSeries(), buildCashFlowSeriesAmounts(), CashFlowChartContractInput, CashFlowChartContractMonthInput, CashFlowChartItemInput, CashFlowChartItemPeriodInput (+12 more)

### Community 30 - "roles.ts"
Cohesion: 0.06
Nodes (33): ALL_ROLES, isNavItemActive(), NAV_GROUPS, NavGroup, NavItem, ACTION_CLASS, ACTION_LABELS, canEditMos() (+25 more)

### Community 31 - "po/+page.svelte"
Cohesion: 0.07
Nodes (33): FINANCE_PO_STATUS_LABELS, PO_PAYMENT_METHOD_LABELS, PO_PAYMENT_TERM_STATUS_LABELS, addKpiRow(), buildFinancePoExcelReport(), buildPoSheet(), buildTermSheet(), FinancePoExcelReport (+25 more)

### Community 32 - "financePoService.ts"
Cohesion: 0.14
Nodes (22): compareFinancePoTermRows(), FinancePoKpiSummary, FinancePoStatus, FinancePoTermDisplayStatus, PoCashOutRowView, accessibleProjectWhere(), collectFinancePoDataset(), closedKeysFor() (+14 more)

### Community 33 - "Procurement Budget Schemas"
Cohesion: 0.09
Nodes (26): assertTermKindUniqueness(), BudgetItemCreateInput, budgetItemCreateSchema, BudgetItemUpdateInput, budgetItemUpdateSchema, deleteBudgetItemSchema, PaymentTermActionInput, paymentTermActionSchema (+18 more)

### Community 34 - "listProcurementMatrix"
Cohesion: 0.34
Nodes (14): listProjectActivity(), listContractBillings(), getProjectCashFlow(), listPeriodSnapshots(), readValidation(), listProcurementMatrix(), CashFlowAction, GET() (+6 more)

### Community 35 - "generate slide"
Cohesion: 0.13
Nodes (11): _e(), generate_chart_slide(), generate_cta_slide(), generate_deck(), generate_metrics_slide(), generate_problem_slide(), generate_solution_slide(), generate_testimonial_slide() (+3 more)

### Community 36 - "design tokens starter"
Cohesion: 0.09
Nodes (22): $type, $value, $type, $value, $type, $value, $type, $value (+14 more)

### Community 37 - "DesignSystemGenerator"
Cohesion: 0.09
Nodes (4): DesignSystemGenerator, _resolve_dial(), TestReasoningMatch, TestEndToEndCoherence

### Community 38 - "errorMessage"
Cohesion: 0.04
Nodes (72): API_REQUEST_TIMEOUT_MS, ApiClientError, ApiErrorBody, apiRequest(), errorMessage(), fallbackHttpCode(), fallbackHttpMessage(), fieldErrorMessage() (+64 more)

### Community 39 - "dto.ts"
Cohesion: 0.08
Nodes (27): ActivityLogDTO, AdminActivityLogDTO, ContractBillingDTO, CashFlowContractMonthDTO, CashFlowItemDTO, CashFlowItemPeriodDTO, CashFlowMonthDTO, PeriodSnapshotDTO (+19 more)

### Community 40 - "SvelteKit Layout Types"
Cohesion: 0.09
Nodes (21): EnsureDefined, ErrorProps, Expand, LayoutData, LayoutParams, LayoutParentData, LayoutProps, LayoutRouteId (+13 more)

### Community 41 - "docker compose"
Cohesion: 0.10
Nodes (20): container_name, driver, environment, healthcheck, image, ports, restart, volumes (+12 more)

### Community 43 - "roles.ts"
Cohesion: 0.04
Nodes (43): { tone = 'slate', dot = false, title, class: cls = '', children }, tones, { title, subtitle, actions, children, class: cls = '' }, BILLING_LABELS, config, { kind, value }, PO_LABELS, PROJECT_STATUS_CLASS (+35 more)

### Community 44 - "csv"
Cohesion: 0.07
Nodes (11): generate_css_for_background(), get_background_image(), get_curated_images(), get_overlay_css(), get_pexels_search_url(), load_backgrounds_config(), load_brand_colors(), main() (+3 more)

### Community 45 - "design tokens starter 2"
Cohesion: 0.11
Nodes (19): $type, $value, background, foreground, muted-foreground, primary, primary-hover, secondary (+11 more)

### Community 46 - "billing/+page.svelte"
Cohesion: 0.06
Nodes (31): accent, iconBox, { label, value, hint, tone = 'default', icon, children }, avgDso, billingOptions, billingRate, billings, billingSubmitOpen (+23 more)

### Community 48 - "Button.svelte"
Cohesion: 0.07
Nodes (26): blockingReasons, mapped, Props, sizes, { variant = 'primary', size = 'md', type = 'button', form, loading = false, disabled = false, onclick, children, class: cls = '', title, ariaLabel, ...rest }, variants, canvas, ChartSeries (+18 more)

### Community 49 - "token"
Cohesion: 0.12
Nodes (20): handle(), PUBLIC_PATHS, PUBLIC_PREFIXES, DEMO_ACCOUNTS, DemoAccount, findDemoAccountByRole(), resolveDemoPassword(), resolveSafeNextPath() (+12 more)

### Community 50 - "errors.ts"
Cohesion: 0.18
Nodes (16): logout(), AppErrorOptions, ErrorBody, ErrorCode, ErrorLogContext, isAppError(), logRouteError(), NormalizedError (+8 more)

### Community 51 - "design tokens starter 3"
Cohesion: 0.12
Nodes (16): $type, $value, $type, $value, $type, $value, $type, $value (+8 more)

### Community 52 - "paymentTermService.ts"
Cohesion: 0.14
Nodes (38): buildReconciledPaymentTerms(), canonicalTermLabel(), resolvePoCashOutView(), termKindFromLabel(), validateTermBalance(), aggregateBudgetVsPo(), authorizeProjectAccess(), decimalToMoneyString() (+30 more)

### Community 53 - "slides layout patterns"
Cohesion: 0.15
Nodes (15): Slides Create Task (invoke slides skill for persuasive HTML slides with design tokens, Chart.js and slide knowledge database), Slides Key Features (Chart.js bar/line/pie/doughnut/radar, design tokens, responsive desktop/mobile, AIDA/PAS/FAB, layout patterns), Slides Knowledge Base Mapping (slides-create, slides-layout-patterns, slides-html-template, slides-copywriting-formulas, slides-strategies with purposes), Slide Component Variants (card icon-left/accent-bar/metric/avatar/pricing; metric gradient-number/oversized/sparkline/funnel) and visual treatments, Layout CSS Structures (title slide flex centering, two-column split grid, 3-column feature grid, 4-column metrics dashboard, all responsive), Layout Decision Flow and layout search commands (incl. contextual --position/--total recommendation), Slide Layout Patterns, Layout Selection by Use Case (title, problem, solution, feature grid, metrics dashboard, comparison, timeline, team, testimonial, split, big-number hero, pricing, CTA) each with animation (+7 more)

### Community 55 - "extract colors"
Cohesion: 0.20
Nodes (11): calculateCompliance(), colorDistance(), displayPalette(), extractHexColors(), findNearestBrandColor(), fs, generateImageMagickCommand(), hexToRgb() (+3 more)

### Community 56 - "cip/core.py"
Cohesion: 0.12
Nodes (7): BM25, detect_domain(), get_cip_brief(), _load_csv(), search(), search_all(), _search_csv()

### Community 58 - "procurement/+page.svelte"
Cohesion: 0.07
Nodes (27): budgetDialogOpen, budgetEditId, canEditMos, canManage, canPay, { data }, divColor, divisionItems (+19 more)

### Community 59 - "liquidityEngine.ts"
Cohesion: 0.12
Nodes (16): vitest, aggregatePeriodAmounts(), calculateLiquidityMatrix(), CashOutReconciliationBatchResult, CashOutReconciliationInput, CashOutReconciliationResult, LiquidityInput, LiquidityMonthRow (+8 more)

### Community 60 - "bits-ui"
Cohesion: 0.10
Nodes (18): bits-ui, @lucide/svelte, { title, description, steps = [], tone = 'neutral', action }, {
		ref = $bindable(null),
		children,
		...restProps
	}, {
		ref = $bindable(null),
		class: className,
		portalProps,
		showCloseButton = true,
		children,
		...restProps
	}, {
		class: className,
		ref = $bindable(null),
		children,
		...restProps
	}, {
		open = $bindable(false),
		children,
		...restProps
	}, {
		class: className,
		ref = $bindable(null),
		...restProps
	} (+10 more)

### Community 61 - "project"
Cohesion: 0.12
Nodes (14): contractBaseSchema, ContractInput, contractInputSchema, contractUpsertSchema, ContractValidationValue, projectBaseSchema, ProjectCreateInput, projectCreateSchema (+6 more)

### Community 62 - "cn.ts"
Cohesion: 0.10
Nodes (15): cn(), { value = $bindable(''), name, id, disabled = false, required = false, error, onchange, children }, {
		class: className,
		children,
		...restProps
	}, {
		class: className,
		children,
		...restProps
	}, {
		class: className,
		ref = $bindable(null),
		value = $bindable(),
		...restProps
	}, {
		class: className,
		orientation = "horizontal",
		ref = $bindable(null),
		...restProps
	}, { class: className, children, ...restProps }, { class: className, ref = $bindable(null), children, ...restProps } (+7 more)

### Community 63 - "validate asset"
Cohesion: 0.25
Nodes (13): checkManifest(), formatBytes(), formatOutput(), fs, main(), parseFilename(), path, RULES (+5 more)

### Community 64 - "radius"
Cohesion: 0.19
Nodes (14): $type, $value, $type, $value, $type, $value, primitive, radius (+6 more)

### Community 66 - "common.ts"
Cohesion: 0.16
Nodes (12): zod@^4.6.7, zod, ACTIVITY_ACTIONS, ActivityLogQueryInput, activityLogQuerySchema, isoDateSchema, CONTRACT_TYPES, dayCountSchema (+4 more)

### Community 67 - "design tokens starter 5"
Cohesion: 0.15
Nodes (12): component, $type, $value, dark, semantic, $schema, $type, $value (+4 more)

### Community 69 - "Modal.svelte"
Cohesion: 0.08
Nodes (13): availableOptions, BillingPeriodOption, form, globalError, loading, {
    open = $bindable(false),
    projectId,
    projectCode,
    options,
    mainContractName = '',
    mainContractError = '',
    onClose,
    onSuccess,
  }, periodText(), selected (+5 more)

### Community 72 - "dependencies"
Cohesion: 0.11
Nodes (19): dependencies, bcryptjs@^3.0.3, bits-ui@^2.24.4, chart.js@^4.4.1, clsx@^2.1.1, date-fns@^4.4.0, decimal.js@^10.6.0, @fontsource-variable/plus-jakarta-sans@^6.0.1 (+11 more)

### Community 73 - "devDependencies"
Cohesion: 0.12
Nodes (18): devDependencies, esbuild@^0.28.2, svelte@^5.63.1, @sveltejs/adapter-node@^6.0.8, @sveltejs/kit@^3.7.0, @sveltejs/vite-plugin-svelte@^7.4.0, tailwindcss@^4.3.5, @tailwindcss/vite@^4.3.5 (+10 more)

### Community 74 - "package 3"
Cohesion: 0.15
Nodes (13): scripts, build, check, db:deploy, db:generate, db:migrate, db:seed, db:studio (+5 more)

### Community 75 - "tsconfig"
Cohesion: 0.15
Nodes (12): $app/tsconfig, compilerOptions, allowJs, checkJs, moduleResolution, noUncheckedIndexedAccess, paths, strict (+4 more)

### Community 76 - "po/+page.svelte"
Cohesion: 0.09
Nodes (18): action, available, giroDueDate, giroNumber, globalError, loading, method, notes (+10 more)

### Community 77 - "cip design"
Cohesion: 0.17
Nodes (12): BM25 Search Engine scripts/cip/core.py, CIP Brief via scripts/cip/search.py (--cip-brief, search deliverable/style/industry/mockup domains), CIP Design Reference (50+ deliverables, 20 styles, 20 industries), CIP Deliverable Categories (Core Identity, Stationery, Security/Access, Office, Apparel, Promotional, Vehicle, Digital, Product, Events), CIP Mockup Generation via scripts/cip/generate.py (Gemini Flash/Pro, --logo recommended image editing, --set full set), HTML Presentation Rendering via scripts/cip/render-html.py (hero, deliverable cards, base64 single-file, dark theme), CIP Base Prompt Structure (deliverable, brand, style, colors, typography, placement, materials, context, photorealistic 8k), CIP Mockup Prompt Engineering (+4 more)

### Community 78 - "test_text_layout_resilience.py"
Cohesion: 0.18
Nodes (3): read_rows(), TestTextLayoutDataContracts, TestTextLayoutRetrieval

### Community 79 - "embed tokens"
Cohesion: 0.17
Nodes (8): args, fs, minimal, MINIMAL_TOKENS, path, projectRoot, tokensPath, wrapStyle

### Community 80 - "validate tokens"
Cohesion: 0.24
Nodes (11): extensions, formatReport(), fs, getFiles(), main(), parseArgs(), path, patterns (+3 more)

### Community 81 - "card"
Cohesion: 0.20
Nodes (12): $type, $value, bg, bg, padding, shadow, card, bg (+4 more)

### Community 82 - "cashflow/+page.svelte"
Cohesion: 0.08
Nodes (23): canManageFinance, cashFlow, closedPeriods, contracts, { data }, effectiveRole, firstDeficit, hasDeficit (+15 more)

### Community 83 - "cip style guide"
Cohesion: 0.18
Nodes (11): CIP Design Style Guide, CIP Color Psychology Table (blue trust, green growth, gold luxury, red energy, black sophistication, white clean), Corporate Minimal Style (navy/white/blue, Inter/Helvetica, matte spot UV; finance/legal/consulting), Luxury Premium Style (black/gold/white, Playfair serif, gold foil/emboss; fashion/jewelry/hotels), Modern Tech Style (purple/cyan/green, geometric sans, gloss/metallic; tech/SaaS/AI), Warm Organic Style (brown/green/cream, kraft/recycled, uncoated; food/wellness/craft), Color Accessibility (WCAG AA 4.5:1 minimum contrast, avoid red-green-only indicators, grayscale test, colorblind users), Color Harmony Types (monochromatic, complementary, analogous, triadic) (+3 more)

### Community 84 - "icon design"
Cohesion: 0.18
Nodes (11): Design Routing Guide (when to use each design sub-skill), Multi-Skill Workflows (new project: brand to design-system to ui-styling; design-system migration; component creation), Routing by Task Type and by Question Type (e.g. pitch deck to slides, business-card mockups to cip-design, settings icon to icon-design), Skill Dependencies chain (brand colors/typography to design-system tokens/specs to ui-styling components to application code), Eight-Skill Overview (brand, design-system, ui-styling, logo-design, cip-design, slides, banner-design, icon-design), Gemini SVG Icon Generation via scripts/icon/generate.py (text-only SVG XML output, structured output, no image API), Twelve Icon Categories (navigation, action, communication, media, file, user, commerce, data, development, social, weather, map), Icon Design Reference (AI SVG icons, Gemini 3.1 Pro Preview, 15 styles, 12 categories) (+3 more)

### Community 85 - "inject brand context"
Cohesion: 0.31
Nodes (10): extractColorsFromTable(), extractCoreAttributes(), extractHexColors(), extractImageStyle(), extractTypography(), extractVoice(), fs, generatePromptAddition() (+2 more)

### Community 86 - "test_native_desktop_stack_freshness.py"
Cohesion: 0.11
Nodes (3): TestFixtureValidation, TestMetricMath, TestThresholdGate

### Community 87 - "PurchaseOrderDialog.svelte"
Cohesion: 0.08
Nodes (37): fieldErrorMap(), addTerm(), balance, Basis, basis, blocking, canEditMos, canManage (+29 more)

### Community 88 - "cip/generate.py"
Cohesion: 0.19
Nodes (7): build_cip_prompt(), check_logo_required(), generate_cip_set(), generate_with_nano_banana(), load_env(), load_logo_image(), main()

### Community 89 - "_check_provenance"
Cohesion: 0.12
Nodes (12): TestLandingAndStackContract, _check_file(), _check_provenance(), _check_stack_freshness_contract(), main(), _read_rows(), _valid_catalog_source_key(), _valid_confidence() (+4 more)

### Community 90 - "user"
Cohesion: 0.18
Nodes (10): isNonEmptyObject(), ChangePasswordInput, changePasswordSchema, optionalEmailSchema, passwordSchema, UserCreateInput, userCreateSchema, userNameSchema (+2 more)

### Community 91 - "logo design"
Cohesion: 0.20
Nodes (10): Available Logo Styles (general wordmark/lettermark/pictorial/abstract/mascot/emblem/combination; aesthetic, modern and clever incl. negative space and monoline), Logo Design Brief via scripts/logo/search.py (--design-brief; search styles, colors, industries), Logo Generation via scripts/logo/generate.py (Gemini Nano Banana, always white background output), Logo Industry Defaults (tech minimalist/abstract blues-purples, healthcare line art, finance corporate/emblem navy-gold, food vintage/mascot, fashion wordmark luxury), Logo Design Reference (55+ styles, 30 palettes, 25 industry guides, Gemini Nano Banana), Logo Core Prompt Structure (brand/industry, style keywords, colors, technical requirements), Industry-Specific Logo Prompts (tech startup, healthcare, restaurant/food, fashion, eco/sustainable) and technical scalability/versatility/quality requirements, Logo AI Prompt Engineering (+2 more)

### Community 92 - "sync brand to tokens"
Cohesion: 0.29
Nodes (8): adjustBrightness(), { execFileSync }, extractColorsFromMarkdown(), fs, generateColorScale(), main(), path, updateDesignTokens()

### Community 93 - "generate tokens"
Cohesion: 0.36
Nodes (9): flattenTokens(), fs, generateCSS(), generateTailwind(), main(), parseArgs(), path, resolveReference() (+1 more)

### Community 94 - "closing/+page.svelte"
Cohesion: 0.08
Nodes (23): activity, canReopen, canSnapshot, closedPeriods, createSnapshot(), { data }, effectiveRole, form (+15 more)

### Community 95 - "design tokens starter 8"
Cohesion: 0.20
Nodes (10): fast, normal, slow, $type, $value, $type, $value, duration (+2 more)

### Community 97 - "cashFlowService.ts"
Cohesion: 0.14
Nodes (24): formatIsoDate(), toCashInPeriodAmounts(), ValidationError, readJsonBody(), assertPeriodWithinProject(), CashFlowReconciliationDTO, computeProjectCashFlow(), getPeriodSnapshot() (+16 more)

### Community 98 - "slides copywriting formulas"
Cohesion: 0.22
Nodes (9): AIDA Formula (Attention-Interest-Desire-Action for CTAs and closing slides), Before-After-Bridge Formula (transformation/case-study slides) mapped slide-type to formula/emotion with headline patterns, Slides Copywriting Formulas (25 formulas for persuasive slide copy), FAB Formula (Features-Advantages-Benefits) plus Cost of Inaction urgency formula, PAS Formula (Problem-Agitate-Solution for problem/pain-point slides), AIDA Formula (slides reference copy), Copywriting Formulas (slides reference copy; 25 persuasive slide-copy formulas), FAB Formula (slides reference copy) (+1 more)

### Community 99 - "test_core_data_quality.py"
Cohesion: 0.19
Nodes (5): read_rows(), TestAccessibilityGuidance, TestChartsTypographyAndIcons, TestCurrentReactGuidance, TestSemanticColors

### Community 100 - "cashInCalculator.ts"
Cohesion: 0.14
Nodes (27): calculateContractCashIn(), ensureMonth(), calculateContractCashInRealization(), calculatePortfolioCashIn(), calculateProgressAmountMonths(), calculateProgressCashInAmount(), calculateProgressDeltas(), ContractCashInMonth (+19 more)

### Community 101 - "svelte"
Cohesion: 0.16
Nodes (8): svelte, {
		class: className,
		ref = $bindable(null),
		children,
		...restProps
	}, {
		class: className,
		ref = $bindable(null),
		children,
		...restProps
	}, {
		class: className,
		ref = $bindable(null),
		children,
		...restProps
	}, {
		class: className,
		ref = $bindable(null),
		children,
		...restProps
	}, {
		class: className,
		ref = $bindable(null),
		children,
		...restProps
	}, {
		class: className,
		ref = $bindable(null),
		children,
		...restProps
	}, {
		class: className,
		ref = $bindable(null),
		children,
		...restProps
	}

### Community 102 - "slides html template"
Cohesion: 0.25
Nodes (8): Slide Animation Classes (fadeUp, countUp, scaleIn, staggered delays) and background-image treatment, Slide Base Structure (16:9 letterboxed container desktop, responsive breakpoints 768/480px, active-slide opacity/visibility, progress bar and nav controls), Chart.js Integration (line/bar/doughnut/radar, responsive, styled ticks/grid), Slide CSS Variables Reference (--color-primary/background/secondary, --primitive-gradient-primary, --typography-font-heading/body), HTML Slide Template, Chart.js Integration (slides reference copy), Slide CSS Variables Reference (slides reference copy), HTML Slide Template (slides reference copy)

### Community 103 - "services/index.ts"
Cohesion: 0.13
Nodes (16): requireRole(), getPortfolioSummary(), listFinanceBillings(), listFinancePurchaseOrders(), listProjects(), load(), load(), GET() (+8 more)

### Community 104 - "render-html.py"
Cohesion: 0.23
Nodes (4): generate_html(), get_deliverable_info(), get_image_base64(), main()

### Community 105 - "read_rows"
Cohesion: 0.15
Nodes (8): apply_decision_rules(), _object_without_duplicates(), parse_decision_rules(), _validate_action(), read_rows(), TestGeneratedCatalogContract, TestReasoningContract, _check_reasoning_contract()

### Community 106 - "shadcn components"
Cohesion: 0.25
Nodes (8): Date Picker (Popover + Calendar), Form & Input Components (Button, Input, Select, Checkbox, Switch...), Form with React Hook Form + Zod, Layout & Navigation Components (Card, Tabs, Accordion, Navigation Menu), Overlays & Dialogs (Dialog, Drawer, Popover, Toast, Command, Alert Dialog), shadcn/ui Component Reference, AppShell & Required UI Components (Button, Input, Modal, Toast, DataTable...), Svelte 5 Runes Coding Rules ($state/$derived/$props, snippets, no export let/$:/on:click)

### Community 111 - "cip deliverable guide"
Cohesion: 0.29
Nodes (7): CIP Deliverable Guide, Digital Assets (social profile/cover templates, 600px email signature), Logo Variations (horizontal/vertical/stacked, icon-only, monochrome), Primary Logo (vector, clear space, favicon-to-billboard scalable), Office Environment (reception signage, wayfinding with ADA compliance, wall graphics), Stationery Set (business card 3.5x2in premium finishes, letterhead, envelope), Vehicle Branding (door panels, partial/full wraps, fleet consistency)

### Community 112 - "slides strategies"
Cohesion: 0.29
Nodes (7): Duarte Sparkline Pattern (alternate What Is current pain with What Could Be better future to transform perspective), Matching Strategy to Context (raising money, selling product, internal update, public speaking, proving value, lead generation) via goal/emotion-arc search, Slide Strategies, Strategy Selection Table (YC Seed, Guy Kawasaki, Series A, Product Demo, Sales Pitch, Duarte Sparkline, PSB, QBR, All-Hands, Conference, Workshop, Case Study, Competitive, Board, Webinar by slides/goal/audience), Common Structures: YC Seed Deck (10 slides), Sales Pitch (9), Product Demo (6), each with an emotion arc, Duarte Sparkline Pattern (slides reference copy), Slide Strategies (slides reference copy)

### Community 113 - "social photos design"
Cohesion: 0.29
Nodes (7): Social Art Direction Styles reused from Banner (minimalist, bold typography, gradient mesh, photo-based, geometric, glassmorphism, flat illustration, duotone, collage, 3D/isometric) with platform-specific tips, Screenshot Export Options (A Chrome Headless CLI recommended zero-dependency, B chrome-devtools skill, C Playwright, D Puppeteer with deviceScaleFactor 2 retina), Social Photos 8-Step Workflow (project tasks, analyze requirements defaulting IG Post+Story and 3 variations, generate ideas, design HTML exactly sized/self-contained/high-contrast/safe-zone 80%, export, verify, report, organize), Social Platform Sizes Table (Instagram 1080x1080 and 1080x1920, Facebook, X, LinkedIn, Pinterest, YouTube thumbnail, TikTok, Threads), Social Photos Design Guide (HTML design to screenshot export for social platforms), Social Typography Hierarchy at 1080px (headline 48px bold, subhead 32, body 24, caption 18, CTA 28), WCAG AA 4.5:1, and out-of-scope items (video, animation, CMYK print, posting, AI image generation), Verify and Fix QA loop (fonts loaded, brand colors, thumbnail readability, overflow/clipping, safe zones, WCAG AA contrast; fix HTML and re-export until pass) and summary report template

### Community 114 - "SKILL"
Cohesion: 0.29
Nodes (7): Accessibility Patterns (Radix ARIA, keyboard navigation, screen-reader support and announcements, focus management, form validation accessibility), Visual Design Layer Canvas (museum-quality compositions, philosophy-driven, minimal text maximum visual impact), Component Layer shadcn/ui (pre-built accessible Radix primitives, copy-paste codebase-owned components, TypeScript-first, CLI install), Styling Layer Tailwind CSS (utility-first, build-time zero runtime, consistent tokens, dead-code elimination, responsive utilities, @theme customization), Theme and Dark Mode Customization (CSS variables, dark-mode setup, palettes, component variants, toggle) and responsive mobile-first breakpoints sm-md-lg-xl-2xl, UI Styling Skill (shadcn/ui on Radix UI + Tailwind CSS + canvas-based visual designs), UI Styling Utility Scripts (scripts/shadcn_add.py component installation, scripts/tailwind_config_gen.py config generation) and best practices (composition, utility-first, accessibility-first, tokens, automatic purging)

### Community 115 - "tagihan/+page.svelte"
Cohesion: 0.07
Nodes (31): { month = $bindable<number | ''>(''), year = $bindable<number | ''>(''), monthLabel, yearLabel, monthId, yearId, allowEmpty = false, disabled = false, years }, yearOptions, currencyExactFormatter, currencyFormatter, decimalFormatter, formatCurrencyExact(), formatDate(), formatDateTime() (+23 more)

### Community 117 - "UI/UX Specification — F2M Schedule MOS & Cash Flow"
Cohesion: 0.15
Nodes (12): 10. Copywriting & Bahasa, 11. Responsif & Perilaku Khusus, 12.2 Manual checklist per halaman, 12.3 Cek dengan skill `ui-ux-pro-max`, 12. Testing & Verifikasi QA, 13. Prompt Siap Pakai untuk AI Agent di Project Lain, 14. Referensi Cepat Route & File, 15. Changelog (+4 more)

### Community 118 - "button"
Cohesion: 0.20
Nodes (10): fg, font-size, hover-bg, button, $type, $value, $type, $value (+2 more)

### Community 119 - "RENCANA REWRITE SVELTEKIT"
Cohesion: 0.29
Nodes (6): Porting Notes (pure engine copied; API 1:1; HMAC cookie auth rewritten), API Route Mapping 1:1 (old route.ts -> +server.ts, same paths/methods), Cash In & Balance Formulas (delta progress, DP/retention, plan vs realization), HMAC-SHA256 Session Auth (f2m_session cookie, hooks.server.ts guard, bcryptjs), Layered Architecture (routes -> server services -> pure engine / Postgres), RBAC Matrix (6 roles) & ProjectMember checks enforced server-side

### Community 120 - "logo style guide"
Cohesion: 0.33
Nodes (6): Aesthetic Logo Styles (minimalist, vintage/retro, luxury/premium, geometric, organic/natural, gradient/modern) and style selection matrix by brand type, Seven Core Logo Types (wordmark, lettermark, pictorial mark, abstract mark, mascot, emblem, combination mark), Logo Style Guide, Pictorial Mark/Brand Mark (standalone symbol; Apple, Twitter, Target; requires brand equity to work alone; emblem may have scalability challenges), Logo Scalability Checklist (recognizable at 16x16 favicon, clear at business-card size, works in single color and black/white), Wordmark/Logotype (text-only custom typography; Google, Coca-Cola, FedEx; needs memorable pronounceable name)

### Community 121 - "LICENSE"
Cohesion: 0.33
Nodes (6): Apache License Version 2.0 (January 2004), Apache Grant of Copyright License (perpetual worldwide royalty-free rights to reproduce, derivative works, distribute in Source or Object form), Apache Grant of Patent License with litigation termination clause, Apache Redistribution Conditions (include license copy, mark modified files, retain notices, NOTICE file handling; contributions submitted under this License unless stated otherwise), Apache Trademark Exclusion (no grant of Licensor trade names/trademarks except describing origin/reproduction of NOTICE), Apache Disclaimer of Warranty (AS IS, no title/non-infringement/merchantability/fitness warranties), Limitation of Liability, and How to Apply appendix

### Community 122 - "canvas design system"
Cohesion: 0.33
Nodes (4): Canvas Design System, Chromatic Language movement, Concrete Poetry movement, Visual Expression (Phase 2)

### Community 124 - "logo/core.py"
Cohesion: 0.19
Nodes (5): detect_domain(), _load_csv(), search(), search_all(), _search_csv()

### Community 125 - "6. Halaman & Spesifikasi Detail"
Cohesion: 0.17
Nodes (12): 6.1 `/login` — Halaman Masuk, 6.2 `/` — Portfolio Eksekutif (Dashboard), 6.3 `/daftar-proyek` — Daftar Proyek, 6.4.4 Tab 1 — Master Kontrak & Lead-Time, 6.4.5 Tab 2 — Schedule MOS & Pengadaan, 6.4.6 Tab 3 — Matriks Cash Flow & Progres, 6.4.8 Tab 5 — Penagihan & Cash In, 6.5 `/finance/po` — Semua PO (Lintas Proyek) (+4 more)

### Community 126 - "RENCANA REWRITE SVELTEKIT 2"
Cohesion: 0.33
Nodes (5): Local Development Workflow (npm install, prisma generate/migrate/seed, dev/check/test/build), F2M Schedule MOS & Cash Flow — SvelteKit README, Phased Work Plan Fase 0-9 (scaffold -> engine -> DB -> server -> routes -> UI -> pages -> cron/export -> Docker -> verify), RENCANA REWRITE: F2M Schedule MOS & Cash Flow to SvelteKit, Target Stack (SvelteKit 3 + Svelte 5, Node 22, Tailwind 4, PostgreSQL 16 + Prisma 6.19.3, zod 4)

### Community 127 - "search"
Cohesion: 0.20
Nodes (8): _contains_phrase(), detect_domain(), _exact_match_diagnostic(), _normalize(), _rewrite_query_for_domain(), search(), _style_identity(), _style_search_destination()

### Community 128 - "7. Katalog Dialog & Alur Form"
Cohesion: 0.17
Nodes (12): 7.10 Password Sementara (TemporaryPasswordDialog), 7.11 Ganti Password (ChangePasswordButton/Dialog), 7.1 Tambah Proyek Baru (NewProjectDialog), 7.2 Tambah / Ubah Item Anggaran (BudgetItemDialog), 7.3 Tambah / Ubah PO + Termin (PurchaseOrderDialog), 7.4 Tambah / Ubah Kontrak (ContractDialog), 7.5 Tambah Anggota Proyek (MemberDialog), 7.6 Ajukan Tagihan (BillingSubmitDialog) (+4 more)

### Community 129 - "money.ts"
Cohesion: 0.70
Nodes (4): isNegativeMoney(), moneySub(), moneySum(), toDecimal()

### Community 130 - "xl"
Cohesion: 0.67
Nodes (4): xl, xl, $type, $value

### Community 131 - "po/export/+server.ts"
Cohesion: 0.22
Nodes (6): buildProjectExcelReport(), GET(), QUERY_KEYS, GET(), QUERY_KEYS, GET()

### Community 132 - "button.svelte"
Cohesion: 0.15
Nodes (11): tailwind-variants, AlertVariant, alertVariants, {
		class: className,
		variant = "default",
		children,
		...restProps
	}, BadgeVariant, badgeVariants, {
		class: className,
		variant = "default",
		children,
		...restProps
	}, ButtonSize (+3 more)

### Community 133 - "sheet-content.svelte"
Cohesion: 0.14
Nodes (8): {
		ref = $bindable(null),
		class: className,
		side = "right",
		portalProps,
		showCloseButton = true,
		children,
		...restProps
	}, SheetSide, sheetVariants, {
		class: className,
		ref = $bindable(null),
		children,
		...restProps
	}, { class: className, children, ...restProps }, { class: className, children, ...restProps }, { class: className, ...restProps }, {
		class: className,
		ref = $bindable(null),
		children,
		...restProps
	}

### Community 134 - "aliases"
Cohesion: 0.14
Nodes (13): aliases, components, hooks, lib, ui, utils, registry, $schema (+5 more)

### Community 135 - "Period"
Cohesion: 0.11
Nodes (23): decimal.js, BillingMatrixContractMonthInput, BillingMatrixPeriodValue, CashFlowChartSeriesPoint, CashFlowSeriesAmountRow, PoCashOutAggregate, Period, AggregatedPeriod (+15 more)

### Community 136 - "env stub"
Cohesion: 0.40
Nodes (4): AUTH_SECRET, AUTH_SESSION_TTL_HOURS, CRON_SECRET, DATABASE_URL

### Community 137 - "none"
Cohesion: 0.67
Nodes (4): $type, $value, none, none

### Community 138 - "input"
Cohesion: 0.29
Nodes (8): padding-x, input, $type, $value, focus-ring, padding-x, $type, $value

### Community 139 - "package.json"
Cohesion: 0.13
Nodes (14): exceljs@^4.4.0, @fontsource-variable/jetbrains-mono@^6.0.1, tw-animate-css@^1.5.0, svelte-check@^4.8.2, name, prisma, seed, private (+6 more)

### Community 140 - "tailwind utilities"
Cohesion: 0.50
Nodes (4): Arbitrary Values (square-bracket syntax), Layout & Spacing Utilities (display, flex, grid, padding/margin scale), Tailwind CSS Utility Reference, Typography, Color, Border, Shadow & Sizing Utilities

### Community 142 - "6.4 `/projects/[id]` — Workspace Proyek"
Cohesion: 0.50
Nodes (4): 6.4.1 Header Workspace, 6.4.2 Ringkasan Arah Proyek (ProjectDirectionSummary), 6.4.3 Tab Workspace, 6.4 `/projects/[id]` — Workspace Proyek

### Community 143 - "3. Design System"
Cohesion: 0.33
Nodes (6): 3.1 Token Warna, 3.2 Tipografi, 3.3 Spacing, Radius, Shadow, Border, 3.4 Breakpoint & Perilaku Responsif, 3.5 Motion, 3. Design System

### Community 145 - "$type"
Cohesion: 0.60
Nodes (5): $type, $value, border, border, border

### Community 146 - "radius"
Cohesion: 0.60
Nodes (5): radius, radius, radius, $type, $value

### Community 147 - "lg"
Cohesion: 0.60
Nodes (5): lg, $type, $value, lg, lg

### Community 148 - "finance.ts"
Cohesion: 0.20
Nodes (9): isoDateString, FINANCE_BILLING_FILTER_STATUSES, FINANCE_PO_FILTER_STATUSES, FINANCE_PO_METHOD_FILTERS, FINANCE_PO_VIEWS, FinanceBillingQueryInput, financeBillingQuerySchema, FinancePoQueryInput (+1 more)

### Community 149 - "sm"
Cohesion: 0.60
Nodes (5): sm, sm, sm, $type, $value

### Community 150 - "financeBillingExcelExporter.ts"
Cohesion: 0.23
Nodes (12): FINANCE_BILLING_STATUS_LABELS, addKpiRow(), BILLING_COLUMNS, buildBillingSheet(), buildFinanceBillingExcelReport(), buildProjectSheet(), FinanceBillingExcelReport, PROJECT_COLUMNS (+4 more)

### Community 151 - "padding-y"
Cohesion: 0.67
Nodes (4): padding-y, padding-y, $type, $value

### Community 152 - "16"
Cohesion: 0.67
Nodes (3): $type, $value, 16

### Community 153 - "design tokens starter 25"
Cohesion: 0.67
Nodes (3): ring, $type, $value

### Community 154 - "1"
Cohesion: 0.67
Nodes (3): $type, $value, 1

### Community 155 - "RENCANA REWRITE SVELTEKIT 3"
Cohesion: 0.67
Nodes (3): Cash Out Single Source (PoPaymentTerm: SUM(amount)=poValue, GIRO transitions, effective dates), Notification & Cron Reminder Rules (14-day terms, H+2 billing, idempotent), Period Snapshot / Close Lock (immutable payload, 409 when locked)

### Community 156 - "RENCANA REWRITE SVELTEKIT 4"
Cohesion: 0.67
Nodes (3): Database Schema Source of Truth (copy prisma schema/migrations/seed verbatim; 9 enums, 16 models), Migration Scenarios A/B/C (fresh, existing-data resolve, data move) & Rollback, Prisma Client Singleton (src/lib/server/db.ts via $env/dynamic/private)

### Community 157 - "5. App Shell & Navigasi"
Cohesion: 0.40
Nodes (5): 5.1 Layout, 5.2 AppHeader, 5.3 Sidebar, 5.4 NotificationBell, 5. App Shell & Navigasi

### Community 158 - "1. Konteks Produk"
Cohesion: 0.67
Nodes (3): 1.1 Persona & Role Global, 1.2 Matriks Wewenang UI, 1. Konteks Produk

### Community 167 - "4. Komponen UI (Spesifikasi)"
Cohesion: 0.15
Nodes (13): 4.10 Tabel & Matriks, 4.11 Grafik (Recharts), 4.12 Pola Loading & Refresh, 4.1 Button, 4.2 Badge & Status Badge, 4.3 Card, 4.4 KpiCard, 4.5 Alert, EmptyState, HelperBanner (+5 more)

### Community 200 - "ProgressBar.svelte"
Cohesion: 0.50
Nodes (3): clamped, colors, { value, label, tone = 'default' }

### Community 201 - "0. Cara Memakai Dokumen Ini (untuk AI Agent)"
Cohesion: 0.50
Nodes (4): 0.1 Urutan kerja wajib, 0.2 Prinsip adaptasi ke project lain, 0.3 Definition of Done UI (ringkas), 0. Cara Memakai Dokumen Ini (untuk AI Agent)

### Community 202 - "activityService.ts"
Cohesion: 0.24
Nodes (8): ActivityDateRange, buildActivityDateRange(), AdminActivityLogFilterOptions, AdminActivityLogPageDTO, collectProjectEntityIds(), listActivityLogs(), readValueProjectId(), GET()

### Community 203 - "3"
Cohesion: 0.67
Nodes (3): $type, $value, 3

### Community 204 - "8"
Cohesion: 0.67
Nodes (3): $type, $value, 8

### Community 205 - "destructive"
Cohesion: 0.67
Nodes (3): destructive, $type, $value

### Community 206 - "destructive-foreground"
Cohesion: 0.67
Nodes (3): destructive-foreground, $type, $value

### Community 207 - "test_core.py"
Cohesion: 0.08
Nodes (6): format_markdown(), generate_design_system(), TestBm25CoreBehavior, TestDiagnosticsContracts, TestPersistence, TestTokenizer

### Community 208 - "muted"
Cohesion: 0.67
Nodes (3): muted, $type, $value

### Community 209 - "primary-foreground"
Cohesion: 0.67
Nodes (3): primary-foreground, $type, $value

### Community 210 - "dropdown-menu-content.svelte"
Cohesion: 0.15
Nodes (6): { title, description, action }, {
		class: className,
		sideOffset = 4,
		side = "bottom",
		align = "start",
		portalProps,
		children,
		...restProps
	}, {
		class: className,
		ref = $bindable(null),
		children,
		...restProps
	}, {
		class: className,
		ref = $bindable(null),
		children,
		...restProps
	}, {
		class: className,
		ref = $bindable(null),
		children,
		...restProps
	}, { children }

### Community 211 - "tabs-content.svelte"
Cohesion: 0.29
Nodes (3): {
		class: className,
		ref = $bindable(null),
		children,
		...restProps
	}, {
		class: className,
		ref = $bindable(null),
		children,
		...restProps
	}, {
		class: className,
		ref = $bindable(null),
		children,
		...restProps
	}

### Community 212 - "svelte-sonner"
Cohesion: 0.40
Nodes (3): svelte-sonner@^1.2.3, svelte-sonner, { ...restProps }

### Community 213 - "secondary-foreground"
Cohesion: 0.67
Nodes (3): secondary-foreground, $type, $value

### Community 214 - "billing.ts"
Cohesion: 0.17
Nodes (11): BILLING_METHODS, CONTRACT_BILLING_STATUSES, ContractBillingActionInput, contractBillingActionSchema, CreateContractBillingInput, createContractBillingSchema, DeleteContractBillingInput, deleteContractBillingSchema (+3 more)

### Community 215 - "cashflow.ts"
Cohesion: 0.17
Nodes (11): CreateSnapshotInput, createSnapshotSchema, ProgressPlanEntryInput, progressPlanEntrySchema, ReopenPeriodInput, reopenPeriodSchema, SaveProgressPlansInput, saveProgressPlansSchema (+3 more)

### Community 217 - "_get_bm25"
Cohesion: 0.22
Nodes (4): _exact_row_identity(), _get_bm25(), _row_identities(), _suggest_identities()

### Community 219 - "_domain_keywords"
Cohesion: 0.29
Nodes (5): _domain_keywords(), _file_signature(), _load_csv(), _load_csv_snapshot(), _load_product_keywords()

### Community 220 - "billingPeriods.ts"
Cohesion: 0.32
Nodes (6): BillingRowLike, buildBillingPeriodOptions(), pct(), RealizationRowLike, toDecimal(), ZERO

### Community 222 - "serializers.ts"
Cohesion: 0.83
Nodes (3): asJsonValue(), isDecimalValue(), serializeRecord()

## Knowledge Gaps
- **164 isolated node(s):** `$app/tsconfig`, `Accessibility Patterns (Radix ARIA, keyboard navigation, screen-reader support and announcements, focus management, form validation accessibility)`, `Visual Design Layer Canvas (museum-quality compositions, philosophy-driven, minimal text maximum visual impact)`, `Component Layer shadcn/ui (pre-built accessible Radix primitives, copy-paste codebase-owned components, TypeScript-first, CLI install)`, `Styling Layer Tailwind CSS (utility-first, build-time zero runtime, consistent tokens, dead-code elimination, responsive utilities, @theme customization)` (+159 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 1476 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **63 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `decimal.js` connect `Period` to `seed.js`, `Billing Reminder Service`, `billingService.ts`, `financeBillingService.ts`, `Finance PO Rows`, `Project Excel Exporter`, `Billing KPI Contracts`, `Billing Totals & Terms`, `NumericInput`, `seed.ts`, `Cash Flow Chart Series`, `paymentTermService.ts`, `liquidityEngine.ts`, `project`, `common.ts`, `dependencies`, `PurchaseOrderDialog.svelte`, `cashFlowService.ts`, `cashInCalculator.ts`, `money.ts`, `package.json`, `cashflow.ts`, `billingPeriods.ts`, `serializers.ts`?**
  _High betweenness centrality (0.042) - this node is a cross-community bridge._
- **What connects `$app/tsconfig`, `Accessibility Patterns (Radix ARIA, keyboard navigation, screen-reader support and announcements, focus management, form validation accessibility)`, `Visual Design Layer Canvas (museum-quality compositions, philosophy-driven, minimal text maximum visual impact)` to the rest of the system?**
  _164 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `validate_data.py` be split into smaller, more focused modules?**
  _Cohesion score 0.12091038406827881 - nodes in this community are weakly interconnected._
- **Why does `date-fns` connect `Billing KPI Contracts` to `seed.js`, `Billing Reminder Service`, `billingService.ts`, `financeBillingService.ts`, `Finance PO Rows`, `Project Excel Exporter`, `seed.ts`, `po/+page.svelte`, `common.ts`, `dependencies`, `cashFlowService.ts`, `cashInCalculator.ts`, `tagihan/+page.svelte`, `package.json`, `financeBillingExcelExporter.ts`, `activityService.ts`?**
  _High betweenness centrality (0.024) - this node is a cross-community bridge._
- **Should `.__init__` be split into smaller, more focused modules?**
  _Cohesion score 0.053555750658472345 - nodes in this community are weakly interconnected._
- **Why does `@prisma/client` connect `Auth Access Control` to `seed.js`, `Billing Reminder Service`, `billingService.ts`, `projectService.ts`, `financeBillingService.ts`, `authenticate.ts`, `seed.ts`, `financePoService.ts`, `errors.ts`, `paymentTermService.ts`, `dependencies`, `package.json`, `activityService.ts`, `serializers.ts`?**
  _High betweenness centrality (0.018) - this node is a cross-community bridge._
- **Should `scripts/core.py` be split into smaller, more focused modules?**
  _Cohesion score 0.14761904761904762 - nodes in this community are weakly interconnected._