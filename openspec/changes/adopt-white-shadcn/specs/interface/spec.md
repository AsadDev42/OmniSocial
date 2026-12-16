## ADDED Requirements
### Requirement: Shared white interface
The application and public pages SHALL use local shadcn/ui styles and a white default.
#### Scenario: First visit after upgrade
- **WHEN** a visitor opens the site with a dark OS or legacy dark preference
- **THEN** the page starts white and an explicit new choice persists across the planner and website
#### Scenario: Use the local planner
- **WHEN** a visitor chooses the local planner and navigates to Calendar
- **THEN** the existing Calendar layout, actions and approved marks remain available offline

### Requirement: Estimate OmniSocial plan prices
Pricing SHALL present the current free planner and estimates for Essentials and Team based on Buffer's published channel tiers, with OmniSocial features only.
#### Scenario: Annual estimate
- **WHEN** a visitor selects yearly billing and eleven channels
- **THEN** the annual totals are USD 640 and USD 1240, with the payment availability clearly disclosed and no charge or account change
