# QA Bug Hunter & Visual Assistant Pro v2.0.0

The Autonomous QA Co-Pilot for **uTest** & **Digivante**.

## Master Reporting Style & Standards (Locked)

All reports generated and handled must strictly adhere to the following standards:

### 1. Title Format
- **uTest**: `OS - Area - Issue Description` (e.g. `Windows 11 Pro - Homepage - Bag counter does not update after removing item from bag`)
  - No brackets `[...]` around Area
  - No quotation marks (`"`, `'`, `“`, `”`)
  - Under 85 characters
- **Digivante**: `Page > Area > Description`

### 2. Action Performed (Steps)
- **Step 1 ONLY**: Contains the initial navigation URL.
- **Subsequent Steps**: Strictly NO URLs.
- **ZERO Observation Verbs**: Banned words: `observe`, `check`, `view result`, `find`, `see`, `pay attention`, `notice`.
- **Single Physical Action**: Exactly one atomic action per numbered step.
- Concludes on the final user click; visual verification belongs strictly in Expected/Actual Results.

### 3. Expected & Actual Results
- Parallel symmetry describing the exact element and state.
- Strictly no quotes.

### 4. Evidence Cleanliness
- Full desktop screenshot with browser URL bar and Windows taskbar clock.
- Clean red bounding box.
- Extension UI minimized (`🗕`) or hidden so no third-party tools appear in submitted evidence.
