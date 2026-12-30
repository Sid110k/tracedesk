# TraceDesk – Product Roadmap

## 1. Product Vision

Develop TraceDesk into a CRM data quality and AI agent
reliability platform that helps organisations identify
data inconsistencies, prioritise corrective actions and
evaluate the reliability of AI-assisted recommendations.

## 2. Roadmap Overview

| Phase | Milestone | Status |
|---|---|---|
| Phase 1 | FastAPI Backend Development | Completed |
| Phase 2 | Live CSV Validation Dashboard | Completed |
| Phase 3 | Product Requirements and Planning | In Progress |
| Phase 4 | Data Quality Analytics and KPIs | Implemented |
| Phase 5 | AI Integration | Local prototype |
| Phase 6 | AI Reliability Evaluation | Initial evaluation implemented |
| Phase 7 | Workflow Automation and Testing | Planned |
| Phase 8 | Final Documentation and Release | Planned |

## 3. Development Milestones

### Phase 1 – FastAPI Backend Development

**Status** Completed

#### Deliverables

- Modular FastAPI backend
- CSV validation API
- SQLite validation rules
- Structured JSON responses
- Input validation and error handling
- Automated backend tests

#### Outcome

Established a reusable backend for CRM data validation.

### Phase 2 – Live CSV Validation Dashboard

**Status** Completed

#### Deliverables

- Interactive CSV upload interface
- Live API integration
- Validation results dashboard
- Record-level issue identification
- Corrective recommendations
- Downloadable review notes
- Offline demonstration

#### Outcome

Enabled users to validate and review customer records
through a browser-based interface.

### Phase 3 – Product Requirements and Planning

**Status** In Progress

#### Deliverables

- Problem statement
- Product Requirements Document
- Competitor analysis
- User stories and acceptance criteria
- MoSCoW feature prioritisation
- Product roadmap
- Jira product backlog

#### Success Criteria

- Document all functional requirements.
- Map requirements to user stories.
- Establish feature priorities.
- Define development milestones.
- Create a structured product backlog.

### Phase 4 – Data Quality Analytics and KPIs

**Status** Implemented

**Related Stories** US-09, US-10

[Try the comparison](../../README.md#compare-fixes-before-editing-a-file) · [Reproduce the benchmark](../../README.md#verify-metrics-and-performance)

#### Deliverables

- Data readiness rate
- Error rate
- Duplicate record rate
- Validation processing time
- Interactive data visualisation
- Corrective action prioritisation
- Projected readiness calculations
- KPI summary export

#### Success Criteria

- Calculate metrics accurately using validated data.
- Prevent double-counting of affected records.
- Separate projected results from actual results.
- Benchmark validation performance.

### Phase 5 – AI Integration

**Status** Local prototype, initial evaluation available

[Try Ask TraceDesk](../../README.md#ask-tracedesk) · [Read the regression tests](../../tests/assistant.test.js)

**Related Story** US-11

#### Deliverables

- Natural-language question interface
- AI-assisted error explanations
- Context-aware validation summaries
- Human-controlled recommendations
- Handling of unsupported questions

#### Success Criteria

- Ground answers in verified validation results.
- Prevent unauthorised modification of customer data.
- Maintain operation without mandatory paid APIs.
- Prepare the AI prototype for reliability evaluation.

### Phase 6 – AI Reliability Evaluation

**Status** Initial local evaluation implemented and reviewed on the dashboard

[Inspect the baseline, failures and proposed targets](../../evaluation/README.md)

**Related Story** US-12

#### Deliverables

- Manually verified evaluation dataset
- Recommendation accuracy measurement
- Incorrect response identification
- Unsupported question evaluation
- Reliability reporting
- Failure analysis

#### Success Criteria

- Compare AI outputs against verified expected results.
- Measure correct, incorrect and unanswered responses.
- Document model limitations.
- Define release thresholds before enabling AI features
  for wider use.

### Phase 7 – Workflow Automation and Testing

**Status** Planned

**Related Story** US-13

#### Deliverables

- n8n workflow integration
- Automated CSV validation
- Automated summary generation
- API integration testing
- Regression testing
- Performance benchmarking

#### Success Criteria

- Execute the complete validation workflow automatically.
- Handle unsuccessful API requests.
- Preserve existing application functionality.
- Document test and benchmark results.

### Phase 8 – Final Documentation and Release

**Status** Planned

#### Deliverables

- Updated README
- System architecture documentation
- API documentation
- Installation instructions
- Product demonstration
- Technical case study
- Evaluation results
- Versioned GitHub release

#### Success Criteria

- Provide reproducible installation instructions.
- Verify all supported features.
- Pass the automated test suite.
- Document known limitations.
- Prepare a stable portfolio release.

## 4. Proposed Delivery Timeline

| Period | Planned Milestones |
|---|---|
| December 2026 | Backend, dashboard and product planning |
| January 2027 | KPI analytics and AI integration |
| February 2027 | AI reliability evaluation and automation |
| March 2027 | Final testing, documentation and release |

The timeline represents proposed development targets
and may change based on testing and implementation effort.

## 5. Risk Management

| Risk | Mitigation |
|---|---|
| Incorrect validation results | Automated regression tests |
| AI-generated misinformation | Verified evaluation datasets |
| Customer data exposure | Local processing and synthetic data |
| External API costs | Local and open-source alternatives |
| Scope expansion | MoSCoW prioritisation |
| Performance limitations | Benchmarking and optimisation |
| Automation failures | Error handling and integration tests |

## 6. Product Success Metrics

- Data readiness rate
- Validation error rate
- Duplicate record rate
- Validation processing time
- AI recommendation accuracy
- Unsupported question handling
- Workflow completion rate
- Manual effort reduction

## 7. Roadmap Review

The roadmap will be reviewed after each development phase.

Future decisions will consider technical feasibility,
measured performance, user feedback, implementation
cost and business value.
