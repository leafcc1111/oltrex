# Postponed Direct-Contact Feature (Non-Active Archive)

This directory archives design notes and UI reference snippets for direct Homeowner <-> Contractor contact so they remain isolated from the active OLTREX application.

## Status
- **Inactive / Postponed:** No active component, service, route, or migration imports or executes anything from this folder.
- **Security Review Required Before Re-Enabling:** Previous prototype RPC designs (`get_authorized_contractor_contact`, `get_authorized_project_owner_contact`) and opt-in column additions (`allow_direct_contact`, `allow_contractor_contact`) are **not approved for production** without an independent security & authorization review covering:
  - Per-relationship vs global opt-in consent scoping
  - Rate limiting / anti-scraping protection on contact retrieval
  - Explicit revocation and audit logging
  - Zero exposure of `auth.users` or private PII through public views

## Archived UI Behaviour Reference
1. **Homeowner (`PublicContractorModal` & `QuotationComparisonView`):**
   - Future action button: `Contact Contractor` opening an inline authorized contact panel (`tel:` / `mailto:`) when consent is explicitly granted, or falling back to `Request Quotation`.
2. **Contractor (`ContractorDashboard` Project Details Modal):**
   - Future action button: `Contact Owner` opening an inline authorized contact panel when the homeowner explicitly opts in for that project, or falling back to `Give Quotation`.
3. **Consent Controls (Default OFF):**
   - Contractor profile setting: opt-in checkbox for sharing business phone/email with authenticated homeowners.
   - Homeowner project setting: per-project opt-in checkbox for sharing owner contact details with verified contractors.
