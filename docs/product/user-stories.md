# TraceDesk – User Stories and Acceptance Criteria

## US-01 – Upload Customer Data

**Priority** High
**Status** Implemented
**Related Requirement** FR-01

As a CRM Administrator, I want to upload a CSV file
so that I can validate customer records before importing them.

### Acceptance Criteria

- Accept valid UTF-8 CSV files up to 1 MiB.
- Reject unsupported file formats.
- Validate the required column headers.
- Display meaningful error messages for invalid files.

## US-02 – Detect Duplicate Customer IDs

**Priority** High
**Status** Implemented
**Related Requirement** FR-02

As a Data Analyst, I want to identify duplicate customer
IDs so that I can prevent conflicting customer records.

### Acceptance Criteria

- Detect duplicate customer IDs within the uploaded file.
- Perform case-insensitive ID comparisons.
- Display all affected CSV line numbers.
- Place every affected record on hold.

## US-03 – Identify Missing Information

**Priority** High
**Status** Implemented
**Related Requirements** FR-03, FR-04

As a CRM Administrator, I want to identify incomplete
records so that I can correct missing information.

### Acceptance Criteria

- Detect missing customer IDs.
- Detect missing email addresses.
- Identify affected line numbers.
- Count each affected record only once in the held total.

## US-04 – Validate Team Assignments

**Priority** High
**Status** Implemented
**Related Requirement** FR-05

As a Sales Operations Manager, I want to identify invalid
team assignments so that customer records are assigned
to recognised teams.

### Acceptance Criteria

- Validate team names against the predefined directory.
- Accept North, South, East and West.
- Flag missing and unrecognised team names.
- Display the affected records.

## US-05 – View Validation Results

**Priority** High
**Status** Implemented
**Related Requirement** FR-06

As a Data Analyst, I want to view validation results
through a dashboard so that I can understand data quality.

### Acceptance Criteria

- Display the total number of records.
- Display ready and held record counts.
- Display the percentage of ready records on the live dashboard.
- Ensure ready and held counts equal the total record count.

## US-06 – Receive Corrective Recommendations

**Priority** High
**Status** Implemented
**Related Requirement** FR-07

As a CRM Administrator, I want to receive corrective
recommendations so that I can resolve validation issues.

### Acceptance Criteria

- Explain each supported validation failure.
- Provide a suggested corrective action.
- Display relevant evidence.
- Preserve the original customer data.

## US-07 – Export Review Notes

**Priority** Medium
**Status** Implemented
**Related Requirement** FR-08

As a Data Quality Specialist, I want to export review
notes so that I can communicate issues to my team.

### Acceptance Criteria

- Allow users to download review notes.
- Include the selected issue and affected line numbers.
- Include the recommended corrective action.
- Generate a readable text file.

## US-08 – Access Validation Through an API

**Priority** High
**Status** Implemented
**Related Requirement** FR-09

As a Software Developer, I want to access validation
through a REST API so that I can integrate TraceDesk
with other applications.

### Acceptance Criteria

- Provide a health-check endpoint.
- Accept CSV uploads through a POST endpoint.
- Return structured JSON responses.
- Return appropriate HTTP errors for invalid requests.

## US-09 – Monitor Data Quality KPIs

**Priority** High
**Status** Implemented
**Related Requirement** FR-10

As a Business Operations Manager, I want to monitor
data quality KPIs so that I can make informed decisions.

### Acceptance Criteria

- Display data readiness and error rates.
- Display the duplicate record rate.
- Display validation processing time.
- Recalculate metrics after each successful upload.

## US-10 – Prioritise Corrective Actions

**Priority** High
**Status** Implemented
**Related Requirement** FR-11

As a Data Quality Specialist, I want to prioritise
validation issues so that I can address the most
impactful problems first.

### Acceptance Criteria

- Calculate the number of records each fix could release.
- Account for records with multiple validation failures.
- Display projected readiness separately from actual results.
- Allow users to compare different combinations of fixes.

## US-11 – AI-Assisted Error Explanation

**Priority** Medium
**Status** Local prototype, initial evaluation available
**Related Requirement** FR-12

As a CRM Administrator, I want AI-assisted explanations
so that I can understand validation issues using
natural language.

### Acceptance Criteria

- Support natural-language questions about validation results.
- Ground numerical answers in verified validation data.
- Indicate when a question cannot be answered reliably.
- Prevent AI-generated actions from modifying customer data.

## US-12 – Evaluate AI Reliability

**Priority** High
**Status** Initial evaluation implemented and reviewed on the dashboard
**Related Requirement** FR-13

As a Product Manager, I want to evaluate AI-generated
recommendations so that I can assess their reliability.

### Acceptance Criteria

- Compare outputs against manually verified examples.
- Record correct and incorrect recommendations.
- Track unanswered requests separately.
- Calculate and display evaluation metrics.
- Document known limitations.

## US-13 – Automate Validation Workflows

**Priority** Medium
**Status** Planned
**Related Requirement** FR-14

As an Operations Analyst, I want to automate CSV validation
so that repetitive manual tasks can be reduced.

### Acceptance Criteria

- Trigger validation through an automation workflow.
- Send the CSV file to the validation API.
- Process the returned JSON response.
- Generate a validation summary.
- Handle unsuccessful API requests.
