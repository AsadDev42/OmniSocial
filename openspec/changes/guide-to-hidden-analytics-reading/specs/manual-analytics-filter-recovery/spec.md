## ADDED Requirements

### Requirement: A saved manual reading has a route back into view
If manual Analytics entry succeeds while the reading remains outside the current date range, the receipt SHALL offer an accessible shortcut to the existing report date controls. Activating it SHALL NOT alter the report selection, write another record or export a file. An included record keeps its normal save receipt.

#### Scenario: First reading is older than the active period
- **WHEN** the person saves a manual reading outside the selected dates
- **THEN** they can focus the existing date controls using the success receipt
- **AND** after explicitly choosing an inclusive range, the reading can be viewed and exported with its saved date and values
