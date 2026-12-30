# TraceDesk – Feature Prioritisation

## 1. Objective

Prioritise product features according to business value,
user needs, technical dependencies and development effort.

## 2. Prioritisation Framework

TraceDesk uses the MoSCoW prioritisation framework to
define the scope of its next release.

The next release focuses on data quality measurement
and corrective action planning.

## 3. Prioritisation Criteria

- Business value
- User impact
- Technical feasibility
- Development effort
- Risk reduction
- Feature dependencies
- Data accuracy and reliability

## 4. Must Have

Essential capabilities that must remain functional
or be completed before the next release.

| Story ID | Feature | Status |
|---|---|---|
| US-01 | CSV File Upload | Implemented |
| US-02 | Duplicate ID Detection | Implemented |
| US-03 | Missing Information Detection | Implemented |
| US-04 | Team Assignment Validation | Implemented |
| US-05 | Validation Dashboard | Implemented |
| US-06 | Corrective Recommendations | Implemented |
| US-08 | REST API | Implemented |
| US-09 | Advanced Data Quality KPIs | Implemented |

### Business Justification

These features establish the core validation workflow
and provide measurable information about data quality.

## 5. Should Have

Important capabilities that improve operational efficiency.

| Story ID | Feature | Status |
|---|---|---|
| US-07 | Export Review Notes | Implemented |
| US-10 | Corrective Action Prioritisation | Implemented |

### Business Justification

These capabilities help users communicate validation
issues and determine which corrections to address first.

Existing export functionality will be maintained.

## 6. Could Have

Additional capabilities that improve workflow automation
if development capacity permits.

| Story ID | Feature | Status |
|---|---|---|
| US-13 | Automated Validation Workflows | Planned |

### Business Justification

Automation could reduce repetitive manual tasks.
The existing REST API provides a foundation for integration.

## 7. Won't Have in This Release

Features intentionally deferred to future releases.

| Story ID | Feature | Reason |
|---|---|---|
| US-11 | AI-Assisted Explanations | Requires AI implementation |
| US-12 | AI Reliability Evaluation | Depends on AI functionality |

Additional exclusions include:

- Direct production CRM integration
- Automatic customer record deletion
- Unsupervised data correction
- Enterprise-scale deployment

AI reliability evaluation will become mandatory before
releasing AI-generated recommendations to users.

## 8. Feature Dependencies

| Feature | Dependency |
|---|---|
| Advanced KPI Dashboard | Validation Engine |
| Corrective Action Prioritisation | Record-Level Validation Results |
| AI-Assisted Explanations | Structured Validation Data |
| AI Reliability Evaluation | AI Outputs and Verified Test Data |
| Workflow Automation | REST API |

## 9. Development Decision

The immediate development priority is to establish
measurable data quality indicators and improve the
corrective action workflow.

AI capabilities will follow once the underlying
validation results and evaluation criteria are established.

## 10. Release Success Criteria

- Preserve all existing validation functionality.
- Pass existing automated regression tests.
- Display accurate data quality indicators.
- Avoid double-counting affected records.
- Clearly distinguish projected and actual results
  if corrective action planning is included.
- Document known limitations.

## 11. Prioritisation Review

Priorities will be reviewed after each development phase
based on testing results, user feedback, technical
constraints and implementation effort.

The current prioritisation reflects product assumptions
that require validation through user research.
