# Design audit B · 14 December 2026

Baseline `a448cef921650fe8d58ef44a0ff26e45384383a4` · T-1035 · D-4123 · desktop, light and dark

**The page canvas and navigation containers survived in this build.** In headed Chrome the Documents frame measured `#F2F4F7` in both captures (`#0F1115` dark). Both main bars are 60 px high, with a white raised fill (`#1C2026` dark), a faint one-pixel shadow edge and square corners. Both rails are separate contained groups. The HTML itself sets card, control, pill and nav radii to 0 px. A literal rounded pill or blanket switch to white cards would diverge from this file. This observation is specific to this build and browser. It cannot explain the white recording on its own.

The largest structural differences start inside the frame. Documents gives a full-size preview space taken from the template grid. A written document loses the adjacent list. Wiki trades its article side cards for flat navigation. Launch replaces readiness rings with bars. The network directory starts with the table and omits the four totals. Organization, program and staff workflows have no independent mockups. Preserve role restrictions, existing actions and copy when comparing them.

On Documents, the unfocused input has the same white fill and 1 px `rgba(22,30,46,.13)` edge on both sides. Compositing over white gives approximately `#E1E2E4`, about 1.3× against white. The weak edge is present in the reference too. Focus differs. The Attestations totals retain the reference `#FAFBFC` face, 1 px white at .85, inset edge and two drop shadows. Their dimensions and gutters differ. The dark card face there is `#161A1F`. The template cards use a different surface. See the individual rows before changing shared tokens.

37 page patterns · 347 app captures per theme · 64 HTML captures per theme · 146 scored comparisons · 48 context comparisons · 7776 rows (7611 drift, 94 wiring-only, 71 deferred). None of the scored pairs reaches 90%. The highest measured score is 73.34%.

## Reading the evidence

All paths are relative to `~/dev/everyfield_v3/.notes/design-audit-2026-12-14/audit-b/`. The complete local report is `FINDINGS.md`. Originals are `shots/<state>-light.png` and `shots/<state>-dark.png`. Uppercase D starts an HTML key. For each scored app state append `-pair` or `-diff` before .png to open the comparison or the difference map. Design is on the left. Every state key below identifies both originals unless expressly qualified. Each finding names a concrete image. The same finding applies to its other theme unless qualified. The local JSON beside each original records the persona, requested path, interaction and measured element boxes. The JSON for `discoveryWiki` uses the internal label dwiki.

I ran the worktree's local release build with bin/app up and the QA seed, then drove headed Google Chrome through bin/dev browser run at 1440 × 900, device scale 1. The reference used file:// and its hash router and controls. The app and reference each used their own ef-theme setting. No in-app gallery served as a reference. I inspected paired captures in light and dark contact sheets and checked the computed values. The better-interface suite informed the layout, contrast, icon, type and focus checks. No separate Impeccable skill was installed. The local HTML settled the visual questions without Mobbin.

The scratch seed supplied real roles and records. I added local examples of feedback, selected review questions, a resident reading, an assessment operator grant and three deadline failures. I also exercised template creation, archiving, a network refresh, attestation and retraction. Reloading a saved state can change dates, progress and counts. Loading captures hold the route fallback by withholding client `JavaScript`. Search and refresh failure probes interrupt browser fetches. Missing IDs exercise unavailable states. No live assessment provider was invoked. Only comparable results receive scores. Data-dependent absence alone does not establish a missing feature.

## Route inventory

I followed page exports under `apps/web/src/app/(product)` into features, checked `features/shell/nav.ts`, `ProductFrame`, `AccountMenu`, locks, links, route gates and the HTML DETAIL and `showPage` switches. Parentheses in folder names do not appear in URLs. Organization and Wiki pages sit outside the (frame) folder. The other B pages use it. A dash means **no design screen**. Direct staff URLs are included even when there is no general navigation link. See the state register for the role and evidence for each variation.

The additional Launch Sunday series from the open outcome through summary preview used a second local QA seed in development mode. The bottom-left development badge belongs to the framework. The HTML disables Record outcome and has no corresponding dialogs, guest entry or submitted debrief. These supplementary images carry no score. The December 13 example has 23 attendees and one named synthetic guest.

|Route pattern|Entry and access|Page export|HTML hash after #/|State keys|
|---|---|---|---|---|
|`/documents`|Plant rail → Documents. Discovery uses Home → Documents for private files. Account seats use their available Documents link.|`DocumentsPage`|documents|`composeDocs`, `docAdmin`, `docList`, docs, `docsBelow`, `docsEnd`, docsempty, docssearch, `errorSend`, `feedbackDetails`, `feedbackOpen`, `feedbackType`, filter, filtered, focus, history, hover, loadingdocs, mdocs, private, `privateEnd`, `privateHome`, response, template|
|`/documents/church`|Plant Documents → Church documents. Members read. Discovery redirects back to Documents.|`ChurchLibraryPage`|–|choose, church, copies, `copiesEnd`, `hopeDocs`, `listAdmin`, loadingchurch, mchurch, refused, upload, `uploadCorrupt`, `uploadEmpty`, `uploadFail`, `uploadLarge`, `uploadMacro`, `uploadReady`, `uploadSaving`, `uploadType`, `uploadUnconfirmed`|
|`/documents/church/archived`|Plant library → Archived documents. Read-only records.|`ChurchArchivedPage`|–|archive, `archiveFull`, archived, `hopeArchive`|
|`/documents/church/[documentId]`|Open a library or archived row, or choose New from template. Owner or Admin edits an active copy.|`ChurchDocumentPage`|–|`badDoc`, card, `cardEnd`, compare, confirm, delete, insert, layout, legal, locked, mcard, preview, `readOnly`, tag, versions|
|`/documents/written/[documentId]`|Documents → Written for your church or private list → title. New document uses literal new. Owner or Admin edits church text, author edits personal text.|`WrittenDocumentPage`|documents/written|`archWritten`, `badWrite`, blank, block, `deniedDoc`, draft, link, `linkEdit`, loadingwritten, more, `ownBlank`, `ownHistory`, `ownMenu`, `ownPreview`, `privateBlank`, `privateDoc`, `saveFail`, `savedPreview`, style, use, written, `writtenBelow`, `writtenMember`|
|`/wiki/[[...slug]]`|Wiki link or deep link. Empty slug opens index. Select an article, choose a source or press / for search. Organization Owner or Admin uses Edit article (suffix /edit) or Write a new article (/new). Crawlers get eligible excerpts.|`WikiPage`|wiki (article), wiki/edit (source editor)|article, `badSource`, `badWiki`, crawler, `discoveryWiki`, edit, `editBelow`, `editEnd`, edited, editor, editorial, `errorSearch`, hide, `memberArticle`, `memberWiki`, nwiki, `openWiki`, `orgEdit`, `orgWiki`, pinned, publish, read, sedit, source, swiki, wiki, `wikiEnd`, `wikiGlobal`, `wikiIndexError`, `wikiNew`, `wikiSaveError`, `wikiSteps`, wikiempty, wikiopen, wikisearch|
|`/launch`|Plant rail → Launch. Owner or Admin plans, Members view.|`LaunchPage`|launch|date, goal, launch, `launchAdmin`, `launchCorrect`, `launchCount`, `launchDebrief`, `launchDraft`, `launchDue`, `launchEnd`, `launchError`, `launchGuest`, `launchHistory`, `launchMatch`, `launchNamed`, `launchNoDate`, `launchPreview`, `launchRecord`, `launchRevise`, `launchSubmitted`, `launchSummary`, loadinglaunch, milestone, mlaunch, move, postpone, schedule, `scheduleBelow`, `scheduleEnd`, team|
|`/intelligence`|Plant rail → Plant Intelligence → Assessment. Owner or Admin.|`PlantIntelligencePage`|intelligence|changes, citation, `citationError`, current, `currentCriteria`, `currentEnd`, `currentFactors`, `currentMember`, failure, intel, later, loadingintel, mintel, rating, `ratingError`, `ratingSave`|
|`/intelligence/journey`|Plant Intelligence → Journey. Owner or Admin declares or changes phase.|`JourneyPage`|–|declare, journey, `journeyEnd`, loadingjourney, `memberJourney`, phase|
|`/intelligence/trends`|Plant Intelligence → Trends. Owner or Admin.|`TrendsPage`|–|`historyEnd`, `historyResults`, loadingtrends, `memberTrends`, `trendAlerts`, trends|
|`/intelligence/attestations`|Plant Intelligence → Attestations. Owner or Admin answers signals.|`AttestationsPage`|intelligence/attestations|answer, `answerEdit`, att, `attAdmin`, `attBelow`, candidate, `historySelected`, loadingatt, matt, `memberAtt`, `ownerAtt`, renew, `renewSelected`, `renewSaving`, `renewFailed`, `renewSaved`, retracted, `signalHistory`, update, yes|
|`/assessment-review`|Staff direct URL, assessment_operator grant. A church seat or triage grant alone is insufficient.|`ReviewListPage`|–|assess, closed, held, operator|
|`/assessment-review/[runId]`|Operator selects a held assessment row.|`ReviewRunPage`|–|`badRun`, `deniedRun`, mattend, run|
|`/network`|Network or sending church landing page → Church plants. Directory is embedded, no separate /network/plants page.|`NetworkPage`|network|hill, net, ni, `noNet`, send|
|`/network/intelligence`|Organization → Church plants → Network Intelligence (Intelligence for sender). Owner or Admin can refresh. level and run select grouping and history.|`IntelligencePage`|network/intelligence|active, country, `emptyAssess`, `errorRefresh`, `missingRun`, `niRun`, nintel, `patternCountry`, `patternEnd`, `patternRated`, `patternRegion`, `patternRows`, `patternSaveError`, `patternState`, patterns, portfolio, `portfolioEnd`, `previousPattern`, region, scope, state|
|`/network/plants/[plantId]`|Organization seat selects a linked row from the directory or intelligence group.|`PlantPage`|network/plant|`badPlant`, plant, `plantBelow`, `plantEnd`, `plantIndirect`, `senderPlant`|
|`/network/sending-churches`|Network seat → Church plants → Sending churches.|`RosterPage`|–|churches, `restrictedRoster`, roster|
|`/network/sending-churches/[churchId]`|Network selects linked sender in roster to see common plants.|`SendingChurchPage`|–|`badLinked`, linked|
|`/organization/pipeline`|Organization nav → Pipeline → People. Owner and Admin manage, responsible staff see assigned records, other Members get counts.|`PipelinePage`|–|add, `adminPipeline`, orgadmin, pipeline, `pipelineEnd`, restricted, retired, staff, stages, stale, target|
|`/organization/pipeline/[personId]`|Select a visible board card as manager or responsible staff. A merged record can point to its survivor.|`PipelinePersonPage`|–|`badPerson`, change, conversation, correct, `editPerson`, external, invite, person, `personEnd`, remove, retire|
|`/organization/pipeline/programs`|Pipeline → Programs. Managers, directors and staff have role-specific actions.|`ProgramsPage`|–|director, `listStaff`, programs|
|`/organization/pipeline/programs/new`|Manager → Programs → New program → template or blank.|`NewProgramPage`|–|`blankProgram`, new, `newEnd`|
|`/organization/pipeline/programs/[programId]`|Select program name to see plan, versions and residents. Director and manager views differ.|`ProgramPage`|–|`badProgram`, `deniedProgram`, details, `enrollNew`, program, `programEnd`|
|`/organization/pipeline/programs/enrollments/[enrollmentId]`|Open program → enrolled person. Authorized program staff see milestones and assignment feedback.|`EnrollmentPage`|–|`badEnroll`, `deniedEnroll`, enroll, `enrollEnd`, manage|
|`/organization/pipeline/import`|Manager → Pipeline → Import → choose CSV.|`PipelineImportPage`|–|csv, decline, import, `importError`|
|`/organization/pipeline/duplicates`|Manager → Pipeline → Possible duplicates.|`DuplicatesPage`|–|dup, `dupBlocked`, `dupCompare`, `dupEqual`, `dupError`, `dupMergeError`, `dupMerged`, `dupOpen`, `dupPairs`, `dupReady`, `dupUndo`, duplicate, unavailable|
|`/organization/pipeline/export/denied`|Export refusal destination. Direct check after access loss. The Export control itself downloads a file.|`ExportDeniedPage`|–|denied|
|`/organization/reviews`|Organization nav → Sent for review. Only the intended reviewer receives the selected questions.|`ReviewsPage`|–|inbox, `memberList`, reviewer, reviews, sent, `staffReview`|
|`/organization/reviews/[reviewId]`|Open a question group from the review inbox or its notification.|`ReviewPage`|–|`badReview`, `deniedReview`, review, `wrongReview`|
|`/my-residency`|Linked account → My residency. Ended account can revisit the URL.|`MyResidencyPage`|–|assigned, ended, `noResidency`, resident, `residentEnd`|
|`/my-residency/reading/[readingId]`|Active resident → program reading list → sending church version. Global entries open Wiki.|`ResidentReadingPage`|–|`badReading`, inactive, reading|
|`/my-discovery`|Discovery account signs in or chooses Home. Non-Discovery goes to the landing resolver.|`DiscoveryHomePage`|–|`disco2`, discovery, `discoveryEnd`, initial, `noDiscovery`|
|`/feedback`|Account menu → Sent feedback. Rail → Send feedback opens a separate dialog on the current page.|`SentFeedbackPage`|dialog only|compose, feedback, mine|
|`/feedback/[feedbackId]`|Author selects an entry from Sent feedback.|`OwnFeedbackPage`|–|`badItem`, item, other|
|`/feedback/triage`|Staff direct URL with feedback_triage grant. Filter by status or category.|`TriagePage`|–|`noTriage`, queue, triage, `triageDone`, `triageQuestion`|
|`/feedback/triage/[feedbackId]`|Triager selects a queue row for status and history.|`TriageItemPage`|–|`badCase`, case, `noAccess`|
|`/early-access`|Everyfield staff direct URL → invitation form. Regular owner sees the staff restriction.|`EarlyAccessPage`|–|early, `earlyAfterRetry`, `earlyConfirm`, `earlyCreated`, `earlyError`, `earlyInvalid`, `earlyList`, `earlyRevokeError`, `earlyRevoked`, `staffOnly`|

### Non-page handlers

These serve reads, mutations, exports or files. They have no independent HTML view or fidelity denominator.

|Handler|Method|Host workflow|
|---|---|---|
|`/documents/church/[documentId]/download`|GET|Authorized viewer or editor via preview, download or import|
|`/documents/church/[documentId]/exports/[exportId]`|GET|Authorized viewer or editor via preview, download or import|
|`/documents/church/[documentId]/exports`|POST|Authorized viewer or editor via preview, download or import|
|`/documents/church/[documentId]/file`|GET|Authorized viewer or editor via preview, download or import|
|`/documents/files/[documentId]`|GET|Authorized viewer or editor via preview, download or import|
|`/documents/preview`|POST|Authorized viewer or editor via preview, download or import|
|`/documents/read`|GET|Authorized viewer or editor via preview, download or import|
|`/documents/written/[documentId]/file`|GET|Authorized viewer or editor via preview, download or import|
|`/documents/written/import`|POST|Authorized viewer or editor via preview, download or import|
|`/feedback/read`|GET|Feedback status or triage read|
|`/launch/read`|GET|Launch plan read|
|`/organization/pipeline/export`|GET|Organization manager via pipeline, program, import or export|
|`/organization/pipeline/import/preview`|POST|Organization manager via pipeline, program, import or export|
|`/organization/pipeline/import/save`|POST|Organization manager via pipeline, program, import or export|
|`/organization/pipeline/programs/read`|GET|Organization manager via pipeline, program, import or export|
|`/organization/pipeline/read`|GET|Organization manager via pipeline, program, import or export|
|`/api/wiki/pdf`|GET|Wiki reader via article, progress or PDF|
|`/api/wiki/progress`|POST|Wiki reader via article, progress or PDF|
|`/api/wiki/read`|GET|Wiki reader via article, progress or PDF|

The HTML has ten relevant page switches. Documents has one special written subroute. Wiki opens an article, and its edit switch edits a source. Intelligence has only the assessment and attestations switches. Network has directory, plant and intelligence switches. Launch has one page. Send feedback is an overlay. No standalone organization board, sending roster, review, resident, discovery home, early-access, search results, journey or trends design exists. People, its import and duplicates, and the person mock operate on church People. They are not the organization pipeline. The check-in switch belongs to /me/check-in. Help, settings, identity, the kit and the guide are separate surfaces. Unknown hashes can silently fall back to a parent or Overview. The switch inventory below includes prototype-only states.

## Scoring and ownership

The score register doubles as the screenshot index. Pairs start at scroll 0 except for the offsets listed here and under What is comparable. Below offsets in CSS pixels are Documents 715, written 275, Wiki editor 380, Launch 1000, attestations 580 and plant 545, matched on both sides. End keys are supplemental views at each page's own end, outside the score. Some controls scroll themselves into view. Dialog comparisons use the foreground at its native position. The reference Link command scrolls to the selection, so Dlink records that state and `DlinkTop` records the matched top offset.

For reproducibility run `node "$E/score.cjs"` from the pinned worktree with E set to the evidence directory. The script uses sharp and the saved originals. For each non-overlapping 12 × 12 tile anchored at (0, 0), count exact RGB triples on each side after exclusions. Sum the smaller count for each color across all tiles, divide by the number of included pixels and multiply by 100. A partial tile uses its actual size. This structural pixel measure allows glyphs to move within a small tile, less than a typical body line, without forgiving a moved row or changed surface. Color tolerance is zero. Text, names and counts still affect the result. Names and counts for supported metrics remain in the comparison. Strict raw agreement is 100 × same-coordinate exact RGB matches / included pixels. Red marks raw mismatches, charcoal matches, slate exclusions. A small scrim tint change can therefore depress the score across the entire viewport.

The exclusions column gives exact shared rectangles as x, y, width, height in pixels, half-open, in addition to the prototype dock measured from the HTML nav.doc-dock box. The dock is usually `278,832,869,50` or `278,817,869,50`. The local scores.json lists every rectangle, included pixel count, raw matches and unmatched tile counts. Exclusions cover the prototype simulation strip, unavailable controls and unbacked elements listed below. No wiring gap is intentionally excluded. The score includes existing functions even when their presentation is conditional. At least 90% in both modes is the target. N/A means no corresponding rendered screen or state, a supplemental scroll, or a reference-only prototype, never a pass. There is no replacement score from an unrelated screen.

T-1037 owns shared surfaces, typography and controls. T-1038 owns the shell, header and toolbar containers. T-1041 explicitly takes the remaining drift and wiring-only rows in this report after T-1035, T-1037 and T-1038. IDs are state-local. An extra item records a visual difference, not permission to delete it. Rows naming data are limited to the caller's existing authorized projection. A deferred item has no matching backing behavior in that context. No product or copy edits belong to this audit.

> Reach at least 90% pixel fidelity to the matching design/everyfield-ui.html screen at 1440 wide for functionality that already exists; keep iterating (fix, screenshot, diff, look) until met or until the remaining gap is only 'not built yet' design elements.

### What is comparable

The follow-up used the same application code in a fresh local release build. The only branch change from the pinned revision was this report. The seed used the local Harvest Point facts snapshot with a synthetic Vision interval of 26, 33 and 40 days. Five linked plants shared released results. The ordinary network refresh found a shared Vision Casting concern across all five. The fixture exercises presentation only. The first three synthetic runs have no stored change delta or alerts. The first-assessment message under What changed reflects that missing delta. Trends shows all three dates in `historyResults`. A fourth synthetic assessment adds a positive finding and a measured change from 40 to 41 days in changes at 710 px. The domain `alertsOf` calculation produces the Vision and ministry alerts in `trendAlerts`. The HTML has no Trends switch.

The populated baselines are current against Dintel and patterns against Dni. `currentFactors` and Dfactor both start at 710 px. `patternRows` and Dlenses start at 585 px. The same vision query is present in docssearch and Dquery. Response Card is first in both. The HTML keeps its illustration examples while the app filters and offers a clear control. The unfiltered response selection is second in the app.

The following comparisons are context only. Their HTML sides have different interaction or data states. The same pair and diff naming applies, with N/A for score and target. Run context.cjs with the same environment to regenerate them. No missing result in these states is a defect by itself.

|Keys|Reference|Reason for N/A|
|---|---|---|
|launch, `launchAdmin`, mlaunch, team|Dlaunch|No date. The HTML only shows Scheduled. Use schedule for the dated baseline and `scheduleBelow` for the lower view.|
|intel, failure, later|Dintel|First assessment pending or failed. No published result to compare.|
|active, `niRun`, `emptyAssess`, nintel, portfolio, region, state, country, scope|Dni|No run, unresolved geography or insufficient shared results. No corresponding pattern in those captures.|
|answer, update, `answerEdit`, `signalHistory`|Danswer|The prototype opens on Yes with Save enabled. The app requires a new choice. See yes and `historySelected` for aligned selections.|
|renew|Drenew|The initial app has no prior answers or selections. The HTML opens with two Yes selections.|
|`renewSaving`, `renewFailed`, `renewSaved`|`DrenewNow`|Save closes the HTML dialog. It has no pending, error or success view. These pairs retain the pre-submit design for context.|

### Launch date and role differences

The following state differences explain the unscored pairs in both themes. They require no fix. `LaunchScreen.tsx` selects the date actions by management access and date at lines 159–177 and the empty countdown message at lines 296–298. The HTML has Move date and Record outcome. With no date, the countdown gives way to No launch date yet. The independent shell and layout differences remain in the findings.

|App key|Element|Scheduled HTML|No date in app|Evidence|
|---|---|---|---|---|
|launch|Header date control|Move date|Set Launch Sunday with calendar at `1204,170,195,44`|`shots/launch-light-pair.png`|
|`launchAdmin`|Header date control|Move date|Set Launch Sunday with calendar at `1204,170,195,44`|`shots/launchAdmin-light-pair.png`|
|team|Header date control|Move date|Set Launch Sunday with calendar at `1204,170,195,44`|`shots/team-light-pair.png`|
|launch|Gradient card action|Open run sheet|Second Set Launch Sunday with arrow at `136,468,195,44`|`shots/launch-light-pair.png`|
|`launchAdmin`|Gradient card action|Open run sheet|Second Set Launch Sunday with arrow at `136,468,195,44`|`shots/launchAdmin-light-pair.png`|
|team|Gradient card action|Open run sheet|Second Set Launch Sunday with arrow at `136,468,195,44`|`shots/team-light-pair.png`|
|mlaunch|Header date control|Move date|Member cannot set the date|`shots/mlaunch-light-pair.png`|
|mlaunch|Gradient card action|Open run sheet|Owner or Admin guidance with no date button|`shots/mlaunch-light-pair.png`|
|launch|Readiness|Totals and tasks|Guidance until milestones exist|`shots/launch-light-pair.png`|
|`launchAdmin`|Readiness|Totals and tasks|Guidance until milestones exist|`shots/launchAdmin-light-pair.png`|
|mlaunch|Readiness|Totals and tasks|Guidance until milestones exist|`shots/mlaunch-light-pair.png`|
|team|Readiness|4 of 9 milestones and 13 of 23 tasks|Existing plan retains 2 of 9 and 0 of 3 despite having no date|`shots/team-light-pair.png`|

### Attestation interaction and fixture differences

These rows describe inputs to the comparison. They require no visual fix. The findings table separately records control and layout drift. The gap between the two app choices is 8 px, equal to the first gap in the HTML. Their left edges are 256 px apart instead of 189 px because each choice is wider. History depth changes the vertical centering. Both selected-answer scores retain the history pixels.

|State|Element|Danswer|App|Cause|Evidence|
|---|---|---|---|---|---|
|answer|Selection|Yes|Neither|Interaction|`shots/answer-light-pair.png`|
|answer|Save answer|Enabled|Disabled|No changed answer|`shots/answer-light-pair.png`|
|answer|History|One current Yes|No answers yet|Fixture|`shots/answer-light-pair.png`|
|answer|True as of|Oct 11|Dec 14|Fixture|`shots/answer-light-pair.png`|
|answer|Detail|Grace Kim|Empty|Fixture|`shots/answer-light-pair.png`|
|yes|History|One current Yes|No answers yet|Fixture|`shots/yes-light-pair.png`|
|yes|True as of|Oct 11|Dec 14|Fixture|`shots/yes-light-pair.png`|
|yes|Detail|Grace Kim|Empty|Fixture|`shots/yes-light-pair.png`|
|update|Save answer|Enabled|Disabled|No changed answer|`shots/update-light-pair.png`|
|update|True as of|Oct 11|Dec 14|Fixture|`shots/update-light-pair.png`|
|update|Detail|Grace Kim|Empty|Fixture|`shots/update-light-pair.png`|
|update|History date|Sep 2|Dec 14|Fixture|`shots/update-light-pair.png`|
|`answerEdit`|Save answer|Enabled|Disabled|No changed answer|`shots/answerEdit-light-pair.png`|
|`answerEdit`|Toast|Absent|Answer saved|Recent save|`shots/answerEdit-light-pair.png`|
|`answerEdit`|Earlier events|None|Dark replay includes prior retraction and Yes|Fixture|`shots/answerEdit-dark-pair.png`|
|`answerEdit`|True as of|Oct 11|Dec 14|Fixture|`shots/answerEdit-light-pair.png`|
|`answerEdit`|Detail|Grace Kim|Grace Kim, current leader|Fixture|`shots/answerEdit-light-pair.png`|
|`answerEdit`|History date|Sep 2|Dec 14|Fixture|`shots/answerEdit-light-pair.png`|
|`signalHistory`|Selection|Yes|Neither|Interaction|`shots/signalHistory-light-pair.png`|
|`signalHistory`|Save answer|Enabled|Disabled|No changed answer|`shots/signalHistory-light-pair.png`|
|`signalHistory`|Current entry|Yes|Retraction|Fixture|`shots/signalHistory-light-pair.png`|
|`signalHistory`|Prior Yes|None|Replaced Yes|Fixture|`shots/signalHistory-light-pair.png`|
|`signalHistory`|True as of|Oct 11|Dec 14|Fixture|`shots/signalHistory-light-pair.png`|
|`signalHistory`|Detail|Grace Kim|Empty|Fixture|`shots/signalHistory-light-pair.png`|
|`signalHistory`|History date|Sep 2|Dec 14|Fixture|`shots/signalHistory-light-pair.png`|
|`historySelected`|Current entry|Yes|Retraction|Fixture|`shots/historySelected-light-pair.png`|
|`historySelected`|Prior Yes|None|Two replaced Yes entries|Fixture|`shots/historySelected-light-pair.png`|
|`historySelected`|Prior retraction|None|One replaced retraction|Fixture|`shots/historySelected-light-pair.png`|
|`historySelected`|True as of|Oct 11|Dec 14|Fixture|`shots/historySelected-light-pair.png`|
|`historySelected`|History date|Sep 2|Dec 14|Fixture|`shots/historySelected-light-pair.png`|

### Monthly renewal

Only `renewSelected` is scored. I opened Renew monthly answers in headed Chrome and selected Yes for the two prayer signals, leaving giving unanswered. Both sides show a 34-day-old Yes needing renewal, a 12-day-old Yes with 18 days left and enabled Save answers. The app owner recorded Nov 10 and Dec 2 as the effective dates. The HTML uses Oct 11 as today and the app uses Dec 14. Calendar text and counts behind the scrim remain in the pixel comparison. The current answer uses an end date in HTML and a duration in the app. The answers have different row positions. The 90% target applies to the selected comparison, including the row order and scrim.

Both originals in each pair use the same browser viewport. The first session reserved 15 px for scrolling. The new session had the full 1440 px content width on both sides, so I recaptured the same HTML switch as `DrenewNow`. The new masks follow the shifted dock and three unsupported Not sure buttons. No prayer response, status line or Save control was excluded as data.

These observations describe fixture and interaction effects. Preserve the app’s save safeguards and recovery actions.

|State|Element|HTML|App|Evidence|
|---|---|---|---|---|
|renew|Prior corporate prayer|34 days old|Unanswered|`shots/renew-light-pair.png`|
|renew|Prior prayer in gatherings|12 days old|Unanswered|`shots/renew-light-pair.png`|
|renew|Picked answers|Two Yes|None|`shots/renew-light-pair.png`|
|renew|Save answers|Enabled|Disabled until a pick|`shots/renew-light-pair.png`|
|`renewSelected`|Today in footer|Oct 11|Dec 14|`shots/renewSelected-light-pair.png`|
|`renewSelected`|Save answers|Enabled|Enabled with two picks|`shots/renewSelected-dark-pair.png`|
|`renewSaving`|Submission|Closes immediately|Held both local writes in the browser|`shots/renewSaving-light-pair.png`|
|`renewFailed`|Recovery|No error state|Interrupted both writes. Each row retains Yes and offers Load the latest answers.|`shots/renewFailed-dark-pair.png`|
|`renewSaved`|History|No post-save state|Both writes completed. The dark run renewed the same answers again. Both now read today.|`shots/renewSaved-light-pair.png`|

### Permissions and follow-up

The directory has a real wiring gap. In packages/contracts/src/oversight/index.ts, `plantDirectoryRow` has no stage totals. The authorized `oversight.getPlant` detail used by apps/web/src/features/oversight/server.ts returns `sections.people.counts.byStage.core_group` only for shared People. A shared zero is a valid count. Keep withheld, empty and unavailable distinct. A direct or indirect link alone does not authorize disclosure. The same guard applies to category coverage. Section status is available per authorized detail, while `listPlants` lacks a bulk projection. T-1041 covers presentation with already available data. Avoid one request per row. If the page lacks the projection, bulk access requires separate scope before wiring those values. The directory score retains the entire core group column. Committed adults remains excluded because stage membership does not establish adult classification and commitment.

For duplicate review the two synthetic records share an email and disagree on name. The sequence is `dupPairs` → `dupOpen` → `dupCompare` → `dupReady` → `dupMerged` → `dupUndo`. `dupError` interrupts review and `dupMergeError` interrupts submission. `dupBlocked` uses two linked records. `dupEqual` shows equal fields. Staff creation and revocation follow `earlyCreated` → `earlyList` → `earlyConfirm` → `earlyRevoked`. `earlyRevokeError` interrupts confirmation before `earlyAfterRetry` completes the revoke. The local invitations were revoked. The second theme can show the earlier revoked row. These workflows have no organization or staff counterpart in the prototype.

Upload validation covers unsupported extensions, macros, size, empty content and a damaged file. `uploadFail` interrupts signing. `uploadSaving` and `uploadUnconfirmed` follow a completed transfer with delayed and then lost confirmation. `saveFail` preserves the edited written title. `wikiSaveError` preserves the draft. The interrupted feedback and evidence reads use the actual failure UI. These are separate N/A states. The scripts exercise the visible outcomes with synthetic data and browser request interruption. They do not simulate every server refusal or race.

For plant, `senderPlant`, `plantIndirect` and `plantBelow` the People card is still scored. Only the unsupported headline number and its committed adults and growth caption are additionally excluded. The two rectangles come from the HTML span boxes in each theme, shifted up 545 px for `plantBelow`. The app total of 14, card edges, stage bar and stage legend remain in scope. The oversight contract exposes total and `byStage` in `peopleCounts`, without age-qualified commitment or its history.

Page subtitle measurements require the active page heading and its aligned subtitle eight pixels below it. Member banners are separate. Scrolled views compare the visible content. The factor heading and legend are visible at the top scroll position in Dintel and have scrolled behind the fixed header in Dfactor.

### Scores and paired evidence

Each score cell shows structural %, then raw %. Pass requires 90% structural. Each key expands to `shots/KEY-light-pair.png` and `shots/KEY-dark-pair.png`. Replace pair with diff for the corresponding maps. Masks apply to both modes unless qualified.

|App key|HTML key|Light|Dark|90%|Additional masks|
|---|---|---|---|---|---|
|docs|Ddocs|37.58 / 36.58|35.83 / 35.19|below|`1068,728,151,68`|
|response|Ddocs|38.36 / 37.50|36.90 / 36.29|below|`1068,728,151,68`|
|template|Ddocs|38.93 / 37.90|37.70 / 36.96|below|`1068,728,151,68`|
|filtered|Ddocs|37.67 / 36.68|35.92 / 35.28|below|`1068,728,151,68`|
|`docAdmin`|Ddocs|37.08 / 36.02|35.33 / 34.62|below|`1068,728,151,68`|
|`docList`|Ddocs|37.02 / 35.95|35.28 / 34.56|below|`1068,728,151,68`|
|mdocs|Ddocs|34.75 / 33.76|32.94 / 32.32|below|`1068,728,151,68`|
|docssearch|Dquery|36.30 / 35.12|34.04 / 33.24|below|`1083,728,151,68`|
|focus|Dfocus|37.31 / 36.30|35.54 / 34.88|below|`1068,728,151,68`|
|hover|Dhover|37.58 / 36.55|35.81 / 35.14|below|`1068,728,151,68`|
|filter|Dfilter|37.67 / 36.63|35.99 / 35.32|below|`1068,728,151,68`|
|written|Dwrite|54.31 / 53.93|53.30 / 53.04|below|`106,225,803,45` + `621,845,624,55`|
|draft|Dwrite|52.91 / 52.45|50.61 / 50.22|below|`106,225,803,45` + `621,845,624,55`|
|`privateDoc`|Ddraft|52.40 / 51.82|50.53 / 50.04|below|`106,225,803,45`|
|`ownBlank`|Dblank|52.95 / 52.56|52.27 / 51.97|below|`106,225,803,45`|
|blank|Dblank|55.26 / 54.89|54.51 / 54.23|below|`106,225,803,45`|
|`privateBlank`|Dblank|52.96 / 52.57|52.29 / 51.98|below|`106,225,803,45`|
|link|`DlinkTop`|52.27 / 51.78|50.80 / 50.53|below|`106,225,803,45` + `621,845,624,55`|
|`linkEdit`|`DlinkTop`|52.47 / 51.91|50.06 / 49.69|below|`106,225,803,45` + `621,845,624,55`|
|style|Dstyle|50.68 / 50.12|46.63 / 46.23|below|`106,225,803,45` + `621,845,624,55`|
|more|Dmore|52.54 / 52.10|50.65 / 50.32|below|`106,225,803,45` + `621,845,624,55` + `1169,513,224,38`|
|`archWritten`|Dconfirm|1.99 / 1.51|6.74 / 5.00|below|`106,225,803,45` + `621,845,624,55`|
|`ownHistory`|Dhistory|10.17 / 10.06|9.84 / 9.76|below|`488,506,535,156`|
|use|Dofficial|53.26 / 52.81|51.30 / 50.94|below|`106,225,803,45` + `621,706,624,153`|
|`wikiGlobal`|Dwiki|50.96 / 49.39|51.92 / 50.48|below|dock only|
|article|Dwiki|50.99 / 49.39|51.92 / 50.46|below|dock only|
|read|Dwiki|51.14 / 49.67|52.23 / 50.84|below|dock only|
|`memberWiki`|Dwiki|46.32 / 45.38|47.36 / 46.39|below|dock only|
|`memberArticle`|Dwiki|45.79 / 44.86|46.86 / 45.91|below|dock only|
|editor|Dwiki|49.94 / 48.21|50.88 / 49.31|below|dock only|
|edited|Dwiki|49.65 / 47.89|50.55 / 48.98|below|dock only|
|`orgWiki`|Dwiki|50.78 / 49.24|51.80 / 50.38|below|dock only|
|source|Dsource|49.43 / 48.16|51.00 / 49.70|below|dock only|
|pinned|Dsource|49.40 / 48.01|51.02 / 49.65|below|dock only|
|`badSource`|Dsource|49.88 / 48.39|51.51 / 50.02|below|dock only|
|edit|Dedit|43.09 / 41.93|44.31 / 43.43|below|dock only|
|`orgEdit`|Dedit|46.28 / 45.24|47.53 / 46.73|below|dock only|
|editorial|Dedit|47.26 / 46.31|48.72 / 47.94|below|dock only|
|hide|Dhide|3.19 / 2.60|13.00 / 10.91|below|dock only|
|publish|Dpublish|1.07 / 0.47|10.21 / 8.02|below|dock only|
|schedule|Dlaunch|59.93 / 58.45|61.14 / 59.89|below|`136,528,171,44`|
|current|Dintel|38.01 / 37.45|38.43 / 37.91|below|`995,148,184,44`|
|`currentFactors`|Dfactor|30.53 / 29.79|32.05 / 31.42|below|dock only|
|changes|Dfactor|44.65 / 43.81|46.11 / 45.26|below|dock only|
|retracted|Datt|71.70 / 70.69|73.17 / 72.27|below|dock only|
|att|Datt|71.97 / 70.66|73.34 / 72.19|below|dock only|
|`ownerAtt`|Datt|71.68 / 70.59|73.02 / 72.14|below|dock only|
|`attAdmin`|Datt|71.18 / 70.04|72.53 / 71.57|below|dock only|
|yes|Danswer|4.96 / 4.08|22.62 / 19.34|below|`811,310,181,44`|
|`historySelected`|Danswer|4.72 / 3.81|20.23 / 17.30|below|`811,310,181,44`|
|`renewSelected`|`DrenewNow`|1.25 / 0.50|18.49 / 15.50|below|`916,377,80,34` + `916,448,80,34` + `916,519,80,34`|
|ni|Dnet|42.78 / 42.02|43.65 / 42.91|below|`1246,148,153,44` + `763,283,308,139`|
|net|Dnet|42.77 / 42.01|43.66 / 42.91|below|`1246,148,153,44` + `763,283,308,139`|
|hill|Dnet|42.81 / 42.03|43.67 / 42.92|below|`1246,148,153,44` + `763,283,308,139`|
|send|Dnet|43.37 / 42.66|44.27 / 43.55|below|`1246,148,153,44` + `763,283,308,139`|
|plant|Dplant|61.51 / 60.23|62.98 / 61.89|below|`1261,179,138,44` + `106,249,783,259` + `135,641,41,40` + `188,656,197,25`|
|`senderPlant`|Dplant|61.55 / 60.28|63.03 / 61.95|below|`1261,179,138,44` + `106,249,783,259` + `135,641,41,40` + `188,656,197,25`|
|`plantIndirect`|Dplant|61.51 / 60.25|62.97 / 61.90|below|`1261,179,138,44` + `106,249,783,259` + `135,641,41,40` + `188,656,197,25`|
|patterns|Dni|36.37 / 35.34|37.83 / 36.99|below|`1246,148,153,44` + `309,701,129,44`|
|`patternState`|Dni|36.38 / 35.35|37.82 / 36.98|below|`1246,148,153,44` + `309,701,129,44`|
|`patternCountry`|Dni|36.39 / 35.36|37.83 / 36.99|below|`1246,148,153,44` + `309,701,129,44`|
|`previousPattern`|Dni|36.38 / 35.35|37.82 / 36.98|below|`1246,148,153,44` + `309,701,129,44`|
|`patternRows`|Dlenses|36.42 / 35.61|37.46 / 36.66|below|`309,116,129,44`|
|`feedbackOpen`|Dfeedback|9.70 / 8.82|17.06 / 14.41|below|`1068,728,151,68`|
|`composeDocs`|Dcompose|9.70 / 8.82|17.06 / 14.41|below|`1068,728,151,68`|
|`feedbackType`|`DfeedbackType`|10.39 / 9.49|17.75 / 15.08|below|`1068,728,151,68`|
|`feedbackDetails`|Ddetails|19.84 / 18.77|25.39 / 22.79|below|`1068,728,151,68`|
|`docsBelow`|`DdocsBelow`|24.69 / 23.91|23.95 / 23.52|below|`1068,310,151,68`|
|`writtenBelow`|`DwriteBelow`|43.51 / 43.32|41.01 / 40.84|below|`621,570,624,153` + `621,777,624,123`|
|`scheduleBelow`|`DlaunchBelow`|68.15 / 66.72|68.90 / 67.63|below|dock only|
|`attBelow`|`DattBelow`|43.29 / 42.00|44.46 / 43.64|below|dock only|
|`plantBelow`|`DplantBelow`|57.34 / 56.04|58.59 / 57.45|below|`135,96,41,40` + `188,111,197,25` + `981,265,418,227` + `909,512,490,256`|
|`editBelow`|`DeditBelow`|42.00 / 41.45|43.05 / 42.57|below|dock only|

### App state register

The key resolves to both PNGs under shots/. The role is the bin/app persona, including triage with the added assessment grant for held and run. A page can have a scored default and unmatched dialogs. End means supplemental evidence. The tab, title or action identifies the capture, and the stored JSON gives exact inputs.

|Key|Route|Persona|Visible state or interaction|Comparison|
|---|---|---|---|---|
|`composeDocs`|`/documents`|owner|Send feedback|Dcompose|
|`docAdmin`|`/documents`|admin|Documents · Core Group Commitment Card|Ddocs|
|`docList`|`/documents`|`hopeOwner`|Documents · Core Group Commitment Card|Ddocs|
|docs|`/documents`|owner|Documents · Core Group Commitment Card|Ddocs|
|`docsBelow`|`/documents`|owner|Scroll 715px|`DdocsBelow`|
|`docsEnd`|`/documents`|owner|End of page|N/A · supplement|
|docsempty|`/documents`|owner|Input "zzzzzz"|N/A · no matching state|
|docssearch|`/documents`|owner|Search for vision with clear control|Dquery|
|`errorSend`|`/documents`|owner|Fetch interrupted|N/A · no matching state|
|`feedbackDetails`|`/documents`|owner|Context expanded|Ddetails|
|`feedbackOpen`|`/documents`|owner|Send feedback|Dfeedback|
|`feedbackType`|`/documents`|owner|Input "Show a larger preview."|`DfeedbackType`|
|filter|`/documents`|owner|Commitment|Dfilter|
|filtered|`/documents`|owner|Documents · Core Group Commitment Card · ?phase=1&format=pdf|Ddocs|
|focus|`/documents`|owner|Search focus|Dfocus|
|history|`/documents`|owner|History anchor|N/A · no matching state|
|hover|`/documents`|owner|Rail hover|Dhover|
|loadingdocs|`/documents`|owner|Loading fallback|N/A · no matching state|
|mdocs|`/documents`|member|Documents · Core Group Commitment Card|Ddocs|
|private|`/documents`|discovery|Documents · Your documents|N/A · no matching state|
|`privateEnd`|`/documents`|discovery|End of page|N/A · supplement|
|`privateHome`|`/documents`|discovery|Documents · Your documents|N/A · no matching state|
|response|`/documents`|owner|Response Card|Ddocs|
|template|`/documents`|owner|Core Group Commitment Card|Ddocs|
|choose|`/documents/church`|owner|New from template|N/A · no design screen|
|church|`/documents/church`|owner|Church documents · No church documents yet|N/A · no design screen|
|copies|`/documents/church`|owner|Church documents|N/A · no design screen|
|`copiesEnd`|`/documents/church`|owner|End of page|N/A · supplement|
|`hopeDocs`|`/documents/church`|`hopeOwner`|Church documents|N/A · no design screen|
|`listAdmin`|`/documents/church`|admin|Church documents · No church documents yet|N/A · no design screen|
|loadingchurch|`/documents/church`|owner|Loading fallback|N/A · no design screen|
|mchurch|`/documents/church`|member|Church documents · No church documents yet|N/A · no design screen|
|refused|`/documents/church`|discovery|Redirect to personal Documents|N/A · no design screen|
|upload|`/documents/church`|owner|Upload a file|N/A · no design screen|
|`uploadCorrupt`|`/documents/church`|owner|Invalid PNG content refused|N/A · no design screen|
|`uploadEmpty`|`/documents/church`|owner|Zero-byte file refused|N/A · no design screen|
|`uploadFail`|`/documents/church`|owner|Connection lost before upload, retry available|N/A · no design screen|
|`uploadLarge`|`/documents/church`|owner|File larger than 10 MB refused|N/A · no design screen|
|`uploadMacro`|`/documents/church`|owner|Macro-enabled extension refused|N/A · no design screen|
|`uploadReady`|`/documents/church`|owner|PNG selected and document name offered|N/A · no design screen|
|`uploadSaving`|`/documents/church`|owner|Checking and saving after transfer|N/A · no design screen|
|`uploadType`|`/documents/church`|owner|Unsupported type|N/A · no design screen|
|`uploadUnconfirmed`|`/documents/church`|owner|Confirmation interrupted after transfer, retry available|N/A · no design screen|
|archive|`/documents/church/archived`|owner|Archived documents · No archived documents|N/A · no design screen|
|`archiveFull`|`/documents/church/archived`|`hopeOwner`|Empty before archive action|N/A · no design screen|
|archived|`/documents/church/archived`|owner|Archived documents|N/A · no design screen|
|`hopeArchive`|`/documents/church/archived`|`hopeOwner`|Archived documents · No archived documents|N/A · no design screen|
|`badDoc`|`/documents/church/[documentId]`|owner|Missing or unavailable record|N/A · no design screen|
|card|`/documents/church/[documentId]`|owner|Core Group Commitment Card · My commitment|N/A · no design screen|
|`cardEnd`|`/documents/church/[documentId]`|owner|End of page|N/A · supplement|
|compare|`/documents/church/[documentId]`|owner|Compare with template|N/A · no design screen|
|confirm|`/documents/church/[documentId]`|owner|Archive|N/A · no design screen|
|delete|`/documents/church/[documentId]`|owner|Delete|N/A · no design screen|
|insert|`/documents/church/[documentId]`|owner|Insert block|N/A · no design screen|
|layout|`/documents/church/[documentId]`|owner|Page setup|N/A · no design screen|
|legal|`/documents/church/[documentId]`|`hopeOwner`|Conflict of Interest Policy · Conflict of Interest Policy|N/A · no design screen|
|locked|`/documents/church/[documentId]`|owner|Core Group Commitment Card|N/A · no design screen|
|mcard|`/documents/church/[documentId]`|member|Core Group Commitment Card|N/A · no design screen|
|preview|`/documents/church/[documentId]`|owner|Preview|N/A · no design screen|
|`readOnly`|`/documents/church/[documentId]`|member|Core Group Commitment Card|N/A · no design screen|
|tag|`/documents/church/[documentId]`|owner|Tag|N/A · no design screen|
|versions|`/documents/church/[documentId]`|owner|Version history|N/A · no design screen|
|`archWritten`|`/documents/written/[documentId]`|owner|More actions → Archive document|Dconfirm|
|`badWrite`|`/documents/written/[documentId]`|owner|Missing or unavailable record|N/A · no matching state|
|blank|`/documents/written/[documentId]`|owner|New document|Dblank|
|block|`/documents/written/[documentId]`|owner|Insert block|N/A · no matching state|
|`deniedDoc`|`/documents/written/[documentId]`|member|QA welcome letter|N/A · no matching state|
|draft|`/documents/written/[documentId]`|owner|Input "Statement of faith (2027 revision|Dwrite|
|link|`/documents/written/[documentId]`|owner|Link|`DlinkTop`|
|`linkEdit`|`/documents/written/[documentId]`|owner|Link popover|`DlinkTop`|
|loadingwritten|`/documents/written/[documentId]`|owner|Loading fallback|N/A · no matching state|
|more|`/documents/written/[documentId]`|owner|More actions|Dmore|
|`ownBlank`|`/documents/written/[documentId]`|discovery|New document|Dblank|
|`ownHistory`|`/documents/written/[documentId]`|discovery|Version history|Dhistory|
|`ownMenu`|`/documents/written/[documentId]`|discovery|More actions|N/A · no matching state|
|`ownPreview`|`/documents/written/[documentId]`|discovery|Preview|N/A · no matching state|
|`privateBlank`|`/documents/written/[documentId]`|discovery|New document|Dblank|
|`privateDoc`|`/documents/written/[documentId]`|discovery|Notes on my calling|Ddraft|
|`saveFail`|`/documents/written/[documentId]`|owner|Written title retained after lost save, Retry offered|N/A · no matching state|
|`savedPreview`|`/documents/written/[documentId]`|discovery|Preview|N/A · no matching state|
|style|`/documents/written/[documentId]`|owner|Text style|Dstyle|
|use|`/documents/written/[documentId]`|owner|Core values designation|Dofficial|
|written|`/documents/written/[documentId]`|owner|QA welcome letter|Dwrite|
|`writtenBelow`|`/documents/written/[documentId]`|owner|Scroll 275px|`DwriteBelow`|
|`writtenMember`|`/documents/written/[documentId]`|member|QA welcome letter|N/A · no matching state|
|article|`/wiki/[[...slug]]`|owner|Planning Your Vision Meeting · Start with the End in Mind|Dwiki|
|`badSource`|`/wiki/[[...slug]]`|owner|Source menu|Dsource|
|`badWiki`|`/wiki/[[...slug]]`|owner|Missing or unavailable record|N/A · no matching state|
|crawler|`/wiki/[[...slug]]`|owner|Crawler excerpt|N/A · no matching state|
|`discoveryWiki`|`/wiki/[[...slug]]`|discovery|Discovery reading progress|N/A · no matching state|
|edit|`/wiki/[[...slug]]`|sending|Edit Collections: Handling Cash and Checks|Dedit|
|`editBelow`|`/wiki/[[...slug]]`|sending|Scroll 380px|`DeditBelow`|
|`editEnd`|`/wiki/[[...slug]]`|sending|End of page|N/A · supplement|
|edited|`/wiki/[[...slug]]`|sending|Collections: Handling Cash and Checks · Guiding Principles|Dwiki|
|editor|`/wiki/[[...slug]]`|sending|Planning Your Vision Meeting · Start with the End in Mind|Dwiki|
|editorial|`/wiki/[[...slug]]`|network|Open /edit from article|Dedit|
|`errorSearch`|`/wiki/[[...slug]]`|owner|Fetch interrupted|N/A · no matching state|
|hide|`/wiki/[[...slug]]`|`graceOwner`|Open /edit → Hide this source|Dhide|
|`memberArticle`|`/wiki/[[...slug]]`|member|Counting Procedures (revised) · Counting Principles|Dwiki|
|`memberWiki`|`/wiki/[[...slug]]`|member|Planning Your Vision Meeting · Suggested tasks|Dwiki|
|nwiki|`/wiki/[[...slug]]`|network|Wiki · Harvest Network (QA)'s articles|N/A · no matching state|
|`openWiki`|`/wiki/[[...slug]]`|owner|Input "vision"|N/A · no matching state|
|`orgEdit`|`/wiki/[[...slug]]`|`graceOwner`|Open /edit from article|Dedit|
|`orgWiki`|`/wiki/[[...slug]]`|`graceOwner`|Planning Your Vision Meeting · Suggested tasks|Dwiki|
|pinned|`/wiki/[[...slug]]`|`graceOwner`|Source menu|Dsource|
|publish|`/wiki/[[...slug]]`|sending|Publish confirmation|Dpublish|
|read|`/wiki/[[...slug]]`|owner|Counting Procedures (revised) · Counting Principles|Dwiki|
|sedit|`/wiki/[[...slug]]`|sending|New article · Article|N/A · no matching state|
|source|`/wiki/[[...slug]]`|owner|Source menu|Dsource|
|swiki|`/wiki/[[...slug]]`|sending|Wiki · Grace Church (QA)'s articles|N/A · no matching state|
|wiki|`/wiki/[[...slug]]`|owner|Wiki · Continue reading|N/A · no matching state|
|`wikiEnd`|`/wiki/[[...slug]]`|owner|End of page|N/A · supplement|
|`wikiGlobal`|`/wiki/[[...slug]]`|owner|Planning Your Vision Meeting · Start with the End in Mind · ?source=global|Dwiki|
|`wikiIndexError`|`/wiki/[[...slug]]`|sending|Wiki · This article is not available|N/A · no matching state|
|`wikiNew`|`/wiki/[[...slug]]`|network|New article · Article|N/A · no matching state|
|`wikiSaveError`|`/wiki/[[...slug]]`|sending|Article draft save interrupted|N/A · no matching state|
|`wikiSteps`|`/wiki/[[...slug]]`|`graceOwner`|Planning Your Vision Meeting · Suggested tasks|N/A · no matching state|
|wikiempty|`/wiki/[[...slug]]`|owner|Input "zzzzzz"|N/A · no matching state|
|wikiopen|`/wiki/[[...slug]]`|owner|Input ""|N/A · no matching state|
|wikisearch|`/wiki/[[...slug]]`|owner|Input "vision"|N/A · no matching state|
|date|`/launch`|owner|Set Launch Sunday|N/A · no matching state|
|goal|`/launch`|owner|Set goal|N/A · no matching state|
|launch|`/launch`|owner|Launch plan No date · No launch date yet|N/A · context Dlaunch|
|`launchAdmin`|`/launch`|admin|Launch plan No date · No launch date yet|N/A · context Dlaunch|
|`launchCorrect`|`/launch`|owner|Correct Launch Sunday dialog|N/A · no matching state|
|`launchCount`|`/launch`|owner|Yes reveals guest count|N/A · no matching state|
|`launchDebrief`|`/launch`|owner|Launched header after recording|N/A · no matching state|
|`launchDraft`|`/launch`|owner|Debrief before guest answer|N/A · no matching state|
|`launchDue`|`/launch`|owner|Launch Sunday passed, recording available|N/A · no matching state|
|`launchEnd`|`/launch`|owner|End of page|N/A · supplement|
|`launchError`|`/launch`|owner|Debrief submission without guest answer|N/A · no matching state|
|`launchGuest`|`/launch`|owner|Guest entry with no named guests|N/A · no matching state|
|`launchHistory`|`/launch`|owner|Show history|N/A · no matching state|
|`launchMatch`|`/launch`|owner|Guest matches for Ma|N/A · no matching state|
|`launchNamed`|`/launch`|owner|Named guest after submission|N/A · no matching state|
|`launchNoDate`|`/launch`|owner|Missing date validation|N/A · no matching state|
|`launchPreview`|`/launch`|owner|Summary preview|N/A · no matching state|
|`launchRecord`|`/launch`|owner|Record Launch Sunday dialog|N/A · no matching state|
|`launchRevise`|`/launch`|owner|Correct debrief form|N/A · no matching state|
|`launchSubmitted`|`/launch`|owner|Submitted debrief and milestones|N/A · no matching state|
|`launchSummary`|`/launch`|owner|Summary draft|N/A · no matching state|
|loadinglaunch|`/launch`|owner|Loading fallback|N/A · no matching state|
|milestone|`/launch`|`hopeEmpty`|Set-up equipment on site|N/A · no matching state|
|mlaunch|`/launch`|member|Launch plan No date · No launch date yet|N/A · context Dlaunch|
|move|`/launch`|`hopeEmpty`|Move date|N/A · no matching state|
|postpone|`/launch`|`hopeEmpty`|Postpone|N/A · no matching state|
|schedule|`/launch`|`hopeEmpty`|Launch plan Scheduled · Before the launch window|Dlaunch|
|`scheduleBelow`|`/launch`|`hopeEmpty`|Scroll 1000px|`DlaunchBelow`|
|`scheduleEnd`|`/launch`|`hopeEmpty`|End of page|N/A · supplement|
|team|`/launch`|`hopeOwner`|Launch plan No date · No launch date yet|N/A · context Dlaunch|
|changes|`/intelligence`|owner|Strength, citation and change since previous run at 710 px|Dfactor|
|citation|`/intelligence`|owner|Open saved Vision meeting evidence|N/A · no matching state|
|`citationError`|`/intelligence`|owner|Evidence fetch interrupted|N/A · no matching state|
|current|`/intelligence`|owner|Published assessment, main focus and two supporting findings|Dintel|
|`currentCriteria`|`/intelligence`|owner|Lower factors and phase criteria|N/A · no matching state|
|`currentEnd`|`/intelligence`|owner|Assessment end|N/A · supplement|
|`currentFactors`|`/intelligence`|owner|Published assessment, strengths, changes and factors at 710 px|Dfactor|
|`currentMember`|`/intelligence`|member|Member denial with a published assessment|N/A · no matching state|
|failure|`/intelligence`|owner|Plant Intelligence · Your first assessment couldn't be prepared ye|N/A · context Dintel|
|intel|`/intelligence`|owner|Plant Intelligence · Your first Phase 1 · Core group assessment is|N/A · context Dintel|
|later|`/intelligence`|owner|Plant Intelligence · Your first assessment couldn't be prepared ye|N/A · context Dintel|
|loadingintel|`/intelligence`|owner|Loading fallback|N/A · no matching state|
|mintel|`/intelligence`|member|Plant Intelligence · Plant Intelligence is for Owners and Admins|N/A · no matching state|
|rating|`/intelligence`|owner|Not useful selected, comment editor|N/A · no matching state|
|`ratingError`|`/intelligence`|owner|Edited comment save interrupted|N/A · no matching state|
|`ratingSave`|`/intelligence`|owner|Comment saved with Edit comment|N/A · no matching state|
|declare|`/intelligence/journey`|owner|Declare phase|N/A · no design screen|
|journey|`/intelligence/journey`|owner|Plant Intelligence · Phase 1|N/A · no design screen|
|`journeyEnd`|`/intelligence/journey`|owner|End of page|N/A · supplement|
|loadingjourney|`/intelligence/journey`|owner|Loading fallback|N/A · no design screen|
|`memberJourney`|`/intelligence/journey`|member|Plant Intelligence · The journey is for Owners and Admins|N/A · no design screen|
|phase|`/intelligence/journey`|owner|Change phase|N/A · no design screen|
|`historyEnd`|`/intelligence/trends`|owner|Per-assessment alerts at end|N/A · supplement|
|`historyResults`|`/intelligence/trends`|owner|Three published dates and a measured trend|N/A · no design screen|
|loadingtrends|`/intelligence/trends`|owner|Loading fallback|N/A · no design screen|
|`memberTrends`|`/intelligence/trends`|member|Plant Intelligence · Plant Intelligence is for Owners and Admins|N/A · no design screen|
|`trendAlerts`|`/intelligence/trends`|owner|Two watch alerts with measured evidence|N/A · no design screen|
|trends|`/intelligence/trends`|owner|Plant Intelligence · Trends|N/A · no design screen|
|answer|`/intelligence/attestations`|owner|First answer, no selection|N/A · context Danswer|
|`answerEdit`|`/intelligence/attestations`|owner|Current Yes with edited detail|N/A · context Danswer|
|att|`/intelligence/attestations`|owner|Plant Intelligence · Prayer|Datt|
|`attAdmin`|`/intelligence/attestations`|admin|Plant Intelligence · Prayer|Datt|
|`attBelow`|`/intelligence/attestations`|owner|Scroll 580px|`DattBelow`|
|candidate|`/intelligence/attestations`|owner|Record a candidate|N/A · no matching state|
|`historySelected`|`/intelligence/attestations`|owner|Yes selected after retraction, detail filled|Danswer|
|loadingatt|`/intelligence/attestations`|owner|Loading fallback|N/A · no matching state|
|matt|`/intelligence/attestations`|member|Plant Intelligence · Attestations are for Owners and Admins|N/A · no matching state|
|`memberAtt`|`/intelligence/attestations`|member|Plant Intelligence · Attestations are for Owners and Admins|N/A · no matching state|
|`ownerAtt`|`/intelligence/attestations`|owner|Saved Yes|Datt|
|renew|`/intelligence/attestations`|owner|Renew monthly answers → Initial|N/A · context Drenew|
|`renewSelected`|`/intelligence/attestations`|owner|Renew monthly answers → Both prayer answers Yes|`DrenewNow`|
|`renewSaving`|`/intelligence/attestations`|owner|Renew monthly answers → Save pending|N/A · context `DrenewNow`|
|`renewFailed`|`/intelligence/attestations`|owner|Renew monthly answers → Both writes interrupted|N/A · context `DrenewNow`|
|`renewSaved`|`/intelligence/attestations`|owner|Renew monthly answers → Both rows saved|N/A · context `DrenewNow`|
|retracted|`/intelligence/attestations`|owner|Retracted|Datt|
|`signalHistory`|`/intelligence/attestations`|owner|Retracted answer and superseded Yes, no selection|N/A · context Danswer|
|update|`/intelligence/attestations`|owner|Current Yes unchanged|N/A · context Danswer|
|yes|`/intelligence/attestations`|owner|Answer: Prayer leader assigned → Yes|Danswer|
|assess|`/assessment-review`|owner|Assessment review · Assessment review needs an operator grant|N/A · no design screen|
|closed|`/assessment-review`|triage|Operator list after failures|N/A · no design screen|
|held|`/assessment-review`|triage|Assessment review|N/A · no design screen|
|operator|`/assessment-review`|triage|Assessment review · Assessment review needs an operator grant|N/A · no design screen|
|`badRun`|`/assessment-review/[runId]`|triage|Missing or unavailable record|N/A · no design screen|
|`deniedRun`|`/assessment-review/[runId]`|owner|Assessment run · Assessment review needs an operator grant|N/A · no design screen|
|mattend|`/assessment-review/[runId]`|member|Assessment run · Assessment review needs an operator grant|N/A · no design screen|
|run|`/assessment-review/[runId]`|triage|Harvest Point (QA) · Cause|N/A · no design screen|
|hill|`/network`|`hillOwner`|Hill Country Network (QA) · Church plants|Dnet|
|net|`/network`|network|Harvest Network (QA) · Church plants|Dnet|
|ni|`/network`|network|Harvest Network (QA) · Church plants|Dnet|
|`noNet`|`/network`|owner|This page is not available|N/A · no matching state|
|send|`/network`|sending|Grace Church (QA) · Your church plants|Dnet|
|active|`/network/intelligence`|network|Network Intelligence · Whole portfolio|N/A · context Dni|
|country|`/network/intelligence`|network|Network Intelligence · United States · ?level=country|N/A · context Dni|
|`emptyAssess`|`/network/intelligence`|`hillOwner`|Network Intelligence · Network Intelligence hasn't run yet · ?level=region|N/A · context Dni|
|`errorRefresh`|`/network/intelligence`|network|Fetch interrupted|N/A · no matching state|
|`missingRun`|`/network/intelligence`|network|Page not found · ?run=00000000-0000-4000-8000-000000000000|N/A · no matching state|
|`niRun`|`/network/intelligence`|network|Refresh|N/A · context Dni|
|nintel|`/network/intelligence`|network|Network Intelligence · Network Intelligence hasn't run yet|N/A · context Dni|
|`patternCountry`|`/network/intelligence`|network|United States group with shared concern · ?level=country|Dni|
|`patternEnd`|`/network/intelligence`|network|Earlier runs selector · ?level=portfolio|N/A · supplement|
|`patternRated`|`/network/intelligence`|network|Useful selected · ?level=portfolio|N/A · no matching state|
|`patternRegion`|`/network/intelligence`|network|Unresolved geography with five linked rows · ?level=region|N/A · no matching state|
|`patternRows`|`/network/intelligence`|network|Concern detail, rating and five plant links at 585 px · ?level=portfolio|Dlenses|
|`patternSaveError`|`/network/intelligence`|network|Network rating interrupted · ?level=portfolio|N/A · no matching state|
|`patternState`|`/network/intelligence`|network|Texas group with shared concern · ?level=state|Dni|
|patterns|`/network/intelligence`|network|Five sharing plants, Vision Casting concern · ?level=portfolio|Dni|
|portfolio|`/network/intelligence`|network|Network Intelligence · Whole portfolio · ?level=portfolio|N/A · context Dni|
|`portfolioEnd`|`/network/intelligence`|network|End of page · ?level=portfolio|N/A · supplement|
|`previousPattern`|`/network/intelligence`|network|Earlier assessment run selected · ?level=portfolio&run=7c9f089b-1635-4c22-b23f-a7054b95b569|Dni|
|region|`/network/intelligence`|network|Network Intelligence · Region unresolved · ?level=region|N/A · context Dni|
|scope|`/network/intelligence`|sending|Grace Church (QA) Intelligence · Grace Church (QA) Intelligence hasn't run yet|N/A · context Dni|
|state|`/network/intelligence`|network|Network Intelligence · Texas · ?level=state|N/A · context Dni|
|`badPlant`|`/network/plants/[plantId]`|network|Missing or unavailable record|N/A · no matching state|
|plant|`/network/plants/[plantId]`|network|Harvest Point (QA) · Health|Dplant|
|`plantBelow`|`/network/plants/[plantId]`|network|Scroll 545px|`DplantBelow`|
|`plantEnd`|`/network/plants/[plantId]`|network|End of page|N/A · supplement|
|`plantIndirect`|`/network/plants/[plantId]`|`hillOwner`|Harvest Point (QA) · Health|Dplant|
|`senderPlant`|`/network/plants/[plantId]`|sending|Harvest Point (QA) · Health|Dplant|
|churches|`/network/sending-churches`|network|Sending churches · Linked sending churches|N/A · no design screen|
|`restrictedRoster`|`/network/sending-churches`|sending|This page is not available|N/A · no design screen|
|roster|`/network/sending-churches`|`hillOwner`|Sending churches · Linked sending churches|N/A · no design screen|
|`badLinked`|`/network/sending-churches/[churchId]`|network|Missing or unavailable record|N/A · no design screen|
|linked|`/network/sending-churches/[churchId]`|`hillOwner`|Grace Austin (QA) · Church plants|N/A · no design screen|
|add|`/organization/pipeline`|`graceOwner`|Add person|N/A · no design screen|
|`adminPipeline`|`/organization/pipeline`|`graceAdmin`|Pipeline · Sending goals|N/A · no design screen|
|orgadmin|`/organization/pipeline`|`graceAdmin`|Pipeline · Sending goals|N/A · no design screen|
|pipeline|`/organization/pipeline`|`graceOwner`|Pipeline · Sending goals|N/A · no design screen|
|`pipelineEnd`|`/organization/pipeline`|`graceOwner`|End of page|N/A · supplement|
|restricted|`/organization/pipeline`|`graceMember`|Pipeline · Sending goals|N/A · no design screen|
|retired|`/organization/pipeline`|`graceOwner`|Pipeline · No one is retired · ?view=retired|N/A · no design screen|
|staff|`/organization/pipeline`|`graceStaff`|Pipeline · Sending goals|N/A · no design screen|
|stages|`/organization/pipeline`|`graceOwner`|Edit stages|N/A · no design screen|
|stale|`/organization/pipeline`|`graceOwner`|Pipeline · Sending goals · ?stale=1|N/A · no design screen|
|target|`/organization/pipeline`|`graceOwner`|Add goal|N/A · no design screen|
|`badPerson`|`/organization/pipeline/[personId]`|`graceOwner`|Missing or unavailable record|N/A · no design screen|
|change|`/organization/pipeline/[personId]`|`graceOwner`|Move stage|N/A · no design screen|
|conversation|`/organization/pipeline/[personId]`|`graceOwner`|Log conversation|N/A · no design screen|
|correct|`/organization/pipeline/[personId]`|`graceOwner`|Correct|N/A · no design screen|
|`editPerson`|`/organization/pipeline/[personId]`|`graceOwner`|Edit|N/A · no design screen|
|external|`/organization/pipeline/[personId]`|`graceOwner`|Record outside assessment|N/A · no design screen|
|invite|`/organization/pipeline/[personId]`|`graceOwner`|Invitation pending|N/A · no design screen|
|person|`/organization/pipeline/[personId]`|`graceOwner`|Jordan Reyes · Details|N/A · no design screen|
|`personEnd`|`/organization/pipeline/[personId]`|`graceOwner`|End of page|N/A · supplement|
|remove|`/organization/pipeline/[personId]`|`graceOwner`|Remove on request|N/A · no design screen|
|retire|`/organization/pipeline/[personId]`|`graceOwner`|Retire|N/A · no design screen|
|director|`/organization/pipeline/programs`|`graceDirector`|Pipeline · Church planting residency|N/A · no design screen|
|`listStaff`|`/organization/pipeline/programs`|`graceStaff`|Pipeline · Church planting residency|N/A · no design screen|
|programs|`/organization/pipeline/programs`|`graceOwner`|Pipeline · Church planting residency|N/A · no design screen|
|`blankProgram`|`/organization/pipeline/programs/new`|`graceOwner`|Blank|N/A · no design screen|
|new|`/organization/pipeline/programs/new`|`graceOwner`|New program · Stages|N/A · no design screen|
|`newEnd`|`/organization/pipeline/programs/new`|`graceOwner`|End of page|N/A · supplement|
|`badProgram`|`/organization/pipeline/programs/[programId]`|`graceOwner`|Missing or unavailable record|N/A · no design screen|
|`deniedProgram`|`/organization/pipeline/programs/[programId]`|`graceMember`|Church planting residency · Plan|N/A · no design screen|
|details|`/organization/pipeline/programs/[programId]`|`graceDirector`|Church planting residency · Plan|N/A · no design screen|
|`enrollNew`|`/organization/pipeline/programs/[programId]`|`graceOwner`|Enroll|N/A · no design screen|
|program|`/organization/pipeline/programs/[programId]`|`graceOwner`|Church planting residency · Plan|N/A · no design screen|
|`programEnd`|`/organization/pipeline/programs/[programId]`|`graceOwner`|End of page|N/A · supplement|
|`badEnroll`|`/organization/pipeline/programs/enrollments/[enrollmentId]`|`graceOwner`|Missing or unavailable record|N/A · no design screen|
|`deniedEnroll`|`/organization/pipeline/programs/enrollments/[enrollmentId]`|`graceMember`|This page is not available|N/A · no design screen|
|enroll|`/organization/pipeline/programs/enrollments/[enrollmentId]`|`graceOwner`|Casey Lee · Enrollment|N/A · no design screen|
|`enrollEnd`|`/organization/pipeline/programs/enrollments/[enrollmentId]`|`graceOwner`|End of page|N/A · supplement|
|manage|`/organization/pipeline/programs/enrollments/[enrollmentId]`|`graceOwner`|Casey Lee · Enrollment|N/A · no design screen|
|csv|`/organization/pipeline/import`|`graceOwner`|CSV preview|N/A · no design screen|
|decline|`/organization/pipeline/import`|`graceStaff`|This page is not available|N/A · no design screen|
|import|`/organization/pipeline/import`|`graceOwner`|Import people · Choose a file|N/A · no design screen|
|`importError`|`/organization/pipeline/import`|`graceOwner`|CSV preview|N/A · no design screen|
|dup|`/organization/pipeline/duplicates`|`graceOwner`|Possible duplicates · No possible duplicates|N/A · no design screen|
|`dupBlocked`|`/organization/pipeline/duplicates`|`graceOwner`|Both records linked to accounts, merge blocked|N/A · no design screen|
|`dupCompare`|`/organization/pipeline/duplicates`|`graceOwner`|Survivor chosen, conflicting name unresolved|N/A · no design screen|
|`dupEqual`|`/organization/pipeline/duplicates`|`graceOwner`|No field differences, survivor selected|N/A · no design screen|
|`dupError`|`/organization/pipeline/duplicates`|`graceOwner`|Review fetch interrupted|N/A · no design screen|
|`dupMergeError`|`/organization/pipeline/duplicates`|`graceOwner`|Merge submission interrupted|N/A · no design screen|
|`dupMerged`|`/organization/pipeline/duplicates`|`graceOwner`|Merge succeeded with Undo merge|N/A · no design screen|
|`dupOpen`|`/organization/pipeline/duplicates`|`graceOwner`|Review open, compare stages and staff|N/A · no design screen|
|`dupPairs`|`/organization/pipeline/duplicates`|`graceOwner`|Same email pair|N/A · no design screen|
|`dupReady`|`/organization/pipeline/duplicates`|`graceOwner`|Survivor name chosen, merge enabled|N/A · no design screen|
|`dupUndo`|`/organization/pipeline/duplicates`|`graceOwner`|Merge undone|N/A · no design screen|
|duplicate|`/organization/pipeline/duplicates`|`graceOwner`|Possible duplicates · No possible duplicates|N/A · no design screen|
|unavailable|`/organization/pipeline/duplicates`|`graceStaff`|This page is not available|N/A · no design screen|
|denied|`/organization/pipeline/export/denied`|`graceOwner`|You don’t have access to export the pipeline|N/A · no design screen|
|inbox|`/organization/reviews`|`graceOwner`|Sent for review|N/A · no design screen|
|`memberList`|`/organization/reviews`|`graceMember`|Sent for review · Nothing sent to you yet|N/A · no design screen|
|reviewer|`/organization/reviews`|`graceDirector`|Sent for review · Nothing sent to you yet|N/A · no design screen|
|reviews|`/organization/reviews`|`graceOwner`|Sent for review · Nothing sent to you yet|N/A · no design screen|
|sent|`/organization/reviews`|sending|Sent for review · Nothing sent to you yet|N/A · no design screen|
|`staffReview`|`/organization/reviews`|`graceStaff`|Sent for review · Nothing sent to you yet|N/A · no design screen|
|`badReview`|`/organization/reviews/[reviewId]`|`graceOwner`|Missing or unavailable record|N/A · no design screen|
|`deniedReview`|`/organization/reviews/[reviewId]`|`graceMember`|This page is not available|N/A · no design screen|
|review|`/organization/reviews/[reviewId]`|`graceOwner`|Planning|N/A · no design screen|
|`wrongReview`|`/organization/reviews/[reviewId]`|`graceMember`|This page is not available|N/A · no design screen|
|assigned|`/my-residency`|resident|My residency · Church planting residency|N/A · no design screen|
|ended|`/my-residency`|`endedResident`|My residency · You’re no longer linked to a residency|N/A · no design screen|
|`noResidency`|`/my-residency`|owner|This page is not available|N/A · no design screen|
|resident|`/my-residency`|resident|My residency · Church planting residency|N/A · no design screen|
|`residentEnd`|`/my-residency`|resident|End of page|N/A · supplement|
|`badReading`|`/my-residency/reading/[readingId]`|resident|Missing or unavailable record|N/A · no design screen|
|inactive|`/my-residency/reading/[readingId]`|`endedResident`|Reading · This reading isn’t available|N/A · no design screen|
|reading|`/my-residency/reading/[readingId]`|resident|Planning Your Vision Meeting|N/A · no design screen|
|`disco2`|`/my-discovery`|`discoverySender`|Welcome, Nico · Foundations|N/A · no design screen|
|discovery|`/my-discovery`|discovery|Welcome, Jo · Foundations|N/A · no design screen|
|`discoveryEnd`|`/my-discovery`|discovery|End of page|N/A · supplement|
|initial|`/my-discovery`|resident|Welcome, Casey · Your residency with Grace Austin (QA)|N/A · no design screen|
|`noDiscovery`|`/my-discovery`|owner|Landing redirect to Overview|N/A · no design screen|
|compose|`/feedback`|owner|Send feedback|N/A · no matching state|
|feedback|`/feedback`|owner|Sent feedback · You have not sent feedback yet|N/A · no matching state|
|mine|`/feedback`|owner|Sent feedback|N/A · no matching state|
|`badItem`|`/feedback/[feedbackId]`|owner|Missing or unavailable record|N/A · no design screen|
|item|`/feedback/[feedbackId]`|owner|Feedback|N/A · no design screen|
|other|`/feedback/[feedbackId]`|member|Feedback · There is no feedback here|N/A · no design screen|
|`noTriage`|`/feedback/triage`|owner|Feedback triage · Feedback triage needs a triage grant|N/A · no design screen|
|queue|`/feedback/triage`|triage|Feedback triage|N/A · no design screen|
|triage|`/feedback/triage`|triage|Feedback triage · No feedback matches|N/A · no design screen|
|`triageDone`|`/feedback/triage`|triage|Feedback triage · No feedback matches · ?status=resolved|N/A · no design screen|
|`triageQuestion`|`/feedback/triage`|triage|Feedback triage · ?category=question|N/A · no design screen|
|`badCase`|`/feedback/triage/[feedbackId]`|triage|Missing or unavailable record|N/A · no design screen|
|case|`/feedback/triage/[feedbackId]`|triage|Feedback · Question|N/A · no design screen|
|`noAccess`|`/feedback/triage/[feedbackId]`|owner|Feedback · Feedback triage needs a triage grant|N/A · no design screen|
|early|`/early-access`|triage|Early access · Create an invitation|N/A · no design screen|
|`earlyAfterRetry`|`/early-access`|triage|Revoked after retry|N/A · no design screen|
|`earlyConfirm`|`/early-access`|triage|Revoke confirmation dialog|N/A · no design screen|
|`earlyCreated`|`/early-access`|triage|Invitation created with share controls|N/A · no design screen|
|`earlyError`|`/early-access`|triage|Invitation creation interrupted|N/A · no design screen|
|`earlyInvalid`|`/early-access`|triage|Input "0"|N/A · no design screen|
|`earlyList`|`/early-access`|triage|Active invitation after reload|N/A · no design screen|
|`earlyRevokeError`|`/early-access`|triage|Revoke confirmation interrupted|N/A · no design screen|
|`earlyRevoked`|`/early-access`|triage|Revoked invitation|N/A · no design screen|
|`staffOnly`|`/early-access`|owner|Early access · Early access is for the Everyfield team|N/A · no design screen|

### HTML switch register

|HTML key|Hash|State|App keys or reason for N/A|
|---|---|---|---|
|Dactual|#/documents|First tile click|N/A · HTML interaction only|
|Danswer|#/intelligence/attestations|Update|yes, `historySelected`, answer (context only), update (context only), `signalHistory` (context only), `answerEdit` (context only)|
|Darchive|#/documents/written|Archived filter|N/A · HTML interaction only|
|Datt|#/intelligence/attestations|Plant Intelligence · Prayer|retracted, att, `ownerAtt`, `attAdmin`|
|`DattBelow`|#/intelligence/attestations|Scroll 580px|`attBelow`|
|`DattEnd`|#/intelligence/attestations|End of page|N/A · supplemental scroll|
|Dblank|#/documents/written|New document → Blank document|`ownBlank`, blank, `privateBlank`|
|Dcard|#/documents|Commitment tile click|N/A · HTML interaction only|
|Dcategory|#/documents|Launch filter|N/A · HTML interaction only|
|Dcompose|#/documents|Feedback dialog|`composeDocs`|
|Dconfirm|#/documents/written|More actions → Archive|`archWritten`|
|Ddetails|#/documents|Expanded metadata|`feedbackDetails`|
|Ddocs|#/documents|Template grid|docs, response, template, filtered, `docAdmin`, `docList`, mdocs|
|`DdocsBelow`|#/documents|Scroll 715px|`docsBelow`|
|`DdocsEnd`|#/documents|End of page|N/A · supplemental scroll|
|Ddraft|#/documents/written|Welcome letter|`privateDoc`|
|Ddrawer|#/network/intelligence|See the plants|N/A · HTML interaction only|
|Dedit|#/wiki/edit|Editing for Austin Sending Network · Before the meeting|edit, `orgEdit`, editorial|
|`DeditBelow`|#/wiki/edit|Scroll 380px|`editBelow`|
|`DeditEnd`|#/wiki/edit|End of page|N/A · supplemental scroll|
|Dempty|#/documents/written|No documents|N/A · HTML interaction only|
|Dexport|#/documents/written|Export menu|N/A · HTML interaction only|
|Dfactor|#/intelligence|Scroll 710px|`currentFactors`, changes|
|Dfeedback|#/documents|Send feedback|`feedbackOpen`|
|`DfeedbackType`|#/documents|Input "Show a larger preview."|`feedbackType`|
|Dfilter|#/documents|Commitment|filter|
|Dfocus|#/documents|Search focus|focus|
|Dhide|#/wiki|Hide confirmation|hide|
|Dhistory|#/documents/written|More actions → Version history|`ownHistory`|
|Dhover|#/documents|Rail hover|hover|
|Dintel|#/intelligence|Plant Intelligence · Eight critical success factors|current, intel (context only), failure (context only), later (context only)|
|`DintelEnd`|#/intelligence|End of page|N/A · supplemental scroll|
|Dlaunch|#/launch|Scheduled launch|schedule, launch (context only), `launchAdmin` (context only), mlaunch (context only), team (context only)|
|`DlaunchBelow`|#/launch|Scroll 1000px|`scheduleBelow`|
|`DlaunchEnd`|#/launch|End of page|N/A · supplemental scroll|
|Dlenses|#/network/intelligence|Scroll 585px|`patternRows`|
|Dlink|#/documents/written|Link auto-scroll|N/A · HTML interaction only|
|`DlinkTop`|#/documents/written|Link action at top|link, `linkEdit`|
|Dmore|#/documents/written|More actions|more|
|Dnet|#/network|Plant directory|ni, net, hill, send|
|`DnetEnd`|#/network|End of page|N/A · supplemental scroll|
|Dnew|#/documents/written|New document menu|N/A · HTML interaction only|
|Dni|#/network/intelligence|Network Intelligence · Network lenses|patterns, `patternState`, `patternCountry`, `previousPattern`, active (context only), `niRun` (context only), `emptyAssess` (context only), nintel (context only), portfolio (context only), region (context only), state (context only), country (context only), scope (context only)|
|`DniEnd`|#/network/intelligence|End of page|N/A · supplemental scroll|
|Dnone|#/documents/written|None selected|N/A · HTML interaction only|
|Dofficial|#/documents/written|Official document|use|
|Doffline|#/documents/written|Offline simulation|N/A · HTML interaction only|
|Dorg|#/wiki|Source chooser repeat|N/A · HTML interaction only|
|Dplant|#/network/plant|Eastside Commons · What Eastside Commons shares|plant, `senderPlant`, `plantIndirect`|
|`DplantBelow`|#/network/plant|Scroll 545px|`plantBelow`|
|`DplantEnd`|#/network/plant|End of page|N/A · supplemental scroll|
|Dpublish|#/wiki/edit|Review and publish|publish|
|Dquery|#/documents|Input 'vision'|docssearch|
|Drenew|#/intelligence/attestations|Renew monthly answers|renew (context only)|
|`DrenewNow`|#/intelligence/attestations|Renew monthly answers|`renewSelected`, `renewSaving` (context only), `renewFailed` (context only), `renewSaved` (context only)|
|Dsearch|#/wiki|Typed query only|N/A · HTML interaction only|
|Dselected|#/documents|Fifth tile click|N/A · HTML interaction only|
|Dsource|#/wiki|Source chooser|source, pinned, `badSource`|
|Dstyle|#/documents/written|Text style: Paragraph|style|
|Dwiki|#/wiki|Run your first vision meeting · Before the meeting|`wikiGlobal`, article, read, `memberWiki`, `memberArticle`, editor, edited, `orgWiki`|
|`DwikiEnd`|#/wiki|End of page|N/A · supplemental scroll|
|Dwrite|#/documents/written|Selected draft|written, draft|
|`DwriteBelow`|#/documents/written|Scroll 275px|`writtenBelow`|
|`DwriteEnd`|#/documents/written|End of page|N/A · supplemental scroll|

## What the history supports

I compared path history, patch content, line blame and the landed PR summaries. For commits without a PR suffix the evf-generated commit trailer identifies the task and the landed task list supplies its PR. Dates are git author dates.

|Area|Evidence|What changed and why|
|---|---|---|
|Frame and corners|2026-10-20 e7fa0046c #171|Blame on HTML lines 40–41 and handoff tokens 19–23 puts the light gray frame and zero corners in the design foundations change. The HTML comment explicitly restores neutral gray. Square containers are intentional at this revision.|
|Dark ink|2026-10-07 49c3af74c and 2026-10-08 28cec6ced, PRs unknown|The HTML distinguishes ink `#EEF0F4` from text `#ECEEF2`. The app title uses ink and the reference inherits text. The split predates the refactor. Intent behind the heading choice is unknown.|
|Template grid|2026-10-24 6a3ed4af3 #287 and 2026-10-25 6ab6148be #295|The initial UI implements live church-field previews and printing, then saved and owned files. Reserving space for a working form explains the extra panel content. No documented requirement for the exact column width was found.|
|Written editor|2026-11-09 43524b508 #536|The native document UI moved from plain text to the safe Church Documents editor and connected Use for this church. The action bar and block controls follow that reuse. The HTML sidebar is a separate composition.|
|Wiki|2026-10-24 03ef88758 #286 and 2026-10-25 69da91444 #294|The reading implementation included search, bookmarks, progress and crawler excerpts. Organization editing, publication confirmation, hiding and helpfulness followed. Those distinct permissions explain reader and editor actions, without establishing why their styling differs.|
|Launch|2026-11-14 5ee19d1a7 #746|The plan binds nine milestones to 23 real tasks and meeting evidence with different manager and Member controls. Conditional readiness and date states were present at introduction.|
|Assessment|2026-11-14 8a14d8f54 #795 and 2026-12-04 f2f0ec615 #1597|The screen consumes stored assessments. The later change checks again for a first result while the page is open. Pending guidance therefore has a real lifecycle. Do not synthesize a finding to fill the hero.|
|Oversight|2026-11-14 3b8a6f333 #766 and 51799e7c4 #779|The directory replaced a holding page with authorized counts and a sender roster. Health, launch status, reporting region and rule-based intelligence followed. These are separate projections. A portfolio does not inherit the mock's planter context.|
|Feedback|2026-11-13 e31925efc #743|The initial feedback flow adds context, receipt and staff handling around the rail dialog. The HTML has no queue or own-status page.|
|Navigation|2026-11-15 afc564388 #814|Blame attributes nav.ts to extraction for feature maps. That patch already contains Messages in the main bar, Launch before Intelligence and a separate organization rail. Extraction establishes a latest date for these differences, not the first product decision.|
|Refactor hypothesis|2026-11-15 85a2f32b3 #823, 2026-11-17 604b3f643 #847 and 2026-11-20 2007852d2 #1020|The token patch adds a dark root selector. The screen cleanup targets effects, timers and state. The later lint change targets styling conventions. I found no evidence that these removed the frame or both navigation surfaces. The cause of a white canvas in another recording, and the original rationale for each small spacing, icon or type choice, remain unknown.|

## Findings

Read dimensions as CSS pixels. Boxes use x, y, width, height. Each row compares one property or one presence difference. Repeated shell differences use the matching reference or, for an app-only screen, the common shell of Ddocs. That shell comparison does not give an unmatched page a score. Role differences are observations. Keep the user's authorized destinations. Treat position changes from content length as measurements, not instructions to hard-code a width. T-1041 should retest the named pair after shared fixes.

|Row|State|Element|HTML|App|Class|Cover|Evidence|
|---|---|---|---|---|---|---|---|
|docs-01|docs|Main nav x|345|322|drift|T-1038|`shots/docs-light-pair.png`|
|docs-02|docs|Main nav width|490|587|drift|T-1038|`shots/docs-light-pair.png`|
|docs-03|docs|Main nav gap|2px|normal|drift|T-1038|`shots/docs-light-pair.png`|
|docs-04|docs|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/docs-light-pair.png`|
|docs-05|docs|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/docs-light-pair.png`|
|docs-06|docs|Middle rail y|325|345|drift|T-1038|`shots/docs-light-pair.png`|
|docs-07|docs|Middle rail height|222|170|drift|T-1038|`shots/docs-light-pair.png`|
|docs-08|docs|Utility group x|969|1019|drift|T-1038|`shots/docs-light-pair.png`|
|docs-09|docs|Utility group width|228|178|drift|T-1038|`shots/docs-light-pair.png`|
|docs-10|docs|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/docs-light-pair.png`|
|docs-11|docs|Overview nav x|353|330|drift|T-1038|`shots/docs-light-pair.png`|
|docs-12|docs|Overview nav line height|21.75px|18px|drift|T-1038|`shots/docs-light-pair.png`|
|docs-13|docs|People nav x|445|422|drift|T-1038|`shots/docs-light-pair.png`|
|docs-14|docs|People nav line height|21.75px|18px|drift|T-1038|`shots/docs-light-pair.png`|
|docs-15|docs|Meetings nav x|520|497|drift|T-1038|`shots/docs-light-pair.png`|
|docs-16|docs|Meetings nav line height|21.75px|18px|drift|T-1038|`shots/docs-light-pair.png`|
|docs-17|docs|Tasks nav x|611|685|drift|T-1038|`shots/docs-light-pair.png`|
|docs-18|docs|Tasks nav line height|21.75px|18px|drift|T-1038|`shots/docs-light-pair.png`|
|docs-19|docs|Ministries nav x|677|750|drift|T-1038|`shots/docs-light-pair.png`|
|docs-20|docs|Ministries nav line height|21.75px|18px|drift|T-1038|`shots/docs-light-pair.png`|
|docs-21|docs|Wiki nav x|772|845|drift|T-1038|`shots/docs-light-pair.png`|
|docs-22|docs|Wiki nav line height|21.75px|18px|drift|T-1038|`shots/docs-light-pair.png`|
|docs-23|docs|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/docs-light-pair.png`|
|docs-24|docs|Launch nav y|387|355|drift|T-1038|`shots/docs-light-pair.png`|
|docs-25|docs|Plant Intelligence nav y|335|407|drift|T-1038|`shots/docs-light-pair.png`|
|docs-26|docs|Documents nav y|491|459|drift|T-1038|`shots/docs-light-pair.png`|
|docs-27|docs|Guide nav padding|1px 6px|0px|drift|T-1038|`shots/docs-light-pair.png`|
|docs-28|docs|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/docs-light-pair.png`|
|docs-29|docs|Page title width|523|1000|drift|T-1037|`shots/docs-light-pair.png`|
|docs-30|docs|Page title weight|500|400|drift|T-1037|`shots/docs-light-pair.png`|
|docs-31|docs|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/docs-dark-pair.png`|
|docs-32|docs|Subtitle width|523|760|drift|T-1038|`shots/docs-light-pair.png`|
|docs-33|docs|Header destination|Written documents|Church documents, written list below templates|drift|T-1041|`shots/docs-light-pair.png`|
|docs-34|docs|Written count|9 badge|No header count from documents.`listOwned`|wiring-only|T-1041|`shots/docs-light-pair.png`|
|docs-35|docs|Header file glyph|Outlined sheet|Text only|drift|T-1041|`shots/docs-light-pair.png`|
|docs-36|docs|History clock|Circular arrow|Text only|drift|T-1041|`shots/docs-light-pair.png`|
|docs-37|docs|Tabs container|Content width|Stretches across template column|drift|T-1041|`shots/docs-light-pair.png`|
|docs-38|docs|All count|White selected chip with count 11|Separate shaded badge for live count|drift|T-1041|`shots/docs-light-pair.png`|
|docs-39|docs|Search alignment|Right of tabs|Next row left|drift|T-1041|`shots/docs-light-pair.png`|
|docs-40|docs|Grid tracks|Three|Two|drift|T-1041|`shots/docs-light-pair.png`|
|docs-41|docs|Grid gutter to editor|20px|Narrow gap before independent scroller|drift|T-1041|`shots/docs-light-pair.png`|
|docs-42|docs|Card surface|`#FAFBFC` / `#161A1F`|`#FFFFFF` / `#1C2026` raised|drift|T-1037|`shots/docs-light-pair.png`|
|docs-43|docs|Card stroke|1px translucent white|No border width, outline via shadow|drift|T-1037|`shots/docs-light-pair.png`|
|docs-44|docs|Card inset|20px vertical|12px|drift|T-1037|`shots/docs-light-pair.png`|
|docs-45|docs|Card side inset|22px|12px|drift|T-1037|`shots/docs-light-pair.png`|
|docs-46|docs|Selected outline|Thin dark edge within card|2px external ink ring|drift|T-1037|`shots/docs-light-pair.png`|
|docs-47|docs|Thumbnail stage|248×150|355×224|drift|T-1041|`shots/docs-light-pair.png`|
|docs-48|docs|Thumbnail scale|Small paper with generous margins|Near full-height form|drift|T-1041|`shots/docs-light-pair.png`|
|docs-49|docs|Thumbnail art|Schematic with colored rule|Rendered black and green document|drift|T-1041|`shots/docs-light-pair.png`|
|docs-50|docs|Stack rotation|Loose angled stack on cards|Upright page|drift|T-1041|`shots/docs-light-pair.png`|
|docs-51|docs|Card metadata|Category above title|Title first|drift|T-1041|`shots/docs-light-pair.png`|
|docs-52|docs|File format|Right aligned on category row|Separate row under category|drift|T-1041|`shots/docs-light-pair.png`|
|docs-53|docs|Fillable flag|Absent from grid|Green tag alongside PDF|drift|T-1041|`shots/docs-light-pair.png`|
|docs-54|docs|Description|One short line or two|Extended multiline summary|drift|T-1041|`shots/docs-light-pair.png`|
|docs-55|docs|Preview alignment|Below toolbar|Starts at toolbar height|drift|T-1041|`shots/docs-light-pair.png`|
|docs-56|docs|Preview width|360px|500px|drift|T-1041|`shots/docs-light-pair.png`|
|docs-57|docs|Preview format tag|Beside heading|Below heading|drift|T-1041|`shots/docs-light-pair.png`|
|docs-58|docs|Preview scroll|Compact sticky group|Inner vertical scrollbar|drift|T-1041|`shots/docs-light-pair.png`|
|docs-59|docs|Preview stage|Small stylized page|Full document with readable fields|drift|T-1041|`shots/docs-light-pair.png`|
|docs-60|docs|Church field|Immediately under miniature|Below tall preview|drift|T-1041|`shots/docs-light-pair.png`|
|docs-61|docs|Meeting selector|Visible under church name|Template-dependent, outside first view|drift|T-1041|`shots/docs-light-pair.png`|
|docs-62|docs|Preview action|Inside first viewport|Below preview|drift|T-1041|`shots/docs-light-pair.png`|
|docs-63|docs|Download action|Inside first viewport|Below preview|drift|T-1041|`shots/docs-light-pair.png`|
|docs-64|docs|Saved history|Right column below options|Full-width after grid|drift|T-1041|`shots/docs-light-pair.png`|
|docs-65|docs|First tile|Response card|Core Group Commitment Card|drift|T-1041|`shots/docs-light-pair.png`|
|docs-66|docs|Selection|First red-accent response|First black-header commitment|drift|T-1041|`shots/docs-light-pair.png`|
|docs-67|docs|Copies|20, 40 and 60 presets|No print quantity in template generation inputs|not built yet|Deferred|`shots/docs-light-pair.png`|
|response-01|response|Main nav x|345|322|drift|T-1038|`shots/response-light-pair.png`|
|response-02|response|Main nav width|490|587|drift|T-1038|`shots/response-light-pair.png`|
|response-03|response|Main nav gap|2px|normal|drift|T-1038|`shots/response-light-pair.png`|
|response-04|response|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/response-light-pair.png`|
|response-05|response|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/response-light-pair.png`|
|response-06|response|Middle rail y|325|345|drift|T-1038|`shots/response-light-pair.png`|
|response-07|response|Middle rail height|222|170|drift|T-1038|`shots/response-light-pair.png`|
|response-08|response|Utility group x|969|1019|drift|T-1038|`shots/response-light-pair.png`|
|response-09|response|Utility group width|228|178|drift|T-1038|`shots/response-light-pair.png`|
|response-10|response|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/response-light-pair.png`|
|response-11|response|Overview nav x|353|330|drift|T-1038|`shots/response-light-pair.png`|
|response-12|response|Overview nav line height|21.75px|18px|drift|T-1038|`shots/response-light-pair.png`|
|response-13|response|People nav x|445|422|drift|T-1038|`shots/response-light-pair.png`|
|response-14|response|People nav line height|21.75px|18px|drift|T-1038|`shots/response-light-pair.png`|
|response-15|response|Meetings nav x|520|497|drift|T-1038|`shots/response-light-pair.png`|
|response-16|response|Meetings nav line height|21.75px|18px|drift|T-1038|`shots/response-light-pair.png`|
|response-17|response|Tasks nav x|611|685|drift|T-1038|`shots/response-light-pair.png`|
|response-18|response|Tasks nav line height|21.75px|18px|drift|T-1038|`shots/response-light-pair.png`|
|response-19|response|Ministries nav x|677|750|drift|T-1038|`shots/response-light-pair.png`|
|response-20|response|Ministries nav line height|21.75px|18px|drift|T-1038|`shots/response-light-pair.png`|
|response-21|response|Wiki nav x|772|845|drift|T-1038|`shots/response-light-pair.png`|
|response-22|response|Wiki nav line height|21.75px|18px|drift|T-1038|`shots/response-light-pair.png`|
|response-23|response|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/response-light-pair.png`|
|response-24|response|Launch nav y|387|355|drift|T-1038|`shots/response-light-pair.png`|
|response-25|response|Plant Intelligence nav y|335|407|drift|T-1038|`shots/response-light-pair.png`|
|response-26|response|Documents nav y|491|459|drift|T-1038|`shots/response-light-pair.png`|
|response-27|response|Guide nav padding|1px 6px|0px|drift|T-1038|`shots/response-light-pair.png`|
|response-28|response|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/response-light-pair.png`|
|response-29|response|Page title width|523|1000|drift|T-1037|`shots/response-light-pair.png`|
|response-30|response|Page title weight|500|400|drift|T-1037|`shots/response-light-pair.png`|
|response-31|response|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/response-dark-pair.png`|
|response-32|response|Subtitle width|523|760|drift|T-1038|`shots/response-light-pair.png`|
|response-33|response|Header destination|Written documents|Church documents, written list below templates|drift|T-1041|`shots/response-light-pair.png`|
|response-34|response|Written count|9 badge|No header count from documents.`listOwned`|wiring-only|T-1041|`shots/response-light-pair.png`|
|response-35|response|Header file glyph|Outlined sheet|Text only|drift|T-1041|`shots/response-light-pair.png`|
|response-36|response|History clock|Circular arrow|Text only|drift|T-1041|`shots/response-light-pair.png`|
|response-37|response|Tabs container|Content width|Stretches across template column|drift|T-1041|`shots/response-light-pair.png`|
|response-38|response|All count|White selected chip with count 11|Separate shaded badge for live count|drift|T-1041|`shots/response-light-pair.png`|
|response-39|response|Search alignment|Right of tabs|Next row left|drift|T-1041|`shots/response-light-pair.png`|
|response-40|response|Grid tracks|Three|Two|drift|T-1041|`shots/response-light-pair.png`|
|response-41|response|Grid gutter to editor|20px|Narrow gap before independent scroller|drift|T-1041|`shots/response-light-pair.png`|
|response-42|response|Card surface|`#FAFBFC` / `#161A1F`|`#FFFFFF` / `#1C2026` raised|drift|T-1037|`shots/response-light-pair.png`|
|response-43|response|Card stroke|1px translucent white|No border width, outline via shadow|drift|T-1037|`shots/response-light-pair.png`|
|response-44|response|Card inset|20px vertical|12px|drift|T-1037|`shots/response-light-pair.png`|
|response-45|response|Card side inset|22px|12px|drift|T-1037|`shots/response-light-pair.png`|
|response-46|response|Selected outline|Thin dark edge within card|2px external ink ring|drift|T-1037|`shots/response-light-pair.png`|
|response-47|response|Thumbnail stage|248×150|355×224|drift|T-1041|`shots/response-light-pair.png`|
|response-48|response|Thumbnail scale|Small paper with generous margins|Near full-height form|drift|T-1041|`shots/response-light-pair.png`|
|response-49|response|Thumbnail art|Schematic with colored rule|Rendered black and green document|drift|T-1041|`shots/response-light-pair.png`|
|response-50|response|Stack rotation|Loose angled stack on cards|Upright page|drift|T-1041|`shots/response-light-pair.png`|
|response-51|response|Card metadata|Category above title|Title first|drift|T-1041|`shots/response-light-pair.png`|
|response-52|response|File format|Right aligned on category row|Separate row under category|drift|T-1041|`shots/response-light-pair.png`|
|response-53|response|Fillable flag|Absent from grid|Green tag alongside PDF|drift|T-1041|`shots/response-light-pair.png`|
|response-54|response|Description|One short line or two|Extended multiline summary|drift|T-1041|`shots/response-light-pair.png`|
|response-55|response|Preview alignment|Below toolbar|Starts at toolbar height|drift|T-1041|`shots/response-light-pair.png`|
|response-56|response|Preview width|360px|500px|drift|T-1041|`shots/response-light-pair.png`|
|response-57|response|Preview format tag|Beside heading|Below heading|drift|T-1041|`shots/response-light-pair.png`|
|response-58|response|Preview scroll|Compact sticky group|Inner vertical scrollbar|drift|T-1041|`shots/response-light-pair.png`|
|response-59|response|Preview stage|Small stylized page|Full document with readable fields|drift|T-1041|`shots/response-light-pair.png`|
|response-60|response|Church field|Immediately under miniature|Below tall preview|drift|T-1041|`shots/response-light-pair.png`|
|response-61|response|Meeting selector|Visible under church name|Template-dependent, outside first view|drift|T-1041|`shots/response-light-pair.png`|
|response-62|response|Preview action|Inside first viewport|Below preview|drift|T-1041|`shots/response-light-pair.png`|
|response-63|response|Download action|Inside first viewport|Below preview|drift|T-1041|`shots/response-light-pair.png`|
|response-64|response|Saved history|Right column below options|Full-width after grid|drift|T-1041|`shots/response-light-pair.png`|
|response-65|response|Selection column|First|Second after commitment card|drift|T-1041|`shots/response-light-pair.png`|
|response-66|response|Copies|20, 40 and 60 presets|No print quantity in template generation inputs|not built yet|Deferred|`shots/response-light-pair.png`|
|template-01|template|Main nav x|345|322|drift|T-1038|`shots/template-light-pair.png`|
|template-02|template|Main nav width|490|587|drift|T-1038|`shots/template-light-pair.png`|
|template-03|template|Main nav gap|2px|normal|drift|T-1038|`shots/template-light-pair.png`|
|template-04|template|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/template-light-pair.png`|
|template-05|template|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/template-light-pair.png`|
|template-06|template|Middle rail y|325|345|drift|T-1038|`shots/template-light-pair.png`|
|template-07|template|Middle rail height|222|170|drift|T-1038|`shots/template-light-pair.png`|
|template-08|template|Utility group x|969|1019|drift|T-1038|`shots/template-light-pair.png`|
|template-09|template|Utility group width|228|178|drift|T-1038|`shots/template-light-pair.png`|
|template-10|template|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/template-light-pair.png`|
|template-11|template|Overview nav x|353|330|drift|T-1038|`shots/template-light-pair.png`|
|template-12|template|Overview nav line height|21.75px|18px|drift|T-1038|`shots/template-light-pair.png`|
|template-13|template|People nav x|445|422|drift|T-1038|`shots/template-light-pair.png`|
|template-14|template|People nav line height|21.75px|18px|drift|T-1038|`shots/template-light-pair.png`|
|template-15|template|Meetings nav x|520|497|drift|T-1038|`shots/template-light-pair.png`|
|template-16|template|Meetings nav line height|21.75px|18px|drift|T-1038|`shots/template-light-pair.png`|
|template-17|template|Tasks nav x|611|685|drift|T-1038|`shots/template-light-pair.png`|
|template-18|template|Tasks nav line height|21.75px|18px|drift|T-1038|`shots/template-light-pair.png`|
|template-19|template|Ministries nav x|677|750|drift|T-1038|`shots/template-light-pair.png`|
|template-20|template|Ministries nav line height|21.75px|18px|drift|T-1038|`shots/template-light-pair.png`|
|template-21|template|Wiki nav x|772|845|drift|T-1038|`shots/template-light-pair.png`|
|template-22|template|Wiki nav line height|21.75px|18px|drift|T-1038|`shots/template-light-pair.png`|
|template-23|template|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/template-light-pair.png`|
|template-24|template|Launch nav y|387|355|drift|T-1038|`shots/template-light-pair.png`|
|template-25|template|Plant Intelligence nav y|335|407|drift|T-1038|`shots/template-light-pair.png`|
|template-26|template|Documents nav y|491|459|drift|T-1038|`shots/template-light-pair.png`|
|template-27|template|Guide nav padding|1px 6px|0px|drift|T-1038|`shots/template-light-pair.png`|
|template-28|template|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/template-light-pair.png`|
|template-29|template|Page title width|523|1000|drift|T-1037|`shots/template-light-pair.png`|
|template-30|template|Page title weight|500|400|drift|T-1037|`shots/template-light-pair.png`|
|template-31|template|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/template-dark-pair.png`|
|template-32|template|Subtitle width|523|760|drift|T-1038|`shots/template-light-pair.png`|
|template-33|template|Header destination|Written documents|Church documents, written list below templates|drift|T-1041|`shots/template-light-pair.png`|
|template-34|template|Written count|9 badge|No header count from documents.`listOwned`|wiring-only|T-1041|`shots/template-light-pair.png`|
|template-35|template|Header file glyph|Outlined sheet|Text only|drift|T-1041|`shots/template-light-pair.png`|
|template-36|template|History clock|Circular arrow|Text only|drift|T-1041|`shots/template-light-pair.png`|
|template-37|template|Tabs container|Content width|Stretches across template column|drift|T-1041|`shots/template-light-pair.png`|
|template-38|template|All count|White selected chip with count 11|Separate shaded badge for live count|drift|T-1041|`shots/template-light-pair.png`|
|template-39|template|Search alignment|Right of tabs|Next row left|drift|T-1041|`shots/template-light-pair.png`|
|template-40|template|Grid tracks|Three|Two|drift|T-1041|`shots/template-light-pair.png`|
|template-41|template|Grid gutter to editor|20px|Narrow gap before independent scroller|drift|T-1041|`shots/template-light-pair.png`|
|template-42|template|Card surface|`#FAFBFC` / `#161A1F`|`#FFFFFF` / `#1C2026` raised|drift|T-1037|`shots/template-light-pair.png`|
|template-43|template|Card stroke|1px translucent white|No border width, outline via shadow|drift|T-1037|`shots/template-light-pair.png`|
|template-44|template|Card inset|20px vertical|12px|drift|T-1037|`shots/template-light-pair.png`|
|template-45|template|Card side inset|22px|12px|drift|T-1037|`shots/template-light-pair.png`|
|template-46|template|Selected outline|Thin dark edge within card|2px external ink ring|drift|T-1037|`shots/template-light-pair.png`|
|template-47|template|Thumbnail stage|248×150|355×224|drift|T-1041|`shots/template-light-pair.png`|
|template-48|template|Thumbnail scale|Small paper with generous margins|Near full-height form|drift|T-1041|`shots/template-light-pair.png`|
|template-49|template|Thumbnail art|Schematic with colored rule|Rendered black and green document|drift|T-1041|`shots/template-light-pair.png`|
|template-50|template|Stack rotation|Loose angled stack on cards|Upright page|drift|T-1041|`shots/template-light-pair.png`|
|template-51|template|Card metadata|Category above title|Title first|drift|T-1041|`shots/template-light-pair.png`|
|template-52|template|File format|Right aligned on category row|Separate row under category|drift|T-1041|`shots/template-light-pair.png`|
|template-53|template|Fillable flag|Absent from grid|Green tag alongside PDF|drift|T-1041|`shots/template-light-pair.png`|
|template-54|template|Description|One short line or two|Extended multiline summary|drift|T-1041|`shots/template-light-pair.png`|
|template-55|template|Preview alignment|Below toolbar|Starts at toolbar height|drift|T-1041|`shots/template-light-pair.png`|
|template-56|template|Preview width|360px|500px|drift|T-1041|`shots/template-light-pair.png`|
|template-57|template|Preview format tag|Beside heading|Below heading|drift|T-1041|`shots/template-light-pair.png`|
|template-58|template|Preview scroll|Compact sticky group|Inner vertical scrollbar|drift|T-1041|`shots/template-light-pair.png`|
|template-59|template|Preview stage|Small stylized page|Full document with readable fields|drift|T-1041|`shots/template-light-pair.png`|
|template-60|template|Church field|Immediately under miniature|Below tall preview|drift|T-1041|`shots/template-light-pair.png`|
|template-61|template|Meeting selector|Visible under church name|Template-dependent, outside first view|drift|T-1041|`shots/template-light-pair.png`|
|template-62|template|Preview action|Inside first viewport|Below preview|drift|T-1041|`shots/template-light-pair.png`|
|template-63|template|Download action|Inside first viewport|Below preview|drift|T-1041|`shots/template-light-pair.png`|
|template-64|template|Saved history|Right column below options|Full-width after grid|drift|T-1041|`shots/template-light-pair.png`|
|template-65|template|First tile|Response card|Core Group Commitment Card|drift|T-1041|`shots/template-light-pair.png`|
|template-66|template|Selection|First red-accent response|First black-header commitment|drift|T-1041|`shots/template-light-pair.png`|
|template-67|template|Copies|20, 40 and 60 presets|No print quantity in template generation inputs|not built yet|Deferred|`shots/template-light-pair.png`|
|filtered-01|filtered|Main nav x|345|322|drift|T-1038|`shots/filtered-light-pair.png`|
|filtered-02|filtered|Main nav width|490|587|drift|T-1038|`shots/filtered-light-pair.png`|
|filtered-03|filtered|Main nav gap|2px|normal|drift|T-1038|`shots/filtered-light-pair.png`|
|filtered-04|filtered|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/filtered-light-pair.png`|
|filtered-05|filtered|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/filtered-light-pair.png`|
|filtered-06|filtered|Middle rail y|325|345|drift|T-1038|`shots/filtered-light-pair.png`|
|filtered-07|filtered|Middle rail height|222|170|drift|T-1038|`shots/filtered-light-pair.png`|
|filtered-08|filtered|Utility group x|969|1019|drift|T-1038|`shots/filtered-light-pair.png`|
|filtered-09|filtered|Utility group width|228|178|drift|T-1038|`shots/filtered-light-pair.png`|
|filtered-10|filtered|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/filtered-light-pair.png`|
|filtered-11|filtered|Overview nav x|353|330|drift|T-1038|`shots/filtered-light-pair.png`|
|filtered-12|filtered|Overview nav line height|21.75px|18px|drift|T-1038|`shots/filtered-light-pair.png`|
|filtered-13|filtered|People nav x|445|422|drift|T-1038|`shots/filtered-light-pair.png`|
|filtered-14|filtered|People nav line height|21.75px|18px|drift|T-1038|`shots/filtered-light-pair.png`|
|filtered-15|filtered|Meetings nav x|520|497|drift|T-1038|`shots/filtered-light-pair.png`|
|filtered-16|filtered|Meetings nav line height|21.75px|18px|drift|T-1038|`shots/filtered-light-pair.png`|
|filtered-17|filtered|Tasks nav x|611|685|drift|T-1038|`shots/filtered-light-pair.png`|
|filtered-18|filtered|Tasks nav line height|21.75px|18px|drift|T-1038|`shots/filtered-light-pair.png`|
|filtered-19|filtered|Ministries nav x|677|750|drift|T-1038|`shots/filtered-light-pair.png`|
|filtered-20|filtered|Ministries nav line height|21.75px|18px|drift|T-1038|`shots/filtered-light-pair.png`|
|filtered-21|filtered|Wiki nav x|772|845|drift|T-1038|`shots/filtered-light-pair.png`|
|filtered-22|filtered|Wiki nav line height|21.75px|18px|drift|T-1038|`shots/filtered-light-pair.png`|
|filtered-23|filtered|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/filtered-light-pair.png`|
|filtered-24|filtered|Launch nav y|387|355|drift|T-1038|`shots/filtered-light-pair.png`|
|filtered-25|filtered|Plant Intelligence nav y|335|407|drift|T-1038|`shots/filtered-light-pair.png`|
|filtered-26|filtered|Documents nav y|491|459|drift|T-1038|`shots/filtered-light-pair.png`|
|filtered-27|filtered|Guide nav padding|1px 6px|0px|drift|T-1038|`shots/filtered-light-pair.png`|
|filtered-28|filtered|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/filtered-light-pair.png`|
|filtered-29|filtered|Page title width|523|1000|drift|T-1037|`shots/filtered-light-pair.png`|
|filtered-30|filtered|Page title weight|500|400|drift|T-1037|`shots/filtered-light-pair.png`|
|filtered-31|filtered|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/filtered-dark-pair.png`|
|filtered-32|filtered|Subtitle width|523|760|drift|T-1038|`shots/filtered-light-pair.png`|
|filtered-33|filtered|Header destination|Written documents|Church documents, written list below templates|drift|T-1041|`shots/filtered-light-pair.png`|
|filtered-34|filtered|Written count|9 badge|No header count from documents.`listOwned`|wiring-only|T-1041|`shots/filtered-light-pair.png`|
|filtered-35|filtered|Header file glyph|Outlined sheet|Text only|drift|T-1041|`shots/filtered-light-pair.png`|
|filtered-36|filtered|History clock|Circular arrow|Text only|drift|T-1041|`shots/filtered-light-pair.png`|
|filtered-37|filtered|Tabs container|Content width|Stretches across template column|drift|T-1041|`shots/filtered-light-pair.png`|
|filtered-38|filtered|All count|White selected chip with count 11|Separate shaded badge for live count|drift|T-1041|`shots/filtered-light-pair.png`|
|filtered-39|filtered|Search alignment|Right of tabs|Next row left|drift|T-1041|`shots/filtered-light-pair.png`|
|filtered-40|filtered|Grid tracks|Three|Two|drift|T-1041|`shots/filtered-light-pair.png`|
|filtered-41|filtered|Grid gutter to editor|20px|Narrow gap before independent scroller|drift|T-1041|`shots/filtered-light-pair.png`|
|filtered-42|filtered|Card surface|`#FAFBFC` / `#161A1F`|`#FFFFFF` / `#1C2026` raised|drift|T-1037|`shots/filtered-light-pair.png`|
|filtered-43|filtered|Card stroke|1px translucent white|No border width, outline via shadow|drift|T-1037|`shots/filtered-light-pair.png`|
|filtered-44|filtered|Card inset|20px vertical|12px|drift|T-1037|`shots/filtered-light-pair.png`|
|filtered-45|filtered|Card side inset|22px|12px|drift|T-1037|`shots/filtered-light-pair.png`|
|filtered-46|filtered|Selected outline|Thin dark edge within card|2px external ink ring|drift|T-1037|`shots/filtered-light-pair.png`|
|filtered-47|filtered|Thumbnail stage|248×150|355×224|drift|T-1041|`shots/filtered-light-pair.png`|
|filtered-48|filtered|Thumbnail scale|Small paper with generous margins|Near full-height form|drift|T-1041|`shots/filtered-light-pair.png`|
|filtered-49|filtered|Thumbnail art|Schematic with colored rule|Rendered black and green document|drift|T-1041|`shots/filtered-light-pair.png`|
|filtered-50|filtered|Stack rotation|Loose angled stack on cards|Upright page|drift|T-1041|`shots/filtered-light-pair.png`|
|filtered-51|filtered|Card metadata|Category above title|Title first|drift|T-1041|`shots/filtered-light-pair.png`|
|filtered-52|filtered|File format|Right aligned on category row|Separate row under category|drift|T-1041|`shots/filtered-light-pair.png`|
|filtered-53|filtered|Fillable flag|Absent from grid|Green tag alongside PDF|drift|T-1041|`shots/filtered-light-pair.png`|
|filtered-54|filtered|Description|One short line or two|Extended multiline summary|drift|T-1041|`shots/filtered-light-pair.png`|
|filtered-55|filtered|Preview alignment|Below toolbar|Starts at toolbar height|drift|T-1041|`shots/filtered-light-pair.png`|
|filtered-56|filtered|Preview width|360px|500px|drift|T-1041|`shots/filtered-light-pair.png`|
|filtered-57|filtered|Preview format tag|Beside heading|Below heading|drift|T-1041|`shots/filtered-light-pair.png`|
|filtered-58|filtered|Preview scroll|Compact sticky group|Inner vertical scrollbar|drift|T-1041|`shots/filtered-light-pair.png`|
|filtered-59|filtered|Preview stage|Small stylized page|Full document with readable fields|drift|T-1041|`shots/filtered-light-pair.png`|
|filtered-60|filtered|Church field|Immediately under miniature|Below tall preview|drift|T-1041|`shots/filtered-light-pair.png`|
|filtered-61|filtered|Meeting selector|Visible under church name|Template-dependent, outside first view|drift|T-1041|`shots/filtered-light-pair.png`|
|filtered-62|filtered|Preview action|Inside first viewport|Below preview|drift|T-1041|`shots/filtered-light-pair.png`|
|filtered-63|filtered|Download action|Inside first viewport|Below preview|drift|T-1041|`shots/filtered-light-pair.png`|
|filtered-64|filtered|Saved history|Right column below options|Full-width after grid|drift|T-1041|`shots/filtered-light-pair.png`|
|filtered-65|filtered|Copies|20, 40 and 60 presets|No print quantity in template generation inputs|not built yet|Deferred|`shots/filtered-light-pair.png`|
|`docAdmin`-01|`docAdmin`|Main nav x|345|332|drift|T-1038|`shots/docAdmin-light-pair.png`|
|`docAdmin`-02|`docAdmin`|Main nav width|490|587|drift|T-1038|`shots/docAdmin-light-pair.png`|
|`docAdmin`-03|`docAdmin`|Main nav gap|2px|normal|drift|T-1038|`shots/docAdmin-light-pair.png`|
|`docAdmin`-04|`docAdmin`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/docAdmin-light-pair.png`|
|`docAdmin`-05|`docAdmin`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/docAdmin-light-pair.png`|
|`docAdmin`-06|`docAdmin`|Middle rail y|325|345|drift|T-1038|`shots/docAdmin-light-pair.png`|
|`docAdmin`-07|`docAdmin`|Middle rail height|222|170|drift|T-1038|`shots/docAdmin-light-pair.png`|
|`docAdmin`-08|`docAdmin`|Utility group x|969|1040|drift|T-1038|`shots/docAdmin-light-pair.png`|
|`docAdmin`-09|`docAdmin`|Utility group width|228|178|drift|T-1038|`shots/docAdmin-light-pair.png`|
|`docAdmin`-10|`docAdmin`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/docAdmin-light-pair.png`|
|`docAdmin`-11|`docAdmin`|Overview nav x|353|340|drift|T-1038|`shots/docAdmin-light-pair.png`|
|`docAdmin`-12|`docAdmin`|Overview nav line height|21.75px|18px|drift|T-1038|`shots/docAdmin-light-pair.png`|
|`docAdmin`-13|`docAdmin`|People nav x|445|432|drift|T-1038|`shots/docAdmin-light-pair.png`|
|`docAdmin`-14|`docAdmin`|People nav line height|21.75px|18px|drift|T-1038|`shots/docAdmin-light-pair.png`|
|`docAdmin`-15|`docAdmin`|Meetings nav x|520|507|drift|T-1038|`shots/docAdmin-light-pair.png`|
|`docAdmin`-16|`docAdmin`|Meetings nav line height|21.75px|18px|drift|T-1038|`shots/docAdmin-light-pair.png`|
|`docAdmin`-17|`docAdmin`|Tasks nav x|611|695|drift|T-1038|`shots/docAdmin-light-pair.png`|
|`docAdmin`-18|`docAdmin`|Tasks nav line height|21.75px|18px|drift|T-1038|`shots/docAdmin-light-pair.png`|
|`docAdmin`-19|`docAdmin`|Ministries nav x|677|761|drift|T-1038|`shots/docAdmin-light-pair.png`|
|`docAdmin`-20|`docAdmin`|Ministries nav line height|21.75px|18px|drift|T-1038|`shots/docAdmin-light-pair.png`|
|`docAdmin`-21|`docAdmin`|Wiki nav x|772|856|drift|T-1038|`shots/docAdmin-light-pair.png`|
|`docAdmin`-22|`docAdmin`|Wiki nav line height|21.75px|18px|drift|T-1038|`shots/docAdmin-light-pair.png`|
|`docAdmin`-23|`docAdmin`|Notifications nav x|1027|1048|drift|T-1038|`shots/docAdmin-light-pair.png`|
|`docAdmin`-24|`docAdmin`|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/docAdmin-light-pair.png`|
|`docAdmin`-25|`docAdmin`|Launch nav y|387|355|drift|T-1038|`shots/docAdmin-light-pair.png`|
|`docAdmin`-26|`docAdmin`|Plant Intelligence nav y|335|407|drift|T-1038|`shots/docAdmin-light-pair.png`|
|`docAdmin`-27|`docAdmin`|Documents nav y|491|459|drift|T-1038|`shots/docAdmin-light-pair.png`|
|`docAdmin`-28|`docAdmin`|Guide nav padding|1px 6px|0px|drift|T-1038|`shots/docAdmin-light-pair.png`|
|`docAdmin`-29|`docAdmin`|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/docAdmin-light-pair.png`|
|`docAdmin`-30|`docAdmin`|Page title width|523|1000|drift|T-1037|`shots/docAdmin-light-pair.png`|
|`docAdmin`-31|`docAdmin`|Page title weight|500|400|drift|T-1037|`shots/docAdmin-light-pair.png`|
|`docAdmin`-32|`docAdmin`|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/docAdmin-dark-pair.png`|
|`docAdmin`-33|`docAdmin`|Subtitle width|523|760|drift|T-1038|`shots/docAdmin-light-pair.png`|
|`docAdmin`-34|`docAdmin`|Header destination|Written documents|Church documents, written list below templates|drift|T-1041|`shots/docAdmin-light-pair.png`|
|`docAdmin`-35|`docAdmin`|Written count|9 badge|No header count from documents.`listOwned`|wiring-only|T-1041|`shots/docAdmin-light-pair.png`|
|`docAdmin`-36|`docAdmin`|Header file glyph|Outlined sheet|Text only|drift|T-1041|`shots/docAdmin-light-pair.png`|
|`docAdmin`-37|`docAdmin`|History clock|Circular arrow|Text only|drift|T-1041|`shots/docAdmin-light-pair.png`|
|`docAdmin`-38|`docAdmin`|Tabs container|Content width|Stretches across template column|drift|T-1041|`shots/docAdmin-light-pair.png`|
|`docAdmin`-39|`docAdmin`|All count|White selected chip with count 11|Separate shaded badge for live count|drift|T-1041|`shots/docAdmin-light-pair.png`|
|`docAdmin`-40|`docAdmin`|Search alignment|Right of tabs|Next row left|drift|T-1041|`shots/docAdmin-light-pair.png`|
|`docAdmin`-41|`docAdmin`|Grid tracks|Three|Two|drift|T-1041|`shots/docAdmin-light-pair.png`|
|`docAdmin`-42|`docAdmin`|Grid gutter to editor|20px|Narrow gap before independent scroller|drift|T-1041|`shots/docAdmin-light-pair.png`|
|`docAdmin`-43|`docAdmin`|Card surface|`#FAFBFC` / `#161A1F`|`#FFFFFF` / `#1C2026` raised|drift|T-1037|`shots/docAdmin-light-pair.png`|
|`docAdmin`-44|`docAdmin`|Card stroke|1px translucent white|No border width, outline via shadow|drift|T-1037|`shots/docAdmin-light-pair.png`|
|`docAdmin`-45|`docAdmin`|Card inset|20px vertical|12px|drift|T-1037|`shots/docAdmin-light-pair.png`|
|`docAdmin`-46|`docAdmin`|Card side inset|22px|12px|drift|T-1037|`shots/docAdmin-light-pair.png`|
|`docAdmin`-47|`docAdmin`|Selected outline|Thin dark edge within card|2px external ink ring|drift|T-1037|`shots/docAdmin-light-pair.png`|
|`docAdmin`-48|`docAdmin`|Thumbnail stage|248×150|355×224|drift|T-1041|`shots/docAdmin-light-pair.png`|
|`docAdmin`-49|`docAdmin`|Thumbnail scale|Small paper with generous margins|Near full-height form|drift|T-1041|`shots/docAdmin-light-pair.png`|
|`docAdmin`-50|`docAdmin`|Thumbnail art|Schematic with colored rule|Rendered black and green document|drift|T-1041|`shots/docAdmin-light-pair.png`|
|`docAdmin`-51|`docAdmin`|Stack rotation|Loose angled stack on cards|Upright page|drift|T-1041|`shots/docAdmin-light-pair.png`|
|`docAdmin`-52|`docAdmin`|Card metadata|Category above title|Title first|drift|T-1041|`shots/docAdmin-light-pair.png`|
|`docAdmin`-53|`docAdmin`|File format|Right aligned on category row|Separate row under category|drift|T-1041|`shots/docAdmin-light-pair.png`|
|`docAdmin`-54|`docAdmin`|Fillable flag|Absent from grid|Green tag alongside PDF|drift|T-1041|`shots/docAdmin-light-pair.png`|
|`docAdmin`-55|`docAdmin`|Description|One short line or two|Extended multiline summary|drift|T-1041|`shots/docAdmin-light-pair.png`|
|`docAdmin`-56|`docAdmin`|Preview alignment|Below toolbar|Starts at toolbar height|drift|T-1041|`shots/docAdmin-light-pair.png`|
|`docAdmin`-57|`docAdmin`|Preview width|360px|500px|drift|T-1041|`shots/docAdmin-light-pair.png`|
|`docAdmin`-58|`docAdmin`|Preview format tag|Beside heading|Below heading|drift|T-1041|`shots/docAdmin-light-pair.png`|
|`docAdmin`-59|`docAdmin`|Preview scroll|Compact sticky group|Inner vertical scrollbar|drift|T-1041|`shots/docAdmin-light-pair.png`|
|`docAdmin`-60|`docAdmin`|Preview stage|Small stylized page|Full document with readable fields|drift|T-1041|`shots/docAdmin-light-pair.png`|
|`docAdmin`-61|`docAdmin`|Church field|Immediately under miniature|Below tall preview|drift|T-1041|`shots/docAdmin-light-pair.png`|
|`docAdmin`-62|`docAdmin`|Meeting selector|Visible under church name|Template-dependent, outside first view|drift|T-1041|`shots/docAdmin-light-pair.png`|
|`docAdmin`-63|`docAdmin`|Preview action|Inside first viewport|Below preview|drift|T-1041|`shots/docAdmin-light-pair.png`|
|`docAdmin`-64|`docAdmin`|Download action|Inside first viewport|Below preview|drift|T-1041|`shots/docAdmin-light-pair.png`|
|`docAdmin`-65|`docAdmin`|Saved history|Right column below options|Full-width after grid|drift|T-1041|`shots/docAdmin-light-pair.png`|
|`docAdmin`-66|`docAdmin`|First tile|Response card|Core Group Commitment Card|drift|T-1041|`shots/docAdmin-light-pair.png`|
|`docAdmin`-67|`docAdmin`|Selection|First red-accent response|First black-header commitment|drift|T-1041|`shots/docAdmin-light-pair.png`|
|`docAdmin`-68|`docAdmin`|Copies|20, 40 and 60 presets|No print quantity in template generation inputs|not built yet|Deferred|`shots/docAdmin-light-pair.png`|
|`docList`-01|`docList`|Main nav x|345|334|drift|T-1038|`shots/docList-light-pair.png`|
|`docList`-02|`docList`|Main nav width|490|587|drift|T-1038|`shots/docList-light-pair.png`|
|`docList`-03|`docList`|Main nav gap|2px|normal|drift|T-1038|`shots/docList-light-pair.png`|
|`docList`-04|`docList`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/docList-light-pair.png`|
|`docList`-05|`docList`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/docList-light-pair.png`|
|`docList`-06|`docList`|Middle rail y|325|345|drift|T-1038|`shots/docList-light-pair.png`|
|`docList`-07|`docList`|Middle rail height|222|170|drift|T-1038|`shots/docList-light-pair.png`|
|`docList`-08|`docList`|Utility group x|969|1044|drift|T-1038|`shots/docList-light-pair.png`|
|`docList`-09|`docList`|Utility group width|228|178|drift|T-1038|`shots/docList-light-pair.png`|
|`docList`-10|`docList`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/docList-light-pair.png`|
|`docList`-11|`docList`|Overview nav x|353|342|drift|T-1038|`shots/docList-light-pair.png`|
|`docList`-12|`docList`|Overview nav line height|21.75px|18px|drift|T-1038|`shots/docList-light-pair.png`|
|`docList`-13|`docList`|People nav x|445|434|drift|T-1038|`shots/docList-light-pair.png`|
|`docList`-14|`docList`|People nav line height|21.75px|18px|drift|T-1038|`shots/docList-light-pair.png`|
|`docList`-15|`docList`|Meetings nav x|520|509|drift|T-1038|`shots/docList-light-pair.png`|
|`docList`-16|`docList`|Meetings nav line height|21.75px|18px|drift|T-1038|`shots/docList-light-pair.png`|
|`docList`-17|`docList`|Tasks nav x|611|697|drift|T-1038|`shots/docList-light-pair.png`|
|`docList`-18|`docList`|Tasks nav line height|21.75px|18px|drift|T-1038|`shots/docList-light-pair.png`|
|`docList`-19|`docList`|Ministries nav x|677|763|drift|T-1038|`shots/docList-light-pair.png`|
|`docList`-20|`docList`|Ministries nav line height|21.75px|18px|drift|T-1038|`shots/docList-light-pair.png`|
|`docList`-21|`docList`|Wiki nav x|772|857|drift|T-1038|`shots/docList-light-pair.png`|
|`docList`-22|`docList`|Wiki nav line height|21.75px|18px|drift|T-1038|`shots/docList-light-pair.png`|
|`docList`-23|`docList`|Notifications nav x|1027|1052|drift|T-1038|`shots/docList-light-pair.png`|
|`docList`-24|`docList`|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/docList-light-pair.png`|
|`docList`-25|`docList`|Launch nav y|387|355|drift|T-1038|`shots/docList-light-pair.png`|
|`docList`-26|`docList`|Plant Intelligence nav y|335|407|drift|T-1038|`shots/docList-light-pair.png`|
|`docList`-27|`docList`|Documents nav y|491|459|drift|T-1038|`shots/docList-light-pair.png`|
|`docList`-28|`docList`|Guide nav padding|1px 6px|0px|drift|T-1038|`shots/docList-light-pair.png`|
|`docList`-29|`docList`|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/docList-light-pair.png`|
|`docList`-30|`docList`|Page title width|523|1000|drift|T-1037|`shots/docList-light-pair.png`|
|`docList`-31|`docList`|Page title weight|500|400|drift|T-1037|`shots/docList-light-pair.png`|
|`docList`-32|`docList`|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/docList-dark-pair.png`|
|`docList`-33|`docList`|Subtitle width|523|760|drift|T-1038|`shots/docList-light-pair.png`|
|`docList`-34|`docList`|Header destination|Written documents|Church documents, written list below templates|drift|T-1041|`shots/docList-light-pair.png`|
|`docList`-35|`docList`|Written count|9 badge|No header count from documents.`listOwned`|wiring-only|T-1041|`shots/docList-light-pair.png`|
|`docList`-36|`docList`|Header file glyph|Outlined sheet|Text only|drift|T-1041|`shots/docList-light-pair.png`|
|`docList`-37|`docList`|History clock|Circular arrow|Text only|drift|T-1041|`shots/docList-light-pair.png`|
|`docList`-38|`docList`|Tabs container|Content width|Stretches across template column|drift|T-1041|`shots/docList-light-pair.png`|
|`docList`-39|`docList`|All count|White selected chip with count 11|Separate shaded badge for live count|drift|T-1041|`shots/docList-light-pair.png`|
|`docList`-40|`docList`|Search alignment|Right of tabs|Next row left|drift|T-1041|`shots/docList-light-pair.png`|
|`docList`-41|`docList`|Grid tracks|Three|Two|drift|T-1041|`shots/docList-light-pair.png`|
|`docList`-42|`docList`|Grid gutter to editor|20px|Narrow gap before independent scroller|drift|T-1041|`shots/docList-light-pair.png`|
|`docList`-43|`docList`|Card surface|`#FAFBFC` / `#161A1F`|`#FFFFFF` / `#1C2026` raised|drift|T-1037|`shots/docList-light-pair.png`|
|`docList`-44|`docList`|Card stroke|1px translucent white|No border width, outline via shadow|drift|T-1037|`shots/docList-light-pair.png`|
|`docList`-45|`docList`|Card inset|20px vertical|12px|drift|T-1037|`shots/docList-light-pair.png`|
|`docList`-46|`docList`|Card side inset|22px|12px|drift|T-1037|`shots/docList-light-pair.png`|
|`docList`-47|`docList`|Selected outline|Thin dark edge within card|2px external ink ring|drift|T-1037|`shots/docList-light-pair.png`|
|`docList`-48|`docList`|Thumbnail stage|248×150|355×224|drift|T-1041|`shots/docList-light-pair.png`|
|`docList`-49|`docList`|Thumbnail scale|Small paper with generous margins|Near full-height form|drift|T-1041|`shots/docList-light-pair.png`|
|`docList`-50|`docList`|Thumbnail art|Schematic with colored rule|Rendered black and green document|drift|T-1041|`shots/docList-light-pair.png`|
|`docList`-51|`docList`|Stack rotation|Loose angled stack on cards|Upright page|drift|T-1041|`shots/docList-light-pair.png`|
|`docList`-52|`docList`|Card metadata|Category above title|Title first|drift|T-1041|`shots/docList-light-pair.png`|
|`docList`-53|`docList`|File format|Right aligned on category row|Separate row under category|drift|T-1041|`shots/docList-light-pair.png`|
|`docList`-54|`docList`|Fillable flag|Absent from grid|Green tag alongside PDF|drift|T-1041|`shots/docList-light-pair.png`|
|`docList`-55|`docList`|Description|One short line or two|Extended multiline summary|drift|T-1041|`shots/docList-light-pair.png`|
|`docList`-56|`docList`|Preview alignment|Below toolbar|Starts at toolbar height|drift|T-1041|`shots/docList-light-pair.png`|
|`docList`-57|`docList`|Preview width|360px|500px|drift|T-1041|`shots/docList-light-pair.png`|
|`docList`-58|`docList`|Preview format tag|Beside heading|Below heading|drift|T-1041|`shots/docList-light-pair.png`|
|`docList`-59|`docList`|Preview scroll|Compact sticky group|Inner vertical scrollbar|drift|T-1041|`shots/docList-light-pair.png`|
|`docList`-60|`docList`|Preview stage|Small stylized page|Full document with readable fields|drift|T-1041|`shots/docList-light-pair.png`|
|`docList`-61|`docList`|Church field|Immediately under miniature|Below tall preview|drift|T-1041|`shots/docList-light-pair.png`|
|`docList`-62|`docList`|Meeting selector|Visible under church name|Template-dependent, outside first view|drift|T-1041|`shots/docList-light-pair.png`|
|`docList`-63|`docList`|Preview action|Inside first viewport|Below preview|drift|T-1041|`shots/docList-light-pair.png`|
|`docList`-64|`docList`|Download action|Inside first viewport|Below preview|drift|T-1041|`shots/docList-light-pair.png`|
|`docList`-65|`docList`|Saved history|Right column below options|Full-width after grid|drift|T-1041|`shots/docList-light-pair.png`|
|`docList`-66|`docList`|First tile|Response card|Core Group Commitment Card|drift|T-1041|`shots/docList-light-pair.png`|
|`docList`-67|`docList`|Selection|First red-accent response|First black-header commitment|drift|T-1041|`shots/docList-light-pair.png`|
|`docList`-68|`docList`|Copies|20, 40 and 60 presets|No print quantity in template generation inputs|not built yet|Deferred|`shots/docList-light-pair.png`|
|mdocs-01|mdocs|Main nav x|345|378|drift|T-1038|`shots/mdocs-light-pair.png`|
|mdocs-02|mdocs|Main nav gap|2px|normal|drift|T-1038|`shots/mdocs-light-pair.png`|
|mdocs-03|mdocs|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Documents|drift|T-1038|`shots/mdocs-light-pair.png`|
|mdocs-04|mdocs|Middle rail y|325|364|drift|T-1038|`shots/mdocs-light-pair.png`|
|mdocs-05|mdocs|Middle rail height|222|118|drift|T-1038|`shots/mdocs-light-pair.png`|
|mdocs-06|mdocs|Utility group x|969|1036|drift|T-1038|`shots/mdocs-light-pair.png`|
|mdocs-07|mdocs|Utility group width|228|178|drift|T-1038|`shots/mdocs-light-pair.png`|
|mdocs-08|mdocs|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/mdocs-light-pair.png`|
|mdocs-09|mdocs|Overview nav x|353|386|drift|T-1038|`shots/mdocs-light-pair.png`|
|mdocs-10|mdocs|Overview nav line height|21.75px|18px|drift|T-1038|`shots/mdocs-light-pair.png`|
|mdocs-11|mdocs|People nav x|445|479|drift|T-1038|`shots/mdocs-light-pair.png`|
|mdocs-12|mdocs|People nav line height|21.75px|18px|drift|T-1038|`shots/mdocs-light-pair.png`|
|mdocs-13|mdocs|Meetings nav x|520|554|drift|T-1038|`shots/mdocs-light-pair.png`|
|mdocs-14|mdocs|Meetings nav line height|21.75px|18px|drift|T-1038|`shots/mdocs-light-pair.png`|
|mdocs-15|mdocs|Tasks nav x|611|645|drift|T-1038|`shots/mdocs-light-pair.png`|
|mdocs-16|mdocs|Tasks nav line height|21.75px|18px|drift|T-1038|`shots/mdocs-light-pair.png`|
|mdocs-17|mdocs|Ministries nav x|677|711|drift|T-1038|`shots/mdocs-light-pair.png`|
|mdocs-18|mdocs|Ministries nav line height|21.75px|18px|drift|T-1038|`shots/mdocs-light-pair.png`|
|mdocs-19|mdocs|Wiki nav x|772|806|drift|T-1038|`shots/mdocs-light-pair.png`|
|mdocs-20|mdocs|Wiki nav line height|21.75px|18px|drift|T-1038|`shots/mdocs-light-pair.png`|
|mdocs-21|mdocs|Notifications nav x|1027|1044|drift|T-1038|`shots/mdocs-light-pair.png`|
|mdocs-22|mdocs|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/mdocs-light-pair.png`|
|mdocs-23|mdocs|Launch nav y|387|374|drift|T-1038|`shots/mdocs-light-pair.png`|
|mdocs-24|mdocs|Documents nav y|491|426|drift|T-1038|`shots/mdocs-light-pair.png`|
|mdocs-25|mdocs|Guide nav padding|1px 6px|0px|drift|T-1038|`shots/mdocs-light-pair.png`|
|mdocs-26|mdocs|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/mdocs-light-pair.png`|
|mdocs-27|mdocs|Member notice|No banner|Blue access notice above heading|drift|T-1038|`shots/mdocs-light-pair.png`|
|mdocs-28|mdocs|Page title y|108|170|drift|T-1037|`shots/mdocs-light-pair.png`|
|mdocs-29|mdocs|Page title width|523|1000|drift|T-1037|`shots/mdocs-light-pair.png`|
|mdocs-30|mdocs|Page title weight|500|400|drift|T-1037|`shots/mdocs-light-pair.png`|
|mdocs-31|mdocs|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/mdocs-dark-pair.png`|
|mdocs-32|mdocs|Subtitle y|171|233|drift|T-1038|`shots/mdocs-light-pair.png`|
|mdocs-33|mdocs|Subtitle width|523|760|drift|T-1038|`shots/mdocs-light-pair.png`|
|mdocs-34|mdocs|Header destination|Written documents|Church documents, written list below templates|drift|T-1041|`shots/mdocs-light-pair.png`|
|mdocs-35|mdocs|Written count|9 badge|No header count from documents.`listOwned`|wiring-only|T-1041|`shots/mdocs-light-pair.png`|
|mdocs-36|mdocs|Header file glyph|Outlined sheet|Text only|drift|T-1041|`shots/mdocs-light-pair.png`|
|mdocs-37|mdocs|History clock|Circular arrow|Text only|drift|T-1041|`shots/mdocs-light-pair.png`|
|mdocs-38|mdocs|Tabs container|Content width|Stretches across template column|drift|T-1041|`shots/mdocs-light-pair.png`|
|mdocs-39|mdocs|All count|White selected chip with count 11|Separate shaded badge for live count|drift|T-1041|`shots/mdocs-light-pair.png`|
|mdocs-40|mdocs|Search alignment|Right of tabs|Next row left|drift|T-1041|`shots/mdocs-light-pair.png`|
|mdocs-41|mdocs|Grid tracks|Three|Two|drift|T-1041|`shots/mdocs-light-pair.png`|
|mdocs-42|mdocs|Grid gutter to editor|20px|Narrow gap before independent scroller|drift|T-1041|`shots/mdocs-light-pair.png`|
|mdocs-43|mdocs|Card surface|`#FAFBFC` / `#161A1F`|`#FFFFFF` / `#1C2026` raised|drift|T-1037|`shots/mdocs-light-pair.png`|
|mdocs-44|mdocs|Card stroke|1px translucent white|No border width, outline via shadow|drift|T-1037|`shots/mdocs-light-pair.png`|
|mdocs-45|mdocs|Card inset|20px vertical|12px|drift|T-1037|`shots/mdocs-light-pair.png`|
|mdocs-46|mdocs|Card side inset|22px|12px|drift|T-1037|`shots/mdocs-light-pair.png`|
|mdocs-47|mdocs|Selected outline|Thin dark edge within card|2px external ink ring|drift|T-1037|`shots/mdocs-light-pair.png`|
|mdocs-48|mdocs|Thumbnail stage|248×150|355×224|drift|T-1041|`shots/mdocs-light-pair.png`|
|mdocs-49|mdocs|Thumbnail scale|Small paper with generous margins|Near full-height form|drift|T-1041|`shots/mdocs-light-pair.png`|
|mdocs-50|mdocs|Thumbnail art|Schematic with colored rule|Rendered black and green document|drift|T-1041|`shots/mdocs-light-pair.png`|
|mdocs-51|mdocs|Stack rotation|Loose angled stack on cards|Upright page|drift|T-1041|`shots/mdocs-light-pair.png`|
|mdocs-52|mdocs|Card metadata|Category above title|Title first|drift|T-1041|`shots/mdocs-light-pair.png`|
|mdocs-53|mdocs|File format|Right aligned on category row|Separate row under category|drift|T-1041|`shots/mdocs-light-pair.png`|
|mdocs-54|mdocs|Fillable flag|Absent from grid|Green tag alongside PDF|drift|T-1041|`shots/mdocs-light-pair.png`|
|mdocs-55|mdocs|Description|One short line or two|Extended multiline summary|drift|T-1041|`shots/mdocs-light-pair.png`|
|mdocs-56|mdocs|Preview alignment|Below toolbar|Starts at toolbar height|drift|T-1041|`shots/mdocs-light-pair.png`|
|mdocs-57|mdocs|Preview width|360px|500px|drift|T-1041|`shots/mdocs-light-pair.png`|
|mdocs-58|mdocs|Preview format tag|Beside heading|Below heading|drift|T-1041|`shots/mdocs-light-pair.png`|
|mdocs-59|mdocs|Preview scroll|Compact sticky group|Inner vertical scrollbar|drift|T-1041|`shots/mdocs-light-pair.png`|
|mdocs-60|mdocs|Preview stage|Small stylized page|Full document with readable fields|drift|T-1041|`shots/mdocs-light-pair.png`|
|mdocs-61|mdocs|Church field|Immediately under miniature|Below tall preview|drift|T-1041|`shots/mdocs-light-pair.png`|
|mdocs-62|mdocs|Meeting selector|Visible under church name|Template-dependent, outside first view|drift|T-1041|`shots/mdocs-light-pair.png`|
|mdocs-63|mdocs|Preview action|Inside first viewport|Below preview|drift|T-1041|`shots/mdocs-light-pair.png`|
|mdocs-64|mdocs|Download action|Inside first viewport|Below preview|drift|T-1041|`shots/mdocs-light-pair.png`|
|mdocs-65|mdocs|Saved history|Right column below options|Full-width after grid|drift|T-1041|`shots/mdocs-light-pair.png`|
|mdocs-66|mdocs|Copies|20, 40 and 60 presets|No print quantity in template generation inputs|not built yet|Deferred|`shots/mdocs-light-pair.png`|
|docssearch-01|docssearch|Main nav x|352|322|drift|T-1038|`shots/docssearch-light-pair.png`|
|docssearch-02|docssearch|Main nav width|490|587|drift|T-1038|`shots/docssearch-light-pair.png`|
|docssearch-03|docssearch|Main nav gap|2px|normal|drift|T-1038|`shots/docssearch-light-pair.png`|
|docssearch-04|docssearch|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/docssearch-light-pair.png`|
|docssearch-05|docssearch|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/docssearch-light-pair.png`|
|docssearch-06|docssearch|Middle rail y|325|345|drift|T-1038|`shots/docssearch-light-pair.png`|
|docssearch-07|docssearch|Middle rail height|222|170|drift|T-1038|`shots/docssearch-light-pair.png`|
|docssearch-08|docssearch|Utility group x|984|1019|drift|T-1038|`shots/docssearch-light-pair.png`|
|docssearch-09|docssearch|Utility group width|228|178|drift|T-1038|`shots/docssearch-light-pair.png`|
|docssearch-10|docssearch|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/docssearch-light-pair.png`|
|docssearch-11|docssearch|Overview nav x|360|330|drift|T-1038|`shots/docssearch-light-pair.png`|
|docssearch-12|docssearch|Overview nav line height|21.75px|18px|drift|T-1038|`shots/docssearch-light-pair.png`|
|docssearch-13|docssearch|People nav x|453|422|drift|T-1038|`shots/docssearch-light-pair.png`|
|docssearch-14|docssearch|People nav line height|21.75px|18px|drift|T-1038|`shots/docssearch-light-pair.png`|
|docssearch-15|docssearch|Meetings nav x|528|497|drift|T-1038|`shots/docssearch-light-pair.png`|
|docssearch-16|docssearch|Meetings nav line height|21.75px|18px|drift|T-1038|`shots/docssearch-light-pair.png`|
|docssearch-17|docssearch|Tasks nav x|619|685|drift|T-1038|`shots/docssearch-light-pair.png`|
|docssearch-18|docssearch|Tasks nav line height|21.75px|18px|drift|T-1038|`shots/docssearch-light-pair.png`|
|docssearch-19|docssearch|Ministries nav x|685|750|drift|T-1038|`shots/docssearch-light-pair.png`|
|docssearch-20|docssearch|Ministries nav line height|21.75px|18px|drift|T-1038|`shots/docssearch-light-pair.png`|
|docssearch-21|docssearch|Wiki nav x|779|845|drift|T-1038|`shots/docssearch-light-pair.png`|
|docssearch-22|docssearch|Wiki nav line height|21.75px|18px|drift|T-1038|`shots/docssearch-light-pair.png`|
|docssearch-23|docssearch|Notifications nav x|1042|1027|drift|T-1038|`shots/docssearch-light-pair.png`|
|docssearch-24|docssearch|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/docssearch-light-pair.png`|
|docssearch-25|docssearch|Launch nav y|387|355|drift|T-1038|`shots/docssearch-light-pair.png`|
|docssearch-26|docssearch|Plant Intelligence nav y|335|407|drift|T-1038|`shots/docssearch-light-pair.png`|
|docssearch-27|docssearch|Documents nav y|491|459|drift|T-1038|`shots/docssearch-light-pair.png`|
|docssearch-28|docssearch|Guide nav padding|1px 6px|0px|drift|T-1038|`shots/docssearch-light-pair.png`|
|docssearch-29|docssearch|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/docssearch-light-pair.png`|
|docssearch-30|docssearch|Page title width|523|1000|drift|T-1037|`shots/docssearch-light-pair.png`|
|docssearch-31|docssearch|Page title weight|500|400|drift|T-1037|`shots/docssearch-light-pair.png`|
|docssearch-32|docssearch|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/docssearch-dark-pair.png`|
|docssearch-33|docssearch|Subtitle width|523|760|drift|T-1038|`shots/docssearch-light-pair.png`|
|docssearch-34|docssearch|Header destination|Written documents|Church documents, written list below templates|drift|T-1041|`shots/docssearch-light-pair.png`|
|docssearch-35|docssearch|Written count|9 badge|No header count from documents.`listOwned`|wiring-only|T-1041|`shots/docssearch-light-pair.png`|
|docssearch-36|docssearch|Header file glyph|Outlined sheet|Text only|drift|T-1041|`shots/docssearch-light-pair.png`|
|docssearch-37|docssearch|History clock|Circular arrow|Text only|drift|T-1041|`shots/docssearch-light-pair.png`|
|docssearch-38|docssearch|Tabs container|Content width|Stretches across template column|drift|T-1041|`shots/docssearch-light-pair.png`|
|docssearch-39|docssearch|All count|White selected chip with count 11|Separate shaded badge for live count|drift|T-1041|`shots/docssearch-light-pair.png`|
|docssearch-40|docssearch|Search alignment|Right of tabs|Next row left|drift|T-1041|`shots/docssearch-light-pair.png`|
|docssearch-41|docssearch|Grid tracks|Three|Two|drift|T-1041|`shots/docssearch-light-pair.png`|
|docssearch-42|docssearch|Grid gutter to editor|20px|Narrow gap before independent scroller|drift|T-1041|`shots/docssearch-light-pair.png`|
|docssearch-43|docssearch|Card surface|`#FAFBFC` / `#161A1F`|`#FFFFFF` / `#1C2026` raised|drift|T-1037|`shots/docssearch-light-pair.png`|
|docssearch-44|docssearch|Card stroke|1px translucent white|No border width, outline via shadow|drift|T-1037|`shots/docssearch-light-pair.png`|
|docssearch-45|docssearch|Card inset|20px vertical|12px|drift|T-1037|`shots/docssearch-light-pair.png`|
|docssearch-46|docssearch|Card side inset|22px|12px|drift|T-1037|`shots/docssearch-light-pair.png`|
|docssearch-47|docssearch|Selected outline|Thin dark edge within card|2px external ink ring|drift|T-1037|`shots/docssearch-light-pair.png`|
|docssearch-48|docssearch|Thumbnail stage|248×150|355×224|drift|T-1041|`shots/docssearch-light-pair.png`|
|docssearch-49|docssearch|Thumbnail scale|Small paper with generous margins|Near full-height form|drift|T-1041|`shots/docssearch-light-pair.png`|
|docssearch-50|docssearch|Thumbnail art|Schematic with colored rule|Rendered black and green document|drift|T-1041|`shots/docssearch-light-pair.png`|
|docssearch-51|docssearch|Stack rotation|Loose angled stack on cards|Upright page|drift|T-1041|`shots/docssearch-light-pair.png`|
|docssearch-52|docssearch|Card metadata|Category above title|Title first|drift|T-1041|`shots/docssearch-light-pair.png`|
|docssearch-53|docssearch|File format|Right aligned on category row|Separate row under category|drift|T-1041|`shots/docssearch-light-pair.png`|
|docssearch-54|docssearch|Fillable flag|Absent from grid|Green tag alongside PDF|drift|T-1041|`shots/docssearch-light-pair.png`|
|docssearch-55|docssearch|Description|One short line or two|Extended multiline summary|drift|T-1041|`shots/docssearch-light-pair.png`|
|docssearch-56|docssearch|Preview alignment|Below toolbar|Starts at toolbar height|drift|T-1041|`shots/docssearch-light-pair.png`|
|docssearch-57|docssearch|Preview width|360px|500px|drift|T-1041|`shots/docssearch-light-pair.png`|
|docssearch-58|docssearch|Preview format tag|Beside heading|Below heading|drift|T-1041|`shots/docssearch-light-pair.png`|
|docssearch-59|docssearch|Preview scroll|Compact sticky group|Inner vertical scrollbar|drift|T-1041|`shots/docssearch-light-pair.png`|
|docssearch-60|docssearch|Preview stage|Small stylized page|Full document with readable fields|drift|T-1041|`shots/docssearch-light-pair.png`|
|docssearch-61|docssearch|Church field|Immediately under miniature|Below tall preview|drift|T-1041|`shots/docssearch-light-pair.png`|
|docssearch-62|docssearch|Meeting selector|Visible under church name|Template-dependent, outside first view|drift|T-1041|`shots/docssearch-light-pair.png`|
|docssearch-63|docssearch|Preview action|Inside first viewport|Below preview|drift|T-1041|`shots/docssearch-light-pair.png`|
|docssearch-64|docssearch|Download action|Inside first viewport|Below preview|drift|T-1041|`shots/docssearch-light-pair.png`|
|docssearch-65|docssearch|Saved history|Right column below options|Full-width after grid|drift|T-1041|`shots/docssearch-light-pair.png`|
|docssearch-66|docssearch|Copies|20, 40 and 60 presets|No print quantity in template generation inputs|not built yet|Deferred|`shots/docssearch-light-pair.png`|
|docssearch-67|docssearch|Clear affordance|No trailing control after vision|Blue × at right of populated field|drift|T-1041|`shots/docssearch-light-pair.png`|
|docssearch-68|docssearch|Search input x|1176|148|drift|T-1041|`shots/docssearch-light-pair.png`|
|docssearch-69|docssearch|Search input y|229|272|drift|T-1041|`shots/docssearch-light-pair.png`|
|docssearch-70|docssearch|Search input width|224px|717px|drift|T-1041|`shots/docssearch-light-pair.png`|
|docssearch-71|docssearch|Search input height|22px|44px|drift|T-1041|`shots/docssearch-light-pair.png`|
|docssearch-72|docssearch|Search response|Typed text leaves Commitment examples in grid|Grid filters to Vision meetings|drift|T-1041|`shots/docssearch-light-pair.png`|
|docssearch-73|docssearch|Selected tile y|280|332|drift|T-1041|`shots/docssearch-light-pair.png`|
|docssearch-74|docssearch|Selected tile width|299px|379px|drift|T-1041|`shots/docssearch-light-pair.png`|
|docssearch-75|docssearch|Selected tile height|296px|414px|drift|T-1041|`shots/docssearch-light-pair.png`|
|docssearch-76|docssearch|Second tile|Guest sign-in sheet at `x421`|Guest sign-in sheet at `x501`|drift|T-1041|`shots/docssearch-light-pair.png`|
|docssearch-77|docssearch|Third tile|Vision meeting agenda in top row|Next row|drift|T-1041|`shots/docssearch-light-pair.png`|
|focus-01|focus|Main nav x|345|322|drift|T-1038|`shots/focus-light-pair.png`|
|focus-02|focus|Main nav width|490|587|drift|T-1038|`shots/focus-light-pair.png`|
|focus-03|focus|Main nav gap|2px|normal|drift|T-1038|`shots/focus-light-pair.png`|
|focus-04|focus|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/focus-light-pair.png`|
|focus-05|focus|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/focus-light-pair.png`|
|focus-06|focus|Middle rail y|325|345|drift|T-1038|`shots/focus-light-pair.png`|
|focus-07|focus|Middle rail height|222|170|drift|T-1038|`shots/focus-light-pair.png`|
|focus-08|focus|Utility group x|969|1019|drift|T-1038|`shots/focus-light-pair.png`|
|focus-09|focus|Utility group width|228|178|drift|T-1038|`shots/focus-light-pair.png`|
|focus-10|focus|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/focus-light-pair.png`|
|focus-11|focus|Overview nav x|353|330|drift|T-1038|`shots/focus-light-pair.png`|
|focus-12|focus|Overview nav line height|21.75px|18px|drift|T-1038|`shots/focus-light-pair.png`|
|focus-13|focus|People nav x|445|422|drift|T-1038|`shots/focus-light-pair.png`|
|focus-14|focus|People nav line height|21.75px|18px|drift|T-1038|`shots/focus-light-pair.png`|
|focus-15|focus|Meetings nav x|520|497|drift|T-1038|`shots/focus-light-pair.png`|
|focus-16|focus|Meetings nav line height|21.75px|18px|drift|T-1038|`shots/focus-light-pair.png`|
|focus-17|focus|Tasks nav x|611|685|drift|T-1038|`shots/focus-light-pair.png`|
|focus-18|focus|Tasks nav line height|21.75px|18px|drift|T-1038|`shots/focus-light-pair.png`|
|focus-19|focus|Ministries nav x|677|750|drift|T-1038|`shots/focus-light-pair.png`|
|focus-20|focus|Ministries nav line height|21.75px|18px|drift|T-1038|`shots/focus-light-pair.png`|
|focus-21|focus|Wiki nav x|772|845|drift|T-1038|`shots/focus-light-pair.png`|
|focus-22|focus|Wiki nav line height|21.75px|18px|drift|T-1038|`shots/focus-light-pair.png`|
|focus-23|focus|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/focus-light-pair.png`|
|focus-24|focus|Launch nav y|387|355|drift|T-1038|`shots/focus-light-pair.png`|
|focus-25|focus|Plant Intelligence nav y|335|407|drift|T-1038|`shots/focus-light-pair.png`|
|focus-26|focus|Documents nav y|491|459|drift|T-1038|`shots/focus-light-pair.png`|
|focus-27|focus|Guide nav padding|1px 6px|0px|drift|T-1038|`shots/focus-light-pair.png`|
|focus-28|focus|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/focus-light-pair.png`|
|focus-29|focus|Page title width|523|1000|drift|T-1037|`shots/focus-light-pair.png`|
|focus-30|focus|Page title weight|500|400|drift|T-1037|`shots/focus-light-pair.png`|
|focus-31|focus|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/focus-dark-pair.png`|
|focus-32|focus|Subtitle width|523|760|drift|T-1038|`shots/focus-light-pair.png`|
|focus-33|focus|Header destination|Written documents|Church documents, written list below templates|drift|T-1041|`shots/focus-light-pair.png`|
|focus-34|focus|Written count|9 badge|No header count from documents.`listOwned`|wiring-only|T-1041|`shots/focus-light-pair.png`|
|focus-35|focus|Header file glyph|Outlined sheet|Text only|drift|T-1041|`shots/focus-light-pair.png`|
|focus-36|focus|History clock|Circular arrow|Text only|drift|T-1041|`shots/focus-light-pair.png`|
|focus-37|focus|Tabs container|Content width|Stretches across template column|drift|T-1041|`shots/focus-light-pair.png`|
|focus-38|focus|All count|White selected chip with count 11|Separate shaded badge for live count|drift|T-1041|`shots/focus-light-pair.png`|
|focus-39|focus|Search alignment|Right of tabs|Next row left|drift|T-1041|`shots/focus-light-pair.png`|
|focus-40|focus|Grid tracks|Three|Two|drift|T-1041|`shots/focus-light-pair.png`|
|focus-41|focus|Grid gutter to editor|20px|Narrow gap before independent scroller|drift|T-1041|`shots/focus-light-pair.png`|
|focus-42|focus|Card surface|`#FAFBFC` / `#161A1F`|`#FFFFFF` / `#1C2026` raised|drift|T-1037|`shots/focus-light-pair.png`|
|focus-43|focus|Card stroke|1px translucent white|No border width, outline via shadow|drift|T-1037|`shots/focus-light-pair.png`|
|focus-44|focus|Card inset|20px vertical|12px|drift|T-1037|`shots/focus-light-pair.png`|
|focus-45|focus|Card side inset|22px|12px|drift|T-1037|`shots/focus-light-pair.png`|
|focus-46|focus|Selected outline|Thin dark edge within card|2px external ink ring|drift|T-1037|`shots/focus-light-pair.png`|
|focus-47|focus|Thumbnail stage|248×150|355×224|drift|T-1041|`shots/focus-light-pair.png`|
|focus-48|focus|Thumbnail scale|Small paper with generous margins|Near full-height form|drift|T-1041|`shots/focus-light-pair.png`|
|focus-49|focus|Thumbnail art|Schematic with colored rule|Rendered black and green document|drift|T-1041|`shots/focus-light-pair.png`|
|focus-50|focus|Stack rotation|Loose angled stack on cards|Upright page|drift|T-1041|`shots/focus-light-pair.png`|
|focus-51|focus|Card metadata|Category above title|Title first|drift|T-1041|`shots/focus-light-pair.png`|
|focus-52|focus|File format|Right aligned on category row|Separate row under category|drift|T-1041|`shots/focus-light-pair.png`|
|focus-53|focus|Fillable flag|Absent from grid|Green tag alongside PDF|drift|T-1041|`shots/focus-light-pair.png`|
|focus-54|focus|Description|One short line or two|Extended multiline summary|drift|T-1041|`shots/focus-light-pair.png`|
|focus-55|focus|Preview alignment|Below toolbar|Starts at toolbar height|drift|T-1041|`shots/focus-light-pair.png`|
|focus-56|focus|Preview width|360px|500px|drift|T-1041|`shots/focus-light-pair.png`|
|focus-57|focus|Preview format tag|Beside heading|Below heading|drift|T-1041|`shots/focus-light-pair.png`|
|focus-58|focus|Preview scroll|Compact sticky group|Inner vertical scrollbar|drift|T-1041|`shots/focus-light-pair.png`|
|focus-59|focus|Preview stage|Small stylized page|Full document with readable fields|drift|T-1041|`shots/focus-light-pair.png`|
|focus-60|focus|Church field|Immediately under miniature|Below tall preview|drift|T-1041|`shots/focus-light-pair.png`|
|focus-61|focus|Meeting selector|Visible under church name|Template-dependent, outside first view|drift|T-1041|`shots/focus-light-pair.png`|
|focus-62|focus|Preview action|Inside first viewport|Below preview|drift|T-1041|`shots/focus-light-pair.png`|
|focus-63|focus|Download action|Inside first viewport|Below preview|drift|T-1041|`shots/focus-light-pair.png`|
|focus-64|focus|Saved history|Right column below options|Full-width after grid|drift|T-1041|`shots/focus-light-pair.png`|
|focus-65|focus|First tile|Response card|Core Group Commitment Card|drift|T-1041|`shots/focus-light-pair.png`|
|focus-66|focus|Selection|First red-accent response|First black-header commitment|drift|T-1041|`shots/focus-light-pair.png`|
|focus-67|focus|Focus stroke|1.5px `#1C5BB5`|1px ink|drift|T-1037|`shots/focus-light-pair.png`|
|focus-68|focus|Halo width|5px|4px|drift|T-1037|`shots/focus-light-pair.png`|
|focus-69|focus|Halo tint|`#6AAEFF` at 25%|`#1C5BB5` at 28%|drift|T-1037|`shots/focus-light-pair.png`|
|focus-70|focus|Copies|20, 40 and 60 presets|No print quantity in template generation inputs|not built yet|Deferred|`shots/focus-light-pair.png`|
|hover-01|hover|Main nav x|345|322|drift|T-1038|`shots/hover-light-pair.png`|
|hover-02|hover|Main nav width|490|587|drift|T-1038|`shots/hover-light-pair.png`|
|hover-03|hover|Main nav gap|2px|normal|drift|T-1038|`shots/hover-light-pair.png`|
|hover-04|hover|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/hover-light-pair.png`|
|hover-05|hover|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/hover-light-pair.png`|
|hover-06|hover|Middle rail y|325|345|drift|T-1038|`shots/hover-light-pair.png`|
|hover-07|hover|Middle rail height|222|170|drift|T-1038|`shots/hover-light-pair.png`|
|hover-08|hover|Utility group x|969|1019|drift|T-1038|`shots/hover-light-pair.png`|
|hover-09|hover|Utility group width|228|178|drift|T-1038|`shots/hover-light-pair.png`|
|hover-10|hover|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/hover-light-pair.png`|
|hover-11|hover|Overview nav x|353|330|drift|T-1038|`shots/hover-light-pair.png`|
|hover-12|hover|Overview nav line height|21.75px|18px|drift|T-1038|`shots/hover-light-pair.png`|
|hover-13|hover|People nav x|445|422|drift|T-1038|`shots/hover-light-pair.png`|
|hover-14|hover|People nav line height|21.75px|18px|drift|T-1038|`shots/hover-light-pair.png`|
|hover-15|hover|Meetings nav x|520|497|drift|T-1038|`shots/hover-light-pair.png`|
|hover-16|hover|Meetings nav line height|21.75px|18px|drift|T-1038|`shots/hover-light-pair.png`|
|hover-17|hover|Tasks nav x|611|685|drift|T-1038|`shots/hover-light-pair.png`|
|hover-18|hover|Tasks nav line height|21.75px|18px|drift|T-1038|`shots/hover-light-pair.png`|
|hover-19|hover|Ministries nav x|677|750|drift|T-1038|`shots/hover-light-pair.png`|
|hover-20|hover|Ministries nav line height|21.75px|18px|drift|T-1038|`shots/hover-light-pair.png`|
|hover-21|hover|Wiki nav x|772|845|drift|T-1038|`shots/hover-light-pair.png`|
|hover-22|hover|Wiki nav line height|21.75px|18px|drift|T-1038|`shots/hover-light-pair.png`|
|hover-23|hover|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/hover-light-pair.png`|
|hover-24|hover|Launch nav y|387|355|drift|T-1038|`shots/hover-light-pair.png`|
|hover-25|hover|Plant Intelligence nav y|335|407|drift|T-1038|`shots/hover-light-pair.png`|
|hover-26|hover|Documents nav y|491|459|drift|T-1038|`shots/hover-light-pair.png`|
|hover-27|hover|Guide nav padding|1px 6px|0px|drift|T-1038|`shots/hover-light-pair.png`|
|hover-28|hover|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/hover-light-pair.png`|
|hover-29|hover|Page title width|523|1000|drift|T-1037|`shots/hover-light-pair.png`|
|hover-30|hover|Page title weight|500|400|drift|T-1037|`shots/hover-light-pair.png`|
|hover-31|hover|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/hover-dark-pair.png`|
|hover-32|hover|Subtitle width|523|760|drift|T-1038|`shots/hover-light-pair.png`|
|hover-33|hover|Header destination|Written documents|Church documents, written list below templates|drift|T-1041|`shots/hover-light-pair.png`|
|hover-34|hover|Written count|9 badge|No header count from documents.`listOwned`|wiring-only|T-1041|`shots/hover-light-pair.png`|
|hover-35|hover|Header file glyph|Outlined sheet|Text only|drift|T-1041|`shots/hover-light-pair.png`|
|hover-36|hover|History clock|Circular arrow|Text only|drift|T-1041|`shots/hover-light-pair.png`|
|hover-37|hover|Tabs container|Content width|Stretches across template column|drift|T-1041|`shots/hover-light-pair.png`|
|hover-38|hover|All count|White selected chip with count 11|Separate shaded badge for live count|drift|T-1041|`shots/hover-light-pair.png`|
|hover-39|hover|Search alignment|Right of tabs|Next row left|drift|T-1041|`shots/hover-light-pair.png`|
|hover-40|hover|Grid tracks|Three|Two|drift|T-1041|`shots/hover-light-pair.png`|
|hover-41|hover|Grid gutter to editor|20px|Narrow gap before independent scroller|drift|T-1041|`shots/hover-light-pair.png`|
|hover-42|hover|Card surface|`#FAFBFC` / `#161A1F`|`#FFFFFF` / `#1C2026` raised|drift|T-1037|`shots/hover-light-pair.png`|
|hover-43|hover|Card stroke|1px translucent white|No border width, outline via shadow|drift|T-1037|`shots/hover-light-pair.png`|
|hover-44|hover|Card inset|20px vertical|12px|drift|T-1037|`shots/hover-light-pair.png`|
|hover-45|hover|Card side inset|22px|12px|drift|T-1037|`shots/hover-light-pair.png`|
|hover-46|hover|Selected outline|Thin dark edge within card|2px external ink ring|drift|T-1037|`shots/hover-light-pair.png`|
|hover-47|hover|Thumbnail stage|248×150|355×224|drift|T-1041|`shots/hover-light-pair.png`|
|hover-48|hover|Thumbnail scale|Small paper with generous margins|Near full-height form|drift|T-1041|`shots/hover-light-pair.png`|
|hover-49|hover|Thumbnail art|Schematic with colored rule|Rendered black and green document|drift|T-1041|`shots/hover-light-pair.png`|
|hover-50|hover|Stack rotation|Loose angled stack on cards|Upright page|drift|T-1041|`shots/hover-light-pair.png`|
|hover-51|hover|Card metadata|Category above title|Title first|drift|T-1041|`shots/hover-light-pair.png`|
|hover-52|hover|File format|Right aligned on category row|Separate row under category|drift|T-1041|`shots/hover-light-pair.png`|
|hover-53|hover|Fillable flag|Absent from grid|Green tag alongside PDF|drift|T-1041|`shots/hover-light-pair.png`|
|hover-54|hover|Description|One short line or two|Extended multiline summary|drift|T-1041|`shots/hover-light-pair.png`|
|hover-55|hover|Preview alignment|Below toolbar|Starts at toolbar height|drift|T-1041|`shots/hover-light-pair.png`|
|hover-56|hover|Preview width|360px|500px|drift|T-1041|`shots/hover-light-pair.png`|
|hover-57|hover|Preview format tag|Beside heading|Below heading|drift|T-1041|`shots/hover-light-pair.png`|
|hover-58|hover|Preview scroll|Compact sticky group|Inner vertical scrollbar|drift|T-1041|`shots/hover-light-pair.png`|
|hover-59|hover|Preview stage|Small stylized page|Full document with readable fields|drift|T-1041|`shots/hover-light-pair.png`|
|hover-60|hover|Church field|Immediately under miniature|Below tall preview|drift|T-1041|`shots/hover-light-pair.png`|
|hover-61|hover|Meeting selector|Visible under church name|Template-dependent, outside first view|drift|T-1041|`shots/hover-light-pair.png`|
|hover-62|hover|Preview action|Inside first viewport|Below preview|drift|T-1041|`shots/hover-light-pair.png`|
|hover-63|hover|Download action|Inside first viewport|Below preview|drift|T-1041|`shots/hover-light-pair.png`|
|hover-64|hover|Saved history|Right column below options|Full-width after grid|drift|T-1041|`shots/hover-light-pair.png`|
|hover-65|hover|First tile|Response card|Core Group Commitment Card|drift|T-1041|`shots/hover-light-pair.png`|
|hover-66|hover|Selection|First red-accent response|First black-header commitment|drift|T-1041|`shots/hover-light-pair.png`|
|hover-67|hover|Tooltip offset|Anchored beside fourth rail item|Beside third item higher on rail|drift|T-1038|`shots/hover-light-pair.png`|
|hover-68|hover|Copies|20, 40 and 60 presets|No print quantity in template generation inputs|not built yet|Deferred|`shots/hover-light-pair.png`|
|filter-01|filter|Main nav x|345|322|drift|T-1038|`shots/filter-light-pair.png`|
|filter-02|filter|Main nav width|490|587|drift|T-1038|`shots/filter-light-pair.png`|
|filter-03|filter|Main nav gap|2px|normal|drift|T-1038|`shots/filter-light-pair.png`|
|filter-04|filter|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/filter-light-pair.png`|
|filter-05|filter|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/filter-light-pair.png`|
|filter-06|filter|Middle rail y|325|345|drift|T-1038|`shots/filter-light-pair.png`|
|filter-07|filter|Middle rail height|222|170|drift|T-1038|`shots/filter-light-pair.png`|
|filter-08|filter|Utility group x|969|1019|drift|T-1038|`shots/filter-light-pair.png`|
|filter-09|filter|Utility group width|228|178|drift|T-1038|`shots/filter-light-pair.png`|
|filter-10|filter|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/filter-light-pair.png`|
|filter-11|filter|Overview nav x|353|330|drift|T-1038|`shots/filter-light-pair.png`|
|filter-12|filter|Overview nav line height|21.75px|18px|drift|T-1038|`shots/filter-light-pair.png`|
|filter-13|filter|People nav x|445|422|drift|T-1038|`shots/filter-light-pair.png`|
|filter-14|filter|People nav line height|21.75px|18px|drift|T-1038|`shots/filter-light-pair.png`|
|filter-15|filter|Meetings nav x|520|497|drift|T-1038|`shots/filter-light-pair.png`|
|filter-16|filter|Meetings nav line height|21.75px|18px|drift|T-1038|`shots/filter-light-pair.png`|
|filter-17|filter|Tasks nav x|611|685|drift|T-1038|`shots/filter-light-pair.png`|
|filter-18|filter|Tasks nav line height|21.75px|18px|drift|T-1038|`shots/filter-light-pair.png`|
|filter-19|filter|Ministries nav x|677|750|drift|T-1038|`shots/filter-light-pair.png`|
|filter-20|filter|Ministries nav line height|21.75px|18px|drift|T-1038|`shots/filter-light-pair.png`|
|filter-21|filter|Wiki nav x|772|845|drift|T-1038|`shots/filter-light-pair.png`|
|filter-22|filter|Wiki nav line height|21.75px|18px|drift|T-1038|`shots/filter-light-pair.png`|
|filter-23|filter|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/filter-light-pair.png`|
|filter-24|filter|Launch nav y|387|355|drift|T-1038|`shots/filter-light-pair.png`|
|filter-25|filter|Plant Intelligence nav y|335|407|drift|T-1038|`shots/filter-light-pair.png`|
|filter-26|filter|Documents nav y|491|459|drift|T-1038|`shots/filter-light-pair.png`|
|filter-27|filter|Guide nav padding|1px 6px|0px|drift|T-1038|`shots/filter-light-pair.png`|
|filter-28|filter|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/filter-light-pair.png`|
|filter-29|filter|Page title width|523|1000|drift|T-1037|`shots/filter-light-pair.png`|
|filter-30|filter|Page title weight|500|400|drift|T-1037|`shots/filter-light-pair.png`|
|filter-31|filter|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/filter-dark-pair.png`|
|filter-32|filter|Subtitle width|523|760|drift|T-1038|`shots/filter-light-pair.png`|
|filter-33|filter|Header destination|Written documents|Church documents, written list below templates|drift|T-1041|`shots/filter-light-pair.png`|
|filter-34|filter|Written count|9 badge|No header count from documents.`listOwned`|wiring-only|T-1041|`shots/filter-light-pair.png`|
|filter-35|filter|Header file glyph|Outlined sheet|Text only|drift|T-1041|`shots/filter-light-pair.png`|
|filter-36|filter|History clock|Circular arrow|Text only|drift|T-1041|`shots/filter-light-pair.png`|
|filter-37|filter|Tabs container|Content width|Stretches across template column|drift|T-1041|`shots/filter-light-pair.png`|
|filter-38|filter|All count|White selected chip with count 11|Separate shaded badge for live count|drift|T-1041|`shots/filter-light-pair.png`|
|filter-39|filter|Search alignment|Right of tabs|Next row left|drift|T-1041|`shots/filter-light-pair.png`|
|filter-40|filter|Grid tracks|Three|Two|drift|T-1041|`shots/filter-light-pair.png`|
|filter-41|filter|Grid gutter to editor|20px|Narrow gap before independent scroller|drift|T-1041|`shots/filter-light-pair.png`|
|filter-42|filter|Card surface|`#FAFBFC` / `#161A1F`|`#FFFFFF` / `#1C2026` raised|drift|T-1037|`shots/filter-light-pair.png`|
|filter-43|filter|Card stroke|1px translucent white|No border width, outline via shadow|drift|T-1037|`shots/filter-light-pair.png`|
|filter-44|filter|Card inset|20px vertical|12px|drift|T-1037|`shots/filter-light-pair.png`|
|filter-45|filter|Card side inset|22px|12px|drift|T-1037|`shots/filter-light-pair.png`|
|filter-46|filter|Selected outline|Thin dark edge within card|2px external ink ring|drift|T-1037|`shots/filter-light-pair.png`|
|filter-47|filter|Thumbnail stage|248×150|355×224|drift|T-1041|`shots/filter-light-pair.png`|
|filter-48|filter|Thumbnail scale|Small paper with generous margins|Near full-height form|drift|T-1041|`shots/filter-light-pair.png`|
|filter-49|filter|Thumbnail art|Schematic with colored rule|Rendered black and green document|drift|T-1041|`shots/filter-light-pair.png`|
|filter-50|filter|Stack rotation|Loose angled stack on cards|Upright page|drift|T-1041|`shots/filter-light-pair.png`|
|filter-51|filter|Card metadata|Category above title|Title first|drift|T-1041|`shots/filter-light-pair.png`|
|filter-52|filter|File format|Right aligned on category row|Separate row under category|drift|T-1041|`shots/filter-light-pair.png`|
|filter-53|filter|Fillable flag|Absent from grid|Green tag alongside PDF|drift|T-1041|`shots/filter-light-pair.png`|
|filter-54|filter|Description|One short line or two|Extended multiline summary|drift|T-1041|`shots/filter-light-pair.png`|
|filter-55|filter|Preview alignment|Below toolbar|Starts at toolbar height|drift|T-1041|`shots/filter-light-pair.png`|
|filter-56|filter|Preview width|360px|500px|drift|T-1041|`shots/filter-light-pair.png`|
|filter-57|filter|Preview format tag|Beside heading|Below heading|drift|T-1041|`shots/filter-light-pair.png`|
|filter-58|filter|Preview scroll|Compact sticky group|Inner vertical scrollbar|drift|T-1041|`shots/filter-light-pair.png`|
|filter-59|filter|Preview stage|Small stylized page|Full document with readable fields|drift|T-1041|`shots/filter-light-pair.png`|
|filter-60|filter|Church field|Immediately under miniature|Below tall preview|drift|T-1041|`shots/filter-light-pair.png`|
|filter-61|filter|Meeting selector|Visible under church name|Template-dependent, outside first view|drift|T-1041|`shots/filter-light-pair.png`|
|filter-62|filter|Preview action|Inside first viewport|Below preview|drift|T-1041|`shots/filter-light-pair.png`|
|filter-63|filter|Download action|Inside first viewport|Below preview|drift|T-1041|`shots/filter-light-pair.png`|
|filter-64|filter|Saved history|Right column below options|Full-width after grid|drift|T-1041|`shots/filter-light-pair.png`|
|filter-65|filter|Category interaction|Commitment changes selection while all illustrations remain|Grid filters down|drift|T-1041|`shots/filter-light-pair.png`|
|filter-66|filter|Copies|20, 40 and 60 presets|No print quantity in template generation inputs|not built yet|Deferred|`shots/filter-light-pair.png`|
|written-01|written|Main nav x|345|322|drift|T-1038|`shots/written-light-pair.png`|
|written-02|written|Main nav width|490|587|drift|T-1038|`shots/written-light-pair.png`|
|written-03|written|Main nav gap|2px|normal|drift|T-1038|`shots/written-light-pair.png`|
|written-04|written|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/written-light-pair.png`|
|written-05|written|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/written-light-pair.png`|
|written-06|written|Middle rail y|325|345|drift|T-1038|`shots/written-light-pair.png`|
|written-07|written|Middle rail height|222|170|drift|T-1038|`shots/written-light-pair.png`|
|written-08|written|Utility group x|969|1019|drift|T-1038|`shots/written-light-pair.png`|
|written-09|written|Utility group width|228|178|drift|T-1038|`shots/written-light-pair.png`|
|written-10|written|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/written-light-pair.png`|
|written-11|written|Overview nav x|353|330|drift|T-1038|`shots/written-light-pair.png`|
|written-12|written|Overview nav line height|21.75px|18px|drift|T-1038|`shots/written-light-pair.png`|
|written-13|written|People nav x|445|422|drift|T-1038|`shots/written-light-pair.png`|
|written-14|written|People nav line height|21.75px|18px|drift|T-1038|`shots/written-light-pair.png`|
|written-15|written|Meetings nav x|520|497|drift|T-1038|`shots/written-light-pair.png`|
|written-16|written|Meetings nav line height|21.75px|18px|drift|T-1038|`shots/written-light-pair.png`|
|written-17|written|Tasks nav x|611|685|drift|T-1038|`shots/written-light-pair.png`|
|written-18|written|Tasks nav line height|21.75px|18px|drift|T-1038|`shots/written-light-pair.png`|
|written-19|written|Ministries nav x|677|750|drift|T-1038|`shots/written-light-pair.png`|
|written-20|written|Ministries nav line height|21.75px|18px|drift|T-1038|`shots/written-light-pair.png`|
|written-21|written|Wiki nav x|772|845|drift|T-1038|`shots/written-light-pair.png`|
|written-22|written|Wiki nav line height|21.75px|18px|drift|T-1038|`shots/written-light-pair.png`|
|written-23|written|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/written-light-pair.png`|
|written-24|written|Launch nav y|387|355|drift|T-1038|`shots/written-light-pair.png`|
|written-25|written|Plant Intelligence nav y|335|407|drift|T-1038|`shots/written-light-pair.png`|
|written-26|written|Documents nav y|491|459|drift|T-1038|`shots/written-light-pair.png`|
|written-27|written|Guide nav padding|1px 6px|0px|drift|T-1038|`shots/written-light-pair.png`|
|written-28|written|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/written-light-pair.png`|
|written-29|written|Page title width|591|1293|drift|T-1037|`shots/written-light-pair.png`|
|written-30|written|Page title weight|500|400|drift|T-1037|`shots/written-light-pair.png`|
|written-31|written|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/written-dark-pair.png`|
|written-32|written|Subtitle width|591|760|drift|T-1038|`shots/written-light-pair.png`|
|written-33|written|Page title|Written documents|Document title or New document|drift|T-1041|`shots/written-light-pair.png`|
|written-34|written|Subtitle|Letterhead explanation|Ownership label|drift|T-1041|`shots/written-light-pair.png`|
|written-35|written|List surface|340px left panel|Separate landing page|drift|T-1041|`shots/written-light-pair.png`|
|written-36|written|New command|Dark button above sidebar|On landing page|drift|T-1041|`shots/written-light-pair.png`|
|written-37|written|List search|Inline title search|No adjacent search|drift|T-1041|`shots/written-light-pair.png`|
|written-38|written|List filters|All, Official, Draft and Archived|No segmented list control|drift|T-1041|`shots/written-light-pair.png`|
|written-39|written|List groups|Stacked by status|No grouping in editor|drift|T-1041|`shots/written-light-pair.png`|
|written-40|written|List selection|Outlined row|Single open file|drift|T-1041|`shots/written-light-pair.png`|
|written-41|written|Neighbor titles|Other documents in sidebar|Absent beside editor, reuse documents.`listOwned`|wiring-only|T-1041|`shots/written-light-pair.png`|
|written-42|written|Status treatment|Dot and lifecycle label|Saved state or revision line|drift|T-1041|`shots/written-light-pair.png`|
|written-43|written|Title editing|On paper|Separate 44px input above tools|drift|T-1041|`shots/written-light-pair.png`|
|written-44|written|Toolbar alignment|Centered floating strip|Full-width strip aligned to sheet|drift|T-1041|`shots/written-light-pair.png`|
|written-45|written|Toolbar order|Paragraph first|Undo and redo first|drift|T-1041|`shots/written-light-pair.png`|
|written-46|written|Toolbar insert|Inline editing tools|Additional Insert command|drift|T-1041|`shots/written-light-pair.png`|
|written-47|written|Block actions|Inline document controls|Separate move and trash icons|drift|T-1041|`shots/written-light-pair.png`|
|written-48|written|Canvas|Inset `#E9ECF0` around sheet|Page frame behind paper|drift|T-1037|`shots/written-light-pair.png`|
|written-49|written|Sheet inset left|96px|88px|drift|T-1037|`shots/written-light-pair.png`|
|written-50|written|Sheet inset top|64px|72px|drift|T-1037|`shots/written-light-pair.png`|
|written-51|written|Sheet shadow|1px soft and 4px/12px layers|8px/24px shadow with edge|drift|T-1037|`shots/written-light-pair.png`|
|written-52|written|Letterhead|Colored initials|No initials on native sheet|drift|T-1041|`shots/written-light-pair.png`|
|written-53|written|Letterhead rule|Dashed separation|No rule|drift|T-1041|`shots/written-light-pair.png`|
|written-54|written|Title typography|Serif on sheet|Sans input above sheet|drift|T-1041|`shots/written-light-pair.png`|
|written-55|written|Save|Timestamp and autosave indicator|Explicit Save and revision status|drift|T-1041|`shots/written-light-pair.png`|
|written-56|written|Import|Text and Word entries in menu|Combined import button above toolbar|drift|T-1041|`shots/written-light-pair.png`|
|written-57|written|Official action|Dark primary button|Core values designation under More|drift|T-1041|`shots/written-light-pair.png`|
|written-58|written|Export|Dropdown beside designation|No equivalent dropdown on church text|drift|T-1041|`shots/written-light-pair.png`|
|written-59|written|Template protection|Locked text blocks|Native written document has no protected template section contract|not built yet|Deferred|`shots/written-light-pair.png`|
|draft-01|draft|Main nav x|345|322|drift|T-1038|`shots/draft-light-pair.png`|
|draft-02|draft|Main nav width|490|587|drift|T-1038|`shots/draft-light-pair.png`|
|draft-03|draft|Main nav gap|2px|normal|drift|T-1038|`shots/draft-light-pair.png`|
|draft-04|draft|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/draft-light-pair.png`|
|draft-05|draft|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/draft-light-pair.png`|
|draft-06|draft|Middle rail y|325|345|drift|T-1038|`shots/draft-light-pair.png`|
|draft-07|draft|Middle rail height|222|170|drift|T-1038|`shots/draft-light-pair.png`|
|draft-08|draft|Utility group x|969|1019|drift|T-1038|`shots/draft-light-pair.png`|
|draft-09|draft|Utility group width|228|178|drift|T-1038|`shots/draft-light-pair.png`|
|draft-10|draft|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/draft-light-pair.png`|
|draft-11|draft|Overview nav x|353|330|drift|T-1038|`shots/draft-light-pair.png`|
|draft-12|draft|Overview nav line height|21.75px|18px|drift|T-1038|`shots/draft-light-pair.png`|
|draft-13|draft|People nav x|445|422|drift|T-1038|`shots/draft-light-pair.png`|
|draft-14|draft|People nav line height|21.75px|18px|drift|T-1038|`shots/draft-light-pair.png`|
|draft-15|draft|Meetings nav x|520|497|drift|T-1038|`shots/draft-light-pair.png`|
|draft-16|draft|Meetings nav line height|21.75px|18px|drift|T-1038|`shots/draft-light-pair.png`|
|draft-17|draft|Tasks nav x|611|685|drift|T-1038|`shots/draft-light-pair.png`|
|draft-18|draft|Tasks nav line height|21.75px|18px|drift|T-1038|`shots/draft-light-pair.png`|
|draft-19|draft|Ministries nav x|677|750|drift|T-1038|`shots/draft-light-pair.png`|
|draft-20|draft|Ministries nav line height|21.75px|18px|drift|T-1038|`shots/draft-light-pair.png`|
|draft-21|draft|Wiki nav x|772|845|drift|T-1038|`shots/draft-light-pair.png`|
|draft-22|draft|Wiki nav line height|21.75px|18px|drift|T-1038|`shots/draft-light-pair.png`|
|draft-23|draft|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/draft-light-pair.png`|
|draft-24|draft|Launch nav y|387|355|drift|T-1038|`shots/draft-light-pair.png`|
|draft-25|draft|Plant Intelligence nav y|335|407|drift|T-1038|`shots/draft-light-pair.png`|
|draft-26|draft|Documents nav y|491|459|drift|T-1038|`shots/draft-light-pair.png`|
|draft-27|draft|Guide nav padding|1px 6px|0px|drift|T-1038|`shots/draft-light-pair.png`|
|draft-28|draft|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/draft-light-pair.png`|
|draft-29|draft|Page title width|591|1293|drift|T-1037|`shots/draft-light-pair.png`|
|draft-30|draft|Page title weight|500|400|drift|T-1037|`shots/draft-light-pair.png`|
|draft-31|draft|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/draft-dark-pair.png`|
|draft-32|draft|Subtitle width|591|760|drift|T-1038|`shots/draft-light-pair.png`|
|draft-33|draft|Page title|Written documents|Document title or New document|drift|T-1041|`shots/draft-light-pair.png`|
|draft-34|draft|Subtitle|Letterhead explanation|Ownership label|drift|T-1041|`shots/draft-light-pair.png`|
|draft-35|draft|List surface|340px left panel|Separate landing page|drift|T-1041|`shots/draft-light-pair.png`|
|draft-36|draft|New command|Dark button above sidebar|On landing page|drift|T-1041|`shots/draft-light-pair.png`|
|draft-37|draft|List search|Inline title search|No adjacent search|drift|T-1041|`shots/draft-light-pair.png`|
|draft-38|draft|List filters|All, Official, Draft and Archived|No segmented list control|drift|T-1041|`shots/draft-light-pair.png`|
|draft-39|draft|List groups|Stacked by status|No grouping in editor|drift|T-1041|`shots/draft-light-pair.png`|
|draft-40|draft|List selection|Outlined row|Single open file|drift|T-1041|`shots/draft-light-pair.png`|
|draft-41|draft|Neighbor titles|Other documents in sidebar|Absent beside editor, reuse documents.`listOwned`|wiring-only|T-1041|`shots/draft-light-pair.png`|
|draft-42|draft|Status treatment|Dot and lifecycle label|Saved state or revision line|drift|T-1041|`shots/draft-light-pair.png`|
|draft-43|draft|Title editing|On paper|Separate 44px input above tools|drift|T-1041|`shots/draft-light-pair.png`|
|draft-44|draft|Toolbar alignment|Centered floating strip|Full-width strip aligned to sheet|drift|T-1041|`shots/draft-light-pair.png`|
|draft-45|draft|Toolbar order|Paragraph first|Undo and redo first|drift|T-1041|`shots/draft-light-pair.png`|
|draft-46|draft|Toolbar insert|Inline editing tools|Additional Insert command|drift|T-1041|`shots/draft-light-pair.png`|
|draft-47|draft|Block actions|Inline document controls|Separate move and trash icons|drift|T-1041|`shots/draft-light-pair.png`|
|draft-48|draft|Canvas|Inset `#E9ECF0` around sheet|Page frame behind paper|drift|T-1037|`shots/draft-light-pair.png`|
|draft-49|draft|Sheet inset left|96px|88px|drift|T-1037|`shots/draft-light-pair.png`|
|draft-50|draft|Sheet inset top|64px|72px|drift|T-1037|`shots/draft-light-pair.png`|
|draft-51|draft|Sheet shadow|1px soft and 4px/12px layers|8px/24px shadow with edge|drift|T-1037|`shots/draft-light-pair.png`|
|draft-52|draft|Letterhead|Colored initials|No initials on native sheet|drift|T-1041|`shots/draft-light-pair.png`|
|draft-53|draft|Letterhead rule|Dashed separation|No rule|drift|T-1041|`shots/draft-light-pair.png`|
|draft-54|draft|Title typography|Serif on sheet|Sans input above sheet|drift|T-1041|`shots/draft-light-pair.png`|
|draft-55|draft|Save|Timestamp and autosave indicator|Explicit Save and revision status|drift|T-1041|`shots/draft-light-pair.png`|
|draft-56|draft|Import|Text and Word entries in menu|Combined import button above toolbar|drift|T-1041|`shots/draft-light-pair.png`|
|draft-57|draft|Official action|Dark primary button|Core values designation under More|drift|T-1041|`shots/draft-light-pair.png`|
|draft-58|draft|Export|Dropdown beside designation|No equivalent dropdown on church text|drift|T-1041|`shots/draft-light-pair.png`|
|draft-59|draft|Template protection|Locked text blocks|Native written document has no protected template section contract|not built yet|Deferred|`shots/draft-light-pair.png`|
|`privateDoc`-01|`privateDoc`|Main nav x|345|503|drift|T-1038|`shots/privateDoc-light-pair.png`|
|`privateDoc`-02|`privateDoc`|Main nav width|490|249|drift|T-1038|`shots/privateDoc-light-pair.png`|
|`privateDoc`-03|`privateDoc`|Main nav gap|2px|normal|drift|T-1038|`shots/privateDoc-light-pair.png`|
|`privateDoc`-04|`privateDoc`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Home, Wiki, Documents|drift|T-1038|`shots/privateDoc-light-pair.png`|
|`privateDoc`-05|`privateDoc`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|People, Meetings, Messages, Tasks, Ministries, Launch, Plant Intelligence|drift|T-1038|`shots/privateDoc-light-pair.png`|
|`privateDoc`-06|`privateDoc`|Middle rail y|325|267|drift|T-1038|`shots/privateDoc-light-pair.png`|
|`privateDoc`-07|`privateDoc`|Middle rail height|222|378|drift|T-1038|`shots/privateDoc-light-pair.png`|
|`privateDoc`-08|`privateDoc`|Utility group x|969|1044|drift|T-1038|`shots/privateDoc-light-pair.png`|
|`privateDoc`-09|`privateDoc`|Utility group width|228|178|drift|T-1038|`shots/privateDoc-light-pair.png`|
|`privateDoc`-10|`privateDoc`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/privateDoc-light-pair.png`|
|`privateDoc`-11|`privateDoc`|People nav x|445|31|drift|T-1038|`shots/privateDoc-light-pair.png`|
|`privateDoc`-12|`privateDoc`|People nav y|30|277|drift|T-1038|`shots/privateDoc-light-pair.png`|
|`privateDoc`-13|`privateDoc`|People nav width|73|46|drift|T-1038|`shots/privateDoc-light-pair.png`|
|`privateDoc`-14|`privateDoc`|People nav height|44|46|drift|T-1038|`shots/privateDoc-light-pair.png`|
|`privateDoc`-15|`privateDoc`|People nav size|15px|14px|drift|T-1038|`shots/privateDoc-light-pair.png`|
|`privateDoc`-16|`privateDoc`|People nav line height|21.75px|20.3px|drift|T-1038|`shots/privateDoc-light-pair.png`|
|`privateDoc`-17|`privateDoc`|People nav padding|0px 13px|0px|drift|T-1038|`shots/privateDoc-light-pair.png`|
|`privateDoc`-18|`privateDoc`|Meetings nav x|520|31|drift|T-1038|`shots/privateDoc-light-pair.png`|
|`privateDoc`-19|`privateDoc`|Meetings nav y|30|329|drift|T-1038|`shots/privateDoc-light-pair.png`|
|`privateDoc`-20|`privateDoc`|Meetings nav width|89|46|drift|T-1038|`shots/privateDoc-light-pair.png`|
|`privateDoc`-21|`privateDoc`|Meetings nav height|44|46|drift|T-1038|`shots/privateDoc-light-pair.png`|
|`privateDoc`-22|`privateDoc`|Meetings nav size|15px|14px|drift|T-1038|`shots/privateDoc-light-pair.png`|
|`privateDoc`-23|`privateDoc`|Meetings nav line height|21.75px|20.3px|drift|T-1038|`shots/privateDoc-light-pair.png`|
|`privateDoc`-24|`privateDoc`|Meetings nav padding|0px 13px|0px|drift|T-1038|`shots/privateDoc-light-pair.png`|
|`privateDoc`-25|`privateDoc`|Tasks nav x|611|31|drift|T-1038|`shots/privateDoc-light-pair.png`|
|`privateDoc`-26|`privateDoc`|Tasks nav y|30|433|drift|T-1038|`shots/privateDoc-light-pair.png`|
|`privateDoc`-27|`privateDoc`|Tasks nav width|64|46|drift|T-1038|`shots/privateDoc-light-pair.png`|
|`privateDoc`-28|`privateDoc`|Tasks nav height|44|46|drift|T-1038|`shots/privateDoc-light-pair.png`|
|`privateDoc`-29|`privateDoc`|Tasks nav size|15px|14px|drift|T-1038|`shots/privateDoc-light-pair.png`|
|`privateDoc`-30|`privateDoc`|Tasks nav line height|21.75px|20.3px|drift|T-1038|`shots/privateDoc-light-pair.png`|
|`privateDoc`-31|`privateDoc`|Tasks nav padding|0px 13px|0px|drift|T-1038|`shots/privateDoc-light-pair.png`|
|`privateDoc`-32|`privateDoc`|Ministries nav x|677|31|drift|T-1038|`shots/privateDoc-light-pair.png`|
|`privateDoc`-33|`privateDoc`|Ministries nav y|30|485|drift|T-1038|`shots/privateDoc-light-pair.png`|
|`privateDoc`-34|`privateDoc`|Ministries nav width|93|46|drift|T-1038|`shots/privateDoc-light-pair.png`|
|`privateDoc`-35|`privateDoc`|Ministries nav height|44|46|drift|T-1038|`shots/privateDoc-light-pair.png`|
|`privateDoc`-36|`privateDoc`|Ministries nav size|15px|14px|drift|T-1038|`shots/privateDoc-light-pair.png`|
|`privateDoc`-37|`privateDoc`|Ministries nav line height|21.75px|20.3px|drift|T-1038|`shots/privateDoc-light-pair.png`|
|`privateDoc`-38|`privateDoc`|Ministries nav padding|0px 13px|0px|drift|T-1038|`shots/privateDoc-light-pair.png`|
|`privateDoc`-39|`privateDoc`|Wiki nav x|772|580|drift|T-1038|`shots/privateDoc-light-pair.png`|
|`privateDoc`-40|`privateDoc`|Wiki nav line height|21.75px|18px|drift|T-1038|`shots/privateDoc-light-pair.png`|
|`privateDoc`-41|`privateDoc`|Notifications nav x|1027|1052|drift|T-1038|`shots/privateDoc-light-pair.png`|
|`privateDoc`-42|`privateDoc`|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/privateDoc-light-pair.png`|
|`privateDoc`-43|`privateDoc`|Launch nav y|387|537|drift|T-1038|`shots/privateDoc-light-pair.png`|
|`privateDoc`-44|`privateDoc`|Plant Intelligence nav y|335|589|drift|T-1038|`shots/privateDoc-light-pair.png`|
|`privateDoc`-45|`privateDoc`|Documents nav x|31|638|drift|T-1038|`shots/privateDoc-light-pair.png`|
|`privateDoc`-46|`privateDoc`|Documents nav y|491|30|drift|T-1038|`shots/privateDoc-light-pair.png`|
|`privateDoc`-47|`privateDoc`|Documents nav width|46|106|drift|T-1038|`shots/privateDoc-light-pair.png`|
|`privateDoc`-48|`privateDoc`|Documents nav height|46|44|drift|T-1038|`shots/privateDoc-light-pair.png`|
|`privateDoc`-49|`privateDoc`|Documents nav size|14px|15px|drift|T-1038|`shots/privateDoc-light-pair.png`|
|`privateDoc`-50|`privateDoc`|Documents nav line height|20.3px|18px|drift|T-1038|`shots/privateDoc-light-pair.png`|
|`privateDoc`-51|`privateDoc`|Documents nav padding|0px|0px 13px|drift|T-1038|`shots/privateDoc-light-pair.png`|
|`privateDoc`-52|`privateDoc`|Guide nav padding|1px 6px|0px|drift|T-1038|`shots/privateDoc-light-pair.png`|
|`privateDoc`-53|`privateDoc`|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/privateDoc-light-pair.png`|
|`privateDoc`-54|`privateDoc`|Page title width|591|1293|drift|T-1037|`shots/privateDoc-light-pair.png`|
|`privateDoc`-55|`privateDoc`|Page title weight|500|400|drift|T-1037|`shots/privateDoc-light-pair.png`|
|`privateDoc`-56|`privateDoc`|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/privateDoc-dark-pair.png`|
|`privateDoc`-57|`privateDoc`|Subtitle width|591|760|drift|T-1038|`shots/privateDoc-light-pair.png`|
|`privateDoc`-58|`privateDoc`|Page title|Written documents|Document title or New document|drift|T-1041|`shots/privateDoc-light-pair.png`|
|`privateDoc`-59|`privateDoc`|Subtitle|Letterhead explanation|Ownership label|drift|T-1041|`shots/privateDoc-light-pair.png`|
|`privateDoc`-60|`privateDoc`|List surface|340px left panel|Separate landing page|drift|T-1041|`shots/privateDoc-light-pair.png`|
|`privateDoc`-61|`privateDoc`|New command|Dark button above sidebar|On landing page|drift|T-1041|`shots/privateDoc-light-pair.png`|
|`privateDoc`-62|`privateDoc`|List search|Inline title search|No adjacent search|drift|T-1041|`shots/privateDoc-light-pair.png`|
|`privateDoc`-63|`privateDoc`|List filters|All, Official, Draft and Archived|No segmented list control|drift|T-1041|`shots/privateDoc-light-pair.png`|
|`privateDoc`-64|`privateDoc`|List groups|Stacked by status|No grouping in editor|drift|T-1041|`shots/privateDoc-light-pair.png`|
|`privateDoc`-65|`privateDoc`|List selection|Outlined row|Single open file|drift|T-1041|`shots/privateDoc-light-pair.png`|
|`privateDoc`-66|`privateDoc`|Neighbor titles|Other documents in sidebar|Absent beside editor, reuse documents.`listOwned`|wiring-only|T-1041|`shots/privateDoc-light-pair.png`|
|`privateDoc`-67|`privateDoc`|Status treatment|Dot and lifecycle label|Saved state or revision line|drift|T-1041|`shots/privateDoc-light-pair.png`|
|`privateDoc`-68|`privateDoc`|Title editing|On paper|Separate 44px input above tools|drift|T-1041|`shots/privateDoc-light-pair.png`|
|`privateDoc`-69|`privateDoc`|Toolbar alignment|Centered floating strip|Full-width strip aligned to sheet|drift|T-1041|`shots/privateDoc-light-pair.png`|
|`privateDoc`-70|`privateDoc`|Toolbar order|Paragraph first|Undo and redo first|drift|T-1041|`shots/privateDoc-light-pair.png`|
|`privateDoc`-71|`privateDoc`|Toolbar insert|Inline editing tools|Additional Insert command|drift|T-1041|`shots/privateDoc-light-pair.png`|
|`privateDoc`-72|`privateDoc`|Block actions|Inline document controls|Separate move and trash icons|drift|T-1041|`shots/privateDoc-light-pair.png`|
|`privateDoc`-73|`privateDoc`|Canvas|Inset `#E9ECF0` around sheet|Page frame behind paper|drift|T-1037|`shots/privateDoc-light-pair.png`|
|`privateDoc`-74|`privateDoc`|Sheet inset left|96px|88px|drift|T-1037|`shots/privateDoc-light-pair.png`|
|`privateDoc`-75|`privateDoc`|Sheet inset top|64px|72px|drift|T-1037|`shots/privateDoc-light-pair.png`|
|`privateDoc`-76|`privateDoc`|Sheet shadow|1px soft and 4px/12px layers|8px/24px shadow with edge|drift|T-1037|`shots/privateDoc-light-pair.png`|
|`privateDoc`-77|`privateDoc`|Letterhead|Colored initials|No initials on native sheet|drift|T-1041|`shots/privateDoc-light-pair.png`|
|`privateDoc`-78|`privateDoc`|Letterhead rule|Dashed separation|No rule|drift|T-1041|`shots/privateDoc-light-pair.png`|
|`privateDoc`-79|`privateDoc`|Title typography|Serif on sheet|Sans input above sheet|drift|T-1041|`shots/privateDoc-light-pair.png`|
|`privateDoc`-80|`privateDoc`|Downloads|One Export dropdown|Separate PDF and Word buttons|drift|T-1041|`shots/privateDoc-light-pair.png`|
|`privateDoc`-81|`privateDoc`|Preview switch|Menu item|Inline mode tabs|drift|T-1041|`shots/privateDoc-light-pair.png`|
|`privateDoc`-82|`privateDoc`|History switch|Menu item|Inline mode tabs|drift|T-1041|`shots/privateDoc-light-pair.png`|
|`ownBlank`-01|`ownBlank`|Main nav x|345|503|drift|T-1038|`shots/ownBlank-light-pair.png`|
|`ownBlank`-02|`ownBlank`|Main nav width|490|249|drift|T-1038|`shots/ownBlank-light-pair.png`|
|`ownBlank`-03|`ownBlank`|Main nav gap|2px|normal|drift|T-1038|`shots/ownBlank-light-pair.png`|
|`ownBlank`-04|`ownBlank`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Home, Wiki, Documents|drift|T-1038|`shots/ownBlank-light-pair.png`|
|`ownBlank`-05|`ownBlank`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|People, Meetings, Messages, Tasks, Ministries, Launch, Plant Intelligence|drift|T-1038|`shots/ownBlank-light-pair.png`|
|`ownBlank`-06|`ownBlank`|Middle rail y|325|267|drift|T-1038|`shots/ownBlank-light-pair.png`|
|`ownBlank`-07|`ownBlank`|Middle rail height|222|378|drift|T-1038|`shots/ownBlank-light-pair.png`|
|`ownBlank`-08|`ownBlank`|Utility group x|969|1044|drift|T-1038|`shots/ownBlank-light-pair.png`|
|`ownBlank`-09|`ownBlank`|Utility group width|228|178|drift|T-1038|`shots/ownBlank-light-pair.png`|
|`ownBlank`-10|`ownBlank`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/ownBlank-light-pair.png`|
|`ownBlank`-11|`ownBlank`|People nav x|445|31|drift|T-1038|`shots/ownBlank-light-pair.png`|
|`ownBlank`-12|`ownBlank`|People nav y|30|277|drift|T-1038|`shots/ownBlank-light-pair.png`|
|`ownBlank`-13|`ownBlank`|People nav width|73|46|drift|T-1038|`shots/ownBlank-light-pair.png`|
|`ownBlank`-14|`ownBlank`|People nav height|44|46|drift|T-1038|`shots/ownBlank-light-pair.png`|
|`ownBlank`-15|`ownBlank`|People nav size|15px|14px|drift|T-1038|`shots/ownBlank-light-pair.png`|
|`ownBlank`-16|`ownBlank`|People nav line height|21.75px|20.3px|drift|T-1038|`shots/ownBlank-light-pair.png`|
|`ownBlank`-17|`ownBlank`|People nav padding|0px 13px|0px|drift|T-1038|`shots/ownBlank-light-pair.png`|
|`ownBlank`-18|`ownBlank`|Meetings nav x|520|31|drift|T-1038|`shots/ownBlank-light-pair.png`|
|`ownBlank`-19|`ownBlank`|Meetings nav y|30|329|drift|T-1038|`shots/ownBlank-light-pair.png`|
|`ownBlank`-20|`ownBlank`|Meetings nav width|89|46|drift|T-1038|`shots/ownBlank-light-pair.png`|
|`ownBlank`-21|`ownBlank`|Meetings nav height|44|46|drift|T-1038|`shots/ownBlank-light-pair.png`|
|`ownBlank`-22|`ownBlank`|Meetings nav size|15px|14px|drift|T-1038|`shots/ownBlank-light-pair.png`|
|`ownBlank`-23|`ownBlank`|Meetings nav line height|21.75px|20.3px|drift|T-1038|`shots/ownBlank-light-pair.png`|
|`ownBlank`-24|`ownBlank`|Meetings nav padding|0px 13px|0px|drift|T-1038|`shots/ownBlank-light-pair.png`|
|`ownBlank`-25|`ownBlank`|Tasks nav x|611|31|drift|T-1038|`shots/ownBlank-light-pair.png`|
|`ownBlank`-26|`ownBlank`|Tasks nav y|30|433|drift|T-1038|`shots/ownBlank-light-pair.png`|
|`ownBlank`-27|`ownBlank`|Tasks nav width|64|46|drift|T-1038|`shots/ownBlank-light-pair.png`|
|`ownBlank`-28|`ownBlank`|Tasks nav height|44|46|drift|T-1038|`shots/ownBlank-light-pair.png`|
|`ownBlank`-29|`ownBlank`|Tasks nav size|15px|14px|drift|T-1038|`shots/ownBlank-light-pair.png`|
|`ownBlank`-30|`ownBlank`|Tasks nav line height|21.75px|20.3px|drift|T-1038|`shots/ownBlank-light-pair.png`|
|`ownBlank`-31|`ownBlank`|Tasks nav padding|0px 13px|0px|drift|T-1038|`shots/ownBlank-light-pair.png`|
|`ownBlank`-32|`ownBlank`|Ministries nav x|677|31|drift|T-1038|`shots/ownBlank-light-pair.png`|
|`ownBlank`-33|`ownBlank`|Ministries nav y|30|485|drift|T-1038|`shots/ownBlank-light-pair.png`|
|`ownBlank`-34|`ownBlank`|Ministries nav width|93|46|drift|T-1038|`shots/ownBlank-light-pair.png`|
|`ownBlank`-35|`ownBlank`|Ministries nav height|44|46|drift|T-1038|`shots/ownBlank-light-pair.png`|
|`ownBlank`-36|`ownBlank`|Ministries nav size|15px|14px|drift|T-1038|`shots/ownBlank-light-pair.png`|
|`ownBlank`-37|`ownBlank`|Ministries nav line height|21.75px|20.3px|drift|T-1038|`shots/ownBlank-light-pair.png`|
|`ownBlank`-38|`ownBlank`|Ministries nav padding|0px 13px|0px|drift|T-1038|`shots/ownBlank-light-pair.png`|
|`ownBlank`-39|`ownBlank`|Wiki nav x|772|580|drift|T-1038|`shots/ownBlank-light-pair.png`|
|`ownBlank`-40|`ownBlank`|Wiki nav line height|21.75px|18px|drift|T-1038|`shots/ownBlank-light-pair.png`|
|`ownBlank`-41|`ownBlank`|Notifications nav x|1027|1052|drift|T-1038|`shots/ownBlank-light-pair.png`|
|`ownBlank`-42|`ownBlank`|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/ownBlank-light-pair.png`|
|`ownBlank`-43|`ownBlank`|Launch nav y|387|537|drift|T-1038|`shots/ownBlank-light-pair.png`|
|`ownBlank`-44|`ownBlank`|Plant Intelligence nav y|335|589|drift|T-1038|`shots/ownBlank-light-pair.png`|
|`ownBlank`-45|`ownBlank`|Documents nav x|31|638|drift|T-1038|`shots/ownBlank-light-pair.png`|
|`ownBlank`-46|`ownBlank`|Documents nav y|491|30|drift|T-1038|`shots/ownBlank-light-pair.png`|
|`ownBlank`-47|`ownBlank`|Documents nav width|46|106|drift|T-1038|`shots/ownBlank-light-pair.png`|
|`ownBlank`-48|`ownBlank`|Documents nav height|46|44|drift|T-1038|`shots/ownBlank-light-pair.png`|
|`ownBlank`-49|`ownBlank`|Documents nav size|14px|15px|drift|T-1038|`shots/ownBlank-light-pair.png`|
|`ownBlank`-50|`ownBlank`|Documents nav line height|20.3px|18px|drift|T-1038|`shots/ownBlank-light-pair.png`|
|`ownBlank`-51|`ownBlank`|Documents nav padding|0px|0px 13px|drift|T-1038|`shots/ownBlank-light-pair.png`|
|`ownBlank`-52|`ownBlank`|Guide nav padding|1px 6px|0px|drift|T-1038|`shots/ownBlank-light-pair.png`|
|`ownBlank`-53|`ownBlank`|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/ownBlank-light-pair.png`|
|`ownBlank`-54|`ownBlank`|Page title width|591|1293|drift|T-1037|`shots/ownBlank-light-pair.png`|
|`ownBlank`-55|`ownBlank`|Page title weight|500|400|drift|T-1037|`shots/ownBlank-light-pair.png`|
|`ownBlank`-56|`ownBlank`|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/ownBlank-dark-pair.png`|
|`ownBlank`-57|`ownBlank`|Subtitle width|591|760|drift|T-1038|`shots/ownBlank-light-pair.png`|
|`ownBlank`-58|`ownBlank`|Page title|Written documents|Document title or New document|drift|T-1041|`shots/ownBlank-light-pair.png`|
|`ownBlank`-59|`ownBlank`|Subtitle|Letterhead explanation|Ownership label|drift|T-1041|`shots/ownBlank-light-pair.png`|
|`ownBlank`-60|`ownBlank`|List surface|340px left panel|Separate landing page|drift|T-1041|`shots/ownBlank-light-pair.png`|
|`ownBlank`-61|`ownBlank`|New command|Dark button above sidebar|On landing page|drift|T-1041|`shots/ownBlank-light-pair.png`|
|`ownBlank`-62|`ownBlank`|List search|Inline title search|No adjacent search|drift|T-1041|`shots/ownBlank-light-pair.png`|
|`ownBlank`-63|`ownBlank`|List filters|All, Official, Draft and Archived|No segmented list control|drift|T-1041|`shots/ownBlank-light-pair.png`|
|`ownBlank`-64|`ownBlank`|List groups|Stacked by status|No grouping in editor|drift|T-1041|`shots/ownBlank-light-pair.png`|
|`ownBlank`-65|`ownBlank`|List selection|Outlined row|Single open file|drift|T-1041|`shots/ownBlank-light-pair.png`|
|`ownBlank`-66|`ownBlank`|Neighbor titles|Other documents in sidebar|Absent beside editor, reuse documents.`listOwned`|wiring-only|T-1041|`shots/ownBlank-light-pair.png`|
|`ownBlank`-67|`ownBlank`|Status treatment|Dot and lifecycle label|Saved state or revision line|drift|T-1041|`shots/ownBlank-light-pair.png`|
|`ownBlank`-68|`ownBlank`|Title editing|On paper|Separate 44px input above tools|drift|T-1041|`shots/ownBlank-light-pair.png`|
|`ownBlank`-69|`ownBlank`|Toolbar alignment|Centered floating strip|Full-width strip aligned to sheet|drift|T-1041|`shots/ownBlank-light-pair.png`|
|`ownBlank`-70|`ownBlank`|Toolbar order|Paragraph first|Undo and redo first|drift|T-1041|`shots/ownBlank-light-pair.png`|
|`ownBlank`-71|`ownBlank`|Toolbar insert|Inline editing tools|Additional Insert command|drift|T-1041|`shots/ownBlank-light-pair.png`|
|`ownBlank`-72|`ownBlank`|Block actions|Inline document controls|Separate move and trash icons|drift|T-1041|`shots/ownBlank-light-pair.png`|
|`ownBlank`-73|`ownBlank`|Canvas|Inset `#E9ECF0` around sheet|Page frame behind paper|drift|T-1037|`shots/ownBlank-light-pair.png`|
|`ownBlank`-74|`ownBlank`|Sheet inset left|96px|88px|drift|T-1037|`shots/ownBlank-light-pair.png`|
|`ownBlank`-75|`ownBlank`|Sheet inset top|64px|72px|drift|T-1037|`shots/ownBlank-light-pair.png`|
|`ownBlank`-76|`ownBlank`|Sheet shadow|1px soft and 4px/12px layers|8px/24px shadow with edge|drift|T-1037|`shots/ownBlank-light-pair.png`|
|`ownBlank`-77|`ownBlank`|Letterhead|Colored initials|No initials on native sheet|drift|T-1041|`shots/ownBlank-light-pair.png`|
|`ownBlank`-78|`ownBlank`|Letterhead rule|Dashed separation|No rule|drift|T-1041|`shots/ownBlank-light-pair.png`|
|`ownBlank`-79|`ownBlank`|Title typography|Serif on sheet|Sans input above sheet|drift|T-1041|`shots/ownBlank-light-pair.png`|
|`ownBlank`-80|`ownBlank`|New title|Untitled document on paper|Empty focused field outside paper|drift|T-1041|`shots/ownBlank-light-pair.png`|
|`ownBlank`-81|`ownBlank`|Prompt|Slash hint within sheet|Bare sheet|drift|T-1041|`shots/ownBlank-light-pair.png`|
|`ownBlank`-82|`ownBlank`|Save affordance|Draft immediately visible in list|Save disabled until content|drift|T-1041|`shots/ownBlank-light-pair.png`|
|blank-01|blank|Main nav x|345|322|drift|T-1038|`shots/blank-light-pair.png`|
|blank-02|blank|Main nav width|490|587|drift|T-1038|`shots/blank-light-pair.png`|
|blank-03|blank|Main nav gap|2px|normal|drift|T-1038|`shots/blank-light-pair.png`|
|blank-04|blank|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/blank-light-pair.png`|
|blank-05|blank|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/blank-light-pair.png`|
|blank-06|blank|Middle rail y|325|345|drift|T-1038|`shots/blank-light-pair.png`|
|blank-07|blank|Middle rail height|222|170|drift|T-1038|`shots/blank-light-pair.png`|
|blank-08|blank|Utility group x|969|1019|drift|T-1038|`shots/blank-light-pair.png`|
|blank-09|blank|Utility group width|228|178|drift|T-1038|`shots/blank-light-pair.png`|
|blank-10|blank|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/blank-light-pair.png`|
|blank-11|blank|Overview nav x|353|330|drift|T-1038|`shots/blank-light-pair.png`|
|blank-12|blank|Overview nav line height|21.75px|18px|drift|T-1038|`shots/blank-light-pair.png`|
|blank-13|blank|People nav x|445|422|drift|T-1038|`shots/blank-light-pair.png`|
|blank-14|blank|People nav line height|21.75px|18px|drift|T-1038|`shots/blank-light-pair.png`|
|blank-15|blank|Meetings nav x|520|497|drift|T-1038|`shots/blank-light-pair.png`|
|blank-16|blank|Meetings nav line height|21.75px|18px|drift|T-1038|`shots/blank-light-pair.png`|
|blank-17|blank|Tasks nav x|611|685|drift|T-1038|`shots/blank-light-pair.png`|
|blank-18|blank|Tasks nav line height|21.75px|18px|drift|T-1038|`shots/blank-light-pair.png`|
|blank-19|blank|Ministries nav x|677|750|drift|T-1038|`shots/blank-light-pair.png`|
|blank-20|blank|Ministries nav line height|21.75px|18px|drift|T-1038|`shots/blank-light-pair.png`|
|blank-21|blank|Wiki nav x|772|845|drift|T-1038|`shots/blank-light-pair.png`|
|blank-22|blank|Wiki nav line height|21.75px|18px|drift|T-1038|`shots/blank-light-pair.png`|
|blank-23|blank|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/blank-light-pair.png`|
|blank-24|blank|Launch nav y|387|355|drift|T-1038|`shots/blank-light-pair.png`|
|blank-25|blank|Plant Intelligence nav y|335|407|drift|T-1038|`shots/blank-light-pair.png`|
|blank-26|blank|Documents nav y|491|459|drift|T-1038|`shots/blank-light-pair.png`|
|blank-27|blank|Guide nav padding|1px 6px|0px|drift|T-1038|`shots/blank-light-pair.png`|
|blank-28|blank|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/blank-light-pair.png`|
|blank-29|blank|Page title width|591|1293|drift|T-1037|`shots/blank-light-pair.png`|
|blank-30|blank|Page title weight|500|400|drift|T-1037|`shots/blank-light-pair.png`|
|blank-31|blank|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/blank-dark-pair.png`|
|blank-32|blank|Subtitle width|591|760|drift|T-1038|`shots/blank-light-pair.png`|
|blank-33|blank|Page title|Written documents|Document title or New document|drift|T-1041|`shots/blank-light-pair.png`|
|blank-34|blank|Subtitle|Letterhead explanation|Ownership label|drift|T-1041|`shots/blank-light-pair.png`|
|blank-35|blank|List surface|340px left panel|Separate landing page|drift|T-1041|`shots/blank-light-pair.png`|
|blank-36|blank|New command|Dark button above sidebar|On landing page|drift|T-1041|`shots/blank-light-pair.png`|
|blank-37|blank|List search|Inline title search|No adjacent search|drift|T-1041|`shots/blank-light-pair.png`|
|blank-38|blank|List filters|All, Official, Draft and Archived|No segmented list control|drift|T-1041|`shots/blank-light-pair.png`|
|blank-39|blank|List groups|Stacked by status|No grouping in editor|drift|T-1041|`shots/blank-light-pair.png`|
|blank-40|blank|List selection|Outlined row|Single open file|drift|T-1041|`shots/blank-light-pair.png`|
|blank-41|blank|Neighbor titles|Other documents in sidebar|Absent beside editor, reuse documents.`listOwned`|wiring-only|T-1041|`shots/blank-light-pair.png`|
|blank-42|blank|Status treatment|Dot and lifecycle label|Saved state or revision line|drift|T-1041|`shots/blank-light-pair.png`|
|blank-43|blank|Title editing|On paper|Separate 44px input above tools|drift|T-1041|`shots/blank-light-pair.png`|
|blank-44|blank|Toolbar alignment|Centered floating strip|Full-width strip aligned to sheet|drift|T-1041|`shots/blank-light-pair.png`|
|blank-45|blank|Toolbar order|Paragraph first|Undo and redo first|drift|T-1041|`shots/blank-light-pair.png`|
|blank-46|blank|Toolbar insert|Inline editing tools|Additional Insert command|drift|T-1041|`shots/blank-light-pair.png`|
|blank-47|blank|Block actions|Inline document controls|Separate move and trash icons|drift|T-1041|`shots/blank-light-pair.png`|
|blank-48|blank|Canvas|Inset `#E9ECF0` around sheet|Page frame behind paper|drift|T-1037|`shots/blank-light-pair.png`|
|blank-49|blank|Sheet inset left|96px|88px|drift|T-1037|`shots/blank-light-pair.png`|
|blank-50|blank|Sheet inset top|64px|72px|drift|T-1037|`shots/blank-light-pair.png`|
|blank-51|blank|Sheet shadow|1px soft and 4px/12px layers|8px/24px shadow with edge|drift|T-1037|`shots/blank-light-pair.png`|
|blank-52|blank|Letterhead|Colored initials|No initials on native sheet|drift|T-1041|`shots/blank-light-pair.png`|
|blank-53|blank|Letterhead rule|Dashed separation|No rule|drift|T-1041|`shots/blank-light-pair.png`|
|blank-54|blank|Title typography|Serif on sheet|Sans input above sheet|drift|T-1041|`shots/blank-light-pair.png`|
|blank-55|blank|New title|Untitled document on paper|Empty focused field outside paper|drift|T-1041|`shots/blank-light-pair.png`|
|blank-56|blank|Prompt|Slash hint within sheet|Bare sheet|drift|T-1041|`shots/blank-light-pair.png`|
|blank-57|blank|Save affordance|Draft immediately visible in list|Save disabled until content|drift|T-1041|`shots/blank-light-pair.png`|
|`privateBlank`-01|`privateBlank`|Main nav x|345|503|drift|T-1038|`shots/privateBlank-light-pair.png`|
|`privateBlank`-02|`privateBlank`|Main nav width|490|249|drift|T-1038|`shots/privateBlank-light-pair.png`|
|`privateBlank`-03|`privateBlank`|Main nav gap|2px|normal|drift|T-1038|`shots/privateBlank-light-pair.png`|
|`privateBlank`-04|`privateBlank`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Home, Wiki, Documents|drift|T-1038|`shots/privateBlank-light-pair.png`|
|`privateBlank`-05|`privateBlank`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|People, Meetings, Messages, Tasks, Ministries, Launch, Plant Intelligence|drift|T-1038|`shots/privateBlank-light-pair.png`|
|`privateBlank`-06|`privateBlank`|Middle rail y|325|267|drift|T-1038|`shots/privateBlank-light-pair.png`|
|`privateBlank`-07|`privateBlank`|Middle rail height|222|378|drift|T-1038|`shots/privateBlank-light-pair.png`|
|`privateBlank`-08|`privateBlank`|Utility group x|969|1044|drift|T-1038|`shots/privateBlank-light-pair.png`|
|`privateBlank`-09|`privateBlank`|Utility group width|228|178|drift|T-1038|`shots/privateBlank-light-pair.png`|
|`privateBlank`-10|`privateBlank`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/privateBlank-light-pair.png`|
|`privateBlank`-11|`privateBlank`|People nav x|445|31|drift|T-1038|`shots/privateBlank-light-pair.png`|
|`privateBlank`-12|`privateBlank`|People nav y|30|277|drift|T-1038|`shots/privateBlank-light-pair.png`|
|`privateBlank`-13|`privateBlank`|People nav width|73|46|drift|T-1038|`shots/privateBlank-light-pair.png`|
|`privateBlank`-14|`privateBlank`|People nav height|44|46|drift|T-1038|`shots/privateBlank-light-pair.png`|
|`privateBlank`-15|`privateBlank`|People nav size|15px|14px|drift|T-1038|`shots/privateBlank-light-pair.png`|
|`privateBlank`-16|`privateBlank`|People nav line height|21.75px|20.3px|drift|T-1038|`shots/privateBlank-light-pair.png`|
|`privateBlank`-17|`privateBlank`|People nav padding|0px 13px|0px|drift|T-1038|`shots/privateBlank-light-pair.png`|
|`privateBlank`-18|`privateBlank`|Meetings nav x|520|31|drift|T-1038|`shots/privateBlank-light-pair.png`|
|`privateBlank`-19|`privateBlank`|Meetings nav y|30|329|drift|T-1038|`shots/privateBlank-light-pair.png`|
|`privateBlank`-20|`privateBlank`|Meetings nav width|89|46|drift|T-1038|`shots/privateBlank-light-pair.png`|
|`privateBlank`-21|`privateBlank`|Meetings nav height|44|46|drift|T-1038|`shots/privateBlank-light-pair.png`|
|`privateBlank`-22|`privateBlank`|Meetings nav size|15px|14px|drift|T-1038|`shots/privateBlank-light-pair.png`|
|`privateBlank`-23|`privateBlank`|Meetings nav line height|21.75px|20.3px|drift|T-1038|`shots/privateBlank-light-pair.png`|
|`privateBlank`-24|`privateBlank`|Meetings nav padding|0px 13px|0px|drift|T-1038|`shots/privateBlank-light-pair.png`|
|`privateBlank`-25|`privateBlank`|Tasks nav x|611|31|drift|T-1038|`shots/privateBlank-light-pair.png`|
|`privateBlank`-26|`privateBlank`|Tasks nav y|30|433|drift|T-1038|`shots/privateBlank-light-pair.png`|
|`privateBlank`-27|`privateBlank`|Tasks nav width|64|46|drift|T-1038|`shots/privateBlank-light-pair.png`|
|`privateBlank`-28|`privateBlank`|Tasks nav height|44|46|drift|T-1038|`shots/privateBlank-light-pair.png`|
|`privateBlank`-29|`privateBlank`|Tasks nav size|15px|14px|drift|T-1038|`shots/privateBlank-light-pair.png`|
|`privateBlank`-30|`privateBlank`|Tasks nav line height|21.75px|20.3px|drift|T-1038|`shots/privateBlank-light-pair.png`|
|`privateBlank`-31|`privateBlank`|Tasks nav padding|0px 13px|0px|drift|T-1038|`shots/privateBlank-light-pair.png`|
|`privateBlank`-32|`privateBlank`|Ministries nav x|677|31|drift|T-1038|`shots/privateBlank-light-pair.png`|
|`privateBlank`-33|`privateBlank`|Ministries nav y|30|485|drift|T-1038|`shots/privateBlank-light-pair.png`|
|`privateBlank`-34|`privateBlank`|Ministries nav width|93|46|drift|T-1038|`shots/privateBlank-light-pair.png`|
|`privateBlank`-35|`privateBlank`|Ministries nav height|44|46|drift|T-1038|`shots/privateBlank-light-pair.png`|
|`privateBlank`-36|`privateBlank`|Ministries nav size|15px|14px|drift|T-1038|`shots/privateBlank-light-pair.png`|
|`privateBlank`-37|`privateBlank`|Ministries nav line height|21.75px|20.3px|drift|T-1038|`shots/privateBlank-light-pair.png`|
|`privateBlank`-38|`privateBlank`|Ministries nav padding|0px 13px|0px|drift|T-1038|`shots/privateBlank-light-pair.png`|
|`privateBlank`-39|`privateBlank`|Wiki nav x|772|580|drift|T-1038|`shots/privateBlank-light-pair.png`|
|`privateBlank`-40|`privateBlank`|Wiki nav line height|21.75px|18px|drift|T-1038|`shots/privateBlank-light-pair.png`|
|`privateBlank`-41|`privateBlank`|Notifications nav x|1027|1052|drift|T-1038|`shots/privateBlank-light-pair.png`|
|`privateBlank`-42|`privateBlank`|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/privateBlank-light-pair.png`|
|`privateBlank`-43|`privateBlank`|Launch nav y|387|537|drift|T-1038|`shots/privateBlank-light-pair.png`|
|`privateBlank`-44|`privateBlank`|Plant Intelligence nav y|335|589|drift|T-1038|`shots/privateBlank-light-pair.png`|
|`privateBlank`-45|`privateBlank`|Documents nav x|31|638|drift|T-1038|`shots/privateBlank-light-pair.png`|
|`privateBlank`-46|`privateBlank`|Documents nav y|491|30|drift|T-1038|`shots/privateBlank-light-pair.png`|
|`privateBlank`-47|`privateBlank`|Documents nav width|46|106|drift|T-1038|`shots/privateBlank-light-pair.png`|
|`privateBlank`-48|`privateBlank`|Documents nav height|46|44|drift|T-1038|`shots/privateBlank-light-pair.png`|
|`privateBlank`-49|`privateBlank`|Documents nav size|14px|15px|drift|T-1038|`shots/privateBlank-light-pair.png`|
|`privateBlank`-50|`privateBlank`|Documents nav line height|20.3px|18px|drift|T-1038|`shots/privateBlank-light-pair.png`|
|`privateBlank`-51|`privateBlank`|Documents nav padding|0px|0px 13px|drift|T-1038|`shots/privateBlank-light-pair.png`|
|`privateBlank`-52|`privateBlank`|Guide nav padding|1px 6px|0px|drift|T-1038|`shots/privateBlank-light-pair.png`|
|`privateBlank`-53|`privateBlank`|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/privateBlank-light-pair.png`|
|`privateBlank`-54|`privateBlank`|Page title width|591|1293|drift|T-1037|`shots/privateBlank-light-pair.png`|
|`privateBlank`-55|`privateBlank`|Page title weight|500|400|drift|T-1037|`shots/privateBlank-light-pair.png`|
|`privateBlank`-56|`privateBlank`|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/privateBlank-dark-pair.png`|
|`privateBlank`-57|`privateBlank`|Subtitle width|591|760|drift|T-1038|`shots/privateBlank-light-pair.png`|
|`privateBlank`-58|`privateBlank`|Page title|Written documents|Document title or New document|drift|T-1041|`shots/privateBlank-light-pair.png`|
|`privateBlank`-59|`privateBlank`|Subtitle|Letterhead explanation|Ownership label|drift|T-1041|`shots/privateBlank-light-pair.png`|
|`privateBlank`-60|`privateBlank`|List surface|340px left panel|Separate landing page|drift|T-1041|`shots/privateBlank-light-pair.png`|
|`privateBlank`-61|`privateBlank`|New command|Dark button above sidebar|On landing page|drift|T-1041|`shots/privateBlank-light-pair.png`|
|`privateBlank`-62|`privateBlank`|List search|Inline title search|No adjacent search|drift|T-1041|`shots/privateBlank-light-pair.png`|
|`privateBlank`-63|`privateBlank`|List filters|All, Official, Draft and Archived|No segmented list control|drift|T-1041|`shots/privateBlank-light-pair.png`|
|`privateBlank`-64|`privateBlank`|List groups|Stacked by status|No grouping in editor|drift|T-1041|`shots/privateBlank-light-pair.png`|
|`privateBlank`-65|`privateBlank`|List selection|Outlined row|Single open file|drift|T-1041|`shots/privateBlank-light-pair.png`|
|`privateBlank`-66|`privateBlank`|Neighbor titles|Other documents in sidebar|Absent beside editor, reuse documents.`listOwned`|wiring-only|T-1041|`shots/privateBlank-light-pair.png`|
|`privateBlank`-67|`privateBlank`|Status treatment|Dot and lifecycle label|Saved state or revision line|drift|T-1041|`shots/privateBlank-light-pair.png`|
|`privateBlank`-68|`privateBlank`|Title editing|On paper|Separate 44px input above tools|drift|T-1041|`shots/privateBlank-light-pair.png`|
|`privateBlank`-69|`privateBlank`|Toolbar alignment|Centered floating strip|Full-width strip aligned to sheet|drift|T-1041|`shots/privateBlank-light-pair.png`|
|`privateBlank`-70|`privateBlank`|Toolbar order|Paragraph first|Undo and redo first|drift|T-1041|`shots/privateBlank-light-pair.png`|
|`privateBlank`-71|`privateBlank`|Toolbar insert|Inline editing tools|Additional Insert command|drift|T-1041|`shots/privateBlank-light-pair.png`|
|`privateBlank`-72|`privateBlank`|Block actions|Inline document controls|Separate move and trash icons|drift|T-1041|`shots/privateBlank-light-pair.png`|
|`privateBlank`-73|`privateBlank`|Canvas|Inset `#E9ECF0` around sheet|Page frame behind paper|drift|T-1037|`shots/privateBlank-light-pair.png`|
|`privateBlank`-74|`privateBlank`|Sheet inset left|96px|88px|drift|T-1037|`shots/privateBlank-light-pair.png`|
|`privateBlank`-75|`privateBlank`|Sheet inset top|64px|72px|drift|T-1037|`shots/privateBlank-light-pair.png`|
|`privateBlank`-76|`privateBlank`|Sheet shadow|1px soft and 4px/12px layers|8px/24px shadow with edge|drift|T-1037|`shots/privateBlank-light-pair.png`|
|`privateBlank`-77|`privateBlank`|Letterhead|Colored initials|No initials on native sheet|drift|T-1041|`shots/privateBlank-light-pair.png`|
|`privateBlank`-78|`privateBlank`|Letterhead rule|Dashed separation|No rule|drift|T-1041|`shots/privateBlank-light-pair.png`|
|`privateBlank`-79|`privateBlank`|Title typography|Serif on sheet|Sans input above sheet|drift|T-1041|`shots/privateBlank-light-pair.png`|
|`privateBlank`-80|`privateBlank`|New title|Untitled document on paper|Empty focused field outside paper|drift|T-1041|`shots/privateBlank-light-pair.png`|
|`privateBlank`-81|`privateBlank`|Prompt|Slash hint within sheet|Bare sheet|drift|T-1041|`shots/privateBlank-light-pair.png`|
|`privateBlank`-82|`privateBlank`|Save affordance|Draft immediately visible in list|Save disabled until content|drift|T-1041|`shots/privateBlank-light-pair.png`|
|link-01|link|Main nav x|345|322|drift|T-1038|`shots/link-light-pair.png`|
|link-02|link|Main nav width|490|587|drift|T-1038|`shots/link-light-pair.png`|
|link-03|link|Main nav gap|2px|normal|drift|T-1038|`shots/link-light-pair.png`|
|link-04|link|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/link-light-pair.png`|
|link-05|link|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/link-light-pair.png`|
|link-06|link|Middle rail y|325|345|drift|T-1038|`shots/link-light-pair.png`|
|link-07|link|Middle rail height|222|170|drift|T-1038|`shots/link-light-pair.png`|
|link-08|link|Utility group x|969|1019|drift|T-1038|`shots/link-light-pair.png`|
|link-09|link|Utility group width|228|178|drift|T-1038|`shots/link-light-pair.png`|
|link-10|link|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/link-light-pair.png`|
|link-11|link|Overview nav x|353|330|drift|T-1038|`shots/link-light-pair.png`|
|link-12|link|Overview nav line height|21.75px|18px|drift|T-1038|`shots/link-light-pair.png`|
|link-13|link|People nav x|445|422|drift|T-1038|`shots/link-light-pair.png`|
|link-14|link|People nav line height|21.75px|18px|drift|T-1038|`shots/link-light-pair.png`|
|link-15|link|Meetings nav x|520|497|drift|T-1038|`shots/link-light-pair.png`|
|link-16|link|Meetings nav line height|21.75px|18px|drift|T-1038|`shots/link-light-pair.png`|
|link-17|link|Tasks nav x|611|685|drift|T-1038|`shots/link-light-pair.png`|
|link-18|link|Tasks nav line height|21.75px|18px|drift|T-1038|`shots/link-light-pair.png`|
|link-19|link|Ministries nav x|677|750|drift|T-1038|`shots/link-light-pair.png`|
|link-20|link|Ministries nav line height|21.75px|18px|drift|T-1038|`shots/link-light-pair.png`|
|link-21|link|Wiki nav x|772|845|drift|T-1038|`shots/link-light-pair.png`|
|link-22|link|Wiki nav line height|21.75px|18px|drift|T-1038|`shots/link-light-pair.png`|
|link-23|link|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/link-light-pair.png`|
|link-24|link|Launch nav y|387|355|drift|T-1038|`shots/link-light-pair.png`|
|link-25|link|Plant Intelligence nav y|335|407|drift|T-1038|`shots/link-light-pair.png`|
|link-26|link|Documents nav y|491|459|drift|T-1038|`shots/link-light-pair.png`|
|link-27|link|Guide nav padding|1px 6px|0px|drift|T-1038|`shots/link-light-pair.png`|
|link-28|link|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/link-light-pair.png`|
|link-29|link|Page title width|591|1293|drift|T-1037|`shots/link-light-pair.png`|
|link-30|link|Page title weight|500|400|drift|T-1037|`shots/link-light-pair.png`|
|link-31|link|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/link-dark-pair.png`|
|link-32|link|Subtitle width|591|760|drift|T-1038|`shots/link-light-pair.png`|
|link-33|link|Page title|Written documents|Document title or New document|drift|T-1041|`shots/link-light-pair.png`|
|link-34|link|Subtitle|Letterhead explanation|Ownership label|drift|T-1041|`shots/link-light-pair.png`|
|link-35|link|List surface|340px left panel|Separate landing page|drift|T-1041|`shots/link-light-pair.png`|
|link-36|link|New command|Dark button above sidebar|On landing page|drift|T-1041|`shots/link-light-pair.png`|
|link-37|link|List search|Inline title search|No adjacent search|drift|T-1041|`shots/link-light-pair.png`|
|link-38|link|List filters|All, Official, Draft and Archived|No segmented list control|drift|T-1041|`shots/link-light-pair.png`|
|link-39|link|List groups|Stacked by status|No grouping in editor|drift|T-1041|`shots/link-light-pair.png`|
|link-40|link|List selection|Outlined row|Single open file|drift|T-1041|`shots/link-light-pair.png`|
|link-41|link|Neighbor titles|Other documents in sidebar|Absent beside editor, reuse documents.`listOwned`|wiring-only|T-1041|`shots/link-light-pair.png`|
|link-42|link|Status treatment|Dot and lifecycle label|Saved state or revision line|drift|T-1041|`shots/link-light-pair.png`|
|link-43|link|Title editing|On paper|Separate 44px input above tools|drift|T-1041|`shots/link-light-pair.png`|
|link-44|link|Toolbar alignment|Centered floating strip|Full-width strip aligned to sheet|drift|T-1041|`shots/link-light-pair.png`|
|link-45|link|Toolbar order|Paragraph first|Undo and redo first|drift|T-1041|`shots/link-light-pair.png`|
|link-46|link|Toolbar insert|Inline editing tools|Additional Insert command|drift|T-1041|`shots/link-light-pair.png`|
|link-47|link|Block actions|Inline document controls|Separate move and trash icons|drift|T-1041|`shots/link-light-pair.png`|
|link-48|link|Canvas|Inset `#E9ECF0` around sheet|Page frame behind paper|drift|T-1037|`shots/link-light-pair.png`|
|link-49|link|Sheet inset left|96px|88px|drift|T-1037|`shots/link-light-pair.png`|
|link-50|link|Sheet inset top|64px|72px|drift|T-1037|`shots/link-light-pair.png`|
|link-51|link|Sheet shadow|1px soft and 4px/12px layers|8px/24px shadow with edge|drift|T-1037|`shots/link-light-pair.png`|
|link-52|link|Letterhead|Colored initials|No initials on native sheet|drift|T-1041|`shots/link-light-pair.png`|
|link-53|link|Letterhead rule|Dashed separation|No rule|drift|T-1041|`shots/link-light-pair.png`|
|link-54|link|Title typography|Serif on sheet|Sans input above sheet|drift|T-1041|`shots/link-light-pair.png`|
|link-55|link|Save|Timestamp and autosave indicator|Explicit Save and revision status|drift|T-1041|`shots/link-light-pair.png`|
|link-56|link|Import|Text and Word entries in menu|Combined import button above toolbar|drift|T-1041|`shots/link-light-pair.png`|
|link-57|link|Official action|Dark primary button|Core values designation under More|drift|T-1041|`shots/link-light-pair.png`|
|link-58|link|Export|Dropdown beside designation|No equivalent dropdown on church text|drift|T-1041|`shots/link-light-pair.png`|
|link-59|link|Link opening|Selection scrolls into view, see Dlink|Popover under toolbar without document scroll|drift|T-1041|`shots/link-light-pair.png`|
|link-60|link|URL label|Full link address field with label|Small URL field|drift|T-1041|`shots/link-light-pair.png`|
|link-61|link|Apply|Text button|Icon control|drift|T-1041|`shots/link-light-pair.png`|
|link-62|link|Remove|Text button|Icon control|drift|T-1041|`shots/link-light-pair.png`|
|`linkEdit`-01|`linkEdit`|Main nav x|345|322|drift|T-1038|`shots/linkEdit-light-pair.png`|
|`linkEdit`-02|`linkEdit`|Main nav width|490|587|drift|T-1038|`shots/linkEdit-light-pair.png`|
|`linkEdit`-03|`linkEdit`|Main nav gap|2px|normal|drift|T-1038|`shots/linkEdit-light-pair.png`|
|`linkEdit`-04|`linkEdit`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/linkEdit-light-pair.png`|
|`linkEdit`-05|`linkEdit`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/linkEdit-light-pair.png`|
|`linkEdit`-06|`linkEdit`|Middle rail y|325|345|drift|T-1038|`shots/linkEdit-light-pair.png`|
|`linkEdit`-07|`linkEdit`|Middle rail height|222|170|drift|T-1038|`shots/linkEdit-light-pair.png`|
|`linkEdit`-08|`linkEdit`|Utility group x|969|1019|drift|T-1038|`shots/linkEdit-light-pair.png`|
|`linkEdit`-09|`linkEdit`|Utility group width|228|178|drift|T-1038|`shots/linkEdit-light-pair.png`|
|`linkEdit`-10|`linkEdit`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/linkEdit-light-pair.png`|
|`linkEdit`-11|`linkEdit`|Overview nav x|353|330|drift|T-1038|`shots/linkEdit-light-pair.png`|
|`linkEdit`-12|`linkEdit`|Overview nav line height|21.75px|18px|drift|T-1038|`shots/linkEdit-light-pair.png`|
|`linkEdit`-13|`linkEdit`|People nav x|445|422|drift|T-1038|`shots/linkEdit-light-pair.png`|
|`linkEdit`-14|`linkEdit`|People nav line height|21.75px|18px|drift|T-1038|`shots/linkEdit-light-pair.png`|
|`linkEdit`-15|`linkEdit`|Meetings nav x|520|497|drift|T-1038|`shots/linkEdit-light-pair.png`|
|`linkEdit`-16|`linkEdit`|Meetings nav line height|21.75px|18px|drift|T-1038|`shots/linkEdit-light-pair.png`|
|`linkEdit`-17|`linkEdit`|Tasks nav x|611|685|drift|T-1038|`shots/linkEdit-light-pair.png`|
|`linkEdit`-18|`linkEdit`|Tasks nav line height|21.75px|18px|drift|T-1038|`shots/linkEdit-light-pair.png`|
|`linkEdit`-19|`linkEdit`|Ministries nav x|677|750|drift|T-1038|`shots/linkEdit-light-pair.png`|
|`linkEdit`-20|`linkEdit`|Ministries nav line height|21.75px|18px|drift|T-1038|`shots/linkEdit-light-pair.png`|
|`linkEdit`-21|`linkEdit`|Wiki nav x|772|845|drift|T-1038|`shots/linkEdit-light-pair.png`|
|`linkEdit`-22|`linkEdit`|Wiki nav line height|21.75px|18px|drift|T-1038|`shots/linkEdit-light-pair.png`|
|`linkEdit`-23|`linkEdit`|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/linkEdit-light-pair.png`|
|`linkEdit`-24|`linkEdit`|Launch nav y|387|355|drift|T-1038|`shots/linkEdit-light-pair.png`|
|`linkEdit`-25|`linkEdit`|Plant Intelligence nav y|335|407|drift|T-1038|`shots/linkEdit-light-pair.png`|
|`linkEdit`-26|`linkEdit`|Documents nav y|491|459|drift|T-1038|`shots/linkEdit-light-pair.png`|
|`linkEdit`-27|`linkEdit`|Guide nav padding|1px 6px|0px|drift|T-1038|`shots/linkEdit-light-pair.png`|
|`linkEdit`-28|`linkEdit`|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/linkEdit-light-pair.png`|
|`linkEdit`-29|`linkEdit`|Page title width|591|1293|drift|T-1037|`shots/linkEdit-light-pair.png`|
|`linkEdit`-30|`linkEdit`|Page title weight|500|400|drift|T-1037|`shots/linkEdit-light-pair.png`|
|`linkEdit`-31|`linkEdit`|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/linkEdit-dark-pair.png`|
|`linkEdit`-32|`linkEdit`|Subtitle width|591|760|drift|T-1038|`shots/linkEdit-light-pair.png`|
|`linkEdit`-33|`linkEdit`|Page title|Written documents|Document title or New document|drift|T-1041|`shots/linkEdit-light-pair.png`|
|`linkEdit`-34|`linkEdit`|Subtitle|Letterhead explanation|Ownership label|drift|T-1041|`shots/linkEdit-light-pair.png`|
|`linkEdit`-35|`linkEdit`|List surface|340px left panel|Separate landing page|drift|T-1041|`shots/linkEdit-light-pair.png`|
|`linkEdit`-36|`linkEdit`|New command|Dark button above sidebar|On landing page|drift|T-1041|`shots/linkEdit-light-pair.png`|
|`linkEdit`-37|`linkEdit`|List search|Inline title search|No adjacent search|drift|T-1041|`shots/linkEdit-light-pair.png`|
|`linkEdit`-38|`linkEdit`|List filters|All, Official, Draft and Archived|No segmented list control|drift|T-1041|`shots/linkEdit-light-pair.png`|
|`linkEdit`-39|`linkEdit`|List groups|Stacked by status|No grouping in editor|drift|T-1041|`shots/linkEdit-light-pair.png`|
|`linkEdit`-40|`linkEdit`|List selection|Outlined row|Single open file|drift|T-1041|`shots/linkEdit-light-pair.png`|
|`linkEdit`-41|`linkEdit`|Neighbor titles|Other documents in sidebar|Absent beside editor, reuse documents.`listOwned`|wiring-only|T-1041|`shots/linkEdit-light-pair.png`|
|`linkEdit`-42|`linkEdit`|Status treatment|Dot and lifecycle label|Saved state or revision line|drift|T-1041|`shots/linkEdit-light-pair.png`|
|`linkEdit`-43|`linkEdit`|Title editing|On paper|Separate 44px input above tools|drift|T-1041|`shots/linkEdit-light-pair.png`|
|`linkEdit`-44|`linkEdit`|Toolbar alignment|Centered floating strip|Full-width strip aligned to sheet|drift|T-1041|`shots/linkEdit-light-pair.png`|
|`linkEdit`-45|`linkEdit`|Toolbar order|Paragraph first|Undo and redo first|drift|T-1041|`shots/linkEdit-light-pair.png`|
|`linkEdit`-46|`linkEdit`|Toolbar insert|Inline editing tools|Additional Insert command|drift|T-1041|`shots/linkEdit-light-pair.png`|
|`linkEdit`-47|`linkEdit`|Block actions|Inline document controls|Separate move and trash icons|drift|T-1041|`shots/linkEdit-light-pair.png`|
|`linkEdit`-48|`linkEdit`|Canvas|Inset `#E9ECF0` around sheet|Page frame behind paper|drift|T-1037|`shots/linkEdit-light-pair.png`|
|`linkEdit`-49|`linkEdit`|Sheet inset left|96px|88px|drift|T-1037|`shots/linkEdit-light-pair.png`|
|`linkEdit`-50|`linkEdit`|Sheet inset top|64px|72px|drift|T-1037|`shots/linkEdit-light-pair.png`|
|`linkEdit`-51|`linkEdit`|Sheet shadow|1px soft and 4px/12px layers|8px/24px shadow with edge|drift|T-1037|`shots/linkEdit-light-pair.png`|
|`linkEdit`-52|`linkEdit`|Letterhead|Colored initials|No initials on native sheet|drift|T-1041|`shots/linkEdit-light-pair.png`|
|`linkEdit`-53|`linkEdit`|Letterhead rule|Dashed separation|No rule|drift|T-1041|`shots/linkEdit-light-pair.png`|
|`linkEdit`-54|`linkEdit`|Title typography|Serif on sheet|Sans input above sheet|drift|T-1041|`shots/linkEdit-light-pair.png`|
|`linkEdit`-55|`linkEdit`|Save|Timestamp and autosave indicator|Explicit Save and revision status|drift|T-1041|`shots/linkEdit-light-pair.png`|
|`linkEdit`-56|`linkEdit`|Import|Text and Word entries in menu|Combined import button above toolbar|drift|T-1041|`shots/linkEdit-light-pair.png`|
|`linkEdit`-57|`linkEdit`|Official action|Dark primary button|Core values designation under More|drift|T-1041|`shots/linkEdit-light-pair.png`|
|`linkEdit`-58|`linkEdit`|Export|Dropdown beside designation|No equivalent dropdown on church text|drift|T-1041|`shots/linkEdit-light-pair.png`|
|`linkEdit`-59|`linkEdit`|Link opening|Selection scrolls into view, see Dlink|Popover under toolbar without document scroll|drift|T-1041|`shots/linkEdit-light-pair.png`|
|`linkEdit`-60|`linkEdit`|URL label|Full link address field with label|Small URL field|drift|T-1041|`shots/linkEdit-light-pair.png`|
|`linkEdit`-61|`linkEdit`|Apply|Text button|Icon control|drift|T-1041|`shots/linkEdit-light-pair.png`|
|`linkEdit`-62|`linkEdit`|Remove|Text button|Icon control|drift|T-1041|`shots/linkEdit-light-pair.png`|
|style-01|style|Main nav x|345|322|drift|T-1038|`shots/style-light-pair.png`|
|style-02|style|Main nav width|490|587|drift|T-1038|`shots/style-light-pair.png`|
|style-03|style|Main nav gap|2px|normal|drift|T-1038|`shots/style-light-pair.png`|
|style-04|style|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/style-light-pair.png`|
|style-05|style|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/style-light-pair.png`|
|style-06|style|Middle rail y|325|345|drift|T-1038|`shots/style-light-pair.png`|
|style-07|style|Middle rail height|222|170|drift|T-1038|`shots/style-light-pair.png`|
|style-08|style|Utility group x|969|1019|drift|T-1038|`shots/style-light-pair.png`|
|style-09|style|Utility group width|228|178|drift|T-1038|`shots/style-light-pair.png`|
|style-10|style|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/style-light-pair.png`|
|style-11|style|Overview nav x|353|330|drift|T-1038|`shots/style-light-pair.png`|
|style-12|style|Overview nav line height|21.75px|18px|drift|T-1038|`shots/style-light-pair.png`|
|style-13|style|People nav x|445|422|drift|T-1038|`shots/style-light-pair.png`|
|style-14|style|People nav line height|21.75px|18px|drift|T-1038|`shots/style-light-pair.png`|
|style-15|style|Meetings nav x|520|497|drift|T-1038|`shots/style-light-pair.png`|
|style-16|style|Meetings nav line height|21.75px|18px|drift|T-1038|`shots/style-light-pair.png`|
|style-17|style|Tasks nav x|611|685|drift|T-1038|`shots/style-light-pair.png`|
|style-18|style|Tasks nav line height|21.75px|18px|drift|T-1038|`shots/style-light-pair.png`|
|style-19|style|Ministries nav x|677|750|drift|T-1038|`shots/style-light-pair.png`|
|style-20|style|Ministries nav line height|21.75px|18px|drift|T-1038|`shots/style-light-pair.png`|
|style-21|style|Wiki nav x|772|845|drift|T-1038|`shots/style-light-pair.png`|
|style-22|style|Wiki nav line height|21.75px|18px|drift|T-1038|`shots/style-light-pair.png`|
|style-23|style|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/style-light-pair.png`|
|style-24|style|Launch nav y|387|355|drift|T-1038|`shots/style-light-pair.png`|
|style-25|style|Plant Intelligence nav y|335|407|drift|T-1038|`shots/style-light-pair.png`|
|style-26|style|Documents nav y|491|459|drift|T-1038|`shots/style-light-pair.png`|
|style-27|style|Guide nav padding|1px 6px|0px|drift|T-1038|`shots/style-light-pair.png`|
|style-28|style|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/style-light-pair.png`|
|style-29|style|Page title width|591|1293|drift|T-1037|`shots/style-light-pair.png`|
|style-30|style|Page title weight|500|400|drift|T-1037|`shots/style-light-pair.png`|
|style-31|style|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/style-dark-pair.png`|
|style-32|style|Subtitle width|591|760|drift|T-1038|`shots/style-light-pair.png`|
|style-33|style|Page title|Written documents|Document title or New document|drift|T-1041|`shots/style-light-pair.png`|
|style-34|style|Subtitle|Letterhead explanation|Ownership label|drift|T-1041|`shots/style-light-pair.png`|
|style-35|style|List surface|340px left panel|Separate landing page|drift|T-1041|`shots/style-light-pair.png`|
|style-36|style|New command|Dark button above sidebar|On landing page|drift|T-1041|`shots/style-light-pair.png`|
|style-37|style|List search|Inline title search|No adjacent search|drift|T-1041|`shots/style-light-pair.png`|
|style-38|style|List filters|All, Official, Draft and Archived|No segmented list control|drift|T-1041|`shots/style-light-pair.png`|
|style-39|style|List groups|Stacked by status|No grouping in editor|drift|T-1041|`shots/style-light-pair.png`|
|style-40|style|List selection|Outlined row|Single open file|drift|T-1041|`shots/style-light-pair.png`|
|style-41|style|Neighbor titles|Other documents in sidebar|Absent beside editor, reuse documents.`listOwned`|wiring-only|T-1041|`shots/style-light-pair.png`|
|style-42|style|Status treatment|Dot and lifecycle label|Saved state or revision line|drift|T-1041|`shots/style-light-pair.png`|
|style-43|style|Title editing|On paper|Separate 44px input above tools|drift|T-1041|`shots/style-light-pair.png`|
|style-44|style|Toolbar alignment|Centered floating strip|Full-width strip aligned to sheet|drift|T-1041|`shots/style-light-pair.png`|
|style-45|style|Toolbar order|Paragraph first|Undo and redo first|drift|T-1041|`shots/style-light-pair.png`|
|style-46|style|Toolbar insert|Inline editing tools|Additional Insert command|drift|T-1041|`shots/style-light-pair.png`|
|style-47|style|Block actions|Inline document controls|Separate move and trash icons|drift|T-1041|`shots/style-light-pair.png`|
|style-48|style|Canvas|Inset `#E9ECF0` around sheet|Page frame behind paper|drift|T-1037|`shots/style-light-pair.png`|
|style-49|style|Sheet inset left|96px|88px|drift|T-1037|`shots/style-light-pair.png`|
|style-50|style|Sheet inset top|64px|72px|drift|T-1037|`shots/style-light-pair.png`|
|style-51|style|Sheet shadow|1px soft and 4px/12px layers|8px/24px shadow with edge|drift|T-1037|`shots/style-light-pair.png`|
|style-52|style|Letterhead|Colored initials|No initials on native sheet|drift|T-1041|`shots/style-light-pair.png`|
|style-53|style|Letterhead rule|Dashed separation|No rule|drift|T-1041|`shots/style-light-pair.png`|
|style-54|style|Title typography|Serif on sheet|Sans input above sheet|drift|T-1041|`shots/style-light-pair.png`|
|style-55|style|Save|Timestamp and autosave indicator|Explicit Save and revision status|drift|T-1041|`shots/style-light-pair.png`|
|style-56|style|Import|Text and Word entries in menu|Combined import button above toolbar|drift|T-1041|`shots/style-light-pair.png`|
|style-57|style|Official action|Dark primary button|Core values designation under More|drift|T-1041|`shots/style-light-pair.png`|
|style-58|style|Export|Dropdown beside designation|No equivalent dropdown on church text|drift|T-1041|`shots/style-light-pair.png`|
|style-59|style|Template protection|Locked text blocks|Native written document has no protected template section contract|not built yet|Deferred|`shots/style-light-pair.png`|
|style-60|style|Menu commands|Paragraph then heading levels|Body then heading levels|drift|T-1041|`shots/style-light-pair.png`|
|style-61|style|Keyboard hints|Shortcuts right aligned|No shortcut column|drift|T-1041|`shots/style-light-pair.png`|
|style-62|style|Divider|Listed under headings|Separate toolbar action|drift|T-1041|`shots/style-light-pair.png`|
|style-63|style|Trigger|Select attached to floating bar|Tooltip remains over open menu|drift|T-1041|`shots/style-light-pair.png`|
|more-01|more|Main nav x|345|322|drift|T-1038|`shots/more-light-pair.png`|
|more-02|more|Main nav width|490|587|drift|T-1038|`shots/more-light-pair.png`|
|more-03|more|Main nav gap|2px|normal|drift|T-1038|`shots/more-light-pair.png`|
|more-04|more|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/more-light-pair.png`|
|more-05|more|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/more-light-pair.png`|
|more-06|more|Middle rail y|325|345|drift|T-1038|`shots/more-light-pair.png`|
|more-07|more|Middle rail height|222|170|drift|T-1038|`shots/more-light-pair.png`|
|more-08|more|Utility group x|969|1019|drift|T-1038|`shots/more-light-pair.png`|
|more-09|more|Utility group width|228|178|drift|T-1038|`shots/more-light-pair.png`|
|more-10|more|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/more-light-pair.png`|
|more-11|more|Overview nav x|353|330|drift|T-1038|`shots/more-light-pair.png`|
|more-12|more|Overview nav line height|21.75px|18px|drift|T-1038|`shots/more-light-pair.png`|
|more-13|more|People nav x|445|422|drift|T-1038|`shots/more-light-pair.png`|
|more-14|more|People nav line height|21.75px|18px|drift|T-1038|`shots/more-light-pair.png`|
|more-15|more|Meetings nav x|520|497|drift|T-1038|`shots/more-light-pair.png`|
|more-16|more|Meetings nav line height|21.75px|18px|drift|T-1038|`shots/more-light-pair.png`|
|more-17|more|Tasks nav x|611|685|drift|T-1038|`shots/more-light-pair.png`|
|more-18|more|Tasks nav line height|21.75px|18px|drift|T-1038|`shots/more-light-pair.png`|
|more-19|more|Ministries nav x|677|750|drift|T-1038|`shots/more-light-pair.png`|
|more-20|more|Ministries nav line height|21.75px|18px|drift|T-1038|`shots/more-light-pair.png`|
|more-21|more|Wiki nav x|772|845|drift|T-1038|`shots/more-light-pair.png`|
|more-22|more|Wiki nav line height|21.75px|18px|drift|T-1038|`shots/more-light-pair.png`|
|more-23|more|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/more-light-pair.png`|
|more-24|more|Launch nav y|387|355|drift|T-1038|`shots/more-light-pair.png`|
|more-25|more|Plant Intelligence nav y|335|407|drift|T-1038|`shots/more-light-pair.png`|
|more-26|more|Documents nav y|491|459|drift|T-1038|`shots/more-light-pair.png`|
|more-27|more|Guide nav padding|1px 6px|0px|drift|T-1038|`shots/more-light-pair.png`|
|more-28|more|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/more-light-pair.png`|
|more-29|more|Page title width|591|1293|drift|T-1037|`shots/more-light-pair.png`|
|more-30|more|Page title weight|500|400|drift|T-1037|`shots/more-light-pair.png`|
|more-31|more|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/more-dark-pair.png`|
|more-32|more|Subtitle width|591|760|drift|T-1038|`shots/more-light-pair.png`|
|more-33|more|Page title|Written documents|Document title or New document|drift|T-1041|`shots/more-light-pair.png`|
|more-34|more|Subtitle|Letterhead explanation|Ownership label|drift|T-1041|`shots/more-light-pair.png`|
|more-35|more|List surface|340px left panel|Separate landing page|drift|T-1041|`shots/more-light-pair.png`|
|more-36|more|New command|Dark button above sidebar|On landing page|drift|T-1041|`shots/more-light-pair.png`|
|more-37|more|List search|Inline title search|No adjacent search|drift|T-1041|`shots/more-light-pair.png`|
|more-38|more|List filters|All, Official, Draft and Archived|No segmented list control|drift|T-1041|`shots/more-light-pair.png`|
|more-39|more|List groups|Stacked by status|No grouping in editor|drift|T-1041|`shots/more-light-pair.png`|
|more-40|more|List selection|Outlined row|Single open file|drift|T-1041|`shots/more-light-pair.png`|
|more-41|more|Neighbor titles|Other documents in sidebar|Absent beside editor, reuse documents.`listOwned`|wiring-only|T-1041|`shots/more-light-pair.png`|
|more-42|more|Status treatment|Dot and lifecycle label|Saved state or revision line|drift|T-1041|`shots/more-light-pair.png`|
|more-43|more|Title editing|On paper|Separate 44px input above tools|drift|T-1041|`shots/more-light-pair.png`|
|more-44|more|Toolbar alignment|Centered floating strip|Full-width strip aligned to sheet|drift|T-1041|`shots/more-light-pair.png`|
|more-45|more|Toolbar order|Paragraph first|Undo and redo first|drift|T-1041|`shots/more-light-pair.png`|
|more-46|more|Toolbar insert|Inline editing tools|Additional Insert command|drift|T-1041|`shots/more-light-pair.png`|
|more-47|more|Block actions|Inline document controls|Separate move and trash icons|drift|T-1041|`shots/more-light-pair.png`|
|more-48|more|Canvas|Inset `#E9ECF0` around sheet|Page frame behind paper|drift|T-1037|`shots/more-light-pair.png`|
|more-49|more|Sheet inset left|96px|88px|drift|T-1037|`shots/more-light-pair.png`|
|more-50|more|Sheet inset top|64px|72px|drift|T-1037|`shots/more-light-pair.png`|
|more-51|more|Sheet shadow|1px soft and 4px/12px layers|8px/24px shadow with edge|drift|T-1037|`shots/more-light-pair.png`|
|more-52|more|Letterhead|Colored initials|No initials on native sheet|drift|T-1041|`shots/more-light-pair.png`|
|more-53|more|Letterhead rule|Dashed separation|No rule|drift|T-1041|`shots/more-light-pair.png`|
|more-54|more|Title typography|Serif on sheet|Sans input above sheet|drift|T-1041|`shots/more-light-pair.png`|
|more-55|more|Save|Timestamp and autosave indicator|Explicit Save and revision status|drift|T-1041|`shots/more-light-pair.png`|
|more-56|more|Import|Text and Word entries in menu|Combined import button above toolbar|drift|T-1041|`shots/more-light-pair.png`|
|more-57|more|Official action|Dark primary button|Core values designation under More|drift|T-1041|`shots/more-light-pair.png`|
|more-58|more|Export|Dropdown beside designation|No equivalent dropdown on church text|drift|T-1041|`shots/more-light-pair.png`|
|more-59|more|Template protection|Locked text blocks|Native written document has no protected template section contract|not built yet|Deferred|`shots/more-light-pair.png`|
|more-60|more|History entry|First menu row|Absent in church sheet menu|drift|T-1041|`shots/more-light-pair.png`|
|more-61|more|Print preview|Second menu row|Absent here|drift|T-1041|`shots/more-light-pair.png`|
|more-62|more|Import choices|Two items|Separate combined button|drift|T-1041|`shots/more-light-pair.png`|
|more-63|more|Duplicate|Menu action|No duplicate-native-document command|not built yet|Deferred|`shots/more-light-pair.png`|
|more-64|more|Archive|Icon row under divider|Second item|drift|T-1041|`shots/more-light-pair.png`|
|`archWritten`-01|`archWritten`|Main nav x|345|322|drift|T-1038|`shots/archWritten-light-pair.png`|
|`archWritten`-02|`archWritten`|Main nav width|490|587|drift|T-1038|`shots/archWritten-light-pair.png`|
|`archWritten`-03|`archWritten`|Main nav gap|2px|normal|drift|T-1038|`shots/archWritten-light-pair.png`|
|`archWritten`-04|`archWritten`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/archWritten-light-pair.png`|
|`archWritten`-05|`archWritten`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/archWritten-light-pair.png`|
|`archWritten`-06|`archWritten`|Middle rail y|325|345|drift|T-1038|`shots/archWritten-light-pair.png`|
|`archWritten`-07|`archWritten`|Middle rail height|222|170|drift|T-1038|`shots/archWritten-light-pair.png`|
|`archWritten`-08|`archWritten`|Utility group x|969|1019|drift|T-1038|`shots/archWritten-light-pair.png`|
|`archWritten`-09|`archWritten`|Utility group width|228|178|drift|T-1038|`shots/archWritten-light-pair.png`|
|`archWritten`-10|`archWritten`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/archWritten-light-pair.png`|
|`archWritten`-11|`archWritten`|Overview nav x|353|330|drift|T-1038|`shots/archWritten-light-pair.png`|
|`archWritten`-12|`archWritten`|Overview nav line height|21.75px|18px|drift|T-1038|`shots/archWritten-light-pair.png`|
|`archWritten`-13|`archWritten`|People nav x|445|422|drift|T-1038|`shots/archWritten-light-pair.png`|
|`archWritten`-14|`archWritten`|People nav line height|21.75px|18px|drift|T-1038|`shots/archWritten-light-pair.png`|
|`archWritten`-15|`archWritten`|Meetings nav x|520|497|drift|T-1038|`shots/archWritten-light-pair.png`|
|`archWritten`-16|`archWritten`|Meetings nav line height|21.75px|18px|drift|T-1038|`shots/archWritten-light-pair.png`|
|`archWritten`-17|`archWritten`|Tasks nav x|611|685|drift|T-1038|`shots/archWritten-light-pair.png`|
|`archWritten`-18|`archWritten`|Tasks nav line height|21.75px|18px|drift|T-1038|`shots/archWritten-light-pair.png`|
|`archWritten`-19|`archWritten`|Ministries nav x|677|750|drift|T-1038|`shots/archWritten-light-pair.png`|
|`archWritten`-20|`archWritten`|Ministries nav line height|21.75px|18px|drift|T-1038|`shots/archWritten-light-pair.png`|
|`archWritten`-21|`archWritten`|Wiki nav x|772|845|drift|T-1038|`shots/archWritten-light-pair.png`|
|`archWritten`-22|`archWritten`|Wiki nav line height|21.75px|18px|drift|T-1038|`shots/archWritten-light-pair.png`|
|`archWritten`-23|`archWritten`|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/archWritten-light-pair.png`|
|`archWritten`-24|`archWritten`|Launch nav y|387|355|drift|T-1038|`shots/archWritten-light-pair.png`|
|`archWritten`-25|`archWritten`|Plant Intelligence nav y|335|407|drift|T-1038|`shots/archWritten-light-pair.png`|
|`archWritten`-26|`archWritten`|Documents nav y|491|459|drift|T-1038|`shots/archWritten-light-pair.png`|
|`archWritten`-27|`archWritten`|Guide nav padding|1px 6px|0px|drift|T-1038|`shots/archWritten-light-pair.png`|
|`archWritten`-28|`archWritten`|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/archWritten-light-pair.png`|
|`archWritten`-29|`archWritten`|Page title width|591|1293|drift|T-1037|`shots/archWritten-light-pair.png`|
|`archWritten`-30|`archWritten`|Page title weight|500|400|drift|T-1037|`shots/archWritten-light-pair.png`|
|`archWritten`-31|`archWritten`|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/archWritten-dark-pair.png`|
|`archWritten`-32|`archWritten`|Subtitle width|591|760|drift|T-1038|`shots/archWritten-light-pair.png`|
|`archWritten`-33|`archWritten`|Dialog x|403|493|drift|T-1037|`shots/archWritten-light-pair.png`|
|`archWritten`-34|`archWritten`|Dialog y|337|320|drift|T-1037|`shots/archWritten-light-pair.png`|
|`archWritten`-35|`archWritten`|Dialog width|620|440|drift|T-1037|`shots/archWritten-light-pair.png`|
|`archWritten`-36|`archWritten`|Dialog height|211|259|drift|T-1037|`shots/archWritten-light-pair.png`|
|`archWritten`-37|`archWritten`|Dialog fill|`rgb(250, 251, 252)`|`rgb(255, 255, 255)`|drift|T-1037|`shots/archWritten-light-pair.png`|
|`archWritten`-38|`archWritten`|Dialog dark fill|`rgb(22, 26, 31)`|`rgb(28, 32, 38)`|drift|T-1037|`shots/archWritten-dark-pair.png`|
|`archWritten`-39|`archWritten`|Scrim alpha|32%|28%|drift|T-1037|`shots/archWritten-light-pair.png`|
|`archWritten`-40|`archWritten`|Page title|Written documents|Document title or New document|drift|T-1041|`shots/archWritten-light-pair.png`|
|`archWritten`-41|`archWritten`|Subtitle|Letterhead explanation|Ownership label|drift|T-1041|`shots/archWritten-light-pair.png`|
|`archWritten`-42|`archWritten`|List surface|340px left panel|Separate landing page|drift|T-1041|`shots/archWritten-light-pair.png`|
|`archWritten`-43|`archWritten`|New command|Dark button above sidebar|On landing page|drift|T-1041|`shots/archWritten-light-pair.png`|
|`archWritten`-44|`archWritten`|List search|Inline title search|No adjacent search|drift|T-1041|`shots/archWritten-light-pair.png`|
|`archWritten`-45|`archWritten`|List filters|All, Official, Draft and Archived|No segmented list control|drift|T-1041|`shots/archWritten-light-pair.png`|
|`archWritten`-46|`archWritten`|List groups|Stacked by status|No grouping in editor|drift|T-1041|`shots/archWritten-light-pair.png`|
|`archWritten`-47|`archWritten`|List selection|Outlined row|Single open file|drift|T-1041|`shots/archWritten-light-pair.png`|
|`archWritten`-48|`archWritten`|Neighbor titles|Other documents in sidebar|Absent beside editor, reuse documents.`listOwned`|wiring-only|T-1041|`shots/archWritten-light-pair.png`|
|`archWritten`-49|`archWritten`|Status treatment|Dot and lifecycle label|Saved state or revision line|drift|T-1041|`shots/archWritten-light-pair.png`|
|`archWritten`-50|`archWritten`|Title editing|On paper|Separate 44px input above tools|drift|T-1041|`shots/archWritten-light-pair.png`|
|`archWritten`-51|`archWritten`|Toolbar alignment|Centered floating strip|Full-width strip aligned to sheet|drift|T-1041|`shots/archWritten-light-pair.png`|
|`archWritten`-52|`archWritten`|Toolbar order|Paragraph first|Undo and redo first|drift|T-1041|`shots/archWritten-light-pair.png`|
|`archWritten`-53|`archWritten`|Toolbar insert|Inline editing tools|Additional Insert command|drift|T-1041|`shots/archWritten-light-pair.png`|
|`archWritten`-54|`archWritten`|Block actions|Inline document controls|Separate move and trash icons|drift|T-1041|`shots/archWritten-light-pair.png`|
|`archWritten`-55|`archWritten`|Canvas|Inset `#E9ECF0` around sheet|Page frame behind paper|drift|T-1037|`shots/archWritten-light-pair.png`|
|`archWritten`-56|`archWritten`|Sheet inset left|96px|88px|drift|T-1037|`shots/archWritten-light-pair.png`|
|`archWritten`-57|`archWritten`|Sheet inset top|64px|72px|drift|T-1037|`shots/archWritten-light-pair.png`|
|`archWritten`-58|`archWritten`|Sheet shadow|1px soft and 4px/12px layers|8px/24px shadow with edge|drift|T-1037|`shots/archWritten-light-pair.png`|
|`archWritten`-59|`archWritten`|Letterhead|Colored initials|No initials on native sheet|drift|T-1041|`shots/archWritten-light-pair.png`|
|`archWritten`-60|`archWritten`|Letterhead rule|Dashed separation|No rule|drift|T-1041|`shots/archWritten-light-pair.png`|
|`archWritten`-61|`archWritten`|Title typography|Serif on sheet|Sans input above sheet|drift|T-1041|`shots/archWritten-light-pair.png`|
|`archWritten`-62|`archWritten`|Danger glyph|None|Red warning tile|drift|T-1041|`shots/archWritten-light-pair.png`|
|`archWritten`-63|`archWritten`|Focus|Neutral footer|Cancel outlined|drift|T-1041|`shots/archWritten-light-pair.png`|
|`archWritten`-64|`archWritten`|Consequence|Inline explanation|Additional note block|drift|T-1041|`shots/archWritten-light-pair.png`|
|`archWritten`-65|`archWritten`|Template protection|Locked blocks behind prompt|No native protected section|not built yet|Deferred|`shots/archWritten-light-pair.png`|
|`archWritten`-66|`archWritten`|Footer action size|Archive 89×44|Archive document 166×44|drift|T-1041|`shots/archWritten-light-pair.png`|
|`archWritten`-67|`archWritten`|Footer action position|913, 490|738, 510|drift|T-1041|`shots/archWritten-light-pair.png`|
|`archWritten`-68|`archWritten`|Secondary action size|Cancel 69×44|Cancel 85×44|drift|T-1041|`shots/archWritten-light-pair.png`|
|`archWritten`-69|`archWritten`|Secondary horizontal padding|10px|18px|drift|T-1041|`shots/archWritten-light-pair.png`|
|`archWritten`-70|`archWritten`|Secondary fill light|Transparent|rgb(237, 240, 244)|drift|T-1041|`shots/archWritten-light-pair.png`|
|`archWritten`-71|`archWritten`|Secondary fill dark|Transparent|rgb(33, 38, 45)|drift|T-1041|`shots/archWritten-dark-pair.png`|
|`archWritten`-72|`archWritten`|Top-right Close|34×34 X at 959, 363|Absent|drift|T-1041|`shots/archWritten-light-pair.png`|
|`archWritten`-73|`archWritten`|Document name|Bold inline title|No title in prompt|drift|T-1041|`shots/archWritten-light-pair.png`|
|`archWritten`-74|`archWritten`|Editing restriction|Explained before confirmation|Absent|drift|T-1041|`shots/archWritten-light-pair.png`|
|`archWritten`-75|`archWritten`|Footer divider|Top rule|No rule|drift|T-1041|`shots/archWritten-light-pair.png`|
|`archWritten`-76|`archWritten`|Secondary action position|834, 490|643, 510|drift|T-1041|`shots/archWritten-light-pair.png`|
|`archWritten`-77|`archWritten`|Dialog title size|26px|22px|drift|T-1041|`shots/archWritten-light-pair.png`|
|`archWritten`-78|`archWritten`|Dialog title line height|37.7px|26.4px|drift|T-1041|`shots/archWritten-light-pair.png`|
|`ownHistory`-01|`ownHistory`|Main nav x|345|503|drift|T-1038|`shots/ownHistory-light-pair.png`|
|`ownHistory`-02|`ownHistory`|Main nav width|490|249|drift|T-1038|`shots/ownHistory-light-pair.png`|
|`ownHistory`-03|`ownHistory`|Main nav gap|2px|normal|drift|T-1038|`shots/ownHistory-light-pair.png`|
|`ownHistory`-04|`ownHistory`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Home, Wiki, Documents|drift|T-1038|`shots/ownHistory-light-pair.png`|
|`ownHistory`-05|`ownHistory`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|People, Meetings, Messages, Tasks, Ministries, Launch, Plant Intelligence|drift|T-1038|`shots/ownHistory-light-pair.png`|
|`ownHistory`-06|`ownHistory`|Middle rail y|325|267|drift|T-1038|`shots/ownHistory-light-pair.png`|
|`ownHistory`-07|`ownHistory`|Middle rail height|222|378|drift|T-1038|`shots/ownHistory-light-pair.png`|
|`ownHistory`-08|`ownHistory`|Utility group x|969|1044|drift|T-1038|`shots/ownHistory-light-pair.png`|
|`ownHistory`-09|`ownHistory`|Utility group width|228|178|drift|T-1038|`shots/ownHistory-light-pair.png`|
|`ownHistory`-10|`ownHistory`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/ownHistory-light-pair.png`|
|`ownHistory`-11|`ownHistory`|People nav x|445|31|drift|T-1038|`shots/ownHistory-light-pair.png`|
|`ownHistory`-12|`ownHistory`|People nav y|30|277|drift|T-1038|`shots/ownHistory-light-pair.png`|
|`ownHistory`-13|`ownHistory`|People nav width|73|46|drift|T-1038|`shots/ownHistory-light-pair.png`|
|`ownHistory`-14|`ownHistory`|People nav height|44|46|drift|T-1038|`shots/ownHistory-light-pair.png`|
|`ownHistory`-15|`ownHistory`|People nav size|15px|14px|drift|T-1038|`shots/ownHistory-light-pair.png`|
|`ownHistory`-16|`ownHistory`|People nav line height|21.75px|20.3px|drift|T-1038|`shots/ownHistory-light-pair.png`|
|`ownHistory`-17|`ownHistory`|People nav padding|0px 13px|0px|drift|T-1038|`shots/ownHistory-light-pair.png`|
|`ownHistory`-18|`ownHistory`|Meetings nav x|520|31|drift|T-1038|`shots/ownHistory-light-pair.png`|
|`ownHistory`-19|`ownHistory`|Meetings nav y|30|329|drift|T-1038|`shots/ownHistory-light-pair.png`|
|`ownHistory`-20|`ownHistory`|Meetings nav width|89|46|drift|T-1038|`shots/ownHistory-light-pair.png`|
|`ownHistory`-21|`ownHistory`|Meetings nav height|44|46|drift|T-1038|`shots/ownHistory-light-pair.png`|
|`ownHistory`-22|`ownHistory`|Meetings nav size|15px|14px|drift|T-1038|`shots/ownHistory-light-pair.png`|
|`ownHistory`-23|`ownHistory`|Meetings nav line height|21.75px|20.3px|drift|T-1038|`shots/ownHistory-light-pair.png`|
|`ownHistory`-24|`ownHistory`|Meetings nav padding|0px 13px|0px|drift|T-1038|`shots/ownHistory-light-pair.png`|
|`ownHistory`-25|`ownHistory`|Tasks nav x|611|31|drift|T-1038|`shots/ownHistory-light-pair.png`|
|`ownHistory`-26|`ownHistory`|Tasks nav y|30|433|drift|T-1038|`shots/ownHistory-light-pair.png`|
|`ownHistory`-27|`ownHistory`|Tasks nav width|64|46|drift|T-1038|`shots/ownHistory-light-pair.png`|
|`ownHistory`-28|`ownHistory`|Tasks nav height|44|46|drift|T-1038|`shots/ownHistory-light-pair.png`|
|`ownHistory`-29|`ownHistory`|Tasks nav size|15px|14px|drift|T-1038|`shots/ownHistory-light-pair.png`|
|`ownHistory`-30|`ownHistory`|Tasks nav line height|21.75px|20.3px|drift|T-1038|`shots/ownHistory-light-pair.png`|
|`ownHistory`-31|`ownHistory`|Tasks nav padding|0px 13px|0px|drift|T-1038|`shots/ownHistory-light-pair.png`|
|`ownHistory`-32|`ownHistory`|Ministries nav x|677|31|drift|T-1038|`shots/ownHistory-light-pair.png`|
|`ownHistory`-33|`ownHistory`|Ministries nav y|30|485|drift|T-1038|`shots/ownHistory-light-pair.png`|
|`ownHistory`-34|`ownHistory`|Ministries nav width|93|46|drift|T-1038|`shots/ownHistory-light-pair.png`|
|`ownHistory`-35|`ownHistory`|Ministries nav height|44|46|drift|T-1038|`shots/ownHistory-light-pair.png`|
|`ownHistory`-36|`ownHistory`|Ministries nav size|15px|14px|drift|T-1038|`shots/ownHistory-light-pair.png`|
|`ownHistory`-37|`ownHistory`|Ministries nav line height|21.75px|20.3px|drift|T-1038|`shots/ownHistory-light-pair.png`|
|`ownHistory`-38|`ownHistory`|Ministries nav padding|0px 13px|0px|drift|T-1038|`shots/ownHistory-light-pair.png`|
|`ownHistory`-39|`ownHistory`|Wiki nav x|772|580|drift|T-1038|`shots/ownHistory-light-pair.png`|
|`ownHistory`-40|`ownHistory`|Wiki nav line height|21.75px|18px|drift|T-1038|`shots/ownHistory-light-pair.png`|
|`ownHistory`-41|`ownHistory`|Notifications nav x|1027|1052|drift|T-1038|`shots/ownHistory-light-pair.png`|
|`ownHistory`-42|`ownHistory`|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/ownHistory-light-pair.png`|
|`ownHistory`-43|`ownHistory`|Launch nav y|387|537|drift|T-1038|`shots/ownHistory-light-pair.png`|
|`ownHistory`-44|`ownHistory`|Plant Intelligence nav y|335|589|drift|T-1038|`shots/ownHistory-light-pair.png`|
|`ownHistory`-45|`ownHistory`|Documents nav x|31|638|drift|T-1038|`shots/ownHistory-light-pair.png`|
|`ownHistory`-46|`ownHistory`|Documents nav y|491|30|drift|T-1038|`shots/ownHistory-light-pair.png`|
|`ownHistory`-47|`ownHistory`|Documents nav width|46|106|drift|T-1038|`shots/ownHistory-light-pair.png`|
|`ownHistory`-48|`ownHistory`|Documents nav height|46|44|drift|T-1038|`shots/ownHistory-light-pair.png`|
|`ownHistory`-49|`ownHistory`|Documents nav size|14px|15px|drift|T-1038|`shots/ownHistory-light-pair.png`|
|`ownHistory`-50|`ownHistory`|Documents nav line height|20.3px|18px|drift|T-1038|`shots/ownHistory-light-pair.png`|
|`ownHistory`-51|`ownHistory`|Documents nav padding|0px|0px 13px|drift|T-1038|`shots/ownHistory-light-pair.png`|
|`ownHistory`-52|`ownHistory`|Guide nav padding|1px 6px|0px|drift|T-1038|`shots/ownHistory-light-pair.png`|
|`ownHistory`-53|`ownHistory`|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/ownHistory-light-pair.png`|
|`ownHistory`-54|`ownHistory`|Page title width|591|1293|drift|T-1037|`shots/ownHistory-light-pair.png`|
|`ownHistory`-55|`ownHistory`|Page title weight|500|400|drift|T-1037|`shots/ownHistory-light-pair.png`|
|`ownHistory`-56|`ownHistory`|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/ownHistory-dark-pair.png`|
|`ownHistory`-57|`ownHistory`|Subtitle width|591|760|drift|T-1038|`shots/ownHistory-light-pair.png`|
|`ownHistory`-58|`ownHistory`|Downloads|One Export dropdown|Separate PDF and Word buttons|drift|T-1041|`shots/ownHistory-light-pair.png`|
|`ownHistory`-59|`ownHistory`|Preview switch|Menu item|Inline mode tabs|drift|T-1041|`shots/ownHistory-light-pair.png`|
|`ownHistory`-60|`ownHistory`|History switch|Menu item|Inline mode tabs|drift|T-1041|`shots/ownHistory-light-pair.png`|
|`ownHistory`-61|`ownHistory`|Container|Right-side history drawer|Full page mode|drift|T-1041|`shots/ownHistory-light-pair.png`|
|`ownHistory`-62|`ownHistory`|Version list|Right of preview|Left of preview|drift|T-1041|`shots/ownHistory-light-pair.png`|
|`ownHistory`-63|`ownHistory`|Change legend|Colored additions and removals|Current status only|drift|T-1041|`shots/ownHistory-light-pair.png`|
|`ownHistory`-64|`ownHistory`|Restore|Version-oriented action area|Download actions above paper|drift|T-1041|`shots/ownHistory-light-pair.png`|
|`ownHistory`-65|`ownHistory`|Version protection|Locked block in example version|No native protected section|not built yet|Deferred|`shots/ownHistory-light-pair.png`|
|use-01|use|Main nav x|345|322|drift|T-1038|`shots/use-light-pair.png`|
|use-02|use|Main nav width|490|587|drift|T-1038|`shots/use-light-pair.png`|
|use-03|use|Main nav gap|2px|normal|drift|T-1038|`shots/use-light-pair.png`|
|use-04|use|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/use-light-pair.png`|
|use-05|use|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/use-light-pair.png`|
|use-06|use|Middle rail y|325|345|drift|T-1038|`shots/use-light-pair.png`|
|use-07|use|Middle rail height|222|170|drift|T-1038|`shots/use-light-pair.png`|
|use-08|use|Utility group x|969|1019|drift|T-1038|`shots/use-light-pair.png`|
|use-09|use|Utility group width|228|178|drift|T-1038|`shots/use-light-pair.png`|
|use-10|use|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/use-light-pair.png`|
|use-11|use|Overview nav x|353|330|drift|T-1038|`shots/use-light-pair.png`|
|use-12|use|Overview nav line height|21.75px|18px|drift|T-1038|`shots/use-light-pair.png`|
|use-13|use|People nav x|445|422|drift|T-1038|`shots/use-light-pair.png`|
|use-14|use|People nav line height|21.75px|18px|drift|T-1038|`shots/use-light-pair.png`|
|use-15|use|Meetings nav x|520|497|drift|T-1038|`shots/use-light-pair.png`|
|use-16|use|Meetings nav line height|21.75px|18px|drift|T-1038|`shots/use-light-pair.png`|
|use-17|use|Tasks nav x|611|685|drift|T-1038|`shots/use-light-pair.png`|
|use-18|use|Tasks nav line height|21.75px|18px|drift|T-1038|`shots/use-light-pair.png`|
|use-19|use|Ministries nav x|677|750|drift|T-1038|`shots/use-light-pair.png`|
|use-20|use|Ministries nav line height|21.75px|18px|drift|T-1038|`shots/use-light-pair.png`|
|use-21|use|Wiki nav x|772|845|drift|T-1038|`shots/use-light-pair.png`|
|use-22|use|Wiki nav line height|21.75px|18px|drift|T-1038|`shots/use-light-pair.png`|
|use-23|use|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/use-light-pair.png`|
|use-24|use|Launch nav y|387|355|drift|T-1038|`shots/use-light-pair.png`|
|use-25|use|Plant Intelligence nav y|335|407|drift|T-1038|`shots/use-light-pair.png`|
|use-26|use|Documents nav y|491|459|drift|T-1038|`shots/use-light-pair.png`|
|use-27|use|Guide nav padding|1px 6px|0px|drift|T-1038|`shots/use-light-pair.png`|
|use-28|use|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/use-light-pair.png`|
|use-29|use|Page title width|591|1293|drift|T-1037|`shots/use-light-pair.png`|
|use-30|use|Page title weight|500|400|drift|T-1037|`shots/use-light-pair.png`|
|use-31|use|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/use-dark-pair.png`|
|use-32|use|Subtitle width|591|760|drift|T-1038|`shots/use-light-pair.png`|
|use-33|use|Page title|Written documents|Document title or New document|drift|T-1041|`shots/use-light-pair.png`|
|use-34|use|Subtitle|Letterhead explanation|Ownership label|drift|T-1041|`shots/use-light-pair.png`|
|use-35|use|List surface|340px left panel|Separate landing page|drift|T-1041|`shots/use-light-pair.png`|
|use-36|use|New command|Dark button above sidebar|On landing page|drift|T-1041|`shots/use-light-pair.png`|
|use-37|use|List search|Inline title search|No adjacent search|drift|T-1041|`shots/use-light-pair.png`|
|use-38|use|List filters|All, Official, Draft and Archived|No segmented list control|drift|T-1041|`shots/use-light-pair.png`|
|use-39|use|List groups|Stacked by status|No grouping in editor|drift|T-1041|`shots/use-light-pair.png`|
|use-40|use|List selection|Outlined row|Single open file|drift|T-1041|`shots/use-light-pair.png`|
|use-41|use|Neighbor titles|Other documents in sidebar|Absent beside editor, reuse documents.`listOwned`|wiring-only|T-1041|`shots/use-light-pair.png`|
|use-42|use|Status treatment|Dot and lifecycle label|Saved state or revision line|drift|T-1041|`shots/use-light-pair.png`|
|use-43|use|Title editing|On paper|Separate 44px input above tools|drift|T-1041|`shots/use-light-pair.png`|
|use-44|use|Toolbar alignment|Centered floating strip|Full-width strip aligned to sheet|drift|T-1041|`shots/use-light-pair.png`|
|use-45|use|Toolbar order|Paragraph first|Undo and redo first|drift|T-1041|`shots/use-light-pair.png`|
|use-46|use|Toolbar insert|Inline editing tools|Additional Insert command|drift|T-1041|`shots/use-light-pair.png`|
|use-47|use|Block actions|Inline document controls|Separate move and trash icons|drift|T-1041|`shots/use-light-pair.png`|
|use-48|use|Canvas|Inset `#E9ECF0` around sheet|Page frame behind paper|drift|T-1037|`shots/use-light-pair.png`|
|use-49|use|Sheet inset left|96px|88px|drift|T-1037|`shots/use-light-pair.png`|
|use-50|use|Sheet inset top|64px|72px|drift|T-1037|`shots/use-light-pair.png`|
|use-51|use|Sheet shadow|1px soft and 4px/12px layers|8px/24px shadow with edge|drift|T-1037|`shots/use-light-pair.png`|
|use-52|use|Letterhead|Colored initials|No initials on native sheet|drift|T-1041|`shots/use-light-pair.png`|
|use-53|use|Letterhead rule|Dashed separation|No rule|drift|T-1041|`shots/use-light-pair.png`|
|use-54|use|Title typography|Serif on sheet|Sans input above sheet|drift|T-1041|`shots/use-light-pair.png`|
|use-55|use|Template protection|Locked text blocks|Native written document has no protected template section contract|not built yet|Deferred|`shots/use-light-pair.png`|
|use-56|use|Official flag|Green indicator|Core values tag|drift|T-1041|`shots/use-light-pair.png`|
|use-57|use|Official specificity|Named template status|Core values only|drift|T-1041|`shots/use-light-pair.png`|
|`wikiGlobal`-01|`wikiGlobal`|Main nav x|345|297|drift|T-1038|`shots/wikiGlobal-light-pair.png`|
|`wikiGlobal`-02|`wikiGlobal`|Main nav width|490|587|drift|T-1038|`shots/wikiGlobal-light-pair.png`|
|`wikiGlobal`-03|`wikiGlobal`|Main nav gap|2px|normal|drift|T-1038|`shots/wikiGlobal-light-pair.png`|
|`wikiGlobal`-04|`wikiGlobal`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/wikiGlobal-light-pair.png`|
|`wikiGlobal`-05|`wikiGlobal`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/wikiGlobal-light-pair.png`|
|`wikiGlobal`-06|`wikiGlobal`|Middle rail y|325|345|drift|T-1038|`shots/wikiGlobal-light-pair.png`|
|`wikiGlobal`-07|`wikiGlobal`|Middle rail height|222|170|drift|T-1038|`shots/wikiGlobal-light-pair.png`|
|`wikiGlobal`-08|`wikiGlobal`|Overview nav x|353|305|drift|T-1038|`shots/wikiGlobal-light-pair.png`|
|`wikiGlobal`-09|`wikiGlobal`|Overview nav line height|21.75px|18px|drift|T-1038|`shots/wikiGlobal-light-pair.png`|
|`wikiGlobal`-10|`wikiGlobal`|People nav x|445|397|drift|T-1038|`shots/wikiGlobal-light-pair.png`|
|`wikiGlobal`-11|`wikiGlobal`|People nav line height|21.75px|18px|drift|T-1038|`shots/wikiGlobal-light-pair.png`|
|`wikiGlobal`-12|`wikiGlobal`|Meetings nav x|520|472|drift|T-1038|`shots/wikiGlobal-light-pair.png`|
|`wikiGlobal`-13|`wikiGlobal`|Meetings nav line height|21.75px|18px|drift|T-1038|`shots/wikiGlobal-light-pair.png`|
|`wikiGlobal`-14|`wikiGlobal`|Tasks nav x|611|660|drift|T-1038|`shots/wikiGlobal-light-pair.png`|
|`wikiGlobal`-15|`wikiGlobal`|Tasks nav line height|21.75px|18px|drift|T-1038|`shots/wikiGlobal-light-pair.png`|
|`wikiGlobal`-16|`wikiGlobal`|Ministries nav x|677|725|drift|T-1038|`shots/wikiGlobal-light-pair.png`|
|`wikiGlobal`-17|`wikiGlobal`|Ministries nav line height|21.75px|18px|drift|T-1038|`shots/wikiGlobal-light-pair.png`|
|`wikiGlobal`-18|`wikiGlobal`|Wiki nav x|772|820|drift|T-1038|`shots/wikiGlobal-light-pair.png`|
|`wikiGlobal`-19|`wikiGlobal`|Wiki nav line height|21.75px|18px|drift|T-1038|`shots/wikiGlobal-light-pair.png`|
|`wikiGlobal`-20|`wikiGlobal`|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/wikiGlobal-light-pair.png`|
|`wikiGlobal`-21|`wikiGlobal`|Launch nav y|387|355|drift|T-1038|`shots/wikiGlobal-light-pair.png`|
|`wikiGlobal`-22|`wikiGlobal`|Plant Intelligence nav y|335|407|drift|T-1038|`shots/wikiGlobal-light-pair.png`|
|`wikiGlobal`-23|`wikiGlobal`|Documents nav y|491|459|drift|T-1038|`shots/wikiGlobal-light-pair.png`|
|`wikiGlobal`-24|`wikiGlobal`|Guide nav padding|1px 6px|0px|drift|T-1038|`shots/wikiGlobal-light-pair.png`|
|`wikiGlobal`-25|`wikiGlobal`|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/wikiGlobal-light-pair.png`|
|`wikiGlobal`-26|`wikiGlobal`|Page title width|638|875|drift|T-1037|`shots/wikiGlobal-light-pair.png`|
|`wikiGlobal`-27|`wikiGlobal`|Page title height|55|42|drift|T-1037|`shots/wikiGlobal-light-pair.png`|
|`wikiGlobal`-28|`wikiGlobal`|Page title size|52px|40px|drift|T-1037|`shots/wikiGlobal-light-pair.png`|
|`wikiGlobal`-29|`wikiGlobal`|Page title weight|500|400|drift|T-1037|`shots/wikiGlobal-light-pair.png`|
|`wikiGlobal`-30|`wikiGlobal`|Page title line height|54.6px|42px|drift|T-1037|`shots/wikiGlobal-light-pair.png`|
|`wikiGlobal`-31|`wikiGlobal`|Page title tracking|-1.04px|-0.8px|drift|T-1037|`shots/wikiGlobal-light-pair.png`|
|`wikiGlobal`-32|`wikiGlobal`|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/wikiGlobal-dark-pair.png`|
|`wikiGlobal`-33|`wikiGlobal`|Subtitle y|201|188|drift|T-1038|`shots/wikiGlobal-light-pair.png`|
|`wikiGlobal`-34|`wikiGlobal`|Subtitle width|638|760|drift|T-1038|`shots/wikiGlobal-light-pair.png`|
|`wikiGlobal`-35|`wikiGlobal`|Breadcrumb|Phase number and meeting topic|Category and article name|drift|T-1041|`shots/wikiGlobal-light-pair.png`|
|`wikiGlobal`-36|`wikiGlobal`|Metadata|Reading time and release month|Reading percentage or read flag and source information|drift|T-1041|`shots/wikiGlobal-light-pair.png`|
|`wikiGlobal`-37|`wikiGlobal`|Search width|280px|232px|drift|T-1041|`shots/wikiGlobal-light-pair.png`|
|`wikiGlobal`-38|`wikiGlobal`|Print|No dedicated header icon|Third utility icon|drift|T-1041|`shots/wikiGlobal-light-pair.png`|
|`wikiGlobal`-39|`wikiGlobal`|Source badge|Peach organization example|Source-specific initials and color|drift|T-1041|`shots/wikiGlobal-light-pair.png`|
|`wikiGlobal`-40|`wikiGlobal`|Source bar|Edited version and preferred indicator|Publication or source status|drift|T-1041|`shots/wikiGlobal-light-pair.png`|
|`wikiGlobal`-41|`wikiGlobal`|Tree panel|250px card|Unboxed scrollable list|drift|T-1041|`shots/wikiGlobal-light-pair.png`|
|`wikiGlobal`-42|`wikiGlobal`|Tree hierarchy|Numbered expandable phase rows|Section label and flat article titles|drift|T-1041|`shots/wikiGlobal-light-pair.png`|
|`wikiGlobal`-43|`wikiGlobal`|Tree active row|White inset selection|Highlighted article text|drift|T-1041|`shots/wikiGlobal-light-pair.png`|
|`wikiGlobal`-44|`wikiGlobal`|Tree progress|Per phase line|Read marks on entries|drift|T-1041|`shots/wikiGlobal-light-pair.png`|
|`wikiGlobal`-45|`wikiGlobal`|Article side margins|Separate 20px gutters|Different allocation to contents and tree|drift|T-1041|`shots/wikiGlobal-light-pair.png`|
|`wikiGlobal`-46|`wikiGlobal`|Article border|1px translucent highlight|0px|drift|T-1037|`shots/wikiGlobal-light-pair.png`|
|`wikiGlobal`-47|`wikiGlobal`|Contents|Raised card with padding|Plain inset column|drift|T-1041|`shots/wikiGlobal-light-pair.png`|
|`wikiGlobal`-48|`wikiGlobal`|Contents progress|Green line at bottom|Read status above article|drift|T-1041|`shots/wikiGlobal-light-pair.png`|
|`wikiGlobal`-49|`wikiGlobal`|Continue reading|Bright green Resume panel|No right-hand panel|drift|T-1041|`shots/wikiGlobal-light-pair.png`|
|`wikiGlobal`-50|`wikiGlobal`|Reading percentage|On this page footer|Absent there, Article header uses `observedFraction`|drift|T-1041|`shots/wikiGlobal-light-pair.png`|
|`wikiGlobal`-51|`wikiGlobal`|Resume target|Next unfinished title|Absent in side column, Index links show reading state|drift|T-1041|`shots/wikiGlobal-light-pair.png`|
|`wikiGlobal`-52|`wikiGlobal`|Action links|Use it in Everyfield card|No companion action card|drift|T-1041|`shots/wikiGlobal-light-pair.png`|
|article-01|article|Main nav x|345|297|drift|T-1038|`shots/article-light-pair.png`|
|article-02|article|Main nav width|490|587|drift|T-1038|`shots/article-light-pair.png`|
|article-03|article|Main nav gap|2px|normal|drift|T-1038|`shots/article-light-pair.png`|
|article-04|article|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/article-light-pair.png`|
|article-05|article|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/article-light-pair.png`|
|article-06|article|Middle rail y|325|345|drift|T-1038|`shots/article-light-pair.png`|
|article-07|article|Middle rail height|222|170|drift|T-1038|`shots/article-light-pair.png`|
|article-08|article|Overview nav x|353|305|drift|T-1038|`shots/article-light-pair.png`|
|article-09|article|Overview nav line height|21.75px|18px|drift|T-1038|`shots/article-light-pair.png`|
|article-10|article|People nav x|445|397|drift|T-1038|`shots/article-light-pair.png`|
|article-11|article|People nav line height|21.75px|18px|drift|T-1038|`shots/article-light-pair.png`|
|article-12|article|Meetings nav x|520|472|drift|T-1038|`shots/article-light-pair.png`|
|article-13|article|Meetings nav line height|21.75px|18px|drift|T-1038|`shots/article-light-pair.png`|
|article-14|article|Tasks nav x|611|660|drift|T-1038|`shots/article-light-pair.png`|
|article-15|article|Tasks nav line height|21.75px|18px|drift|T-1038|`shots/article-light-pair.png`|
|article-16|article|Ministries nav x|677|725|drift|T-1038|`shots/article-light-pair.png`|
|article-17|article|Ministries nav line height|21.75px|18px|drift|T-1038|`shots/article-light-pair.png`|
|article-18|article|Wiki nav x|772|820|drift|T-1038|`shots/article-light-pair.png`|
|article-19|article|Wiki nav line height|21.75px|18px|drift|T-1038|`shots/article-light-pair.png`|
|article-20|article|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/article-light-pair.png`|
|article-21|article|Launch nav y|387|355|drift|T-1038|`shots/article-light-pair.png`|
|article-22|article|Plant Intelligence nav y|335|407|drift|T-1038|`shots/article-light-pair.png`|
|article-23|article|Documents nav y|491|459|drift|T-1038|`shots/article-light-pair.png`|
|article-24|article|Guide nav padding|1px 6px|0px|drift|T-1038|`shots/article-light-pair.png`|
|article-25|article|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/article-light-pair.png`|
|article-26|article|Page title width|638|875|drift|T-1037|`shots/article-light-pair.png`|
|article-27|article|Page title height|55|42|drift|T-1037|`shots/article-light-pair.png`|
|article-28|article|Page title size|52px|40px|drift|T-1037|`shots/article-light-pair.png`|
|article-29|article|Page title weight|500|400|drift|T-1037|`shots/article-light-pair.png`|
|article-30|article|Page title line height|54.6px|42px|drift|T-1037|`shots/article-light-pair.png`|
|article-31|article|Page title tracking|-1.04px|-0.8px|drift|T-1037|`shots/article-light-pair.png`|
|article-32|article|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/article-dark-pair.png`|
|article-33|article|Subtitle y|201|188|drift|T-1038|`shots/article-light-pair.png`|
|article-34|article|Subtitle width|638|760|drift|T-1038|`shots/article-light-pair.png`|
|article-35|article|Breadcrumb|Phase number and meeting topic|Category and article name|drift|T-1041|`shots/article-light-pair.png`|
|article-36|article|Metadata|Reading time and release month|Reading percentage or read flag and source information|drift|T-1041|`shots/article-light-pair.png`|
|article-37|article|Search width|280px|232px|drift|T-1041|`shots/article-light-pair.png`|
|article-38|article|Print|No dedicated header icon|Third utility icon|drift|T-1041|`shots/article-light-pair.png`|
|article-39|article|Source badge|Peach organization example|Source-specific initials and color|drift|T-1041|`shots/article-light-pair.png`|
|article-40|article|Source bar|Edited version and preferred indicator|Publication or source status|drift|T-1041|`shots/article-light-pair.png`|
|article-41|article|Tree panel|250px card|Unboxed scrollable list|drift|T-1041|`shots/article-light-pair.png`|
|article-42|article|Tree hierarchy|Numbered expandable phase rows|Section label and flat article titles|drift|T-1041|`shots/article-light-pair.png`|
|article-43|article|Tree active row|White inset selection|Highlighted article text|drift|T-1041|`shots/article-light-pair.png`|
|article-44|article|Tree progress|Per phase line|Read marks on entries|drift|T-1041|`shots/article-light-pair.png`|
|article-45|article|Article side margins|Separate 20px gutters|Different allocation to contents and tree|drift|T-1041|`shots/article-light-pair.png`|
|article-46|article|Article border|1px translucent highlight|0px|drift|T-1037|`shots/article-light-pair.png`|
|article-47|article|Contents|Raised card with padding|Plain inset column|drift|T-1041|`shots/article-light-pair.png`|
|article-48|article|Contents progress|Green line at bottom|Read status above article|drift|T-1041|`shots/article-light-pair.png`|
|article-49|article|Continue reading|Bright green Resume panel|No right-hand panel|drift|T-1041|`shots/article-light-pair.png`|
|article-50|article|Reading percentage|On this page footer|Absent there, Article header uses `observedFraction`|drift|T-1041|`shots/article-light-pair.png`|
|article-51|article|Resume target|Next unfinished title|Absent in side column, Index links show reading state|drift|T-1041|`shots/article-light-pair.png`|
|article-52|article|Action links|Use it in Everyfield card|No companion action card|drift|T-1041|`shots/article-light-pair.png`|
|read-01|read|Main nav x|345|297|drift|T-1038|`shots/read-light-pair.png`|
|read-02|read|Main nav width|490|587|drift|T-1038|`shots/read-light-pair.png`|
|read-03|read|Main nav gap|2px|normal|drift|T-1038|`shots/read-light-pair.png`|
|read-04|read|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/read-light-pair.png`|
|read-05|read|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/read-light-pair.png`|
|read-06|read|Middle rail y|325|345|drift|T-1038|`shots/read-light-pair.png`|
|read-07|read|Middle rail height|222|170|drift|T-1038|`shots/read-light-pair.png`|
|read-08|read|Overview nav x|353|305|drift|T-1038|`shots/read-light-pair.png`|
|read-09|read|Overview nav line height|21.75px|18px|drift|T-1038|`shots/read-light-pair.png`|
|read-10|read|People nav x|445|397|drift|T-1038|`shots/read-light-pair.png`|
|read-11|read|People nav line height|21.75px|18px|drift|T-1038|`shots/read-light-pair.png`|
|read-12|read|Meetings nav x|520|472|drift|T-1038|`shots/read-light-pair.png`|
|read-13|read|Meetings nav line height|21.75px|18px|drift|T-1038|`shots/read-light-pair.png`|
|read-14|read|Tasks nav x|611|660|drift|T-1038|`shots/read-light-pair.png`|
|read-15|read|Tasks nav line height|21.75px|18px|drift|T-1038|`shots/read-light-pair.png`|
|read-16|read|Ministries nav x|677|725|drift|T-1038|`shots/read-light-pair.png`|
|read-17|read|Ministries nav line height|21.75px|18px|drift|T-1038|`shots/read-light-pair.png`|
|read-18|read|Wiki nav x|772|820|drift|T-1038|`shots/read-light-pair.png`|
|read-19|read|Wiki nav line height|21.75px|18px|drift|T-1038|`shots/read-light-pair.png`|
|read-20|read|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/read-light-pair.png`|
|read-21|read|Launch nav y|387|355|drift|T-1038|`shots/read-light-pair.png`|
|read-22|read|Plant Intelligence nav y|335|407|drift|T-1038|`shots/read-light-pair.png`|
|read-23|read|Documents nav y|491|459|drift|T-1038|`shots/read-light-pair.png`|
|read-24|read|Guide nav padding|1px 6px|0px|drift|T-1038|`shots/read-light-pair.png`|
|read-25|read|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/read-light-pair.png`|
|read-26|read|Page title width|638|875|drift|T-1037|`shots/read-light-pair.png`|
|read-27|read|Page title height|55|42|drift|T-1037|`shots/read-light-pair.png`|
|read-28|read|Page title size|52px|40px|drift|T-1037|`shots/read-light-pair.png`|
|read-29|read|Page title weight|500|400|drift|T-1037|`shots/read-light-pair.png`|
|read-30|read|Page title line height|54.6px|42px|drift|T-1037|`shots/read-light-pair.png`|
|read-31|read|Page title tracking|-1.04px|-0.8px|drift|T-1037|`shots/read-light-pair.png`|
|read-32|read|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/read-dark-pair.png`|
|read-33|read|Subtitle y|201|188|drift|T-1038|`shots/read-light-pair.png`|
|read-34|read|Subtitle width|638|760|drift|T-1038|`shots/read-light-pair.png`|
|read-35|read|Subtitle height|22|26|drift|T-1038|`shots/read-light-pair.png`|
|read-36|read|Breadcrumb|Phase number and meeting topic|Category and article name|drift|T-1041|`shots/read-light-pair.png`|
|read-37|read|Metadata|Reading time and release month|Reading percentage or read flag and source information|drift|T-1041|`shots/read-light-pair.png`|
|read-38|read|Search width|280px|232px|drift|T-1041|`shots/read-light-pair.png`|
|read-39|read|Print|No dedicated header icon|Third utility icon|drift|T-1041|`shots/read-light-pair.png`|
|read-40|read|Source badge|Peach organization example|Source-specific initials and color|drift|T-1041|`shots/read-light-pair.png`|
|read-41|read|Source bar|Edited version and preferred indicator|Publication or source status|drift|T-1041|`shots/read-light-pair.png`|
|read-42|read|Tree panel|250px card|Unboxed scrollable list|drift|T-1041|`shots/read-light-pair.png`|
|read-43|read|Tree hierarchy|Numbered expandable phase rows|Section label and flat article titles|drift|T-1041|`shots/read-light-pair.png`|
|read-44|read|Tree active row|White inset selection|Highlighted article text|drift|T-1041|`shots/read-light-pair.png`|
|read-45|read|Tree progress|Per phase line|Read marks on entries|drift|T-1041|`shots/read-light-pair.png`|
|read-46|read|Article side margins|Separate 20px gutters|Different allocation to contents and tree|drift|T-1041|`shots/read-light-pair.png`|
|read-47|read|Article border|1px translucent highlight|0px|drift|T-1037|`shots/read-light-pair.png`|
|read-48|read|Contents|Raised card with padding|Plain inset column|drift|T-1041|`shots/read-light-pair.png`|
|read-49|read|Contents progress|Green line at bottom|Read status above article|drift|T-1041|`shots/read-light-pair.png`|
|read-50|read|Continue reading|Bright green Resume panel|No right-hand panel|drift|T-1041|`shots/read-light-pair.png`|
|read-51|read|Reading percentage|On this page footer|Absent there, Article header uses `observedFraction`|drift|T-1041|`shots/read-light-pair.png`|
|read-52|read|Resume target|Next unfinished title|Absent in side column, Index links show reading state|drift|T-1041|`shots/read-light-pair.png`|
|read-53|read|Action links|Use it in Everyfield card|No companion action card|drift|T-1041|`shots/read-light-pair.png`|
|`memberWiki`-01|`memberWiki`|Main nav x|345|353|drift|T-1038|`shots/memberWiki-light-pair.png`|
|`memberWiki`-02|`memberWiki`|Main nav gap|2px|normal|drift|T-1038|`shots/memberWiki-light-pair.png`|
|`memberWiki`-03|`memberWiki`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Documents|drift|T-1038|`shots/memberWiki-light-pair.png`|
|`memberWiki`-04|`memberWiki`|Middle rail y|325|364|drift|T-1038|`shots/memberWiki-light-pair.png`|
|`memberWiki`-05|`memberWiki`|Middle rail height|222|118|drift|T-1038|`shots/memberWiki-light-pair.png`|
|`memberWiki`-06|`memberWiki`|Utility group x|969|986|drift|T-1038|`shots/memberWiki-light-pair.png`|
|`memberWiki`-07|`memberWiki`|Overview nav x|353|361|drift|T-1038|`shots/memberWiki-light-pair.png`|
|`memberWiki`-08|`memberWiki`|Overview nav line height|21.75px|18px|drift|T-1038|`shots/memberWiki-light-pair.png`|
|`memberWiki`-09|`memberWiki`|People nav x|445|454|drift|T-1038|`shots/memberWiki-light-pair.png`|
|`memberWiki`-10|`memberWiki`|People nav line height|21.75px|18px|drift|T-1038|`shots/memberWiki-light-pair.png`|
|`memberWiki`-11|`memberWiki`|Meetings nav x|520|529|drift|T-1038|`shots/memberWiki-light-pair.png`|
|`memberWiki`-12|`memberWiki`|Meetings nav line height|21.75px|18px|drift|T-1038|`shots/memberWiki-light-pair.png`|
|`memberWiki`-13|`memberWiki`|Tasks nav x|611|620|drift|T-1038|`shots/memberWiki-light-pair.png`|
|`memberWiki`-14|`memberWiki`|Tasks nav line height|21.75px|18px|drift|T-1038|`shots/memberWiki-light-pair.png`|
|`memberWiki`-15|`memberWiki`|Ministries nav x|677|686|drift|T-1038|`shots/memberWiki-light-pair.png`|
|`memberWiki`-16|`memberWiki`|Ministries nav line height|21.75px|18px|drift|T-1038|`shots/memberWiki-light-pair.png`|
|`memberWiki`-17|`memberWiki`|Wiki nav x|772|781|drift|T-1038|`shots/memberWiki-light-pair.png`|
|`memberWiki`-18|`memberWiki`|Wiki nav line height|21.75px|18px|drift|T-1038|`shots/memberWiki-light-pair.png`|
|`memberWiki`-19|`memberWiki`|Notifications nav x|1027|1044|drift|T-1038|`shots/memberWiki-light-pair.png`|
|`memberWiki`-20|`memberWiki`|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/memberWiki-light-pair.png`|
|`memberWiki`-21|`memberWiki`|Launch nav y|387|374|drift|T-1038|`shots/memberWiki-light-pair.png`|
|`memberWiki`-22|`memberWiki`|Documents nav y|491|426|drift|T-1038|`shots/memberWiki-light-pair.png`|
|`memberWiki`-23|`memberWiki`|Guide nav padding|1px 6px|0px|drift|T-1038|`shots/memberWiki-light-pair.png`|
|`memberWiki`-24|`memberWiki`|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/memberWiki-light-pair.png`|
|`memberWiki`-25|`memberWiki`|Member notice|No banner|Blue access notice above heading|drift|T-1038|`shots/memberWiki-light-pair.png`|
|`memberWiki`-26|`memberWiki`|Page title y|138|201|drift|T-1037|`shots/memberWiki-light-pair.png`|
|`memberWiki`-27|`memberWiki`|Page title width|638|875|drift|T-1037|`shots/memberWiki-light-pair.png`|
|`memberWiki`-28|`memberWiki`|Page title height|55|42|drift|T-1037|`shots/memberWiki-light-pair.png`|
|`memberWiki`-29|`memberWiki`|Page title size|52px|40px|drift|T-1037|`shots/memberWiki-light-pair.png`|
|`memberWiki`-30|`memberWiki`|Page title weight|500|400|drift|T-1037|`shots/memberWiki-light-pair.png`|
|`memberWiki`-31|`memberWiki`|Page title line height|54.6px|42px|drift|T-1037|`shots/memberWiki-light-pair.png`|
|`memberWiki`-32|`memberWiki`|Page title tracking|-1.04px|-0.8px|drift|T-1037|`shots/memberWiki-light-pair.png`|
|`memberWiki`-33|`memberWiki`|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/memberWiki-dark-pair.png`|
|`memberWiki`-34|`memberWiki`|Subtitle y|201|251|drift|T-1038|`shots/memberWiki-light-pair.png`|
|`memberWiki`-35|`memberWiki`|Subtitle width|638|760|drift|T-1038|`shots/memberWiki-light-pair.png`|
|`memberWiki`-36|`memberWiki`|Subtitle height|22|26|drift|T-1038|`shots/memberWiki-light-pair.png`|
|`memberWiki`-37|`memberWiki`|Breadcrumb|Phase number and meeting topic|Category and article name|drift|T-1041|`shots/memberWiki-light-pair.png`|
|`memberWiki`-38|`memberWiki`|Metadata|Reading time and release month|Reading percentage or read flag and source information|drift|T-1041|`shots/memberWiki-light-pair.png`|
|`memberWiki`-39|`memberWiki`|Search width|280px|232px|drift|T-1041|`shots/memberWiki-light-pair.png`|
|`memberWiki`-40|`memberWiki`|Print|No dedicated header icon|Third utility icon|drift|T-1041|`shots/memberWiki-light-pair.png`|
|`memberWiki`-41|`memberWiki`|Source badge|Peach organization example|Source-specific initials and color|drift|T-1041|`shots/memberWiki-light-pair.png`|
|`memberWiki`-42|`memberWiki`|Source bar|Edited version and preferred indicator|Publication or source status|drift|T-1041|`shots/memberWiki-light-pair.png`|
|`memberWiki`-43|`memberWiki`|Tree panel|250px card|Unboxed scrollable list|drift|T-1041|`shots/memberWiki-light-pair.png`|
|`memberWiki`-44|`memberWiki`|Tree hierarchy|Numbered expandable phase rows|Section label and flat article titles|drift|T-1041|`shots/memberWiki-light-pair.png`|
|`memberWiki`-45|`memberWiki`|Tree active row|White inset selection|Highlighted article text|drift|T-1041|`shots/memberWiki-light-pair.png`|
|`memberWiki`-46|`memberWiki`|Tree progress|Per phase line|Read marks on entries|drift|T-1041|`shots/memberWiki-light-pair.png`|
|`memberWiki`-47|`memberWiki`|Article side margins|Separate 20px gutters|Different allocation to contents and tree|drift|T-1041|`shots/memberWiki-light-pair.png`|
|`memberWiki`-48|`memberWiki`|Article border|1px translucent highlight|0px|drift|T-1037|`shots/memberWiki-light-pair.png`|
|`memberWiki`-49|`memberWiki`|Contents|Raised card with padding|Plain inset column|drift|T-1041|`shots/memberWiki-light-pair.png`|
|`memberWiki`-50|`memberWiki`|Contents progress|Green line at bottom|Read status above article|drift|T-1041|`shots/memberWiki-light-pair.png`|
|`memberWiki`-51|`memberWiki`|Continue reading|Bright green Resume panel|No right-hand panel|drift|T-1041|`shots/memberWiki-light-pair.png`|
|`memberWiki`-52|`memberWiki`|Reading percentage|On this page footer|Absent there, Article header uses `observedFraction`|drift|T-1041|`shots/memberWiki-light-pair.png`|
|`memberWiki`-53|`memberWiki`|Resume target|Next unfinished title|Absent in side column, Index links show reading state|drift|T-1041|`shots/memberWiki-light-pair.png`|
|`memberWiki`-54|`memberWiki`|Action links|Use it in Everyfield card|No companion action card|drift|T-1041|`shots/memberWiki-light-pair.png`|
|`memberArticle`-01|`memberArticle`|Main nav x|345|353|drift|T-1038|`shots/memberArticle-light-pair.png`|
|`memberArticle`-02|`memberArticle`|Main nav gap|2px|normal|drift|T-1038|`shots/memberArticle-light-pair.png`|
|`memberArticle`-03|`memberArticle`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Documents|drift|T-1038|`shots/memberArticle-light-pair.png`|
|`memberArticle`-04|`memberArticle`|Middle rail y|325|364|drift|T-1038|`shots/memberArticle-light-pair.png`|
|`memberArticle`-05|`memberArticle`|Middle rail height|222|118|drift|T-1038|`shots/memberArticle-light-pair.png`|
|`memberArticle`-06|`memberArticle`|Utility group x|969|986|drift|T-1038|`shots/memberArticle-light-pair.png`|
|`memberArticle`-07|`memberArticle`|Overview nav x|353|361|drift|T-1038|`shots/memberArticle-light-pair.png`|
|`memberArticle`-08|`memberArticle`|Overview nav line height|21.75px|18px|drift|T-1038|`shots/memberArticle-light-pair.png`|
|`memberArticle`-09|`memberArticle`|People nav x|445|454|drift|T-1038|`shots/memberArticle-light-pair.png`|
|`memberArticle`-10|`memberArticle`|People nav line height|21.75px|18px|drift|T-1038|`shots/memberArticle-light-pair.png`|
|`memberArticle`-11|`memberArticle`|Meetings nav x|520|529|drift|T-1038|`shots/memberArticle-light-pair.png`|
|`memberArticle`-12|`memberArticle`|Meetings nav line height|21.75px|18px|drift|T-1038|`shots/memberArticle-light-pair.png`|
|`memberArticle`-13|`memberArticle`|Tasks nav x|611|620|drift|T-1038|`shots/memberArticle-light-pair.png`|
|`memberArticle`-14|`memberArticle`|Tasks nav line height|21.75px|18px|drift|T-1038|`shots/memberArticle-light-pair.png`|
|`memberArticle`-15|`memberArticle`|Ministries nav x|677|686|drift|T-1038|`shots/memberArticle-light-pair.png`|
|`memberArticle`-16|`memberArticle`|Ministries nav line height|21.75px|18px|drift|T-1038|`shots/memberArticle-light-pair.png`|
|`memberArticle`-17|`memberArticle`|Wiki nav x|772|781|drift|T-1038|`shots/memberArticle-light-pair.png`|
|`memberArticle`-18|`memberArticle`|Wiki nav line height|21.75px|18px|drift|T-1038|`shots/memberArticle-light-pair.png`|
|`memberArticle`-19|`memberArticle`|Notifications nav x|1027|1044|drift|T-1038|`shots/memberArticle-light-pair.png`|
|`memberArticle`-20|`memberArticle`|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/memberArticle-light-pair.png`|
|`memberArticle`-21|`memberArticle`|Launch nav y|387|374|drift|T-1038|`shots/memberArticle-light-pair.png`|
|`memberArticle`-22|`memberArticle`|Documents nav y|491|426|drift|T-1038|`shots/memberArticle-light-pair.png`|
|`memberArticle`-23|`memberArticle`|Guide nav padding|1px 6px|0px|drift|T-1038|`shots/memberArticle-light-pair.png`|
|`memberArticle`-24|`memberArticle`|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/memberArticle-light-pair.png`|
|`memberArticle`-25|`memberArticle`|Member notice|No banner|Blue access notice above heading|drift|T-1038|`shots/memberArticle-light-pair.png`|
|`memberArticle`-26|`memberArticle`|Page title y|138|201|drift|T-1037|`shots/memberArticle-light-pair.png`|
|`memberArticle`-27|`memberArticle`|Page title width|638|875|drift|T-1037|`shots/memberArticle-light-pair.png`|
|`memberArticle`-28|`memberArticle`|Page title height|55|42|drift|T-1037|`shots/memberArticle-light-pair.png`|
|`memberArticle`-29|`memberArticle`|Page title size|52px|40px|drift|T-1037|`shots/memberArticle-light-pair.png`|
|`memberArticle`-30|`memberArticle`|Page title weight|500|400|drift|T-1037|`shots/memberArticle-light-pair.png`|
|`memberArticle`-31|`memberArticle`|Page title line height|54.6px|42px|drift|T-1037|`shots/memberArticle-light-pair.png`|
|`memberArticle`-32|`memberArticle`|Page title tracking|-1.04px|-0.8px|drift|T-1037|`shots/memberArticle-light-pair.png`|
|`memberArticle`-33|`memberArticle`|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/memberArticle-dark-pair.png`|
|`memberArticle`-34|`memberArticle`|Subtitle y|201|251|drift|T-1038|`shots/memberArticle-light-pair.png`|
|`memberArticle`-35|`memberArticle`|Subtitle width|638|760|drift|T-1038|`shots/memberArticle-light-pair.png`|
|`memberArticle`-36|`memberArticle`|Breadcrumb|Phase number and meeting topic|Category and article name|drift|T-1041|`shots/memberArticle-light-pair.png`|
|`memberArticle`-37|`memberArticle`|Metadata|Reading time and release month|Reading percentage or read flag and source information|drift|T-1041|`shots/memberArticle-light-pair.png`|
|`memberArticle`-38|`memberArticle`|Search width|280px|232px|drift|T-1041|`shots/memberArticle-light-pair.png`|
|`memberArticle`-39|`memberArticle`|Print|No dedicated header icon|Third utility icon|drift|T-1041|`shots/memberArticle-light-pair.png`|
|`memberArticle`-40|`memberArticle`|Source badge|Peach organization example|Source-specific initials and color|drift|T-1041|`shots/memberArticle-light-pair.png`|
|`memberArticle`-41|`memberArticle`|Source bar|Edited version and preferred indicator|Publication or source status|drift|T-1041|`shots/memberArticle-light-pair.png`|
|`memberArticle`-42|`memberArticle`|Tree panel|250px card|Unboxed scrollable list|drift|T-1041|`shots/memberArticle-light-pair.png`|
|`memberArticle`-43|`memberArticle`|Tree hierarchy|Numbered expandable phase rows|Section label and flat article titles|drift|T-1041|`shots/memberArticle-light-pair.png`|
|`memberArticle`-44|`memberArticle`|Tree active row|White inset selection|Highlighted article text|drift|T-1041|`shots/memberArticle-light-pair.png`|
|`memberArticle`-45|`memberArticle`|Tree progress|Per phase line|Read marks on entries|drift|T-1041|`shots/memberArticle-light-pair.png`|
|`memberArticle`-46|`memberArticle`|Article side margins|Separate 20px gutters|Different allocation to contents and tree|drift|T-1041|`shots/memberArticle-light-pair.png`|
|`memberArticle`-47|`memberArticle`|Article border|1px translucent highlight|0px|drift|T-1037|`shots/memberArticle-light-pair.png`|
|`memberArticle`-48|`memberArticle`|Contents|Raised card with padding|Plain inset column|drift|T-1041|`shots/memberArticle-light-pair.png`|
|`memberArticle`-49|`memberArticle`|Contents progress|Green line at bottom|Read status above article|drift|T-1041|`shots/memberArticle-light-pair.png`|
|`memberArticle`-50|`memberArticle`|Continue reading|Bright green Resume panel|No right-hand panel|drift|T-1041|`shots/memberArticle-light-pair.png`|
|`memberArticle`-51|`memberArticle`|Reading percentage|On this page footer|Absent there, Article header uses `observedFraction`|drift|T-1041|`shots/memberArticle-light-pair.png`|
|`memberArticle`-52|`memberArticle`|Resume target|Next unfinished title|Absent in side column, Index links show reading state|drift|T-1041|`shots/memberArticle-light-pair.png`|
|`memberArticle`-53|`memberArticle`|Action links|Use it in Everyfield card|No companion action card|drift|T-1041|`shots/memberArticle-light-pair.png`|
|editor-01|editor|Main nav x|345|407|drift|T-1038|`shots/editor-light-pair.png`|
|editor-02|editor|Main nav width|490|353|drift|T-1038|`shots/editor-light-pair.png`|
|editor-03|editor|Main nav gap|2px|normal|drift|T-1038|`shots/editor-light-pair.png`|
|editor-04|editor|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/editor-light-pair.png`|
|editor-05|editor|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/editor-light-pair.png`|
|editor-06|editor|Middle rail y|325|364|drift|T-1038|`shots/editor-light-pair.png`|
|editor-07|editor|Middle rail height|222|170|drift|T-1038|`shots/editor-light-pair.png`|
|editor-08|editor|Utility rail y|690|742|drift|T-1038|`shots/editor-light-pair.png`|
|editor-09|editor|Utility rail height|170|118|drift|T-1038|`shots/editor-light-pair.png`|
|editor-10|editor|Notifications nav x|1027|31|drift|T-1038|`shots/editor-light-pair.png`|
|editor-11|editor|Notifications nav y|30|478|drift|T-1038|`shots/editor-light-pair.png`|
|editor-12|editor|Notifications nav width|44|46|drift|T-1038|`shots/editor-light-pair.png`|
|editor-13|editor|Notifications nav height|44|46|drift|T-1038|`shots/editor-light-pair.png`|
|editor-14|editor|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/editor-light-pair.png`|
|editor-15|editor|Send feedback nav y|700|752|drift|T-1038|`shots/editor-light-pair.png`|
|editor-16|editor|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/editor-light-pair.png`|
|editor-17|editor|Page title width|638|753|drift|T-1037|`shots/editor-light-pair.png`|
|editor-18|editor|Page title height|55|42|drift|T-1037|`shots/editor-light-pair.png`|
|editor-19|editor|Page title size|52px|40px|drift|T-1037|`shots/editor-light-pair.png`|
|editor-20|editor|Page title weight|500|400|drift|T-1037|`shots/editor-light-pair.png`|
|editor-21|editor|Page title line height|54.6px|42px|drift|T-1037|`shots/editor-light-pair.png`|
|editor-22|editor|Page title tracking|-1.04px|-0.8px|drift|T-1037|`shots/editor-light-pair.png`|
|editor-23|editor|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/editor-dark-pair.png`|
|editor-24|editor|Subtitle y|201|188|drift|T-1038|`shots/editor-light-pair.png`|
|editor-25|editor|Subtitle width|638|753|drift|T-1038|`shots/editor-light-pair.png`|
|editor-26|editor|Breadcrumb|Phase number and meeting topic|Category and article name|drift|T-1041|`shots/editor-light-pair.png`|
|editor-27|editor|Metadata|Reading time and release month|Reading percentage or read flag and source information|drift|T-1041|`shots/editor-light-pair.png`|
|editor-28|editor|Search width|280px|232px|drift|T-1041|`shots/editor-light-pair.png`|
|editor-29|editor|Print|No dedicated header icon|Third utility icon|drift|T-1041|`shots/editor-light-pair.png`|
|editor-30|editor|Source badge|Peach organization example|Source-specific initials and color|drift|T-1041|`shots/editor-light-pair.png`|
|editor-31|editor|Source bar|Edited version and preferred indicator|Publication or source status|drift|T-1041|`shots/editor-light-pair.png`|
|editor-32|editor|Tree panel|250px card|Unboxed scrollable list|drift|T-1041|`shots/editor-light-pair.png`|
|editor-33|editor|Tree hierarchy|Numbered expandable phase rows|Section label and flat article titles|drift|T-1041|`shots/editor-light-pair.png`|
|editor-34|editor|Tree active row|White inset selection|Highlighted article text|drift|T-1041|`shots/editor-light-pair.png`|
|editor-35|editor|Tree progress|Per phase line|Read marks on entries|drift|T-1041|`shots/editor-light-pair.png`|
|editor-36|editor|Article side margins|Separate 20px gutters|Different allocation to contents and tree|drift|T-1041|`shots/editor-light-pair.png`|
|editor-37|editor|Article border|1px translucent highlight|0px|drift|T-1037|`shots/editor-light-pair.png`|
|editor-38|editor|Contents|Raised card with padding|Plain inset column|drift|T-1041|`shots/editor-light-pair.png`|
|editor-39|editor|Contents progress|Green line at bottom|Read status above article|drift|T-1041|`shots/editor-light-pair.png`|
|editor-40|editor|Continue reading|Bright green Resume panel|No right-hand panel|drift|T-1041|`shots/editor-light-pair.png`|
|editor-41|editor|Reading percentage|On this page footer|Absent there, Article header uses `observedFraction`|drift|T-1041|`shots/editor-light-pair.png`|
|editor-42|editor|Resume target|Next unfinished title|Absent in side column, Index links show reading state|drift|T-1041|`shots/editor-light-pair.png`|
|editor-43|editor|Action links|Use it in Everyfield card|No companion action card|drift|T-1041|`shots/editor-light-pair.png`|
|editor-44|editor|Edit placement|Source bar|Page header|drift|T-1041|`shots/editor-light-pair.png`|
|editor-45|editor|Hide placement|Visible beside Edit|Inside source editor for eligible revisions|drift|T-1041|`shots/editor-light-pair.png`|
|edited-01|edited|Main nav x|345|407|drift|T-1038|`shots/edited-light-pair.png`|
|edited-02|edited|Main nav width|490|353|drift|T-1038|`shots/edited-light-pair.png`|
|edited-03|edited|Main nav gap|2px|normal|drift|T-1038|`shots/edited-light-pair.png`|
|edited-04|edited|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/edited-light-pair.png`|
|edited-05|edited|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/edited-light-pair.png`|
|edited-06|edited|Middle rail y|325|364|drift|T-1038|`shots/edited-light-pair.png`|
|edited-07|edited|Middle rail height|222|170|drift|T-1038|`shots/edited-light-pair.png`|
|edited-08|edited|Utility rail y|690|742|drift|T-1038|`shots/edited-light-pair.png`|
|edited-09|edited|Utility rail height|170|118|drift|T-1038|`shots/edited-light-pair.png`|
|edited-10|edited|Notifications nav x|1027|31|drift|T-1038|`shots/edited-light-pair.png`|
|edited-11|edited|Notifications nav y|30|478|drift|T-1038|`shots/edited-light-pair.png`|
|edited-12|edited|Notifications nav width|44|46|drift|T-1038|`shots/edited-light-pair.png`|
|edited-13|edited|Notifications nav height|44|46|drift|T-1038|`shots/edited-light-pair.png`|
|edited-14|edited|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/edited-light-pair.png`|
|edited-15|edited|Send feedback nav y|700|752|drift|T-1038|`shots/edited-light-pair.png`|
|edited-16|edited|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/edited-light-pair.png`|
|edited-17|edited|Page title width|638|753|drift|T-1037|`shots/edited-light-pair.png`|
|edited-18|edited|Page title height|55|42|drift|T-1037|`shots/edited-light-pair.png`|
|edited-19|edited|Page title size|52px|40px|drift|T-1037|`shots/edited-light-pair.png`|
|edited-20|edited|Page title weight|500|400|drift|T-1037|`shots/edited-light-pair.png`|
|edited-21|edited|Page title line height|54.6px|42px|drift|T-1037|`shots/edited-light-pair.png`|
|edited-22|edited|Page title tracking|-1.04px|-0.8px|drift|T-1037|`shots/edited-light-pair.png`|
|edited-23|edited|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/edited-dark-pair.png`|
|edited-24|edited|Subtitle y|201|188|drift|T-1038|`shots/edited-light-pair.png`|
|edited-25|edited|Subtitle width|638|753|drift|T-1038|`shots/edited-light-pair.png`|
|edited-26|edited|Breadcrumb|Phase number and meeting topic|Category and article name|drift|T-1041|`shots/edited-light-pair.png`|
|edited-27|edited|Metadata|Reading time and release month|Reading percentage or read flag and source information|drift|T-1041|`shots/edited-light-pair.png`|
|edited-28|edited|Search width|280px|232px|drift|T-1041|`shots/edited-light-pair.png`|
|edited-29|edited|Print|No dedicated header icon|Third utility icon|drift|T-1041|`shots/edited-light-pair.png`|
|edited-30|edited|Source badge|Peach organization example|Source-specific initials and color|drift|T-1041|`shots/edited-light-pair.png`|
|edited-31|edited|Source bar|Edited version and preferred indicator|Publication or source status|drift|T-1041|`shots/edited-light-pair.png`|
|edited-32|edited|Tree panel|250px card|Unboxed scrollable list|drift|T-1041|`shots/edited-light-pair.png`|
|edited-33|edited|Tree hierarchy|Numbered expandable phase rows|Section label and flat article titles|drift|T-1041|`shots/edited-light-pair.png`|
|edited-34|edited|Tree active row|White inset selection|Highlighted article text|drift|T-1041|`shots/edited-light-pair.png`|
|edited-35|edited|Tree progress|Per phase line|Read marks on entries|drift|T-1041|`shots/edited-light-pair.png`|
|edited-36|edited|Article side margins|Separate 20px gutters|Different allocation to contents and tree|drift|T-1041|`shots/edited-light-pair.png`|
|edited-37|edited|Article border|1px translucent highlight|0px|drift|T-1037|`shots/edited-light-pair.png`|
|edited-38|edited|Contents|Raised card with padding|Plain inset column|drift|T-1041|`shots/edited-light-pair.png`|
|edited-39|edited|Contents progress|Green line at bottom|Read status above article|drift|T-1041|`shots/edited-light-pair.png`|
|edited-40|edited|Continue reading|Bright green Resume panel|No right-hand panel|drift|T-1041|`shots/edited-light-pair.png`|
|edited-41|edited|Reading percentage|On this page footer|Absent there, Article header uses `observedFraction`|drift|T-1041|`shots/edited-light-pair.png`|
|edited-42|edited|Resume target|Next unfinished title|Absent in side column, Index links show reading state|drift|T-1041|`shots/edited-light-pair.png`|
|edited-43|edited|Action links|Use it in Everyfield card|No companion action card|drift|T-1041|`shots/edited-light-pair.png`|
|edited-44|edited|Edit placement|Source bar|Page header|drift|T-1041|`shots/edited-light-pair.png`|
|edited-45|edited|Hide placement|Visible beside Edit|Inside source editor for eligible revisions|drift|T-1041|`shots/edited-light-pair.png`|
|`orgWiki`-01|`orgWiki`|Main nav x|345|414|drift|T-1038|`shots/orgWiki-light-pair.png`|
|`orgWiki`-02|`orgWiki`|Main nav width|490|353|drift|T-1038|`shots/orgWiki-light-pair.png`|
|`orgWiki`-03|`orgWiki`|Main nav gap|2px|normal|drift|T-1038|`shots/orgWiki-light-pair.png`|
|`orgWiki`-04|`orgWiki`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/orgWiki-light-pair.png`|
|`orgWiki`-05|`orgWiki`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/orgWiki-light-pair.png`|
|`orgWiki`-06|`orgWiki`|Middle rail y|325|364|drift|T-1038|`shots/orgWiki-light-pair.png`|
|`orgWiki`-07|`orgWiki`|Middle rail height|222|170|drift|T-1038|`shots/orgWiki-light-pair.png`|
|`orgWiki`-08|`orgWiki`|Utility rail y|690|742|drift|T-1038|`shots/orgWiki-light-pair.png`|
|`orgWiki`-09|`orgWiki`|Utility rail height|170|118|drift|T-1038|`shots/orgWiki-light-pair.png`|
|`orgWiki`-10|`orgWiki`|Utility group x|969|970|drift|T-1038|`shots/orgWiki-light-pair.png`|
|`orgWiki`-11|`orgWiki`|Notifications nav x|1027|1028|drift|T-1038|`shots/orgWiki-light-pair.png`|
|`orgWiki`-12|`orgWiki`|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/orgWiki-light-pair.png`|
|`orgWiki`-13|`orgWiki`|Send feedback nav y|700|752|drift|T-1038|`shots/orgWiki-light-pair.png`|
|`orgWiki`-14|`orgWiki`|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/orgWiki-light-pair.png`|
|`orgWiki`-15|`orgWiki`|Page title width|638|753|drift|T-1037|`shots/orgWiki-light-pair.png`|
|`orgWiki`-16|`orgWiki`|Page title height|55|42|drift|T-1037|`shots/orgWiki-light-pair.png`|
|`orgWiki`-17|`orgWiki`|Page title size|52px|40px|drift|T-1037|`shots/orgWiki-light-pair.png`|
|`orgWiki`-18|`orgWiki`|Page title weight|500|400|drift|T-1037|`shots/orgWiki-light-pair.png`|
|`orgWiki`-19|`orgWiki`|Page title line height|54.6px|42px|drift|T-1037|`shots/orgWiki-light-pair.png`|
|`orgWiki`-20|`orgWiki`|Page title tracking|-1.04px|-0.8px|drift|T-1037|`shots/orgWiki-light-pair.png`|
|`orgWiki`-21|`orgWiki`|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/orgWiki-dark-pair.png`|
|`orgWiki`-22|`orgWiki`|Subtitle y|201|188|drift|T-1038|`shots/orgWiki-light-pair.png`|
|`orgWiki`-23|`orgWiki`|Subtitle width|638|753|drift|T-1038|`shots/orgWiki-light-pair.png`|
|`orgWiki`-24|`orgWiki`|Subtitle height|22|26|drift|T-1038|`shots/orgWiki-light-pair.png`|
|`orgWiki`-25|`orgWiki`|Breadcrumb|Phase number and meeting topic|Category and article name|drift|T-1041|`shots/orgWiki-light-pair.png`|
|`orgWiki`-26|`orgWiki`|Metadata|Reading time and release month|Reading percentage or read flag and source information|drift|T-1041|`shots/orgWiki-light-pair.png`|
|`orgWiki`-27|`orgWiki`|Search width|280px|232px|drift|T-1041|`shots/orgWiki-light-pair.png`|
|`orgWiki`-28|`orgWiki`|Print|No dedicated header icon|Third utility icon|drift|T-1041|`shots/orgWiki-light-pair.png`|
|`orgWiki`-29|`orgWiki`|Source badge|Peach organization example|Source-specific initials and color|drift|T-1041|`shots/orgWiki-light-pair.png`|
|`orgWiki`-30|`orgWiki`|Source bar|Edited version and preferred indicator|Publication or source status|drift|T-1041|`shots/orgWiki-light-pair.png`|
|`orgWiki`-31|`orgWiki`|Tree panel|250px card|Unboxed scrollable list|drift|T-1041|`shots/orgWiki-light-pair.png`|
|`orgWiki`-32|`orgWiki`|Tree hierarchy|Numbered expandable phase rows|Section label and flat article titles|drift|T-1041|`shots/orgWiki-light-pair.png`|
|`orgWiki`-33|`orgWiki`|Tree active row|White inset selection|Highlighted article text|drift|T-1041|`shots/orgWiki-light-pair.png`|
|`orgWiki`-34|`orgWiki`|Tree progress|Per phase line|Read marks on entries|drift|T-1041|`shots/orgWiki-light-pair.png`|
|`orgWiki`-35|`orgWiki`|Article side margins|Separate 20px gutters|Different allocation to contents and tree|drift|T-1041|`shots/orgWiki-light-pair.png`|
|`orgWiki`-36|`orgWiki`|Article border|1px translucent highlight|0px|drift|T-1037|`shots/orgWiki-light-pair.png`|
|`orgWiki`-37|`orgWiki`|Contents|Raised card with padding|Plain inset column|drift|T-1041|`shots/orgWiki-light-pair.png`|
|`orgWiki`-38|`orgWiki`|Contents progress|Green line at bottom|Read status above article|drift|T-1041|`shots/orgWiki-light-pair.png`|
|`orgWiki`-39|`orgWiki`|Continue reading|Bright green Resume panel|No right-hand panel|drift|T-1041|`shots/orgWiki-light-pair.png`|
|`orgWiki`-40|`orgWiki`|Reading percentage|On this page footer|Absent there, Article header uses `observedFraction`|drift|T-1041|`shots/orgWiki-light-pair.png`|
|`orgWiki`-41|`orgWiki`|Resume target|Next unfinished title|Absent in side column, Index links show reading state|drift|T-1041|`shots/orgWiki-light-pair.png`|
|`orgWiki`-42|`orgWiki`|Action links|Use it in Everyfield card|No companion action card|drift|T-1041|`shots/orgWiki-light-pair.png`|
|`orgWiki`-43|`orgWiki`|Edit placement|Source bar|Page header|drift|T-1041|`shots/orgWiki-light-pair.png`|
|`orgWiki`-44|`orgWiki`|Hide placement|Visible beside Edit|Inside source editor for eligible revisions|drift|T-1041|`shots/orgWiki-light-pair.png`|
|source-01|source|Main nav x|345|297|drift|T-1038|`shots/source-light-pair.png`|
|source-02|source|Main nav width|490|587|drift|T-1038|`shots/source-light-pair.png`|
|source-03|source|Main nav gap|2px|normal|drift|T-1038|`shots/source-light-pair.png`|
|source-04|source|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/source-light-pair.png`|
|source-05|source|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/source-light-pair.png`|
|source-06|source|Middle rail y|325|345|drift|T-1038|`shots/source-light-pair.png`|
|source-07|source|Middle rail height|222|170|drift|T-1038|`shots/source-light-pair.png`|
|source-08|source|Overview nav x|353|305|drift|T-1038|`shots/source-light-pair.png`|
|source-09|source|Overview nav line height|21.75px|18px|drift|T-1038|`shots/source-light-pair.png`|
|source-10|source|People nav x|445|397|drift|T-1038|`shots/source-light-pair.png`|
|source-11|source|People nav line height|21.75px|18px|drift|T-1038|`shots/source-light-pair.png`|
|source-12|source|Meetings nav x|520|472|drift|T-1038|`shots/source-light-pair.png`|
|source-13|source|Meetings nav line height|21.75px|18px|drift|T-1038|`shots/source-light-pair.png`|
|source-14|source|Tasks nav x|611|660|drift|T-1038|`shots/source-light-pair.png`|
|source-15|source|Tasks nav line height|21.75px|18px|drift|T-1038|`shots/source-light-pair.png`|
|source-16|source|Ministries nav x|677|725|drift|T-1038|`shots/source-light-pair.png`|
|source-17|source|Ministries nav line height|21.75px|18px|drift|T-1038|`shots/source-light-pair.png`|
|source-18|source|Wiki nav x|772|820|drift|T-1038|`shots/source-light-pair.png`|
|source-19|source|Wiki nav line height|21.75px|18px|drift|T-1038|`shots/source-light-pair.png`|
|source-20|source|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/source-light-pair.png`|
|source-21|source|Launch nav y|387|355|drift|T-1038|`shots/source-light-pair.png`|
|source-22|source|Plant Intelligence nav y|335|407|drift|T-1038|`shots/source-light-pair.png`|
|source-23|source|Documents nav y|491|459|drift|T-1038|`shots/source-light-pair.png`|
|source-24|source|Guide nav padding|1px 6px|0px|drift|T-1038|`shots/source-light-pair.png`|
|source-25|source|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/source-light-pair.png`|
|source-26|source|Page title width|638|875|drift|T-1037|`shots/source-light-pair.png`|
|source-27|source|Page title height|55|42|drift|T-1037|`shots/source-light-pair.png`|
|source-28|source|Page title size|52px|40px|drift|T-1037|`shots/source-light-pair.png`|
|source-29|source|Page title weight|500|400|drift|T-1037|`shots/source-light-pair.png`|
|source-30|source|Page title line height|54.6px|42px|drift|T-1037|`shots/source-light-pair.png`|
|source-31|source|Page title tracking|-1.04px|-0.8px|drift|T-1037|`shots/source-light-pair.png`|
|source-32|source|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/source-dark-pair.png`|
|source-33|source|Subtitle y|201|188|drift|T-1038|`shots/source-light-pair.png`|
|source-34|source|Subtitle width|638|760|drift|T-1038|`shots/source-light-pair.png`|
|source-35|source|Subtitle height|22|26|drift|T-1038|`shots/source-light-pair.png`|
|source-36|source|Breadcrumb|Phase number and meeting topic|Category and article name|drift|T-1041|`shots/source-light-pair.png`|
|source-37|source|Metadata|Reading time and release month|Reading percentage or read flag and source information|drift|T-1041|`shots/source-light-pair.png`|
|source-38|source|Search width|280px|232px|drift|T-1041|`shots/source-light-pair.png`|
|source-39|source|Print|No dedicated header icon|Third utility icon|drift|T-1041|`shots/source-light-pair.png`|
|source-40|source|Source badge|Peach organization example|Source-specific initials and color|drift|T-1041|`shots/source-light-pair.png`|
|source-41|source|Source bar|Edited version and preferred indicator|Publication or source status|drift|T-1041|`shots/source-light-pair.png`|
|source-42|source|Tree panel|250px card|Unboxed scrollable list|drift|T-1041|`shots/source-light-pair.png`|
|source-43|source|Tree hierarchy|Numbered expandable phase rows|Section label and flat article titles|drift|T-1041|`shots/source-light-pair.png`|
|source-44|source|Tree active row|White inset selection|Highlighted article text|drift|T-1041|`shots/source-light-pair.png`|
|source-45|source|Tree progress|Per phase line|Read marks on entries|drift|T-1041|`shots/source-light-pair.png`|
|source-46|source|Article side margins|Separate 20px gutters|Different allocation to contents and tree|drift|T-1041|`shots/source-light-pair.png`|
|source-47|source|Article border|1px translucent highlight|0px|drift|T-1037|`shots/source-light-pair.png`|
|source-48|source|Contents|Raised card with padding|Plain inset column|drift|T-1041|`shots/source-light-pair.png`|
|source-49|source|Contents progress|Green line at bottom|Read status above article|drift|T-1041|`shots/source-light-pair.png`|
|source-50|source|Continue reading|Bright green Resume panel|No right-hand panel|drift|T-1041|`shots/source-light-pair.png`|
|source-51|source|Reading percentage|On this page footer|Absent there, Article header uses `observedFraction`|drift|T-1041|`shots/source-light-pair.png`|
|source-52|source|Resume target|Next unfinished title|Absent in side column, Index links show reading state|drift|T-1041|`shots/source-light-pair.png`|
|source-53|source|Action links|Use it in Everyfield card|No companion action card|drift|T-1041|`shots/source-light-pair.png`|
|source-54|source|Popover position|Near left screen edge|Aligned under source trigger|drift|T-1041|`shots/source-light-pair.png`|
|source-55|source|Popover density|Three example choices|Only entitled source options|drift|T-1041|`shots/source-light-pair.png`|
|source-56|source|Source note|Short footer|Longer explanation or settings link|drift|T-1041|`shots/source-light-pair.png`|
|pinned-01|pinned|Main nav x|345|414|drift|T-1038|`shots/pinned-light-pair.png`|
|pinned-02|pinned|Main nav width|490|353|drift|T-1038|`shots/pinned-light-pair.png`|
|pinned-03|pinned|Main nav gap|2px|normal|drift|T-1038|`shots/pinned-light-pair.png`|
|pinned-04|pinned|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/pinned-light-pair.png`|
|pinned-05|pinned|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/pinned-light-pair.png`|
|pinned-06|pinned|Middle rail y|325|364|drift|T-1038|`shots/pinned-light-pair.png`|
|pinned-07|pinned|Middle rail height|222|170|drift|T-1038|`shots/pinned-light-pair.png`|
|pinned-08|pinned|Utility rail y|690|742|drift|T-1038|`shots/pinned-light-pair.png`|
|pinned-09|pinned|Utility rail height|170|118|drift|T-1038|`shots/pinned-light-pair.png`|
|pinned-10|pinned|Utility group x|969|970|drift|T-1038|`shots/pinned-light-pair.png`|
|pinned-11|pinned|Notifications nav x|1027|1028|drift|T-1038|`shots/pinned-light-pair.png`|
|pinned-12|pinned|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/pinned-light-pair.png`|
|pinned-13|pinned|Send feedback nav y|700|752|drift|T-1038|`shots/pinned-light-pair.png`|
|pinned-14|pinned|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/pinned-light-pair.png`|
|pinned-15|pinned|Page title width|638|753|drift|T-1037|`shots/pinned-light-pair.png`|
|pinned-16|pinned|Page title height|55|42|drift|T-1037|`shots/pinned-light-pair.png`|
|pinned-17|pinned|Page title size|52px|40px|drift|T-1037|`shots/pinned-light-pair.png`|
|pinned-18|pinned|Page title weight|500|400|drift|T-1037|`shots/pinned-light-pair.png`|
|pinned-19|pinned|Page title line height|54.6px|42px|drift|T-1037|`shots/pinned-light-pair.png`|
|pinned-20|pinned|Page title tracking|-1.04px|-0.8px|drift|T-1037|`shots/pinned-light-pair.png`|
|pinned-21|pinned|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/pinned-dark-pair.png`|
|pinned-22|pinned|Subtitle y|201|188|drift|T-1038|`shots/pinned-light-pair.png`|
|pinned-23|pinned|Subtitle width|638|753|drift|T-1038|`shots/pinned-light-pair.png`|
|pinned-24|pinned|Subtitle height|22|26|drift|T-1038|`shots/pinned-light-pair.png`|
|pinned-25|pinned|Breadcrumb|Phase number and meeting topic|Category and article name|drift|T-1041|`shots/pinned-light-pair.png`|
|pinned-26|pinned|Metadata|Reading time and release month|Reading percentage or read flag and source information|drift|T-1041|`shots/pinned-light-pair.png`|
|pinned-27|pinned|Search width|280px|232px|drift|T-1041|`shots/pinned-light-pair.png`|
|pinned-28|pinned|Print|No dedicated header icon|Third utility icon|drift|T-1041|`shots/pinned-light-pair.png`|
|pinned-29|pinned|Source badge|Peach organization example|Source-specific initials and color|drift|T-1041|`shots/pinned-light-pair.png`|
|pinned-30|pinned|Source bar|Edited version and preferred indicator|Publication or source status|drift|T-1041|`shots/pinned-light-pair.png`|
|pinned-31|pinned|Tree panel|250px card|Unboxed scrollable list|drift|T-1041|`shots/pinned-light-pair.png`|
|pinned-32|pinned|Tree hierarchy|Numbered expandable phase rows|Section label and flat article titles|drift|T-1041|`shots/pinned-light-pair.png`|
|pinned-33|pinned|Tree active row|White inset selection|Highlighted article text|drift|T-1041|`shots/pinned-light-pair.png`|
|pinned-34|pinned|Tree progress|Per phase line|Read marks on entries|drift|T-1041|`shots/pinned-light-pair.png`|
|pinned-35|pinned|Article side margins|Separate 20px gutters|Different allocation to contents and tree|drift|T-1041|`shots/pinned-light-pair.png`|
|pinned-36|pinned|Article border|1px translucent highlight|0px|drift|T-1037|`shots/pinned-light-pair.png`|
|pinned-37|pinned|Contents|Raised card with padding|Plain inset column|drift|T-1041|`shots/pinned-light-pair.png`|
|pinned-38|pinned|Contents progress|Green line at bottom|Read status above article|drift|T-1041|`shots/pinned-light-pair.png`|
|pinned-39|pinned|Continue reading|Bright green Resume panel|No right-hand panel|drift|T-1041|`shots/pinned-light-pair.png`|
|pinned-40|pinned|Reading percentage|On this page footer|Absent there, Article header uses `observedFraction`|drift|T-1041|`shots/pinned-light-pair.png`|
|pinned-41|pinned|Resume target|Next unfinished title|Absent in side column, Index links show reading state|drift|T-1041|`shots/pinned-light-pair.png`|
|pinned-42|pinned|Action links|Use it in Everyfield card|No companion action card|drift|T-1041|`shots/pinned-light-pair.png`|
|pinned-43|pinned|Popover position|Near left screen edge|Aligned under source trigger|drift|T-1041|`shots/pinned-light-pair.png`|
|pinned-44|pinned|Popover density|Three example choices|Only entitled source options|drift|T-1041|`shots/pinned-light-pair.png`|
|pinned-45|pinned|Source note|Short footer|Longer explanation or settings link|drift|T-1041|`shots/pinned-light-pair.png`|
|`badSource`-01|`badSource`|Main nav x|345|297|drift|T-1038|`shots/badSource-light-pair.png`|
|`badSource`-02|`badSource`|Main nav width|490|587|drift|T-1038|`shots/badSource-light-pair.png`|
|`badSource`-03|`badSource`|Main nav gap|2px|normal|drift|T-1038|`shots/badSource-light-pair.png`|
|`badSource`-04|`badSource`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/badSource-light-pair.png`|
|`badSource`-05|`badSource`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/badSource-light-pair.png`|
|`badSource`-06|`badSource`|Middle rail y|325|345|drift|T-1038|`shots/badSource-light-pair.png`|
|`badSource`-07|`badSource`|Middle rail height|222|170|drift|T-1038|`shots/badSource-light-pair.png`|
|`badSource`-08|`badSource`|Overview nav x|353|305|drift|T-1038|`shots/badSource-light-pair.png`|
|`badSource`-09|`badSource`|Overview nav line height|21.75px|18px|drift|T-1038|`shots/badSource-light-pair.png`|
|`badSource`-10|`badSource`|People nav x|445|397|drift|T-1038|`shots/badSource-light-pair.png`|
|`badSource`-11|`badSource`|People nav line height|21.75px|18px|drift|T-1038|`shots/badSource-light-pair.png`|
|`badSource`-12|`badSource`|Meetings nav x|520|472|drift|T-1038|`shots/badSource-light-pair.png`|
|`badSource`-13|`badSource`|Meetings nav line height|21.75px|18px|drift|T-1038|`shots/badSource-light-pair.png`|
|`badSource`-14|`badSource`|Tasks nav x|611|660|drift|T-1038|`shots/badSource-light-pair.png`|
|`badSource`-15|`badSource`|Tasks nav line height|21.75px|18px|drift|T-1038|`shots/badSource-light-pair.png`|
|`badSource`-16|`badSource`|Ministries nav x|677|725|drift|T-1038|`shots/badSource-light-pair.png`|
|`badSource`-17|`badSource`|Ministries nav line height|21.75px|18px|drift|T-1038|`shots/badSource-light-pair.png`|
|`badSource`-18|`badSource`|Wiki nav x|772|820|drift|T-1038|`shots/badSource-light-pair.png`|
|`badSource`-19|`badSource`|Wiki nav line height|21.75px|18px|drift|T-1038|`shots/badSource-light-pair.png`|
|`badSource`-20|`badSource`|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/badSource-light-pair.png`|
|`badSource`-21|`badSource`|Launch nav y|387|355|drift|T-1038|`shots/badSource-light-pair.png`|
|`badSource`-22|`badSource`|Plant Intelligence nav y|335|407|drift|T-1038|`shots/badSource-light-pair.png`|
|`badSource`-23|`badSource`|Documents nav y|491|459|drift|T-1038|`shots/badSource-light-pair.png`|
|`badSource`-24|`badSource`|Guide nav padding|1px 6px|0px|drift|T-1038|`shots/badSource-light-pair.png`|
|`badSource`-25|`badSource`|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/badSource-light-pair.png`|
|`badSource`-26|`badSource`|Page title width|638|875|drift|T-1037|`shots/badSource-light-pair.png`|
|`badSource`-27|`badSource`|Page title height|55|42|drift|T-1037|`shots/badSource-light-pair.png`|
|`badSource`-28|`badSource`|Page title size|52px|40px|drift|T-1037|`shots/badSource-light-pair.png`|
|`badSource`-29|`badSource`|Page title weight|500|400|drift|T-1037|`shots/badSource-light-pair.png`|
|`badSource`-30|`badSource`|Page title line height|54.6px|42px|drift|T-1037|`shots/badSource-light-pair.png`|
|`badSource`-31|`badSource`|Page title tracking|-1.04px|-0.8px|drift|T-1037|`shots/badSource-light-pair.png`|
|`badSource`-32|`badSource`|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/badSource-dark-pair.png`|
|`badSource`-33|`badSource`|Subtitle y|201|188|drift|T-1038|`shots/badSource-light-pair.png`|
|`badSource`-34|`badSource`|Subtitle width|638|760|drift|T-1038|`shots/badSource-light-pair.png`|
|`badSource`-35|`badSource`|Subtitle height|22|26|drift|T-1038|`shots/badSource-light-pair.png`|
|`badSource`-36|`badSource`|Breadcrumb|Phase number and meeting topic|Category and article name|drift|T-1041|`shots/badSource-light-pair.png`|
|`badSource`-37|`badSource`|Metadata|Reading time and release month|Reading percentage or read flag and source information|drift|T-1041|`shots/badSource-light-pair.png`|
|`badSource`-38|`badSource`|Search width|280px|232px|drift|T-1041|`shots/badSource-light-pair.png`|
|`badSource`-39|`badSource`|Print|No dedicated header icon|Third utility icon|drift|T-1041|`shots/badSource-light-pair.png`|
|`badSource`-40|`badSource`|Source badge|Peach organization example|Source-specific initials and color|drift|T-1041|`shots/badSource-light-pair.png`|
|`badSource`-41|`badSource`|Source bar|Edited version and preferred indicator|Publication or source status|drift|T-1041|`shots/badSource-light-pair.png`|
|`badSource`-42|`badSource`|Tree panel|250px card|Unboxed scrollable list|drift|T-1041|`shots/badSource-light-pair.png`|
|`badSource`-43|`badSource`|Tree hierarchy|Numbered expandable phase rows|Section label and flat article titles|drift|T-1041|`shots/badSource-light-pair.png`|
|`badSource`-44|`badSource`|Tree active row|White inset selection|Highlighted article text|drift|T-1041|`shots/badSource-light-pair.png`|
|`badSource`-45|`badSource`|Tree progress|Per phase line|Read marks on entries|drift|T-1041|`shots/badSource-light-pair.png`|
|`badSource`-46|`badSource`|Article side margins|Separate 20px gutters|Different allocation to contents and tree|drift|T-1041|`shots/badSource-light-pair.png`|
|`badSource`-47|`badSource`|Article border|1px translucent highlight|0px|drift|T-1037|`shots/badSource-light-pair.png`|
|`badSource`-48|`badSource`|Contents|Raised card with padding|Plain inset column|drift|T-1041|`shots/badSource-light-pair.png`|
|`badSource`-49|`badSource`|Contents progress|Green line at bottom|Read status above article|drift|T-1041|`shots/badSource-light-pair.png`|
|`badSource`-50|`badSource`|Continue reading|Bright green Resume panel|No right-hand panel|drift|T-1041|`shots/badSource-light-pair.png`|
|`badSource`-51|`badSource`|Reading percentage|On this page footer|Absent there, Article header uses `observedFraction`|drift|T-1041|`shots/badSource-light-pair.png`|
|`badSource`-52|`badSource`|Resume target|Next unfinished title|Absent in side column, Index links show reading state|drift|T-1041|`shots/badSource-light-pair.png`|
|`badSource`-53|`badSource`|Action links|Use it in Everyfield card|No companion action card|drift|T-1041|`shots/badSource-light-pair.png`|
|`badSource`-54|`badSource`|Popover position|Near left screen edge|Aligned under source trigger|drift|T-1041|`shots/badSource-light-pair.png`|
|`badSource`-55|`badSource`|Popover density|Three example choices|Only entitled source options|drift|T-1041|`shots/badSource-light-pair.png`|
|`badSource`-56|`badSource`|Source note|Short footer|Longer explanation or settings link|drift|T-1041|`shots/badSource-light-pair.png`|
|edit-01|edit|Main nav x|345|407|drift|T-1038|`shots/edit-light-pair.png`|
|edit-02|edit|Main nav width|490|353|drift|T-1038|`shots/edit-light-pair.png`|
|edit-03|edit|Main nav gap|2px|normal|drift|T-1038|`shots/edit-light-pair.png`|
|edit-04|edit|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/edit-light-pair.png`|
|edit-05|edit|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/edit-light-pair.png`|
|edit-06|edit|Middle rail y|325|364|drift|T-1038|`shots/edit-light-pair.png`|
|edit-07|edit|Middle rail height|222|170|drift|T-1038|`shots/edit-light-pair.png`|
|edit-08|edit|Utility rail y|690|742|drift|T-1038|`shots/edit-light-pair.png`|
|edit-09|edit|Utility rail height|170|118|drift|T-1038|`shots/edit-light-pair.png`|
|edit-10|edit|Notifications nav x|1027|31|drift|T-1038|`shots/edit-light-pair.png`|
|edit-11|edit|Notifications nav y|30|478|drift|T-1038|`shots/edit-light-pair.png`|
|edit-12|edit|Notifications nav width|44|46|drift|T-1038|`shots/edit-light-pair.png`|
|edit-13|edit|Notifications nav height|44|46|drift|T-1038|`shots/edit-light-pair.png`|
|edit-14|edit|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/edit-light-pair.png`|
|edit-15|edit|Send feedback nav y|700|752|drift|T-1038|`shots/edit-light-pair.png`|
|edit-16|edit|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/edit-light-pair.png`|
|edit-17|edit|Page title width|634|890|drift|T-1037|`shots/edit-light-pair.png`|
|edit-18|edit|Page title weight|500|400|drift|T-1037|`shots/edit-light-pair.png`|
|edit-19|edit|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/edit-dark-pair.png`|
|edit-20|edit|Subtitle width|634|760|drift|T-1038|`shots/edit-light-pair.png`|
|edit-21|edit|Heading|Editing for organization|Edit and title|drift|T-1041|`shots/edit-light-pair.png`|
|edit-22|edit|Breadcrumb|Topic then Edit|Full article path then Edit|drift|T-1041|`shots/edit-light-pair.png`|
|edit-23|edit|Draft badge|Dot and state|No inline badge|drift|T-1041|`shots/edit-light-pair.png`|
|edit-24|edit|Saved time|In subtitle|Organization label|drift|T-1041|`shots/edit-light-pair.png`|
|edit-25|edit|Discard|Header action|Back to article link|drift|T-1041|`shots/edit-light-pair.png`|
|edit-26|edit|Preview|Header button|No matching preview button|drift|T-1041|`shots/edit-light-pair.png`|
|edit-27|edit|Publish position|Top right|Bottom action area|drift|T-1041|`shots/edit-light-pair.png`|
|edit-28|edit|Search|Absent from editing header|Search field|drift|T-1041|`shots/edit-light-pair.png`|
|edit-29|edit|Update alert|Full-width upstream notice|No persistent callout|drift|T-1041|`shots/edit-light-pair.png`|
|edit-30|edit|Sidebar|Version metadata at right|Article tree at left|drift|T-1041|`shots/edit-light-pair.png`|
|edit-31|edit|Editor|Single prose surface|Separate numbered blocks|drift|T-1041|`shots/edit-light-pair.png`|
|edit-32|edit|Formatting|Floating toolbar|Block type select|drift|T-1041|`shots/edit-light-pair.png`|
|edit-33|edit|Paragraph|Typeset directly|Textarea with inset|drift|T-1041|`shots/edit-light-pair.png`|
|edit-34|edit|Reorder|No persistent movement buttons|Move up and down|drift|T-1041|`shots/edit-light-pair.png`|
|edit-35|edit|Deletion|No persistent remove row|Remove per block|drift|T-1041|`shots/edit-light-pair.png`|
|edit-36|edit|Change markers|Colored vertical strips|No strips|drift|T-1041|`shots/edit-light-pair.png`|
|edit-37|edit|Version summary|Right card|Absent|drift|T-1041|`shots/edit-light-pair.png`|
|edit-38|edit|Audience|Separate readership card|Short organization line|drift|T-1041|`shots/edit-light-pair.png`|
|edit-39|edit|Timeline|Right-side version list|No version rail|drift|T-1041|`shots/edit-light-pair.png`|
|edit-40|edit|Suggested tasks|Absent from first editor surface|Additional section below blocks|drift|T-1041|`shots/edit-light-pair.png`|
|`orgEdit`-01|`orgEdit`|Main nav x|345|414|drift|T-1038|`shots/orgEdit-light-pair.png`|
|`orgEdit`-02|`orgEdit`|Main nav width|490|353|drift|T-1038|`shots/orgEdit-light-pair.png`|
|`orgEdit`-03|`orgEdit`|Main nav gap|2px|normal|drift|T-1038|`shots/orgEdit-light-pair.png`|
|`orgEdit`-04|`orgEdit`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/orgEdit-light-pair.png`|
|`orgEdit`-05|`orgEdit`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/orgEdit-light-pair.png`|
|`orgEdit`-06|`orgEdit`|Middle rail y|325|364|drift|T-1038|`shots/orgEdit-light-pair.png`|
|`orgEdit`-07|`orgEdit`|Middle rail height|222|170|drift|T-1038|`shots/orgEdit-light-pair.png`|
|`orgEdit`-08|`orgEdit`|Utility rail y|690|742|drift|T-1038|`shots/orgEdit-light-pair.png`|
|`orgEdit`-09|`orgEdit`|Utility rail height|170|118|drift|T-1038|`shots/orgEdit-light-pair.png`|
|`orgEdit`-10|`orgEdit`|Utility group x|969|970|drift|T-1038|`shots/orgEdit-light-pair.png`|
|`orgEdit`-11|`orgEdit`|Notifications nav x|1027|1028|drift|T-1038|`shots/orgEdit-light-pair.png`|
|`orgEdit`-12|`orgEdit`|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/orgEdit-light-pair.png`|
|`orgEdit`-13|`orgEdit`|Send feedback nav y|700|752|drift|T-1038|`shots/orgEdit-light-pair.png`|
|`orgEdit`-14|`orgEdit`|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/orgEdit-light-pair.png`|
|`orgEdit`-15|`orgEdit`|Page title width|634|890|drift|T-1037|`shots/orgEdit-light-pair.png`|
|`orgEdit`-16|`orgEdit`|Page title weight|500|400|drift|T-1037|`shots/orgEdit-light-pair.png`|
|`orgEdit`-17|`orgEdit`|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/orgEdit-dark-pair.png`|
|`orgEdit`-18|`orgEdit`|Subtitle width|634|760|drift|T-1038|`shots/orgEdit-light-pair.png`|
|`orgEdit`-19|`orgEdit`|Heading|Editing for organization|Edit and title|drift|T-1041|`shots/orgEdit-light-pair.png`|
|`orgEdit`-20|`orgEdit`|Breadcrumb|Topic then Edit|Full article path then Edit|drift|T-1041|`shots/orgEdit-light-pair.png`|
|`orgEdit`-21|`orgEdit`|Draft badge|Dot and state|No inline badge|drift|T-1041|`shots/orgEdit-light-pair.png`|
|`orgEdit`-22|`orgEdit`|Saved time|In subtitle|Organization label|drift|T-1041|`shots/orgEdit-light-pair.png`|
|`orgEdit`-23|`orgEdit`|Discard|Header action|Back to article link|drift|T-1041|`shots/orgEdit-light-pair.png`|
|`orgEdit`-24|`orgEdit`|Preview|Header button|No matching preview button|drift|T-1041|`shots/orgEdit-light-pair.png`|
|`orgEdit`-25|`orgEdit`|Publish position|Top right|Bottom action area|drift|T-1041|`shots/orgEdit-light-pair.png`|
|`orgEdit`-26|`orgEdit`|Search|Absent from editing header|Search field|drift|T-1041|`shots/orgEdit-light-pair.png`|
|`orgEdit`-27|`orgEdit`|Update alert|Full-width upstream notice|No persistent callout|drift|T-1041|`shots/orgEdit-light-pair.png`|
|`orgEdit`-28|`orgEdit`|Sidebar|Version metadata at right|Article tree at left|drift|T-1041|`shots/orgEdit-light-pair.png`|
|`orgEdit`-29|`orgEdit`|Editor|Single prose surface|Separate numbered blocks|drift|T-1041|`shots/orgEdit-light-pair.png`|
|`orgEdit`-30|`orgEdit`|Formatting|Floating toolbar|Block type select|drift|T-1041|`shots/orgEdit-light-pair.png`|
|`orgEdit`-31|`orgEdit`|Paragraph|Typeset directly|Textarea with inset|drift|T-1041|`shots/orgEdit-light-pair.png`|
|`orgEdit`-32|`orgEdit`|Reorder|No persistent movement buttons|Move up and down|drift|T-1041|`shots/orgEdit-light-pair.png`|
|`orgEdit`-33|`orgEdit`|Deletion|No persistent remove row|Remove per block|drift|T-1041|`shots/orgEdit-light-pair.png`|
|`orgEdit`-34|`orgEdit`|Change markers|Colored vertical strips|No strips|drift|T-1041|`shots/orgEdit-light-pair.png`|
|`orgEdit`-35|`orgEdit`|Version summary|Right card|Absent|drift|T-1041|`shots/orgEdit-light-pair.png`|
|`orgEdit`-36|`orgEdit`|Audience|Separate readership card|Short organization line|drift|T-1041|`shots/orgEdit-light-pair.png`|
|`orgEdit`-37|`orgEdit`|Timeline|Right-side version list|No version rail|drift|T-1041|`shots/orgEdit-light-pair.png`|
|`orgEdit`-38|`orgEdit`|Suggested tasks|Absent from first editor surface|Additional section below blocks|drift|T-1041|`shots/orgEdit-light-pair.png`|
|editorial-01|editorial|Main nav x|345|417|drift|T-1038|`shots/editorial-light-pair.png`|
|editorial-02|editorial|Main nav width|490|353|drift|T-1038|`shots/editorial-light-pair.png`|
|editorial-03|editorial|Main nav gap|2px|normal|drift|T-1038|`shots/editorial-light-pair.png`|
|editorial-04|editorial|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/editorial-light-pair.png`|
|editorial-05|editorial|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/editorial-light-pair.png`|
|editorial-06|editorial|Middle rail y|325|364|drift|T-1038|`shots/editorial-light-pair.png`|
|editorial-07|editorial|Middle rail height|222|170|drift|T-1038|`shots/editorial-light-pair.png`|
|editorial-08|editorial|Utility rail y|690|742|drift|T-1038|`shots/editorial-light-pair.png`|
|editorial-09|editorial|Utility rail height|170|118|drift|T-1038|`shots/editorial-light-pair.png`|
|editorial-10|editorial|Utility group x|969|977|drift|T-1038|`shots/editorial-light-pair.png`|
|editorial-11|editorial|Notifications nav x|1027|1035|drift|T-1038|`shots/editorial-light-pair.png`|
|editorial-12|editorial|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/editorial-light-pair.png`|
|editorial-13|editorial|Send feedback nav y|700|752|drift|T-1038|`shots/editorial-light-pair.png`|
|editorial-14|editorial|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/editorial-light-pair.png`|
|editorial-15|editorial|Page title width|634|890|drift|T-1037|`shots/editorial-light-pair.png`|
|editorial-16|editorial|Page title height|42|84|drift|T-1037|`shots/editorial-light-pair.png`|
|editorial-17|editorial|Page title weight|500|400|drift|T-1037|`shots/editorial-light-pair.png`|
|editorial-18|editorial|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/editorial-dark-pair.png`|
|editorial-19|editorial|Subtitle y|188|230|drift|T-1038|`shots/editorial-light-pair.png`|
|editorial-20|editorial|Subtitle width|634|760|drift|T-1038|`shots/editorial-light-pair.png`|
|editorial-21|editorial|Heading|Editing for organization|Edit and title|drift|T-1041|`shots/editorial-light-pair.png`|
|editorial-22|editorial|Breadcrumb|Topic then Edit|Full article path then Edit|drift|T-1041|`shots/editorial-light-pair.png`|
|editorial-23|editorial|Draft badge|Dot and state|No inline badge|drift|T-1041|`shots/editorial-light-pair.png`|
|editorial-24|editorial|Saved time|In subtitle|Organization label|drift|T-1041|`shots/editorial-light-pair.png`|
|editorial-25|editorial|Discard|Header action|Back to article link|drift|T-1041|`shots/editorial-light-pair.png`|
|editorial-26|editorial|Preview|Header button|No matching preview button|drift|T-1041|`shots/editorial-light-pair.png`|
|editorial-27|editorial|Publish position|Top right|Bottom action area|drift|T-1041|`shots/editorial-light-pair.png`|
|editorial-28|editorial|Search|Absent from editing header|Search field|drift|T-1041|`shots/editorial-light-pair.png`|
|editorial-29|editorial|Update alert|Full-width upstream notice|No persistent callout|drift|T-1041|`shots/editorial-light-pair.png`|
|editorial-30|editorial|Sidebar|Version metadata at right|Article tree at left|drift|T-1041|`shots/editorial-light-pair.png`|
|editorial-31|editorial|Editor|Single prose surface|Separate numbered blocks|drift|T-1041|`shots/editorial-light-pair.png`|
|editorial-32|editorial|Formatting|Floating toolbar|Block type select|drift|T-1041|`shots/editorial-light-pair.png`|
|editorial-33|editorial|Paragraph|Typeset directly|Textarea with inset|drift|T-1041|`shots/editorial-light-pair.png`|
|editorial-34|editorial|Reorder|No persistent movement buttons|Move up and down|drift|T-1041|`shots/editorial-light-pair.png`|
|editorial-35|editorial|Deletion|No persistent remove row|Remove per block|drift|T-1041|`shots/editorial-light-pair.png`|
|editorial-36|editorial|Change markers|Colored vertical strips|No strips|drift|T-1041|`shots/editorial-light-pair.png`|
|editorial-37|editorial|Version summary|Right card|Absent|drift|T-1041|`shots/editorial-light-pair.png`|
|editorial-38|editorial|Audience|Separate readership card|Short organization line|drift|T-1041|`shots/editorial-light-pair.png`|
|editorial-39|editorial|Timeline|Right-side version list|No version rail|drift|T-1041|`shots/editorial-light-pair.png`|
|editorial-40|editorial|Suggested tasks|Absent from first editor surface|Additional section below blocks|drift|T-1041|`shots/editorial-light-pair.png`|
|hide-01|hide|Main nav x|345|414|drift|T-1038|`shots/hide-light-pair.png`|
|hide-02|hide|Main nav width|490|353|drift|T-1038|`shots/hide-light-pair.png`|
|hide-03|hide|Main nav gap|2px|normal|drift|T-1038|`shots/hide-light-pair.png`|
|hide-04|hide|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/hide-light-pair.png`|
|hide-05|hide|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/hide-light-pair.png`|
|hide-06|hide|Middle rail y|325|364|drift|T-1038|`shots/hide-light-pair.png`|
|hide-07|hide|Middle rail height|222|170|drift|T-1038|`shots/hide-light-pair.png`|
|hide-08|hide|Utility rail y|690|742|drift|T-1038|`shots/hide-light-pair.png`|
|hide-09|hide|Utility rail height|170|118|drift|T-1038|`shots/hide-light-pair.png`|
|hide-10|hide|Utility group x|969|970|drift|T-1038|`shots/hide-light-pair.png`|
|hide-11|hide|Notifications nav x|1027|1028|drift|T-1038|`shots/hide-light-pair.png`|
|hide-12|hide|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/hide-light-pair.png`|
|hide-13|hide|Send feedback nav y|700|752|drift|T-1038|`shots/hide-light-pair.png`|
|hide-14|hide|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/hide-light-pair.png`|
|hide-15|hide|Dialog x|403|493|drift|T-1037|`shots/hide-light-pair.png`|
|hide-16|hide|Dialog y|286|306|drift|T-1037|`shots/hide-light-pair.png`|
|hide-17|hide|Dialog width|620|440|drift|T-1037|`shots/hide-light-pair.png`|
|hide-18|hide|Dialog height|328|288|drift|T-1037|`shots/hide-light-pair.png`|
|hide-19|hide|Dialog fill|`rgb(250, 251, 252)`|`rgb(255, 255, 255)`|drift|T-1037|`shots/hide-light-pair.png`|
|hide-20|hide|Dialog dark fill|`rgb(22, 26, 31)`|`rgb(28, 32, 38)`|drift|T-1037|`shots/hide-dark-pair.png`|
|hide-21|hide|Scrim alpha|32%|28%|drift|T-1037|`shots/hide-light-pair.png`|
|hide-22|hide|Backdrop blur|3px|2px|drift|T-1037|`shots/hide-light-pair.png`|
|hide-23|hide|Background|Article reader|Source editor|drift|T-1041|`shots/hide-light-pair.png`|
|hide-24|hide|Scope|Network article title|Source visibility|drift|T-1041|`shots/hide-light-pair.png`|
|hide-25|hide|Warning|Three lines|Two bullet points|drift|T-1041|`shots/hide-light-pair.png`|
|hide-26|hide|Danger icon|Absent|Red warning tile|drift|T-1041|`shots/hide-light-pair.png`|
|hide-27|hide|Footer action size|Hide for my network 205×44|Hide this source 151×44|drift|T-1041|`shots/hide-light-pair.png`|
|hide-28|hide|Footer action position|798, 556|754, 524|drift|T-1041|`shots/hide-light-pair.png`|
|hide-29|hide|Secondary action size|Cancel 69×44|Cancel 85×44|drift|T-1041|`shots/hide-light-pair.png`|
|hide-30|hide|Secondary horizontal padding|10px|18px|drift|T-1041|`shots/hide-light-pair.png`|
|hide-31|hide|Secondary fill light|Transparent|rgb(237, 240, 244)|drift|T-1041|`shots/hide-light-pair.png`|
|hide-32|hide|Secondary fill dark|Transparent|rgb(33, 38, 45)|drift|T-1041|`shots/hide-dark-pair.png`|
|hide-33|hide|Top-right Close|34×34 X at 959, 312|Absent|drift|T-1041|`shots/hide-light-pair.png`|
|hide-34|hide|Hide action icon|Leading eye icon|Text only|drift|T-1041|`shots/hide-light-pair.png`|
|hide-35|hide|Warning caption|What happens|Absent|drift|T-1041|`shots/hide-light-pair.png`|
|hide-36|hide|Footer divider|Top rule|No rule|drift|T-1041|`shots/hide-light-pair.png`|
|hide-37|hide|Secondary action position|719, 556|659, 524|drift|T-1041|`shots/hide-light-pair.png`|
|hide-38|hide|Dialog title size|26px|22px|drift|T-1041|`shots/hide-light-pair.png`|
|hide-39|hide|Dialog title line height|37.7px|26.4px|drift|T-1041|`shots/hide-light-pair.png`|
|publish-01|publish|Main nav x|345|407|drift|T-1038|`shots/publish-light-pair.png`|
|publish-02|publish|Main nav width|490|353|drift|T-1038|`shots/publish-light-pair.png`|
|publish-03|publish|Main nav gap|2px|normal|drift|T-1038|`shots/publish-light-pair.png`|
|publish-04|publish|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/publish-light-pair.png`|
|publish-05|publish|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/publish-light-pair.png`|
|publish-06|publish|Middle rail y|325|364|drift|T-1038|`shots/publish-light-pair.png`|
|publish-07|publish|Middle rail height|222|170|drift|T-1038|`shots/publish-light-pair.png`|
|publish-08|publish|Utility rail y|690|742|drift|T-1038|`shots/publish-light-pair.png`|
|publish-09|publish|Utility rail height|170|118|drift|T-1038|`shots/publish-light-pair.png`|
|publish-10|publish|Notifications nav x|1027|31|drift|T-1038|`shots/publish-light-pair.png`|
|publish-11|publish|Notifications nav y|30|478|drift|T-1038|`shots/publish-light-pair.png`|
|publish-12|publish|Notifications nav width|44|46|drift|T-1038|`shots/publish-light-pair.png`|
|publish-13|publish|Notifications nav height|44|46|drift|T-1038|`shots/publish-light-pair.png`|
|publish-14|publish|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/publish-light-pair.png`|
|publish-15|publish|Send feedback nav y|700|752|drift|T-1038|`shots/publish-light-pair.png`|
|publish-16|publish|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/publish-light-pair.png`|
|publish-17|publish|Page title width|634|890|drift|T-1037|`shots/publish-light-pair.png`|
|publish-18|publish|Page title weight|500|400|drift|T-1037|`shots/publish-light-pair.png`|
|publish-19|publish|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/publish-dark-pair.png`|
|publish-20|publish|Subtitle width|634|760|drift|T-1038|`shots/publish-light-pair.png`|
|publish-21|publish|Dialog x|403|493|drift|T-1037|`shots/publish-light-pair.png`|
|publish-22|publish|Dialog y|203|320|drift|T-1037|`shots/publish-light-pair.png`|
|publish-23|publish|Dialog width|620|440|drift|T-1037|`shots/publish-light-pair.png`|
|publish-24|publish|Dialog height|493|259|drift|T-1037|`shots/publish-light-pair.png`|
|publish-25|publish|Dialog fill|`rgb(250, 251, 252)`|`rgb(255, 255, 255)`|drift|T-1037|`shots/publish-light-pair.png`|
|publish-26|publish|Dialog dark fill|`rgb(22, 26, 31)`|`rgb(28, 32, 38)`|drift|T-1037|`shots/publish-dark-pair.png`|
|publish-27|publish|Scrim alpha|32%|28%|drift|T-1037|`shots/publish-light-pair.png`|
|publish-28|publish|Backdrop blur|3px|2px|drift|T-1037|`shots/publish-light-pair.png`|
|publish-29|publish|Change review|Per-section list|Short confirmation bullet|drift|T-1041|`shots/publish-light-pair.png`|
|publish-30|publish|Audience warning|Separate Who sees it area|Brief visibility statement|drift|T-1041|`shots/publish-light-pair.png`|
|publish-31|publish|Acknowledgment|Checkbox before publish|No checkbox|drift|T-1041|`shots/publish-light-pair.png`|
|publish-32|publish|Close|Top-right X|Footer cancel|drift|T-1041|`shots/publish-light-pair.png`|
|publish-33|publish|Footer action size|Publish 87×44|Publish article 136×44|drift|T-1041|`shots/publish-light-pair.png`|
|publish-34|publish|Footer action position|916, 639|769, 510|drift|T-1041|`shots/publish-light-pair.png`|
|publish-35|publish|Secondary action size|Cancel 69×44|Cancel 85×44|drift|T-1041|`shots/publish-light-pair.png`|
|publish-36|publish|Secondary horizontal padding|10px|18px|drift|T-1041|`shots/publish-light-pair.png`|
|publish-37|publish|Secondary fill light|Transparent|rgb(237, 240, 244)|drift|T-1041|`shots/publish-light-pair.png`|
|publish-38|publish|Secondary fill dark|Transparent|rgb(33, 38, 45)|drift|T-1041|`shots/publish-dark-pair.png`|
|publish-39|publish|Footer note|Future version reminder|Absent|drift|T-1041|`shots/publish-light-pair.png`|
|publish-40|publish|Initial focus|No outline|Cancel outlined|drift|T-1041|`shots/publish-light-pair.png`|
|publish-41|publish|Footer divider|Top rule|No rule|drift|T-1041|`shots/publish-light-pair.png`|
|publish-42|publish|Secondary action position|837, 639|674, 510|drift|T-1041|`shots/publish-light-pair.png`|
|publish-43|publish|Dialog title size|26px|22px|drift|T-1041|`shots/publish-light-pair.png`|
|publish-44|publish|Dialog title line height|37.7px|26.4px|drift|T-1041|`shots/publish-light-pair.png`|
|schedule-01|schedule|Main nav x|345|320|drift|T-1038|`shots/schedule-light-pair.png`|
|schedule-02|schedule|Main nav width|490|587|drift|T-1038|`shots/schedule-light-pair.png`|
|schedule-03|schedule|Main nav gap|2px|normal|drift|T-1038|`shots/schedule-light-pair.png`|
|schedule-04|schedule|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/schedule-light-pair.png`|
|schedule-05|schedule|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/schedule-light-pair.png`|
|schedule-06|schedule|Middle rail y|325|345|drift|T-1038|`shots/schedule-light-pair.png`|
|schedule-07|schedule|Middle rail height|222|170|drift|T-1038|`shots/schedule-light-pair.png`|
|schedule-08|schedule|Utility group x|969|1015|drift|T-1038|`shots/schedule-light-pair.png`|
|schedule-09|schedule|Utility group width|228|178|drift|T-1038|`shots/schedule-light-pair.png`|
|schedule-10|schedule|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/schedule-light-pair.png`|
|schedule-11|schedule|Overview nav x|353|328|drift|T-1038|`shots/schedule-light-pair.png`|
|schedule-12|schedule|Overview nav line height|21.75px|18px|drift|T-1038|`shots/schedule-light-pair.png`|
|schedule-13|schedule|People nav x|445|420|drift|T-1038|`shots/schedule-light-pair.png`|
|schedule-14|schedule|People nav line height|21.75px|18px|drift|T-1038|`shots/schedule-light-pair.png`|
|schedule-15|schedule|Meetings nav x|520|495|drift|T-1038|`shots/schedule-light-pair.png`|
|schedule-16|schedule|Meetings nav line height|21.75px|18px|drift|T-1038|`shots/schedule-light-pair.png`|
|schedule-17|schedule|Tasks nav x|611|683|drift|T-1038|`shots/schedule-light-pair.png`|
|schedule-18|schedule|Tasks nav line height|21.75px|18px|drift|T-1038|`shots/schedule-light-pair.png`|
|schedule-19|schedule|Ministries nav x|677|749|drift|T-1038|`shots/schedule-light-pair.png`|
|schedule-20|schedule|Ministries nav line height|21.75px|18px|drift|T-1038|`shots/schedule-light-pair.png`|
|schedule-21|schedule|Wiki nav x|772|843|drift|T-1038|`shots/schedule-light-pair.png`|
|schedule-22|schedule|Wiki nav line height|21.75px|18px|drift|T-1038|`shots/schedule-light-pair.png`|
|schedule-23|schedule|Notifications nav x|1027|1023|drift|T-1038|`shots/schedule-light-pair.png`|
|schedule-24|schedule|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/schedule-light-pair.png`|
|schedule-25|schedule|Launch nav y|387|355|drift|T-1038|`shots/schedule-light-pair.png`|
|schedule-26|schedule|Plant Intelligence nav y|335|407|drift|T-1038|`shots/schedule-light-pair.png`|
|schedule-27|schedule|Documents nav y|491|459|drift|T-1038|`shots/schedule-light-pair.png`|
|schedule-28|schedule|Guide nav padding|1px 6px|0px|drift|T-1038|`shots/schedule-light-pair.png`|
|schedule-29|schedule|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/schedule-light-pair.png`|
|schedule-30|schedule|Page title width|163|1038|drift|T-1037|`shots/schedule-light-pair.png`|
|schedule-31|schedule|Page title weight|500|400|drift|T-1037|`shots/schedule-light-pair.png`|
|schedule-32|schedule|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/schedule-dark-pair.png`|
|schedule-33|schedule|Subtitle width|541|760|drift|T-1038|`shots/schedule-light-pair.png`|
|schedule-34|schedule|Subtitle height|22|44|drift|T-1038|`shots/schedule-light-pair.png`|
|schedule-35|schedule|Heading|Launch|Launch plan|drift|T-1041|`shots/schedule-light-pair.png`|
|schedule-36|schedule|Subtitle|One line|Phase prefix and expanded explanation where space permits|drift|T-1041|`shots/schedule-light-pair.png`|
|schedule-37|schedule|Launch team|No separate panel in this slot|Full-width intervening panel|drift|T-1041|`shots/schedule-light-pair.png`|
|schedule-38|schedule|Readiness panel y|218px|240px|drift|T-1041|`shots/schedule-light-pair.png`|
|schedule-39|schedule|Readiness panel height|382px|300px|drift|T-1041|`shots/schedule-light-pair.png`|
|schedule-40|schedule|Readiness graphics|Two circular tracks|Linear totals|drift|T-1041|`shots/schedule-light-pair.png`|
|schedule-41|schedule|Milestones|Left column only|Full-width section|drift|T-1041|`shots/schedule-light-pair.png`|
|schedule-42|schedule|Scheduled badge x|281px|388px|drift|T-1041|`shots/schedule-light-pair.png`|
|schedule-43|schedule|Scheduled badge line height|18.85px|18.5714px|drift|T-1041|`shots/schedule-light-pair.png`|
|schedule-44|schedule|Outcome control|Top-right Record outcome|Lower Launch Sunday section with date and role gating|drift|T-1041|`shots/schedule-light-pair.png`|
|schedule-45|schedule|Attestation shortcuts|Right card with two signals|No side card, authorized Attestations page signals for managers|drift|T-1041|`shots/schedule-light-pair.png`|
|schedule-46|schedule|Run sheet|Open run sheet|No run-sheet object in launch plan|not built yet|Deferred|`shots/schedule-light-pair.png`|
|schedule-47|schedule|Next up|Three inset task summaries|No strip, plan.milestones task lists supply state and title|wiring-only|T-1041|`shots/schedule-light-pair.png`|
|schedule-48|schedule|Milestone filters|All, Open, Done|Absent, `LaunchScreen` has plan.milestones and completion status|wiring-only|T-1041|`shots/schedule-light-pair.png`|
|schedule-49|schedule|Move date|136px at `y148`|134px at `y170`|drift|T-1041|`shots/schedule-light-pair.png`|
|schedule-50|schedule|Postpone|Not in header|Extra text action|drift|T-1041|`shots/schedule-light-pair.png`|
|schedule-51|schedule|Countdown value|158 days, Sundays beside it|104 days, smaller suffix|drift|T-1041|`shots/schedule-light-pair.png`|
|schedule-52|schedule|Countdown content|On pace text|Launch window guidance|drift|T-1041|`shots/schedule-light-pair.png`|
|schedule-53|schedule|Sundays|Additional Sunday count|Absent, derive from plan.today and launch.`targetDate`|wiring-only|T-1041|`shots/schedule-light-pair.png`|
|schedule-54|schedule|Category progress|Colored striped bars|Neutral thin tracks|drift|T-1041|`shots/schedule-light-pair.png`|
|schedule-55|schedule|Milestone controls|Section header at `y620`|Header starts below team card|drift|T-1041|`shots/schedule-light-pair.png`|
|current-01|current|Main nav x|345|329|drift|T-1038|`shots/current-light-pair.png`|
|current-02|current|Main nav width|490|587|drift|T-1038|`shots/current-light-pair.png`|
|current-03|current|Main nav gap|2px|normal|drift|T-1038|`shots/current-light-pair.png`|
|current-04|current|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/current-light-pair.png`|
|current-05|current|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/current-light-pair.png`|
|current-06|current|Middle rail y|325|345|drift|T-1038|`shots/current-light-pair.png`|
|current-07|current|Middle rail height|222|170|drift|T-1038|`shots/current-light-pair.png`|
|current-08|current|Utility group x|969|1034|drift|T-1038|`shots/current-light-pair.png`|
|current-09|current|Utility group width|228|178|drift|T-1038|`shots/current-light-pair.png`|
|current-10|current|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/current-light-pair.png`|
|current-11|current|Overview nav x|353|337|drift|T-1038|`shots/current-light-pair.png`|
|current-12|current|Overview nav line height|21.75px|18px|drift|T-1038|`shots/current-light-pair.png`|
|current-13|current|People nav x|445|429|drift|T-1038|`shots/current-light-pair.png`|
|current-14|current|People nav line height|21.75px|18px|drift|T-1038|`shots/current-light-pair.png`|
|current-15|current|Meetings nav x|520|504|drift|T-1038|`shots/current-light-pair.png`|
|current-16|current|Meetings nav line height|21.75px|18px|drift|T-1038|`shots/current-light-pair.png`|
|current-17|current|Tasks nav x|611|692|drift|T-1038|`shots/current-light-pair.png`|
|current-18|current|Tasks nav line height|21.75px|18px|drift|T-1038|`shots/current-light-pair.png`|
|current-19|current|Ministries nav x|677|758|drift|T-1038|`shots/current-light-pair.png`|
|current-20|current|Ministries nav line height|21.75px|18px|drift|T-1038|`shots/current-light-pair.png`|
|current-21|current|Wiki nav x|772|853|drift|T-1038|`shots/current-light-pair.png`|
|current-22|current|Wiki nav line height|21.75px|18px|drift|T-1038|`shots/current-light-pair.png`|
|current-23|current|Notifications nav x|1027|1042|drift|T-1038|`shots/current-light-pair.png`|
|current-24|current|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/current-light-pair.png`|
|current-25|current|Launch nav y|387|355|drift|T-1038|`shots/current-light-pair.png`|
|current-26|current|Plant Intelligence nav y|335|407|drift|T-1038|`shots/current-light-pair.png`|
|current-27|current|Documents nav y|491|459|drift|T-1038|`shots/current-light-pair.png`|
|current-28|current|Guide nav padding|1px 6px|0px|drift|T-1038|`shots/current-light-pair.png`|
|current-29|current|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/current-light-pair.png`|
|current-30|current|Page title width|653|1308|drift|T-1037|`shots/current-light-pair.png`|
|current-31|current|Page title weight|500|400|drift|T-1037|`shots/current-light-pair.png`|
|current-32|current|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/current-dark-pair.png`|
|current-33|current|Subtitle width|653|760|drift|T-1038|`shots/current-light-pair.png`|
|current-34|current|Coach action|Share with coach|No coach-specific share operation in assessment projection|not built yet|Deferred|`shots/current-light-pair.png`|
|current-35|current|Refresh action|Run new assessment beside subtitle|No button here while current, conditional refresh in `OutOfDate`|drift|T-1041|`shots/current-light-pair.png`|
|current-36|current|Tab label|Overview|Assessment|drift|T-1041|`shots/current-light-pair.png`|
|current-37|current|Trends tab|Absent|Inserted after Assessment|drift|T-1041|`shots/current-light-pair.png`|
|current-38|current|Journey tab|Absent|Inserted before Attestations|drift|T-1041|`shots/current-light-pair.png`|
|current-39|current|Attestations badge|Orange count|No count|drift|T-1041|`shots/current-light-pair.png`|
|current-40|current|Phase overview|806px left panel|1308px assessment summary across top|drift|T-1041|`shots/current-light-pair.png`|
|current-41|current|Phase control|Change phase in panel|On Journey|drift|T-1041|`shots/current-light-pair.png`|
|current-42|current|Phase rail|Seven stops with active segment|On separate Journey route|drift|T-1041|`shots/current-light-pair.png`|
|current-43|current|Exit criteria|Five compact tiles below rail|List below factor grid, see `currentCriteria`|drift|T-1041|`shots/current-light-pair.png`|
|current-44|current|Freshness|Date in subtitle|Additional age in summary|drift|T-1041|`shots/current-light-pair.png`|
|current-45|current|Staleness rule|No paragraph|Explanation above focus|drift|T-1041|`shots/current-light-pair.png`|
|current-46|current|Hero x|932|106|drift|T-1041|`shots/current-light-pair.png`|
|current-47|current|Hero y|283|428|drift|T-1041|`shots/current-light-pair.png`|
|current-48|current|Hero width|467px|751px|drift|T-1041|`shots/current-light-pair.png`|
|current-49|current|Hero height|382px|304px|drift|T-1041|`shots/current-light-pair.png`|
|current-50|current|Hero kicker|Wand beside Top finding|Plain Main focus pill|drift|T-1041|`shots/current-light-pair.png`|
|current-51|current|Hero index|1 of 4|Severity at upper right|drift|T-1041|`shots/current-light-pair.png`|
|current-52|current|Hero metric|Large numeral with day suffix|No separate metric, assessment citation evidence exposes vision.`daysSince` for this finding|wiring-only|T-1041|`shots/current-light-pair.png`|
|current-53|current|Headline x|962|136|drift|T-1041|`shots/current-light-pair.png`|
|current-54|current|Headline y|447|506|drift|T-1041|`shots/current-light-pair.png`|
|current-55|current|Headline width|407px|440px|drift|T-1041|`shots/current-light-pair.png`|
|current-56|current|Disclosure|No sharing line|Concern visibility note|drift|T-1041|`shots/current-light-pair.png`|
|current-57|current|People action|Filtered people button|No group shortcut on this fact|drift|T-1041|`shots/current-light-pair.png`|
|current-58|current|Evidence action|Why this with light fill|Dark button named for cited fact|drift|T-1041|`shots/current-light-pair.png`|
|current-59|current|Rating|No thumbs|Useful and Not useful below citation|drift|T-1041|`shots/current-light-pair.png`|
|current-60|current|Secondary findings|No adjacent panel|Two stacked findings on right|drift|T-1041|`shots/current-light-pair.png`|
|current-61|current|Secondary citations|No controls|One citation per item|drift|T-1041|`shots/current-light-pair.png`|
|current-62|current|Secondary ratings|No controls|Independent pair on each item|drift|T-1041|`shots/current-light-pair.png`|
|current-63|current|Factor title|Visible at `y695`|Below fold at document `y1299`|drift|T-1041|`shots/current-light-pair.png`|
|`currentFactors`-01|`currentFactors`|Main nav x|352|329|drift|T-1038|`shots/currentFactors-light-pair.png`|
|`currentFactors`-02|`currentFactors`|Main nav width|490|587|drift|T-1038|`shots/currentFactors-light-pair.png`|
|`currentFactors`-03|`currentFactors`|Main nav gap|2px|normal|drift|T-1038|`shots/currentFactors-light-pair.png`|
|`currentFactors`-04|`currentFactors`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/currentFactors-light-pair.png`|
|`currentFactors`-05|`currentFactors`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/currentFactors-light-pair.png`|
|`currentFactors`-06|`currentFactors`|Middle rail y|325|345|drift|T-1038|`shots/currentFactors-light-pair.png`|
|`currentFactors`-07|`currentFactors`|Middle rail height|222|170|drift|T-1038|`shots/currentFactors-light-pair.png`|
|`currentFactors`-08|`currentFactors`|Utility group x|984|1034|drift|T-1038|`shots/currentFactors-light-pair.png`|
|`currentFactors`-09|`currentFactors`|Utility group width|228|178|drift|T-1038|`shots/currentFactors-light-pair.png`|
|`currentFactors`-10|`currentFactors`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/currentFactors-light-pair.png`|
|`currentFactors`-11|`currentFactors`|Overview nav x|360|337|drift|T-1038|`shots/currentFactors-light-pair.png`|
|`currentFactors`-12|`currentFactors`|Overview nav line height|21.75px|18px|drift|T-1038|`shots/currentFactors-light-pair.png`|
|`currentFactors`-13|`currentFactors`|People nav x|453|429|drift|T-1038|`shots/currentFactors-light-pair.png`|
|`currentFactors`-14|`currentFactors`|People nav line height|21.75px|18px|drift|T-1038|`shots/currentFactors-light-pair.png`|
|`currentFactors`-15|`currentFactors`|Meetings nav x|528|504|drift|T-1038|`shots/currentFactors-light-pair.png`|
|`currentFactors`-16|`currentFactors`|Meetings nav line height|21.75px|18px|drift|T-1038|`shots/currentFactors-light-pair.png`|
|`currentFactors`-17|`currentFactors`|Tasks nav x|619|692|drift|T-1038|`shots/currentFactors-light-pair.png`|
|`currentFactors`-18|`currentFactors`|Tasks nav line height|21.75px|18px|drift|T-1038|`shots/currentFactors-light-pair.png`|
|`currentFactors`-19|`currentFactors`|Ministries nav x|685|758|drift|T-1038|`shots/currentFactors-light-pair.png`|
|`currentFactors`-20|`currentFactors`|Ministries nav line height|21.75px|18px|drift|T-1038|`shots/currentFactors-light-pair.png`|
|`currentFactors`-21|`currentFactors`|Wiki nav x|779|853|drift|T-1038|`shots/currentFactors-light-pair.png`|
|`currentFactors`-22|`currentFactors`|Wiki nav line height|21.75px|18px|drift|T-1038|`shots/currentFactors-light-pair.png`|
|`currentFactors`-23|`currentFactors`|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/currentFactors-light-pair.png`|
|`currentFactors`-24|`currentFactors`|Launch nav y|387|355|drift|T-1038|`shots/currentFactors-light-pair.png`|
|`currentFactors`-25|`currentFactors`|Plant Intelligence nav y|335|407|drift|T-1038|`shots/currentFactors-light-pair.png`|
|`currentFactors`-26|`currentFactors`|Documents nav y|491|459|drift|T-1038|`shots/currentFactors-light-pair.png`|
|`currentFactors`-27|`currentFactors`|Guide nav padding|1px 6px|0px|drift|T-1038|`shots/currentFactors-light-pair.png`|
|`currentFactors`-28|`currentFactors`|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/currentFactors-light-pair.png`|
|`currentFactors`-29|`currentFactors`|Strengths|No separate panel above grid|Full-width card at `y281`|drift|T-1041|`shots/currentFactors-light-pair.png`|
|`currentFactors`-30|`currentFactors`|Changes|No separate panel above grid|Full-width card at `y444`|drift|T-1041|`shots/currentFactors-light-pair.png`|
|`currentFactors`-31|`currentFactors`|Factor heading size|26px at `y695` in `shots/Dintel-light.png`, above visible area here|18px at `y589`|drift|T-1041|`shots/currentFactors-light-pair.png`|
|`currentFactors`-32|`currentFactors`|Factor heading line height|37.7px in `shots/Dintel-light.png`|26.1px|drift|T-1041|`shots/currentFactors-light-pair.png`|
|`currentFactors`-33|`currentFactors`|Legend|Four standing chips visible in `shots/Dintel-light.png`, scrolled out here|Right-aligned sentence|drift|T-1041|`shots/currentFactors-light-pair.png`|
|`currentFactors`-34|`currentFactors`|Grid y|36, first row partly behind fixed header|629|drift|T-1041|`shots/currentFactors-light-pair.png`|
|`currentFactors`-35|`currentFactors`|Column gap|20px|16px|drift|T-1041|`shots/currentFactors-light-pair.png`|
|`currentFactors`-36|`currentFactors`|Vision width|312px|315px|drift|T-1041|`shots/currentFactors-light-pair.png`|
|`currentFactors`-37|`currentFactors`|Vision height|176px|228px|drift|T-1041|`shots/currentFactors-light-pair.png`|
|`currentFactors`-38|`currentFactors`|Vision label x|169, partly obscured by header, see `shots/Dintel-light.png`|125|drift|T-1041|`shots/currentFactors-light-pair.png`|
|`currentFactors`-39|`currentFactors`|Vision label placement|Beside icon|Below icon|drift|T-1041|`shots/currentFactors-light-pair.png`|
|`currentFactors`-40|`currentFactors`|Factor content|Narrative with benchmark|Fact labels with bold values|drift|T-1041|`shots/currentFactors-light-pair.png`|
|`currentFactors`-41|`currentFactors`|Scale|Four short bars|No segmented scale|drift|T-1041|`shots/currentFactors-light-pair.png`|
|`currentFactors`-42|`currentFactors`|Evidence footer|Measured with icon|Plain label and point count|drift|T-1041|`shots/currentFactors-light-pair.png`|
|`currentFactors`-43|`currentFactors`|Suggested steps|Three action rows under grid|No equivalent below factors, see `currentEnd`|drift|T-1041|`shots/currentFactors-light-pair.png`|
|`currentFactors`-44|`currentFactors`|Reading guide|Companion card beside steps|Inline guidance above factors|drift|T-1041|`shots/currentFactors-light-pair.png`|
|changes-01|changes|Main nav x|352|329|drift|T-1038|`shots/changes-light-pair.png`|
|changes-02|changes|Main nav width|490|587|drift|T-1038|`shots/changes-light-pair.png`|
|changes-03|changes|Main nav gap|2px|normal|drift|T-1038|`shots/changes-light-pair.png`|
|changes-04|changes|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/changes-light-pair.png`|
|changes-05|changes|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/changes-light-pair.png`|
|changes-06|changes|Middle rail y|325|345|drift|T-1038|`shots/changes-light-pair.png`|
|changes-07|changes|Middle rail height|222|170|drift|T-1038|`shots/changes-light-pair.png`|
|changes-08|changes|Utility group x|984|1034|drift|T-1038|`shots/changes-light-pair.png`|
|changes-09|changes|Utility group width|228|178|drift|T-1038|`shots/changes-light-pair.png`|
|changes-10|changes|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/changes-light-pair.png`|
|changes-11|changes|Overview nav x|360|337|drift|T-1038|`shots/changes-light-pair.png`|
|changes-12|changes|Overview nav line height|21.75px|18px|drift|T-1038|`shots/changes-light-pair.png`|
|changes-13|changes|People nav x|453|429|drift|T-1038|`shots/changes-light-pair.png`|
|changes-14|changes|People nav line height|21.75px|18px|drift|T-1038|`shots/changes-light-pair.png`|
|changes-15|changes|Meetings nav x|528|504|drift|T-1038|`shots/changes-light-pair.png`|
|changes-16|changes|Meetings nav line height|21.75px|18px|drift|T-1038|`shots/changes-light-pair.png`|
|changes-17|changes|Tasks nav x|619|692|drift|T-1038|`shots/changes-light-pair.png`|
|changes-18|changes|Tasks nav line height|21.75px|18px|drift|T-1038|`shots/changes-light-pair.png`|
|changes-19|changes|Ministries nav x|685|758|drift|T-1038|`shots/changes-light-pair.png`|
|changes-20|changes|Ministries nav line height|21.75px|18px|drift|T-1038|`shots/changes-light-pair.png`|
|changes-21|changes|Wiki nav x|779|853|drift|T-1038|`shots/changes-light-pair.png`|
|changes-22|changes|Wiki nav line height|21.75px|18px|drift|T-1038|`shots/changes-light-pair.png`|
|changes-23|changes|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/changes-light-pair.png`|
|changes-24|changes|Launch nav y|387|355|drift|T-1038|`shots/changes-light-pair.png`|
|changes-25|changes|Plant Intelligence nav y|335|407|drift|T-1038|`shots/changes-light-pair.png`|
|changes-26|changes|Documents nav y|491|459|drift|T-1038|`shots/changes-light-pair.png`|
|changes-27|changes|Guide nav padding|1px 6px|0px|drift|T-1038|`shots/changes-light-pair.png`|
|changes-28|changes|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/changes-light-pair.png`|
|changes-29|changes|Factor grid|First row partially obscured and second row fully visible|Cards below viewport|drift|T-1041|`shots/changes-light-pair.png`|
|changes-30|changes|Supporting concerns|No list above factors|Two rated concerns at upper right|drift|T-1041|`shots/changes-light-pair.png`|
|changes-31|changes|Strength|No separate panel|Full-width panel at `y394`|drift|T-1041|`shots/changes-light-pair.png`|
|changes-32|changes|Positive evidence|No citation under strengths|Inline measured fact button|drift|T-1041|`shots/changes-light-pair.png`|
|changes-33|changes|Positive rating|No controls|Thumbs before change panel|drift|T-1041|`shots/changes-light-pair.png`|
|changes-34|changes|Change table|No separate change table|Full-width panel at `y687`|drift|T-1041|`shots/changes-light-pair.png`|
|changes-35|changes|Previous value|No comparison column|Dated column before current value|drift|T-1041|`shots/changes-light-pair.png`|
|changes-36|changes|Suggested actions|Three rows in lower left|No adjacent actions|drift|T-1041|`shots/changes-light-pair.png`|
|changes-37|changes|Reading guide|Lower right companion panel|No guide alongside change table|drift|T-1041|`shots/changes-light-pair.png`|
|retracted-01|retracted|Main nav x|345|322|drift|T-1038|`shots/retracted-light-pair.png`|
|retracted-02|retracted|Main nav width|490|587|drift|T-1038|`shots/retracted-light-pair.png`|
|retracted-03|retracted|Main nav gap|2px|normal|drift|T-1038|`shots/retracted-light-pair.png`|
|retracted-04|retracted|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/retracted-light-pair.png`|
|retracted-05|retracted|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/retracted-light-pair.png`|
|retracted-06|retracted|Middle rail y|325|345|drift|T-1038|`shots/retracted-light-pair.png`|
|retracted-07|retracted|Middle rail height|222|170|drift|T-1038|`shots/retracted-light-pair.png`|
|retracted-08|retracted|Utility group x|969|1019|drift|T-1038|`shots/retracted-light-pair.png`|
|retracted-09|retracted|Utility group width|228|178|drift|T-1038|`shots/retracted-light-pair.png`|
|retracted-10|retracted|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/retracted-light-pair.png`|
|retracted-11|retracted|Overview nav x|353|330|drift|T-1038|`shots/retracted-light-pair.png`|
|retracted-12|retracted|Overview nav line height|21.75px|18px|drift|T-1038|`shots/retracted-light-pair.png`|
|retracted-13|retracted|People nav x|445|422|drift|T-1038|`shots/retracted-light-pair.png`|
|retracted-14|retracted|People nav line height|21.75px|18px|drift|T-1038|`shots/retracted-light-pair.png`|
|retracted-15|retracted|Meetings nav x|520|497|drift|T-1038|`shots/retracted-light-pair.png`|
|retracted-16|retracted|Meetings nav line height|21.75px|18px|drift|T-1038|`shots/retracted-light-pair.png`|
|retracted-17|retracted|Tasks nav x|611|685|drift|T-1038|`shots/retracted-light-pair.png`|
|retracted-18|retracted|Tasks nav line height|21.75px|18px|drift|T-1038|`shots/retracted-light-pair.png`|
|retracted-19|retracted|Ministries nav x|677|750|drift|T-1038|`shots/retracted-light-pair.png`|
|retracted-20|retracted|Ministries nav line height|21.75px|18px|drift|T-1038|`shots/retracted-light-pair.png`|
|retracted-21|retracted|Wiki nav x|772|845|drift|T-1038|`shots/retracted-light-pair.png`|
|retracted-22|retracted|Wiki nav line height|21.75px|18px|drift|T-1038|`shots/retracted-light-pair.png`|
|retracted-23|retracted|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/retracted-light-pair.png`|
|retracted-24|retracted|Launch nav y|387|355|drift|T-1038|`shots/retracted-light-pair.png`|
|retracted-25|retracted|Plant Intelligence nav y|335|407|drift|T-1038|`shots/retracted-light-pair.png`|
|retracted-26|retracted|Documents nav y|491|459|drift|T-1038|`shots/retracted-light-pair.png`|
|retracted-27|retracted|Guide nav padding|1px 6px|0px|drift|T-1038|`shots/retracted-light-pair.png`|
|retracted-28|retracted|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/retracted-light-pair.png`|
|retracted-29|retracted|Page title width|690|1037|drift|T-1037|`shots/retracted-light-pair.png`|
|retracted-30|retracted|Page title weight|500|400|drift|T-1037|`shots/retracted-light-pair.png`|
|retracted-31|retracted|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/retracted-dark-pair.png`|
|retracted-32|retracted|Subtitle width|690|760|drift|T-1038|`shots/retracted-light-pair.png`|
|retracted-33|retracted|Overview tab|Overview|Assessment|drift|T-1041|`shots/retracted-light-pair.png`|
|retracted-34|retracted|Trend navigation|Absent|Trends|drift|T-1041|`shots/retracted-light-pair.png`|
|retracted-35|retracted|Phase navigation|Absent|Journey|drift|T-1041|`shots/retracted-light-pair.png`|
|retracted-36|retracted|Attestation tab x|203|385|drift|T-1041|`shots/retracted-light-pair.png`|
|retracted-37|retracted|Counter label|Attestations|Signals|drift|T-1041|`shots/retracted-light-pair.png`|
|retracted-38|retracted|Counter width|308px|311px|drift|T-1041|`shots/retracted-light-pair.png`|
|retracted-39|retracted|Counter height|139px|117px|drift|T-1041|`shots/retracted-light-pair.png`|
|retracted-40|retracted|Counter gap|20px|16px|drift|T-1041|`shots/retracted-light-pair.png`|
|retracted-41|retracted|Renewal total|Amber numeral|Neutral numeral at zero|drift|T-1041|`shots/retracted-light-pair.png`|
|retracted-42|retracted|Unanswered total|Amber numeral|Ink numeral|drift|T-1041|`shots/retracted-light-pair.png`|
|retracted-43|retracted|Prayer line height|21.6px|26.1px|drift|T-1041|`shots/retracted-light-pair.png`|
|retracted-44|retracted|Prayer heading y|446|421|drift|T-1041|`shots/retracted-light-pair.png`|
|retracted-45|retracted|Prayer rows|Tall with context lines|Compact for unanswered items|drift|T-1041|`shots/retracted-light-pair.png`|
|retracted-46|retracted|Source links|Ministries and Meetings under labels|No matching under-row links|drift|T-1041|`shots/retracted-light-pair.png`|
|retracted-47|retracted|Answer controls|Update or Renew on saved entries|Dark Answer on missing entries, Update after save|drift|T-1041|`shots/retracted-light-pair.png`|
|retracted-48|retracted|Generosity heading|Below `y850`|Enters viewport sooner|drift|T-1041|`shots/retracted-light-pair.png`|
|att-01|att|Main nav x|345|322|drift|T-1038|`shots/att-light-pair.png`|
|att-02|att|Main nav width|490|587|drift|T-1038|`shots/att-light-pair.png`|
|att-03|att|Main nav gap|2px|normal|drift|T-1038|`shots/att-light-pair.png`|
|att-04|att|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/att-light-pair.png`|
|att-05|att|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/att-light-pair.png`|
|att-06|att|Middle rail y|325|345|drift|T-1038|`shots/att-light-pair.png`|
|att-07|att|Middle rail height|222|170|drift|T-1038|`shots/att-light-pair.png`|
|att-08|att|Utility group x|969|1019|drift|T-1038|`shots/att-light-pair.png`|
|att-09|att|Utility group width|228|178|drift|T-1038|`shots/att-light-pair.png`|
|att-10|att|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/att-light-pair.png`|
|att-11|att|Overview nav x|353|330|drift|T-1038|`shots/att-light-pair.png`|
|att-12|att|Overview nav line height|21.75px|18px|drift|T-1038|`shots/att-light-pair.png`|
|att-13|att|People nav x|445|422|drift|T-1038|`shots/att-light-pair.png`|
|att-14|att|People nav line height|21.75px|18px|drift|T-1038|`shots/att-light-pair.png`|
|att-15|att|Meetings nav x|520|497|drift|T-1038|`shots/att-light-pair.png`|
|att-16|att|Meetings nav line height|21.75px|18px|drift|T-1038|`shots/att-light-pair.png`|
|att-17|att|Tasks nav x|611|685|drift|T-1038|`shots/att-light-pair.png`|
|att-18|att|Tasks nav line height|21.75px|18px|drift|T-1038|`shots/att-light-pair.png`|
|att-19|att|Ministries nav x|677|750|drift|T-1038|`shots/att-light-pair.png`|
|att-20|att|Ministries nav line height|21.75px|18px|drift|T-1038|`shots/att-light-pair.png`|
|att-21|att|Wiki nav x|772|845|drift|T-1038|`shots/att-light-pair.png`|
|att-22|att|Wiki nav line height|21.75px|18px|drift|T-1038|`shots/att-light-pair.png`|
|att-23|att|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/att-light-pair.png`|
|att-24|att|Launch nav y|387|355|drift|T-1038|`shots/att-light-pair.png`|
|att-25|att|Plant Intelligence nav y|335|407|drift|T-1038|`shots/att-light-pair.png`|
|att-26|att|Documents nav y|491|459|drift|T-1038|`shots/att-light-pair.png`|
|att-27|att|Guide nav padding|1px 6px|0px|drift|T-1038|`shots/att-light-pair.png`|
|att-28|att|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/att-light-pair.png`|
|att-29|att|Page title width|690|1037|drift|T-1037|`shots/att-light-pair.png`|
|att-30|att|Page title weight|500|400|drift|T-1037|`shots/att-light-pair.png`|
|att-31|att|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/att-dark-pair.png`|
|att-32|att|Subtitle width|690|760|drift|T-1038|`shots/att-light-pair.png`|
|att-33|att|Overview tab|Overview|Assessment|drift|T-1041|`shots/att-light-pair.png`|
|att-34|att|Trend navigation|Absent|Trends|drift|T-1041|`shots/att-light-pair.png`|
|att-35|att|Phase navigation|Absent|Journey|drift|T-1041|`shots/att-light-pair.png`|
|att-36|att|Attestation tab x|203|385|drift|T-1041|`shots/att-light-pair.png`|
|att-37|att|Counter label|Attestations|Signals|drift|T-1041|`shots/att-light-pair.png`|
|att-38|att|Counter width|308px|311px|drift|T-1041|`shots/att-light-pair.png`|
|att-39|att|Counter height|139px|117px|drift|T-1041|`shots/att-light-pair.png`|
|att-40|att|Counter gap|20px|16px|drift|T-1041|`shots/att-light-pair.png`|
|att-41|att|Renewal total|Amber numeral|Neutral numeral at zero|drift|T-1041|`shots/att-light-pair.png`|
|att-42|att|Unanswered total|Amber numeral|Ink numeral|drift|T-1041|`shots/att-light-pair.png`|
|att-43|att|Prayer line height|21.6px|26.1px|drift|T-1041|`shots/att-light-pair.png`|
|att-44|att|Prayer heading y|446|421|drift|T-1041|`shots/att-light-pair.png`|
|att-45|att|Prayer rows|Tall with context lines|Compact for unanswered items|drift|T-1041|`shots/att-light-pair.png`|
|att-46|att|Source links|Ministries and Meetings under labels|No matching under-row links|drift|T-1041|`shots/att-light-pair.png`|
|att-47|att|Answer controls|Update or Renew on saved entries|Dark Answer on missing entries, Update after save|drift|T-1041|`shots/att-light-pair.png`|
|att-48|att|Generosity heading|Below `y850`|Enters viewport sooner|drift|T-1041|`shots/att-light-pair.png`|
|`ownerAtt`-01|`ownerAtt`|Main nav x|345|322|drift|T-1038|`shots/ownerAtt-light-pair.png`|
|`ownerAtt`-02|`ownerAtt`|Main nav width|490|587|drift|T-1038|`shots/ownerAtt-light-pair.png`|
|`ownerAtt`-03|`ownerAtt`|Main nav gap|2px|normal|drift|T-1038|`shots/ownerAtt-light-pair.png`|
|`ownerAtt`-04|`ownerAtt`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/ownerAtt-light-pair.png`|
|`ownerAtt`-05|`ownerAtt`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/ownerAtt-light-pair.png`|
|`ownerAtt`-06|`ownerAtt`|Middle rail y|325|345|drift|T-1038|`shots/ownerAtt-light-pair.png`|
|`ownerAtt`-07|`ownerAtt`|Middle rail height|222|170|drift|T-1038|`shots/ownerAtt-light-pair.png`|
|`ownerAtt`-08|`ownerAtt`|Utility group x|969|1019|drift|T-1038|`shots/ownerAtt-light-pair.png`|
|`ownerAtt`-09|`ownerAtt`|Utility group width|228|178|drift|T-1038|`shots/ownerAtt-light-pair.png`|
|`ownerAtt`-10|`ownerAtt`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/ownerAtt-light-pair.png`|
|`ownerAtt`-11|`ownerAtt`|Overview nav x|353|330|drift|T-1038|`shots/ownerAtt-light-pair.png`|
|`ownerAtt`-12|`ownerAtt`|Overview nav line height|21.75px|18px|drift|T-1038|`shots/ownerAtt-light-pair.png`|
|`ownerAtt`-13|`ownerAtt`|People nav x|445|422|drift|T-1038|`shots/ownerAtt-light-pair.png`|
|`ownerAtt`-14|`ownerAtt`|People nav line height|21.75px|18px|drift|T-1038|`shots/ownerAtt-light-pair.png`|
|`ownerAtt`-15|`ownerAtt`|Meetings nav x|520|497|drift|T-1038|`shots/ownerAtt-light-pair.png`|
|`ownerAtt`-16|`ownerAtt`|Meetings nav line height|21.75px|18px|drift|T-1038|`shots/ownerAtt-light-pair.png`|
|`ownerAtt`-17|`ownerAtt`|Tasks nav x|611|685|drift|T-1038|`shots/ownerAtt-light-pair.png`|
|`ownerAtt`-18|`ownerAtt`|Tasks nav line height|21.75px|18px|drift|T-1038|`shots/ownerAtt-light-pair.png`|
|`ownerAtt`-19|`ownerAtt`|Ministries nav x|677|750|drift|T-1038|`shots/ownerAtt-light-pair.png`|
|`ownerAtt`-20|`ownerAtt`|Ministries nav line height|21.75px|18px|drift|T-1038|`shots/ownerAtt-light-pair.png`|
|`ownerAtt`-21|`ownerAtt`|Wiki nav x|772|845|drift|T-1038|`shots/ownerAtt-light-pair.png`|
|`ownerAtt`-22|`ownerAtt`|Wiki nav line height|21.75px|18px|drift|T-1038|`shots/ownerAtt-light-pair.png`|
|`ownerAtt`-23|`ownerAtt`|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/ownerAtt-light-pair.png`|
|`ownerAtt`-24|`ownerAtt`|Launch nav y|387|355|drift|T-1038|`shots/ownerAtt-light-pair.png`|
|`ownerAtt`-25|`ownerAtt`|Plant Intelligence nav y|335|407|drift|T-1038|`shots/ownerAtt-light-pair.png`|
|`ownerAtt`-26|`ownerAtt`|Documents nav y|491|459|drift|T-1038|`shots/ownerAtt-light-pair.png`|
|`ownerAtt`-27|`ownerAtt`|Guide nav padding|1px 6px|0px|drift|T-1038|`shots/ownerAtt-light-pair.png`|
|`ownerAtt`-28|`ownerAtt`|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/ownerAtt-light-pair.png`|
|`ownerAtt`-29|`ownerAtt`|Page title width|690|1037|drift|T-1037|`shots/ownerAtt-light-pair.png`|
|`ownerAtt`-30|`ownerAtt`|Page title weight|500|400|drift|T-1037|`shots/ownerAtt-light-pair.png`|
|`ownerAtt`-31|`ownerAtt`|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/ownerAtt-dark-pair.png`|
|`ownerAtt`-32|`ownerAtt`|Subtitle width|690|760|drift|T-1038|`shots/ownerAtt-light-pair.png`|
|`ownerAtt`-33|`ownerAtt`|Overview tab|Overview|Assessment|drift|T-1041|`shots/ownerAtt-light-pair.png`|
|`ownerAtt`-34|`ownerAtt`|Trend navigation|Absent|Trends|drift|T-1041|`shots/ownerAtt-light-pair.png`|
|`ownerAtt`-35|`ownerAtt`|Phase navigation|Absent|Journey|drift|T-1041|`shots/ownerAtt-light-pair.png`|
|`ownerAtt`-36|`ownerAtt`|Attestation tab x|203|385|drift|T-1041|`shots/ownerAtt-light-pair.png`|
|`ownerAtt`-37|`ownerAtt`|Counter label|Attestations|Signals|drift|T-1041|`shots/ownerAtt-light-pair.png`|
|`ownerAtt`-38|`ownerAtt`|Counter width|308px|311px|drift|T-1041|`shots/ownerAtt-light-pair.png`|
|`ownerAtt`-39|`ownerAtt`|Counter height|139px|117px|drift|T-1041|`shots/ownerAtt-light-pair.png`|
|`ownerAtt`-40|`ownerAtt`|Counter gap|20px|16px|drift|T-1041|`shots/ownerAtt-light-pair.png`|
|`ownerAtt`-41|`ownerAtt`|Renewal total|Amber numeral|Neutral numeral at zero|drift|T-1041|`shots/ownerAtt-light-pair.png`|
|`ownerAtt`-42|`ownerAtt`|Unanswered total|Amber numeral|Ink numeral|drift|T-1041|`shots/ownerAtt-light-pair.png`|
|`ownerAtt`-43|`ownerAtt`|Prayer line height|21.6px|26.1px|drift|T-1041|`shots/ownerAtt-light-pair.png`|
|`ownerAtt`-44|`ownerAtt`|Prayer heading y|446|421|drift|T-1041|`shots/ownerAtt-light-pair.png`|
|`ownerAtt`-45|`ownerAtt`|Prayer rows|Tall with context lines|Compact for unanswered items|drift|T-1041|`shots/ownerAtt-light-pair.png`|
|`ownerAtt`-46|`ownerAtt`|Source links|Ministries and Meetings under labels|No matching under-row links|drift|T-1041|`shots/ownerAtt-light-pair.png`|
|`ownerAtt`-47|`ownerAtt`|Answer controls|Update or Renew on saved entries|Dark Answer on missing entries, Update after save|drift|T-1041|`shots/ownerAtt-light-pair.png`|
|`ownerAtt`-48|`ownerAtt`|Generosity heading|Below `y850`|Enters viewport sooner|drift|T-1041|`shots/ownerAtt-light-pair.png`|
|`attAdmin`-01|`attAdmin`|Main nav x|345|332|drift|T-1038|`shots/attAdmin-light-pair.png`|
|`attAdmin`-02|`attAdmin`|Main nav width|490|587|drift|T-1038|`shots/attAdmin-light-pair.png`|
|`attAdmin`-03|`attAdmin`|Main nav gap|2px|normal|drift|T-1038|`shots/attAdmin-light-pair.png`|
|`attAdmin`-04|`attAdmin`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/attAdmin-light-pair.png`|
|`attAdmin`-05|`attAdmin`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/attAdmin-light-pair.png`|
|`attAdmin`-06|`attAdmin`|Middle rail y|325|345|drift|T-1038|`shots/attAdmin-light-pair.png`|
|`attAdmin`-07|`attAdmin`|Middle rail height|222|170|drift|T-1038|`shots/attAdmin-light-pair.png`|
|`attAdmin`-08|`attAdmin`|Utility group x|969|1040|drift|T-1038|`shots/attAdmin-light-pair.png`|
|`attAdmin`-09|`attAdmin`|Utility group width|228|178|drift|T-1038|`shots/attAdmin-light-pair.png`|
|`attAdmin`-10|`attAdmin`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/attAdmin-light-pair.png`|
|`attAdmin`-11|`attAdmin`|Overview nav x|353|340|drift|T-1038|`shots/attAdmin-light-pair.png`|
|`attAdmin`-12|`attAdmin`|Overview nav line height|21.75px|18px|drift|T-1038|`shots/attAdmin-light-pair.png`|
|`attAdmin`-13|`attAdmin`|People nav x|445|432|drift|T-1038|`shots/attAdmin-light-pair.png`|
|`attAdmin`-14|`attAdmin`|People nav line height|21.75px|18px|drift|T-1038|`shots/attAdmin-light-pair.png`|
|`attAdmin`-15|`attAdmin`|Meetings nav x|520|507|drift|T-1038|`shots/attAdmin-light-pair.png`|
|`attAdmin`-16|`attAdmin`|Meetings nav line height|21.75px|18px|drift|T-1038|`shots/attAdmin-light-pair.png`|
|`attAdmin`-17|`attAdmin`|Tasks nav x|611|695|drift|T-1038|`shots/attAdmin-light-pair.png`|
|`attAdmin`-18|`attAdmin`|Tasks nav line height|21.75px|18px|drift|T-1038|`shots/attAdmin-light-pair.png`|
|`attAdmin`-19|`attAdmin`|Ministries nav x|677|761|drift|T-1038|`shots/attAdmin-light-pair.png`|
|`attAdmin`-20|`attAdmin`|Ministries nav line height|21.75px|18px|drift|T-1038|`shots/attAdmin-light-pair.png`|
|`attAdmin`-21|`attAdmin`|Wiki nav x|772|856|drift|T-1038|`shots/attAdmin-light-pair.png`|
|`attAdmin`-22|`attAdmin`|Wiki nav line height|21.75px|18px|drift|T-1038|`shots/attAdmin-light-pair.png`|
|`attAdmin`-23|`attAdmin`|Notifications nav x|1027|1048|drift|T-1038|`shots/attAdmin-light-pair.png`|
|`attAdmin`-24|`attAdmin`|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/attAdmin-light-pair.png`|
|`attAdmin`-25|`attAdmin`|Launch nav y|387|355|drift|T-1038|`shots/attAdmin-light-pair.png`|
|`attAdmin`-26|`attAdmin`|Plant Intelligence nav y|335|407|drift|T-1038|`shots/attAdmin-light-pair.png`|
|`attAdmin`-27|`attAdmin`|Documents nav y|491|459|drift|T-1038|`shots/attAdmin-light-pair.png`|
|`attAdmin`-28|`attAdmin`|Guide nav padding|1px 6px|0px|drift|T-1038|`shots/attAdmin-light-pair.png`|
|`attAdmin`-29|`attAdmin`|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/attAdmin-light-pair.png`|
|`attAdmin`-30|`attAdmin`|Page title width|690|1037|drift|T-1037|`shots/attAdmin-light-pair.png`|
|`attAdmin`-31|`attAdmin`|Page title weight|500|400|drift|T-1037|`shots/attAdmin-light-pair.png`|
|`attAdmin`-32|`attAdmin`|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/attAdmin-dark-pair.png`|
|`attAdmin`-33|`attAdmin`|Subtitle width|690|760|drift|T-1038|`shots/attAdmin-light-pair.png`|
|`attAdmin`-34|`attAdmin`|Overview tab|Overview|Assessment|drift|T-1041|`shots/attAdmin-light-pair.png`|
|`attAdmin`-35|`attAdmin`|Trend navigation|Absent|Trends|drift|T-1041|`shots/attAdmin-light-pair.png`|
|`attAdmin`-36|`attAdmin`|Phase navigation|Absent|Journey|drift|T-1041|`shots/attAdmin-light-pair.png`|
|`attAdmin`-37|`attAdmin`|Attestation tab x|203|385|drift|T-1041|`shots/attAdmin-light-pair.png`|
|`attAdmin`-38|`attAdmin`|Counter label|Attestations|Signals|drift|T-1041|`shots/attAdmin-light-pair.png`|
|`attAdmin`-39|`attAdmin`|Counter width|308px|311px|drift|T-1041|`shots/attAdmin-light-pair.png`|
|`attAdmin`-40|`attAdmin`|Counter height|139px|117px|drift|T-1041|`shots/attAdmin-light-pair.png`|
|`attAdmin`-41|`attAdmin`|Counter gap|20px|16px|drift|T-1041|`shots/attAdmin-light-pair.png`|
|`attAdmin`-42|`attAdmin`|Renewal total|Amber numeral|Neutral numeral at zero|drift|T-1041|`shots/attAdmin-light-pair.png`|
|`attAdmin`-43|`attAdmin`|Unanswered total|Amber numeral|Ink numeral|drift|T-1041|`shots/attAdmin-light-pair.png`|
|`attAdmin`-44|`attAdmin`|Prayer line height|21.6px|26.1px|drift|T-1041|`shots/attAdmin-light-pair.png`|
|`attAdmin`-45|`attAdmin`|Prayer heading y|446|421|drift|T-1041|`shots/attAdmin-light-pair.png`|
|`attAdmin`-46|`attAdmin`|Prayer rows|Tall with context lines|Compact for unanswered items|drift|T-1041|`shots/attAdmin-light-pair.png`|
|`attAdmin`-47|`attAdmin`|Source links|Ministries and Meetings under labels|No matching under-row links|drift|T-1041|`shots/attAdmin-light-pair.png`|
|`attAdmin`-48|`attAdmin`|Answer controls|Update or Renew on saved entries|Dark Answer on missing entries, Update after save|drift|T-1041|`shots/attAdmin-light-pair.png`|
|`attAdmin`-49|`attAdmin`|Generosity heading|Below `y850`|Enters viewport sooner|drift|T-1041|`shots/attAdmin-light-pair.png`|
|yes-01|yes|Main nav x|345|322|drift|T-1038|`shots/yes-light-pair.png`|
|yes-02|yes|Main nav width|490|587|drift|T-1038|`shots/yes-light-pair.png`|
|yes-03|yes|Main nav gap|2px|normal|drift|T-1038|`shots/yes-light-pair.png`|
|yes-04|yes|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/yes-light-pair.png`|
|yes-05|yes|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/yes-light-pair.png`|
|yes-06|yes|Middle rail y|325|345|drift|T-1038|`shots/yes-light-pair.png`|
|yes-07|yes|Middle rail height|222|170|drift|T-1038|`shots/yes-light-pair.png`|
|yes-08|yes|Utility group x|969|1019|drift|T-1038|`shots/yes-light-pair.png`|
|yes-09|yes|Utility group width|228|178|drift|T-1038|`shots/yes-light-pair.png`|
|yes-10|yes|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/yes-light-pair.png`|
|yes-11|yes|Overview nav x|353|330|drift|T-1038|`shots/yes-light-pair.png`|
|yes-12|yes|Overview nav line height|21.75px|18px|drift|T-1038|`shots/yes-light-pair.png`|
|yes-13|yes|People nav x|445|422|drift|T-1038|`shots/yes-light-pair.png`|
|yes-14|yes|People nav line height|21.75px|18px|drift|T-1038|`shots/yes-light-pair.png`|
|yes-15|yes|Meetings nav x|520|497|drift|T-1038|`shots/yes-light-pair.png`|
|yes-16|yes|Meetings nav line height|21.75px|18px|drift|T-1038|`shots/yes-light-pair.png`|
|yes-17|yes|Tasks nav x|611|685|drift|T-1038|`shots/yes-light-pair.png`|
|yes-18|yes|Tasks nav line height|21.75px|18px|drift|T-1038|`shots/yes-light-pair.png`|
|yes-19|yes|Ministries nav x|677|750|drift|T-1038|`shots/yes-light-pair.png`|
|yes-20|yes|Ministries nav line height|21.75px|18px|drift|T-1038|`shots/yes-light-pair.png`|
|yes-21|yes|Wiki nav x|772|845|drift|T-1038|`shots/yes-light-pair.png`|
|yes-22|yes|Wiki nav line height|21.75px|18px|drift|T-1038|`shots/yes-light-pair.png`|
|yes-23|yes|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/yes-light-pair.png`|
|yes-24|yes|Launch nav y|387|355|drift|T-1038|`shots/yes-light-pair.png`|
|yes-25|yes|Plant Intelligence nav y|335|407|drift|T-1038|`shots/yes-light-pair.png`|
|yes-26|yes|Documents nav y|491|459|drift|T-1038|`shots/yes-light-pair.png`|
|yes-27|yes|Guide nav padding|1px 6px|0px|drift|T-1038|`shots/yes-light-pair.png`|
|yes-28|yes|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/yes-light-pair.png`|
|yes-29|yes|Page title width|690|1037|drift|T-1037|`shots/yes-light-pair.png`|
|yes-30|yes|Page title weight|500|400|drift|T-1037|`shots/yes-light-pair.png`|
|yes-31|yes|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/yes-dark-pair.png`|
|yes-32|yes|Subtitle width|690|760|drift|T-1038|`shots/yes-light-pair.png`|
|yes-33|yes|Dialog x|403|433|drift|T-1037|`shots/yes-light-pair.png`|
|yes-34|yes|Dialog y|153|180|drift|T-1037|`shots/yes-light-pair.png`|
|yes-35|yes|Dialog width|620|560|drift|T-1037|`shots/yes-light-pair.png`|
|yes-36|yes|Dialog height|595|541|drift|T-1037|`shots/yes-light-pair.png`|
|yes-37|yes|Dialog fill|`rgb(250, 251, 252)`|`rgb(255, 255, 255)`|drift|T-1037|`shots/yes-light-pair.png`|
|yes-38|yes|Dialog dark fill|`rgb(22, 26, 31)`|`rgb(28, 32, 38)`|drift|T-1037|`shots/yes-dark-pair.png`|
|yes-39|yes|Scrim alpha|32%|28%|drift|T-1037|`shots/yes-light-pair.png`|
|yes-40|yes|Backdrop blur|3px|2px|drift|T-1037|`shots/yes-light-pair.png`|
|yes-41|yes|Yes x|433|461|drift|T-1041|`shots/yes-light-pair.png`|
|yes-42|yes|Yes y|310|299|drift|T-1041|`shots/yes-light-pair.png`|
|yes-43|yes|Not yet x|622|717|drift|T-1041|`shots/yes-light-pair.png`|
|yes-44|yes|Not yet y|310|299|drift|T-1041|`shots/yes-light-pair.png`|
|yes-45|yes|Save answer x|879|841|drift|T-1041|`shots/yes-light-pair.png`|
|yes-46|yes|Save answer y|689|650|drift|T-1041|`shots/yes-light-pair.png`|
|yes-47|yes|Cancel x|800|746|drift|T-1041|`shots/yes-light-pair.png`|
|yes-48|yes|Cancel y|689|650|drift|T-1041|`shots/yes-light-pair.png`|
|yes-49|yes|Detail y|406|384|drift|T-1041|`shots/yes-light-pair.png`|
|yes-50|yes|Detail width|246|218|drift|T-1041|`shots/yes-light-pair.png`|
|yes-51|yes|Detail height|22|44|drift|T-1041|`shots/yes-light-pair.png`|
|yes-52|yes|Detail padding|1px 2px|0px|drift|T-1041|`shots/yes-light-pair.png`|
|yes-53|yes|Reference y|487|468|drift|T-1041|`shots/yes-light-pair.png`|
|yes-54|yes|Reference width|504|476|drift|T-1041|`shots/yes-light-pair.png`|
|yes-55|yes|Reference height|22|44|drift|T-1041|`shots/yes-light-pair.png`|
|yes-56|yes|Reference padding|1px 2px|0px|drift|T-1041|`shots/yes-light-pair.png`|
|yes-57|yes|Distance between choice centers|189px|256px|drift|T-1041|`shots/yes-light-pair.png`|
|yes-58|yes|Eyebrow|Prayer|No category eyebrow|drift|T-1041|`shots/yes-light-pair.png`|
|yes-59|yes|Choice icons|Check, cross, question|Text-only choices|drift|T-1041|`shots/yes-light-pair.png`|
|yes-60|yes|Third answer|Not sure|`signalValue` permits yes and not_yet only|not built yet|Deferred|`shots/yes-light-pair.png`|
|yes-61|yes|Date icon|Calendar icon on left|Native calendar at right|drift|T-1041|`shots/yes-light-pair.png`|
|yes-62|yes|Reference|Paperclip leading icon|Plain field|drift|T-1041|`shots/yes-light-pair.png`|
|yes-63|yes|History|Uppercase caption|Title case|drift|T-1041|`shots/yes-light-pair.png`|
|yes-64|yes|Footer note|Dated personal statement|Explanation in body|drift|T-1041|`shots/yes-light-pair.png`|
|yes-65|yes|Choice width Yes|181px|248px|drift|T-1041|`shots/yes-light-pair.png`|
|yes-66|yes|Choice width Not yet|181px|248px|drift|T-1041|`shots/yes-light-pair.png`|
|yes-67|yes|Choice padding|12px|0px|drift|T-1041|`shots/yes-light-pair.png`|
|yes-68|yes|Answer caption|All caps|Sentence case|drift|T-1041|`shots/yes-light-pair.png`|
|yes-69|yes|Description|Short category-free line|Prayer prefix before explanation|drift|T-1041|`shots/yes-light-pair.png`|
|yes-70|yes|Date format|Month name|Numeric date|drift|T-1041|`shots/yes-light-pair.png`|
|yes-71|yes|Detail label|Parenthesized optional|Dot before Optional|drift|T-1041|`shots/yes-light-pair.png`|
|yes-72|yes|Reference label|Parenthesized optional|Dot before Optional|drift|T-1041|`shots/yes-light-pair.png`|
|yes-73|yes|Cancel width|69px|85px|drift|T-1041|`shots/yes-light-pair.png`|
|yes-74|yes|Cancel fill|Blends into footer|Gray tile|drift|T-1041|`shots/yes-light-pair.png`|
|yes-75|yes|Top-right Close position|959, 179|931, 206|drift|T-1041|`shots/yes-light-pair.png`|
|yes-76|yes|Close padding|1px 6px|0px|drift|T-1041|`shots/yes-light-pair.png`|
|yes-77|yes|Footer divider|Top rule|No rule|drift|T-1041|`shots/yes-light-pair.png`|
|yes-78|yes|Cancel horizontal padding|10px|18px|drift|T-1041|`shots/yes-light-pair.png`|
|yes-79|yes|Dialog title size|24px|22px|drift|T-1041|`shots/yes-light-pair.png`|
|yes-80|yes|Dialog title line height|34.8px|26.4px|drift|T-1041|`shots/yes-light-pair.png`|
|`historySelected`-01|`historySelected`|Main nav x|345|329|drift|T-1038|`shots/historySelected-light-pair.png`|
|`historySelected`-02|`historySelected`|Main nav width|490|587|drift|T-1038|`shots/historySelected-light-pair.png`|
|`historySelected`-03|`historySelected`|Main nav gap|2px|normal|drift|T-1038|`shots/historySelected-light-pair.png`|
|`historySelected`-04|`historySelected`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/historySelected-light-pair.png`|
|`historySelected`-05|`historySelected`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/historySelected-light-pair.png`|
|`historySelected`-06|`historySelected`|Middle rail y|325|345|drift|T-1038|`shots/historySelected-light-pair.png`|
|`historySelected`-07|`historySelected`|Middle rail height|222|170|drift|T-1038|`shots/historySelected-light-pair.png`|
|`historySelected`-08|`historySelected`|Utility group x|969|1034|drift|T-1038|`shots/historySelected-light-pair.png`|
|`historySelected`-09|`historySelected`|Utility group width|228|178|drift|T-1038|`shots/historySelected-light-pair.png`|
|`historySelected`-10|`historySelected`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/historySelected-light-pair.png`|
|`historySelected`-11|`historySelected`|Overview nav x|353|337|drift|T-1038|`shots/historySelected-light-pair.png`|
|`historySelected`-12|`historySelected`|Overview nav line height|21.75px|18px|drift|T-1038|`shots/historySelected-light-pair.png`|
|`historySelected`-13|`historySelected`|People nav x|445|429|drift|T-1038|`shots/historySelected-light-pair.png`|
|`historySelected`-14|`historySelected`|People nav line height|21.75px|18px|drift|T-1038|`shots/historySelected-light-pair.png`|
|`historySelected`-15|`historySelected`|Meetings nav x|520|504|drift|T-1038|`shots/historySelected-light-pair.png`|
|`historySelected`-16|`historySelected`|Meetings nav line height|21.75px|18px|drift|T-1038|`shots/historySelected-light-pair.png`|
|`historySelected`-17|`historySelected`|Tasks nav x|611|692|drift|T-1038|`shots/historySelected-light-pair.png`|
|`historySelected`-18|`historySelected`|Tasks nav line height|21.75px|18px|drift|T-1038|`shots/historySelected-light-pair.png`|
|`historySelected`-19|`historySelected`|Ministries nav x|677|758|drift|T-1038|`shots/historySelected-light-pair.png`|
|`historySelected`-20|`historySelected`|Ministries nav line height|21.75px|18px|drift|T-1038|`shots/historySelected-light-pair.png`|
|`historySelected`-21|`historySelected`|Wiki nav x|772|853|drift|T-1038|`shots/historySelected-light-pair.png`|
|`historySelected`-22|`historySelected`|Wiki nav line height|21.75px|18px|drift|T-1038|`shots/historySelected-light-pair.png`|
|`historySelected`-23|`historySelected`|Notifications nav x|1027|1042|drift|T-1038|`shots/historySelected-light-pair.png`|
|`historySelected`-24|`historySelected`|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/historySelected-light-pair.png`|
|`historySelected`-25|`historySelected`|Launch nav y|387|355|drift|T-1038|`shots/historySelected-light-pair.png`|
|`historySelected`-26|`historySelected`|Plant Intelligence nav y|335|407|drift|T-1038|`shots/historySelected-light-pair.png`|
|`historySelected`-27|`historySelected`|Documents nav y|491|459|drift|T-1038|`shots/historySelected-light-pair.png`|
|`historySelected`-28|`historySelected`|Guide nav padding|1px 6px|0px|drift|T-1038|`shots/historySelected-light-pair.png`|
|`historySelected`-29|`historySelected`|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/historySelected-light-pair.png`|
|`historySelected`-30|`historySelected`|Page title width|690|1052|drift|T-1037|`shots/historySelected-light-pair.png`|
|`historySelected`-31|`historySelected`|Page title weight|500|400|drift|T-1037|`shots/historySelected-light-pair.png`|
|`historySelected`-32|`historySelected`|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/historySelected-dark-pair.png`|
|`historySelected`-33|`historySelected`|Subtitle width|690|760|drift|T-1038|`shots/historySelected-light-pair.png`|
|`historySelected`-34|`historySelected`|Dialog x|403|440|drift|T-1037|`shots/historySelected-light-pair.png`|
|`historySelected`-35|`historySelected`|Dialog y|153|75|drift|T-1037|`shots/historySelected-light-pair.png`|
|`historySelected`-36|`historySelected`|Dialog width|620|560|drift|T-1037|`shots/historySelected-light-pair.png`|
|`historySelected`-37|`historySelected`|Dialog height|595|750|drift|T-1037|`shots/historySelected-light-pair.png`|
|`historySelected`-38|`historySelected`|Dialog fill|`rgb(250, 251, 252)`|`rgb(255, 255, 255)`|drift|T-1037|`shots/historySelected-light-pair.png`|
|`historySelected`-39|`historySelected`|Dialog dark fill|`rgb(22, 26, 31)`|`rgb(28, 32, 38)`|drift|T-1037|`shots/historySelected-dark-pair.png`|
|`historySelected`-40|`historySelected`|Scrim alpha|32%|28%|drift|T-1037|`shots/historySelected-light-pair.png`|
|`historySelected`-41|`historySelected`|Backdrop blur|3px|2px|drift|T-1037|`shots/historySelected-light-pair.png`|
|`historySelected`-42|`historySelected`|Yes x|433|468|drift|T-1041|`shots/historySelected-light-pair.png`|
|`historySelected`-43|`historySelected`|Yes y|310|194|drift|T-1041|`shots/historySelected-light-pair.png`|
|`historySelected`-44|`historySelected`|Not yet x|622|724|drift|T-1041|`shots/historySelected-light-pair.png`|
|`historySelected`-45|`historySelected`|Not yet y|310|194|drift|T-1041|`shots/historySelected-light-pair.png`|
|`historySelected`-46|`historySelected`|Save answer x|879|848|drift|T-1041|`shots/historySelected-light-pair.png`|
|`historySelected`-47|`historySelected`|Save answer y|689|755|drift|T-1041|`shots/historySelected-light-pair.png`|
|`historySelected`-48|`historySelected`|Cancel x|800|753|drift|T-1041|`shots/historySelected-light-pair.png`|
|`historySelected`-49|`historySelected`|Cancel y|689|755|drift|T-1041|`shots/historySelected-light-pair.png`|
|`historySelected`-50|`historySelected`|Detail x|733|740|drift|T-1041|`shots/historySelected-light-pair.png`|
|`historySelected`-51|`historySelected`|Detail y|406|279|drift|T-1041|`shots/historySelected-light-pair.png`|
|`historySelected`-52|`historySelected`|Detail width|246|218|drift|T-1041|`shots/historySelected-light-pair.png`|
|`historySelected`-53|`historySelected`|Detail height|22|44|drift|T-1041|`shots/historySelected-light-pair.png`|
|`historySelected`-54|`historySelected`|Detail padding|1px 2px|0px|drift|T-1041|`shots/historySelected-light-pair.png`|
|`historySelected`-55|`historySelected`|Reference x|475|482|drift|T-1041|`shots/historySelected-light-pair.png`|
|`historySelected`-56|`historySelected`|Reference y|487|363|drift|T-1041|`shots/historySelected-light-pair.png`|
|`historySelected`-57|`historySelected`|Reference width|504|476|drift|T-1041|`shots/historySelected-light-pair.png`|
|`historySelected`-58|`historySelected`|Reference height|22|44|drift|T-1041|`shots/historySelected-light-pair.png`|
|`historySelected`-59|`historySelected`|Reference padding|1px 2px|0px|drift|T-1041|`shots/historySelected-light-pair.png`|
|`historySelected`-60|`historySelected`|Distance between choice centers|189px|256px|drift|T-1041|`shots/historySelected-light-pair.png`|
|`historySelected`-61|`historySelected`|Eyebrow|Prayer|No category eyebrow|drift|T-1041|`shots/historySelected-light-pair.png`|
|`historySelected`-62|`historySelected`|Choice icons|Check, cross, question|Text-only choices|drift|T-1041|`shots/historySelected-light-pair.png`|
|`historySelected`-63|`historySelected`|Third answer|Not sure|`signalValue` permits yes and not_yet only|not built yet|Deferred|`shots/historySelected-light-pair.png`|
|`historySelected`-64|`historySelected`|Date icon|Calendar icon on left|Native calendar at right|drift|T-1041|`shots/historySelected-light-pair.png`|
|`historySelected`-65|`historySelected`|Reference|Paperclip leading icon|Plain field|drift|T-1041|`shots/historySelected-light-pair.png`|
|`historySelected`-66|`historySelected`|History|Uppercase caption|Title case|drift|T-1041|`shots/historySelected-light-pair.png`|
|`historySelected`-67|`historySelected`|Footer note|Dated personal statement|Explanation in body|drift|T-1041|`shots/historySelected-light-pair.png`|
|`historySelected`-68|`historySelected`|Choice width Yes|181px|248px|drift|T-1041|`shots/historySelected-light-pair.png`|
|`historySelected`-69|`historySelected`|Choice width Not yet|181px|248px|drift|T-1041|`shots/historySelected-light-pair.png`|
|`historySelected`-70|`historySelected`|Choice padding|12px|0px|drift|T-1041|`shots/historySelected-light-pair.png`|
|`historySelected`-71|`historySelected`|Answer caption|All caps|Sentence case|drift|T-1041|`shots/historySelected-light-pair.png`|
|`historySelected`-72|`historySelected`|Description|Short category-free line|Prayer prefix before explanation|drift|T-1041|`shots/historySelected-light-pair.png`|
|`historySelected`-73|`historySelected`|Date format|Month name|Numeric date|drift|T-1041|`shots/historySelected-light-pair.png`|
|`historySelected`-74|`historySelected`|Detail label|Parenthesized optional|Dot before Optional|drift|T-1041|`shots/historySelected-light-pair.png`|
|`historySelected`-75|`historySelected`|Reference label|Parenthesized optional|Dot before Optional|drift|T-1041|`shots/historySelected-light-pair.png`|
|`historySelected`-76|`historySelected`|Cancel width|69px|85px|drift|T-1041|`shots/historySelected-light-pair.png`|
|`historySelected`-77|`historySelected`|Cancel fill|Blends into footer|Gray tile|drift|T-1041|`shots/historySelected-light-pair.png`|
|`historySelected`-78|`historySelected`|Current marker|Green|Ink|drift|T-1041|`shots/historySelected-light-pair.png`|
|`historySelected`-79|`historySelected`|Past marker|No earlier entry in sample|Hollow marker for replaced record|drift|T-1041|`shots/historySelected-light-pair.png`|
|`historySelected`-80|`historySelected`|Top-right Close position|959, 179|938, 101|drift|T-1041|`shots/historySelected-light-pair.png`|
|`historySelected`-81|`historySelected`|Close padding|1px 6px|0px|drift|T-1041|`shots/historySelected-light-pair.png`|
|`historySelected`-82|`historySelected`|Footer divider|Top rule|No rule|drift|T-1041|`shots/historySelected-light-pair.png`|
|`historySelected`-83|`historySelected`|Cancel horizontal padding|10px|18px|drift|T-1041|`shots/historySelected-light-pair.png`|
|`historySelected`-84|`historySelected`|Dialog title size|24px|22px|drift|T-1041|`shots/historySelected-light-pair.png`|
|`historySelected`-85|`historySelected`|Dialog title line height|34.8px|26.4px|drift|T-1041|`shots/historySelected-light-pair.png`|
|renew-01|renew|Main nav x|345|322|drift|T-1038|`shots/renew-light-pair.png`|
|renew-02|renew|Main nav width|490|587|drift|T-1038|`shots/renew-light-pair.png`|
|renew-03|renew|Main nav gap|2px|normal|drift|T-1038|`shots/renew-light-pair.png`|
|renew-04|renew|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/renew-light-pair.png`|
|renew-05|renew|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/renew-light-pair.png`|
|renew-06|renew|Middle rail y|325|345|drift|T-1038|`shots/renew-light-pair.png`|
|renew-07|renew|Middle rail height|222|170|drift|T-1038|`shots/renew-light-pair.png`|
|renew-08|renew|Utility group x|969|1019|drift|T-1038|`shots/renew-light-pair.png`|
|renew-09|renew|Utility group width|228|178|drift|T-1038|`shots/renew-light-pair.png`|
|renew-10|renew|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/renew-light-pair.png`|
|renew-11|renew|Overview nav x|353|330|drift|T-1038|`shots/renew-light-pair.png`|
|renew-12|renew|Overview nav line height|21.75px|18px|drift|T-1038|`shots/renew-light-pair.png`|
|renew-13|renew|People nav x|445|422|drift|T-1038|`shots/renew-light-pair.png`|
|renew-14|renew|People nav line height|21.75px|18px|drift|T-1038|`shots/renew-light-pair.png`|
|renew-15|renew|Meetings nav x|520|497|drift|T-1038|`shots/renew-light-pair.png`|
|renew-16|renew|Meetings nav line height|21.75px|18px|drift|T-1038|`shots/renew-light-pair.png`|
|renew-17|renew|Tasks nav x|611|685|drift|T-1038|`shots/renew-light-pair.png`|
|renew-18|renew|Tasks nav line height|21.75px|18px|drift|T-1038|`shots/renew-light-pair.png`|
|renew-19|renew|Ministries nav x|677|750|drift|T-1038|`shots/renew-light-pair.png`|
|renew-20|renew|Ministries nav line height|21.75px|18px|drift|T-1038|`shots/renew-light-pair.png`|
|renew-21|renew|Wiki nav x|772|845|drift|T-1038|`shots/renew-light-pair.png`|
|renew-22|renew|Wiki nav line height|21.75px|18px|drift|T-1038|`shots/renew-light-pair.png`|
|renew-23|renew|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/renew-light-pair.png`|
|renew-24|renew|Launch nav y|387|355|drift|T-1038|`shots/renew-light-pair.png`|
|renew-25|renew|Plant Intelligence nav y|335|407|drift|T-1038|`shots/renew-light-pair.png`|
|renew-26|renew|Documents nav y|491|459|drift|T-1038|`shots/renew-light-pair.png`|
|renew-27|renew|Guide nav padding|1px 6px|0px|drift|T-1038|`shots/renew-light-pair.png`|
|renew-28|renew|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/renew-light-pair.png`|
|renew-29|renew|Page title width|690|1037|drift|T-1037|`shots/renew-light-pair.png`|
|renew-30|renew|Page title weight|500|400|drift|T-1037|`shots/renew-light-pair.png`|
|renew-31|renew|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/renew-dark-pair.png`|
|renew-32|renew|Subtitle width|690|760|drift|T-1038|`shots/renew-light-pair.png`|
|renew-33|renew|Dialog x|403|493|drift|T-1037|`shots/renew-light-pair.png`|
|renew-34|renew|Dialog y|234|151|drift|T-1037|`shots/renew-light-pair.png`|
|renew-35|renew|Dialog width|620|440|drift|T-1037|`shots/renew-light-pair.png`|
|renew-36|renew|Dialog height|433|599|drift|T-1037|`shots/renew-light-pair.png`|
|renew-37|renew|Dialog fill|`rgb(250, 251, 252)`|`rgb(255, 255, 255)`|drift|T-1037|`shots/renew-light-pair.png`|
|renew-38|renew|Dialog dark fill|`rgb(22, 26, 31)`|`rgb(28, 32, 38)`|drift|T-1037|`shots/renew-dark-pair.png`|
|renew-39|renew|Scrim alpha|32%|28%|drift|T-1037|`shots/renew-light-pair.png`|
|renew-40|renew|Backdrop blur|3px|2px|drift|T-1037|`shots/renew-light-pair.png`|
|renew-41|renew|Yes size|46×34|96×36|drift|T-1041|`shots/renew-light-pair.png`|
|renew-42|renew|Third response|Not sure per row|No third `signalValue`|not built yet|Deferred|`shots/renew-light-pair.png`|
|renew-43|renew|Footer|Single horizontal row|Save answers wraps below secondary action|drift|T-1041|`shots/renew-light-pair.png`|
|renew-44|renew|Not yet size|72×34|96×36|drift|T-1041|`shots/renew-light-pair.png`|
|renew-45|renew|Row order|Corporate prayer → prayer in gatherings → giving|Giving → corporate prayer → prayer in gatherings|drift|T-1041|`shots/renew-light-pair.png`|
|renew-46|renew|Instructions after rows|None|Two lines explain partial renewal and Still true|drift|T-1041|`shots/renew-light-pair.png`|
|renew-47|renew|Renewal description|Two lines|Three lines|drift|T-1041|`shots/renew-light-pair.png`|
|renew-48|renew|Choice container|210×42 shared segmented track|200×36 grid of separate buttons|drift|T-1041|`shots/renew-light-pair.png`|
|renew-49|renew|Choice spacing|2px|8px|drift|T-1041|`shots/renew-light-pair.png`|
|renew-50|renew|Choice type|14px|13px|drift|T-1041|`shots/renew-light-pair.png`|
|renew-51|renew|Choice line height|20.3px|18.57px|drift|T-1041|`shots/renew-light-pair.png`|
|renew-52|renew|Choice horizontal padding|12px|0px|drift|T-1041|`shots/renew-light-pair.png`|
|renew-53|renew|Giving label|One line|Two lines|drift|T-1041|`shots/renew-light-pair.png`|
|renew-54|renew|Footer separator|Top rule|No rule|drift|T-1041|`shots/renew-light-pair.png`|
|renew-55|renew|Giving Yes position|786, 519|705, 311|drift|T-1041|`shots/renew-light-pair.png`|
|renew-56|renew|Giving Not yet position|835, 519|809, 311|drift|T-1041|`shots/renew-light-pair.png`|
|renew-57|renew|Corporate prayer Yes position|786, 377|705, 402|drift|T-1041|`shots/renew-light-pair.png`|
|renew-58|renew|Corporate prayer Not yet position|835, 377|809, 402|drift|T-1041|`shots/renew-light-pair.png`|
|renew-59|renew|Gatherings Yes position|786, 448|705, 493|drift|T-1041|`shots/renew-light-pair.png`|
|renew-60|renew|Gatherings Not yet position|835, 448|809, 493|drift|T-1041|`shots/renew-light-pair.png`|
|renew-61|renew|Footer action position|871, 608|773, 679|drift|T-1041|`shots/renew-light-pair.png`|
|renew-62|renew|Secondary action size|Cancel 69×44|Cancel 85×44|drift|T-1041|`shots/renew-light-pair.png`|
|renew-63|renew|Secondary horizontal padding|10px|18px|drift|T-1041|`shots/renew-light-pair.png`|
|renew-64|renew|Secondary fill light|Transparent|rgb(237, 240, 244)|drift|T-1041|`shots/renew-light-pair.png`|
|renew-65|renew|Secondary fill dark|Transparent|rgb(33, 38, 45)|drift|T-1041|`shots/renew-dark-pair.png`|
|renew-66|renew|Top-right Close position|959, 260|871, 177|drift|T-1041|`shots/renew-light-pair.png`|
|renew-67|renew|Close padding|1px 6px|0px|drift|T-1041|`shots/renew-light-pair.png`|
|renew-68|renew|Secondary action position|792, 608|820, 625|drift|T-1041|`shots/renew-light-pair.png`|
|renew-69|renew|Dialog title size|24px|22px|drift|T-1041|`shots/renew-light-pair.png`|
|renew-70|renew|Dialog title line height|34.8px|26.4px|drift|T-1041|`shots/renew-light-pair.png`|
|`renewSelected`-01|`renewSelected`|Main nav x|352|329|drift|T-1038|`shots/renewSelected-light-pair.png`|
|`renewSelected`-02|`renewSelected`|Main nav width|490|587|drift|T-1038|`shots/renewSelected-light-pair.png`|
|`renewSelected`-03|`renewSelected`|Main nav gap|2px|normal|drift|T-1038|`shots/renewSelected-light-pair.png`|
|`renewSelected`-04|`renewSelected`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/renewSelected-light-pair.png`|
|`renewSelected`-05|`renewSelected`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/renewSelected-light-pair.png`|
|`renewSelected`-06|`renewSelected`|Middle rail y|325|345|drift|T-1038|`shots/renewSelected-light-pair.png`|
|`renewSelected`-07|`renewSelected`|Middle rail height|222|170|drift|T-1038|`shots/renewSelected-light-pair.png`|
|`renewSelected`-08|`renewSelected`|Utility group x|984|1034|drift|T-1038|`shots/renewSelected-light-pair.png`|
|`renewSelected`-09|`renewSelected`|Utility group width|228|178|drift|T-1038|`shots/renewSelected-light-pair.png`|
|`renewSelected`-10|`renewSelected`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/renewSelected-light-pair.png`|
|`renewSelected`-11|`renewSelected`|Overview nav x|360|337|drift|T-1038|`shots/renewSelected-light-pair.png`|
|`renewSelected`-12|`renewSelected`|Overview nav line height|21.75px|18px|drift|T-1038|`shots/renewSelected-light-pair.png`|
|`renewSelected`-13|`renewSelected`|People nav x|453|429|drift|T-1038|`shots/renewSelected-light-pair.png`|
|`renewSelected`-14|`renewSelected`|People nav line height|21.75px|18px|drift|T-1038|`shots/renewSelected-light-pair.png`|
|`renewSelected`-15|`renewSelected`|Meetings nav x|528|504|drift|T-1038|`shots/renewSelected-light-pair.png`|
|`renewSelected`-16|`renewSelected`|Meetings nav line height|21.75px|18px|drift|T-1038|`shots/renewSelected-light-pair.png`|
|`renewSelected`-17|`renewSelected`|Tasks nav x|619|692|drift|T-1038|`shots/renewSelected-light-pair.png`|
|`renewSelected`-18|`renewSelected`|Tasks nav line height|21.75px|18px|drift|T-1038|`shots/renewSelected-light-pair.png`|
|`renewSelected`-19|`renewSelected`|Ministries nav x|685|758|drift|T-1038|`shots/renewSelected-light-pair.png`|
|`renewSelected`-20|`renewSelected`|Ministries nav line height|21.75px|18px|drift|T-1038|`shots/renewSelected-light-pair.png`|
|`renewSelected`-21|`renewSelected`|Wiki nav x|779|853|drift|T-1038|`shots/renewSelected-light-pair.png`|
|`renewSelected`-22|`renewSelected`|Wiki nav line height|21.75px|18px|drift|T-1038|`shots/renewSelected-light-pair.png`|
|`renewSelected`-23|`renewSelected`|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/renewSelected-light-pair.png`|
|`renewSelected`-24|`renewSelected`|Launch nav y|387|355|drift|T-1038|`shots/renewSelected-light-pair.png`|
|`renewSelected`-25|`renewSelected`|Plant Intelligence nav y|335|407|drift|T-1038|`shots/renewSelected-light-pair.png`|
|`renewSelected`-26|`renewSelected`|Documents nav y|491|459|drift|T-1038|`shots/renewSelected-light-pair.png`|
|`renewSelected`-27|`renewSelected`|Guide nav padding|1px 6px|0px|drift|T-1038|`shots/renewSelected-light-pair.png`|
|`renewSelected`-28|`renewSelected`|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/renewSelected-light-pair.png`|
|`renewSelected`-29|`renewSelected`|Page title width|690|1052|drift|T-1037|`shots/renewSelected-light-pair.png`|
|`renewSelected`-30|`renewSelected`|Page title weight|500|400|drift|T-1037|`shots/renewSelected-light-pair.png`|
|`renewSelected`-31|`renewSelected`|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/renewSelected-dark-pair.png`|
|`renewSelected`-32|`renewSelected`|Subtitle width|690|760|drift|T-1038|`shots/renewSelected-light-pair.png`|
|`renewSelected`-33|`renewSelected`|Dialog x|410|500|drift|T-1037|`shots/renewSelected-light-pair.png`|
|`renewSelected`-34|`renewSelected`|Dialog y|234|132|drift|T-1037|`shots/renewSelected-light-pair.png`|
|`renewSelected`-35|`renewSelected`|Dialog width|620|440|drift|T-1037|`shots/renewSelected-light-pair.png`|
|`renewSelected`-36|`renewSelected`|Dialog height|433|636|drift|T-1037|`shots/renewSelected-light-pair.png`|
|`renewSelected`-37|`renewSelected`|Dialog fill|`rgb(250, 251, 252)`|`rgb(255, 255, 255)`|drift|T-1037|`shots/renewSelected-light-pair.png`|
|`renewSelected`-38|`renewSelected`|Dialog dark fill|`rgb(22, 26, 31)`|`rgb(28, 32, 38)`|drift|T-1037|`shots/renewSelected-dark-pair.png`|
|`renewSelected`-39|`renewSelected`|Scrim alpha|32%|28%|drift|T-1037|`shots/renewSelected-light-pair.png`|
|`renewSelected`-40|`renewSelected`|Backdrop blur|3px|2px|drift|T-1037|`shots/renewSelected-light-pair.png`|
|`renewSelected`-41|`renewSelected`|Yes size|46×34|96×36|drift|T-1041|`shots/renewSelected-light-pair.png`|
|`renewSelected`-42|`renewSelected`|Third response|Not sure per row|No third `signalValue`|not built yet|Deferred|`shots/renewSelected-light-pair.png`|
|`renewSelected`-43|`renewSelected`|Footer|Single horizontal row|Save answers wraps below secondary action|drift|T-1041|`shots/renewSelected-light-pair.png`|
|`renewSelected`-44|`renewSelected`|Not yet size|72×34|96×36|drift|T-1041|`shots/renewSelected-light-pair.png`|
|`renewSelected`-45|`renewSelected`|Row order|Corporate prayer → prayer in gatherings → giving|Giving → corporate prayer → prayer in gatherings|drift|T-1041|`shots/renewSelected-light-pair.png`|
|`renewSelected`-46|`renewSelected`|Instructions after rows|None|Two lines explain partial renewal and Still true|drift|T-1041|`shots/renewSelected-light-pair.png`|
|`renewSelected`-47|`renewSelected`|Renewal description|Two lines|Three lines|drift|T-1041|`shots/renewSelected-light-pair.png`|
|`renewSelected`-48|`renewSelected`|Choice container|210×42 shared segmented track|200×36 grid of separate buttons|drift|T-1041|`shots/renewSelected-light-pair.png`|
|`renewSelected`-49|`renewSelected`|Choice spacing|2px|8px|drift|T-1041|`shots/renewSelected-light-pair.png`|
|`renewSelected`-50|`renewSelected`|Choice type|14px|13px|drift|T-1041|`shots/renewSelected-light-pair.png`|
|`renewSelected`-51|`renewSelected`|Choice line height|20.3px|18.57px|drift|T-1041|`shots/renewSelected-light-pair.png`|
|`renewSelected`-52|`renewSelected`|Choice horizontal padding|12px|0px|drift|T-1041|`shots/renewSelected-light-pair.png`|
|`renewSelected`-53|`renewSelected`|Giving label|One line|Two lines|drift|T-1041|`shots/renewSelected-light-pair.png`|
|`renewSelected`-54|`renewSelected`|Footer separator|Top rule|No rule|drift|T-1041|`shots/renewSelected-light-pair.png`|
|`renewSelected`-55|`renewSelected`|Selected Yes edge|Raised segment|1.5px inset ink ring and raised shadow|drift|T-1041|`shots/renewSelected-light-pair.png`|
|`renewSelected`-56|`renewSelected`|Corporate prayer status|One line|Two lines|drift|T-1041|`shots/renewSelected-light-pair.png`|
|`renewSelected`-57|`renewSelected`|Gatherings status|One line|Two lines|drift|T-1041|`shots/renewSelected-light-pair.png`|
|`renewSelected`-58|`renewSelected`|Current renewal format|Expiry date|Remaining days|drift|T-1041|`shots/renewSelected-light-pair.png`|
|`renewSelected`-59|`renewSelected`|Giving Yes position|794, 519|712, 292|drift|T-1041|`shots/renewSelected-light-pair.png`|
|`renewSelected`-60|`renewSelected`|Giving Not yet position|842, 519|816, 292|drift|T-1041|`shots/renewSelected-light-pair.png`|
|`renewSelected`-61|`renewSelected`|Corporate prayer Yes position|794, 377|712, 393|drift|T-1041|`shots/renewSelected-light-pair.png`|
|`renewSelected`-62|`renewSelected`|Corporate prayer Not yet position|842, 377|816, 393|drift|T-1041|`shots/renewSelected-light-pair.png`|
|`renewSelected`-63|`renewSelected`|Gatherings Yes position|794, 448|712, 503|drift|T-1041|`shots/renewSelected-light-pair.png`|
|`renewSelected`-64|`renewSelected`|Gatherings Not yet position|842, 448|816, 503|drift|T-1041|`shots/renewSelected-light-pair.png`|
|`renewSelected`-65|`renewSelected`|Footer action position|879, 608|781, 698|drift|T-1041|`shots/renewSelected-light-pair.png`|
|`renewSelected`-66|`renewSelected`|Secondary action size|Cancel 69×44|Cancel 85×44|drift|T-1041|`shots/renewSelected-light-pair.png`|
|`renewSelected`-67|`renewSelected`|Secondary horizontal padding|10px|18px|drift|T-1041|`shots/renewSelected-light-pair.png`|
|`renewSelected`-68|`renewSelected`|Secondary fill light|Transparent|rgb(237, 240, 244)|drift|T-1041|`shots/renewSelected-light-pair.png`|
|`renewSelected`-69|`renewSelected`|Secondary fill dark|Transparent|rgb(33, 38, 45)|drift|T-1041|`shots/renewSelected-dark-pair.png`|
|`renewSelected`-70|`renewSelected`|Top-right Close position|966, 260|878, 158|drift|T-1041|`shots/renewSelected-light-pair.png`|
|`renewSelected`-71|`renewSelected`|Close padding|1px 6px|0px|drift|T-1041|`shots/renewSelected-light-pair.png`|
|`renewSelected`-72|`renewSelected`|Secondary action position|800, 608|827, 644|drift|T-1041|`shots/renewSelected-light-pair.png`|
|`renewSelected`-73|`renewSelected`|Dialog title size|24px|22px|drift|T-1041|`shots/renewSelected-light-pair.png`|
|`renewSelected`-74|`renewSelected`|Dialog title line height|34.8px|26.4px|drift|T-1041|`shots/renewSelected-light-pair.png`|
|`renewSaving`-01|`renewSaving`|Main nav x|352|329|drift|T-1038|`shots/renewSaving-light-pair.png`|
|`renewSaving`-02|`renewSaving`|Main nav width|490|587|drift|T-1038|`shots/renewSaving-light-pair.png`|
|`renewSaving`-03|`renewSaving`|Main nav gap|2px|normal|drift|T-1038|`shots/renewSaving-light-pair.png`|
|`renewSaving`-04|`renewSaving`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/renewSaving-light-pair.png`|
|`renewSaving`-05|`renewSaving`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/renewSaving-light-pair.png`|
|`renewSaving`-06|`renewSaving`|Middle rail y|325|345|drift|T-1038|`shots/renewSaving-light-pair.png`|
|`renewSaving`-07|`renewSaving`|Middle rail height|222|170|drift|T-1038|`shots/renewSaving-light-pair.png`|
|`renewSaving`-08|`renewSaving`|Utility group x|984|1034|drift|T-1038|`shots/renewSaving-light-pair.png`|
|`renewSaving`-09|`renewSaving`|Utility group width|228|178|drift|T-1038|`shots/renewSaving-light-pair.png`|
|`renewSaving`-10|`renewSaving`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/renewSaving-light-pair.png`|
|`renewSaving`-11|`renewSaving`|Overview nav x|360|337|drift|T-1038|`shots/renewSaving-light-pair.png`|
|`renewSaving`-12|`renewSaving`|Overview nav line height|21.75px|18px|drift|T-1038|`shots/renewSaving-light-pair.png`|
|`renewSaving`-13|`renewSaving`|People nav x|453|429|drift|T-1038|`shots/renewSaving-light-pair.png`|
|`renewSaving`-14|`renewSaving`|People nav line height|21.75px|18px|drift|T-1038|`shots/renewSaving-light-pair.png`|
|`renewSaving`-15|`renewSaving`|Meetings nav x|528|504|drift|T-1038|`shots/renewSaving-light-pair.png`|
|`renewSaving`-16|`renewSaving`|Meetings nav line height|21.75px|18px|drift|T-1038|`shots/renewSaving-light-pair.png`|
|`renewSaving`-17|`renewSaving`|Tasks nav x|619|692|drift|T-1038|`shots/renewSaving-light-pair.png`|
|`renewSaving`-18|`renewSaving`|Tasks nav line height|21.75px|18px|drift|T-1038|`shots/renewSaving-light-pair.png`|
|`renewSaving`-19|`renewSaving`|Ministries nav x|685|758|drift|T-1038|`shots/renewSaving-light-pair.png`|
|`renewSaving`-20|`renewSaving`|Ministries nav line height|21.75px|18px|drift|T-1038|`shots/renewSaving-light-pair.png`|
|`renewSaving`-21|`renewSaving`|Wiki nav x|779|853|drift|T-1038|`shots/renewSaving-light-pair.png`|
|`renewSaving`-22|`renewSaving`|Wiki nav line height|21.75px|18px|drift|T-1038|`shots/renewSaving-light-pair.png`|
|`renewSaving`-23|`renewSaving`|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/renewSaving-light-pair.png`|
|`renewSaving`-24|`renewSaving`|Launch nav y|387|355|drift|T-1038|`shots/renewSaving-light-pair.png`|
|`renewSaving`-25|`renewSaving`|Plant Intelligence nav y|335|407|drift|T-1038|`shots/renewSaving-light-pair.png`|
|`renewSaving`-26|`renewSaving`|Documents nav y|491|459|drift|T-1038|`shots/renewSaving-light-pair.png`|
|`renewSaving`-27|`renewSaving`|Guide nav padding|1px 6px|0px|drift|T-1038|`shots/renewSaving-light-pair.png`|
|`renewSaving`-28|`renewSaving`|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/renewSaving-light-pair.png`|
|`renewSaving`-29|`renewSaving`|Page title width|690|1052|drift|T-1037|`shots/renewSaving-light-pair.png`|
|`renewSaving`-30|`renewSaving`|Page title weight|500|400|drift|T-1037|`shots/renewSaving-light-pair.png`|
|`renewSaving`-31|`renewSaving`|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/renewSaving-dark-pair.png`|
|`renewSaving`-32|`renewSaving`|Subtitle width|690|760|drift|T-1038|`shots/renewSaving-light-pair.png`|
|`renewSaving`-33|`renewSaving`|Dialog x|410|500|drift|T-1037|`shots/renewSaving-light-pair.png`|
|`renewSaving`-34|`renewSaving`|Dialog y|234|132|drift|T-1037|`shots/renewSaving-light-pair.png`|
|`renewSaving`-35|`renewSaving`|Dialog width|620|440|drift|T-1037|`shots/renewSaving-light-pair.png`|
|`renewSaving`-36|`renewSaving`|Dialog height|433|636|drift|T-1037|`shots/renewSaving-light-pair.png`|
|`renewSaving`-37|`renewSaving`|Dialog fill|`rgb(250, 251, 252)`|`rgb(255, 255, 255)`|drift|T-1037|`shots/renewSaving-light-pair.png`|
|`renewSaving`-38|`renewSaving`|Dialog dark fill|`rgb(22, 26, 31)`|`rgb(28, 32, 38)`|drift|T-1037|`shots/renewSaving-dark-pair.png`|
|`renewSaving`-39|`renewSaving`|Scrim alpha|32%|28%|drift|T-1037|`shots/renewSaving-light-pair.png`|
|`renewSaving`-40|`renewSaving`|Backdrop blur|3px|2px|drift|T-1037|`shots/renewSaving-light-pair.png`|
|`renewSaving`-41|`renewSaving`|Yes size|46×34|96×36|drift|T-1041|`shots/renewSaving-light-pair.png`|
|`renewSaving`-42|`renewSaving`|Third response|Not sure per row|No third `signalValue`|not built yet|Deferred|`shots/renewSaving-light-pair.png`|
|`renewSaving`-43|`renewSaving`|Footer|Single horizontal row|Save answers wraps below secondary action|drift|T-1041|`shots/renewSaving-light-pair.png`|
|`renewSaving`-44|`renewSaving`|Not yet size|72×34|96×36|drift|T-1041|`shots/renewSaving-light-pair.png`|
|`renewSaving`-45|`renewSaving`|Row order|Corporate prayer → prayer in gatherings → giving|Giving → corporate prayer → prayer in gatherings|drift|T-1041|`shots/renewSaving-light-pair.png`|
|`renewSaving`-46|`renewSaving`|Instructions after rows|None|Two lines explain partial renewal and Still true|drift|T-1041|`shots/renewSaving-light-pair.png`|
|`renewSaving`-47|`renewSaving`|Renewal description|Two lines|Three lines|drift|T-1041|`shots/renewSaving-light-pair.png`|
|`renewSaving`-48|`renewSaving`|Choice container|210×42 shared segmented track|200×36 grid of separate buttons|drift|T-1041|`shots/renewSaving-light-pair.png`|
|`renewSaving`-49|`renewSaving`|Choice spacing|2px|8px|drift|T-1041|`shots/renewSaving-light-pair.png`|
|`renewSaving`-50|`renewSaving`|Choice type|14px|13px|drift|T-1041|`shots/renewSaving-light-pair.png`|
|`renewSaving`-51|`renewSaving`|Choice line height|20.3px|18.57px|drift|T-1041|`shots/renewSaving-light-pair.png`|
|`renewSaving`-52|`renewSaving`|Choice horizontal padding|12px|0px|drift|T-1041|`shots/renewSaving-light-pair.png`|
|`renewSaving`-53|`renewSaving`|Giving label|One line|Two lines|drift|T-1041|`shots/renewSaving-light-pair.png`|
|`renewSaving`-54|`renewSaving`|Footer separator|Top rule|No rule|drift|T-1041|`shots/renewSaving-light-pair.png`|
|`renewSaving`-55|`renewSaving`|Selected Yes edge|Raised segment|1.5px inset ink ring and raised shadow|drift|T-1041|`shots/renewSaving-light-pair.png`|
|`renewSaving`-56|`renewSaving`|Corporate prayer status|One line|Two lines|drift|T-1041|`shots/renewSaving-light-pair.png`|
|`renewSaving`-57|`renewSaving`|Gatherings status|One line|Two lines|drift|T-1041|`shots/renewSaving-light-pair.png`|
|`renewSaving`-58|`renewSaving`|Current renewal format|Expiry date|Remaining days|drift|T-1041|`shots/renewSaving-light-pair.png`|
|`renewSaving`-59|`renewSaving`|Giving Yes position|794, 519|712, 292|drift|T-1041|`shots/renewSaving-light-pair.png`|
|`renewSaving`-60|`renewSaving`|Giving Not yet position|842, 519|816, 292|drift|T-1041|`shots/renewSaving-light-pair.png`|
|`renewSaving`-61|`renewSaving`|Corporate prayer Yes position|794, 377|712, 393|drift|T-1041|`shots/renewSaving-light-pair.png`|
|`renewSaving`-62|`renewSaving`|Corporate prayer Not yet position|842, 377|816, 393|drift|T-1041|`shots/renewSaving-light-pair.png`|
|`renewSaving`-63|`renewSaving`|Gatherings Yes position|794, 448|712, 503|drift|T-1041|`shots/renewSaving-light-pair.png`|
|`renewSaving`-64|`renewSaving`|Gatherings Not yet position|842, 448|816, 503|drift|T-1041|`shots/renewSaving-light-pair.png`|
|`renewSaving`-65|`renewSaving`|Save progress|No pending indicator|Spinner before Save answers|drift|T-1041|`shots/renewSaving-light-pair.png`|
|`renewSaving`-66|`renewSaving`|Cancel pending|Full contrast|Dimmed and disabled|drift|T-1041|`shots/renewSaving-light-pair.png`|
|`renewSaving`-67|`renewSaving`|Footer action size|Save answers 131×44|Save answers 157×44|drift|T-1041|`shots/renewSaving-light-pair.png`|
|`renewSaving`-68|`renewSaving`|Footer action position|879, 608|755, 698|drift|T-1041|`shots/renewSaving-light-pair.png`|
|`renewSaving`-69|`renewSaving`|Secondary action size|Cancel 69×44|Cancel 85×44|drift|T-1041|`shots/renewSaving-light-pair.png`|
|`renewSaving`-70|`renewSaving`|Secondary horizontal padding|10px|18px|drift|T-1041|`shots/renewSaving-light-pair.png`|
|`renewSaving`-71|`renewSaving`|Secondary fill light|Transparent|rgb(237, 240, 244)|drift|T-1041|`shots/renewSaving-light-pair.png`|
|`renewSaving`-72|`renewSaving`|Secondary fill dark|Transparent|rgb(33, 38, 45)|drift|T-1041|`shots/renewSaving-dark-pair.png`|
|`renewSaving`-73|`renewSaving`|Top-right Close position|966, 260|878, 158|drift|T-1041|`shots/renewSaving-light-pair.png`|
|`renewSaving`-74|`renewSaving`|Close padding|1px 6px|0px|drift|T-1041|`shots/renewSaving-light-pair.png`|
|`renewSaving`-75|`renewSaving`|Secondary action position|800, 608|827, 644|drift|T-1041|`shots/renewSaving-light-pair.png`|
|`renewSaving`-76|`renewSaving`|Dialog title size|24px|22px|drift|T-1041|`shots/renewSaving-light-pair.png`|
|`renewSaving`-77|`renewSaving`|Dialog title line height|34.8px|26.4px|drift|T-1041|`shots/renewSaving-light-pair.png`|
|`renewFailed`-01|`renewFailed`|Main nav x|352|329|drift|T-1038|`shots/renewFailed-light-pair.png`|
|`renewFailed`-02|`renewFailed`|Main nav width|490|587|drift|T-1038|`shots/renewFailed-light-pair.png`|
|`renewFailed`-03|`renewFailed`|Main nav gap|2px|normal|drift|T-1038|`shots/renewFailed-light-pair.png`|
|`renewFailed`-04|`renewFailed`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/renewFailed-light-pair.png`|
|`renewFailed`-05|`renewFailed`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/renewFailed-light-pair.png`|
|`renewFailed`-06|`renewFailed`|Middle rail y|325|345|drift|T-1038|`shots/renewFailed-light-pair.png`|
|`renewFailed`-07|`renewFailed`|Middle rail height|222|170|drift|T-1038|`shots/renewFailed-light-pair.png`|
|`renewFailed`-08|`renewFailed`|Utility group x|984|1034|drift|T-1038|`shots/renewFailed-light-pair.png`|
|`renewFailed`-09|`renewFailed`|Utility group width|228|178|drift|T-1038|`shots/renewFailed-light-pair.png`|
|`renewFailed`-10|`renewFailed`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/renewFailed-light-pair.png`|
|`renewFailed`-11|`renewFailed`|Overview nav x|360|337|drift|T-1038|`shots/renewFailed-light-pair.png`|
|`renewFailed`-12|`renewFailed`|Overview nav line height|21.75px|18px|drift|T-1038|`shots/renewFailed-light-pair.png`|
|`renewFailed`-13|`renewFailed`|People nav x|453|429|drift|T-1038|`shots/renewFailed-light-pair.png`|
|`renewFailed`-14|`renewFailed`|People nav line height|21.75px|18px|drift|T-1038|`shots/renewFailed-light-pair.png`|
|`renewFailed`-15|`renewFailed`|Meetings nav x|528|504|drift|T-1038|`shots/renewFailed-light-pair.png`|
|`renewFailed`-16|`renewFailed`|Meetings nav line height|21.75px|18px|drift|T-1038|`shots/renewFailed-light-pair.png`|
|`renewFailed`-17|`renewFailed`|Tasks nav x|619|692|drift|T-1038|`shots/renewFailed-light-pair.png`|
|`renewFailed`-18|`renewFailed`|Tasks nav line height|21.75px|18px|drift|T-1038|`shots/renewFailed-light-pair.png`|
|`renewFailed`-19|`renewFailed`|Ministries nav x|685|758|drift|T-1038|`shots/renewFailed-light-pair.png`|
|`renewFailed`-20|`renewFailed`|Ministries nav line height|21.75px|18px|drift|T-1038|`shots/renewFailed-light-pair.png`|
|`renewFailed`-21|`renewFailed`|Wiki nav x|779|853|drift|T-1038|`shots/renewFailed-light-pair.png`|
|`renewFailed`-22|`renewFailed`|Wiki nav line height|21.75px|18px|drift|T-1038|`shots/renewFailed-light-pair.png`|
|`renewFailed`-23|`renewFailed`|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/renewFailed-light-pair.png`|
|`renewFailed`-24|`renewFailed`|Launch nav y|387|355|drift|T-1038|`shots/renewFailed-light-pair.png`|
|`renewFailed`-25|`renewFailed`|Plant Intelligence nav y|335|407|drift|T-1038|`shots/renewFailed-light-pair.png`|
|`renewFailed`-26|`renewFailed`|Documents nav y|491|459|drift|T-1038|`shots/renewFailed-light-pair.png`|
|`renewFailed`-27|`renewFailed`|Guide nav padding|1px 6px|0px|drift|T-1038|`shots/renewFailed-light-pair.png`|
|`renewFailed`-28|`renewFailed`|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/renewFailed-light-pair.png`|
|`renewFailed`-29|`renewFailed`|Page title width|690|1052|drift|T-1037|`shots/renewFailed-light-pair.png`|
|`renewFailed`-30|`renewFailed`|Page title weight|500|400|drift|T-1037|`shots/renewFailed-light-pair.png`|
|`renewFailed`-31|`renewFailed`|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/renewFailed-dark-pair.png`|
|`renewFailed`-32|`renewFailed`|Subtitle width|690|760|drift|T-1038|`shots/renewFailed-light-pair.png`|
|`renewFailed`-33|`renewFailed`|Dialog x|410|500|drift|T-1037|`shots/renewFailed-light-pair.png`|
|`renewFailed`-34|`renewFailed`|Dialog y|234|23|drift|T-1037|`shots/renewFailed-light-pair.png`|
|`renewFailed`-35|`renewFailed`|Dialog width|620|440|drift|T-1037|`shots/renewFailed-light-pair.png`|
|`renewFailed`-36|`renewFailed`|Dialog height|433|854|drift|T-1037|`shots/renewFailed-light-pair.png`|
|`renewFailed`-37|`renewFailed`|Dialog fill|`rgb(250, 251, 252)`|`rgb(255, 255, 255)`|drift|T-1037|`shots/renewFailed-light-pair.png`|
|`renewFailed`-38|`renewFailed`|Dialog dark fill|`rgb(22, 26, 31)`|`rgb(28, 32, 38)`|drift|T-1037|`shots/renewFailed-dark-pair.png`|
|`renewFailed`-39|`renewFailed`|Scrim alpha|32%|28%|drift|T-1037|`shots/renewFailed-light-pair.png`|
|`renewFailed`-40|`renewFailed`|Backdrop blur|3px|2px|drift|T-1037|`shots/renewFailed-light-pair.png`|
|`renewFailed`-41|`renewFailed`|Yes size|46×34|96×36|drift|T-1041|`shots/renewFailed-light-pair.png`|
|`renewFailed`-42|`renewFailed`|Third response|Not sure per row|No third `signalValue`|not built yet|Deferred|`shots/renewFailed-light-pair.png`|
|`renewFailed`-43|`renewFailed`|Footer|Single horizontal row|Save answers wraps below secondary action|drift|T-1041|`shots/renewFailed-light-pair.png`|
|`renewFailed`-44|`renewFailed`|Not yet size|72×34|96×36|drift|T-1041|`shots/renewFailed-light-pair.png`|
|`renewFailed`-45|`renewFailed`|Row order|Corporate prayer → prayer in gatherings → giving|Giving → corporate prayer → prayer in gatherings|drift|T-1041|`shots/renewFailed-light-pair.png`|
|`renewFailed`-46|`renewFailed`|Instructions after rows|None|Two lines explain partial renewal and Still true|drift|T-1041|`shots/renewFailed-light-pair.png`|
|`renewFailed`-47|`renewFailed`|Renewal description|Two lines|Three lines|drift|T-1041|`shots/renewFailed-light-pair.png`|
|`renewFailed`-48|`renewFailed`|Choice container|210×42 shared segmented track|200×36 grid of separate buttons|drift|T-1041|`shots/renewFailed-light-pair.png`|
|`renewFailed`-49|`renewFailed`|Choice spacing|2px|8px|drift|T-1041|`shots/renewFailed-light-pair.png`|
|`renewFailed`-50|`renewFailed`|Choice type|14px|13px|drift|T-1041|`shots/renewFailed-light-pair.png`|
|`renewFailed`-51|`renewFailed`|Choice line height|20.3px|18.57px|drift|T-1041|`shots/renewFailed-light-pair.png`|
|`renewFailed`-52|`renewFailed`|Choice horizontal padding|12px|0px|drift|T-1041|`shots/renewFailed-light-pair.png`|
|`renewFailed`-53|`renewFailed`|Giving label|One line|Two lines|drift|T-1041|`shots/renewFailed-light-pair.png`|
|`renewFailed`-54|`renewFailed`|Footer separator|Top rule|No rule|drift|T-1041|`shots/renewFailed-light-pair.png`|
|`renewFailed`-55|`renewFailed`|Selected Yes edge|Raised segment|1.5px inset ink ring and raised shadow|drift|T-1041|`shots/renewFailed-light-pair.png`|
|`renewFailed`-56|`renewFailed`|Corporate prayer status|One line|Two lines|drift|T-1041|`shots/renewFailed-light-pair.png`|
|`renewFailed`-57|`renewFailed`|Gatherings status|One line|Two lines|drift|T-1041|`shots/renewFailed-light-pair.png`|
|`renewFailed`-58|`renewFailed`|Current renewal format|Expiry date|Remaining days|drift|T-1041|`shots/renewFailed-light-pair.png`|
|`renewFailed`-59|`renewFailed`|Giving Yes position|794, 519|712, 183|drift|T-1041|`shots/renewFailed-light-pair.png`|
|`renewFailed`-60|`renewFailed`|Giving Not yet position|842, 519|816, 183|drift|T-1041|`shots/renewFailed-light-pair.png`|
|`renewFailed`-61|`renewFailed`|Corporate prayer Yes position|794, 377|712, 284|drift|T-1041|`shots/renewFailed-light-pair.png`|
|`renewFailed`-62|`renewFailed`|Corporate prayer Not yet position|842, 377|816, 284|drift|T-1041|`shots/renewFailed-light-pair.png`|
|`renewFailed`-63|`renewFailed`|Gatherings Yes position|794, 448|712, 503|drift|T-1041|`shots/renewFailed-light-pair.png`|
|`renewFailed`-64|`renewFailed`|Gatherings Not yet position|842, 448|816, 503|drift|T-1041|`shots/renewFailed-light-pair.png`|
|`renewFailed`-65|`renewFailed`|Corporate prayer alert|No failure state|Tinted inline warning with triangle|drift|T-1041|`shots/renewFailed-light-pair.png`|
|`renewFailed`-66|`renewFailed`|Corporate prayer recovery|No recovery action|Load the latest answers, 170×34|drift|T-1041|`shots/renewFailed-light-pair.png`|
|`renewFailed`-67|`renewFailed`|Gatherings alert|No failure state|Tinted inline warning with triangle|drift|T-1041|`shots/renewFailed-light-pair.png`|
|`renewFailed`-68|`renewFailed`|Gatherings recovery|No recovery action|Load the latest answers, 170×34|drift|T-1041|`shots/renewFailed-light-pair.png`|
|`renewFailed`-69|`renewFailed`|Footer action position|879, 608|781, 807|drift|T-1041|`shots/renewFailed-light-pair.png`|
|`renewFailed`-70|`renewFailed`|Secondary action size|Cancel 69×44|Cancel 85×44|drift|T-1041|`shots/renewFailed-light-pair.png`|
|`renewFailed`-71|`renewFailed`|Secondary horizontal padding|10px|18px|drift|T-1041|`shots/renewFailed-light-pair.png`|
|`renewFailed`-72|`renewFailed`|Secondary fill light|Transparent|rgb(237, 240, 244)|drift|T-1041|`shots/renewFailed-light-pair.png`|
|`renewFailed`-73|`renewFailed`|Secondary fill dark|Transparent|rgb(33, 38, 45)|drift|T-1041|`shots/renewFailed-dark-pair.png`|
|`renewFailed`-74|`renewFailed`|Top-right Close position|966, 260|878, 49|drift|T-1041|`shots/renewFailed-light-pair.png`|
|`renewFailed`-75|`renewFailed`|Close padding|1px 6px|0px|drift|T-1041|`shots/renewFailed-light-pair.png`|
|`renewFailed`-76|`renewFailed`|Secondary action position|800, 608|827, 753|drift|T-1041|`shots/renewFailed-light-pair.png`|
|`renewFailed`-77|`renewFailed`|Dialog title size|24px|22px|drift|T-1041|`shots/renewFailed-light-pair.png`|
|`renewFailed`-78|`renewFailed`|Dialog title line height|34.8px|26.4px|drift|T-1041|`shots/renewFailed-light-pair.png`|
|`renewSaved`-01|`renewSaved`|Main nav x|352|329|drift|T-1038|`shots/renewSaved-light-pair.png`|
|`renewSaved`-02|`renewSaved`|Main nav width|490|587|drift|T-1038|`shots/renewSaved-light-pair.png`|
|`renewSaved`-03|`renewSaved`|Main nav gap|2px|normal|drift|T-1038|`shots/renewSaved-light-pair.png`|
|`renewSaved`-04|`renewSaved`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/renewSaved-light-pair.png`|
|`renewSaved`-05|`renewSaved`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/renewSaved-light-pair.png`|
|`renewSaved`-06|`renewSaved`|Middle rail y|325|345|drift|T-1038|`shots/renewSaved-light-pair.png`|
|`renewSaved`-07|`renewSaved`|Middle rail height|222|170|drift|T-1038|`shots/renewSaved-light-pair.png`|
|`renewSaved`-08|`renewSaved`|Utility group x|984|1034|drift|T-1038|`shots/renewSaved-light-pair.png`|
|`renewSaved`-09|`renewSaved`|Utility group width|228|178|drift|T-1038|`shots/renewSaved-light-pair.png`|
|`renewSaved`-10|`renewSaved`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/renewSaved-light-pair.png`|
|`renewSaved`-11|`renewSaved`|Overview nav x|360|337|drift|T-1038|`shots/renewSaved-light-pair.png`|
|`renewSaved`-12|`renewSaved`|Overview nav line height|21.75px|18px|drift|T-1038|`shots/renewSaved-light-pair.png`|
|`renewSaved`-13|`renewSaved`|People nav x|453|429|drift|T-1038|`shots/renewSaved-light-pair.png`|
|`renewSaved`-14|`renewSaved`|People nav line height|21.75px|18px|drift|T-1038|`shots/renewSaved-light-pair.png`|
|`renewSaved`-15|`renewSaved`|Meetings nav x|528|504|drift|T-1038|`shots/renewSaved-light-pair.png`|
|`renewSaved`-16|`renewSaved`|Meetings nav line height|21.75px|18px|drift|T-1038|`shots/renewSaved-light-pair.png`|
|`renewSaved`-17|`renewSaved`|Tasks nav x|619|692|drift|T-1038|`shots/renewSaved-light-pair.png`|
|`renewSaved`-18|`renewSaved`|Tasks nav line height|21.75px|18px|drift|T-1038|`shots/renewSaved-light-pair.png`|
|`renewSaved`-19|`renewSaved`|Ministries nav x|685|758|drift|T-1038|`shots/renewSaved-light-pair.png`|
|`renewSaved`-20|`renewSaved`|Ministries nav line height|21.75px|18px|drift|T-1038|`shots/renewSaved-light-pair.png`|
|`renewSaved`-21|`renewSaved`|Wiki nav x|779|853|drift|T-1038|`shots/renewSaved-light-pair.png`|
|`renewSaved`-22|`renewSaved`|Wiki nav line height|21.75px|18px|drift|T-1038|`shots/renewSaved-light-pair.png`|
|`renewSaved`-23|`renewSaved`|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/renewSaved-light-pair.png`|
|`renewSaved`-24|`renewSaved`|Launch nav y|387|355|drift|T-1038|`shots/renewSaved-light-pair.png`|
|`renewSaved`-25|`renewSaved`|Plant Intelligence nav y|335|407|drift|T-1038|`shots/renewSaved-light-pair.png`|
|`renewSaved`-26|`renewSaved`|Documents nav y|491|459|drift|T-1038|`shots/renewSaved-light-pair.png`|
|`renewSaved`-27|`renewSaved`|Guide nav padding|1px 6px|0px|drift|T-1038|`shots/renewSaved-light-pair.png`|
|`renewSaved`-28|`renewSaved`|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/renewSaved-light-pair.png`|
|`renewSaved`-29|`renewSaved`|Page title width|690|1052|drift|T-1037|`shots/renewSaved-light-pair.png`|
|`renewSaved`-30|`renewSaved`|Page title weight|500|400|drift|T-1037|`shots/renewSaved-light-pair.png`|
|`renewSaved`-31|`renewSaved`|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/renewSaved-dark-pair.png`|
|`renewSaved`-32|`renewSaved`|Subtitle width|690|760|drift|T-1038|`shots/renewSaved-light-pair.png`|
|`renewSaved`-33|`renewSaved`|Dialog x|410|500|drift|T-1037|`shots/renewSaved-light-pair.png`|
|`renewSaved`-34|`renewSaved`|Dialog y|234|171|drift|T-1037|`shots/renewSaved-light-pair.png`|
|`renewSaved`-35|`renewSaved`|Dialog width|620|440|drift|T-1037|`shots/renewSaved-light-pair.png`|
|`renewSaved`-36|`renewSaved`|Dialog height|433|558|drift|T-1037|`shots/renewSaved-light-pair.png`|
|`renewSaved`-37|`renewSaved`|Dialog fill|`rgb(250, 251, 252)`|`rgb(255, 255, 255)`|drift|T-1037|`shots/renewSaved-light-pair.png`|
|`renewSaved`-38|`renewSaved`|Dialog dark fill|`rgb(22, 26, 31)`|`rgb(28, 32, 38)`|drift|T-1037|`shots/renewSaved-dark-pair.png`|
|`renewSaved`-39|`renewSaved`|Scrim alpha|32%|28%|drift|T-1037|`shots/renewSaved-light-pair.png`|
|`renewSaved`-40|`renewSaved`|Backdrop blur|3px|2px|drift|T-1037|`shots/renewSaved-light-pair.png`|
|`renewSaved`-41|`renewSaved`|Yes size|46×34|96×36|drift|T-1041|`shots/renewSaved-light-pair.png`|
|`renewSaved`-42|`renewSaved`|Third response|Not sure per row|No third `signalValue`|not built yet|Deferred|`shots/renewSaved-light-pair.png`|
|`renewSaved`-43|`renewSaved`|Footer|Single horizontal row|Save answers wraps below secondary action|drift|T-1041|`shots/renewSaved-light-pair.png`|
|`renewSaved`-44|`renewSaved`|Not yet size|72×34|96×36|drift|T-1041|`shots/renewSaved-light-pair.png`|
|`renewSaved`-45|`renewSaved`|Row order|Corporate prayer → prayer in gatherings → giving|Giving → corporate prayer → prayer in gatherings|drift|T-1041|`shots/renewSaved-light-pair.png`|
|`renewSaved`-46|`renewSaved`|Instructions after rows|None|Two lines explain partial renewal and Still true|drift|T-1041|`shots/renewSaved-light-pair.png`|
|`renewSaved`-47|`renewSaved`|Renewal description|Two lines|Three lines|drift|T-1041|`shots/renewSaved-light-pair.png`|
|`renewSaved`-48|`renewSaved`|Choice container|210×42 shared segmented track|200×36 grid of separate buttons|drift|T-1041|`shots/renewSaved-light-pair.png`|
|`renewSaved`-49|`renewSaved`|Choice spacing|2px|8px|drift|T-1041|`shots/renewSaved-light-pair.png`|
|`renewSaved`-50|`renewSaved`|Choice type|14px|13px|drift|T-1041|`shots/renewSaved-light-pair.png`|
|`renewSaved`-51|`renewSaved`|Choice line height|20.3px|18.57px|drift|T-1041|`shots/renewSaved-light-pair.png`|
|`renewSaved`-52|`renewSaved`|Choice horizontal padding|12px|0px|drift|T-1041|`shots/renewSaved-light-pair.png`|
|`renewSaved`-53|`renewSaved`|Giving label|One line|Two lines|drift|T-1041|`shots/renewSaved-light-pair.png`|
|`renewSaved`-54|`renewSaved`|Footer separator|Top rule|No rule|drift|T-1041|`shots/renewSaved-light-pair.png`|
|`renewSaved`-55|`renewSaved`|Giving Yes position|794, 519|712, 331|drift|T-1041|`shots/renewSaved-light-pair.png`|
|`renewSaved`-56|`renewSaved`|Giving Not yet position|842, 519|816, 331|drift|T-1041|`shots/renewSaved-light-pair.png`|
|`renewSaved`-57|`renewSaved`|Corporate prayer result|Yes segment in open dialog|Green check and Saved replace both choices|drift|T-1041|`shots/renewSaved-light-pair.png`|
|`renewSaved`-58|`renewSaved`|Gatherings result|Yes segment in open dialog|Green check and Saved replace both choices|drift|T-1041|`shots/renewSaved-light-pair.png`|
|`renewSaved`-59|`renewSaved`|Secondary action after save|Cancel before submit|Close after both confirmations|drift|T-1041|`shots/renewSaved-light-pair.png`|
|`renewSaved`-60|`renewSaved`|Footer action position|879, 608|781, 659|drift|T-1041|`shots/renewSaved-light-pair.png`|
|`renewSaved`-61|`renewSaved`|Secondary action size|Cancel 69×44|Close 76×44|drift|T-1041|`shots/renewSaved-light-pair.png`|
|`renewSaved`-62|`renewSaved`|Secondary horizontal padding|10px|18px|drift|T-1041|`shots/renewSaved-light-pair.png`|
|`renewSaved`-63|`renewSaved`|Secondary fill light|Transparent|rgb(237, 240, 244)|drift|T-1041|`shots/renewSaved-light-pair.png`|
|`renewSaved`-64|`renewSaved`|Secondary fill dark|Transparent|rgb(33, 38, 45)|drift|T-1041|`shots/renewSaved-dark-pair.png`|
|`renewSaved`-65|`renewSaved`|Top-right Close position|966, 260|878, 197|drift|T-1041|`shots/renewSaved-light-pair.png`|
|`renewSaved`-66|`renewSaved`|Close padding|1px 6px|0px|drift|T-1041|`shots/renewSaved-light-pair.png`|
|`renewSaved`-67|`renewSaved`|Secondary action position|800, 608|836, 605|drift|T-1041|`shots/renewSaved-light-pair.png`|
|`renewSaved`-68|`renewSaved`|Dialog title size|24px|22px|drift|T-1041|`shots/renewSaved-light-pair.png`|
|`renewSaved`-69|`renewSaved`|Dialog title line height|34.8px|26.4px|drift|T-1041|`shots/renewSaved-light-pair.png`|
|ni-01|ni|Main nav x|345|442|drift|T-1038|`shots/ni-light-pair.png`|
|ni-02|ni|Main nav width|490|353|drift|T-1038|`shots/ni-light-pair.png`|
|ni-03|ni|Main nav gap|2px|normal|drift|T-1038|`shots/ni-light-pair.png`|
|ni-04|ni|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/ni-light-pair.png`|
|ni-05|ni|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/ni-light-pair.png`|
|ni-06|ni|Middle rail y|325|364|drift|T-1038|`shots/ni-light-pair.png`|
|ni-07|ni|Middle rail height|222|170|drift|T-1038|`shots/ni-light-pair.png`|
|ni-08|ni|Utility rail y|690|742|drift|T-1038|`shots/ni-light-pair.png`|
|ni-09|ni|Utility rail height|170|118|drift|T-1038|`shots/ni-light-pair.png`|
|ni-10|ni|Utility group x|969|1027|drift|T-1038|`shots/ni-light-pair.png`|
|ni-11|ni|Utility group width|228|178|drift|T-1038|`shots/ni-light-pair.png`|
|ni-12|ni|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/ni-light-pair.png`|
|ni-13|ni|Notifications nav x|1027|1035|drift|T-1038|`shots/ni-light-pair.png`|
|ni-14|ni|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/ni-light-pair.png`|
|ni-15|ni|Send feedback nav y|700|752|drift|T-1038|`shots/ni-light-pair.png`|
|ni-16|ni|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/ni-light-pair.png`|
|ni-17|ni|Page title width|531|1293|drift|T-1037|`shots/ni-light-pair.png`|
|ni-18|ni|Page title height|55|42|drift|T-1037|`shots/ni-light-pair.png`|
|ni-19|ni|Page title size|52px|40px|drift|T-1037|`shots/ni-light-pair.png`|
|ni-20|ni|Page title weight|500|400|drift|T-1037|`shots/ni-light-pair.png`|
|ni-21|ni|Page title line height|54.6px|42px|drift|T-1037|`shots/ni-light-pair.png`|
|ni-22|ni|Page title tracking|-1.04px|-0.8px|drift|T-1037|`shots/ni-light-pair.png`|
|ni-23|ni|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/ni-dark-pair.png`|
|ni-24|ni|Subtitle y|171|158|drift|T-1038|`shots/ni-light-pair.png`|
|ni-25|ni|Subtitle width|663|760|drift|T-1038|`shots/ni-light-pair.png`|
|ni-26|ni|Context badge|Network view with blue dot|No badge|drift|T-1041|`shots/ni-light-pair.png`|
|ni-27|ni|Return button|Back to Harvest Point|Organization-specific navigation|drift|T-1041|`shots/ni-light-pair.png`|
|ni-28|ni|Invite|Invite a plant|Plant initiates the connection, organization approves in Connections|not built yet|Deferred|`shots/ni-light-pair.png`|
|ni-29|ni|Plants tab|Plants|Church plants or Your church plants|drift|T-1041|`shots/ni-light-pair.png`|
|ni-30|ni|Sender link|No tab between Plants and Intelligence|Sending churches inserted|drift|T-1041|`shots/ni-light-pair.png`|
|ni-31|ni|Plant total|First summary card|Only subtitle, oversight.`listPlants` plants.length|wiring-only|T-1041|`shots/ni-light-pair.png`|
|ni-32|ni|Territory count|States on first card|Absent, distinct `plantDirectoryRow`.`stateProvince`|wiring-only|T-1041|`shots/ni-light-pair.png`|
|ni-33|ni|Launching total|12-month tile|Absent, `listPlants` path.date on launch_sunday rows|wiring-only|T-1041|`shots/ni-light-pair.png`|
|ni-34|ni|Next launch|Earliest date and plant|Absent, `listPlants` name and path|wiring-only|T-1041|`shots/ni-light-pair.png`|
|ni-35|ni|Committed adults|Portfolio total|Directory has no age-qualified commitment aggregate|not built yet|Deferred|`shots/ni-light-pair.png`|
|ni-36|ni|Attention|Fourth summary tile|Absent, `listPlants` health supplies watch and launch_readiness|wiring-only|T-1041|`shots/ni-light-pair.png`|
|ni-37|ni|Directory position|`y442` after totals|Starts below tabs|drift|T-1041|`shots/ni-light-pair.png`|
|ni-38|ni|Sorting|Launch date|Name|drift|T-1041|`shots/ni-light-pair.png`|
|ni-39|ni|Search|260×40 field|No filter, `listPlants` name and city|wiring-only|T-1041|`shots/ni-light-pair.png`|
|ni-40|ni|Area chips|Named areas and counts|No area selector, `listPlants` city and region|wiring-only|T-1041|`shots/ni-light-pair.png`|
|ni-41|ni|Core group count|Count or Not shared per plant|Column absent. `oversight.getPlant` → `sections.people.counts.byStage.core_group` when shared. No bulk field in `listPlants`|wiring-only|T-1041|`shots/ni-light-pair.png`|
|ni-42|ni|Launch column|Launch|Launch or milestone|drift|T-1041|`shots/ni-light-pair.png`|
|ni-43|ni|Findings|Shared concern count|Health badge|drift|T-1041|`shots/ni-light-pair.png`|
|ni-44|ni|Link provenance|Not a table column|Extra Linked column|drift|T-1041|`shots/ni-light-pair.png`|
|ni-45|ni|Privacy|After five illustrated records|High on screen after one record|drift|T-1041|`shots/ni-light-pair.png`|
|net-01|net|Main nav x|345|442|drift|T-1038|`shots/net-light-pair.png`|
|net-02|net|Main nav width|490|353|drift|T-1038|`shots/net-light-pair.png`|
|net-03|net|Main nav gap|2px|normal|drift|T-1038|`shots/net-light-pair.png`|
|net-04|net|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/net-light-pair.png`|
|net-05|net|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/net-light-pair.png`|
|net-06|net|Middle rail y|325|364|drift|T-1038|`shots/net-light-pair.png`|
|net-07|net|Middle rail height|222|170|drift|T-1038|`shots/net-light-pair.png`|
|net-08|net|Utility rail y|690|742|drift|T-1038|`shots/net-light-pair.png`|
|net-09|net|Utility rail height|170|118|drift|T-1038|`shots/net-light-pair.png`|
|net-10|net|Utility group x|969|1027|drift|T-1038|`shots/net-light-pair.png`|
|net-11|net|Utility group width|228|178|drift|T-1038|`shots/net-light-pair.png`|
|net-12|net|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/net-light-pair.png`|
|net-13|net|Notifications nav x|1027|1035|drift|T-1038|`shots/net-light-pair.png`|
|net-14|net|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/net-light-pair.png`|
|net-15|net|Send feedback nav y|700|752|drift|T-1038|`shots/net-light-pair.png`|
|net-16|net|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/net-light-pair.png`|
|net-17|net|Page title width|531|1293|drift|T-1037|`shots/net-light-pair.png`|
|net-18|net|Page title height|55|42|drift|T-1037|`shots/net-light-pair.png`|
|net-19|net|Page title size|52px|40px|drift|T-1037|`shots/net-light-pair.png`|
|net-20|net|Page title weight|500|400|drift|T-1037|`shots/net-light-pair.png`|
|net-21|net|Page title line height|54.6px|42px|drift|T-1037|`shots/net-light-pair.png`|
|net-22|net|Page title tracking|-1.04px|-0.8px|drift|T-1037|`shots/net-light-pair.png`|
|net-23|net|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/net-dark-pair.png`|
|net-24|net|Subtitle y|171|158|drift|T-1038|`shots/net-light-pair.png`|
|net-25|net|Subtitle width|663|760|drift|T-1038|`shots/net-light-pair.png`|
|net-26|net|Context badge|Network view with blue dot|No badge|drift|T-1041|`shots/net-light-pair.png`|
|net-27|net|Return button|Back to Harvest Point|Organization-specific navigation|drift|T-1041|`shots/net-light-pair.png`|
|net-28|net|Invite|Invite a plant|Plant initiates the connection, organization approves in Connections|not built yet|Deferred|`shots/net-light-pair.png`|
|net-29|net|Plants tab|Plants|Church plants or Your church plants|drift|T-1041|`shots/net-light-pair.png`|
|net-30|net|Sender link|No tab between Plants and Intelligence|Sending churches inserted|drift|T-1041|`shots/net-light-pair.png`|
|net-31|net|Plant total|First summary card|Only subtitle, oversight.`listPlants` plants.length|wiring-only|T-1041|`shots/net-light-pair.png`|
|net-32|net|Territory count|States on first card|Absent, distinct `plantDirectoryRow`.`stateProvince`|wiring-only|T-1041|`shots/net-light-pair.png`|
|net-33|net|Launching total|12-month tile|Absent, `listPlants` path.date on launch_sunday rows|wiring-only|T-1041|`shots/net-light-pair.png`|
|net-34|net|Next launch|Earliest date and plant|Absent, `listPlants` name and path|wiring-only|T-1041|`shots/net-light-pair.png`|
|net-35|net|Committed adults|Portfolio total|Directory has no age-qualified commitment aggregate|not built yet|Deferred|`shots/net-light-pair.png`|
|net-36|net|Attention|Fourth summary tile|Absent, `listPlants` health supplies watch and launch_readiness|wiring-only|T-1041|`shots/net-light-pair.png`|
|net-37|net|Directory position|`y442` after totals|Starts below tabs|drift|T-1041|`shots/net-light-pair.png`|
|net-38|net|Sorting|Launch date|Name|drift|T-1041|`shots/net-light-pair.png`|
|net-39|net|Search|260×40 field|No filter, `listPlants` name and city|wiring-only|T-1041|`shots/net-light-pair.png`|
|net-40|net|Area chips|Named areas and counts|No area selector, `listPlants` city and region|wiring-only|T-1041|`shots/net-light-pair.png`|
|net-41|net|Core group count|Count or Not shared per plant|Column absent. `oversight.getPlant` → `sections.people.counts.byStage.core_group` when shared. No bulk field in `listPlants`|wiring-only|T-1041|`shots/net-light-pair.png`|
|net-42|net|Launch column|Launch|Launch or milestone|drift|T-1041|`shots/net-light-pair.png`|
|net-43|net|Findings|Shared concern count|Health badge|drift|T-1041|`shots/net-light-pair.png`|
|net-44|net|Link provenance|Not a table column|Extra Linked column|drift|T-1041|`shots/net-light-pair.png`|
|net-45|net|Privacy|After five illustrated records|High on screen after one record|drift|T-1041|`shots/net-light-pair.png`|
|hill-01|hill|Main nav x|345|441|drift|T-1038|`shots/hill-light-pair.png`|
|hill-02|hill|Main nav width|490|353|drift|T-1038|`shots/hill-light-pair.png`|
|hill-03|hill|Main nav gap|2px|normal|drift|T-1038|`shots/hill-light-pair.png`|
|hill-04|hill|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/hill-light-pair.png`|
|hill-05|hill|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/hill-light-pair.png`|
|hill-06|hill|Middle rail y|325|364|drift|T-1038|`shots/hill-light-pair.png`|
|hill-07|hill|Middle rail height|222|170|drift|T-1038|`shots/hill-light-pair.png`|
|hill-08|hill|Utility rail y|690|742|drift|T-1038|`shots/hill-light-pair.png`|
|hill-09|hill|Utility rail height|170|118|drift|T-1038|`shots/hill-light-pair.png`|
|hill-10|hill|Utility group x|969|1024|drift|T-1038|`shots/hill-light-pair.png`|
|hill-11|hill|Utility group width|228|178|drift|T-1038|`shots/hill-light-pair.png`|
|hill-12|hill|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/hill-light-pair.png`|
|hill-13|hill|Notifications nav x|1027|1032|drift|T-1038|`shots/hill-light-pair.png`|
|hill-14|hill|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/hill-light-pair.png`|
|hill-15|hill|Send feedback nav y|700|752|drift|T-1038|`shots/hill-light-pair.png`|
|hill-16|hill|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/hill-light-pair.png`|
|hill-17|hill|Page title width|531|1293|drift|T-1037|`shots/hill-light-pair.png`|
|hill-18|hill|Page title height|55|42|drift|T-1037|`shots/hill-light-pair.png`|
|hill-19|hill|Page title size|52px|40px|drift|T-1037|`shots/hill-light-pair.png`|
|hill-20|hill|Page title weight|500|400|drift|T-1037|`shots/hill-light-pair.png`|
|hill-21|hill|Page title line height|54.6px|42px|drift|T-1037|`shots/hill-light-pair.png`|
|hill-22|hill|Page title tracking|-1.04px|-0.8px|drift|T-1037|`shots/hill-light-pair.png`|
|hill-23|hill|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/hill-dark-pair.png`|
|hill-24|hill|Subtitle y|171|158|drift|T-1038|`shots/hill-light-pair.png`|
|hill-25|hill|Subtitle width|663|760|drift|T-1038|`shots/hill-light-pair.png`|
|hill-26|hill|Context badge|Network view with blue dot|No badge|drift|T-1041|`shots/hill-light-pair.png`|
|hill-27|hill|Return button|Back to Harvest Point|Organization-specific navigation|drift|T-1041|`shots/hill-light-pair.png`|
|hill-28|hill|Invite|Invite a plant|Plant initiates the connection, organization approves in Connections|not built yet|Deferred|`shots/hill-light-pair.png`|
|hill-29|hill|Plants tab|Plants|Church plants or Your church plants|drift|T-1041|`shots/hill-light-pair.png`|
|hill-30|hill|Sender link|No tab between Plants and Intelligence|Sending churches inserted|drift|T-1041|`shots/hill-light-pair.png`|
|hill-31|hill|Plant total|First summary card|Only subtitle, oversight.`listPlants` plants.length|wiring-only|T-1041|`shots/hill-light-pair.png`|
|hill-32|hill|Territory count|States on first card|Absent, distinct `plantDirectoryRow`.`stateProvince`|wiring-only|T-1041|`shots/hill-light-pair.png`|
|hill-33|hill|Launching total|12-month tile|Absent, `listPlants` path.date on launch_sunday rows|wiring-only|T-1041|`shots/hill-light-pair.png`|
|hill-34|hill|Next launch|Earliest date and plant|Absent, `listPlants` name and path|wiring-only|T-1041|`shots/hill-light-pair.png`|
|hill-35|hill|Committed adults|Portfolio total|Directory has no age-qualified commitment aggregate|not built yet|Deferred|`shots/hill-light-pair.png`|
|hill-36|hill|Attention|Fourth summary tile|Absent, `listPlants` health supplies watch and launch_readiness|wiring-only|T-1041|`shots/hill-light-pair.png`|
|hill-37|hill|Directory position|`y442` after totals|Starts below tabs|drift|T-1041|`shots/hill-light-pair.png`|
|hill-38|hill|Sorting|Launch date|Name|drift|T-1041|`shots/hill-light-pair.png`|
|hill-39|hill|Search|260×40 field|No filter, `listPlants` name and city|wiring-only|T-1041|`shots/hill-light-pair.png`|
|hill-40|hill|Area chips|Named areas and counts|No area selector, `listPlants` city and region|wiring-only|T-1041|`shots/hill-light-pair.png`|
|hill-41|hill|Core group count|Count or Not shared per plant|Column absent. `oversight.getPlant` → `sections.people.counts.byStage.core_group` when shared. No bulk field in `listPlants`|wiring-only|T-1041|`shots/hill-light-pair.png`|
|hill-42|hill|Launch column|Launch|Launch or milestone|drift|T-1041|`shots/hill-light-pair.png`|
|hill-43|hill|Findings|Shared concern count|Health badge|drift|T-1041|`shots/hill-light-pair.png`|
|hill-44|hill|Link provenance|Not a table column|Extra Linked column|drift|T-1041|`shots/hill-light-pair.png`|
|hill-45|hill|Privacy|After five illustrated records|High on screen after one record|drift|T-1041|`shots/hill-light-pair.png`|
|send-01|send|Main nav x|345|432|drift|T-1038|`shots/send-light-pair.png`|
|send-02|send|Main nav width|490|353|drift|T-1038|`shots/send-light-pair.png`|
|send-03|send|Main nav gap|2px|normal|drift|T-1038|`shots/send-light-pair.png`|
|send-04|send|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/send-light-pair.png`|
|send-05|send|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/send-light-pair.png`|
|send-06|send|Middle rail y|325|364|drift|T-1038|`shots/send-light-pair.png`|
|send-07|send|Middle rail height|222|170|drift|T-1038|`shots/send-light-pair.png`|
|send-08|send|Utility rail y|690|742|drift|T-1038|`shots/send-light-pair.png`|
|send-09|send|Utility rail height|170|118|drift|T-1038|`shots/send-light-pair.png`|
|send-10|send|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/send-light-pair.png`|
|send-11|send|Notifications nav x|1027|31|drift|T-1038|`shots/send-light-pair.png`|
|send-12|send|Notifications nav y|30|478|drift|T-1038|`shots/send-light-pair.png`|
|send-13|send|Notifications nav width|44|46|drift|T-1038|`shots/send-light-pair.png`|
|send-14|send|Notifications nav height|44|46|drift|T-1038|`shots/send-light-pair.png`|
|send-15|send|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/send-light-pair.png`|
|send-16|send|Send feedback nav y|700|752|drift|T-1038|`shots/send-light-pair.png`|
|send-17|send|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/send-light-pair.png`|
|send-18|send|Page title width|531|1293|drift|T-1037|`shots/send-light-pair.png`|
|send-19|send|Page title height|55|42|drift|T-1037|`shots/send-light-pair.png`|
|send-20|send|Page title size|52px|40px|drift|T-1037|`shots/send-light-pair.png`|
|send-21|send|Page title weight|500|400|drift|T-1037|`shots/send-light-pair.png`|
|send-22|send|Page title line height|54.6px|42px|drift|T-1037|`shots/send-light-pair.png`|
|send-23|send|Page title tracking|-1.04px|-0.8px|drift|T-1037|`shots/send-light-pair.png`|
|send-24|send|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/send-dark-pair.png`|
|send-25|send|Subtitle y|171|158|drift|T-1038|`shots/send-light-pair.png`|
|send-26|send|Subtitle width|663|760|drift|T-1038|`shots/send-light-pair.png`|
|send-27|send|Context badge|Network view with blue dot|No badge|drift|T-1041|`shots/send-light-pair.png`|
|send-28|send|Return button|Back to Harvest Point|Organization-specific navigation|drift|T-1041|`shots/send-light-pair.png`|
|send-29|send|Invite|Invite a plant|Plant initiates the connection, organization approves in Connections|not built yet|Deferred|`shots/send-light-pair.png`|
|send-30|send|Plants tab|Plants|Church plants or Your church plants|drift|T-1041|`shots/send-light-pair.png`|
|send-31|send|Plant total|First summary card|Only subtitle, oversight.`listPlants` plants.length|wiring-only|T-1041|`shots/send-light-pair.png`|
|send-32|send|Territory count|States on first card|Absent, distinct `plantDirectoryRow`.`stateProvince`|wiring-only|T-1041|`shots/send-light-pair.png`|
|send-33|send|Launching total|12-month tile|Absent, `listPlants` path.date on launch_sunday rows|wiring-only|T-1041|`shots/send-light-pair.png`|
|send-34|send|Next launch|Earliest date and plant|Absent, `listPlants` name and path|wiring-only|T-1041|`shots/send-light-pair.png`|
|send-35|send|Committed adults|Portfolio total|Directory has no age-qualified commitment aggregate|not built yet|Deferred|`shots/send-light-pair.png`|
|send-36|send|Attention|Fourth summary tile|Absent, `listPlants` health supplies watch and launch_readiness|wiring-only|T-1041|`shots/send-light-pair.png`|
|send-37|send|Directory position|`y442` after totals|Starts below tabs|drift|T-1041|`shots/send-light-pair.png`|
|send-38|send|Sorting|Launch date|Name|drift|T-1041|`shots/send-light-pair.png`|
|send-39|send|Search|260×40 field|No filter, `listPlants` name and city|wiring-only|T-1041|`shots/send-light-pair.png`|
|send-40|send|Area chips|Named areas and counts|No area selector, `listPlants` city and region|wiring-only|T-1041|`shots/send-light-pair.png`|
|send-41|send|Core group count|Count or Not shared per plant|Column absent. `oversight.getPlant` → `sections.people.counts.byStage.core_group` when shared. No bulk field in `listPlants`|wiring-only|T-1041|`shots/send-light-pair.png`|
|send-42|send|Launch column|Launch|Launch or milestone|drift|T-1041|`shots/send-light-pair.png`|
|send-43|send|Findings|Shared concern count|Health badge|drift|T-1041|`shots/send-light-pair.png`|
|send-44|send|Link provenance|Not a table column|Extra Linked column|drift|T-1041|`shots/send-light-pair.png`|
|send-45|send|Privacy|After five illustrated records|High on screen after one record|drift|T-1041|`shots/send-light-pair.png`|
|plant-01|plant|Main nav x|345|442|drift|T-1038|`shots/plant-light-pair.png`|
|plant-02|plant|Main nav width|490|353|drift|T-1038|`shots/plant-light-pair.png`|
|plant-03|plant|Main nav gap|2px|normal|drift|T-1038|`shots/plant-light-pair.png`|
|plant-04|plant|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/plant-light-pair.png`|
|plant-05|plant|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/plant-light-pair.png`|
|plant-06|plant|Middle rail y|325|364|drift|T-1038|`shots/plant-light-pair.png`|
|plant-07|plant|Middle rail height|222|170|drift|T-1038|`shots/plant-light-pair.png`|
|plant-08|plant|Utility rail y|690|742|drift|T-1038|`shots/plant-light-pair.png`|
|plant-09|plant|Utility rail height|170|118|drift|T-1038|`shots/plant-light-pair.png`|
|plant-10|plant|Utility group x|969|1027|drift|T-1038|`shots/plant-light-pair.png`|
|plant-11|plant|Utility group width|228|178|drift|T-1038|`shots/plant-light-pair.png`|
|plant-12|plant|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/plant-light-pair.png`|
|plant-13|plant|Notifications nav x|1027|1035|drift|T-1038|`shots/plant-light-pair.png`|
|plant-14|plant|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/plant-light-pair.png`|
|plant-15|plant|Send feedback nav y|700|752|drift|T-1038|`shots/plant-light-pair.png`|
|plant-16|plant|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/plant-light-pair.png`|
|plant-17|plant|Page title width|417|1087|drift|T-1037|`shots/plant-light-pair.png`|
|plant-18|plant|Page title height|55|42|drift|T-1037|`shots/plant-light-pair.png`|
|plant-19|plant|Page title size|52px|40px|drift|T-1037|`shots/plant-light-pair.png`|
|plant-20|plant|Page title weight|500|400|drift|T-1037|`shots/plant-light-pair.png`|
|plant-21|plant|Page title line height|54.6px|42px|drift|T-1037|`shots/plant-light-pair.png`|
|plant-22|plant|Page title tracking|-1.04px|-0.8px|drift|T-1037|`shots/plant-light-pair.png`|
|plant-23|plant|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/plant-dark-pair.png`|
|plant-24|plant|Subtitle y|201|188|drift|T-1038|`shots/plant-light-pair.png`|
|plant-25|plant|Subtitle width|585|760|drift|T-1038|`shots/plant-light-pair.png`|
|plant-26|plant|Subtitle height|22|26|drift|T-1038|`shots/plant-light-pair.png`|
|plant-27|plant|Breadcrumb|Organization then Plants|Shorter organization navigation|drift|T-1041|`shots/plant-light-pair.png`|
|plant-28|plant|Phase tag|Beside page title|In detail line|drift|T-1041|`shots/plant-light-pair.png`|
|plant-29|plant|Contact|Email planter|Directory has display name without contact address|not built yet|Deferred|`shots/plant-light-pair.png`|
|plant-30|plant|Phase chart|Weeks and benchmark ranges|No phase duration history in `oversight.getPlant`|not built yet|Deferred|`shots/plant-light-pair.png`|
|plant-31|plant|Launch placement|Right half card|Full-width band|drift|T-1041|`shots/plant-light-pair.png`|
|plant-32|plant|Readiness|Two stacked progress bars|Status and conditional summary|drift|T-1041|`shots/plant-light-pair.png`|
|plant-33|plant|Health|Within findings area|Own horizontal panel|drift|T-1041|`shots/plant-light-pair.png`|
|plant-34|plant|Region|Inline location|Separate reporting card|drift|T-1041|`shots/plant-light-pair.png`|
|plant-35|plant|Category row y|566|649|drift|T-1041|`shots/plant-light-pair.png`|
|plant-36|plant|Category gap|20px|16px|drift|T-1041|`shots/plant-light-pair.png`|
|plant-37|plant|Sharing|Six categories|Five primary sections|drift|T-1041|`shots/plant-light-pair.png`|
|plant-38|plant|Committed adults|46 committed adults|No age-qualified commitment count in the oversight contract (`peopleCounts`)|not built yet|Deferred|`shots/plant-light-pair.png`|
|plant-39|plant|Committed adult growth|+5 in 28 days|No history for this measure in `oversight.getPlant`|not built yet|Deferred|`shots/plant-light-pair.png`|
|plant-40|plant|People card width|418px|420px|drift|T-1041|`shots/plant-light-pair.png`|
|plant-41|plant|People card height|223px|254px|drift|T-1041|`shots/plant-light-pair.png`|
|plant-42|plant|People card horizontal padding|28px|22px|drift|T-1041|`shots/plant-light-pair.png`|
|plant-43|plant|People card vertical padding|26px|20px|drift|T-1041|`shots/plant-light-pair.png`|
|plant-44|plant|People total placement|Caption below stage bar|Headline above stage bar|drift|T-1041|`shots/plant-light-pair.png`|
|plant-45|plant|Stage key|Single line with stage count|Multirow stage legend|drift|T-1041|`shots/plant-light-pair.png`|
|plant-46|plant|Team status|Green shared tag|Compact status with dot|drift|T-1041|`shots/plant-light-pair.png`|
|`senderPlant`-01|`senderPlant`|Main nav x|345|432|drift|T-1038|`shots/senderPlant-light-pair.png`|
|`senderPlant`-02|`senderPlant`|Main nav width|490|353|drift|T-1038|`shots/senderPlant-light-pair.png`|
|`senderPlant`-03|`senderPlant`|Main nav gap|2px|normal|drift|T-1038|`shots/senderPlant-light-pair.png`|
|`senderPlant`-04|`senderPlant`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/senderPlant-light-pair.png`|
|`senderPlant`-05|`senderPlant`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/senderPlant-light-pair.png`|
|`senderPlant`-06|`senderPlant`|Middle rail y|325|364|drift|T-1038|`shots/senderPlant-light-pair.png`|
|`senderPlant`-07|`senderPlant`|Middle rail height|222|170|drift|T-1038|`shots/senderPlant-light-pair.png`|
|`senderPlant`-08|`senderPlant`|Utility rail y|690|742|drift|T-1038|`shots/senderPlant-light-pair.png`|
|`senderPlant`-09|`senderPlant`|Utility rail height|170|118|drift|T-1038|`shots/senderPlant-light-pair.png`|
|`senderPlant`-10|`senderPlant`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/senderPlant-light-pair.png`|
|`senderPlant`-11|`senderPlant`|Notifications nav x|1027|31|drift|T-1038|`shots/senderPlant-light-pair.png`|
|`senderPlant`-12|`senderPlant`|Notifications nav y|30|478|drift|T-1038|`shots/senderPlant-light-pair.png`|
|`senderPlant`-13|`senderPlant`|Notifications nav width|44|46|drift|T-1038|`shots/senderPlant-light-pair.png`|
|`senderPlant`-14|`senderPlant`|Notifications nav height|44|46|drift|T-1038|`shots/senderPlant-light-pair.png`|
|`senderPlant`-15|`senderPlant`|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/senderPlant-light-pair.png`|
|`senderPlant`-16|`senderPlant`|Send feedback nav y|700|752|drift|T-1038|`shots/senderPlant-light-pair.png`|
|`senderPlant`-17|`senderPlant`|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/senderPlant-light-pair.png`|
|`senderPlant`-18|`senderPlant`|Page title width|417|1087|drift|T-1037|`shots/senderPlant-light-pair.png`|
|`senderPlant`-19|`senderPlant`|Page title height|55|42|drift|T-1037|`shots/senderPlant-light-pair.png`|
|`senderPlant`-20|`senderPlant`|Page title size|52px|40px|drift|T-1037|`shots/senderPlant-light-pair.png`|
|`senderPlant`-21|`senderPlant`|Page title weight|500|400|drift|T-1037|`shots/senderPlant-light-pair.png`|
|`senderPlant`-22|`senderPlant`|Page title line height|54.6px|42px|drift|T-1037|`shots/senderPlant-light-pair.png`|
|`senderPlant`-23|`senderPlant`|Page title tracking|-1.04px|-0.8px|drift|T-1037|`shots/senderPlant-light-pair.png`|
|`senderPlant`-24|`senderPlant`|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/senderPlant-dark-pair.png`|
|`senderPlant`-25|`senderPlant`|Subtitle y|201|188|drift|T-1038|`shots/senderPlant-light-pair.png`|
|`senderPlant`-26|`senderPlant`|Subtitle width|585|760|drift|T-1038|`shots/senderPlant-light-pair.png`|
|`senderPlant`-27|`senderPlant`|Subtitle height|22|26|drift|T-1038|`shots/senderPlant-light-pair.png`|
|`senderPlant`-28|`senderPlant`|Breadcrumb|Organization then Plants|Shorter organization navigation|drift|T-1041|`shots/senderPlant-light-pair.png`|
|`senderPlant`-29|`senderPlant`|Phase tag|Beside page title|In detail line|drift|T-1041|`shots/senderPlant-light-pair.png`|
|`senderPlant`-30|`senderPlant`|Contact|Email planter|Directory has display name without contact address|not built yet|Deferred|`shots/senderPlant-light-pair.png`|
|`senderPlant`-31|`senderPlant`|Phase chart|Weeks and benchmark ranges|No phase duration history in `oversight.getPlant`|not built yet|Deferred|`shots/senderPlant-light-pair.png`|
|`senderPlant`-32|`senderPlant`|Launch placement|Right half card|Full-width band|drift|T-1041|`shots/senderPlant-light-pair.png`|
|`senderPlant`-33|`senderPlant`|Readiness|Two stacked progress bars|Status and conditional summary|drift|T-1041|`shots/senderPlant-light-pair.png`|
|`senderPlant`-34|`senderPlant`|Health|Within findings area|Own horizontal panel|drift|T-1041|`shots/senderPlant-light-pair.png`|
|`senderPlant`-35|`senderPlant`|Region|Inline location|Separate reporting card|drift|T-1041|`shots/senderPlant-light-pair.png`|
|`senderPlant`-36|`senderPlant`|Category row y|566|649|drift|T-1041|`shots/senderPlant-light-pair.png`|
|`senderPlant`-37|`senderPlant`|Category gap|20px|16px|drift|T-1041|`shots/senderPlant-light-pair.png`|
|`senderPlant`-38|`senderPlant`|Sharing|Six categories|Five primary sections|drift|T-1041|`shots/senderPlant-light-pair.png`|
|`senderPlant`-39|`senderPlant`|Committed adults|46 committed adults|No age-qualified commitment count in the oversight contract (`peopleCounts`)|not built yet|Deferred|`shots/senderPlant-light-pair.png`|
|`senderPlant`-40|`senderPlant`|Committed adult growth|+5 in 28 days|No history for this measure in `oversight.getPlant`|not built yet|Deferred|`shots/senderPlant-light-pair.png`|
|`senderPlant`-41|`senderPlant`|People card width|418px|420px|drift|T-1041|`shots/senderPlant-light-pair.png`|
|`senderPlant`-42|`senderPlant`|People card height|223px|254px|drift|T-1041|`shots/senderPlant-light-pair.png`|
|`senderPlant`-43|`senderPlant`|People card horizontal padding|28px|22px|drift|T-1041|`shots/senderPlant-light-pair.png`|
|`senderPlant`-44|`senderPlant`|People card vertical padding|26px|20px|drift|T-1041|`shots/senderPlant-light-pair.png`|
|`senderPlant`-45|`senderPlant`|People total placement|Caption below stage bar|Headline above stage bar|drift|T-1041|`shots/senderPlant-light-pair.png`|
|`senderPlant`-46|`senderPlant`|Stage key|Single line with stage count|Multirow stage legend|drift|T-1041|`shots/senderPlant-light-pair.png`|
|`senderPlant`-47|`senderPlant`|Team status|Green shared tag|Compact status with dot|drift|T-1041|`shots/senderPlant-light-pair.png`|
|`plantIndirect`-01|`plantIndirect`|Main nav x|345|441|drift|T-1038|`shots/plantIndirect-light-pair.png`|
|`plantIndirect`-02|`plantIndirect`|Main nav width|490|353|drift|T-1038|`shots/plantIndirect-light-pair.png`|
|`plantIndirect`-03|`plantIndirect`|Main nav gap|2px|normal|drift|T-1038|`shots/plantIndirect-light-pair.png`|
|`plantIndirect`-04|`plantIndirect`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/plantIndirect-light-pair.png`|
|`plantIndirect`-05|`plantIndirect`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/plantIndirect-light-pair.png`|
|`plantIndirect`-06|`plantIndirect`|Middle rail y|325|364|drift|T-1038|`shots/plantIndirect-light-pair.png`|
|`plantIndirect`-07|`plantIndirect`|Middle rail height|222|170|drift|T-1038|`shots/plantIndirect-light-pair.png`|
|`plantIndirect`-08|`plantIndirect`|Utility rail y|690|742|drift|T-1038|`shots/plantIndirect-light-pair.png`|
|`plantIndirect`-09|`plantIndirect`|Utility rail height|170|118|drift|T-1038|`shots/plantIndirect-light-pair.png`|
|`plantIndirect`-10|`plantIndirect`|Utility group x|969|1024|drift|T-1038|`shots/plantIndirect-light-pair.png`|
|`plantIndirect`-11|`plantIndirect`|Utility group width|228|178|drift|T-1038|`shots/plantIndirect-light-pair.png`|
|`plantIndirect`-12|`plantIndirect`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/plantIndirect-light-pair.png`|
|`plantIndirect`-13|`plantIndirect`|Notifications nav x|1027|1032|drift|T-1038|`shots/plantIndirect-light-pair.png`|
|`plantIndirect`-14|`plantIndirect`|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/plantIndirect-light-pair.png`|
|`plantIndirect`-15|`plantIndirect`|Send feedback nav y|700|752|drift|T-1038|`shots/plantIndirect-light-pair.png`|
|`plantIndirect`-16|`plantIndirect`|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/plantIndirect-light-pair.png`|
|`plantIndirect`-17|`plantIndirect`|Page title width|417|1087|drift|T-1037|`shots/plantIndirect-light-pair.png`|
|`plantIndirect`-18|`plantIndirect`|Page title height|55|42|drift|T-1037|`shots/plantIndirect-light-pair.png`|
|`plantIndirect`-19|`plantIndirect`|Page title size|52px|40px|drift|T-1037|`shots/plantIndirect-light-pair.png`|
|`plantIndirect`-20|`plantIndirect`|Page title weight|500|400|drift|T-1037|`shots/plantIndirect-light-pair.png`|
|`plantIndirect`-21|`plantIndirect`|Page title line height|54.6px|42px|drift|T-1037|`shots/plantIndirect-light-pair.png`|
|`plantIndirect`-22|`plantIndirect`|Page title tracking|-1.04px|-0.8px|drift|T-1037|`shots/plantIndirect-light-pair.png`|
|`plantIndirect`-23|`plantIndirect`|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/plantIndirect-dark-pair.png`|
|`plantIndirect`-24|`plantIndirect`|Subtitle y|201|188|drift|T-1038|`shots/plantIndirect-light-pair.png`|
|`plantIndirect`-25|`plantIndirect`|Subtitle width|585|760|drift|T-1038|`shots/plantIndirect-light-pair.png`|
|`plantIndirect`-26|`plantIndirect`|Subtitle height|22|26|drift|T-1038|`shots/plantIndirect-light-pair.png`|
|`plantIndirect`-27|`plantIndirect`|Breadcrumb|Organization then Plants|Shorter organization navigation|drift|T-1041|`shots/plantIndirect-light-pair.png`|
|`plantIndirect`-28|`plantIndirect`|Phase tag|Beside page title|In detail line|drift|T-1041|`shots/plantIndirect-light-pair.png`|
|`plantIndirect`-29|`plantIndirect`|Contact|Email planter|Directory has display name without contact address|not built yet|Deferred|`shots/plantIndirect-light-pair.png`|
|`plantIndirect`-30|`plantIndirect`|Phase chart|Weeks and benchmark ranges|No phase duration history in `oversight.getPlant`|not built yet|Deferred|`shots/plantIndirect-light-pair.png`|
|`plantIndirect`-31|`plantIndirect`|Launch placement|Right half card|Full-width band|drift|T-1041|`shots/plantIndirect-light-pair.png`|
|`plantIndirect`-32|`plantIndirect`|Readiness|Two stacked progress bars|Status and conditional summary|drift|T-1041|`shots/plantIndirect-light-pair.png`|
|`plantIndirect`-33|`plantIndirect`|Health|Within findings area|Own horizontal panel|drift|T-1041|`shots/plantIndirect-light-pair.png`|
|`plantIndirect`-34|`plantIndirect`|Region|Inline location|Separate reporting card|drift|T-1041|`shots/plantIndirect-light-pair.png`|
|`plantIndirect`-35|`plantIndirect`|Category row y|566|649|drift|T-1041|`shots/plantIndirect-light-pair.png`|
|`plantIndirect`-36|`plantIndirect`|Category gap|20px|16px|drift|T-1041|`shots/plantIndirect-light-pair.png`|
|`plantIndirect`-37|`plantIndirect`|Sharing|Six categories|Five primary sections|drift|T-1041|`shots/plantIndirect-light-pair.png`|
|`plantIndirect`-38|`plantIndirect`|Committed adults|46 committed adults|No age-qualified commitment count in the oversight contract (`peopleCounts`)|not built yet|Deferred|`shots/plantIndirect-light-pair.png`|
|`plantIndirect`-39|`plantIndirect`|Committed adult growth|+5 in 28 days|No history for this measure in `oversight.getPlant`|not built yet|Deferred|`shots/plantIndirect-light-pair.png`|
|`plantIndirect`-40|`plantIndirect`|People card width|418px|420px|drift|T-1041|`shots/plantIndirect-light-pair.png`|
|`plantIndirect`-41|`plantIndirect`|People card height|223px|254px|drift|T-1041|`shots/plantIndirect-light-pair.png`|
|`plantIndirect`-42|`plantIndirect`|People card horizontal padding|28px|22px|drift|T-1041|`shots/plantIndirect-light-pair.png`|
|`plantIndirect`-43|`plantIndirect`|People card vertical padding|26px|20px|drift|T-1041|`shots/plantIndirect-light-pair.png`|
|`plantIndirect`-44|`plantIndirect`|People total placement|Caption below stage bar|Headline above stage bar|drift|T-1041|`shots/plantIndirect-light-pair.png`|
|`plantIndirect`-45|`plantIndirect`|Stage key|Single line with stage count|Multirow stage legend|drift|T-1041|`shots/plantIndirect-light-pair.png`|
|`plantIndirect`-46|`plantIndirect`|Team status|Green shared tag|Compact status with dot|drift|T-1041|`shots/plantIndirect-light-pair.png`|
|patterns-01|patterns|Main nav x|345|450|drift|T-1038|`shots/patterns-light-pair.png`|
|patterns-02|patterns|Main nav width|490|353|drift|T-1038|`shots/patterns-light-pair.png`|
|patterns-03|patterns|Main nav gap|2px|normal|drift|T-1038|`shots/patterns-light-pair.png`|
|patterns-04|patterns|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/patterns-light-pair.png`|
|patterns-05|patterns|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/patterns-light-pair.png`|
|patterns-06|patterns|Middle rail y|325|364|drift|T-1038|`shots/patterns-light-pair.png`|
|patterns-07|patterns|Middle rail height|222|170|drift|T-1038|`shots/patterns-light-pair.png`|
|patterns-08|patterns|Utility rail y|690|742|drift|T-1038|`shots/patterns-light-pair.png`|
|patterns-09|patterns|Utility rail height|170|118|drift|T-1038|`shots/patterns-light-pair.png`|
|patterns-10|patterns|Utility group x|969|1042|drift|T-1038|`shots/patterns-light-pair.png`|
|patterns-11|patterns|Utility group width|228|178|drift|T-1038|`shots/patterns-light-pair.png`|
|patterns-12|patterns|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/patterns-light-pair.png`|
|patterns-13|patterns|Notifications nav x|1027|1050|drift|T-1038|`shots/patterns-light-pair.png`|
|patterns-14|patterns|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/patterns-light-pair.png`|
|patterns-15|patterns|Send feedback nav y|700|752|drift|T-1038|`shots/patterns-light-pair.png`|
|patterns-16|patterns|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/patterns-light-pair.png`|
|patterns-17|patterns|Page title width|457|1308|drift|T-1037|`shots/patterns-light-pair.png`|
|patterns-18|patterns|Page title height|55|42|drift|T-1037|`shots/patterns-light-pair.png`|
|patterns-19|patterns|Page title size|52px|40px|drift|T-1037|`shots/patterns-light-pair.png`|
|patterns-20|patterns|Page title weight|500|400|drift|T-1037|`shots/patterns-light-pair.png`|
|patterns-21|patterns|Page title line height|54.6px|42px|drift|T-1037|`shots/patterns-light-pair.png`|
|patterns-22|patterns|Page title tracking|-1.04px|-0.8px|drift|T-1037|`shots/patterns-light-pair.png`|
|patterns-23|patterns|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/patterns-dark-pair.png`|
|patterns-24|patterns|Subtitle y|171|158|drift|T-1038|`shots/patterns-light-pair.png`|
|patterns-25|patterns|Subtitle width|800|760|drift|T-1038|`shots/patterns-light-pair.png`|
|patterns-26|patterns|Subtitle height|22|44|drift|T-1038|`shots/patterns-light-pair.png`|
|patterns-27|patterns|Context badge|Network view with blue dot|No badge|drift|T-1041|`shots/patterns-light-pair.png`|
|patterns-28|patterns|Return button|Back to Harvest Point|Organization-specific navigation|drift|T-1041|`shots/patterns-light-pair.png`|
|patterns-29|patterns|Invite|Invite a plant|Plant initiates the connection, organization approves in Connections|not built yet|Deferred|`shots/patterns-light-pair.png`|
|patterns-30|patterns|Plants tab|Plants|Church plants or Your church plants|drift|T-1041|`shots/patterns-light-pair.png`|
|patterns-31|patterns|Sender link|No tab between Plants and Intelligence|Sending churches inserted|drift|T-1041|`shots/patterns-light-pair.png`|
|patterns-32|patterns|Header description|One line with lens instructions|Two lines including minimum sample|drift|T-1041|`shots/patterns-light-pair.png`|
|patterns-33|patterns|Rubric note|Inline information row|How this works panel at `y292`|drift|T-1041|`shots/patterns-light-pair.png`|
|patterns-34|patterns|Refresh|Absent|Button in run panel|drift|T-1041|`shots/patterns-light-pair.png`|
|patterns-35|patterns|Run selection|Absent|Timestamp panel|drift|T-1041|`shots/patterns-light-pair.png`|
|patterns-36|patterns|Scope|Named places as chips|Grouping levels in inset strip|drift|T-1041|`shots/patterns-light-pair.png`|
|patterns-37|patterns|Scope totals|Count badges on choices|No badges, `readIntelligence` groups supply rows.length for loaded level|wiring-only|T-1041|`shots/patterns-light-pair.png`|
|patterns-38|patterns|Group heading|No separate heading|Place or portfolio title above pattern|drift|T-1041|`shots/patterns-light-pair.png`|
|patterns-39|patterns|Hero x|106|135|drift|T-1041|`shots/patterns-light-pair.png`|
|patterns-40|patterns|Hero y|369|680|drift|T-1041|`shots/patterns-light-pair.png`|
|patterns-41|patterns|Hero width|764px|1250px|drift|T-1041|`shots/patterns-light-pair.png`|
|patterns-42|patterns|Hero height|404px|219px|drift|T-1041|`shots/patterns-light-pair.png`|
|patterns-43|patterns|Hero fill|Sage gradient|White|drift|T-1041|`shots/patterns-light-pair.png`|
|patterns-44|patterns|Hero dark fill|Sage gradient|Dark raised surface|drift|T-1041|`shots/patterns-dark-pair.png`|
|patterns-45|patterns|Hero stroke|0px|1px translucent edge|drift|T-1041|`shots/patterns-light-pair.png`|
|patterns-46|patterns|Hero vertical padding|28px|18px|drift|T-1041|`shots/patterns-light-pair.png`|
|patterns-47|patterns|Hero horizontal padding|30px|20px|drift|T-1041|`shots/patterns-light-pair.png`|
|patterns-48|patterns|Finding icon|Wand in pill|Amber tile|drift|T-1041|`shots/patterns-light-pair.png`|
|patterns-49|patterns|Headline size|27px|13px|drift|T-1041|`shots/patterns-light-pair.png`|
|patterns-50|patterns|Headline weight|400|600|drift|T-1041|`shots/patterns-light-pair.png`|
|patterns-51|patterns|Headline line height|31.86px|18.57px|drift|T-1041|`shots/patterns-light-pair.png`|
|patterns-52|patterns|Magnitude|Large ratio|Counts inside prose|drift|T-1041|`shots/patterns-light-pair.png`|
|patterns-53|patterns|Attribution|Coverage in upper corner|Group heading and evidence sentence|drift|T-1041|`shots/patterns-light-pair.png`|
|patterns-54|patterns|Plant access|See the plants button opens dialog|Underlined names inside finding|drift|T-1041|`shots/patterns-light-pair.png`|
|patterns-55|patterns|Suggested next step|No separate recommendation line|Inline advice under names|drift|T-1041|`shots/patterns-light-pair.png`|
|patterns-56|patterns|Rating|Absent|Useful and Not useful|drift|T-1041|`shots/patterns-light-pair.png`|
|patterns-57|patterns|Evidence|509px panel at right|No separate panel|drift|T-1041|`shots/patterns-light-pair.png`|
|patterns-58|patterns|Findings coverage|Blue proportional bar|No bar, `readIntelligence` group rows expose shared status|wiring-only|T-1041|`shots/patterns-light-pair.png`|
|patterns-59|patterns|People coverage|Blue proportional bar|No bar, `oversight.getPlant` sections.people.status per permitted detail|wiring-only|T-1041|`shots/patterns-light-pair.png`|
|patterns-60|patterns|Meetings coverage|Blue proportional bar|No bar, `oversight.getPlant` sections.meetings.status per permitted detail|wiring-only|T-1041|`shots/patterns-light-pair.png`|
|patterns-61|patterns|Tasks coverage|Blue proportional bar|No bar, `oversight.getPlant` sections.tasks.status per permitted detail|wiring-only|T-1041|`shots/patterns-light-pair.png`|
|patterns-62|patterns|Ministry coverage|Blue proportional bar|No bar, `oversight.getPlant` sections.`ministryTeams`.status per permitted detail|wiring-only|T-1041|`shots/patterns-light-pair.png`|
|patterns-63|patterns|Wiki coverage|Blue proportional bar|No bar, `oversight.getPlant` sections.wiki.status per permitted detail|wiring-only|T-1041|`shots/patterns-light-pair.png`|
|patterns-64|patterns|Evry explanation|Ask Evry why|No pattern explanation action in the organization intelligence view|not built yet|Deferred|`shots/patterns-light-pair.png`|
|patterns-65|patterns|Lens heading|`y793`|No lens section after finding|drift|T-1041|`shots/patterns-light-pair.png`|
|`patternState`-01|`patternState`|Main nav x|345|450|drift|T-1038|`shots/patternState-light-pair.png`|
|`patternState`-02|`patternState`|Main nav width|490|353|drift|T-1038|`shots/patternState-light-pair.png`|
|`patternState`-03|`patternState`|Main nav gap|2px|normal|drift|T-1038|`shots/patternState-light-pair.png`|
|`patternState`-04|`patternState`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/patternState-light-pair.png`|
|`patternState`-05|`patternState`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/patternState-light-pair.png`|
|`patternState`-06|`patternState`|Middle rail y|325|364|drift|T-1038|`shots/patternState-light-pair.png`|
|`patternState`-07|`patternState`|Middle rail height|222|170|drift|T-1038|`shots/patternState-light-pair.png`|
|`patternState`-08|`patternState`|Utility rail y|690|742|drift|T-1038|`shots/patternState-light-pair.png`|
|`patternState`-09|`patternState`|Utility rail height|170|118|drift|T-1038|`shots/patternState-light-pair.png`|
|`patternState`-10|`patternState`|Utility group x|969|1042|drift|T-1038|`shots/patternState-light-pair.png`|
|`patternState`-11|`patternState`|Utility group width|228|178|drift|T-1038|`shots/patternState-light-pair.png`|
|`patternState`-12|`patternState`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/patternState-light-pair.png`|
|`patternState`-13|`patternState`|Notifications nav x|1027|1050|drift|T-1038|`shots/patternState-light-pair.png`|
|`patternState`-14|`patternState`|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/patternState-light-pair.png`|
|`patternState`-15|`patternState`|Send feedback nav y|700|752|drift|T-1038|`shots/patternState-light-pair.png`|
|`patternState`-16|`patternState`|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/patternState-light-pair.png`|
|`patternState`-17|`patternState`|Page title width|457|1308|drift|T-1037|`shots/patternState-light-pair.png`|
|`patternState`-18|`patternState`|Page title height|55|42|drift|T-1037|`shots/patternState-light-pair.png`|
|`patternState`-19|`patternState`|Page title size|52px|40px|drift|T-1037|`shots/patternState-light-pair.png`|
|`patternState`-20|`patternState`|Page title weight|500|400|drift|T-1037|`shots/patternState-light-pair.png`|
|`patternState`-21|`patternState`|Page title line height|54.6px|42px|drift|T-1037|`shots/patternState-light-pair.png`|
|`patternState`-22|`patternState`|Page title tracking|-1.04px|-0.8px|drift|T-1037|`shots/patternState-light-pair.png`|
|`patternState`-23|`patternState`|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/patternState-dark-pair.png`|
|`patternState`-24|`patternState`|Subtitle y|171|158|drift|T-1038|`shots/patternState-light-pair.png`|
|`patternState`-25|`patternState`|Subtitle width|800|760|drift|T-1038|`shots/patternState-light-pair.png`|
|`patternState`-26|`patternState`|Subtitle height|22|44|drift|T-1038|`shots/patternState-light-pair.png`|
|`patternState`-27|`patternState`|Context badge|Network view with blue dot|No badge|drift|T-1041|`shots/patternState-light-pair.png`|
|`patternState`-28|`patternState`|Return button|Back to Harvest Point|Organization-specific navigation|drift|T-1041|`shots/patternState-light-pair.png`|
|`patternState`-29|`patternState`|Invite|Invite a plant|Plant initiates the connection, organization approves in Connections|not built yet|Deferred|`shots/patternState-light-pair.png`|
|`patternState`-30|`patternState`|Plants tab|Plants|Church plants or Your church plants|drift|T-1041|`shots/patternState-light-pair.png`|
|`patternState`-31|`patternState`|Sender link|No tab between Plants and Intelligence|Sending churches inserted|drift|T-1041|`shots/patternState-light-pair.png`|
|`patternState`-32|`patternState`|Header description|One line with lens instructions|Two lines including minimum sample|drift|T-1041|`shots/patternState-light-pair.png`|
|`patternState`-33|`patternState`|Rubric note|Inline information row|How this works panel at `y292`|drift|T-1041|`shots/patternState-light-pair.png`|
|`patternState`-34|`patternState`|Refresh|Absent|Button in run panel|drift|T-1041|`shots/patternState-light-pair.png`|
|`patternState`-35|`patternState`|Run selection|Absent|Timestamp panel|drift|T-1041|`shots/patternState-light-pair.png`|
|`patternState`-36|`patternState`|Scope|Named places as chips|Grouping levels in inset strip|drift|T-1041|`shots/patternState-light-pair.png`|
|`patternState`-37|`patternState`|Scope totals|Count badges on choices|No badges, `readIntelligence` groups supply rows.length for loaded level|wiring-only|T-1041|`shots/patternState-light-pair.png`|
|`patternState`-38|`patternState`|Group heading|No separate heading|Place or portfolio title above pattern|drift|T-1041|`shots/patternState-light-pair.png`|
|`patternState`-39|`patternState`|Hero x|106|135|drift|T-1041|`shots/patternState-light-pair.png`|
|`patternState`-40|`patternState`|Hero y|369|680|drift|T-1041|`shots/patternState-light-pair.png`|
|`patternState`-41|`patternState`|Hero width|764px|1250px|drift|T-1041|`shots/patternState-light-pair.png`|
|`patternState`-42|`patternState`|Hero height|404px|219px|drift|T-1041|`shots/patternState-light-pair.png`|
|`patternState`-43|`patternState`|Hero fill|Sage gradient|White|drift|T-1041|`shots/patternState-light-pair.png`|
|`patternState`-44|`patternState`|Hero dark fill|Sage gradient|Dark raised surface|drift|T-1041|`shots/patternState-dark-pair.png`|
|`patternState`-45|`patternState`|Hero stroke|0px|1px translucent edge|drift|T-1041|`shots/patternState-light-pair.png`|
|`patternState`-46|`patternState`|Hero vertical padding|28px|18px|drift|T-1041|`shots/patternState-light-pair.png`|
|`patternState`-47|`patternState`|Hero horizontal padding|30px|20px|drift|T-1041|`shots/patternState-light-pair.png`|
|`patternState`-48|`patternState`|Finding icon|Wand in pill|Amber tile|drift|T-1041|`shots/patternState-light-pair.png`|
|`patternState`-49|`patternState`|Headline size|27px|13px|drift|T-1041|`shots/patternState-light-pair.png`|
|`patternState`-50|`patternState`|Headline weight|400|600|drift|T-1041|`shots/patternState-light-pair.png`|
|`patternState`-51|`patternState`|Headline line height|31.86px|18.57px|drift|T-1041|`shots/patternState-light-pair.png`|
|`patternState`-52|`patternState`|Magnitude|Large ratio|Counts inside prose|drift|T-1041|`shots/patternState-light-pair.png`|
|`patternState`-53|`patternState`|Attribution|Coverage in upper corner|Group heading and evidence sentence|drift|T-1041|`shots/patternState-light-pair.png`|
|`patternState`-54|`patternState`|Plant access|See the plants button opens dialog|Underlined names inside finding|drift|T-1041|`shots/patternState-light-pair.png`|
|`patternState`-55|`patternState`|Suggested next step|No separate recommendation line|Inline advice under names|drift|T-1041|`shots/patternState-light-pair.png`|
|`patternState`-56|`patternState`|Rating|Absent|Useful and Not useful|drift|T-1041|`shots/patternState-light-pair.png`|
|`patternState`-57|`patternState`|Evidence|509px panel at right|No separate panel|drift|T-1041|`shots/patternState-light-pair.png`|
|`patternState`-58|`patternState`|Findings coverage|Blue proportional bar|No bar, `readIntelligence` group rows expose shared status|wiring-only|T-1041|`shots/patternState-light-pair.png`|
|`patternState`-59|`patternState`|People coverage|Blue proportional bar|No bar, `oversight.getPlant` sections.people.status per permitted detail|wiring-only|T-1041|`shots/patternState-light-pair.png`|
|`patternState`-60|`patternState`|Meetings coverage|Blue proportional bar|No bar, `oversight.getPlant` sections.meetings.status per permitted detail|wiring-only|T-1041|`shots/patternState-light-pair.png`|
|`patternState`-61|`patternState`|Tasks coverage|Blue proportional bar|No bar, `oversight.getPlant` sections.tasks.status per permitted detail|wiring-only|T-1041|`shots/patternState-light-pair.png`|
|`patternState`-62|`patternState`|Ministry coverage|Blue proportional bar|No bar, `oversight.getPlant` sections.`ministryTeams`.status per permitted detail|wiring-only|T-1041|`shots/patternState-light-pair.png`|
|`patternState`-63|`patternState`|Wiki coverage|Blue proportional bar|No bar, `oversight.getPlant` sections.wiki.status per permitted detail|wiring-only|T-1041|`shots/patternState-light-pair.png`|
|`patternState`-64|`patternState`|Evry explanation|Ask Evry why|No pattern explanation action in the organization intelligence view|not built yet|Deferred|`shots/patternState-light-pair.png`|
|`patternState`-65|`patternState`|Lens heading|`y793`|No lens section after finding|drift|T-1041|`shots/patternState-light-pair.png`|
|`patternCountry`-01|`patternCountry`|Main nav x|345|450|drift|T-1038|`shots/patternCountry-light-pair.png`|
|`patternCountry`-02|`patternCountry`|Main nav width|490|353|drift|T-1038|`shots/patternCountry-light-pair.png`|
|`patternCountry`-03|`patternCountry`|Main nav gap|2px|normal|drift|T-1038|`shots/patternCountry-light-pair.png`|
|`patternCountry`-04|`patternCountry`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/patternCountry-light-pair.png`|
|`patternCountry`-05|`patternCountry`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/patternCountry-light-pair.png`|
|`patternCountry`-06|`patternCountry`|Middle rail y|325|364|drift|T-1038|`shots/patternCountry-light-pair.png`|
|`patternCountry`-07|`patternCountry`|Middle rail height|222|170|drift|T-1038|`shots/patternCountry-light-pair.png`|
|`patternCountry`-08|`patternCountry`|Utility rail y|690|742|drift|T-1038|`shots/patternCountry-light-pair.png`|
|`patternCountry`-09|`patternCountry`|Utility rail height|170|118|drift|T-1038|`shots/patternCountry-light-pair.png`|
|`patternCountry`-10|`patternCountry`|Utility group x|969|1042|drift|T-1038|`shots/patternCountry-light-pair.png`|
|`patternCountry`-11|`patternCountry`|Utility group width|228|178|drift|T-1038|`shots/patternCountry-light-pair.png`|
|`patternCountry`-12|`patternCountry`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/patternCountry-light-pair.png`|
|`patternCountry`-13|`patternCountry`|Notifications nav x|1027|1050|drift|T-1038|`shots/patternCountry-light-pair.png`|
|`patternCountry`-14|`patternCountry`|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/patternCountry-light-pair.png`|
|`patternCountry`-15|`patternCountry`|Send feedback nav y|700|752|drift|T-1038|`shots/patternCountry-light-pair.png`|
|`patternCountry`-16|`patternCountry`|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/patternCountry-light-pair.png`|
|`patternCountry`-17|`patternCountry`|Page title width|457|1308|drift|T-1037|`shots/patternCountry-light-pair.png`|
|`patternCountry`-18|`patternCountry`|Page title height|55|42|drift|T-1037|`shots/patternCountry-light-pair.png`|
|`patternCountry`-19|`patternCountry`|Page title size|52px|40px|drift|T-1037|`shots/patternCountry-light-pair.png`|
|`patternCountry`-20|`patternCountry`|Page title weight|500|400|drift|T-1037|`shots/patternCountry-light-pair.png`|
|`patternCountry`-21|`patternCountry`|Page title line height|54.6px|42px|drift|T-1037|`shots/patternCountry-light-pair.png`|
|`patternCountry`-22|`patternCountry`|Page title tracking|-1.04px|-0.8px|drift|T-1037|`shots/patternCountry-light-pair.png`|
|`patternCountry`-23|`patternCountry`|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/patternCountry-dark-pair.png`|
|`patternCountry`-24|`patternCountry`|Subtitle y|171|158|drift|T-1038|`shots/patternCountry-light-pair.png`|
|`patternCountry`-25|`patternCountry`|Subtitle width|800|760|drift|T-1038|`shots/patternCountry-light-pair.png`|
|`patternCountry`-26|`patternCountry`|Subtitle height|22|44|drift|T-1038|`shots/patternCountry-light-pair.png`|
|`patternCountry`-27|`patternCountry`|Context badge|Network view with blue dot|No badge|drift|T-1041|`shots/patternCountry-light-pair.png`|
|`patternCountry`-28|`patternCountry`|Return button|Back to Harvest Point|Organization-specific navigation|drift|T-1041|`shots/patternCountry-light-pair.png`|
|`patternCountry`-29|`patternCountry`|Invite|Invite a plant|Plant initiates the connection, organization approves in Connections|not built yet|Deferred|`shots/patternCountry-light-pair.png`|
|`patternCountry`-30|`patternCountry`|Plants tab|Plants|Church plants or Your church plants|drift|T-1041|`shots/patternCountry-light-pair.png`|
|`patternCountry`-31|`patternCountry`|Sender link|No tab between Plants and Intelligence|Sending churches inserted|drift|T-1041|`shots/patternCountry-light-pair.png`|
|`patternCountry`-32|`patternCountry`|Header description|One line with lens instructions|Two lines including minimum sample|drift|T-1041|`shots/patternCountry-light-pair.png`|
|`patternCountry`-33|`patternCountry`|Rubric note|Inline information row|How this works panel at `y292`|drift|T-1041|`shots/patternCountry-light-pair.png`|
|`patternCountry`-34|`patternCountry`|Refresh|Absent|Button in run panel|drift|T-1041|`shots/patternCountry-light-pair.png`|
|`patternCountry`-35|`patternCountry`|Run selection|Absent|Timestamp panel|drift|T-1041|`shots/patternCountry-light-pair.png`|
|`patternCountry`-36|`patternCountry`|Scope|Named places as chips|Grouping levels in inset strip|drift|T-1041|`shots/patternCountry-light-pair.png`|
|`patternCountry`-37|`patternCountry`|Scope totals|Count badges on choices|No badges, `readIntelligence` groups supply rows.length for loaded level|wiring-only|T-1041|`shots/patternCountry-light-pair.png`|
|`patternCountry`-38|`patternCountry`|Group heading|No separate heading|Place or portfolio title above pattern|drift|T-1041|`shots/patternCountry-light-pair.png`|
|`patternCountry`-39|`patternCountry`|Hero x|106|135|drift|T-1041|`shots/patternCountry-light-pair.png`|
|`patternCountry`-40|`patternCountry`|Hero y|369|680|drift|T-1041|`shots/patternCountry-light-pair.png`|
|`patternCountry`-41|`patternCountry`|Hero width|764px|1250px|drift|T-1041|`shots/patternCountry-light-pair.png`|
|`patternCountry`-42|`patternCountry`|Hero height|404px|219px|drift|T-1041|`shots/patternCountry-light-pair.png`|
|`patternCountry`-43|`patternCountry`|Hero fill|Sage gradient|White|drift|T-1041|`shots/patternCountry-light-pair.png`|
|`patternCountry`-44|`patternCountry`|Hero dark fill|Sage gradient|Dark raised surface|drift|T-1041|`shots/patternCountry-dark-pair.png`|
|`patternCountry`-45|`patternCountry`|Hero stroke|0px|1px translucent edge|drift|T-1041|`shots/patternCountry-light-pair.png`|
|`patternCountry`-46|`patternCountry`|Hero vertical padding|28px|18px|drift|T-1041|`shots/patternCountry-light-pair.png`|
|`patternCountry`-47|`patternCountry`|Hero horizontal padding|30px|20px|drift|T-1041|`shots/patternCountry-light-pair.png`|
|`patternCountry`-48|`patternCountry`|Finding icon|Wand in pill|Amber tile|drift|T-1041|`shots/patternCountry-light-pair.png`|
|`patternCountry`-49|`patternCountry`|Headline size|27px|13px|drift|T-1041|`shots/patternCountry-light-pair.png`|
|`patternCountry`-50|`patternCountry`|Headline weight|400|600|drift|T-1041|`shots/patternCountry-light-pair.png`|
|`patternCountry`-51|`patternCountry`|Headline line height|31.86px|18.57px|drift|T-1041|`shots/patternCountry-light-pair.png`|
|`patternCountry`-52|`patternCountry`|Magnitude|Large ratio|Counts inside prose|drift|T-1041|`shots/patternCountry-light-pair.png`|
|`patternCountry`-53|`patternCountry`|Attribution|Coverage in upper corner|Group heading and evidence sentence|drift|T-1041|`shots/patternCountry-light-pair.png`|
|`patternCountry`-54|`patternCountry`|Plant access|See the plants button opens dialog|Underlined names inside finding|drift|T-1041|`shots/patternCountry-light-pair.png`|
|`patternCountry`-55|`patternCountry`|Suggested next step|No separate recommendation line|Inline advice under names|drift|T-1041|`shots/patternCountry-light-pair.png`|
|`patternCountry`-56|`patternCountry`|Rating|Absent|Useful and Not useful|drift|T-1041|`shots/patternCountry-light-pair.png`|
|`patternCountry`-57|`patternCountry`|Evidence|509px panel at right|No separate panel|drift|T-1041|`shots/patternCountry-light-pair.png`|
|`patternCountry`-58|`patternCountry`|Findings coverage|Blue proportional bar|No bar, `readIntelligence` group rows expose shared status|wiring-only|T-1041|`shots/patternCountry-light-pair.png`|
|`patternCountry`-59|`patternCountry`|People coverage|Blue proportional bar|No bar, `oversight.getPlant` sections.people.status per permitted detail|wiring-only|T-1041|`shots/patternCountry-light-pair.png`|
|`patternCountry`-60|`patternCountry`|Meetings coverage|Blue proportional bar|No bar, `oversight.getPlant` sections.meetings.status per permitted detail|wiring-only|T-1041|`shots/patternCountry-light-pair.png`|
|`patternCountry`-61|`patternCountry`|Tasks coverage|Blue proportional bar|No bar, `oversight.getPlant` sections.tasks.status per permitted detail|wiring-only|T-1041|`shots/patternCountry-light-pair.png`|
|`patternCountry`-62|`patternCountry`|Ministry coverage|Blue proportional bar|No bar, `oversight.getPlant` sections.`ministryTeams`.status per permitted detail|wiring-only|T-1041|`shots/patternCountry-light-pair.png`|
|`patternCountry`-63|`patternCountry`|Wiki coverage|Blue proportional bar|No bar, `oversight.getPlant` sections.wiki.status per permitted detail|wiring-only|T-1041|`shots/patternCountry-light-pair.png`|
|`patternCountry`-64|`patternCountry`|Evry explanation|Ask Evry why|No pattern explanation action in the organization intelligence view|not built yet|Deferred|`shots/patternCountry-light-pair.png`|
|`patternCountry`-65|`patternCountry`|Lens heading|`y793`|No lens section after finding|drift|T-1041|`shots/patternCountry-light-pair.png`|
|`previousPattern`-01|`previousPattern`|Main nav x|345|450|drift|T-1038|`shots/previousPattern-light-pair.png`|
|`previousPattern`-02|`previousPattern`|Main nav width|490|353|drift|T-1038|`shots/previousPattern-light-pair.png`|
|`previousPattern`-03|`previousPattern`|Main nav gap|2px|normal|drift|T-1038|`shots/previousPattern-light-pair.png`|
|`previousPattern`-04|`previousPattern`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/previousPattern-light-pair.png`|
|`previousPattern`-05|`previousPattern`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/previousPattern-light-pair.png`|
|`previousPattern`-06|`previousPattern`|Middle rail y|325|364|drift|T-1038|`shots/previousPattern-light-pair.png`|
|`previousPattern`-07|`previousPattern`|Middle rail height|222|170|drift|T-1038|`shots/previousPattern-light-pair.png`|
|`previousPattern`-08|`previousPattern`|Utility rail y|690|742|drift|T-1038|`shots/previousPattern-light-pair.png`|
|`previousPattern`-09|`previousPattern`|Utility rail height|170|118|drift|T-1038|`shots/previousPattern-light-pair.png`|
|`previousPattern`-10|`previousPattern`|Utility group x|969|1042|drift|T-1038|`shots/previousPattern-light-pair.png`|
|`previousPattern`-11|`previousPattern`|Utility group width|228|178|drift|T-1038|`shots/previousPattern-light-pair.png`|
|`previousPattern`-12|`previousPattern`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/previousPattern-light-pair.png`|
|`previousPattern`-13|`previousPattern`|Notifications nav x|1027|1050|drift|T-1038|`shots/previousPattern-light-pair.png`|
|`previousPattern`-14|`previousPattern`|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/previousPattern-light-pair.png`|
|`previousPattern`-15|`previousPattern`|Send feedback nav y|700|752|drift|T-1038|`shots/previousPattern-light-pair.png`|
|`previousPattern`-16|`previousPattern`|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/previousPattern-light-pair.png`|
|`previousPattern`-17|`previousPattern`|Page title width|457|1308|drift|T-1037|`shots/previousPattern-light-pair.png`|
|`previousPattern`-18|`previousPattern`|Page title height|55|42|drift|T-1037|`shots/previousPattern-light-pair.png`|
|`previousPattern`-19|`previousPattern`|Page title size|52px|40px|drift|T-1037|`shots/previousPattern-light-pair.png`|
|`previousPattern`-20|`previousPattern`|Page title weight|500|400|drift|T-1037|`shots/previousPattern-light-pair.png`|
|`previousPattern`-21|`previousPattern`|Page title line height|54.6px|42px|drift|T-1037|`shots/previousPattern-light-pair.png`|
|`previousPattern`-22|`previousPattern`|Page title tracking|-1.04px|-0.8px|drift|T-1037|`shots/previousPattern-light-pair.png`|
|`previousPattern`-23|`previousPattern`|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/previousPattern-dark-pair.png`|
|`previousPattern`-24|`previousPattern`|Subtitle y|171|158|drift|T-1038|`shots/previousPattern-light-pair.png`|
|`previousPattern`-25|`previousPattern`|Subtitle width|800|760|drift|T-1038|`shots/previousPattern-light-pair.png`|
|`previousPattern`-26|`previousPattern`|Subtitle height|22|44|drift|T-1038|`shots/previousPattern-light-pair.png`|
|`previousPattern`-27|`previousPattern`|Context badge|Network view with blue dot|No badge|drift|T-1041|`shots/previousPattern-light-pair.png`|
|`previousPattern`-28|`previousPattern`|Return button|Back to Harvest Point|Organization-specific navigation|drift|T-1041|`shots/previousPattern-light-pair.png`|
|`previousPattern`-29|`previousPattern`|Invite|Invite a plant|Plant initiates the connection, organization approves in Connections|not built yet|Deferred|`shots/previousPattern-light-pair.png`|
|`previousPattern`-30|`previousPattern`|Plants tab|Plants|Church plants or Your church plants|drift|T-1041|`shots/previousPattern-light-pair.png`|
|`previousPattern`-31|`previousPattern`|Sender link|No tab between Plants and Intelligence|Sending churches inserted|drift|T-1041|`shots/previousPattern-light-pair.png`|
|`previousPattern`-32|`previousPattern`|Header description|One line with lens instructions|Two lines including minimum sample|drift|T-1041|`shots/previousPattern-light-pair.png`|
|`previousPattern`-33|`previousPattern`|Rubric note|Inline information row|How this works panel at `y292`|drift|T-1041|`shots/previousPattern-light-pair.png`|
|`previousPattern`-34|`previousPattern`|Refresh|Absent|Button in run panel|drift|T-1041|`shots/previousPattern-light-pair.png`|
|`previousPattern`-35|`previousPattern`|Run selection|Absent|Timestamp panel|drift|T-1041|`shots/previousPattern-light-pair.png`|
|`previousPattern`-36|`previousPattern`|Scope|Named places as chips|Grouping levels in inset strip|drift|T-1041|`shots/previousPattern-light-pair.png`|
|`previousPattern`-37|`previousPattern`|Scope totals|Count badges on choices|No badges, `readIntelligence` groups supply rows.length for loaded level|wiring-only|T-1041|`shots/previousPattern-light-pair.png`|
|`previousPattern`-38|`previousPattern`|Group heading|No separate heading|Place or portfolio title above pattern|drift|T-1041|`shots/previousPattern-light-pair.png`|
|`previousPattern`-39|`previousPattern`|Hero x|106|135|drift|T-1041|`shots/previousPattern-light-pair.png`|
|`previousPattern`-40|`previousPattern`|Hero y|369|680|drift|T-1041|`shots/previousPattern-light-pair.png`|
|`previousPattern`-41|`previousPattern`|Hero width|764px|1250px|drift|T-1041|`shots/previousPattern-light-pair.png`|
|`previousPattern`-42|`previousPattern`|Hero height|404px|219px|drift|T-1041|`shots/previousPattern-light-pair.png`|
|`previousPattern`-43|`previousPattern`|Hero fill|Sage gradient|White|drift|T-1041|`shots/previousPattern-light-pair.png`|
|`previousPattern`-44|`previousPattern`|Hero dark fill|Sage gradient|Dark raised surface|drift|T-1041|`shots/previousPattern-dark-pair.png`|
|`previousPattern`-45|`previousPattern`|Hero stroke|0px|1px translucent edge|drift|T-1041|`shots/previousPattern-light-pair.png`|
|`previousPattern`-46|`previousPattern`|Hero vertical padding|28px|18px|drift|T-1041|`shots/previousPattern-light-pair.png`|
|`previousPattern`-47|`previousPattern`|Hero horizontal padding|30px|20px|drift|T-1041|`shots/previousPattern-light-pair.png`|
|`previousPattern`-48|`previousPattern`|Finding icon|Wand in pill|Amber tile|drift|T-1041|`shots/previousPattern-light-pair.png`|
|`previousPattern`-49|`previousPattern`|Headline size|27px|13px|drift|T-1041|`shots/previousPattern-light-pair.png`|
|`previousPattern`-50|`previousPattern`|Headline weight|400|600|drift|T-1041|`shots/previousPattern-light-pair.png`|
|`previousPattern`-51|`previousPattern`|Headline line height|31.86px|18.57px|drift|T-1041|`shots/previousPattern-light-pair.png`|
|`previousPattern`-52|`previousPattern`|Magnitude|Large ratio|Counts inside prose|drift|T-1041|`shots/previousPattern-light-pair.png`|
|`previousPattern`-53|`previousPattern`|Attribution|Coverage in upper corner|Group heading and evidence sentence|drift|T-1041|`shots/previousPattern-light-pair.png`|
|`previousPattern`-54|`previousPattern`|Plant access|See the plants button opens dialog|Underlined names inside finding|drift|T-1041|`shots/previousPattern-light-pair.png`|
|`previousPattern`-55|`previousPattern`|Suggested next step|No separate recommendation line|Inline advice under names|drift|T-1041|`shots/previousPattern-light-pair.png`|
|`previousPattern`-56|`previousPattern`|Rating|Absent|Useful and Not useful|drift|T-1041|`shots/previousPattern-light-pair.png`|
|`previousPattern`-57|`previousPattern`|Evidence|509px panel at right|No separate panel|drift|T-1041|`shots/previousPattern-light-pair.png`|
|`previousPattern`-58|`previousPattern`|Findings coverage|Blue proportional bar|No bar, `readIntelligence` group rows expose shared status|wiring-only|T-1041|`shots/previousPattern-light-pair.png`|
|`previousPattern`-59|`previousPattern`|People coverage|Blue proportional bar|No bar, `oversight.getPlant` sections.people.status per permitted detail|wiring-only|T-1041|`shots/previousPattern-light-pair.png`|
|`previousPattern`-60|`previousPattern`|Meetings coverage|Blue proportional bar|No bar, `oversight.getPlant` sections.meetings.status per permitted detail|wiring-only|T-1041|`shots/previousPattern-light-pair.png`|
|`previousPattern`-61|`previousPattern`|Tasks coverage|Blue proportional bar|No bar, `oversight.getPlant` sections.tasks.status per permitted detail|wiring-only|T-1041|`shots/previousPattern-light-pair.png`|
|`previousPattern`-62|`previousPattern`|Ministry coverage|Blue proportional bar|No bar, `oversight.getPlant` sections.`ministryTeams`.status per permitted detail|wiring-only|T-1041|`shots/previousPattern-light-pair.png`|
|`previousPattern`-63|`previousPattern`|Wiki coverage|Blue proportional bar|No bar, `oversight.getPlant` sections.wiki.status per permitted detail|wiring-only|T-1041|`shots/previousPattern-light-pair.png`|
|`previousPattern`-64|`previousPattern`|Evry explanation|Ask Evry why|No pattern explanation action in the organization intelligence view|not built yet|Deferred|`shots/previousPattern-light-pair.png`|
|`previousPattern`-65|`previousPattern`|Lens heading|`y793`|No lens section after finding|drift|T-1041|`shots/previousPattern-light-pair.png`|
|`patternRows`-01|`patternRows`|Main nav x|352|450|drift|T-1038|`shots/patternRows-light-pair.png`|
|`patternRows`-02|`patternRows`|Main nav width|490|353|drift|T-1038|`shots/patternRows-light-pair.png`|
|`patternRows`-03|`patternRows`|Main nav gap|2px|normal|drift|T-1038|`shots/patternRows-light-pair.png`|
|`patternRows`-04|`patternRows`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/patternRows-light-pair.png`|
|`patternRows`-05|`patternRows`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/patternRows-light-pair.png`|
|`patternRows`-06|`patternRows`|Middle rail y|325|364|drift|T-1038|`shots/patternRows-light-pair.png`|
|`patternRows`-07|`patternRows`|Middle rail height|222|170|drift|T-1038|`shots/patternRows-light-pair.png`|
|`patternRows`-08|`patternRows`|Utility rail y|690|742|drift|T-1038|`shots/patternRows-light-pair.png`|
|`patternRows`-09|`patternRows`|Utility rail height|170|118|drift|T-1038|`shots/patternRows-light-pair.png`|
|`patternRows`-10|`patternRows`|Utility group x|984|1042|drift|T-1038|`shots/patternRows-light-pair.png`|
|`patternRows`-11|`patternRows`|Utility group width|228|178|drift|T-1038|`shots/patternRows-light-pair.png`|
|`patternRows`-12|`patternRows`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/patternRows-light-pair.png`|
|`patternRows`-13|`patternRows`|Notifications nav x|1042|1050|drift|T-1038|`shots/patternRows-light-pair.png`|
|`patternRows`-14|`patternRows`|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/patternRows-light-pair.png`|
|`patternRows`-15|`patternRows`|Send feedback nav y|700|752|drift|T-1038|`shots/patternRows-light-pair.png`|
|`patternRows`-16|`patternRows`|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/patternRows-light-pair.png`|
|`patternRows`-17|`patternRows`|Lens grid|Four columns|Single column of plants|drift|T-1041|`shots/patternRows-light-pair.png`|
|`patternRows`-18|`patternRows`|Lens cards|Seven standalone tiles|Status chips within plant rows|drift|T-1041|`shots/patternRows-light-pair.png`|
|`patternRows`-19|`patternRows`|Scale|Four-segment bars|Text and dots|drift|T-1041|`shots/patternRows-light-pair.png`|
|`patternRows`-20|`patternRows`|Expand control|Corner arrow in gray box|Chevron on plant row|drift|T-1041|`shots/patternRows-light-pair.png`|
|`patternRows`-21|`patternRows`|Phase pipeline|Bar chart at `y626`|No chart, oversight.`listPlants` supplies phase|wiring-only|T-1041|`shots/patternRows-light-pair.png`|
|`patternRows`-22|`patternRows`|Calendar|Month cells beside pipeline|No calendar, oversight.`listPlants` path.date supplies scheduled dates|wiring-only|T-1041|`shots/patternRows-light-pair.png`|
|`patternRows`-23|`patternRows`|Evry explanation|Ask Evry why|No pattern explanation action|not built yet|Deferred|`shots/patternRows-light-pair.png`|
|`patternRows`-24|`patternRows`|History|No run list|Earlier runs heading enters at `y887` after plants|drift|T-1041|`shots/patternRows-light-pair.png`|
|`patternRows`-25|`patternRows`|Shared finding|Lower edge of gradient card with action buttons|Inset concern panel at `y95` with plant links and rating controls|drift|T-1041|`shots/patternRows-light-pair.png`|
|`feedbackOpen`-01|`feedbackOpen`|Main nav x|345|322|drift|T-1038|`shots/feedbackOpen-light-pair.png`|
|`feedbackOpen`-02|`feedbackOpen`|Main nav width|490|587|drift|T-1038|`shots/feedbackOpen-light-pair.png`|
|`feedbackOpen`-03|`feedbackOpen`|Main nav gap|2px|normal|drift|T-1038|`shots/feedbackOpen-light-pair.png`|
|`feedbackOpen`-04|`feedbackOpen`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/feedbackOpen-light-pair.png`|
|`feedbackOpen`-05|`feedbackOpen`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/feedbackOpen-light-pair.png`|
|`feedbackOpen`-06|`feedbackOpen`|Middle rail y|325|345|drift|T-1038|`shots/feedbackOpen-light-pair.png`|
|`feedbackOpen`-07|`feedbackOpen`|Middle rail height|222|170|drift|T-1038|`shots/feedbackOpen-light-pair.png`|
|`feedbackOpen`-08|`feedbackOpen`|Utility group x|969|1019|drift|T-1038|`shots/feedbackOpen-light-pair.png`|
|`feedbackOpen`-09|`feedbackOpen`|Utility group width|228|178|drift|T-1038|`shots/feedbackOpen-light-pair.png`|
|`feedbackOpen`-10|`feedbackOpen`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/feedbackOpen-light-pair.png`|
|`feedbackOpen`-11|`feedbackOpen`|Overview nav x|353|330|drift|T-1038|`shots/feedbackOpen-light-pair.png`|
|`feedbackOpen`-12|`feedbackOpen`|Overview nav line height|21.75px|18px|drift|T-1038|`shots/feedbackOpen-light-pair.png`|
|`feedbackOpen`-13|`feedbackOpen`|People nav x|445|422|drift|T-1038|`shots/feedbackOpen-light-pair.png`|
|`feedbackOpen`-14|`feedbackOpen`|People nav line height|21.75px|18px|drift|T-1038|`shots/feedbackOpen-light-pair.png`|
|`feedbackOpen`-15|`feedbackOpen`|Meetings nav x|520|497|drift|T-1038|`shots/feedbackOpen-light-pair.png`|
|`feedbackOpen`-16|`feedbackOpen`|Meetings nav line height|21.75px|18px|drift|T-1038|`shots/feedbackOpen-light-pair.png`|
|`feedbackOpen`-17|`feedbackOpen`|Tasks nav x|611|685|drift|T-1038|`shots/feedbackOpen-light-pair.png`|
|`feedbackOpen`-18|`feedbackOpen`|Tasks nav line height|21.75px|18px|drift|T-1038|`shots/feedbackOpen-light-pair.png`|
|`feedbackOpen`-19|`feedbackOpen`|Ministries nav x|677|750|drift|T-1038|`shots/feedbackOpen-light-pair.png`|
|`feedbackOpen`-20|`feedbackOpen`|Ministries nav line height|21.75px|18px|drift|T-1038|`shots/feedbackOpen-light-pair.png`|
|`feedbackOpen`-21|`feedbackOpen`|Wiki nav x|772|845|drift|T-1038|`shots/feedbackOpen-light-pair.png`|
|`feedbackOpen`-22|`feedbackOpen`|Wiki nav line height|21.75px|18px|drift|T-1038|`shots/feedbackOpen-light-pair.png`|
|`feedbackOpen`-23|`feedbackOpen`|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/feedbackOpen-light-pair.png`|
|`feedbackOpen`-24|`feedbackOpen`|Launch nav y|387|355|drift|T-1038|`shots/feedbackOpen-light-pair.png`|
|`feedbackOpen`-25|`feedbackOpen`|Plant Intelligence nav y|335|407|drift|T-1038|`shots/feedbackOpen-light-pair.png`|
|`feedbackOpen`-26|`feedbackOpen`|Documents nav y|491|459|drift|T-1038|`shots/feedbackOpen-light-pair.png`|
|`feedbackOpen`-27|`feedbackOpen`|Guide nav padding|1px 6px|0px|drift|T-1038|`shots/feedbackOpen-light-pair.png`|
|`feedbackOpen`-28|`feedbackOpen`|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/feedbackOpen-light-pair.png`|
|`feedbackOpen`-29|`feedbackOpen`|Page title width|523|1000|drift|T-1037|`shots/feedbackOpen-light-pair.png`|
|`feedbackOpen`-30|`feedbackOpen`|Page title weight|500|400|drift|T-1037|`shots/feedbackOpen-light-pair.png`|
|`feedbackOpen`-31|`feedbackOpen`|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/feedbackOpen-dark-pair.png`|
|`feedbackOpen`-32|`feedbackOpen`|Subtitle width|523|760|drift|T-1038|`shots/feedbackOpen-light-pair.png`|
|`feedbackOpen`-33|`feedbackOpen`|Dialog y|174|181|drift|T-1037|`shots/feedbackOpen-light-pair.png`|
|`feedbackOpen`-34|`feedbackOpen`|Dialog height|552|538|drift|T-1037|`shots/feedbackOpen-light-pair.png`|
|`feedbackOpen`-35|`feedbackOpen`|Dialog fill|`rgb(250, 251, 252)`|`rgb(255, 255, 255)`|drift|T-1037|`shots/feedbackOpen-light-pair.png`|
|`feedbackOpen`-36|`feedbackOpen`|Dialog dark fill|`rgb(22, 26, 31)`|`rgb(28, 32, 38)`|drift|T-1037|`shots/feedbackOpen-dark-pair.png`|
|`feedbackOpen`-37|`feedbackOpen`|Scrim alpha|32%|28%|drift|T-1037|`shots/feedbackOpen-light-pair.png`|
|`feedbackOpen`-38|`feedbackOpen`|Backdrop blur|3px|2px|drift|T-1037|`shots/feedbackOpen-light-pair.png`|
|`feedbackOpen`-39|`feedbackOpen`|Something broke x|433|431|drift|T-1037|`shots/feedbackOpen-light-pair.png`|
|`feedbackOpen`-40|`feedbackOpen`|Something broke y|302|294|drift|T-1037|`shots/feedbackOpen-light-pair.png`|
|`feedbackOpen`-41|`feedbackOpen`|Something broke width|134|135|drift|T-1037|`shots/feedbackOpen-light-pair.png`|
|`feedbackOpen`-42|`feedbackOpen`|Something broke line height|18.85px|18.5714px|drift|T-1037|`shots/feedbackOpen-light-pair.png`|
|`feedbackOpen`-43|`feedbackOpen`|Idea x|575|574|drift|T-1037|`shots/feedbackOpen-light-pair.png`|
|`feedbackOpen`-44|`feedbackOpen`|Idea y|302|294|drift|T-1037|`shots/feedbackOpen-light-pair.png`|
|`feedbackOpen`-45|`feedbackOpen`|Idea width|134|135|drift|T-1037|`shots/feedbackOpen-light-pair.png`|
|`feedbackOpen`-46|`feedbackOpen`|Idea line height|18.85px|18.5714px|drift|T-1037|`shots/feedbackOpen-light-pair.png`|
|`feedbackOpen`-47|`feedbackOpen`|Question y|302|294|drift|T-1037|`shots/feedbackOpen-light-pair.png`|
|`feedbackOpen`-48|`feedbackOpen`|Question width|134|135|drift|T-1037|`shots/feedbackOpen-light-pair.png`|
|`feedbackOpen`-49|`feedbackOpen`|Question line height|18.85px|18.5714px|drift|T-1037|`shots/feedbackOpen-light-pair.png`|
|`feedbackOpen`-50|`feedbackOpen`|Other x|859|860|drift|T-1037|`shots/feedbackOpen-light-pair.png`|
|`feedbackOpen`-51|`feedbackOpen`|Other y|302|294|drift|T-1037|`shots/feedbackOpen-light-pair.png`|
|`feedbackOpen`-52|`feedbackOpen`|Other width|134|135|drift|T-1037|`shots/feedbackOpen-light-pair.png`|
|`feedbackOpen`-53|`feedbackOpen`|Other line height|18.85px|18.5714px|drift|T-1037|`shots/feedbackOpen-light-pair.png`|
|`feedbackOpen`-54|`feedbackOpen`|Send x|905|897|drift|T-1037|`shots/feedbackOpen-light-pair.png`|
|`feedbackOpen`-55|`feedbackOpen`|Send y|668|649|drift|T-1037|`shots/feedbackOpen-light-pair.png`|
|`feedbackOpen`-56|`feedbackOpen`|Describe it in your own words. x|433|431|drift|T-1037|`shots/feedbackOpen-light-pair.png`|
|`feedbackOpen`-57|`feedbackOpen`|Describe it in your own words. y|411|402|drift|T-1037|`shots/feedbackOpen-light-pair.png`|
|`feedbackOpen`-58|`feedbackOpen`|Describe it in your own words. width|560|564|drift|T-1037|`shots/feedbackOpen-light-pair.png`|
|`feedbackOpen`-59|`feedbackOpen`|Heading|26px serif|22px serif|drift|T-1041|`shots/feedbackOpen-light-pair.png`|
|`feedbackOpen`-60|`feedbackOpen`|Input label|Sentence case above textarea|Compact label with different vertical rhythm|drift|T-1041|`shots/feedbackOpen-light-pair.png`|
|`feedbackOpen`-61|`feedbackOpen`|Textarea|Blue focus halo on open|Different halo and border color|drift|T-1037|`shots/feedbackOpen-light-pair.png`|
|`feedbackOpen`-62|`feedbackOpen`|Attachment detail|Expandable context strip|Different icon and line placement|drift|T-1041|`shots/feedbackOpen-light-pair.png`|
|`feedbackOpen`-63|`feedbackOpen`|Copies|20, 40 and 60 presets|No print quantity in template generation inputs|not built yet|Deferred|`shots/feedbackOpen-light-pair.png`|
|`feedbackOpen`-64|`feedbackOpen`|Category selection|Idea outlined|No category highlighted at open|drift|T-1041|`shots/feedbackOpen-light-pair.png`|
|`feedbackOpen`-65|`feedbackOpen`|Top-right Close position|959, 200|961, 207|drift|T-1041|`shots/feedbackOpen-light-pair.png`|
|`feedbackOpen`-66|`feedbackOpen`|Close padding|1px 6px|0px|drift|T-1041|`shots/feedbackOpen-light-pair.png`|
|`feedbackOpen`-67|`feedbackOpen`|Secondary action position|826, 668|818, 649|drift|T-1041|`shots/feedbackOpen-light-pair.png`|
|`feedbackOpen`-68|`feedbackOpen`|Footer divider|Top rule|No rule|drift|T-1041|`shots/feedbackOpen-light-pair.png`|
|`composeDocs`-01|`composeDocs`|Main nav x|345|322|drift|T-1038|`shots/composeDocs-light-pair.png`|
|`composeDocs`-02|`composeDocs`|Main nav width|490|587|drift|T-1038|`shots/composeDocs-light-pair.png`|
|`composeDocs`-03|`composeDocs`|Main nav gap|2px|normal|drift|T-1038|`shots/composeDocs-light-pair.png`|
|`composeDocs`-04|`composeDocs`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/composeDocs-light-pair.png`|
|`composeDocs`-05|`composeDocs`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/composeDocs-light-pair.png`|
|`composeDocs`-06|`composeDocs`|Middle rail y|325|345|drift|T-1038|`shots/composeDocs-light-pair.png`|
|`composeDocs`-07|`composeDocs`|Middle rail height|222|170|drift|T-1038|`shots/composeDocs-light-pair.png`|
|`composeDocs`-08|`composeDocs`|Utility group x|969|1019|drift|T-1038|`shots/composeDocs-light-pair.png`|
|`composeDocs`-09|`composeDocs`|Utility group width|228|178|drift|T-1038|`shots/composeDocs-light-pair.png`|
|`composeDocs`-10|`composeDocs`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/composeDocs-light-pair.png`|
|`composeDocs`-11|`composeDocs`|Overview nav x|353|330|drift|T-1038|`shots/composeDocs-light-pair.png`|
|`composeDocs`-12|`composeDocs`|Overview nav line height|21.75px|18px|drift|T-1038|`shots/composeDocs-light-pair.png`|
|`composeDocs`-13|`composeDocs`|People nav x|445|422|drift|T-1038|`shots/composeDocs-light-pair.png`|
|`composeDocs`-14|`composeDocs`|People nav line height|21.75px|18px|drift|T-1038|`shots/composeDocs-light-pair.png`|
|`composeDocs`-15|`composeDocs`|Meetings nav x|520|497|drift|T-1038|`shots/composeDocs-light-pair.png`|
|`composeDocs`-16|`composeDocs`|Meetings nav line height|21.75px|18px|drift|T-1038|`shots/composeDocs-light-pair.png`|
|`composeDocs`-17|`composeDocs`|Tasks nav x|611|685|drift|T-1038|`shots/composeDocs-light-pair.png`|
|`composeDocs`-18|`composeDocs`|Tasks nav line height|21.75px|18px|drift|T-1038|`shots/composeDocs-light-pair.png`|
|`composeDocs`-19|`composeDocs`|Ministries nav x|677|750|drift|T-1038|`shots/composeDocs-light-pair.png`|
|`composeDocs`-20|`composeDocs`|Ministries nav line height|21.75px|18px|drift|T-1038|`shots/composeDocs-light-pair.png`|
|`composeDocs`-21|`composeDocs`|Wiki nav x|772|845|drift|T-1038|`shots/composeDocs-light-pair.png`|
|`composeDocs`-22|`composeDocs`|Wiki nav line height|21.75px|18px|drift|T-1038|`shots/composeDocs-light-pair.png`|
|`composeDocs`-23|`composeDocs`|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/composeDocs-light-pair.png`|
|`composeDocs`-24|`composeDocs`|Launch nav y|387|355|drift|T-1038|`shots/composeDocs-light-pair.png`|
|`composeDocs`-25|`composeDocs`|Plant Intelligence nav y|335|407|drift|T-1038|`shots/composeDocs-light-pair.png`|
|`composeDocs`-26|`composeDocs`|Documents nav y|491|459|drift|T-1038|`shots/composeDocs-light-pair.png`|
|`composeDocs`-27|`composeDocs`|Guide nav padding|1px 6px|0px|drift|T-1038|`shots/composeDocs-light-pair.png`|
|`composeDocs`-28|`composeDocs`|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/composeDocs-light-pair.png`|
|`composeDocs`-29|`composeDocs`|Page title width|523|1000|drift|T-1037|`shots/composeDocs-light-pair.png`|
|`composeDocs`-30|`composeDocs`|Page title weight|500|400|drift|T-1037|`shots/composeDocs-light-pair.png`|
|`composeDocs`-31|`composeDocs`|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/composeDocs-dark-pair.png`|
|`composeDocs`-32|`composeDocs`|Subtitle width|523|760|drift|T-1038|`shots/composeDocs-light-pair.png`|
|`composeDocs`-33|`composeDocs`|Dialog y|174|181|drift|T-1037|`shots/composeDocs-light-pair.png`|
|`composeDocs`-34|`composeDocs`|Dialog height|552|538|drift|T-1037|`shots/composeDocs-light-pair.png`|
|`composeDocs`-35|`composeDocs`|Dialog fill|`rgb(250, 251, 252)`|`rgb(255, 255, 255)`|drift|T-1037|`shots/composeDocs-light-pair.png`|
|`composeDocs`-36|`composeDocs`|Dialog dark fill|`rgb(22, 26, 31)`|`rgb(28, 32, 38)`|drift|T-1037|`shots/composeDocs-dark-pair.png`|
|`composeDocs`-37|`composeDocs`|Scrim alpha|32%|28%|drift|T-1037|`shots/composeDocs-light-pair.png`|
|`composeDocs`-38|`composeDocs`|Backdrop blur|3px|2px|drift|T-1037|`shots/composeDocs-light-pair.png`|
|`composeDocs`-39|`composeDocs`|Something broke x|433|431|drift|T-1037|`shots/composeDocs-light-pair.png`|
|`composeDocs`-40|`composeDocs`|Something broke y|302|294|drift|T-1037|`shots/composeDocs-light-pair.png`|
|`composeDocs`-41|`composeDocs`|Something broke width|134|135|drift|T-1037|`shots/composeDocs-light-pair.png`|
|`composeDocs`-42|`composeDocs`|Something broke line height|18.85px|18.5714px|drift|T-1037|`shots/composeDocs-light-pair.png`|
|`composeDocs`-43|`composeDocs`|Idea x|575|574|drift|T-1037|`shots/composeDocs-light-pair.png`|
|`composeDocs`-44|`composeDocs`|Idea y|302|294|drift|T-1037|`shots/composeDocs-light-pair.png`|
|`composeDocs`-45|`composeDocs`|Idea width|134|135|drift|T-1037|`shots/composeDocs-light-pair.png`|
|`composeDocs`-46|`composeDocs`|Idea line height|18.85px|18.5714px|drift|T-1037|`shots/composeDocs-light-pair.png`|
|`composeDocs`-47|`composeDocs`|Question y|302|294|drift|T-1037|`shots/composeDocs-light-pair.png`|
|`composeDocs`-48|`composeDocs`|Question width|134|135|drift|T-1037|`shots/composeDocs-light-pair.png`|
|`composeDocs`-49|`composeDocs`|Question line height|18.85px|18.5714px|drift|T-1037|`shots/composeDocs-light-pair.png`|
|`composeDocs`-50|`composeDocs`|Other x|859|860|drift|T-1037|`shots/composeDocs-light-pair.png`|
|`composeDocs`-51|`composeDocs`|Other y|302|294|drift|T-1037|`shots/composeDocs-light-pair.png`|
|`composeDocs`-52|`composeDocs`|Other width|134|135|drift|T-1037|`shots/composeDocs-light-pair.png`|
|`composeDocs`-53|`composeDocs`|Other line height|18.85px|18.5714px|drift|T-1037|`shots/composeDocs-light-pair.png`|
|`composeDocs`-54|`composeDocs`|Send x|905|897|drift|T-1037|`shots/composeDocs-light-pair.png`|
|`composeDocs`-55|`composeDocs`|Send y|668|649|drift|T-1037|`shots/composeDocs-light-pair.png`|
|`composeDocs`-56|`composeDocs`|Describe it in your own words. x|433|431|drift|T-1037|`shots/composeDocs-light-pair.png`|
|`composeDocs`-57|`composeDocs`|Describe it in your own words. y|411|402|drift|T-1037|`shots/composeDocs-light-pair.png`|
|`composeDocs`-58|`composeDocs`|Describe it in your own words. width|560|564|drift|T-1037|`shots/composeDocs-light-pair.png`|
|`composeDocs`-59|`composeDocs`|Heading|26px serif|22px serif|drift|T-1041|`shots/composeDocs-light-pair.png`|
|`composeDocs`-60|`composeDocs`|Input label|Sentence case above textarea|Compact label with different vertical rhythm|drift|T-1041|`shots/composeDocs-light-pair.png`|
|`composeDocs`-61|`composeDocs`|Textarea|Blue focus halo on open|Different halo and border color|drift|T-1037|`shots/composeDocs-light-pair.png`|
|`composeDocs`-62|`composeDocs`|Attachment detail|Expandable context strip|Different icon and line placement|drift|T-1041|`shots/composeDocs-light-pair.png`|
|`composeDocs`-63|`composeDocs`|Copies|20, 40 and 60 presets|No print quantity in template generation inputs|not built yet|Deferred|`shots/composeDocs-light-pair.png`|
|`composeDocs`-64|`composeDocs`|Category selection|Idea outlined|No category highlighted at open|drift|T-1041|`shots/composeDocs-light-pair.png`|
|`composeDocs`-65|`composeDocs`|Top-right Close position|959, 200|961, 207|drift|T-1041|`shots/composeDocs-light-pair.png`|
|`composeDocs`-66|`composeDocs`|Close padding|1px 6px|0px|drift|T-1041|`shots/composeDocs-light-pair.png`|
|`composeDocs`-67|`composeDocs`|Secondary action position|826, 668|818, 649|drift|T-1041|`shots/composeDocs-light-pair.png`|
|`composeDocs`-68|`composeDocs`|Footer divider|Top rule|No rule|drift|T-1041|`shots/composeDocs-light-pair.png`|
|`feedbackType`-01|`feedbackType`|Main nav x|345|322|drift|T-1038|`shots/feedbackType-light-pair.png`|
|`feedbackType`-02|`feedbackType`|Main nav width|490|587|drift|T-1038|`shots/feedbackType-light-pair.png`|
|`feedbackType`-03|`feedbackType`|Main nav gap|2px|normal|drift|T-1038|`shots/feedbackType-light-pair.png`|
|`feedbackType`-04|`feedbackType`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/feedbackType-light-pair.png`|
|`feedbackType`-05|`feedbackType`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/feedbackType-light-pair.png`|
|`feedbackType`-06|`feedbackType`|Middle rail y|325|345|drift|T-1038|`shots/feedbackType-light-pair.png`|
|`feedbackType`-07|`feedbackType`|Middle rail height|222|170|drift|T-1038|`shots/feedbackType-light-pair.png`|
|`feedbackType`-08|`feedbackType`|Utility group x|969|1019|drift|T-1038|`shots/feedbackType-light-pair.png`|
|`feedbackType`-09|`feedbackType`|Utility group width|228|178|drift|T-1038|`shots/feedbackType-light-pair.png`|
|`feedbackType`-10|`feedbackType`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/feedbackType-light-pair.png`|
|`feedbackType`-11|`feedbackType`|Overview nav x|353|330|drift|T-1038|`shots/feedbackType-light-pair.png`|
|`feedbackType`-12|`feedbackType`|Overview nav line height|21.75px|18px|drift|T-1038|`shots/feedbackType-light-pair.png`|
|`feedbackType`-13|`feedbackType`|People nav x|445|422|drift|T-1038|`shots/feedbackType-light-pair.png`|
|`feedbackType`-14|`feedbackType`|People nav line height|21.75px|18px|drift|T-1038|`shots/feedbackType-light-pair.png`|
|`feedbackType`-15|`feedbackType`|Meetings nav x|520|497|drift|T-1038|`shots/feedbackType-light-pair.png`|
|`feedbackType`-16|`feedbackType`|Meetings nav line height|21.75px|18px|drift|T-1038|`shots/feedbackType-light-pair.png`|
|`feedbackType`-17|`feedbackType`|Tasks nav x|611|685|drift|T-1038|`shots/feedbackType-light-pair.png`|
|`feedbackType`-18|`feedbackType`|Tasks nav line height|21.75px|18px|drift|T-1038|`shots/feedbackType-light-pair.png`|
|`feedbackType`-19|`feedbackType`|Ministries nav x|677|750|drift|T-1038|`shots/feedbackType-light-pair.png`|
|`feedbackType`-20|`feedbackType`|Ministries nav line height|21.75px|18px|drift|T-1038|`shots/feedbackType-light-pair.png`|
|`feedbackType`-21|`feedbackType`|Wiki nav x|772|845|drift|T-1038|`shots/feedbackType-light-pair.png`|
|`feedbackType`-22|`feedbackType`|Wiki nav line height|21.75px|18px|drift|T-1038|`shots/feedbackType-light-pair.png`|
|`feedbackType`-23|`feedbackType`|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/feedbackType-light-pair.png`|
|`feedbackType`-24|`feedbackType`|Launch nav y|387|355|drift|T-1038|`shots/feedbackType-light-pair.png`|
|`feedbackType`-25|`feedbackType`|Plant Intelligence nav y|335|407|drift|T-1038|`shots/feedbackType-light-pair.png`|
|`feedbackType`-26|`feedbackType`|Documents nav y|491|459|drift|T-1038|`shots/feedbackType-light-pair.png`|
|`feedbackType`-27|`feedbackType`|Guide nav padding|1px 6px|0px|drift|T-1038|`shots/feedbackType-light-pair.png`|
|`feedbackType`-28|`feedbackType`|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/feedbackType-light-pair.png`|
|`feedbackType`-29|`feedbackType`|Page title width|523|1000|drift|T-1037|`shots/feedbackType-light-pair.png`|
|`feedbackType`-30|`feedbackType`|Page title weight|500|400|drift|T-1037|`shots/feedbackType-light-pair.png`|
|`feedbackType`-31|`feedbackType`|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/feedbackType-dark-pair.png`|
|`feedbackType`-32|`feedbackType`|Subtitle width|523|760|drift|T-1038|`shots/feedbackType-light-pair.png`|
|`feedbackType`-33|`feedbackType`|Dialog y|174|181|drift|T-1037|`shots/feedbackType-light-pair.png`|
|`feedbackType`-34|`feedbackType`|Dialog height|552|538|drift|T-1037|`shots/feedbackType-light-pair.png`|
|`feedbackType`-35|`feedbackType`|Dialog fill|`rgb(250, 251, 252)`|`rgb(255, 255, 255)`|drift|T-1037|`shots/feedbackType-light-pair.png`|
|`feedbackType`-36|`feedbackType`|Dialog dark fill|`rgb(22, 26, 31)`|`rgb(28, 32, 38)`|drift|T-1037|`shots/feedbackType-dark-pair.png`|
|`feedbackType`-37|`feedbackType`|Scrim alpha|32%|28%|drift|T-1037|`shots/feedbackType-light-pair.png`|
|`feedbackType`-38|`feedbackType`|Backdrop blur|3px|2px|drift|T-1037|`shots/feedbackType-light-pair.png`|
|`feedbackType`-39|`feedbackType`|Something broke x|433|431|drift|T-1037|`shots/feedbackType-light-pair.png`|
|`feedbackType`-40|`feedbackType`|Something broke y|302|294|drift|T-1037|`shots/feedbackType-light-pair.png`|
|`feedbackType`-41|`feedbackType`|Something broke width|134|135|drift|T-1037|`shots/feedbackType-light-pair.png`|
|`feedbackType`-42|`feedbackType`|Something broke line height|18.85px|18.5714px|drift|T-1037|`shots/feedbackType-light-pair.png`|
|`feedbackType`-43|`feedbackType`|Idea x|575|574|drift|T-1037|`shots/feedbackType-light-pair.png`|
|`feedbackType`-44|`feedbackType`|Idea y|302|294|drift|T-1037|`shots/feedbackType-light-pair.png`|
|`feedbackType`-45|`feedbackType`|Idea width|134|135|drift|T-1037|`shots/feedbackType-light-pair.png`|
|`feedbackType`-46|`feedbackType`|Idea line height|18.85px|18.5714px|drift|T-1037|`shots/feedbackType-light-pair.png`|
|`feedbackType`-47|`feedbackType`|Question y|302|294|drift|T-1037|`shots/feedbackType-light-pair.png`|
|`feedbackType`-48|`feedbackType`|Question width|134|135|drift|T-1037|`shots/feedbackType-light-pair.png`|
|`feedbackType`-49|`feedbackType`|Question line height|18.85px|18.5714px|drift|T-1037|`shots/feedbackType-light-pair.png`|
|`feedbackType`-50|`feedbackType`|Other x|859|860|drift|T-1037|`shots/feedbackType-light-pair.png`|
|`feedbackType`-51|`feedbackType`|Other y|302|294|drift|T-1037|`shots/feedbackType-light-pair.png`|
|`feedbackType`-52|`feedbackType`|Other width|134|135|drift|T-1037|`shots/feedbackType-light-pair.png`|
|`feedbackType`-53|`feedbackType`|Other line height|18.85px|18.5714px|drift|T-1037|`shots/feedbackType-light-pair.png`|
|`feedbackType`-54|`feedbackType`|Send x|905|897|drift|T-1037|`shots/feedbackType-light-pair.png`|
|`feedbackType`-55|`feedbackType`|Send y|668|649|drift|T-1037|`shots/feedbackType-light-pair.png`|
|`feedbackType`-56|`feedbackType`|Describe it in your own words. x|433|431|drift|T-1037|`shots/feedbackType-light-pair.png`|
|`feedbackType`-57|`feedbackType`|Describe it in your own words. y|411|402|drift|T-1037|`shots/feedbackType-light-pair.png`|
|`feedbackType`-58|`feedbackType`|Describe it in your own words. width|560|564|drift|T-1037|`shots/feedbackType-light-pair.png`|
|`feedbackType`-59|`feedbackType`|Heading|26px serif|22px serif|drift|T-1041|`shots/feedbackType-light-pair.png`|
|`feedbackType`-60|`feedbackType`|Input label|Sentence case above textarea|Compact label with different vertical rhythm|drift|T-1041|`shots/feedbackType-light-pair.png`|
|`feedbackType`-61|`feedbackType`|Textarea|Blue focus halo on open|Different halo and border color|drift|T-1037|`shots/feedbackType-light-pair.png`|
|`feedbackType`-62|`feedbackType`|Attachment detail|Expandable context strip|Different icon and line placement|drift|T-1041|`shots/feedbackType-light-pair.png`|
|`feedbackType`-63|`feedbackType`|Copies|20, 40 and 60 presets|No print quantity in template generation inputs|not built yet|Deferred|`shots/feedbackType-light-pair.png`|
|`feedbackType`-64|`feedbackType`|Top-right Close position|959, 200|961, 207|drift|T-1041|`shots/feedbackType-light-pair.png`|
|`feedbackType`-65|`feedbackType`|Close padding|1px 6px|0px|drift|T-1041|`shots/feedbackType-light-pair.png`|
|`feedbackType`-66|`feedbackType`|Secondary action position|826, 668|818, 649|drift|T-1041|`shots/feedbackType-light-pair.png`|
|`feedbackType`-67|`feedbackType`|Footer divider|Top rule|No rule|drift|T-1041|`shots/feedbackType-light-pair.png`|
|`feedbackDetails`-01|`feedbackDetails`|Main nav x|345|322|drift|T-1038|`shots/feedbackDetails-light-pair.png`|
|`feedbackDetails`-02|`feedbackDetails`|Main nav width|490|587|drift|T-1038|`shots/feedbackDetails-light-pair.png`|
|`feedbackDetails`-03|`feedbackDetails`|Main nav gap|2px|normal|drift|T-1038|`shots/feedbackDetails-light-pair.png`|
|`feedbackDetails`-04|`feedbackDetails`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/feedbackDetails-light-pair.png`|
|`feedbackDetails`-05|`feedbackDetails`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/feedbackDetails-light-pair.png`|
|`feedbackDetails`-06|`feedbackDetails`|Middle rail y|325|345|drift|T-1038|`shots/feedbackDetails-light-pair.png`|
|`feedbackDetails`-07|`feedbackDetails`|Middle rail height|222|170|drift|T-1038|`shots/feedbackDetails-light-pair.png`|
|`feedbackDetails`-08|`feedbackDetails`|Utility group x|969|1019|drift|T-1038|`shots/feedbackDetails-light-pair.png`|
|`feedbackDetails`-09|`feedbackDetails`|Utility group width|228|178|drift|T-1038|`shots/feedbackDetails-light-pair.png`|
|`feedbackDetails`-10|`feedbackDetails`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/feedbackDetails-light-pair.png`|
|`feedbackDetails`-11|`feedbackDetails`|Overview nav x|353|330|drift|T-1038|`shots/feedbackDetails-light-pair.png`|
|`feedbackDetails`-12|`feedbackDetails`|Overview nav line height|21.75px|18px|drift|T-1038|`shots/feedbackDetails-light-pair.png`|
|`feedbackDetails`-13|`feedbackDetails`|People nav x|445|422|drift|T-1038|`shots/feedbackDetails-light-pair.png`|
|`feedbackDetails`-14|`feedbackDetails`|People nav line height|21.75px|18px|drift|T-1038|`shots/feedbackDetails-light-pair.png`|
|`feedbackDetails`-15|`feedbackDetails`|Meetings nav x|520|497|drift|T-1038|`shots/feedbackDetails-light-pair.png`|
|`feedbackDetails`-16|`feedbackDetails`|Meetings nav line height|21.75px|18px|drift|T-1038|`shots/feedbackDetails-light-pair.png`|
|`feedbackDetails`-17|`feedbackDetails`|Tasks nav x|611|685|drift|T-1038|`shots/feedbackDetails-light-pair.png`|
|`feedbackDetails`-18|`feedbackDetails`|Tasks nav line height|21.75px|18px|drift|T-1038|`shots/feedbackDetails-light-pair.png`|
|`feedbackDetails`-19|`feedbackDetails`|Ministries nav x|677|750|drift|T-1038|`shots/feedbackDetails-light-pair.png`|
|`feedbackDetails`-20|`feedbackDetails`|Ministries nav line height|21.75px|18px|drift|T-1038|`shots/feedbackDetails-light-pair.png`|
|`feedbackDetails`-21|`feedbackDetails`|Wiki nav x|772|845|drift|T-1038|`shots/feedbackDetails-light-pair.png`|
|`feedbackDetails`-22|`feedbackDetails`|Wiki nav line height|21.75px|18px|drift|T-1038|`shots/feedbackDetails-light-pair.png`|
|`feedbackDetails`-23|`feedbackDetails`|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/feedbackDetails-light-pair.png`|
|`feedbackDetails`-24|`feedbackDetails`|Launch nav y|387|355|drift|T-1038|`shots/feedbackDetails-light-pair.png`|
|`feedbackDetails`-25|`feedbackDetails`|Plant Intelligence nav y|335|407|drift|T-1038|`shots/feedbackDetails-light-pair.png`|
|`feedbackDetails`-26|`feedbackDetails`|Documents nav y|491|459|drift|T-1038|`shots/feedbackDetails-light-pair.png`|
|`feedbackDetails`-27|`feedbackDetails`|Guide nav padding|1px 6px|0px|drift|T-1038|`shots/feedbackDetails-light-pair.png`|
|`feedbackDetails`-28|`feedbackDetails`|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/feedbackDetails-light-pair.png`|
|`feedbackDetails`-29|`feedbackDetails`|Page title width|523|1000|drift|T-1037|`shots/feedbackDetails-light-pair.png`|
|`feedbackDetails`-30|`feedbackDetails`|Page title weight|500|400|drift|T-1037|`shots/feedbackDetails-light-pair.png`|
|`feedbackDetails`-31|`feedbackDetails`|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/feedbackDetails-dark-pair.png`|
|`feedbackDetails`-32|`feedbackDetails`|Subtitle width|523|760|drift|T-1038|`shots/feedbackDetails-light-pair.png`|
|`feedbackDetails`-33|`feedbackDetails`|Dialog y|54|63|drift|T-1037|`shots/feedbackDetails-light-pair.png`|
|`feedbackDetails`-34|`feedbackDetails`|Dialog height|792|775|drift|T-1037|`shots/feedbackDetails-light-pair.png`|
|`feedbackDetails`-35|`feedbackDetails`|Dialog fill|`rgb(250, 251, 252)`|`rgb(255, 255, 255)`|drift|T-1037|`shots/feedbackDetails-light-pair.png`|
|`feedbackDetails`-36|`feedbackDetails`|Dialog dark fill|`rgb(22, 26, 31)`|`rgb(28, 32, 38)`|drift|T-1037|`shots/feedbackDetails-dark-pair.png`|
|`feedbackDetails`-37|`feedbackDetails`|Scrim alpha|32%|28%|drift|T-1037|`shots/feedbackDetails-light-pair.png`|
|`feedbackDetails`-38|`feedbackDetails`|Backdrop blur|3px|2px|drift|T-1037|`shots/feedbackDetails-light-pair.png`|
|`feedbackDetails`-39|`feedbackDetails`|Something broke x|433|431|drift|T-1037|`shots/feedbackDetails-light-pair.png`|
|`feedbackDetails`-40|`feedbackDetails`|Something broke y|182|176|drift|T-1037|`shots/feedbackDetails-light-pair.png`|
|`feedbackDetails`-41|`feedbackDetails`|Something broke width|134|135|drift|T-1037|`shots/feedbackDetails-light-pair.png`|
|`feedbackDetails`-42|`feedbackDetails`|Something broke line height|18.85px|18.5714px|drift|T-1037|`shots/feedbackDetails-light-pair.png`|
|`feedbackDetails`-43|`feedbackDetails`|Idea x|575|574|drift|T-1037|`shots/feedbackDetails-light-pair.png`|
|`feedbackDetails`-44|`feedbackDetails`|Idea y|182|176|drift|T-1037|`shots/feedbackDetails-light-pair.png`|
|`feedbackDetails`-45|`feedbackDetails`|Idea width|134|135|drift|T-1037|`shots/feedbackDetails-light-pair.png`|
|`feedbackDetails`-46|`feedbackDetails`|Idea line height|18.85px|18.5714px|drift|T-1037|`shots/feedbackDetails-light-pair.png`|
|`feedbackDetails`-47|`feedbackDetails`|Question y|182|176|drift|T-1037|`shots/feedbackDetails-light-pair.png`|
|`feedbackDetails`-48|`feedbackDetails`|Question width|134|135|drift|T-1037|`shots/feedbackDetails-light-pair.png`|
|`feedbackDetails`-49|`feedbackDetails`|Question line height|18.85px|18.5714px|drift|T-1037|`shots/feedbackDetails-light-pair.png`|
|`feedbackDetails`-50|`feedbackDetails`|Other x|859|860|drift|T-1037|`shots/feedbackDetails-light-pair.png`|
|`feedbackDetails`-51|`feedbackDetails`|Other y|182|176|drift|T-1037|`shots/feedbackDetails-light-pair.png`|
|`feedbackDetails`-52|`feedbackDetails`|Other width|134|135|drift|T-1037|`shots/feedbackDetails-light-pair.png`|
|`feedbackDetails`-53|`feedbackDetails`|Other line height|18.85px|18.5714px|drift|T-1037|`shots/feedbackDetails-light-pair.png`|
|`feedbackDetails`-54|`feedbackDetails`|Send x|905|897|drift|T-1037|`shots/feedbackDetails-light-pair.png`|
|`feedbackDetails`-55|`feedbackDetails`|Send y|788|767|drift|T-1037|`shots/feedbackDetails-light-pair.png`|
|`feedbackDetails`-56|`feedbackDetails`|Describe it in your own words. x|433|431|drift|T-1037|`shots/feedbackDetails-light-pair.png`|
|`feedbackDetails`-57|`feedbackDetails`|Describe it in your own words. y|291|284|drift|T-1037|`shots/feedbackDetails-light-pair.png`|
|`feedbackDetails`-58|`feedbackDetails`|Describe it in your own words. width|560|564|drift|T-1037|`shots/feedbackDetails-light-pair.png`|
|`feedbackDetails`-59|`feedbackDetails`|Heading|26px serif|22px serif|drift|T-1041|`shots/feedbackDetails-light-pair.png`|
|`feedbackDetails`-60|`feedbackDetails`|Input label|Sentence case above textarea|Compact label with different vertical rhythm|drift|T-1041|`shots/feedbackDetails-light-pair.png`|
|`feedbackDetails`-61|`feedbackDetails`|Textarea|Blue focus halo on open|Different halo and border color|drift|T-1037|`shots/feedbackDetails-light-pair.png`|
|`feedbackDetails`-62|`feedbackDetails`|Attachment detail|Expandable context strip|Different icon and line placement|drift|T-1041|`shots/feedbackDetails-light-pair.png`|
|`feedbackDetails`-63|`feedbackDetails`|Metadata|Two-column sample with long browser detail|Live context values and shorter stack|drift|T-1041|`shots/feedbackDetails-light-pair.png`|
|`feedbackDetails`-64|`feedbackDetails`|Copies|20, 40 and 60 presets|No print quantity in template generation inputs|not built yet|Deferred|`shots/feedbackDetails-light-pair.png`|
|`feedbackDetails`-65|`feedbackDetails`|Category selection|Idea outlined|No category highlighted at open|drift|T-1041|`shots/feedbackDetails-light-pair.png`|
|`feedbackDetails`-66|`feedbackDetails`|Top-right Close position|959, 80|961, 89|drift|T-1041|`shots/feedbackDetails-light-pair.png`|
|`feedbackDetails`-67|`feedbackDetails`|Close padding|1px 6px|0px|drift|T-1041|`shots/feedbackDetails-light-pair.png`|
|`feedbackDetails`-68|`feedbackDetails`|Secondary action position|826, 788|818, 767|drift|T-1041|`shots/feedbackDetails-light-pair.png`|
|`feedbackDetails`-69|`feedbackDetails`|Footer divider|Top rule|No rule|drift|T-1041|`shots/feedbackDetails-light-pair.png`|
|`docsBelow`-01|`docsBelow`|Main nav x|345|322|drift|T-1038|`shots/docsBelow-light-pair.png`|
|`docsBelow`-02|`docsBelow`|Main nav width|490|587|drift|T-1038|`shots/docsBelow-light-pair.png`|
|`docsBelow`-03|`docsBelow`|Main nav gap|2px|normal|drift|T-1038|`shots/docsBelow-light-pair.png`|
|`docsBelow`-04|`docsBelow`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/docsBelow-light-pair.png`|
|`docsBelow`-05|`docsBelow`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/docsBelow-light-pair.png`|
|`docsBelow`-06|`docsBelow`|Middle rail y|325|345|drift|T-1038|`shots/docsBelow-light-pair.png`|
|`docsBelow`-07|`docsBelow`|Middle rail height|222|170|drift|T-1038|`shots/docsBelow-light-pair.png`|
|`docsBelow`-08|`docsBelow`|Utility group x|969|1019|drift|T-1038|`shots/docsBelow-light-pair.png`|
|`docsBelow`-09|`docsBelow`|Utility group width|228|178|drift|T-1038|`shots/docsBelow-light-pair.png`|
|`docsBelow`-10|`docsBelow`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/docsBelow-light-pair.png`|
|`docsBelow`-11|`docsBelow`|Overview nav x|353|330|drift|T-1038|`shots/docsBelow-light-pair.png`|
|`docsBelow`-12|`docsBelow`|Overview nav line height|21.75px|18px|drift|T-1038|`shots/docsBelow-light-pair.png`|
|`docsBelow`-13|`docsBelow`|People nav x|445|422|drift|T-1038|`shots/docsBelow-light-pair.png`|
|`docsBelow`-14|`docsBelow`|People nav line height|21.75px|18px|drift|T-1038|`shots/docsBelow-light-pair.png`|
|`docsBelow`-15|`docsBelow`|Meetings nav x|520|497|drift|T-1038|`shots/docsBelow-light-pair.png`|
|`docsBelow`-16|`docsBelow`|Meetings nav line height|21.75px|18px|drift|T-1038|`shots/docsBelow-light-pair.png`|
|`docsBelow`-17|`docsBelow`|Tasks nav x|611|685|drift|T-1038|`shots/docsBelow-light-pair.png`|
|`docsBelow`-18|`docsBelow`|Tasks nav line height|21.75px|18px|drift|T-1038|`shots/docsBelow-light-pair.png`|
|`docsBelow`-19|`docsBelow`|Ministries nav x|677|750|drift|T-1038|`shots/docsBelow-light-pair.png`|
|`docsBelow`-20|`docsBelow`|Ministries nav line height|21.75px|18px|drift|T-1038|`shots/docsBelow-light-pair.png`|
|`docsBelow`-21|`docsBelow`|Wiki nav x|772|845|drift|T-1038|`shots/docsBelow-light-pair.png`|
|`docsBelow`-22|`docsBelow`|Wiki nav line height|21.75px|18px|drift|T-1038|`shots/docsBelow-light-pair.png`|
|`docsBelow`-23|`docsBelow`|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/docsBelow-light-pair.png`|
|`docsBelow`-24|`docsBelow`|Launch nav y|387|355|drift|T-1038|`shots/docsBelow-light-pair.png`|
|`docsBelow`-25|`docsBelow`|Plant Intelligence nav y|335|407|drift|T-1038|`shots/docsBelow-light-pair.png`|
|`docsBelow`-26|`docsBelow`|Documents nav y|491|459|drift|T-1038|`shots/docsBelow-light-pair.png`|
|`docsBelow`-27|`docsBelow`|Guide nav padding|1px 6px|0px|drift|T-1038|`shots/docsBelow-light-pair.png`|
|`docsBelow`-28|`docsBelow`|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/docsBelow-light-pair.png`|
|`docsBelow`-29|`docsBelow`|Lower grid|Three columns|Two columns|drift|T-1041|`shots/docsBelow-light-pair.png`|
|`docsBelow`-30|`docsBelow`|Second row stage|150px|224px|drift|T-1041|`shots/docsBelow-light-pair.png`|
|`docsBelow`-31|`docsBelow`|Saved downloads|Small recent card with file tags|Below full grid|drift|T-1041|`shots/docsBelow-light-pair.png`|
|`docsBelow`-32|`docsBelow`|Preview tools|Copies and actions in view|Form below large PDF preview|drift|T-1041|`shots/docsBelow-light-pair.png`|
|`docsBelow`-33|`docsBelow`|Preview bottom|Recent items beneath the form|Church name just enters viewport|drift|T-1041|`shots/docsBelow-light-pair.png`|
|`docsBelow`-34|`docsBelow`|Copies|20, 40 and 60 presets|No print quantity in template generation inputs|not built yet|Deferred|`shots/docsBelow-light-pair.png`|
|`writtenBelow`-01|`writtenBelow`|Main nav x|345|322|drift|T-1038|`shots/writtenBelow-light-pair.png`|
|`writtenBelow`-02|`writtenBelow`|Main nav width|490|587|drift|T-1038|`shots/writtenBelow-light-pair.png`|
|`writtenBelow`-03|`writtenBelow`|Main nav gap|2px|normal|drift|T-1038|`shots/writtenBelow-light-pair.png`|
|`writtenBelow`-04|`writtenBelow`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/writtenBelow-light-pair.png`|
|`writtenBelow`-05|`writtenBelow`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/writtenBelow-light-pair.png`|
|`writtenBelow`-06|`writtenBelow`|Middle rail y|325|345|drift|T-1038|`shots/writtenBelow-light-pair.png`|
|`writtenBelow`-07|`writtenBelow`|Middle rail height|222|170|drift|T-1038|`shots/writtenBelow-light-pair.png`|
|`writtenBelow`-08|`writtenBelow`|Utility group x|969|1019|drift|T-1038|`shots/writtenBelow-light-pair.png`|
|`writtenBelow`-09|`writtenBelow`|Utility group width|228|178|drift|T-1038|`shots/writtenBelow-light-pair.png`|
|`writtenBelow`-10|`writtenBelow`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/writtenBelow-light-pair.png`|
|`writtenBelow`-11|`writtenBelow`|Overview nav x|353|330|drift|T-1038|`shots/writtenBelow-light-pair.png`|
|`writtenBelow`-12|`writtenBelow`|Overview nav line height|21.75px|18px|drift|T-1038|`shots/writtenBelow-light-pair.png`|
|`writtenBelow`-13|`writtenBelow`|People nav x|445|422|drift|T-1038|`shots/writtenBelow-light-pair.png`|
|`writtenBelow`-14|`writtenBelow`|People nav line height|21.75px|18px|drift|T-1038|`shots/writtenBelow-light-pair.png`|
|`writtenBelow`-15|`writtenBelow`|Meetings nav x|520|497|drift|T-1038|`shots/writtenBelow-light-pair.png`|
|`writtenBelow`-16|`writtenBelow`|Meetings nav line height|21.75px|18px|drift|T-1038|`shots/writtenBelow-light-pair.png`|
|`writtenBelow`-17|`writtenBelow`|Tasks nav x|611|685|drift|T-1038|`shots/writtenBelow-light-pair.png`|
|`writtenBelow`-18|`writtenBelow`|Tasks nav line height|21.75px|18px|drift|T-1038|`shots/writtenBelow-light-pair.png`|
|`writtenBelow`-19|`writtenBelow`|Ministries nav x|677|750|drift|T-1038|`shots/writtenBelow-light-pair.png`|
|`writtenBelow`-20|`writtenBelow`|Ministries nav line height|21.75px|18px|drift|T-1038|`shots/writtenBelow-light-pair.png`|
|`writtenBelow`-21|`writtenBelow`|Wiki nav x|772|845|drift|T-1038|`shots/writtenBelow-light-pair.png`|
|`writtenBelow`-22|`writtenBelow`|Wiki nav line height|21.75px|18px|drift|T-1038|`shots/writtenBelow-light-pair.png`|
|`writtenBelow`-23|`writtenBelow`|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/writtenBelow-light-pair.png`|
|`writtenBelow`-24|`writtenBelow`|Launch nav y|387|355|drift|T-1038|`shots/writtenBelow-light-pair.png`|
|`writtenBelow`-25|`writtenBelow`|Plant Intelligence nav y|335|407|drift|T-1038|`shots/writtenBelow-light-pair.png`|
|`writtenBelow`-26|`writtenBelow`|Documents nav y|491|459|drift|T-1038|`shots/writtenBelow-light-pair.png`|
|`writtenBelow`-27|`writtenBelow`|Guide nav padding|1px 6px|0px|drift|T-1038|`shots/writtenBelow-light-pair.png`|
|`writtenBelow`-28|`writtenBelow`|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/writtenBelow-light-pair.png`|
|`writtenBelow`-29|`writtenBelow`|Template protection|Locked text blocks|Native written document has no protected template section contract|not built yet|Deferred|`shots/writtenBelow-light-pair.png`|
|`writtenBelow`-30|`writtenBelow`|Sticky sidebar|List and filters remain visible|Absent|drift|T-1041|`shots/writtenBelow-light-pair.png`|
|`writtenBelow`-31|`writtenBelow`|Toolbar|Pinned within canvas|Above document on frame|drift|T-1041|`shots/writtenBelow-light-pair.png`|
|`writtenBelow`-32|`writtenBelow`|Paper x|525px|345px|drift|T-1041|`shots/writtenBelow-light-pair.png`|
|`writtenBelow`-33|`writtenBelow`|Paper y|139px|219px|drift|T-1041|`shots/writtenBelow-light-pair.png`|
|`writtenBelow`-34|`writtenBelow`|Save status|Outside visible area|Saved · Revision 2 above toolbar at `y111`|drift|T-1041|`shots/writtenBelow-light-pair.png`|
|`writtenBelow`-35|`writtenBelow`|Heading|Large title on paper|Title above viewport|drift|T-1041|`shots/writtenBelow-light-pair.png`|
|`scheduleBelow`-01|`scheduleBelow`|Main nav x|345|320|drift|T-1038|`shots/scheduleBelow-light-pair.png`|
|`scheduleBelow`-02|`scheduleBelow`|Main nav width|490|587|drift|T-1038|`shots/scheduleBelow-light-pair.png`|
|`scheduleBelow`-03|`scheduleBelow`|Main nav gap|2px|normal|drift|T-1038|`shots/scheduleBelow-light-pair.png`|
|`scheduleBelow`-04|`scheduleBelow`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/scheduleBelow-light-pair.png`|
|`scheduleBelow`-05|`scheduleBelow`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/scheduleBelow-light-pair.png`|
|`scheduleBelow`-06|`scheduleBelow`|Middle rail y|325|345|drift|T-1038|`shots/scheduleBelow-light-pair.png`|
|`scheduleBelow`-07|`scheduleBelow`|Middle rail height|222|170|drift|T-1038|`shots/scheduleBelow-light-pair.png`|
|`scheduleBelow`-08|`scheduleBelow`|Utility group x|969|1015|drift|T-1038|`shots/scheduleBelow-light-pair.png`|
|`scheduleBelow`-09|`scheduleBelow`|Utility group width|228|178|drift|T-1038|`shots/scheduleBelow-light-pair.png`|
|`scheduleBelow`-10|`scheduleBelow`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/scheduleBelow-light-pair.png`|
|`scheduleBelow`-11|`scheduleBelow`|Overview nav x|353|328|drift|T-1038|`shots/scheduleBelow-light-pair.png`|
|`scheduleBelow`-12|`scheduleBelow`|Overview nav line height|21.75px|18px|drift|T-1038|`shots/scheduleBelow-light-pair.png`|
|`scheduleBelow`-13|`scheduleBelow`|People nav x|445|420|drift|T-1038|`shots/scheduleBelow-light-pair.png`|
|`scheduleBelow`-14|`scheduleBelow`|People nav line height|21.75px|18px|drift|T-1038|`shots/scheduleBelow-light-pair.png`|
|`scheduleBelow`-15|`scheduleBelow`|Meetings nav x|520|495|drift|T-1038|`shots/scheduleBelow-light-pair.png`|
|`scheduleBelow`-16|`scheduleBelow`|Meetings nav line height|21.75px|18px|drift|T-1038|`shots/scheduleBelow-light-pair.png`|
|`scheduleBelow`-17|`scheduleBelow`|Tasks nav x|611|683|drift|T-1038|`shots/scheduleBelow-light-pair.png`|
|`scheduleBelow`-18|`scheduleBelow`|Tasks nav line height|21.75px|18px|drift|T-1038|`shots/scheduleBelow-light-pair.png`|
|`scheduleBelow`-19|`scheduleBelow`|Ministries nav x|677|749|drift|T-1038|`shots/scheduleBelow-light-pair.png`|
|`scheduleBelow`-20|`scheduleBelow`|Ministries nav line height|21.75px|18px|drift|T-1038|`shots/scheduleBelow-light-pair.png`|
|`scheduleBelow`-21|`scheduleBelow`|Wiki nav x|772|843|drift|T-1038|`shots/scheduleBelow-light-pair.png`|
|`scheduleBelow`-22|`scheduleBelow`|Wiki nav line height|21.75px|18px|drift|T-1038|`shots/scheduleBelow-light-pair.png`|
|`scheduleBelow`-23|`scheduleBelow`|Notifications nav x|1027|1023|drift|T-1038|`shots/scheduleBelow-light-pair.png`|
|`scheduleBelow`-24|`scheduleBelow`|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/scheduleBelow-light-pair.png`|
|`scheduleBelow`-25|`scheduleBelow`|Launch nav y|387|355|drift|T-1038|`shots/scheduleBelow-light-pair.png`|
|`scheduleBelow`-26|`scheduleBelow`|Plant Intelligence nav y|335|407|drift|T-1038|`shots/scheduleBelow-light-pair.png`|
|`scheduleBelow`-27|`scheduleBelow`|Documents nav y|491|459|drift|T-1038|`shots/scheduleBelow-light-pair.png`|
|`scheduleBelow`-28|`scheduleBelow`|Guide nav padding|1px 6px|0px|drift|T-1038|`shots/scheduleBelow-light-pair.png`|
|`scheduleBelow`-29|`scheduleBelow`|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/scheduleBelow-light-pair.png`|
|`scheduleBelow`-30|`scheduleBelow`|Task focus|Open detail with Complete milestone|Collapsed milestone rows|drift|T-1041|`shots/scheduleBelow-light-pair.png`|
|`scheduleBelow`-31|`scheduleBelow`|Task area|Two columns|Single list|drift|T-1041|`shots/scheduleBelow-light-pair.png`|
|`scheduleBelow`-32|`scheduleBelow`|Date history|Visible timeline|Show history disclosure|drift|T-1041|`shots/scheduleBelow-light-pair.png`|
|`scheduleBelow`-33|`scheduleBelow`|Change markers|Colored dots|No timeline while collapsed|drift|T-1041|`shots/scheduleBelow-light-pair.png`|
|`scheduleBelow`-34|`scheduleBelow`|For launch|Three related resource links|Absent, Documents templates and Wiki index already available|wiring-only|T-1041|`shots/scheduleBelow-light-pair.png`|
|`scheduleBelow`-35|`scheduleBelow`|Outcome position|Right card|Full-width lower section|drift|T-1041|`shots/scheduleBelow-light-pair.png`|
|`attBelow`-01|`attBelow`|Main nav x|345|322|drift|T-1038|`shots/attBelow-light-pair.png`|
|`attBelow`-02|`attBelow`|Main nav width|490|587|drift|T-1038|`shots/attBelow-light-pair.png`|
|`attBelow`-03|`attBelow`|Main nav gap|2px|normal|drift|T-1038|`shots/attBelow-light-pair.png`|
|`attBelow`-04|`attBelow`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/attBelow-light-pair.png`|
|`attBelow`-05|`attBelow`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/attBelow-light-pair.png`|
|`attBelow`-06|`attBelow`|Middle rail y|325|345|drift|T-1038|`shots/attBelow-light-pair.png`|
|`attBelow`-07|`attBelow`|Middle rail height|222|170|drift|T-1038|`shots/attBelow-light-pair.png`|
|`attBelow`-08|`attBelow`|Utility group x|969|1019|drift|T-1038|`shots/attBelow-light-pair.png`|
|`attBelow`-09|`attBelow`|Utility group width|228|178|drift|T-1038|`shots/attBelow-light-pair.png`|
|`attBelow`-10|`attBelow`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/attBelow-light-pair.png`|
|`attBelow`-11|`attBelow`|Overview nav x|353|330|drift|T-1038|`shots/attBelow-light-pair.png`|
|`attBelow`-12|`attBelow`|Overview nav line height|21.75px|18px|drift|T-1038|`shots/attBelow-light-pair.png`|
|`attBelow`-13|`attBelow`|People nav x|445|422|drift|T-1038|`shots/attBelow-light-pair.png`|
|`attBelow`-14|`attBelow`|People nav line height|21.75px|18px|drift|T-1038|`shots/attBelow-light-pair.png`|
|`attBelow`-15|`attBelow`|Meetings nav x|520|497|drift|T-1038|`shots/attBelow-light-pair.png`|
|`attBelow`-16|`attBelow`|Meetings nav line height|21.75px|18px|drift|T-1038|`shots/attBelow-light-pair.png`|
|`attBelow`-17|`attBelow`|Tasks nav x|611|685|drift|T-1038|`shots/attBelow-light-pair.png`|
|`attBelow`-18|`attBelow`|Tasks nav line height|21.75px|18px|drift|T-1038|`shots/attBelow-light-pair.png`|
|`attBelow`-19|`attBelow`|Ministries nav x|677|750|drift|T-1038|`shots/attBelow-light-pair.png`|
|`attBelow`-20|`attBelow`|Ministries nav line height|21.75px|18px|drift|T-1038|`shots/attBelow-light-pair.png`|
|`attBelow`-21|`attBelow`|Wiki nav x|772|845|drift|T-1038|`shots/attBelow-light-pair.png`|
|`attBelow`-22|`attBelow`|Wiki nav line height|21.75px|18px|drift|T-1038|`shots/attBelow-light-pair.png`|
|`attBelow`-23|`attBelow`|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/attBelow-light-pair.png`|
|`attBelow`-24|`attBelow`|Launch nav y|387|355|drift|T-1038|`shots/attBelow-light-pair.png`|
|`attBelow`-25|`attBelow`|Plant Intelligence nav y|335|407|drift|T-1038|`shots/attBelow-light-pair.png`|
|`attBelow`-26|`attBelow`|Documents nav y|491|459|drift|T-1038|`shots/attBelow-light-pair.png`|
|`attBelow`-27|`attBelow`|Guide nav padding|1px 6px|0px|drift|T-1038|`shots/attBelow-light-pair.png`|
|`attBelow`-28|`attBelow`|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/attBelow-light-pair.png`|
|`attBelow`-29|`attBelow`|Leadership|Named worship leader signal|Leadership candidates section|drift|T-1041|`shots/attBelow-light-pair.png`|
|`attBelow`-30|`attBelow`|Renewal help|Context links below prompts|Explanatory prose|drift|T-1041|`shots/attBelow-light-pair.png`|
|`attBelow`-31|`attBelow`|Finance order|Core group giving first|Launch funding first|drift|T-1041|`shots/attBelow-light-pair.png`|
|`attBelow`-32|`attBelow`|Foundations|Planting area and relationship examples|Core values row and separately managed evidence|drift|T-1041|`shots/attBelow-light-pair.png`|
|`attBelow`-33|`attBelow`|Candidate|No candidate recording row|Record a candidate action|drift|T-1041|`shots/attBelow-light-pair.png`|
|`plantBelow`-01|`plantBelow`|Main nav x|345|442|drift|T-1038|`shots/plantBelow-light-pair.png`|
|`plantBelow`-02|`plantBelow`|Main nav width|490|353|drift|T-1038|`shots/plantBelow-light-pair.png`|
|`plantBelow`-03|`plantBelow`|Main nav gap|2px|normal|drift|T-1038|`shots/plantBelow-light-pair.png`|
|`plantBelow`-04|`plantBelow`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/plantBelow-light-pair.png`|
|`plantBelow`-05|`plantBelow`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/plantBelow-light-pair.png`|
|`plantBelow`-06|`plantBelow`|Middle rail y|325|364|drift|T-1038|`shots/plantBelow-light-pair.png`|
|`plantBelow`-07|`plantBelow`|Middle rail height|222|170|drift|T-1038|`shots/plantBelow-light-pair.png`|
|`plantBelow`-08|`plantBelow`|Utility rail y|690|742|drift|T-1038|`shots/plantBelow-light-pair.png`|
|`plantBelow`-09|`plantBelow`|Utility rail height|170|118|drift|T-1038|`shots/plantBelow-light-pair.png`|
|`plantBelow`-10|`plantBelow`|Utility group x|969|1027|drift|T-1038|`shots/plantBelow-light-pair.png`|
|`plantBelow`-11|`plantBelow`|Utility group width|228|178|drift|T-1038|`shots/plantBelow-light-pair.png`|
|`plantBelow`-12|`plantBelow`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/plantBelow-light-pair.png`|
|`plantBelow`-13|`plantBelow`|Notifications nav x|1027|1035|drift|T-1038|`shots/plantBelow-light-pair.png`|
|`plantBelow`-14|`plantBelow`|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/plantBelow-light-pair.png`|
|`plantBelow`-15|`plantBelow`|Send feedback nav y|700|752|drift|T-1038|`shots/plantBelow-light-pair.png`|
|`plantBelow`-16|`plantBelow`|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/plantBelow-light-pair.png`|
|`plantBelow`-17|`plantBelow`|Committed adults|46 committed adults|No age-qualified commitment count in the oversight contract (`peopleCounts`)|not built yet|Deferred|`shots/plantBelow-light-pair.png`|
|`plantBelow`-18|`plantBelow`|Committed adult growth|+5 in 28 days|No history for this measure in `oversight.getPlant`|not built yet|Deferred|`shots/plantBelow-light-pair.png`|
|`plantBelow`-19|`plantBelow`|People card width|418px|420px|drift|T-1041|`shots/plantBelow-light-pair.png`|
|`plantBelow`-20|`plantBelow`|People card height|223px|254px|drift|T-1041|`shots/plantBelow-light-pair.png`|
|`plantBelow`-21|`plantBelow`|People card horizontal padding|28px|22px|drift|T-1041|`shots/plantBelow-light-pair.png`|
|`plantBelow`-22|`plantBelow`|People card vertical padding|26px|20px|drift|T-1041|`shots/plantBelow-light-pair.png`|
|`plantBelow`-23|`plantBelow`|People total placement|Caption below stage bar|Headline above stage bar|drift|T-1041|`shots/plantBelow-light-pair.png`|
|`plantBelow`-24|`plantBelow`|Stage key|Single line with stage count|Multirow stage legend|drift|T-1041|`shots/plantBelow-light-pair.png`|
|`plantBelow`-25|`plantBelow`|Activity|Activity updates category|No activity section in `plantSections`|not built yet|Deferred|`shots/plantBelow-light-pair.png`|
|`plantBelow`-26|`plantBelow`|Help panel|Offer help and Later|No scoped outreach workflow|not built yet|Deferred|`shots/plantBelow-light-pair.png`|
|`plantBelow`-27|`plantBelow`|Findings|Two-column ratings grid|Conditional on released assessment|drift|T-1041|`shots/plantBelow-light-pair.png`|
|`plantBelow`-28|`plantBelow`|Guided steps|Absent from card group|Additional full-width section|drift|T-1041|`shots/plantBelow-light-pair.png`|
|`plantBelow`-29|`plantBelow`|Privacy|Outside comparison area|Callout below cards|drift|T-1041|`shots/plantBelow-light-pair.png`|
|`plantBelow`-30|`plantBelow`|Wiki|Empty example card|Completion number and in-progress line|drift|T-1041|`shots/plantBelow-light-pair.png`|
|`editBelow`-01|`editBelow`|Main nav x|345|407|drift|T-1038|`shots/editBelow-light-pair.png`|
|`editBelow`-02|`editBelow`|Main nav width|490|353|drift|T-1038|`shots/editBelow-light-pair.png`|
|`editBelow`-03|`editBelow`|Main nav gap|2px|normal|drift|T-1038|`shots/editBelow-light-pair.png`|
|`editBelow`-04|`editBelow`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/editBelow-light-pair.png`|
|`editBelow`-05|`editBelow`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/editBelow-light-pair.png`|
|`editBelow`-06|`editBelow`|Middle rail y|325|364|drift|T-1038|`shots/editBelow-light-pair.png`|
|`editBelow`-07|`editBelow`|Middle rail height|222|170|drift|T-1038|`shots/editBelow-light-pair.png`|
|`editBelow`-08|`editBelow`|Utility rail y|690|742|drift|T-1038|`shots/editBelow-light-pair.png`|
|`editBelow`-09|`editBelow`|Utility rail height|170|118|drift|T-1038|`shots/editBelow-light-pair.png`|
|`editBelow`-10|`editBelow`|Notifications nav x|1027|31|drift|T-1038|`shots/editBelow-light-pair.png`|
|`editBelow`-11|`editBelow`|Notifications nav y|30|478|drift|T-1038|`shots/editBelow-light-pair.png`|
|`editBelow`-12|`editBelow`|Notifications nav width|44|46|drift|T-1038|`shots/editBelow-light-pair.png`|
|`editBelow`-13|`editBelow`|Notifications nav height|44|46|drift|T-1038|`shots/editBelow-light-pair.png`|
|`editBelow`-14|`editBelow`|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/editBelow-light-pair.png`|
|`editBelow`-15|`editBelow`|Send feedback nav y|700|752|drift|T-1038|`shots/editBelow-light-pair.png`|
|`editBelow`-16|`editBelow`|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/editBelow-light-pair.png`|
|`editBelow`-17|`editBelow`|Article navigation|No left index beside editor|250px left index headed Frameworks at `y96`|drift|T-1041|`shots/editBelow-light-pair.png`|
|`editBelow`-18|`editBelow`|Reader scope|Who reads this at `x1102`|No right sidebar|drift|T-1041|`shots/editBelow-light-pair.png`|
|`editBelow`-19|`editBelow`|Toolbar scroll|Formatting pinned|Per-block controls|drift|T-1041|`shots/editBelow-light-pair.png`|
|`editBelow`-20|`editBelow`|Version history|Timeline and dots|Not alongside text|drift|T-1041|`shots/editBelow-light-pair.png`|
|`editBelow`-21|`editBelow`|Hide|Card below history|Eligibility-dependent footer action|drift|T-1041|`shots/editBelow-light-pair.png`|
|`editBelow`-22|`editBelow`|Callout|Plus and slash prompt|Block selector and Add paragraph|drift|T-1041|`shots/editBelow-light-pair.png`|
|launch-01|launch|Main nav x|345|322|drift|T-1038|`shots/launch-light-pair.png`|
|launch-02|launch|Main nav width|490|587|drift|T-1038|`shots/launch-light-pair.png`|
|launch-03|launch|Main nav gap|2px|normal|drift|T-1038|`shots/launch-light-pair.png`|
|launch-04|launch|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/launch-light-pair.png`|
|launch-05|launch|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/launch-light-pair.png`|
|launch-06|launch|Middle rail y|325|345|drift|T-1038|`shots/launch-light-pair.png`|
|launch-07|launch|Middle rail height|222|170|drift|T-1038|`shots/launch-light-pair.png`|
|launch-08|launch|Utility group x|969|1019|drift|T-1038|`shots/launch-light-pair.png`|
|launch-09|launch|Utility group width|228|178|drift|T-1038|`shots/launch-light-pair.png`|
|launch-10|launch|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/launch-light-pair.png`|
|launch-11|launch|Overview nav x|353|330|drift|T-1038|`shots/launch-light-pair.png`|
|launch-12|launch|Overview nav line height|21.75px|18px|drift|T-1038|`shots/launch-light-pair.png`|
|launch-13|launch|People nav x|445|422|drift|T-1038|`shots/launch-light-pair.png`|
|launch-14|launch|People nav line height|21.75px|18px|drift|T-1038|`shots/launch-light-pair.png`|
|launch-15|launch|Meetings nav x|520|497|drift|T-1038|`shots/launch-light-pair.png`|
|launch-16|launch|Meetings nav line height|21.75px|18px|drift|T-1038|`shots/launch-light-pair.png`|
|launch-17|launch|Tasks nav x|611|685|drift|T-1038|`shots/launch-light-pair.png`|
|launch-18|launch|Tasks nav line height|21.75px|18px|drift|T-1038|`shots/launch-light-pair.png`|
|launch-19|launch|Ministries nav x|677|750|drift|T-1038|`shots/launch-light-pair.png`|
|launch-20|launch|Ministries nav line height|21.75px|18px|drift|T-1038|`shots/launch-light-pair.png`|
|launch-21|launch|Wiki nav x|772|845|drift|T-1038|`shots/launch-light-pair.png`|
|launch-22|launch|Wiki nav line height|21.75px|18px|drift|T-1038|`shots/launch-light-pair.png`|
|launch-23|launch|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/launch-light-pair.png`|
|launch-24|launch|Launch nav y|387|355|drift|T-1038|`shots/launch-light-pair.png`|
|launch-25|launch|Plant Intelligence nav y|335|407|drift|T-1038|`shots/launch-light-pair.png`|
|launch-26|launch|Documents nav y|491|459|drift|T-1038|`shots/launch-light-pair.png`|
|launch-27|launch|Guide nav padding|1px 6px|0px|drift|T-1038|`shots/launch-light-pair.png`|
|launch-28|launch|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/launch-light-pair.png`|
|launch-29|launch|Page title width|163|1074|drift|T-1037|`shots/launch-light-pair.png`|
|launch-30|launch|Page title weight|500|400|drift|T-1037|`shots/launch-light-pair.png`|
|launch-31|launch|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/launch-dark-pair.png`|
|launch-32|launch|Subtitle width|541|760|drift|T-1038|`shots/launch-light-pair.png`|
|launch-33|launch|Subtitle height|22|44|drift|T-1038|`shots/launch-light-pair.png`|
|launch-34|launch|Heading|Launch|Launch plan|drift|T-1041|`shots/launch-light-pair.png`|
|launch-35|launch|Subtitle|One line|Phase prefix and expanded explanation where space permits|drift|T-1041|`shots/launch-light-pair.png`|
|launch-36|launch|Launch team|No separate panel in this slot|Full-width intervening panel|drift|T-1041|`shots/launch-light-pair.png`|
|launch-37|launch|Readiness panel y|218px|240px|drift|T-1041|`shots/launch-light-pair.png`|
|launch-38|launch|Readiness panel height|382px|300px|drift|T-1041|`shots/launch-light-pair.png`|
|`launchAdmin`-01|`launchAdmin`|Main nav x|345|332|drift|T-1038|`shots/launchAdmin-light-pair.png`|
|`launchAdmin`-02|`launchAdmin`|Main nav width|490|587|drift|T-1038|`shots/launchAdmin-light-pair.png`|
|`launchAdmin`-03|`launchAdmin`|Main nav gap|2px|normal|drift|T-1038|`shots/launchAdmin-light-pair.png`|
|`launchAdmin`-04|`launchAdmin`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/launchAdmin-light-pair.png`|
|`launchAdmin`-05|`launchAdmin`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/launchAdmin-light-pair.png`|
|`launchAdmin`-06|`launchAdmin`|Middle rail y|325|345|drift|T-1038|`shots/launchAdmin-light-pair.png`|
|`launchAdmin`-07|`launchAdmin`|Middle rail height|222|170|drift|T-1038|`shots/launchAdmin-light-pair.png`|
|`launchAdmin`-08|`launchAdmin`|Utility group x|969|1040|drift|T-1038|`shots/launchAdmin-light-pair.png`|
|`launchAdmin`-09|`launchAdmin`|Utility group width|228|178|drift|T-1038|`shots/launchAdmin-light-pair.png`|
|`launchAdmin`-10|`launchAdmin`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/launchAdmin-light-pair.png`|
|`launchAdmin`-11|`launchAdmin`|Overview nav x|353|340|drift|T-1038|`shots/launchAdmin-light-pair.png`|
|`launchAdmin`-12|`launchAdmin`|Overview nav line height|21.75px|18px|drift|T-1038|`shots/launchAdmin-light-pair.png`|
|`launchAdmin`-13|`launchAdmin`|People nav x|445|432|drift|T-1038|`shots/launchAdmin-light-pair.png`|
|`launchAdmin`-14|`launchAdmin`|People nav line height|21.75px|18px|drift|T-1038|`shots/launchAdmin-light-pair.png`|
|`launchAdmin`-15|`launchAdmin`|Meetings nav x|520|507|drift|T-1038|`shots/launchAdmin-light-pair.png`|
|`launchAdmin`-16|`launchAdmin`|Meetings nav line height|21.75px|18px|drift|T-1038|`shots/launchAdmin-light-pair.png`|
|`launchAdmin`-17|`launchAdmin`|Tasks nav x|611|695|drift|T-1038|`shots/launchAdmin-light-pair.png`|
|`launchAdmin`-18|`launchAdmin`|Tasks nav line height|21.75px|18px|drift|T-1038|`shots/launchAdmin-light-pair.png`|
|`launchAdmin`-19|`launchAdmin`|Ministries nav x|677|761|drift|T-1038|`shots/launchAdmin-light-pair.png`|
|`launchAdmin`-20|`launchAdmin`|Ministries nav line height|21.75px|18px|drift|T-1038|`shots/launchAdmin-light-pair.png`|
|`launchAdmin`-21|`launchAdmin`|Wiki nav x|772|856|drift|T-1038|`shots/launchAdmin-light-pair.png`|
|`launchAdmin`-22|`launchAdmin`|Wiki nav line height|21.75px|18px|drift|T-1038|`shots/launchAdmin-light-pair.png`|
|`launchAdmin`-23|`launchAdmin`|Notifications nav x|1027|1048|drift|T-1038|`shots/launchAdmin-light-pair.png`|
|`launchAdmin`-24|`launchAdmin`|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/launchAdmin-light-pair.png`|
|`launchAdmin`-25|`launchAdmin`|Launch nav y|387|355|drift|T-1038|`shots/launchAdmin-light-pair.png`|
|`launchAdmin`-26|`launchAdmin`|Plant Intelligence nav y|335|407|drift|T-1038|`shots/launchAdmin-light-pair.png`|
|`launchAdmin`-27|`launchAdmin`|Documents nav y|491|459|drift|T-1038|`shots/launchAdmin-light-pair.png`|
|`launchAdmin`-28|`launchAdmin`|Guide nav padding|1px 6px|0px|drift|T-1038|`shots/launchAdmin-light-pair.png`|
|`launchAdmin`-29|`launchAdmin`|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/launchAdmin-light-pair.png`|
|`launchAdmin`-30|`launchAdmin`|Page title width|163|1074|drift|T-1037|`shots/launchAdmin-light-pair.png`|
|`launchAdmin`-31|`launchAdmin`|Page title weight|500|400|drift|T-1037|`shots/launchAdmin-light-pair.png`|
|`launchAdmin`-32|`launchAdmin`|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/launchAdmin-dark-pair.png`|
|`launchAdmin`-33|`launchAdmin`|Subtitle width|541|760|drift|T-1038|`shots/launchAdmin-light-pair.png`|
|`launchAdmin`-34|`launchAdmin`|Subtitle height|22|44|drift|T-1038|`shots/launchAdmin-light-pair.png`|
|`launchAdmin`-35|`launchAdmin`|Heading|Launch|Launch plan|drift|T-1041|`shots/launchAdmin-light-pair.png`|
|`launchAdmin`-36|`launchAdmin`|Subtitle|One line|Phase prefix and expanded explanation where space permits|drift|T-1041|`shots/launchAdmin-light-pair.png`|
|`launchAdmin`-37|`launchAdmin`|Launch team|No separate panel in this slot|Full-width intervening panel|drift|T-1041|`shots/launchAdmin-light-pair.png`|
|`launchAdmin`-38|`launchAdmin`|Readiness panel y|218px|240px|drift|T-1041|`shots/launchAdmin-light-pair.png`|
|`launchAdmin`-39|`launchAdmin`|Readiness panel height|382px|300px|drift|T-1041|`shots/launchAdmin-light-pair.png`|
|mlaunch-01|mlaunch|Main nav x|345|378|drift|T-1038|`shots/mlaunch-light-pair.png`|
|mlaunch-02|mlaunch|Main nav gap|2px|normal|drift|T-1038|`shots/mlaunch-light-pair.png`|
|mlaunch-03|mlaunch|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Documents|drift|T-1038|`shots/mlaunch-light-pair.png`|
|mlaunch-04|mlaunch|Middle rail y|325|364|drift|T-1038|`shots/mlaunch-light-pair.png`|
|mlaunch-05|mlaunch|Middle rail height|222|118|drift|T-1038|`shots/mlaunch-light-pair.png`|
|mlaunch-06|mlaunch|Utility group x|969|1036|drift|T-1038|`shots/mlaunch-light-pair.png`|
|mlaunch-07|mlaunch|Utility group width|228|178|drift|T-1038|`shots/mlaunch-light-pair.png`|
|mlaunch-08|mlaunch|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/mlaunch-light-pair.png`|
|mlaunch-09|mlaunch|Overview nav x|353|386|drift|T-1038|`shots/mlaunch-light-pair.png`|
|mlaunch-10|mlaunch|Overview nav line height|21.75px|18px|drift|T-1038|`shots/mlaunch-light-pair.png`|
|mlaunch-11|mlaunch|People nav x|445|479|drift|T-1038|`shots/mlaunch-light-pair.png`|
|mlaunch-12|mlaunch|People nav line height|21.75px|18px|drift|T-1038|`shots/mlaunch-light-pair.png`|
|mlaunch-13|mlaunch|Meetings nav x|520|554|drift|T-1038|`shots/mlaunch-light-pair.png`|
|mlaunch-14|mlaunch|Meetings nav line height|21.75px|18px|drift|T-1038|`shots/mlaunch-light-pair.png`|
|mlaunch-15|mlaunch|Tasks nav x|611|645|drift|T-1038|`shots/mlaunch-light-pair.png`|
|mlaunch-16|mlaunch|Tasks nav line height|21.75px|18px|drift|T-1038|`shots/mlaunch-light-pair.png`|
|mlaunch-17|mlaunch|Ministries nav x|677|711|drift|T-1038|`shots/mlaunch-light-pair.png`|
|mlaunch-18|mlaunch|Ministries nav line height|21.75px|18px|drift|T-1038|`shots/mlaunch-light-pair.png`|
|mlaunch-19|mlaunch|Wiki nav x|772|806|drift|T-1038|`shots/mlaunch-light-pair.png`|
|mlaunch-20|mlaunch|Wiki nav line height|21.75px|18px|drift|T-1038|`shots/mlaunch-light-pair.png`|
|mlaunch-21|mlaunch|Notifications nav x|1027|1044|drift|T-1038|`shots/mlaunch-light-pair.png`|
|mlaunch-22|mlaunch|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/mlaunch-light-pair.png`|
|mlaunch-23|mlaunch|Launch nav y|387|374|drift|T-1038|`shots/mlaunch-light-pair.png`|
|mlaunch-24|mlaunch|Documents nav y|491|426|drift|T-1038|`shots/mlaunch-light-pair.png`|
|mlaunch-25|mlaunch|Guide nav padding|1px 6px|0px|drift|T-1038|`shots/mlaunch-light-pair.png`|
|mlaunch-26|mlaunch|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/mlaunch-light-pair.png`|
|mlaunch-27|mlaunch|Member notice|No banner|Blue access notice above heading|drift|T-1038|`shots/mlaunch-light-pair.png`|
|mlaunch-28|mlaunch|Page title y|108|170|drift|T-1037|`shots/mlaunch-light-pair.png`|
|mlaunch-29|mlaunch|Page title width|163|1293|drift|T-1037|`shots/mlaunch-light-pair.png`|
|mlaunch-30|mlaunch|Page title weight|500|400|drift|T-1037|`shots/mlaunch-light-pair.png`|
|mlaunch-31|mlaunch|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/mlaunch-dark-pair.png`|
|mlaunch-32|mlaunch|Subtitle y|171|233|drift|T-1038|`shots/mlaunch-light-pair.png`|
|mlaunch-33|mlaunch|Subtitle width|541|760|drift|T-1038|`shots/mlaunch-light-pair.png`|
|mlaunch-34|mlaunch|Subtitle height|22|44|drift|T-1038|`shots/mlaunch-light-pair.png`|
|mlaunch-35|mlaunch|Heading|Launch|Launch plan|drift|T-1041|`shots/mlaunch-light-pair.png`|
|mlaunch-36|mlaunch|Subtitle|One line|Phase prefix and expanded explanation where space permits|drift|T-1041|`shots/mlaunch-light-pair.png`|
|mlaunch-37|mlaunch|Launch team|No separate panel in this slot|Full-width intervening panel|drift|T-1041|`shots/mlaunch-light-pair.png`|
|mlaunch-38|mlaunch|Readiness panel y|218px|302px after member notice|drift|T-1041|`shots/mlaunch-light-pair.png`|
|mlaunch-39|mlaunch|Readiness panel height|382px|300px|drift|T-1041|`shots/mlaunch-light-pair.png`|
|team-01|team|Main nav x|345|334|drift|T-1038|`shots/team-light-pair.png`|
|team-02|team|Main nav width|490|587|drift|T-1038|`shots/team-light-pair.png`|
|team-03|team|Main nav gap|2px|normal|drift|T-1038|`shots/team-light-pair.png`|
|team-04|team|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/team-light-pair.png`|
|team-05|team|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/team-light-pair.png`|
|team-06|team|Middle rail y|325|345|drift|T-1038|`shots/team-light-pair.png`|
|team-07|team|Middle rail height|222|170|drift|T-1038|`shots/team-light-pair.png`|
|team-08|team|Utility group x|969|1044|drift|T-1038|`shots/team-light-pair.png`|
|team-09|team|Utility group width|228|178|drift|T-1038|`shots/team-light-pair.png`|
|team-10|team|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/team-light-pair.png`|
|team-11|team|Overview nav x|353|342|drift|T-1038|`shots/team-light-pair.png`|
|team-12|team|Overview nav line height|21.75px|18px|drift|T-1038|`shots/team-light-pair.png`|
|team-13|team|People nav x|445|434|drift|T-1038|`shots/team-light-pair.png`|
|team-14|team|People nav line height|21.75px|18px|drift|T-1038|`shots/team-light-pair.png`|
|team-15|team|Meetings nav x|520|509|drift|T-1038|`shots/team-light-pair.png`|
|team-16|team|Meetings nav line height|21.75px|18px|drift|T-1038|`shots/team-light-pair.png`|
|team-17|team|Tasks nav x|611|697|drift|T-1038|`shots/team-light-pair.png`|
|team-18|team|Tasks nav line height|21.75px|18px|drift|T-1038|`shots/team-light-pair.png`|
|team-19|team|Ministries nav x|677|763|drift|T-1038|`shots/team-light-pair.png`|
|team-20|team|Ministries nav line height|21.75px|18px|drift|T-1038|`shots/team-light-pair.png`|
|team-21|team|Wiki nav x|772|857|drift|T-1038|`shots/team-light-pair.png`|
|team-22|team|Wiki nav line height|21.75px|18px|drift|T-1038|`shots/team-light-pair.png`|
|team-23|team|Notifications nav x|1027|1052|drift|T-1038|`shots/team-light-pair.png`|
|team-24|team|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/team-light-pair.png`|
|team-25|team|Launch nav y|387|355|drift|T-1038|`shots/team-light-pair.png`|
|team-26|team|Plant Intelligence nav y|335|407|drift|T-1038|`shots/team-light-pair.png`|
|team-27|team|Documents nav y|491|459|drift|T-1038|`shots/team-light-pair.png`|
|team-28|team|Guide nav padding|1px 6px|0px|drift|T-1038|`shots/team-light-pair.png`|
|team-29|team|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/team-light-pair.png`|
|team-30|team|Page title width|163|1074|drift|T-1037|`shots/team-light-pair.png`|
|team-31|team|Page title weight|500|400|drift|T-1037|`shots/team-light-pair.png`|
|team-32|team|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/team-dark-pair.png`|
|team-33|team|Subtitle width|541|760|drift|T-1038|`shots/team-light-pair.png`|
|team-34|team|Subtitle height|22|44|drift|T-1038|`shots/team-light-pair.png`|
|team-35|team|Heading|Launch|Launch plan|drift|T-1041|`shots/team-light-pair.png`|
|team-36|team|Subtitle|One line|Phase prefix and expanded explanation where space permits|drift|T-1041|`shots/team-light-pair.png`|
|team-37|team|Launch team|No separate panel in this slot|Full-width intervening panel|drift|T-1041|`shots/team-light-pair.png`|
|team-38|team|Readiness panel y|218px|240px|drift|T-1041|`shots/team-light-pair.png`|
|team-39|team|Readiness panel height|382px|300px|drift|T-1041|`shots/team-light-pair.png`|
|team-40|team|Readiness graphics|Two circular tracks|Linear totals|drift|T-1041|`shots/team-light-pair.png`|
|team-41|team|Milestones|Left column only|Full-width section|drift|T-1041|`shots/team-light-pair.png`|
|team-42|team|Next up|Three inset task summaries|No strip, plan.milestones task lists supply state and title|wiring-only|T-1041|`shots/team-light-pair.png`|
|team-43|team|Milestone filters|All, Open, Done|Absent, `LaunchScreen` has plan.milestones and completion status|wiring-only|T-1041|`shots/team-light-pair.png`|
|intel-01|intel|Main nav x|345|322|drift|T-1038|`shots/intel-light-pair.png`|
|intel-02|intel|Main nav width|490|587|drift|T-1038|`shots/intel-light-pair.png`|
|intel-03|intel|Main nav gap|2px|normal|drift|T-1038|`shots/intel-light-pair.png`|
|intel-04|intel|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/intel-light-pair.png`|
|intel-05|intel|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/intel-light-pair.png`|
|intel-06|intel|Middle rail y|325|345|drift|T-1038|`shots/intel-light-pair.png`|
|intel-07|intel|Middle rail height|222|170|drift|T-1038|`shots/intel-light-pair.png`|
|intel-08|intel|Utility group x|969|1019|drift|T-1038|`shots/intel-light-pair.png`|
|intel-09|intel|Utility group width|228|178|drift|T-1038|`shots/intel-light-pair.png`|
|intel-10|intel|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/intel-light-pair.png`|
|intel-11|intel|Overview nav x|353|330|drift|T-1038|`shots/intel-light-pair.png`|
|intel-12|intel|Overview nav line height|21.75px|18px|drift|T-1038|`shots/intel-light-pair.png`|
|intel-13|intel|People nav x|445|422|drift|T-1038|`shots/intel-light-pair.png`|
|intel-14|intel|People nav line height|21.75px|18px|drift|T-1038|`shots/intel-light-pair.png`|
|intel-15|intel|Meetings nav x|520|497|drift|T-1038|`shots/intel-light-pair.png`|
|intel-16|intel|Meetings nav line height|21.75px|18px|drift|T-1038|`shots/intel-light-pair.png`|
|intel-17|intel|Tasks nav x|611|685|drift|T-1038|`shots/intel-light-pair.png`|
|intel-18|intel|Tasks nav line height|21.75px|18px|drift|T-1038|`shots/intel-light-pair.png`|
|intel-19|intel|Ministries nav x|677|750|drift|T-1038|`shots/intel-light-pair.png`|
|intel-20|intel|Ministries nav line height|21.75px|18px|drift|T-1038|`shots/intel-light-pair.png`|
|intel-21|intel|Wiki nav x|772|845|drift|T-1038|`shots/intel-light-pair.png`|
|intel-22|intel|Wiki nav line height|21.75px|18px|drift|T-1038|`shots/intel-light-pair.png`|
|intel-23|intel|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/intel-light-pair.png`|
|intel-24|intel|Launch nav y|387|355|drift|T-1038|`shots/intel-light-pair.png`|
|intel-25|intel|Plant Intelligence nav y|335|407|drift|T-1038|`shots/intel-light-pair.png`|
|intel-26|intel|Documents nav y|491|459|drift|T-1038|`shots/intel-light-pair.png`|
|intel-27|intel|Guide nav padding|1px 6px|0px|drift|T-1038|`shots/intel-light-pair.png`|
|intel-28|intel|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/intel-light-pair.png`|
|intel-29|intel|Page title width|653|1293|drift|T-1037|`shots/intel-light-pair.png`|
|intel-30|intel|Page title weight|500|400|drift|T-1037|`shots/intel-light-pair.png`|
|intel-31|intel|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/intel-dark-pair.png`|
|intel-32|intel|Subtitle width|653|760|drift|T-1038|`shots/intel-light-pair.png`|
|failure-01|failure|Main nav x|345|322|drift|T-1038|`shots/failure-light-pair.png`|
|failure-02|failure|Main nav width|490|587|drift|T-1038|`shots/failure-light-pair.png`|
|failure-03|failure|Main nav gap|2px|normal|drift|T-1038|`shots/failure-light-pair.png`|
|failure-04|failure|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/failure-light-pair.png`|
|failure-05|failure|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/failure-light-pair.png`|
|failure-06|failure|Middle rail y|325|345|drift|T-1038|`shots/failure-light-pair.png`|
|failure-07|failure|Middle rail height|222|170|drift|T-1038|`shots/failure-light-pair.png`|
|failure-08|failure|Utility group x|969|1019|drift|T-1038|`shots/failure-light-pair.png`|
|failure-09|failure|Utility group width|228|178|drift|T-1038|`shots/failure-light-pair.png`|
|failure-10|failure|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/failure-light-pair.png`|
|failure-11|failure|Overview nav x|353|330|drift|T-1038|`shots/failure-light-pair.png`|
|failure-12|failure|Overview nav line height|21.75px|18px|drift|T-1038|`shots/failure-light-pair.png`|
|failure-13|failure|People nav x|445|422|drift|T-1038|`shots/failure-light-pair.png`|
|failure-14|failure|People nav line height|21.75px|18px|drift|T-1038|`shots/failure-light-pair.png`|
|failure-15|failure|Meetings nav x|520|497|drift|T-1038|`shots/failure-light-pair.png`|
|failure-16|failure|Meetings nav line height|21.75px|18px|drift|T-1038|`shots/failure-light-pair.png`|
|failure-17|failure|Tasks nav x|611|685|drift|T-1038|`shots/failure-light-pair.png`|
|failure-18|failure|Tasks nav line height|21.75px|18px|drift|T-1038|`shots/failure-light-pair.png`|
|failure-19|failure|Ministries nav x|677|750|drift|T-1038|`shots/failure-light-pair.png`|
|failure-20|failure|Ministries nav line height|21.75px|18px|drift|T-1038|`shots/failure-light-pair.png`|
|failure-21|failure|Wiki nav x|772|845|drift|T-1038|`shots/failure-light-pair.png`|
|failure-22|failure|Wiki nav line height|21.75px|18px|drift|T-1038|`shots/failure-light-pair.png`|
|failure-23|failure|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/failure-light-pair.png`|
|failure-24|failure|Launch nav y|387|355|drift|T-1038|`shots/failure-light-pair.png`|
|failure-25|failure|Plant Intelligence nav y|335|407|drift|T-1038|`shots/failure-light-pair.png`|
|failure-26|failure|Documents nav y|491|459|drift|T-1038|`shots/failure-light-pair.png`|
|failure-27|failure|Guide nav padding|1px 6px|0px|drift|T-1038|`shots/failure-light-pair.png`|
|failure-28|failure|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/failure-light-pair.png`|
|failure-29|failure|Page title width|653|1293|drift|T-1037|`shots/failure-light-pair.png`|
|failure-30|failure|Page title weight|500|400|drift|T-1037|`shots/failure-light-pair.png`|
|failure-31|failure|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/failure-dark-pair.png`|
|failure-32|failure|Subtitle width|653|760|drift|T-1038|`shots/failure-light-pair.png`|
|later-01|later|Main nav x|345|322|drift|T-1038|`shots/later-light-pair.png`|
|later-02|later|Main nav width|490|587|drift|T-1038|`shots/later-light-pair.png`|
|later-03|later|Main nav gap|2px|normal|drift|T-1038|`shots/later-light-pair.png`|
|later-04|later|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/later-light-pair.png`|
|later-05|later|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/later-light-pair.png`|
|later-06|later|Middle rail y|325|345|drift|T-1038|`shots/later-light-pair.png`|
|later-07|later|Middle rail height|222|170|drift|T-1038|`shots/later-light-pair.png`|
|later-08|later|Utility group x|969|1019|drift|T-1038|`shots/later-light-pair.png`|
|later-09|later|Utility group width|228|178|drift|T-1038|`shots/later-light-pair.png`|
|later-10|later|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/later-light-pair.png`|
|later-11|later|Overview nav x|353|330|drift|T-1038|`shots/later-light-pair.png`|
|later-12|later|Overview nav line height|21.75px|18px|drift|T-1038|`shots/later-light-pair.png`|
|later-13|later|People nav x|445|422|drift|T-1038|`shots/later-light-pair.png`|
|later-14|later|People nav line height|21.75px|18px|drift|T-1038|`shots/later-light-pair.png`|
|later-15|later|Meetings nav x|520|497|drift|T-1038|`shots/later-light-pair.png`|
|later-16|later|Meetings nav line height|21.75px|18px|drift|T-1038|`shots/later-light-pair.png`|
|later-17|later|Tasks nav x|611|685|drift|T-1038|`shots/later-light-pair.png`|
|later-18|later|Tasks nav line height|21.75px|18px|drift|T-1038|`shots/later-light-pair.png`|
|later-19|later|Ministries nav x|677|750|drift|T-1038|`shots/later-light-pair.png`|
|later-20|later|Ministries nav line height|21.75px|18px|drift|T-1038|`shots/later-light-pair.png`|
|later-21|later|Wiki nav x|772|845|drift|T-1038|`shots/later-light-pair.png`|
|later-22|later|Wiki nav line height|21.75px|18px|drift|T-1038|`shots/later-light-pair.png`|
|later-23|later|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/later-light-pair.png`|
|later-24|later|Launch nav y|387|355|drift|T-1038|`shots/later-light-pair.png`|
|later-25|later|Plant Intelligence nav y|335|407|drift|T-1038|`shots/later-light-pair.png`|
|later-26|later|Documents nav y|491|459|drift|T-1038|`shots/later-light-pair.png`|
|later-27|later|Guide nav padding|1px 6px|0px|drift|T-1038|`shots/later-light-pair.png`|
|later-28|later|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/later-light-pair.png`|
|later-29|later|Page title width|653|1293|drift|T-1037|`shots/later-light-pair.png`|
|later-30|later|Page title weight|500|400|drift|T-1037|`shots/later-light-pair.png`|
|later-31|later|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/later-dark-pair.png`|
|later-32|later|Subtitle width|653|760|drift|T-1038|`shots/later-light-pair.png`|
|answer-01|answer|Main nav x|345|322|drift|T-1038|`shots/answer-light-pair.png`|
|answer-02|answer|Main nav width|490|587|drift|T-1038|`shots/answer-light-pair.png`|
|answer-03|answer|Main nav gap|2px|normal|drift|T-1038|`shots/answer-light-pair.png`|
|answer-04|answer|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/answer-light-pair.png`|
|answer-05|answer|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/answer-light-pair.png`|
|answer-06|answer|Middle rail y|325|345|drift|T-1038|`shots/answer-light-pair.png`|
|answer-07|answer|Middle rail height|222|170|drift|T-1038|`shots/answer-light-pair.png`|
|answer-08|answer|Utility group x|969|1019|drift|T-1038|`shots/answer-light-pair.png`|
|answer-09|answer|Utility group width|228|178|drift|T-1038|`shots/answer-light-pair.png`|
|answer-10|answer|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/answer-light-pair.png`|
|answer-11|answer|Overview nav x|353|330|drift|T-1038|`shots/answer-light-pair.png`|
|answer-12|answer|Overview nav line height|21.75px|18px|drift|T-1038|`shots/answer-light-pair.png`|
|answer-13|answer|People nav x|445|422|drift|T-1038|`shots/answer-light-pair.png`|
|answer-14|answer|People nav line height|21.75px|18px|drift|T-1038|`shots/answer-light-pair.png`|
|answer-15|answer|Meetings nav x|520|497|drift|T-1038|`shots/answer-light-pair.png`|
|answer-16|answer|Meetings nav line height|21.75px|18px|drift|T-1038|`shots/answer-light-pair.png`|
|answer-17|answer|Tasks nav x|611|685|drift|T-1038|`shots/answer-light-pair.png`|
|answer-18|answer|Tasks nav line height|21.75px|18px|drift|T-1038|`shots/answer-light-pair.png`|
|answer-19|answer|Ministries nav x|677|750|drift|T-1038|`shots/answer-light-pair.png`|
|answer-20|answer|Ministries nav line height|21.75px|18px|drift|T-1038|`shots/answer-light-pair.png`|
|answer-21|answer|Wiki nav x|772|845|drift|T-1038|`shots/answer-light-pair.png`|
|answer-22|answer|Wiki nav line height|21.75px|18px|drift|T-1038|`shots/answer-light-pair.png`|
|answer-23|answer|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/answer-light-pair.png`|
|answer-24|answer|Launch nav y|387|355|drift|T-1038|`shots/answer-light-pair.png`|
|answer-25|answer|Plant Intelligence nav y|335|407|drift|T-1038|`shots/answer-light-pair.png`|
|answer-26|answer|Documents nav y|491|459|drift|T-1038|`shots/answer-light-pair.png`|
|answer-27|answer|Guide nav padding|1px 6px|0px|drift|T-1038|`shots/answer-light-pair.png`|
|answer-28|answer|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/answer-light-pair.png`|
|answer-29|answer|Page title width|690|1037|drift|T-1037|`shots/answer-light-pair.png`|
|answer-30|answer|Page title weight|500|400|drift|T-1037|`shots/answer-light-pair.png`|
|answer-31|answer|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/answer-dark-pair.png`|
|answer-32|answer|Subtitle width|690|760|drift|T-1038|`shots/answer-light-pair.png`|
|answer-33|answer|Dialog x|403|433|drift|T-1037|`shots/answer-light-pair.png`|
|answer-34|answer|Dialog y|153|180|drift|T-1037|`shots/answer-light-pair.png`|
|answer-35|answer|Dialog width|620|560|drift|T-1037|`shots/answer-light-pair.png`|
|answer-36|answer|Dialog height|595|541|drift|T-1037|`shots/answer-light-pair.png`|
|answer-37|answer|Dialog fill|`rgb(250, 251, 252)`|`rgb(255, 255, 255)`|drift|T-1037|`shots/answer-light-pair.png`|
|answer-38|answer|Dialog dark fill|`rgb(22, 26, 31)`|`rgb(28, 32, 38)`|drift|T-1037|`shots/answer-dark-pair.png`|
|answer-39|answer|Scrim alpha|32%|28%|drift|T-1037|`shots/answer-light-pair.png`|
|answer-40|answer|Backdrop blur|3px|2px|drift|T-1037|`shots/answer-light-pair.png`|
|answer-41|answer|Yes x|433|461|drift|T-1041|`shots/answer-light-pair.png`|
|answer-42|answer|Yes y|310|299|drift|T-1041|`shots/answer-light-pair.png`|
|answer-43|answer|Not yet x|622|717|drift|T-1041|`shots/answer-light-pair.png`|
|answer-44|answer|Not yet y|310|299|drift|T-1041|`shots/answer-light-pair.png`|
|answer-45|answer|Save answer x|879|841|drift|T-1041|`shots/answer-light-pair.png`|
|answer-46|answer|Save answer y|689|650|drift|T-1041|`shots/answer-light-pair.png`|
|answer-47|answer|Cancel x|800|746|drift|T-1041|`shots/answer-light-pair.png`|
|answer-48|answer|Cancel y|689|650|drift|T-1041|`shots/answer-light-pair.png`|
|answer-49|answer|Detail y|406|384|drift|T-1041|`shots/answer-light-pair.png`|
|answer-50|answer|Detail width|246|218|drift|T-1041|`shots/answer-light-pair.png`|
|answer-51|answer|Detail height|22|44|drift|T-1041|`shots/answer-light-pair.png`|
|answer-52|answer|Detail padding|1px 2px|0px|drift|T-1041|`shots/answer-light-pair.png`|
|answer-53|answer|Reference y|487|468|drift|T-1041|`shots/answer-light-pair.png`|
|answer-54|answer|Reference width|504|476|drift|T-1041|`shots/answer-light-pair.png`|
|answer-55|answer|Reference height|22|44|drift|T-1041|`shots/answer-light-pair.png`|
|answer-56|answer|Reference padding|1px 2px|0px|drift|T-1041|`shots/answer-light-pair.png`|
|answer-57|answer|Distance between choice centers|189px|256px|drift|T-1041|`shots/answer-light-pair.png`|
|answer-58|answer|Eyebrow|Prayer|No category eyebrow|drift|T-1041|`shots/answer-light-pair.png`|
|answer-59|answer|Choice icons|Check, cross, question|Text-only choices|drift|T-1041|`shots/answer-light-pair.png`|
|answer-60|answer|Third answer|Not sure|`signalValue` permits yes and not_yet only|not built yet|Deferred|`shots/answer-light-pair.png`|
|answer-61|answer|Date icon|Calendar icon on left|Native calendar at right|drift|T-1041|`shots/answer-light-pair.png`|
|answer-62|answer|Reference|Paperclip leading icon|Plain field|drift|T-1041|`shots/answer-light-pair.png`|
|answer-63|answer|History|Uppercase caption|Title case|drift|T-1041|`shots/answer-light-pair.png`|
|answer-64|answer|Footer note|Dated personal statement|Explanation in body|drift|T-1041|`shots/answer-light-pair.png`|
|answer-65|answer|Choice width Yes|181px|248px|drift|T-1041|`shots/answer-light-pair.png`|
|answer-66|answer|Choice width Not yet|181px|248px|drift|T-1041|`shots/answer-light-pair.png`|
|answer-67|answer|Choice padding|12px|0px|drift|T-1041|`shots/answer-light-pair.png`|
|answer-68|answer|Answer caption|All caps|Sentence case|drift|T-1041|`shots/answer-light-pair.png`|
|answer-69|answer|Description|Short category-free line|Prayer prefix before explanation|drift|T-1041|`shots/answer-light-pair.png`|
|answer-70|answer|Date format|Month name|Numeric date|drift|T-1041|`shots/answer-light-pair.png`|
|answer-71|answer|Detail label|Parenthesized optional|Dot before Optional|drift|T-1041|`shots/answer-light-pair.png`|
|answer-72|answer|Reference label|Parenthesized optional|Dot before Optional|drift|T-1041|`shots/answer-light-pair.png`|
|answer-73|answer|Cancel width|69px|85px|drift|T-1041|`shots/answer-light-pair.png`|
|answer-74|answer|Cancel fill|Blends into footer|Gray tile|drift|T-1041|`shots/answer-light-pair.png`|
|answer-75|answer|Top-right Close position|959, 179|931, 206|drift|T-1041|`shots/answer-light-pair.png`|
|answer-76|answer|Close padding|1px 6px|0px|drift|T-1041|`shots/answer-light-pair.png`|
|answer-77|answer|Footer divider|Top rule|No rule|drift|T-1041|`shots/answer-light-pair.png`|
|answer-78|answer|Cancel horizontal padding|10px|18px|drift|T-1041|`shots/answer-light-pair.png`|
|answer-79|answer|Dialog title size|24px|22px|drift|T-1041|`shots/answer-light-pair.png`|
|answer-80|answer|Dialog title line height|34.8px|26.4px|drift|T-1041|`shots/answer-light-pair.png`|
|update-01|update|Main nav x|345|322|drift|T-1038|`shots/update-light-pair.png`|
|update-02|update|Main nav width|490|587|drift|T-1038|`shots/update-light-pair.png`|
|update-03|update|Main nav gap|2px|normal|drift|T-1038|`shots/update-light-pair.png`|
|update-04|update|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/update-light-pair.png`|
|update-05|update|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/update-light-pair.png`|
|update-06|update|Middle rail y|325|345|drift|T-1038|`shots/update-light-pair.png`|
|update-07|update|Middle rail height|222|170|drift|T-1038|`shots/update-light-pair.png`|
|update-08|update|Utility group x|969|1019|drift|T-1038|`shots/update-light-pair.png`|
|update-09|update|Utility group width|228|178|drift|T-1038|`shots/update-light-pair.png`|
|update-10|update|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/update-light-pair.png`|
|update-11|update|Overview nav x|353|330|drift|T-1038|`shots/update-light-pair.png`|
|update-12|update|Overview nav line height|21.75px|18px|drift|T-1038|`shots/update-light-pair.png`|
|update-13|update|People nav x|445|422|drift|T-1038|`shots/update-light-pair.png`|
|update-14|update|People nav line height|21.75px|18px|drift|T-1038|`shots/update-light-pair.png`|
|update-15|update|Meetings nav x|520|497|drift|T-1038|`shots/update-light-pair.png`|
|update-16|update|Meetings nav line height|21.75px|18px|drift|T-1038|`shots/update-light-pair.png`|
|update-17|update|Tasks nav x|611|685|drift|T-1038|`shots/update-light-pair.png`|
|update-18|update|Tasks nav line height|21.75px|18px|drift|T-1038|`shots/update-light-pair.png`|
|update-19|update|Ministries nav x|677|750|drift|T-1038|`shots/update-light-pair.png`|
|update-20|update|Ministries nav line height|21.75px|18px|drift|T-1038|`shots/update-light-pair.png`|
|update-21|update|Wiki nav x|772|845|drift|T-1038|`shots/update-light-pair.png`|
|update-22|update|Wiki nav line height|21.75px|18px|drift|T-1038|`shots/update-light-pair.png`|
|update-23|update|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/update-light-pair.png`|
|update-24|update|Launch nav y|387|355|drift|T-1038|`shots/update-light-pair.png`|
|update-25|update|Plant Intelligence nav y|335|407|drift|T-1038|`shots/update-light-pair.png`|
|update-26|update|Documents nav y|491|459|drift|T-1038|`shots/update-light-pair.png`|
|update-27|update|Guide nav padding|1px 6px|0px|drift|T-1038|`shots/update-light-pair.png`|
|update-28|update|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/update-light-pair.png`|
|update-29|update|Page title width|690|1037|drift|T-1037|`shots/update-light-pair.png`|
|update-30|update|Page title weight|500|400|drift|T-1037|`shots/update-light-pair.png`|
|update-31|update|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/update-dark-pair.png`|
|update-32|update|Subtitle width|690|760|drift|T-1038|`shots/update-light-pair.png`|
|update-33|update|Dialog x|403|433|drift|T-1037|`shots/update-light-pair.png`|
|update-34|update|Dialog y|153|148|drift|T-1037|`shots/update-light-pair.png`|
|update-35|update|Dialog width|620|560|drift|T-1037|`shots/update-light-pair.png`|
|update-36|update|Dialog height|595|605|drift|T-1037|`shots/update-light-pair.png`|
|update-37|update|Dialog fill|`rgb(250, 251, 252)`|`rgb(255, 255, 255)`|drift|T-1037|`shots/update-light-pair.png`|
|update-38|update|Dialog dark fill|`rgb(22, 26, 31)`|`rgb(28, 32, 38)`|drift|T-1037|`shots/update-dark-pair.png`|
|update-39|update|Scrim alpha|32%|28%|drift|T-1037|`shots/update-light-pair.png`|
|update-40|update|Backdrop blur|3px|2px|drift|T-1037|`shots/update-light-pair.png`|
|update-41|update|Yes x|433|461|drift|T-1041|`shots/update-light-pair.png`|
|update-42|update|Yes y|310|267|drift|T-1041|`shots/update-light-pair.png`|
|update-43|update|Not yet x|622|717|drift|T-1041|`shots/update-light-pair.png`|
|update-44|update|Not yet y|310|267|drift|T-1041|`shots/update-light-pair.png`|
|update-45|update|Save answer x|879|841|drift|T-1041|`shots/update-light-pair.png`|
|update-46|update|Save answer y|689|682|drift|T-1041|`shots/update-light-pair.png`|
|update-47|update|Cancel x|800|746|drift|T-1041|`shots/update-light-pair.png`|
|update-48|update|Cancel y|689|682|drift|T-1041|`shots/update-light-pair.png`|
|update-49|update|Detail y|406|378|drift|T-1041|`shots/update-light-pair.png`|
|update-50|update|Detail width|246|218|drift|T-1041|`shots/update-light-pair.png`|
|update-51|update|Detail height|22|44|drift|T-1041|`shots/update-light-pair.png`|
|update-52|update|Detail padding|1px 2px|0px|drift|T-1041|`shots/update-light-pair.png`|
|update-53|update|Reference y|487|462|drift|T-1041|`shots/update-light-pair.png`|
|update-54|update|Reference width|504|476|drift|T-1041|`shots/update-light-pair.png`|
|update-55|update|Reference height|22|44|drift|T-1041|`shots/update-light-pair.png`|
|update-56|update|Reference padding|1px 2px|0px|drift|T-1041|`shots/update-light-pair.png`|
|update-57|update|Distance between choice centers|189px|256px|drift|T-1041|`shots/update-light-pair.png`|
|update-58|update|Eyebrow|Prayer|No category eyebrow|drift|T-1041|`shots/update-light-pair.png`|
|update-59|update|Choice icons|Check, cross, question|Text-only choices|drift|T-1041|`shots/update-light-pair.png`|
|update-60|update|Third answer|Not sure|`signalValue` permits yes and not_yet only|not built yet|Deferred|`shots/update-light-pair.png`|
|update-61|update|Date icon|Calendar icon on left|Native calendar at right|drift|T-1041|`shots/update-light-pair.png`|
|update-62|update|Reference|Paperclip leading icon|Plain field|drift|T-1041|`shots/update-light-pair.png`|
|update-63|update|History|Uppercase caption|Title case|drift|T-1041|`shots/update-light-pair.png`|
|update-64|update|Footer note|Dated personal statement|Explanation in body|drift|T-1041|`shots/update-light-pair.png`|
|update-65|update|Retraction|Absent in footer|Retract answer at left|drift|T-1041|`shots/update-light-pair.png`|
|update-66|update|Choice width Yes|181px|248px|drift|T-1041|`shots/update-light-pair.png`|
|update-67|update|Choice width Not yet|181px|248px|drift|T-1041|`shots/update-light-pair.png`|
|update-68|update|Choice padding|12px|0px|drift|T-1041|`shots/update-light-pair.png`|
|update-69|update|Answer caption|All caps|Sentence case|drift|T-1041|`shots/update-light-pair.png`|
|update-70|update|Description|Short category-free line|Prayer prefix before explanation|drift|T-1041|`shots/update-light-pair.png`|
|update-71|update|Date format|Month name|Numeric date|drift|T-1041|`shots/update-light-pair.png`|
|update-72|update|Detail label|Parenthesized optional|Dot before Optional|drift|T-1041|`shots/update-light-pair.png`|
|update-73|update|Reference label|Parenthesized optional|Dot before Optional|drift|T-1041|`shots/update-light-pair.png`|
|update-74|update|Cancel width|69px|85px|drift|T-1041|`shots/update-light-pair.png`|
|update-75|update|Cancel fill|Blends into footer|Gray tile|drift|T-1041|`shots/update-light-pair.png`|
|update-76|update|Correction guidance|None below choices|Current answer explanation|drift|T-1041|`shots/update-light-pair.png`|
|update-77|update|History marker|Green|Ink|drift|T-1041|`shots/update-light-pair.png`|
|update-78|update|Top-right Close position|959, 179|931, 174|drift|T-1041|`shots/update-light-pair.png`|
|update-79|update|Close padding|1px 6px|0px|drift|T-1041|`shots/update-light-pair.png`|
|update-80|update|Footer divider|Top rule|No rule|drift|T-1041|`shots/update-light-pair.png`|
|update-81|update|Cancel horizontal padding|10px|18px|drift|T-1041|`shots/update-light-pair.png`|
|update-82|update|Dialog title size|24px|22px|drift|T-1041|`shots/update-light-pair.png`|
|update-83|update|Dialog title line height|34.8px|26.4px|drift|T-1041|`shots/update-light-pair.png`|
|`signalHistory`-01|`signalHistory`|Main nav x|345|322|drift|T-1038|`shots/signalHistory-light-pair.png`|
|`signalHistory`-02|`signalHistory`|Main nav width|490|587|drift|T-1038|`shots/signalHistory-light-pair.png`|
|`signalHistory`-03|`signalHistory`|Main nav gap|2px|normal|drift|T-1038|`shots/signalHistory-light-pair.png`|
|`signalHistory`-04|`signalHistory`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/signalHistory-light-pair.png`|
|`signalHistory`-05|`signalHistory`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/signalHistory-light-pair.png`|
|`signalHistory`-06|`signalHistory`|Middle rail y|325|345|drift|T-1038|`shots/signalHistory-light-pair.png`|
|`signalHistory`-07|`signalHistory`|Middle rail height|222|170|drift|T-1038|`shots/signalHistory-light-pair.png`|
|`signalHistory`-08|`signalHistory`|Utility group x|969|1019|drift|T-1038|`shots/signalHistory-light-pair.png`|
|`signalHistory`-09|`signalHistory`|Utility group width|228|178|drift|T-1038|`shots/signalHistory-light-pair.png`|
|`signalHistory`-10|`signalHistory`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/signalHistory-light-pair.png`|
|`signalHistory`-11|`signalHistory`|Overview nav x|353|330|drift|T-1038|`shots/signalHistory-light-pair.png`|
|`signalHistory`-12|`signalHistory`|Overview nav line height|21.75px|18px|drift|T-1038|`shots/signalHistory-light-pair.png`|
|`signalHistory`-13|`signalHistory`|People nav x|445|422|drift|T-1038|`shots/signalHistory-light-pair.png`|
|`signalHistory`-14|`signalHistory`|People nav line height|21.75px|18px|drift|T-1038|`shots/signalHistory-light-pair.png`|
|`signalHistory`-15|`signalHistory`|Meetings nav x|520|497|drift|T-1038|`shots/signalHistory-light-pair.png`|
|`signalHistory`-16|`signalHistory`|Meetings nav line height|21.75px|18px|drift|T-1038|`shots/signalHistory-light-pair.png`|
|`signalHistory`-17|`signalHistory`|Tasks nav x|611|685|drift|T-1038|`shots/signalHistory-light-pair.png`|
|`signalHistory`-18|`signalHistory`|Tasks nav line height|21.75px|18px|drift|T-1038|`shots/signalHistory-light-pair.png`|
|`signalHistory`-19|`signalHistory`|Ministries nav x|677|750|drift|T-1038|`shots/signalHistory-light-pair.png`|
|`signalHistory`-20|`signalHistory`|Ministries nav line height|21.75px|18px|drift|T-1038|`shots/signalHistory-light-pair.png`|
|`signalHistory`-21|`signalHistory`|Wiki nav x|772|845|drift|T-1038|`shots/signalHistory-light-pair.png`|
|`signalHistory`-22|`signalHistory`|Wiki nav line height|21.75px|18px|drift|T-1038|`shots/signalHistory-light-pair.png`|
|`signalHistory`-23|`signalHistory`|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/signalHistory-light-pair.png`|
|`signalHistory`-24|`signalHistory`|Launch nav y|387|355|drift|T-1038|`shots/signalHistory-light-pair.png`|
|`signalHistory`-25|`signalHistory`|Plant Intelligence nav y|335|407|drift|T-1038|`shots/signalHistory-light-pair.png`|
|`signalHistory`-26|`signalHistory`|Documents nav y|491|459|drift|T-1038|`shots/signalHistory-light-pair.png`|
|`signalHistory`-27|`signalHistory`|Guide nav padding|1px 6px|0px|drift|T-1038|`shots/signalHistory-light-pair.png`|
|`signalHistory`-28|`signalHistory`|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/signalHistory-light-pair.png`|
|`signalHistory`-29|`signalHistory`|Page title width|690|1037|drift|T-1037|`shots/signalHistory-light-pair.png`|
|`signalHistory`-30|`signalHistory`|Page title weight|500|400|drift|T-1037|`shots/signalHistory-light-pair.png`|
|`signalHistory`-31|`signalHistory`|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/signalHistory-dark-pair.png`|
|`signalHistory`-32|`signalHistory`|Subtitle width|690|760|drift|T-1038|`shots/signalHistory-light-pair.png`|
|`signalHistory`-33|`signalHistory`|Dialog x|403|433|drift|T-1037|`shots/signalHistory-light-pair.png`|
|`signalHistory`-34|`signalHistory`|Dialog y|153|132|drift|T-1037|`shots/signalHistory-light-pair.png`|
|`signalHistory`-35|`signalHistory`|Dialog width|620|560|drift|T-1037|`shots/signalHistory-light-pair.png`|
|`signalHistory`-36|`signalHistory`|Dialog height|595|636|drift|T-1037|`shots/signalHistory-light-pair.png`|
|`signalHistory`-37|`signalHistory`|Dialog fill|`rgb(250, 251, 252)`|`rgb(255, 255, 255)`|drift|T-1037|`shots/signalHistory-light-pair.png`|
|`signalHistory`-38|`signalHistory`|Dialog dark fill|`rgb(22, 26, 31)`|`rgb(28, 32, 38)`|drift|T-1037|`shots/signalHistory-dark-pair.png`|
|`signalHistory`-39|`signalHistory`|Scrim alpha|32%|28%|drift|T-1037|`shots/signalHistory-light-pair.png`|
|`signalHistory`-40|`signalHistory`|Backdrop blur|3px|2px|drift|T-1037|`shots/signalHistory-light-pair.png`|
|`signalHistory`-41|`signalHistory`|Yes x|433|461|drift|T-1041|`shots/signalHistory-light-pair.png`|
|`signalHistory`-42|`signalHistory`|Yes y|310|251|drift|T-1041|`shots/signalHistory-light-pair.png`|
|`signalHistory`-43|`signalHistory`|Not yet x|622|717|drift|T-1041|`shots/signalHistory-light-pair.png`|
|`signalHistory`-44|`signalHistory`|Not yet y|310|251|drift|T-1041|`shots/signalHistory-light-pair.png`|
|`signalHistory`-45|`signalHistory`|Save answer x|879|841|drift|T-1041|`shots/signalHistory-light-pair.png`|
|`signalHistory`-46|`signalHistory`|Save answer y|689|698|drift|T-1041|`shots/signalHistory-light-pair.png`|
|`signalHistory`-47|`signalHistory`|Cancel x|800|746|drift|T-1041|`shots/signalHistory-light-pair.png`|
|`signalHistory`-48|`signalHistory`|Cancel y|689|698|drift|T-1041|`shots/signalHistory-light-pair.png`|
|`signalHistory`-49|`signalHistory`|Detail y|406|336|drift|T-1041|`shots/signalHistory-light-pair.png`|
|`signalHistory`-50|`signalHistory`|Detail width|246|218|drift|T-1041|`shots/signalHistory-light-pair.png`|
|`signalHistory`-51|`signalHistory`|Detail height|22|44|drift|T-1041|`shots/signalHistory-light-pair.png`|
|`signalHistory`-52|`signalHistory`|Detail padding|1px 2px|0px|drift|T-1041|`shots/signalHistory-light-pair.png`|
|`signalHistory`-53|`signalHistory`|Reference y|487|421|drift|T-1041|`shots/signalHistory-light-pair.png`|
|`signalHistory`-54|`signalHistory`|Reference width|504|476|drift|T-1041|`shots/signalHistory-light-pair.png`|
|`signalHistory`-55|`signalHistory`|Reference height|22|44|drift|T-1041|`shots/signalHistory-light-pair.png`|
|`signalHistory`-56|`signalHistory`|Reference padding|1px 2px|0px|drift|T-1041|`shots/signalHistory-light-pair.png`|
|`signalHistory`-57|`signalHistory`|Distance between choice centers|189px|256px|drift|T-1041|`shots/signalHistory-light-pair.png`|
|`signalHistory`-58|`signalHistory`|Eyebrow|Prayer|No category eyebrow|drift|T-1041|`shots/signalHistory-light-pair.png`|
|`signalHistory`-59|`signalHistory`|Choice icons|Check, cross, question|Text-only choices|drift|T-1041|`shots/signalHistory-light-pair.png`|
|`signalHistory`-60|`signalHistory`|Third answer|Not sure|`signalValue` permits yes and not_yet only|not built yet|Deferred|`shots/signalHistory-light-pair.png`|
|`signalHistory`-61|`signalHistory`|Date icon|Calendar icon on left|Native calendar at right|drift|T-1041|`shots/signalHistory-light-pair.png`|
|`signalHistory`-62|`signalHistory`|Reference|Paperclip leading icon|Plain field|drift|T-1041|`shots/signalHistory-light-pair.png`|
|`signalHistory`-63|`signalHistory`|History|Uppercase caption|Title case|drift|T-1041|`shots/signalHistory-light-pair.png`|
|`signalHistory`-64|`signalHistory`|Footer note|Dated personal statement|Explanation in body|drift|T-1041|`shots/signalHistory-light-pair.png`|
|`signalHistory`-65|`signalHistory`|Choice width Yes|181px|248px|drift|T-1041|`shots/signalHistory-light-pair.png`|
|`signalHistory`-66|`signalHistory`|Choice width Not yet|181px|248px|drift|T-1041|`shots/signalHistory-light-pair.png`|
|`signalHistory`-67|`signalHistory`|Choice padding|12px|0px|drift|T-1041|`shots/signalHistory-light-pair.png`|
|`signalHistory`-68|`signalHistory`|Answer caption|All caps|Sentence case|drift|T-1041|`shots/signalHistory-light-pair.png`|
|`signalHistory`-69|`signalHistory`|Description|Short category-free line|Prayer prefix before explanation|drift|T-1041|`shots/signalHistory-light-pair.png`|
|`signalHistory`-70|`signalHistory`|Date format|Month name|Numeric date|drift|T-1041|`shots/signalHistory-light-pair.png`|
|`signalHistory`-71|`signalHistory`|Detail label|Parenthesized optional|Dot before Optional|drift|T-1041|`shots/signalHistory-light-pair.png`|
|`signalHistory`-72|`signalHistory`|Reference label|Parenthesized optional|Dot before Optional|drift|T-1041|`shots/signalHistory-light-pair.png`|
|`signalHistory`-73|`signalHistory`|Cancel width|69px|85px|drift|T-1041|`shots/signalHistory-light-pair.png`|
|`signalHistory`-74|`signalHistory`|Cancel fill|Blends into footer|Gray tile|drift|T-1041|`shots/signalHistory-light-pair.png`|
|`signalHistory`-75|`signalHistory`|Current marker|Green|Ink|drift|T-1041|`shots/signalHistory-light-pair.png`|
|`signalHistory`-76|`signalHistory`|Past marker|No earlier entry in sample|Hollow marker for replaced record|drift|T-1041|`shots/signalHistory-light-pair.png`|
|`signalHistory`-77|`signalHistory`|Top-right Close position|959, 179|931, 158|drift|T-1041|`shots/signalHistory-light-pair.png`|
|`signalHistory`-78|`signalHistory`|Close padding|1px 6px|0px|drift|T-1041|`shots/signalHistory-light-pair.png`|
|`signalHistory`-79|`signalHistory`|Footer divider|Top rule|No rule|drift|T-1041|`shots/signalHistory-light-pair.png`|
|`signalHistory`-80|`signalHistory`|Cancel horizontal padding|10px|18px|drift|T-1041|`shots/signalHistory-light-pair.png`|
|`signalHistory`-81|`signalHistory`|Dialog title size|24px|22px|drift|T-1041|`shots/signalHistory-light-pair.png`|
|`signalHistory`-82|`signalHistory`|Dialog title line height|34.8px|26.4px|drift|T-1041|`shots/signalHistory-light-pair.png`|
|`answerEdit`-01|`answerEdit`|Main nav x|345|329|drift|T-1038|`shots/answerEdit-light-pair.png`|
|`answerEdit`-02|`answerEdit`|Main nav width|490|587|drift|T-1038|`shots/answerEdit-light-pair.png`|
|`answerEdit`-03|`answerEdit`|Main nav gap|2px|normal|drift|T-1038|`shots/answerEdit-light-pair.png`|
|`answerEdit`-04|`answerEdit`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/answerEdit-light-pair.png`|
|`answerEdit`-05|`answerEdit`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/answerEdit-light-pair.png`|
|`answerEdit`-06|`answerEdit`|Middle rail y|325|345|drift|T-1038|`shots/answerEdit-light-pair.png`|
|`answerEdit`-07|`answerEdit`|Middle rail height|222|170|drift|T-1038|`shots/answerEdit-light-pair.png`|
|`answerEdit`-08|`answerEdit`|Utility group x|969|1034|drift|T-1038|`shots/answerEdit-light-pair.png`|
|`answerEdit`-09|`answerEdit`|Utility group width|228|178|drift|T-1038|`shots/answerEdit-light-pair.png`|
|`answerEdit`-10|`answerEdit`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/answerEdit-light-pair.png`|
|`answerEdit`-11|`answerEdit`|Overview nav x|353|337|drift|T-1038|`shots/answerEdit-light-pair.png`|
|`answerEdit`-12|`answerEdit`|Overview nav line height|21.75px|18px|drift|T-1038|`shots/answerEdit-light-pair.png`|
|`answerEdit`-13|`answerEdit`|People nav x|445|429|drift|T-1038|`shots/answerEdit-light-pair.png`|
|`answerEdit`-14|`answerEdit`|People nav line height|21.75px|18px|drift|T-1038|`shots/answerEdit-light-pair.png`|
|`answerEdit`-15|`answerEdit`|Meetings nav x|520|504|drift|T-1038|`shots/answerEdit-light-pair.png`|
|`answerEdit`-16|`answerEdit`|Meetings nav line height|21.75px|18px|drift|T-1038|`shots/answerEdit-light-pair.png`|
|`answerEdit`-17|`answerEdit`|Tasks nav x|611|692|drift|T-1038|`shots/answerEdit-light-pair.png`|
|`answerEdit`-18|`answerEdit`|Tasks nav line height|21.75px|18px|drift|T-1038|`shots/answerEdit-light-pair.png`|
|`answerEdit`-19|`answerEdit`|Ministries nav x|677|758|drift|T-1038|`shots/answerEdit-light-pair.png`|
|`answerEdit`-20|`answerEdit`|Ministries nav line height|21.75px|18px|drift|T-1038|`shots/answerEdit-light-pair.png`|
|`answerEdit`-21|`answerEdit`|Wiki nav x|772|853|drift|T-1038|`shots/answerEdit-light-pair.png`|
|`answerEdit`-22|`answerEdit`|Wiki nav line height|21.75px|18px|drift|T-1038|`shots/answerEdit-light-pair.png`|
|`answerEdit`-23|`answerEdit`|Notifications nav x|1027|1042|drift|T-1038|`shots/answerEdit-light-pair.png`|
|`answerEdit`-24|`answerEdit`|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/answerEdit-light-pair.png`|
|`answerEdit`-25|`answerEdit`|Launch nav y|387|355|drift|T-1038|`shots/answerEdit-light-pair.png`|
|`answerEdit`-26|`answerEdit`|Plant Intelligence nav y|335|407|drift|T-1038|`shots/answerEdit-light-pair.png`|
|`answerEdit`-27|`answerEdit`|Documents nav y|491|459|drift|T-1038|`shots/answerEdit-light-pair.png`|
|`answerEdit`-28|`answerEdit`|Guide nav padding|1px 6px|0px|drift|T-1038|`shots/answerEdit-light-pair.png`|
|`answerEdit`-29|`answerEdit`|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/answerEdit-light-pair.png`|
|`answerEdit`-30|`answerEdit`|Page title width|690|1052|drift|T-1037|`shots/answerEdit-light-pair.png`|
|`answerEdit`-31|`answerEdit`|Page title weight|500|400|drift|T-1037|`shots/answerEdit-light-pair.png`|
|`answerEdit`-32|`answerEdit`|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/answerEdit-dark-pair.png`|
|`answerEdit`-33|`answerEdit`|Subtitle width|690|760|drift|T-1038|`shots/answerEdit-light-pair.png`|
|`answerEdit`-34|`answerEdit`|Dialog x|403|440|drift|T-1037|`shots/answerEdit-light-pair.png`|
|`answerEdit`-35|`answerEdit`|Dialog y|153|148|drift|T-1037|`shots/answerEdit-light-pair.png`|
|`answerEdit`-36|`answerEdit`|Dialog width|620|560|drift|T-1037|`shots/answerEdit-light-pair.png`|
|`answerEdit`-37|`answerEdit`|Dialog height|595|605|drift|T-1037|`shots/answerEdit-light-pair.png`|
|`answerEdit`-38|`answerEdit`|Dialog fill|`rgb(250, 251, 252)`|`rgb(255, 255, 255)`|drift|T-1037|`shots/answerEdit-light-pair.png`|
|`answerEdit`-39|`answerEdit`|Dialog dark fill|`rgb(22, 26, 31)`|`rgb(28, 32, 38)`|drift|T-1037|`shots/answerEdit-dark-pair.png`|
|`answerEdit`-40|`answerEdit`|Scrim alpha|32%|28%|drift|T-1037|`shots/answerEdit-light-pair.png`|
|`answerEdit`-41|`answerEdit`|Backdrop blur|3px|2px|drift|T-1037|`shots/answerEdit-light-pair.png`|
|`answerEdit`-42|`answerEdit`|Yes x|433|468|drift|T-1041|`shots/answerEdit-light-pair.png`|
|`answerEdit`-43|`answerEdit`|Yes y|310|267|drift|T-1041|`shots/answerEdit-light-pair.png`|
|`answerEdit`-44|`answerEdit`|Not yet x|622|724|drift|T-1041|`shots/answerEdit-light-pair.png`|
|`answerEdit`-45|`answerEdit`|Not yet y|310|267|drift|T-1041|`shots/answerEdit-light-pair.png`|
|`answerEdit`-46|`answerEdit`|Save answer x|879|848|drift|T-1041|`shots/answerEdit-light-pair.png`|
|`answerEdit`-47|`answerEdit`|Save answer y|689|682|drift|T-1041|`shots/answerEdit-light-pair.png`|
|`answerEdit`-48|`answerEdit`|Cancel x|800|753|drift|T-1041|`shots/answerEdit-light-pair.png`|
|`answerEdit`-49|`answerEdit`|Cancel y|689|682|drift|T-1041|`shots/answerEdit-light-pair.png`|
|`answerEdit`-50|`answerEdit`|Detail x|733|740|drift|T-1041|`shots/answerEdit-light-pair.png`|
|`answerEdit`-51|`answerEdit`|Detail y|406|378|drift|T-1041|`shots/answerEdit-light-pair.png`|
|`answerEdit`-52|`answerEdit`|Detail width|246|218|drift|T-1041|`shots/answerEdit-light-pair.png`|
|`answerEdit`-53|`answerEdit`|Detail height|22|44|drift|T-1041|`shots/answerEdit-light-pair.png`|
|`answerEdit`-54|`answerEdit`|Detail padding|1px 2px|0px|drift|T-1041|`shots/answerEdit-light-pair.png`|
|`answerEdit`-55|`answerEdit`|Reference x|475|482|drift|T-1041|`shots/answerEdit-light-pair.png`|
|`answerEdit`-56|`answerEdit`|Reference y|487|462|drift|T-1041|`shots/answerEdit-light-pair.png`|
|`answerEdit`-57|`answerEdit`|Reference width|504|476|drift|T-1041|`shots/answerEdit-light-pair.png`|
|`answerEdit`-58|`answerEdit`|Reference height|22|44|drift|T-1041|`shots/answerEdit-light-pair.png`|
|`answerEdit`-59|`answerEdit`|Reference padding|1px 2px|0px|drift|T-1041|`shots/answerEdit-light-pair.png`|
|`answerEdit`-60|`answerEdit`|Distance between choice centers|189px|256px|drift|T-1041|`shots/answerEdit-light-pair.png`|
|`answerEdit`-61|`answerEdit`|Eyebrow|Prayer|No category eyebrow|drift|T-1041|`shots/answerEdit-light-pair.png`|
|`answerEdit`-62|`answerEdit`|Choice icons|Check, cross, question|Text-only choices|drift|T-1041|`shots/answerEdit-light-pair.png`|
|`answerEdit`-63|`answerEdit`|Third answer|Not sure|`signalValue` permits yes and not_yet only|not built yet|Deferred|`shots/answerEdit-light-pair.png`|
|`answerEdit`-64|`answerEdit`|Date icon|Calendar icon on left|Native calendar at right|drift|T-1041|`shots/answerEdit-light-pair.png`|
|`answerEdit`-65|`answerEdit`|Reference|Paperclip leading icon|Plain field|drift|T-1041|`shots/answerEdit-light-pair.png`|
|`answerEdit`-66|`answerEdit`|History|Uppercase caption|Title case|drift|T-1041|`shots/answerEdit-light-pair.png`|
|`answerEdit`-67|`answerEdit`|Footer note|Dated personal statement|Explanation in body|drift|T-1041|`shots/answerEdit-light-pair.png`|
|`answerEdit`-68|`answerEdit`|Choice width Yes|181px|248px|drift|T-1041|`shots/answerEdit-light-pair.png`|
|`answerEdit`-69|`answerEdit`|Choice width Not yet|181px|248px|drift|T-1041|`shots/answerEdit-light-pair.png`|
|`answerEdit`-70|`answerEdit`|Choice padding|12px|0px|drift|T-1041|`shots/answerEdit-light-pair.png`|
|`answerEdit`-71|`answerEdit`|Answer caption|All caps|Sentence case|drift|T-1041|`shots/answerEdit-light-pair.png`|
|`answerEdit`-72|`answerEdit`|Description|Short category-free line|Prayer prefix before explanation|drift|T-1041|`shots/answerEdit-light-pair.png`|
|`answerEdit`-73|`answerEdit`|Date format|Month name|Numeric date|drift|T-1041|`shots/answerEdit-light-pair.png`|
|`answerEdit`-74|`answerEdit`|Detail label|Parenthesized optional|Dot before Optional|drift|T-1041|`shots/answerEdit-light-pair.png`|
|`answerEdit`-75|`answerEdit`|Reference label|Parenthesized optional|Dot before Optional|drift|T-1041|`shots/answerEdit-light-pair.png`|
|`answerEdit`-76|`answerEdit`|Cancel width|69px|85px|drift|T-1041|`shots/answerEdit-light-pair.png`|
|`answerEdit`-77|`answerEdit`|Cancel fill|Blends into footer|Gray tile|drift|T-1041|`shots/answerEdit-light-pair.png`|
|`answerEdit`-78|`answerEdit`|Correction guidance|None below choices|Current answer explanation|drift|T-1041|`shots/answerEdit-light-pair.png`|
|`answerEdit`-79|`answerEdit`|History marker|Green|Ink|drift|T-1041|`shots/answerEdit-light-pair.png`|
|`answerEdit`-80|`answerEdit`|Retraction|Absent in footer|Retract answer at left|drift|T-1041|`shots/answerEdit-light-pair.png`|
|`answerEdit`-81|`answerEdit`|Top-right Close position|959, 179|938, 174|drift|T-1041|`shots/answerEdit-light-pair.png`|
|`answerEdit`-82|`answerEdit`|Close padding|1px 6px|0px|drift|T-1041|`shots/answerEdit-light-pair.png`|
|`answerEdit`-83|`answerEdit`|Footer divider|Top rule|No rule|drift|T-1041|`shots/answerEdit-light-pair.png`|
|`answerEdit`-84|`answerEdit`|Cancel horizontal padding|10px|18px|drift|T-1041|`shots/answerEdit-light-pair.png`|
|`answerEdit`-85|`answerEdit`|Dialog title size|24px|22px|drift|T-1041|`shots/answerEdit-light-pair.png`|
|`answerEdit`-86|`answerEdit`|Dialog title line height|34.8px|26.4px|drift|T-1041|`shots/answerEdit-light-pair.png`|
|active-01|active|Main nav x|345|442|drift|T-1038|`shots/active-light-pair.png`|
|active-02|active|Main nav width|490|353|drift|T-1038|`shots/active-light-pair.png`|
|active-03|active|Main nav gap|2px|normal|drift|T-1038|`shots/active-light-pair.png`|
|active-04|active|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/active-light-pair.png`|
|active-05|active|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/active-light-pair.png`|
|active-06|active|Middle rail y|325|364|drift|T-1038|`shots/active-light-pair.png`|
|active-07|active|Middle rail height|222|170|drift|T-1038|`shots/active-light-pair.png`|
|active-08|active|Utility rail y|690|742|drift|T-1038|`shots/active-light-pair.png`|
|active-09|active|Utility rail height|170|118|drift|T-1038|`shots/active-light-pair.png`|
|active-10|active|Utility group x|969|1027|drift|T-1038|`shots/active-light-pair.png`|
|active-11|active|Utility group width|228|178|drift|T-1038|`shots/active-light-pair.png`|
|active-12|active|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/active-light-pair.png`|
|active-13|active|Notifications nav x|1027|1035|drift|T-1038|`shots/active-light-pair.png`|
|active-14|active|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/active-light-pair.png`|
|active-15|active|Send feedback nav y|700|752|drift|T-1038|`shots/active-light-pair.png`|
|active-16|active|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/active-light-pair.png`|
|active-17|active|Page title width|457|1293|drift|T-1037|`shots/active-light-pair.png`|
|active-18|active|Page title height|55|42|drift|T-1037|`shots/active-light-pair.png`|
|active-19|active|Page title size|52px|40px|drift|T-1037|`shots/active-light-pair.png`|
|active-20|active|Page title weight|500|400|drift|T-1037|`shots/active-light-pair.png`|
|active-21|active|Page title line height|54.6px|42px|drift|T-1037|`shots/active-light-pair.png`|
|active-22|active|Page title tracking|-1.04px|-0.8px|drift|T-1037|`shots/active-light-pair.png`|
|active-23|active|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/active-dark-pair.png`|
|active-24|active|Subtitle y|171|158|drift|T-1038|`shots/active-light-pair.png`|
|active-25|active|Subtitle width|800|760|drift|T-1038|`shots/active-light-pair.png`|
|active-26|active|Subtitle height|22|44|drift|T-1038|`shots/active-light-pair.png`|
|`niRun`-01|`niRun`|Main nav x|345|442|drift|T-1038|`shots/niRun-light-pair.png`|
|`niRun`-02|`niRun`|Main nav width|490|353|drift|T-1038|`shots/niRun-light-pair.png`|
|`niRun`-03|`niRun`|Main nav gap|2px|normal|drift|T-1038|`shots/niRun-light-pair.png`|
|`niRun`-04|`niRun`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/niRun-light-pair.png`|
|`niRun`-05|`niRun`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/niRun-light-pair.png`|
|`niRun`-06|`niRun`|Middle rail y|325|364|drift|T-1038|`shots/niRun-light-pair.png`|
|`niRun`-07|`niRun`|Middle rail height|222|170|drift|T-1038|`shots/niRun-light-pair.png`|
|`niRun`-08|`niRun`|Utility rail y|690|742|drift|T-1038|`shots/niRun-light-pair.png`|
|`niRun`-09|`niRun`|Utility rail height|170|118|drift|T-1038|`shots/niRun-light-pair.png`|
|`niRun`-10|`niRun`|Utility group x|969|1027|drift|T-1038|`shots/niRun-light-pair.png`|
|`niRun`-11|`niRun`|Utility group width|228|178|drift|T-1038|`shots/niRun-light-pair.png`|
|`niRun`-12|`niRun`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/niRun-light-pair.png`|
|`niRun`-13|`niRun`|Notifications nav x|1027|1035|drift|T-1038|`shots/niRun-light-pair.png`|
|`niRun`-14|`niRun`|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/niRun-light-pair.png`|
|`niRun`-15|`niRun`|Send feedback nav y|700|752|drift|T-1038|`shots/niRun-light-pair.png`|
|`niRun`-16|`niRun`|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/niRun-light-pair.png`|
|`niRun`-17|`niRun`|Page title width|457|1293|drift|T-1037|`shots/niRun-light-pair.png`|
|`niRun`-18|`niRun`|Page title height|55|42|drift|T-1037|`shots/niRun-light-pair.png`|
|`niRun`-19|`niRun`|Page title size|52px|40px|drift|T-1037|`shots/niRun-light-pair.png`|
|`niRun`-20|`niRun`|Page title weight|500|400|drift|T-1037|`shots/niRun-light-pair.png`|
|`niRun`-21|`niRun`|Page title line height|54.6px|42px|drift|T-1037|`shots/niRun-light-pair.png`|
|`niRun`-22|`niRun`|Page title tracking|-1.04px|-0.8px|drift|T-1037|`shots/niRun-light-pair.png`|
|`niRun`-23|`niRun`|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/niRun-dark-pair.png`|
|`niRun`-24|`niRun`|Subtitle y|171|158|drift|T-1038|`shots/niRun-light-pair.png`|
|`niRun`-25|`niRun`|Subtitle width|800|760|drift|T-1038|`shots/niRun-light-pair.png`|
|`niRun`-26|`niRun`|Subtitle height|22|44|drift|T-1038|`shots/niRun-light-pair.png`|
|`emptyAssess`-01|`emptyAssess`|Main nav x|345|441|drift|T-1038|`shots/emptyAssess-light-pair.png`|
|`emptyAssess`-02|`emptyAssess`|Main nav width|490|353|drift|T-1038|`shots/emptyAssess-light-pair.png`|
|`emptyAssess`-03|`emptyAssess`|Main nav gap|2px|normal|drift|T-1038|`shots/emptyAssess-light-pair.png`|
|`emptyAssess`-04|`emptyAssess`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/emptyAssess-light-pair.png`|
|`emptyAssess`-05|`emptyAssess`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/emptyAssess-light-pair.png`|
|`emptyAssess`-06|`emptyAssess`|Middle rail y|325|364|drift|T-1038|`shots/emptyAssess-light-pair.png`|
|`emptyAssess`-07|`emptyAssess`|Middle rail height|222|170|drift|T-1038|`shots/emptyAssess-light-pair.png`|
|`emptyAssess`-08|`emptyAssess`|Utility rail y|690|742|drift|T-1038|`shots/emptyAssess-light-pair.png`|
|`emptyAssess`-09|`emptyAssess`|Utility rail height|170|118|drift|T-1038|`shots/emptyAssess-light-pair.png`|
|`emptyAssess`-10|`emptyAssess`|Utility group x|969|1024|drift|T-1038|`shots/emptyAssess-light-pair.png`|
|`emptyAssess`-11|`emptyAssess`|Utility group width|228|178|drift|T-1038|`shots/emptyAssess-light-pair.png`|
|`emptyAssess`-12|`emptyAssess`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/emptyAssess-light-pair.png`|
|`emptyAssess`-13|`emptyAssess`|Notifications nav x|1027|1032|drift|T-1038|`shots/emptyAssess-light-pair.png`|
|`emptyAssess`-14|`emptyAssess`|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/emptyAssess-light-pair.png`|
|`emptyAssess`-15|`emptyAssess`|Send feedback nav y|700|752|drift|T-1038|`shots/emptyAssess-light-pair.png`|
|`emptyAssess`-16|`emptyAssess`|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/emptyAssess-light-pair.png`|
|`emptyAssess`-17|`emptyAssess`|Page title width|457|1293|drift|T-1037|`shots/emptyAssess-light-pair.png`|
|`emptyAssess`-18|`emptyAssess`|Page title height|55|42|drift|T-1037|`shots/emptyAssess-light-pair.png`|
|`emptyAssess`-19|`emptyAssess`|Page title size|52px|40px|drift|T-1037|`shots/emptyAssess-light-pair.png`|
|`emptyAssess`-20|`emptyAssess`|Page title weight|500|400|drift|T-1037|`shots/emptyAssess-light-pair.png`|
|`emptyAssess`-21|`emptyAssess`|Page title line height|54.6px|42px|drift|T-1037|`shots/emptyAssess-light-pair.png`|
|`emptyAssess`-22|`emptyAssess`|Page title tracking|-1.04px|-0.8px|drift|T-1037|`shots/emptyAssess-light-pair.png`|
|`emptyAssess`-23|`emptyAssess`|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/emptyAssess-dark-pair.png`|
|`emptyAssess`-24|`emptyAssess`|Subtitle y|171|158|drift|T-1038|`shots/emptyAssess-light-pair.png`|
|`emptyAssess`-25|`emptyAssess`|Subtitle width|800|760|drift|T-1038|`shots/emptyAssess-light-pair.png`|
|`emptyAssess`-26|`emptyAssess`|Subtitle height|22|44|drift|T-1038|`shots/emptyAssess-light-pair.png`|
|nintel-01|nintel|Main nav x|345|442|drift|T-1038|`shots/nintel-light-pair.png`|
|nintel-02|nintel|Main nav width|490|353|drift|T-1038|`shots/nintel-light-pair.png`|
|nintel-03|nintel|Main nav gap|2px|normal|drift|T-1038|`shots/nintel-light-pair.png`|
|nintel-04|nintel|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/nintel-light-pair.png`|
|nintel-05|nintel|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/nintel-light-pair.png`|
|nintel-06|nintel|Middle rail y|325|364|drift|T-1038|`shots/nintel-light-pair.png`|
|nintel-07|nintel|Middle rail height|222|170|drift|T-1038|`shots/nintel-light-pair.png`|
|nintel-08|nintel|Utility rail y|690|742|drift|T-1038|`shots/nintel-light-pair.png`|
|nintel-09|nintel|Utility rail height|170|118|drift|T-1038|`shots/nintel-light-pair.png`|
|nintel-10|nintel|Utility group x|969|1027|drift|T-1038|`shots/nintel-light-pair.png`|
|nintel-11|nintel|Utility group width|228|178|drift|T-1038|`shots/nintel-light-pair.png`|
|nintel-12|nintel|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/nintel-light-pair.png`|
|nintel-13|nintel|Notifications nav x|1027|1035|drift|T-1038|`shots/nintel-light-pair.png`|
|nintel-14|nintel|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/nintel-light-pair.png`|
|nintel-15|nintel|Send feedback nav y|700|752|drift|T-1038|`shots/nintel-light-pair.png`|
|nintel-16|nintel|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/nintel-light-pair.png`|
|nintel-17|nintel|Page title width|457|1293|drift|T-1037|`shots/nintel-light-pair.png`|
|nintel-18|nintel|Page title height|55|42|drift|T-1037|`shots/nintel-light-pair.png`|
|nintel-19|nintel|Page title size|52px|40px|drift|T-1037|`shots/nintel-light-pair.png`|
|nintel-20|nintel|Page title weight|500|400|drift|T-1037|`shots/nintel-light-pair.png`|
|nintel-21|nintel|Page title line height|54.6px|42px|drift|T-1037|`shots/nintel-light-pair.png`|
|nintel-22|nintel|Page title tracking|-1.04px|-0.8px|drift|T-1037|`shots/nintel-light-pair.png`|
|nintel-23|nintel|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/nintel-dark-pair.png`|
|nintel-24|nintel|Subtitle y|171|158|drift|T-1038|`shots/nintel-light-pair.png`|
|nintel-25|nintel|Subtitle width|800|760|drift|T-1038|`shots/nintel-light-pair.png`|
|nintel-26|nintel|Subtitle height|22|44|drift|T-1038|`shots/nintel-light-pair.png`|
|portfolio-01|portfolio|Main nav x|345|442|drift|T-1038|`shots/portfolio-light-pair.png`|
|portfolio-02|portfolio|Main nav width|490|353|drift|T-1038|`shots/portfolio-light-pair.png`|
|portfolio-03|portfolio|Main nav gap|2px|normal|drift|T-1038|`shots/portfolio-light-pair.png`|
|portfolio-04|portfolio|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/portfolio-light-pair.png`|
|portfolio-05|portfolio|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/portfolio-light-pair.png`|
|portfolio-06|portfolio|Middle rail y|325|364|drift|T-1038|`shots/portfolio-light-pair.png`|
|portfolio-07|portfolio|Middle rail height|222|170|drift|T-1038|`shots/portfolio-light-pair.png`|
|portfolio-08|portfolio|Utility rail y|690|742|drift|T-1038|`shots/portfolio-light-pair.png`|
|portfolio-09|portfolio|Utility rail height|170|118|drift|T-1038|`shots/portfolio-light-pair.png`|
|portfolio-10|portfolio|Utility group x|969|1027|drift|T-1038|`shots/portfolio-light-pair.png`|
|portfolio-11|portfolio|Utility group width|228|178|drift|T-1038|`shots/portfolio-light-pair.png`|
|portfolio-12|portfolio|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/portfolio-light-pair.png`|
|portfolio-13|portfolio|Notifications nav x|1027|1035|drift|T-1038|`shots/portfolio-light-pair.png`|
|portfolio-14|portfolio|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/portfolio-light-pair.png`|
|portfolio-15|portfolio|Send feedback nav y|700|752|drift|T-1038|`shots/portfolio-light-pair.png`|
|portfolio-16|portfolio|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/portfolio-light-pair.png`|
|portfolio-17|portfolio|Page title width|457|1293|drift|T-1037|`shots/portfolio-light-pair.png`|
|portfolio-18|portfolio|Page title height|55|42|drift|T-1037|`shots/portfolio-light-pair.png`|
|portfolio-19|portfolio|Page title size|52px|40px|drift|T-1037|`shots/portfolio-light-pair.png`|
|portfolio-20|portfolio|Page title weight|500|400|drift|T-1037|`shots/portfolio-light-pair.png`|
|portfolio-21|portfolio|Page title line height|54.6px|42px|drift|T-1037|`shots/portfolio-light-pair.png`|
|portfolio-22|portfolio|Page title tracking|-1.04px|-0.8px|drift|T-1037|`shots/portfolio-light-pair.png`|
|portfolio-23|portfolio|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/portfolio-dark-pair.png`|
|portfolio-24|portfolio|Subtitle y|171|158|drift|T-1038|`shots/portfolio-light-pair.png`|
|portfolio-25|portfolio|Subtitle width|800|760|drift|T-1038|`shots/portfolio-light-pair.png`|
|portfolio-26|portfolio|Subtitle height|22|44|drift|T-1038|`shots/portfolio-light-pair.png`|
|region-01|region|Main nav x|345|442|drift|T-1038|`shots/region-light-pair.png`|
|region-02|region|Main nav width|490|353|drift|T-1038|`shots/region-light-pair.png`|
|region-03|region|Main nav gap|2px|normal|drift|T-1038|`shots/region-light-pair.png`|
|region-04|region|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/region-light-pair.png`|
|region-05|region|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/region-light-pair.png`|
|region-06|region|Middle rail y|325|364|drift|T-1038|`shots/region-light-pair.png`|
|region-07|region|Middle rail height|222|170|drift|T-1038|`shots/region-light-pair.png`|
|region-08|region|Utility rail y|690|742|drift|T-1038|`shots/region-light-pair.png`|
|region-09|region|Utility rail height|170|118|drift|T-1038|`shots/region-light-pair.png`|
|region-10|region|Utility group x|969|1027|drift|T-1038|`shots/region-light-pair.png`|
|region-11|region|Utility group width|228|178|drift|T-1038|`shots/region-light-pair.png`|
|region-12|region|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/region-light-pair.png`|
|region-13|region|Notifications nav x|1027|1035|drift|T-1038|`shots/region-light-pair.png`|
|region-14|region|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/region-light-pair.png`|
|region-15|region|Send feedback nav y|700|752|drift|T-1038|`shots/region-light-pair.png`|
|region-16|region|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/region-light-pair.png`|
|region-17|region|Page title width|457|1293|drift|T-1037|`shots/region-light-pair.png`|
|region-18|region|Page title height|55|42|drift|T-1037|`shots/region-light-pair.png`|
|region-19|region|Page title size|52px|40px|drift|T-1037|`shots/region-light-pair.png`|
|region-20|region|Page title weight|500|400|drift|T-1037|`shots/region-light-pair.png`|
|region-21|region|Page title line height|54.6px|42px|drift|T-1037|`shots/region-light-pair.png`|
|region-22|region|Page title tracking|-1.04px|-0.8px|drift|T-1037|`shots/region-light-pair.png`|
|region-23|region|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/region-dark-pair.png`|
|region-24|region|Subtitle y|171|158|drift|T-1038|`shots/region-light-pair.png`|
|region-25|region|Subtitle width|800|760|drift|T-1038|`shots/region-light-pair.png`|
|region-26|region|Subtitle height|22|44|drift|T-1038|`shots/region-light-pair.png`|
|state-01|state|Main nav x|345|442|drift|T-1038|`shots/state-light-pair.png`|
|state-02|state|Main nav width|490|353|drift|T-1038|`shots/state-light-pair.png`|
|state-03|state|Main nav gap|2px|normal|drift|T-1038|`shots/state-light-pair.png`|
|state-04|state|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/state-light-pair.png`|
|state-05|state|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/state-light-pair.png`|
|state-06|state|Middle rail y|325|364|drift|T-1038|`shots/state-light-pair.png`|
|state-07|state|Middle rail height|222|170|drift|T-1038|`shots/state-light-pair.png`|
|state-08|state|Utility rail y|690|742|drift|T-1038|`shots/state-light-pair.png`|
|state-09|state|Utility rail height|170|118|drift|T-1038|`shots/state-light-pair.png`|
|state-10|state|Utility group x|969|1027|drift|T-1038|`shots/state-light-pair.png`|
|state-11|state|Utility group width|228|178|drift|T-1038|`shots/state-light-pair.png`|
|state-12|state|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/state-light-pair.png`|
|state-13|state|Notifications nav x|1027|1035|drift|T-1038|`shots/state-light-pair.png`|
|state-14|state|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/state-light-pair.png`|
|state-15|state|Send feedback nav y|700|752|drift|T-1038|`shots/state-light-pair.png`|
|state-16|state|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/state-light-pair.png`|
|state-17|state|Page title width|457|1293|drift|T-1037|`shots/state-light-pair.png`|
|state-18|state|Page title height|55|42|drift|T-1037|`shots/state-light-pair.png`|
|state-19|state|Page title size|52px|40px|drift|T-1037|`shots/state-light-pair.png`|
|state-20|state|Page title weight|500|400|drift|T-1037|`shots/state-light-pair.png`|
|state-21|state|Page title line height|54.6px|42px|drift|T-1037|`shots/state-light-pair.png`|
|state-22|state|Page title tracking|-1.04px|-0.8px|drift|T-1037|`shots/state-light-pair.png`|
|state-23|state|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/state-dark-pair.png`|
|state-24|state|Subtitle y|171|158|drift|T-1038|`shots/state-light-pair.png`|
|state-25|state|Subtitle width|800|760|drift|T-1038|`shots/state-light-pair.png`|
|state-26|state|Subtitle height|22|44|drift|T-1038|`shots/state-light-pair.png`|
|country-01|country|Main nav x|345|442|drift|T-1038|`shots/country-light-pair.png`|
|country-02|country|Main nav width|490|353|drift|T-1038|`shots/country-light-pair.png`|
|country-03|country|Main nav gap|2px|normal|drift|T-1038|`shots/country-light-pair.png`|
|country-04|country|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/country-light-pair.png`|
|country-05|country|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/country-light-pair.png`|
|country-06|country|Middle rail y|325|364|drift|T-1038|`shots/country-light-pair.png`|
|country-07|country|Middle rail height|222|170|drift|T-1038|`shots/country-light-pair.png`|
|country-08|country|Utility rail y|690|742|drift|T-1038|`shots/country-light-pair.png`|
|country-09|country|Utility rail height|170|118|drift|T-1038|`shots/country-light-pair.png`|
|country-10|country|Utility group x|969|1027|drift|T-1038|`shots/country-light-pair.png`|
|country-11|country|Utility group width|228|178|drift|T-1038|`shots/country-light-pair.png`|
|country-12|country|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/country-light-pair.png`|
|country-13|country|Notifications nav x|1027|1035|drift|T-1038|`shots/country-light-pair.png`|
|country-14|country|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/country-light-pair.png`|
|country-15|country|Send feedback nav y|700|752|drift|T-1038|`shots/country-light-pair.png`|
|country-16|country|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/country-light-pair.png`|
|country-17|country|Page title width|457|1293|drift|T-1037|`shots/country-light-pair.png`|
|country-18|country|Page title height|55|42|drift|T-1037|`shots/country-light-pair.png`|
|country-19|country|Page title size|52px|40px|drift|T-1037|`shots/country-light-pair.png`|
|country-20|country|Page title weight|500|400|drift|T-1037|`shots/country-light-pair.png`|
|country-21|country|Page title line height|54.6px|42px|drift|T-1037|`shots/country-light-pair.png`|
|country-22|country|Page title tracking|-1.04px|-0.8px|drift|T-1037|`shots/country-light-pair.png`|
|country-23|country|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/country-dark-pair.png`|
|country-24|country|Subtitle y|171|158|drift|T-1038|`shots/country-light-pair.png`|
|country-25|country|Subtitle width|800|760|drift|T-1038|`shots/country-light-pair.png`|
|country-26|country|Subtitle height|22|44|drift|T-1038|`shots/country-light-pair.png`|
|scope-01|scope|Main nav x|345|432|drift|T-1038|`shots/scope-light-pair.png`|
|scope-02|scope|Main nav width|490|353|drift|T-1038|`shots/scope-light-pair.png`|
|scope-03|scope|Main nav gap|2px|normal|drift|T-1038|`shots/scope-light-pair.png`|
|scope-04|scope|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/scope-light-pair.png`|
|scope-05|scope|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/scope-light-pair.png`|
|scope-06|scope|Middle rail y|325|364|drift|T-1038|`shots/scope-light-pair.png`|
|scope-07|scope|Middle rail height|222|170|drift|T-1038|`shots/scope-light-pair.png`|
|scope-08|scope|Utility rail y|690|742|drift|T-1038|`shots/scope-light-pair.png`|
|scope-09|scope|Utility rail height|170|118|drift|T-1038|`shots/scope-light-pair.png`|
|scope-10|scope|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/scope-light-pair.png`|
|scope-11|scope|Notifications nav x|1027|31|drift|T-1038|`shots/scope-light-pair.png`|
|scope-12|scope|Notifications nav y|30|478|drift|T-1038|`shots/scope-light-pair.png`|
|scope-13|scope|Notifications nav width|44|46|drift|T-1038|`shots/scope-light-pair.png`|
|scope-14|scope|Notifications nav height|44|46|drift|T-1038|`shots/scope-light-pair.png`|
|scope-15|scope|Notifications nav padding|1px 6px|0px|drift|T-1038|`shots/scope-light-pair.png`|
|scope-16|scope|Send feedback nav y|700|752|drift|T-1038|`shots/scope-light-pair.png`|
|scope-17|scope|Send feedback nav padding|1px 6px|0px|drift|T-1038|`shots/scope-light-pair.png`|
|scope-18|scope|Page title width|457|1293|drift|T-1037|`shots/scope-light-pair.png`|
|scope-19|scope|Page title height|55|42|drift|T-1037|`shots/scope-light-pair.png`|
|scope-20|scope|Page title size|52px|40px|drift|T-1037|`shots/scope-light-pair.png`|
|scope-21|scope|Page title weight|500|400|drift|T-1037|`shots/scope-light-pair.png`|
|scope-22|scope|Page title line height|54.6px|42px|drift|T-1037|`shots/scope-light-pair.png`|
|scope-23|scope|Page title tracking|-1.04px|-0.8px|drift|T-1037|`shots/scope-light-pair.png`|
|scope-24|scope|Page title dark ink|`rgb(236, 238, 242)`|`rgb(238, 240, 244)`|drift|T-1037|`shots/scope-dark-pair.png`|
|scope-25|scope|Subtitle y|171|158|drift|T-1038|`shots/scope-light-pair.png`|
|scope-26|scope|Subtitle width|800|760|drift|T-1038|`shots/scope-light-pair.png`|
|scope-27|scope|Subtitle height|22|44|drift|T-1038|`shots/scope-light-pair.png`|
|add-01|add|Main nav x|345|414|drift|T-1038|`shots/add-light.png`|
|add-02|add|Main nav width|490|353|drift|T-1038|`shots/add-light.png`|
|add-03|add|Main nav gap|2px|normal|drift|T-1038|`shots/add-light.png`|
|add-04|add|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/add-light.png`|
|add-05|add|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/add-light.png`|
|add-06|add|Middle rail y|325|364|drift|T-1038|`shots/add-light.png`|
|add-07|add|Middle rail height|222|170|drift|T-1038|`shots/add-light.png`|
|add-08|add|Utility rail y|690|742|drift|T-1038|`shots/add-light.png`|
|add-09|add|Utility rail height|170|118|drift|T-1038|`shots/add-light.png`|
|add-10|add|Utility group x|969|970|drift|T-1038|`shots/add-light.png`|
|`adminPipeline`-01|`adminPipeline`|Main nav x|345|417|drift|T-1038|`shots/adminPipeline-light.png`|
|`adminPipeline`-02|`adminPipeline`|Main nav width|490|353|drift|T-1038|`shots/adminPipeline-light.png`|
|`adminPipeline`-03|`adminPipeline`|Main nav gap|2px|normal|drift|T-1038|`shots/adminPipeline-light.png`|
|`adminPipeline`-04|`adminPipeline`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/adminPipeline-light.png`|
|`adminPipeline`-05|`adminPipeline`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/adminPipeline-light.png`|
|`adminPipeline`-06|`adminPipeline`|Middle rail y|325|364|drift|T-1038|`shots/adminPipeline-light.png`|
|`adminPipeline`-07|`adminPipeline`|Middle rail height|222|170|drift|T-1038|`shots/adminPipeline-light.png`|
|`adminPipeline`-08|`adminPipeline`|Utility rail y|690|742|drift|T-1038|`shots/adminPipeline-light.png`|
|`adminPipeline`-09|`adminPipeline`|Utility rail height|170|118|drift|T-1038|`shots/adminPipeline-light.png`|
|`adminPipeline`-10|`adminPipeline`|Utility group x|969|977|drift|T-1038|`shots/adminPipeline-light.png`|
|archive-01|archive|Main nav x|345|322|drift|T-1038|`shots/archive-light.png`|
|archive-02|archive|Main nav width|490|587|drift|T-1038|`shots/archive-light.png`|
|archive-03|archive|Main nav gap|2px|normal|drift|T-1038|`shots/archive-light.png`|
|archive-04|archive|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/archive-light.png`|
|archive-05|archive|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/archive-light.png`|
|archive-06|archive|Middle rail y|325|345|drift|T-1038|`shots/archive-light.png`|
|archive-07|archive|Middle rail height|222|170|drift|T-1038|`shots/archive-light.png`|
|archive-08|archive|Utility group x|969|1019|drift|T-1038|`shots/archive-light.png`|
|archive-09|archive|Utility group width|228|178|drift|T-1038|`shots/archive-light.png`|
|archive-10|archive|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/archive-light.png`|
|`archiveFull`-01|`archiveFull`|Main nav x|345|334|drift|T-1038|`shots/archiveFull-light.png`|
|`archiveFull`-02|`archiveFull`|Main nav width|490|587|drift|T-1038|`shots/archiveFull-light.png`|
|`archiveFull`-03|`archiveFull`|Main nav gap|2px|normal|drift|T-1038|`shots/archiveFull-light.png`|
|`archiveFull`-04|`archiveFull`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/archiveFull-light.png`|
|`archiveFull`-05|`archiveFull`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/archiveFull-light.png`|
|`archiveFull`-06|`archiveFull`|Middle rail y|325|345|drift|T-1038|`shots/archiveFull-light.png`|
|`archiveFull`-07|`archiveFull`|Middle rail height|222|170|drift|T-1038|`shots/archiveFull-light.png`|
|`archiveFull`-08|`archiveFull`|Utility group x|969|1044|drift|T-1038|`shots/archiveFull-light.png`|
|`archiveFull`-09|`archiveFull`|Utility group width|228|178|drift|T-1038|`shots/archiveFull-light.png`|
|`archiveFull`-10|`archiveFull`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/archiveFull-light.png`|
|archived-01|archived|Main nav x|345|322|drift|T-1038|`shots/archived-light.png`|
|archived-02|archived|Main nav width|490|587|drift|T-1038|`shots/archived-light.png`|
|archived-03|archived|Main nav gap|2px|normal|drift|T-1038|`shots/archived-light.png`|
|archived-04|archived|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/archived-light.png`|
|archived-05|archived|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/archived-light.png`|
|archived-06|archived|Middle rail y|325|345|drift|T-1038|`shots/archived-light.png`|
|archived-07|archived|Middle rail height|222|170|drift|T-1038|`shots/archived-light.png`|
|archived-08|archived|Utility group x|969|1019|drift|T-1038|`shots/archived-light.png`|
|archived-09|archived|Utility group width|228|178|drift|T-1038|`shots/archived-light.png`|
|archived-10|archived|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/archived-light.png`|
|assess-01|assess|Main nav x|345|322|drift|T-1038|`shots/assess-light.png`|
|assess-02|assess|Main nav width|490|587|drift|T-1038|`shots/assess-light.png`|
|assess-03|assess|Main nav gap|2px|normal|drift|T-1038|`shots/assess-light.png`|
|assess-04|assess|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/assess-light.png`|
|assess-05|assess|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/assess-light.png`|
|assess-06|assess|Middle rail y|325|345|drift|T-1038|`shots/assess-light.png`|
|assess-07|assess|Middle rail height|222|170|drift|T-1038|`shots/assess-light.png`|
|assess-08|assess|Utility group x|969|1019|drift|T-1038|`shots/assess-light.png`|
|assess-09|assess|Utility group width|228|178|drift|T-1038|`shots/assess-light.png`|
|assess-10|assess|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/assess-light.png`|
|assigned-01|assigned|Main nav x|345|438|drift|T-1038|`shots/assigned-light.png`|
|assigned-02|assigned|Main nav width|490|370|drift|T-1038|`shots/assigned-light.png`|
|assigned-03|assigned|Main nav gap|2px|normal|drift|T-1038|`shots/assigned-light.png`|
|assigned-04|assigned|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Home, My residency, Wiki, Documents|drift|T-1038|`shots/assigned-light.png`|
|assigned-05|assigned|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|People, Meetings, Messages, Tasks, Ministries, Launch, Plant Intelligence|drift|T-1038|`shots/assigned-light.png`|
|assigned-06|assigned|Middle rail y|325|267|drift|T-1038|`shots/assigned-light.png`|
|assigned-07|assigned|Middle rail height|222|378|drift|T-1038|`shots/assigned-light.png`|
|assigned-08|assigned|Utility group x|969|1035|drift|T-1038|`shots/assigned-light.png`|
|assigned-09|assigned|Utility group width|228|178|drift|T-1038|`shots/assigned-light.png`|
|assigned-10|assigned|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/assigned-light.png`|
|`badCase`-01|`badCase`|Main nav x|345|580|drift|T-1038|`shots/badCase-light.png`|
|`badCase`-02|`badCase`|Main nav width|490|71|drift|T-1038|`shots/badCase-light.png`|
|`badCase`-03|`badCase`|Main nav gap|2px|normal|drift|T-1038|`shots/badCase-light.png`|
|`badCase`-04|`badCase`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Wiki|drift|T-1038|`shots/badCase-light.png`|
|`badCase`-05|`badCase`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Documents|drift|T-1038|`shots/badCase-light.png`|
|`badCase`-06|`badCase`|Middle rail y|325|384|drift|T-1038|`shots/badCase-light.png`|
|`badCase`-07|`badCase`|Middle rail height|222|66|drift|T-1038|`shots/badCase-light.png`|
|`badCase`-08|`badCase`|Utility group x|969|1019|drift|T-1038|`shots/badCase-light.png`|
|`badCase`-09|`badCase`|Utility group width|228|178|drift|T-1038|`shots/badCase-light.png`|
|`badCase`-10|`badCase`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/badCase-light.png`|
|`badDoc`-01|`badDoc`|Main nav x|345|322|drift|T-1038|`shots/badDoc-light.png`|
|`badDoc`-02|`badDoc`|Main nav width|490|587|drift|T-1038|`shots/badDoc-light.png`|
|`badDoc`-03|`badDoc`|Main nav gap|2px|normal|drift|T-1038|`shots/badDoc-light.png`|
|`badDoc`-04|`badDoc`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/badDoc-light.png`|
|`badDoc`-05|`badDoc`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/badDoc-light.png`|
|`badDoc`-06|`badDoc`|Middle rail y|325|345|drift|T-1038|`shots/badDoc-light.png`|
|`badDoc`-07|`badDoc`|Middle rail height|222|170|drift|T-1038|`shots/badDoc-light.png`|
|`badDoc`-08|`badDoc`|Utility group x|969|1019|drift|T-1038|`shots/badDoc-light.png`|
|`badDoc`-09|`badDoc`|Utility group width|228|178|drift|T-1038|`shots/badDoc-light.png`|
|`badDoc`-10|`badDoc`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/badDoc-light.png`|
|`badEnroll`-01|`badEnroll`|Main nav x|345|439|drift|T-1038|`shots/badEnroll-light.png`|
|`badEnroll`-02|`badEnroll`|Main nav width|490|353|drift|T-1038|`shots/badEnroll-light.png`|
|`badEnroll`-03|`badEnroll`|Main nav gap|2px|normal|drift|T-1038|`shots/badEnroll-light.png`|
|`badEnroll`-04|`badEnroll`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/badEnroll-light.png`|
|`badEnroll`-05|`badEnroll`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/badEnroll-light.png`|
|`badEnroll`-06|`badEnroll`|Middle rail y|325|364|drift|T-1038|`shots/badEnroll-light.png`|
|`badEnroll`-07|`badEnroll`|Middle rail height|222|170|drift|T-1038|`shots/badEnroll-light.png`|
|`badEnroll`-08|`badEnroll`|Utility rail y|690|742|drift|T-1038|`shots/badEnroll-light.png`|
|`badEnroll`-09|`badEnroll`|Utility rail height|170|118|drift|T-1038|`shots/badEnroll-light.png`|
|`badEnroll`-10|`badEnroll`|Utility group x|969|1020|drift|T-1038|`shots/badEnroll-light.png`|
|`badEnroll`-11|`badEnroll`|Utility group width|228|178|drift|T-1038|`shots/badEnroll-light.png`|
|`badEnroll`-12|`badEnroll`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/badEnroll-light.png`|
|`badItem`-01|`badItem`|Main nav x|345|322|drift|T-1038|`shots/badItem-light.png`|
|`badItem`-02|`badItem`|Main nav width|490|587|drift|T-1038|`shots/badItem-light.png`|
|`badItem`-03|`badItem`|Main nav gap|2px|normal|drift|T-1038|`shots/badItem-light.png`|
|`badItem`-04|`badItem`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/badItem-light.png`|
|`badItem`-05|`badItem`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/badItem-light.png`|
|`badItem`-06|`badItem`|Middle rail y|325|345|drift|T-1038|`shots/badItem-light.png`|
|`badItem`-07|`badItem`|Middle rail height|222|170|drift|T-1038|`shots/badItem-light.png`|
|`badItem`-08|`badItem`|Utility group x|969|1019|drift|T-1038|`shots/badItem-light.png`|
|`badItem`-09|`badItem`|Utility group width|228|178|drift|T-1038|`shots/badItem-light.png`|
|`badItem`-10|`badItem`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/badItem-light.png`|
|`badLinked`-01|`badLinked`|Main nav x|345|442|drift|T-1038|`shots/badLinked-light.png`|
|`badLinked`-02|`badLinked`|Main nav width|490|353|drift|T-1038|`shots/badLinked-light.png`|
|`badLinked`-03|`badLinked`|Main nav gap|2px|normal|drift|T-1038|`shots/badLinked-light.png`|
|`badLinked`-04|`badLinked`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/badLinked-light.png`|
|`badLinked`-05|`badLinked`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/badLinked-light.png`|
|`badLinked`-06|`badLinked`|Middle rail y|325|364|drift|T-1038|`shots/badLinked-light.png`|
|`badLinked`-07|`badLinked`|Middle rail height|222|170|drift|T-1038|`shots/badLinked-light.png`|
|`badLinked`-08|`badLinked`|Utility rail y|690|742|drift|T-1038|`shots/badLinked-light.png`|
|`badLinked`-09|`badLinked`|Utility rail height|170|118|drift|T-1038|`shots/badLinked-light.png`|
|`badLinked`-10|`badLinked`|Utility group x|969|1027|drift|T-1038|`shots/badLinked-light.png`|
|`badLinked`-11|`badLinked`|Utility group width|228|178|drift|T-1038|`shots/badLinked-light.png`|
|`badLinked`-12|`badLinked`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/badLinked-light.png`|
|`badPerson`-01|`badPerson`|Main nav x|345|439|drift|T-1038|`shots/badPerson-light.png`|
|`badPerson`-02|`badPerson`|Main nav width|490|353|drift|T-1038|`shots/badPerson-light.png`|
|`badPerson`-03|`badPerson`|Main nav gap|2px|normal|drift|T-1038|`shots/badPerson-light.png`|
|`badPerson`-04|`badPerson`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/badPerson-light.png`|
|`badPerson`-05|`badPerson`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/badPerson-light.png`|
|`badPerson`-06|`badPerson`|Middle rail y|325|364|drift|T-1038|`shots/badPerson-light.png`|
|`badPerson`-07|`badPerson`|Middle rail height|222|170|drift|T-1038|`shots/badPerson-light.png`|
|`badPerson`-08|`badPerson`|Utility rail y|690|742|drift|T-1038|`shots/badPerson-light.png`|
|`badPerson`-09|`badPerson`|Utility rail height|170|118|drift|T-1038|`shots/badPerson-light.png`|
|`badPerson`-10|`badPerson`|Utility group x|969|1020|drift|T-1038|`shots/badPerson-light.png`|
|`badPerson`-11|`badPerson`|Utility group width|228|178|drift|T-1038|`shots/badPerson-light.png`|
|`badPerson`-12|`badPerson`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/badPerson-light.png`|
|`badPlant`-01|`badPlant`|Main nav x|345|442|drift|T-1038|`shots/badPlant-light.png`|
|`badPlant`-02|`badPlant`|Main nav width|490|353|drift|T-1038|`shots/badPlant-light.png`|
|`badPlant`-03|`badPlant`|Main nav gap|2px|normal|drift|T-1038|`shots/badPlant-light.png`|
|`badPlant`-04|`badPlant`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/badPlant-light.png`|
|`badPlant`-05|`badPlant`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/badPlant-light.png`|
|`badPlant`-06|`badPlant`|Middle rail y|325|364|drift|T-1038|`shots/badPlant-light.png`|
|`badPlant`-07|`badPlant`|Middle rail height|222|170|drift|T-1038|`shots/badPlant-light.png`|
|`badPlant`-08|`badPlant`|Utility rail y|690|742|drift|T-1038|`shots/badPlant-light.png`|
|`badPlant`-09|`badPlant`|Utility rail height|170|118|drift|T-1038|`shots/badPlant-light.png`|
|`badPlant`-10|`badPlant`|Utility group x|969|1027|drift|T-1038|`shots/badPlant-light.png`|
|`badPlant`-11|`badPlant`|Utility group width|228|178|drift|T-1038|`shots/badPlant-light.png`|
|`badPlant`-12|`badPlant`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/badPlant-light.png`|
|`badProgram`-01|`badProgram`|Main nav x|345|439|drift|T-1038|`shots/badProgram-light.png`|
|`badProgram`-02|`badProgram`|Main nav width|490|353|drift|T-1038|`shots/badProgram-light.png`|
|`badProgram`-03|`badProgram`|Main nav gap|2px|normal|drift|T-1038|`shots/badProgram-light.png`|
|`badProgram`-04|`badProgram`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/badProgram-light.png`|
|`badProgram`-05|`badProgram`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/badProgram-light.png`|
|`badProgram`-06|`badProgram`|Middle rail y|325|364|drift|T-1038|`shots/badProgram-light.png`|
|`badProgram`-07|`badProgram`|Middle rail height|222|170|drift|T-1038|`shots/badProgram-light.png`|
|`badProgram`-08|`badProgram`|Utility rail y|690|742|drift|T-1038|`shots/badProgram-light.png`|
|`badProgram`-09|`badProgram`|Utility rail height|170|118|drift|T-1038|`shots/badProgram-light.png`|
|`badProgram`-10|`badProgram`|Utility group x|969|1020|drift|T-1038|`shots/badProgram-light.png`|
|`badProgram`-11|`badProgram`|Utility group width|228|178|drift|T-1038|`shots/badProgram-light.png`|
|`badProgram`-12|`badProgram`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/badProgram-light.png`|
|`badReading`-01|`badReading`|Main nav x|345|438|drift|T-1038|`shots/badReading-light.png`|
|`badReading`-02|`badReading`|Main nav width|490|370|drift|T-1038|`shots/badReading-light.png`|
|`badReading`-03|`badReading`|Main nav gap|2px|normal|drift|T-1038|`shots/badReading-light.png`|
|`badReading`-04|`badReading`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Home, My residency, Wiki, Documents|drift|T-1038|`shots/badReading-light.png`|
|`badReading`-05|`badReading`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|People, Meetings, Messages, Tasks, Ministries, Launch, Plant Intelligence|drift|T-1038|`shots/badReading-light.png`|
|`badReading`-06|`badReading`|Middle rail y|325|267|drift|T-1038|`shots/badReading-light.png`|
|`badReading`-07|`badReading`|Middle rail height|222|378|drift|T-1038|`shots/badReading-light.png`|
|`badReading`-08|`badReading`|Utility group x|969|1035|drift|T-1038|`shots/badReading-light.png`|
|`badReading`-09|`badReading`|Utility group width|228|178|drift|T-1038|`shots/badReading-light.png`|
|`badReading`-10|`badReading`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/badReading-light.png`|
|`badReview`-01|`badReview`|Main nav x|345|439|drift|T-1038|`shots/badReview-light.png`|
|`badReview`-02|`badReview`|Main nav width|490|353|drift|T-1038|`shots/badReview-light.png`|
|`badReview`-03|`badReview`|Main nav gap|2px|normal|drift|T-1038|`shots/badReview-light.png`|
|`badReview`-04|`badReview`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/badReview-light.png`|
|`badReview`-05|`badReview`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/badReview-light.png`|
|`badReview`-06|`badReview`|Middle rail y|325|364|drift|T-1038|`shots/badReview-light.png`|
|`badReview`-07|`badReview`|Middle rail height|222|170|drift|T-1038|`shots/badReview-light.png`|
|`badReview`-08|`badReview`|Utility rail y|690|742|drift|T-1038|`shots/badReview-light.png`|
|`badReview`-09|`badReview`|Utility rail height|170|118|drift|T-1038|`shots/badReview-light.png`|
|`badReview`-10|`badReview`|Utility group x|969|1020|drift|T-1038|`shots/badReview-light.png`|
|`badReview`-11|`badReview`|Utility group width|228|178|drift|T-1038|`shots/badReview-light.png`|
|`badReview`-12|`badReview`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/badReview-light.png`|
|`badRun`-01|`badRun`|Main nav x|345|580|drift|T-1038|`shots/badRun-light.png`|
|`badRun`-02|`badRun`|Main nav width|490|71|drift|T-1038|`shots/badRun-light.png`|
|`badRun`-03|`badRun`|Main nav gap|2px|normal|drift|T-1038|`shots/badRun-light.png`|
|`badRun`-04|`badRun`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Wiki|drift|T-1038|`shots/badRun-light.png`|
|`badRun`-05|`badRun`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Documents|drift|T-1038|`shots/badRun-light.png`|
|`badRun`-06|`badRun`|Middle rail y|325|384|drift|T-1038|`shots/badRun-light.png`|
|`badRun`-07|`badRun`|Middle rail height|222|66|drift|T-1038|`shots/badRun-light.png`|
|`badRun`-08|`badRun`|Utility group x|969|1019|drift|T-1038|`shots/badRun-light.png`|
|`badRun`-09|`badRun`|Utility group width|228|178|drift|T-1038|`shots/badRun-light.png`|
|`badRun`-10|`badRun`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/badRun-light.png`|
|`badWiki`-01|`badWiki`|Main nav x|345|297|drift|T-1038|`shots/badWiki-light.png`|
|`badWiki`-02|`badWiki`|Main nav width|490|587|drift|T-1038|`shots/badWiki-light.png`|
|`badWiki`-03|`badWiki`|Main nav gap|2px|normal|drift|T-1038|`shots/badWiki-light.png`|
|`badWiki`-04|`badWiki`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/badWiki-light.png`|
|`badWiki`-05|`badWiki`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/badWiki-light.png`|
|`badWiki`-06|`badWiki`|Middle rail y|325|345|drift|T-1038|`shots/badWiki-light.png`|
|`badWiki`-07|`badWiki`|Middle rail height|222|170|drift|T-1038|`shots/badWiki-light.png`|
|`badWrite`-01|`badWrite`|Main nav x|345|322|drift|T-1038|`shots/badWrite-light.png`|
|`badWrite`-02|`badWrite`|Main nav width|490|587|drift|T-1038|`shots/badWrite-light.png`|
|`badWrite`-03|`badWrite`|Main nav gap|2px|normal|drift|T-1038|`shots/badWrite-light.png`|
|`badWrite`-04|`badWrite`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/badWrite-light.png`|
|`badWrite`-05|`badWrite`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/badWrite-light.png`|
|`badWrite`-06|`badWrite`|Middle rail y|325|345|drift|T-1038|`shots/badWrite-light.png`|
|`badWrite`-07|`badWrite`|Middle rail height|222|170|drift|T-1038|`shots/badWrite-light.png`|
|`badWrite`-08|`badWrite`|Utility group x|969|1019|drift|T-1038|`shots/badWrite-light.png`|
|`badWrite`-09|`badWrite`|Utility group width|228|178|drift|T-1038|`shots/badWrite-light.png`|
|`badWrite`-10|`badWrite`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/badWrite-light.png`|
|`blankProgram`-01|`blankProgram`|Main nav x|345|439|drift|T-1038|`shots/blankProgram-light.png`|
|`blankProgram`-02|`blankProgram`|Main nav width|490|353|drift|T-1038|`shots/blankProgram-light.png`|
|`blankProgram`-03|`blankProgram`|Main nav gap|2px|normal|drift|T-1038|`shots/blankProgram-light.png`|
|`blankProgram`-04|`blankProgram`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/blankProgram-light.png`|
|`blankProgram`-05|`blankProgram`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/blankProgram-light.png`|
|`blankProgram`-06|`blankProgram`|Middle rail y|325|364|drift|T-1038|`shots/blankProgram-light.png`|
|`blankProgram`-07|`blankProgram`|Middle rail height|222|170|drift|T-1038|`shots/blankProgram-light.png`|
|`blankProgram`-08|`blankProgram`|Utility rail y|690|742|drift|T-1038|`shots/blankProgram-light.png`|
|`blankProgram`-09|`blankProgram`|Utility rail height|170|118|drift|T-1038|`shots/blankProgram-light.png`|
|`blankProgram`-10|`blankProgram`|Utility group x|969|1020|drift|T-1038|`shots/blankProgram-light.png`|
|`blankProgram`-11|`blankProgram`|Utility group width|228|178|drift|T-1038|`shots/blankProgram-light.png`|
|`blankProgram`-12|`blankProgram`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/blankProgram-light.png`|
|block-01|block|Main nav x|345|322|drift|T-1038|`shots/block-light.png`|
|block-02|block|Main nav width|490|587|drift|T-1038|`shots/block-light.png`|
|block-03|block|Main nav gap|2px|normal|drift|T-1038|`shots/block-light.png`|
|block-04|block|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/block-light.png`|
|block-05|block|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/block-light.png`|
|block-06|block|Middle rail y|325|345|drift|T-1038|`shots/block-light.png`|
|block-07|block|Middle rail height|222|170|drift|T-1038|`shots/block-light.png`|
|block-08|block|Utility group x|969|1019|drift|T-1038|`shots/block-light.png`|
|block-09|block|Utility group width|228|178|drift|T-1038|`shots/block-light.png`|
|block-10|block|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/block-light.png`|
|candidate-01|candidate|Main nav x|345|322|drift|T-1038|`shots/candidate-light.png`|
|candidate-02|candidate|Main nav width|490|587|drift|T-1038|`shots/candidate-light.png`|
|candidate-03|candidate|Main nav gap|2px|normal|drift|T-1038|`shots/candidate-light.png`|
|candidate-04|candidate|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/candidate-light.png`|
|candidate-05|candidate|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/candidate-light.png`|
|candidate-06|candidate|Middle rail y|325|345|drift|T-1038|`shots/candidate-light.png`|
|candidate-07|candidate|Middle rail height|222|170|drift|T-1038|`shots/candidate-light.png`|
|candidate-08|candidate|Utility group x|969|1019|drift|T-1038|`shots/candidate-light.png`|
|candidate-09|candidate|Utility group width|228|178|drift|T-1038|`shots/candidate-light.png`|
|candidate-10|candidate|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/candidate-light.png`|
|card-01|card|Main nav x|345|322|drift|T-1038|`shots/card-light.png`|
|card-02|card|Main nav width|490|587|drift|T-1038|`shots/card-light.png`|
|card-03|card|Main nav gap|2px|normal|drift|T-1038|`shots/card-light.png`|
|card-04|card|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/card-light.png`|
|card-05|card|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/card-light.png`|
|card-06|card|Middle rail y|325|345|drift|T-1038|`shots/card-light.png`|
|card-07|card|Middle rail height|222|170|drift|T-1038|`shots/card-light.png`|
|card-08|card|Utility group x|969|1019|drift|T-1038|`shots/card-light.png`|
|card-09|card|Utility group width|228|178|drift|T-1038|`shots/card-light.png`|
|card-10|card|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/card-light.png`|
|`cardEnd`-01|`cardEnd`|Main nav x|345|322|drift|T-1038|`shots/cardEnd-light.png`|
|`cardEnd`-02|`cardEnd`|Main nav width|490|587|drift|T-1038|`shots/cardEnd-light.png`|
|`cardEnd`-03|`cardEnd`|Main nav gap|2px|normal|drift|T-1038|`shots/cardEnd-light.png`|
|`cardEnd`-04|`cardEnd`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/cardEnd-light.png`|
|`cardEnd`-05|`cardEnd`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/cardEnd-light.png`|
|`cardEnd`-06|`cardEnd`|Middle rail y|325|345|drift|T-1038|`shots/cardEnd-light.png`|
|`cardEnd`-07|`cardEnd`|Middle rail height|222|170|drift|T-1038|`shots/cardEnd-light.png`|
|`cardEnd`-08|`cardEnd`|Utility group x|969|1019|drift|T-1038|`shots/cardEnd-light.png`|
|`cardEnd`-09|`cardEnd`|Utility group width|228|178|drift|T-1038|`shots/cardEnd-light.png`|
|`cardEnd`-10|`cardEnd`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/cardEnd-light.png`|
|case-01|case|Main nav x|345|580|drift|T-1038|`shots/case-light.png`|
|case-02|case|Main nav width|490|71|drift|T-1038|`shots/case-light.png`|
|case-03|case|Main nav gap|2px|normal|drift|T-1038|`shots/case-light.png`|
|case-04|case|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Wiki|drift|T-1038|`shots/case-light.png`|
|case-05|case|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Documents|drift|T-1038|`shots/case-light.png`|
|case-06|case|Middle rail y|325|384|drift|T-1038|`shots/case-light.png`|
|case-07|case|Middle rail height|222|66|drift|T-1038|`shots/case-light.png`|
|case-08|case|Utility group x|969|1019|drift|T-1038|`shots/case-light.png`|
|case-09|case|Utility group width|228|178|drift|T-1038|`shots/case-light.png`|
|case-10|case|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/case-light.png`|
|change-01|change|Main nav x|345|439|drift|T-1038|`shots/change-light.png`|
|change-02|change|Main nav width|490|353|drift|T-1038|`shots/change-light.png`|
|change-03|change|Main nav gap|2px|normal|drift|T-1038|`shots/change-light.png`|
|change-04|change|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/change-light.png`|
|change-05|change|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/change-light.png`|
|change-06|change|Middle rail y|325|364|drift|T-1038|`shots/change-light.png`|
|change-07|change|Middle rail height|222|170|drift|T-1038|`shots/change-light.png`|
|change-08|change|Utility rail y|690|742|drift|T-1038|`shots/change-light.png`|
|change-09|change|Utility rail height|170|118|drift|T-1038|`shots/change-light.png`|
|change-10|change|Utility group x|969|1020|drift|T-1038|`shots/change-light.png`|
|change-11|change|Utility group width|228|178|drift|T-1038|`shots/change-light.png`|
|change-12|change|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/change-light.png`|
|choose-01|choose|Main nav x|345|322|drift|T-1038|`shots/choose-light.png`|
|choose-02|choose|Main nav width|490|587|drift|T-1038|`shots/choose-light.png`|
|choose-03|choose|Main nav gap|2px|normal|drift|T-1038|`shots/choose-light.png`|
|choose-04|choose|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/choose-light.png`|
|choose-05|choose|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/choose-light.png`|
|choose-06|choose|Middle rail y|325|345|drift|T-1038|`shots/choose-light.png`|
|choose-07|choose|Middle rail height|222|170|drift|T-1038|`shots/choose-light.png`|
|choose-08|choose|Utility group x|969|1019|drift|T-1038|`shots/choose-light.png`|
|choose-09|choose|Utility group width|228|178|drift|T-1038|`shots/choose-light.png`|
|choose-10|choose|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/choose-light.png`|
|church-01|church|Main nav x|345|322|drift|T-1038|`shots/church-light.png`|
|church-02|church|Main nav width|490|587|drift|T-1038|`shots/church-light.png`|
|church-03|church|Main nav gap|2px|normal|drift|T-1038|`shots/church-light.png`|
|church-04|church|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/church-light.png`|
|church-05|church|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/church-light.png`|
|church-06|church|Middle rail y|325|345|drift|T-1038|`shots/church-light.png`|
|church-07|church|Middle rail height|222|170|drift|T-1038|`shots/church-light.png`|
|church-08|church|Utility group x|969|1019|drift|T-1038|`shots/church-light.png`|
|church-09|church|Utility group width|228|178|drift|T-1038|`shots/church-light.png`|
|church-10|church|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/church-light.png`|
|churches-01|churches|Main nav x|345|442|drift|T-1038|`shots/churches-light.png`|
|churches-02|churches|Main nav width|490|353|drift|T-1038|`shots/churches-light.png`|
|churches-03|churches|Main nav gap|2px|normal|drift|T-1038|`shots/churches-light.png`|
|churches-04|churches|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/churches-light.png`|
|churches-05|churches|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/churches-light.png`|
|churches-06|churches|Middle rail y|325|364|drift|T-1038|`shots/churches-light.png`|
|churches-07|churches|Middle rail height|222|170|drift|T-1038|`shots/churches-light.png`|
|churches-08|churches|Utility rail y|690|742|drift|T-1038|`shots/churches-light.png`|
|churches-09|churches|Utility rail height|170|118|drift|T-1038|`shots/churches-light.png`|
|churches-10|churches|Utility group x|969|1027|drift|T-1038|`shots/churches-light.png`|
|churches-11|churches|Utility group width|228|178|drift|T-1038|`shots/churches-light.png`|
|churches-12|churches|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/churches-light.png`|
|citation-01|citation|Main nav x|345|329|drift|T-1038|`shots/citation-light.png`|
|citation-02|citation|Main nav width|490|587|drift|T-1038|`shots/citation-light.png`|
|citation-03|citation|Main nav gap|2px|normal|drift|T-1038|`shots/citation-light.png`|
|citation-04|citation|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/citation-light.png`|
|citation-05|citation|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/citation-light.png`|
|citation-06|citation|Middle rail y|325|345|drift|T-1038|`shots/citation-light.png`|
|citation-07|citation|Middle rail height|222|170|drift|T-1038|`shots/citation-light.png`|
|citation-08|citation|Utility group x|969|1034|drift|T-1038|`shots/citation-light.png`|
|citation-09|citation|Utility group width|228|178|drift|T-1038|`shots/citation-light.png`|
|citation-10|citation|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/citation-light.png`|
|`citationError`-01|`citationError`|Main nav x|345|329|drift|T-1038|`shots/citationError-light.png`|
|`citationError`-02|`citationError`|Main nav width|490|587|drift|T-1038|`shots/citationError-light.png`|
|`citationError`-03|`citationError`|Main nav gap|2px|normal|drift|T-1038|`shots/citationError-light.png`|
|`citationError`-04|`citationError`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/citationError-light.png`|
|`citationError`-05|`citationError`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/citationError-light.png`|
|`citationError`-06|`citationError`|Middle rail y|325|345|drift|T-1038|`shots/citationError-light.png`|
|`citationError`-07|`citationError`|Middle rail height|222|170|drift|T-1038|`shots/citationError-light.png`|
|`citationError`-08|`citationError`|Utility group x|969|1034|drift|T-1038|`shots/citationError-light.png`|
|`citationError`-09|`citationError`|Utility group width|228|178|drift|T-1038|`shots/citationError-light.png`|
|`citationError`-10|`citationError`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/citationError-light.png`|
|closed-01|closed|Main nav x|345|580|drift|T-1038|`shots/closed-light.png`|
|closed-02|closed|Main nav width|490|71|drift|T-1038|`shots/closed-light.png`|
|closed-03|closed|Main nav gap|2px|normal|drift|T-1038|`shots/closed-light.png`|
|closed-04|closed|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Wiki|drift|T-1038|`shots/closed-light.png`|
|closed-05|closed|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Documents|drift|T-1038|`shots/closed-light.png`|
|closed-06|closed|Middle rail y|325|384|drift|T-1038|`shots/closed-light.png`|
|closed-07|closed|Middle rail height|222|66|drift|T-1038|`shots/closed-light.png`|
|closed-08|closed|Utility group x|969|1019|drift|T-1038|`shots/closed-light.png`|
|closed-09|closed|Utility group width|228|178|drift|T-1038|`shots/closed-light.png`|
|closed-10|closed|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/closed-light.png`|
|compare-01|compare|Main nav x|345|322|drift|T-1038|`shots/compare-light.png`|
|compare-02|compare|Main nav width|490|587|drift|T-1038|`shots/compare-light.png`|
|compare-03|compare|Main nav gap|2px|normal|drift|T-1038|`shots/compare-light.png`|
|compare-04|compare|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/compare-light.png`|
|compare-05|compare|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/compare-light.png`|
|compare-06|compare|Middle rail y|325|345|drift|T-1038|`shots/compare-light.png`|
|compare-07|compare|Middle rail height|222|170|drift|T-1038|`shots/compare-light.png`|
|compare-08|compare|Utility group x|969|1019|drift|T-1038|`shots/compare-light.png`|
|compare-09|compare|Utility group width|228|178|drift|T-1038|`shots/compare-light.png`|
|compare-10|compare|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/compare-light.png`|
|compose-01|compose|Main nav x|345|322|drift|T-1038|`shots/compose-light.png`|
|compose-02|compose|Main nav width|490|587|drift|T-1038|`shots/compose-light.png`|
|compose-03|compose|Main nav gap|2px|normal|drift|T-1038|`shots/compose-light.png`|
|compose-04|compose|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/compose-light.png`|
|compose-05|compose|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/compose-light.png`|
|compose-06|compose|Middle rail y|325|345|drift|T-1038|`shots/compose-light.png`|
|compose-07|compose|Middle rail height|222|170|drift|T-1038|`shots/compose-light.png`|
|compose-08|compose|Utility group x|969|1019|drift|T-1038|`shots/compose-light.png`|
|compose-09|compose|Utility group width|228|178|drift|T-1038|`shots/compose-light.png`|
|compose-10|compose|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/compose-light.png`|
|confirm-01|confirm|Main nav x|345|322|drift|T-1038|`shots/confirm-light.png`|
|confirm-02|confirm|Main nav width|490|587|drift|T-1038|`shots/confirm-light.png`|
|confirm-03|confirm|Main nav gap|2px|normal|drift|T-1038|`shots/confirm-light.png`|
|confirm-04|confirm|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/confirm-light.png`|
|confirm-05|confirm|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/confirm-light.png`|
|confirm-06|confirm|Middle rail y|325|345|drift|T-1038|`shots/confirm-light.png`|
|confirm-07|confirm|Middle rail height|222|170|drift|T-1038|`shots/confirm-light.png`|
|confirm-08|confirm|Utility group x|969|1019|drift|T-1038|`shots/confirm-light.png`|
|confirm-09|confirm|Utility group width|228|178|drift|T-1038|`shots/confirm-light.png`|
|confirm-10|confirm|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/confirm-light.png`|
|conversation-01|conversation|Main nav x|345|439|drift|T-1038|`shots/conversation-light.png`|
|conversation-02|conversation|Main nav width|490|353|drift|T-1038|`shots/conversation-light.png`|
|conversation-03|conversation|Main nav gap|2px|normal|drift|T-1038|`shots/conversation-light.png`|
|conversation-04|conversation|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/conversation-light.png`|
|conversation-05|conversation|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/conversation-light.png`|
|conversation-06|conversation|Middle rail y|325|364|drift|T-1038|`shots/conversation-light.png`|
|conversation-07|conversation|Middle rail height|222|170|drift|T-1038|`shots/conversation-light.png`|
|conversation-08|conversation|Utility rail y|690|742|drift|T-1038|`shots/conversation-light.png`|
|conversation-09|conversation|Utility rail height|170|118|drift|T-1038|`shots/conversation-light.png`|
|conversation-10|conversation|Utility group x|969|1020|drift|T-1038|`shots/conversation-light.png`|
|conversation-11|conversation|Utility group width|228|178|drift|T-1038|`shots/conversation-light.png`|
|conversation-12|conversation|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/conversation-light.png`|
|copies-01|copies|Main nav x|345|322|drift|T-1038|`shots/copies-light.png`|
|copies-02|copies|Main nav width|490|587|drift|T-1038|`shots/copies-light.png`|
|copies-03|copies|Main nav gap|2px|normal|drift|T-1038|`shots/copies-light.png`|
|copies-04|copies|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/copies-light.png`|
|copies-05|copies|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/copies-light.png`|
|copies-06|copies|Middle rail y|325|345|drift|T-1038|`shots/copies-light.png`|
|copies-07|copies|Middle rail height|222|170|drift|T-1038|`shots/copies-light.png`|
|copies-08|copies|Utility group x|969|1019|drift|T-1038|`shots/copies-light.png`|
|copies-09|copies|Utility group width|228|178|drift|T-1038|`shots/copies-light.png`|
|copies-10|copies|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/copies-light.png`|
|`copiesEnd`-01|`copiesEnd`|Main nav x|345|322|drift|T-1038|`shots/copiesEnd-light.png`|
|`copiesEnd`-02|`copiesEnd`|Main nav width|490|587|drift|T-1038|`shots/copiesEnd-light.png`|
|`copiesEnd`-03|`copiesEnd`|Main nav gap|2px|normal|drift|T-1038|`shots/copiesEnd-light.png`|
|`copiesEnd`-04|`copiesEnd`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/copiesEnd-light.png`|
|`copiesEnd`-05|`copiesEnd`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/copiesEnd-light.png`|
|`copiesEnd`-06|`copiesEnd`|Middle rail y|325|345|drift|T-1038|`shots/copiesEnd-light.png`|
|`copiesEnd`-07|`copiesEnd`|Middle rail height|222|170|drift|T-1038|`shots/copiesEnd-light.png`|
|`copiesEnd`-08|`copiesEnd`|Utility group x|969|1019|drift|T-1038|`shots/copiesEnd-light.png`|
|`copiesEnd`-09|`copiesEnd`|Utility group width|228|178|drift|T-1038|`shots/copiesEnd-light.png`|
|`copiesEnd`-10|`copiesEnd`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/copiesEnd-light.png`|
|correct-01|correct|Main nav x|345|439|drift|T-1038|`shots/correct-light.png`|
|correct-02|correct|Main nav width|490|353|drift|T-1038|`shots/correct-light.png`|
|correct-03|correct|Main nav gap|2px|normal|drift|T-1038|`shots/correct-light.png`|
|correct-04|correct|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/correct-light.png`|
|correct-05|correct|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/correct-light.png`|
|correct-06|correct|Middle rail y|325|364|drift|T-1038|`shots/correct-light.png`|
|correct-07|correct|Middle rail height|222|170|drift|T-1038|`shots/correct-light.png`|
|correct-08|correct|Utility rail y|690|742|drift|T-1038|`shots/correct-light.png`|
|correct-09|correct|Utility rail height|170|118|drift|T-1038|`shots/correct-light.png`|
|correct-10|correct|Utility group x|969|1020|drift|T-1038|`shots/correct-light.png`|
|correct-11|correct|Utility group width|228|178|drift|T-1038|`shots/correct-light.png`|
|correct-12|correct|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/correct-light.png`|
|csv-01|csv|Main nav x|345|439|drift|T-1038|`shots/csv-light.png`|
|csv-02|csv|Main nav width|490|353|drift|T-1038|`shots/csv-light.png`|
|csv-03|csv|Main nav gap|2px|normal|drift|T-1038|`shots/csv-light.png`|
|csv-04|csv|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/csv-light.png`|
|csv-05|csv|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/csv-light.png`|
|csv-06|csv|Middle rail y|325|364|drift|T-1038|`shots/csv-light.png`|
|csv-07|csv|Middle rail height|222|170|drift|T-1038|`shots/csv-light.png`|
|csv-08|csv|Utility rail y|690|742|drift|T-1038|`shots/csv-light.png`|
|csv-09|csv|Utility rail height|170|118|drift|T-1038|`shots/csv-light.png`|
|csv-10|csv|Utility group x|969|1020|drift|T-1038|`shots/csv-light.png`|
|csv-11|csv|Utility group width|228|178|drift|T-1038|`shots/csv-light.png`|
|csv-12|csv|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/csv-light.png`|
|`currentCriteria`-01|`currentCriteria`|Main nav x|345|329|drift|T-1038|`shots/currentCriteria-light.png`|
|`currentCriteria`-02|`currentCriteria`|Main nav width|490|587|drift|T-1038|`shots/currentCriteria-light.png`|
|`currentCriteria`-03|`currentCriteria`|Main nav gap|2px|normal|drift|T-1038|`shots/currentCriteria-light.png`|
|`currentCriteria`-04|`currentCriteria`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/currentCriteria-light.png`|
|`currentCriteria`-05|`currentCriteria`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/currentCriteria-light.png`|
|`currentCriteria`-06|`currentCriteria`|Middle rail y|325|345|drift|T-1038|`shots/currentCriteria-light.png`|
|`currentCriteria`-07|`currentCriteria`|Middle rail height|222|170|drift|T-1038|`shots/currentCriteria-light.png`|
|`currentCriteria`-08|`currentCriteria`|Utility group x|969|1034|drift|T-1038|`shots/currentCriteria-light.png`|
|`currentCriteria`-09|`currentCriteria`|Utility group width|228|178|drift|T-1038|`shots/currentCriteria-light.png`|
|`currentCriteria`-10|`currentCriteria`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/currentCriteria-light.png`|
|`currentEnd`-01|`currentEnd`|Main nav x|345|329|drift|T-1038|`shots/currentEnd-light.png`|
|`currentEnd`-02|`currentEnd`|Main nav width|490|587|drift|T-1038|`shots/currentEnd-light.png`|
|`currentEnd`-03|`currentEnd`|Main nav gap|2px|normal|drift|T-1038|`shots/currentEnd-light.png`|
|`currentEnd`-04|`currentEnd`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/currentEnd-light.png`|
|`currentEnd`-05|`currentEnd`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/currentEnd-light.png`|
|`currentEnd`-06|`currentEnd`|Middle rail y|325|345|drift|T-1038|`shots/currentEnd-light.png`|
|`currentEnd`-07|`currentEnd`|Middle rail height|222|170|drift|T-1038|`shots/currentEnd-light.png`|
|`currentEnd`-08|`currentEnd`|Utility group x|969|1034|drift|T-1038|`shots/currentEnd-light.png`|
|`currentEnd`-09|`currentEnd`|Utility group width|228|178|drift|T-1038|`shots/currentEnd-light.png`|
|`currentEnd`-10|`currentEnd`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/currentEnd-light.png`|
|`currentMember`-01|`currentMember`|Main nav x|345|386|drift|T-1038|`shots/currentMember-light.png`|
|`currentMember`-02|`currentMember`|Main nav gap|2px|normal|drift|T-1038|`shots/currentMember-light.png`|
|`currentMember`-03|`currentMember`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Documents|drift|T-1038|`shots/currentMember-light.png`|
|`currentMember`-04|`currentMember`|Middle rail y|325|364|drift|T-1038|`shots/currentMember-light.png`|
|`currentMember`-05|`currentMember`|Middle rail height|222|118|drift|T-1038|`shots/currentMember-light.png`|
|`currentMember`-06|`currentMember`|Utility group x|969|1051|drift|T-1038|`shots/currentMember-light.png`|
|`currentMember`-07|`currentMember`|Utility group width|228|178|drift|T-1038|`shots/currentMember-light.png`|
|`currentMember`-08|`currentMember`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/currentMember-light.png`|
|date-01|date|Main nav x|345|322|drift|T-1038|`shots/date-light.png`|
|date-02|date|Main nav width|490|587|drift|T-1038|`shots/date-light.png`|
|date-03|date|Main nav gap|2px|normal|drift|T-1038|`shots/date-light.png`|
|date-04|date|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/date-light.png`|
|date-05|date|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/date-light.png`|
|date-06|date|Middle rail y|325|345|drift|T-1038|`shots/date-light.png`|
|date-07|date|Middle rail height|222|170|drift|T-1038|`shots/date-light.png`|
|date-08|date|Utility group x|969|1019|drift|T-1038|`shots/date-light.png`|
|date-09|date|Utility group width|228|178|drift|T-1038|`shots/date-light.png`|
|date-10|date|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/date-light.png`|
|declare-01|declare|Main nav x|345|322|drift|T-1038|`shots/declare-light.png`|
|declare-02|declare|Main nav width|490|587|drift|T-1038|`shots/declare-light.png`|
|declare-03|declare|Main nav gap|2px|normal|drift|T-1038|`shots/declare-light.png`|
|declare-04|declare|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/declare-light.png`|
|declare-05|declare|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/declare-light.png`|
|declare-06|declare|Middle rail y|325|345|drift|T-1038|`shots/declare-light.png`|
|declare-07|declare|Middle rail height|222|170|drift|T-1038|`shots/declare-light.png`|
|declare-08|declare|Utility group x|969|1019|drift|T-1038|`shots/declare-light.png`|
|declare-09|declare|Utility group width|228|178|drift|T-1038|`shots/declare-light.png`|
|declare-10|declare|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/declare-light.png`|
|decline-01|decline|Main nav x|345|443|drift|T-1038|`shots/decline-light.png`|
|decline-02|decline|Main nav width|490|353|drift|T-1038|`shots/decline-light.png`|
|decline-03|decline|Main nav gap|2px|normal|drift|T-1038|`shots/decline-light.png`|
|decline-04|decline|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/decline-light.png`|
|decline-05|decline|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/decline-light.png`|
|decline-06|decline|Middle rail y|325|364|drift|T-1038|`shots/decline-light.png`|
|decline-07|decline|Middle rail height|222|170|drift|T-1038|`shots/decline-light.png`|
|decline-08|decline|Utility rail y|690|742|drift|T-1038|`shots/decline-light.png`|
|decline-09|decline|Utility rail height|170|118|drift|T-1038|`shots/decline-light.png`|
|decline-10|decline|Utility group x|969|1028|drift|T-1038|`shots/decline-light.png`|
|decline-11|decline|Utility group width|228|178|drift|T-1038|`shots/decline-light.png`|
|decline-12|decline|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/decline-light.png`|
|delete-01|delete|Main nav x|345|322|drift|T-1038|`shots/delete-light.png`|
|delete-02|delete|Main nav width|490|587|drift|T-1038|`shots/delete-light.png`|
|delete-03|delete|Main nav gap|2px|normal|drift|T-1038|`shots/delete-light.png`|
|delete-04|delete|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/delete-light.png`|
|delete-05|delete|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/delete-light.png`|
|delete-06|delete|Middle rail y|325|345|drift|T-1038|`shots/delete-light.png`|
|delete-07|delete|Middle rail height|222|170|drift|T-1038|`shots/delete-light.png`|
|delete-08|delete|Utility group x|969|1019|drift|T-1038|`shots/delete-light.png`|
|delete-09|delete|Utility group width|228|178|drift|T-1038|`shots/delete-light.png`|
|delete-10|delete|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/delete-light.png`|
|denied-01|denied|Main nav x|345|439|drift|T-1038|`shots/denied-light.png`|
|denied-02|denied|Main nav width|490|353|drift|T-1038|`shots/denied-light.png`|
|denied-03|denied|Main nav gap|2px|normal|drift|T-1038|`shots/denied-light.png`|
|denied-04|denied|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/denied-light.png`|
|denied-05|denied|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/denied-light.png`|
|denied-06|denied|Middle rail y|325|364|drift|T-1038|`shots/denied-light.png`|
|denied-07|denied|Middle rail height|222|170|drift|T-1038|`shots/denied-light.png`|
|denied-08|denied|Utility rail y|690|742|drift|T-1038|`shots/denied-light.png`|
|denied-09|denied|Utility rail height|170|118|drift|T-1038|`shots/denied-light.png`|
|denied-10|denied|Utility group x|969|1020|drift|T-1038|`shots/denied-light.png`|
|denied-11|denied|Utility group width|228|178|drift|T-1038|`shots/denied-light.png`|
|denied-12|denied|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/denied-light.png`|
|`deniedDoc`-01|`deniedDoc`|Main nav x|345|378|drift|T-1038|`shots/deniedDoc-light.png`|
|`deniedDoc`-02|`deniedDoc`|Main nav gap|2px|normal|drift|T-1038|`shots/deniedDoc-light.png`|
|`deniedDoc`-03|`deniedDoc`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Documents|drift|T-1038|`shots/deniedDoc-light.png`|
|`deniedDoc`-04|`deniedDoc`|Middle rail y|325|364|drift|T-1038|`shots/deniedDoc-light.png`|
|`deniedDoc`-05|`deniedDoc`|Middle rail height|222|118|drift|T-1038|`shots/deniedDoc-light.png`|
|`deniedDoc`-06|`deniedDoc`|Utility group x|969|1036|drift|T-1038|`shots/deniedDoc-light.png`|
|`deniedDoc`-07|`deniedDoc`|Utility group width|228|178|drift|T-1038|`shots/deniedDoc-light.png`|
|`deniedDoc`-08|`deniedDoc`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/deniedDoc-light.png`|
|`deniedEnroll`-01|`deniedEnroll`|Main nav x|345|445|drift|T-1038|`shots/deniedEnroll-light.png`|
|`deniedEnroll`-02|`deniedEnroll`|Main nav width|490|353|drift|T-1038|`shots/deniedEnroll-light.png`|
|`deniedEnroll`-03|`deniedEnroll`|Main nav gap|2px|normal|drift|T-1038|`shots/deniedEnroll-light.png`|
|`deniedEnroll`-04|`deniedEnroll`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/deniedEnroll-light.png`|
|`deniedEnroll`-05|`deniedEnroll`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/deniedEnroll-light.png`|
|`deniedEnroll`-06|`deniedEnroll`|Middle rail y|325|364|drift|T-1038|`shots/deniedEnroll-light.png`|
|`deniedEnroll`-07|`deniedEnroll`|Middle rail height|222|170|drift|T-1038|`shots/deniedEnroll-light.png`|
|`deniedEnroll`-08|`deniedEnroll`|Utility rail y|690|742|drift|T-1038|`shots/deniedEnroll-light.png`|
|`deniedEnroll`-09|`deniedEnroll`|Utility rail height|170|118|drift|T-1038|`shots/deniedEnroll-light.png`|
|`deniedEnroll`-10|`deniedEnroll`|Utility group x|969|1032|drift|T-1038|`shots/deniedEnroll-light.png`|
|`deniedEnroll`-11|`deniedEnroll`|Utility group width|228|178|drift|T-1038|`shots/deniedEnroll-light.png`|
|`deniedEnroll`-12|`deniedEnroll`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/deniedEnroll-light.png`|
|`deniedProgram`-01|`deniedProgram`|Main nav x|345|445|drift|T-1038|`shots/deniedProgram-light.png`|
|`deniedProgram`-02|`deniedProgram`|Main nav width|490|353|drift|T-1038|`shots/deniedProgram-light.png`|
|`deniedProgram`-03|`deniedProgram`|Main nav gap|2px|normal|drift|T-1038|`shots/deniedProgram-light.png`|
|`deniedProgram`-04|`deniedProgram`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/deniedProgram-light.png`|
|`deniedProgram`-05|`deniedProgram`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/deniedProgram-light.png`|
|`deniedProgram`-06|`deniedProgram`|Middle rail y|325|364|drift|T-1038|`shots/deniedProgram-light.png`|
|`deniedProgram`-07|`deniedProgram`|Middle rail height|222|170|drift|T-1038|`shots/deniedProgram-light.png`|
|`deniedProgram`-08|`deniedProgram`|Utility rail y|690|742|drift|T-1038|`shots/deniedProgram-light.png`|
|`deniedProgram`-09|`deniedProgram`|Utility rail height|170|118|drift|T-1038|`shots/deniedProgram-light.png`|
|`deniedProgram`-10|`deniedProgram`|Utility group x|969|1032|drift|T-1038|`shots/deniedProgram-light.png`|
|`deniedProgram`-11|`deniedProgram`|Utility group width|228|178|drift|T-1038|`shots/deniedProgram-light.png`|
|`deniedProgram`-12|`deniedProgram`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/deniedProgram-light.png`|
|`deniedReview`-01|`deniedReview`|Main nav x|345|445|drift|T-1038|`shots/deniedReview-light.png`|
|`deniedReview`-02|`deniedReview`|Main nav width|490|353|drift|T-1038|`shots/deniedReview-light.png`|
|`deniedReview`-03|`deniedReview`|Main nav gap|2px|normal|drift|T-1038|`shots/deniedReview-light.png`|
|`deniedReview`-04|`deniedReview`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/deniedReview-light.png`|
|`deniedReview`-05|`deniedReview`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/deniedReview-light.png`|
|`deniedReview`-06|`deniedReview`|Middle rail y|325|364|drift|T-1038|`shots/deniedReview-light.png`|
|`deniedReview`-07|`deniedReview`|Middle rail height|222|170|drift|T-1038|`shots/deniedReview-light.png`|
|`deniedReview`-08|`deniedReview`|Utility rail y|690|742|drift|T-1038|`shots/deniedReview-light.png`|
|`deniedReview`-09|`deniedReview`|Utility rail height|170|118|drift|T-1038|`shots/deniedReview-light.png`|
|`deniedReview`-10|`deniedReview`|Utility group x|969|1032|drift|T-1038|`shots/deniedReview-light.png`|
|`deniedReview`-11|`deniedReview`|Utility group width|228|178|drift|T-1038|`shots/deniedReview-light.png`|
|`deniedReview`-12|`deniedReview`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/deniedReview-light.png`|
|`deniedRun`-01|`deniedRun`|Main nav x|345|322|drift|T-1038|`shots/deniedRun-light.png`|
|`deniedRun`-02|`deniedRun`|Main nav width|490|587|drift|T-1038|`shots/deniedRun-light.png`|
|`deniedRun`-03|`deniedRun`|Main nav gap|2px|normal|drift|T-1038|`shots/deniedRun-light.png`|
|`deniedRun`-04|`deniedRun`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/deniedRun-light.png`|
|`deniedRun`-05|`deniedRun`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/deniedRun-light.png`|
|`deniedRun`-06|`deniedRun`|Middle rail y|325|345|drift|T-1038|`shots/deniedRun-light.png`|
|`deniedRun`-07|`deniedRun`|Middle rail height|222|170|drift|T-1038|`shots/deniedRun-light.png`|
|`deniedRun`-08|`deniedRun`|Utility group x|969|1019|drift|T-1038|`shots/deniedRun-light.png`|
|`deniedRun`-09|`deniedRun`|Utility group width|228|178|drift|T-1038|`shots/deniedRun-light.png`|
|`deniedRun`-10|`deniedRun`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/deniedRun-light.png`|
|details-01|details|Main nav x|345|453|drift|T-1038|`shots/details-light.png`|
|details-02|details|Main nav width|490|353|drift|T-1038|`shots/details-light.png`|
|details-03|details|Main nav gap|2px|normal|drift|T-1038|`shots/details-light.png`|
|details-04|details|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/details-light.png`|
|details-05|details|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/details-light.png`|
|details-06|details|Middle rail y|325|364|drift|T-1038|`shots/details-light.png`|
|details-07|details|Middle rail height|222|170|drift|T-1038|`shots/details-light.png`|
|details-08|details|Utility rail y|690|742|drift|T-1038|`shots/details-light.png`|
|details-09|details|Utility rail height|170|118|drift|T-1038|`shots/details-light.png`|
|details-10|details|Utility group x|969|1048|drift|T-1038|`shots/details-light.png`|
|details-11|details|Utility group width|228|178|drift|T-1038|`shots/details-light.png`|
|details-12|details|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/details-light.png`|
|director-01|director|Main nav x|345|453|drift|T-1038|`shots/director-light.png`|
|director-02|director|Main nav width|490|353|drift|T-1038|`shots/director-light.png`|
|director-03|director|Main nav gap|2px|normal|drift|T-1038|`shots/director-light.png`|
|director-04|director|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/director-light.png`|
|director-05|director|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/director-light.png`|
|director-06|director|Middle rail y|325|364|drift|T-1038|`shots/director-light.png`|
|director-07|director|Middle rail height|222|170|drift|T-1038|`shots/director-light.png`|
|director-08|director|Utility rail y|690|742|drift|T-1038|`shots/director-light.png`|
|director-09|director|Utility rail height|170|118|drift|T-1038|`shots/director-light.png`|
|director-10|director|Utility group x|969|1048|drift|T-1038|`shots/director-light.png`|
|director-11|director|Utility group width|228|178|drift|T-1038|`shots/director-light.png`|
|director-12|director|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/director-light.png`|
|`disco2`-01|`disco2`|Main nav x|345|492|drift|T-1038|`shots/disco2-light.png`|
|`disco2`-02|`disco2`|Main nav width|490|249|drift|T-1038|`shots/disco2-light.png`|
|`disco2`-03|`disco2`|Main nav gap|2px|normal|drift|T-1038|`shots/disco2-light.png`|
|`disco2`-04|`disco2`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Home, Wiki, Documents|drift|T-1038|`shots/disco2-light.png`|
|`disco2`-05|`disco2`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|People, Meetings, Messages, Tasks, Ministries, Launch, Plant Intelligence|drift|T-1038|`shots/disco2-light.png`|
|`disco2`-06|`disco2`|Middle rail y|325|267|drift|T-1038|`shots/disco2-light.png`|
|`disco2`-07|`disco2`|Middle rail height|222|378|drift|T-1038|`shots/disco2-light.png`|
|`disco2`-08|`disco2`|Utility group x|969|1021|drift|T-1038|`shots/disco2-light.png`|
|`disco2`-09|`disco2`|Utility group width|228|178|drift|T-1038|`shots/disco2-light.png`|
|`disco2`-10|`disco2`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/disco2-light.png`|
|discovery-01|discovery|Main nav x|345|503|drift|T-1038|`shots/discovery-light.png`|
|discovery-02|discovery|Main nav width|490|249|drift|T-1038|`shots/discovery-light.png`|
|discovery-03|discovery|Main nav gap|2px|normal|drift|T-1038|`shots/discovery-light.png`|
|discovery-04|discovery|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Home, Wiki, Documents|drift|T-1038|`shots/discovery-light.png`|
|discovery-05|discovery|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|People, Meetings, Messages, Tasks, Ministries, Launch, Plant Intelligence|drift|T-1038|`shots/discovery-light.png`|
|discovery-06|discovery|Middle rail y|325|267|drift|T-1038|`shots/discovery-light.png`|
|discovery-07|discovery|Middle rail height|222|378|drift|T-1038|`shots/discovery-light.png`|
|discovery-08|discovery|Utility group x|969|1044|drift|T-1038|`shots/discovery-light.png`|
|discovery-09|discovery|Utility group width|228|178|drift|T-1038|`shots/discovery-light.png`|
|discovery-10|discovery|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/discovery-light.png`|
|`discoveryEnd`-01|`discoveryEnd`|Main nav x|345|503|drift|T-1038|`shots/discoveryEnd-light.png`|
|`discoveryEnd`-02|`discoveryEnd`|Main nav width|490|249|drift|T-1038|`shots/discoveryEnd-light.png`|
|`discoveryEnd`-03|`discoveryEnd`|Main nav gap|2px|normal|drift|T-1038|`shots/discoveryEnd-light.png`|
|`discoveryEnd`-04|`discoveryEnd`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Home, Wiki, Documents|drift|T-1038|`shots/discoveryEnd-light.png`|
|`discoveryEnd`-05|`discoveryEnd`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|People, Meetings, Messages, Tasks, Ministries, Launch, Plant Intelligence|drift|T-1038|`shots/discoveryEnd-light.png`|
|`discoveryEnd`-06|`discoveryEnd`|Middle rail y|325|267|drift|T-1038|`shots/discoveryEnd-light.png`|
|`discoveryEnd`-07|`discoveryEnd`|Middle rail height|222|378|drift|T-1038|`shots/discoveryEnd-light.png`|
|`discoveryEnd`-08|`discoveryEnd`|Utility group x|969|1044|drift|T-1038|`shots/discoveryEnd-light.png`|
|`discoveryEnd`-09|`discoveryEnd`|Utility group width|228|178|drift|T-1038|`shots/discoveryEnd-light.png`|
|`discoveryEnd`-10|`discoveryEnd`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/discoveryEnd-light.png`|
|`discoveryWiki`-01|`discoveryWiki`|Main nav x|345|478|drift|T-1038|`shots/discoveryWiki-light.png`|
|`discoveryWiki`-02|`discoveryWiki`|Main nav width|490|249|drift|T-1038|`shots/discoveryWiki-light.png`|
|`discoveryWiki`-03|`discoveryWiki`|Main nav gap|2px|normal|drift|T-1038|`shots/discoveryWiki-light.png`|
|`discoveryWiki`-04|`discoveryWiki`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Home, Wiki, Documents|drift|T-1038|`shots/discoveryWiki-light.png`|
|`discoveryWiki`-05|`discoveryWiki`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|People, Meetings, Messages, Tasks, Ministries, Launch, Plant Intelligence|drift|T-1038|`shots/discoveryWiki-light.png`|
|`discoveryWiki`-06|`discoveryWiki`|Middle rail y|325|267|drift|T-1038|`shots/discoveryWiki-light.png`|
|`discoveryWiki`-07|`discoveryWiki`|Middle rail height|222|378|drift|T-1038|`shots/discoveryWiki-light.png`|
|`discoveryWiki`-08|`discoveryWiki`|Utility group x|969|994|drift|T-1038|`shots/discoveryWiki-light.png`|
|`docsEnd`-01|`docsEnd`|Main nav x|345|322|drift|T-1038|`shots/docsEnd-light.png`|
|`docsEnd`-02|`docsEnd`|Main nav width|490|587|drift|T-1038|`shots/docsEnd-light.png`|
|`docsEnd`-03|`docsEnd`|Main nav gap|2px|normal|drift|T-1038|`shots/docsEnd-light.png`|
|`docsEnd`-04|`docsEnd`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/docsEnd-light.png`|
|`docsEnd`-05|`docsEnd`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/docsEnd-light.png`|
|`docsEnd`-06|`docsEnd`|Middle rail y|325|345|drift|T-1038|`shots/docsEnd-light.png`|
|`docsEnd`-07|`docsEnd`|Middle rail height|222|170|drift|T-1038|`shots/docsEnd-light.png`|
|`docsEnd`-08|`docsEnd`|Utility group x|969|1019|drift|T-1038|`shots/docsEnd-light.png`|
|`docsEnd`-09|`docsEnd`|Utility group width|228|178|drift|T-1038|`shots/docsEnd-light.png`|
|`docsEnd`-10|`docsEnd`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/docsEnd-light.png`|
|docsempty-01|docsempty|Main nav x|345|322|drift|T-1038|`shots/docsempty-light.png`|
|docsempty-02|docsempty|Main nav width|490|587|drift|T-1038|`shots/docsempty-light.png`|
|docsempty-03|docsempty|Main nav gap|2px|normal|drift|T-1038|`shots/docsempty-light.png`|
|docsempty-04|docsempty|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/docsempty-light.png`|
|docsempty-05|docsempty|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/docsempty-light.png`|
|docsempty-06|docsempty|Middle rail y|325|345|drift|T-1038|`shots/docsempty-light.png`|
|docsempty-07|docsempty|Middle rail height|222|170|drift|T-1038|`shots/docsempty-light.png`|
|docsempty-08|docsempty|Utility group x|969|1019|drift|T-1038|`shots/docsempty-light.png`|
|docsempty-09|docsempty|Utility group width|228|178|drift|T-1038|`shots/docsempty-light.png`|
|docsempty-10|docsempty|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/docsempty-light.png`|
|dup-01|dup|Main nav x|345|439|drift|T-1038|`shots/dup-light.png`|
|dup-02|dup|Main nav width|490|353|drift|T-1038|`shots/dup-light.png`|
|dup-03|dup|Main nav gap|2px|normal|drift|T-1038|`shots/dup-light.png`|
|dup-04|dup|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/dup-light.png`|
|dup-05|dup|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/dup-light.png`|
|dup-06|dup|Middle rail y|325|364|drift|T-1038|`shots/dup-light.png`|
|dup-07|dup|Middle rail height|222|170|drift|T-1038|`shots/dup-light.png`|
|dup-08|dup|Utility rail y|690|742|drift|T-1038|`shots/dup-light.png`|
|dup-09|dup|Utility rail height|170|118|drift|T-1038|`shots/dup-light.png`|
|dup-10|dup|Utility group x|969|1020|drift|T-1038|`shots/dup-light.png`|
|dup-11|dup|Utility group width|228|178|drift|T-1038|`shots/dup-light.png`|
|dup-12|dup|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/dup-light.png`|
|`dupBlocked`-01|`dupBlocked`|Main nav x|345|446|drift|T-1038|`shots/dupBlocked-light.png`|
|`dupBlocked`-02|`dupBlocked`|Main nav width|490|353|drift|T-1038|`shots/dupBlocked-light.png`|
|`dupBlocked`-03|`dupBlocked`|Main nav gap|2px|normal|drift|T-1038|`shots/dupBlocked-light.png`|
|`dupBlocked`-04|`dupBlocked`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/dupBlocked-light.png`|
|`dupBlocked`-05|`dupBlocked`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/dupBlocked-light.png`|
|`dupBlocked`-06|`dupBlocked`|Middle rail y|325|364|drift|T-1038|`shots/dupBlocked-light.png`|
|`dupBlocked`-07|`dupBlocked`|Middle rail height|222|170|drift|T-1038|`shots/dupBlocked-light.png`|
|`dupBlocked`-08|`dupBlocked`|Utility rail y|690|742|drift|T-1038|`shots/dupBlocked-light.png`|
|`dupBlocked`-09|`dupBlocked`|Utility rail height|170|118|drift|T-1038|`shots/dupBlocked-light.png`|
|`dupBlocked`-10|`dupBlocked`|Utility group x|969|1035|drift|T-1038|`shots/dupBlocked-light.png`|
|`dupBlocked`-11|`dupBlocked`|Utility group width|228|178|drift|T-1038|`shots/dupBlocked-light.png`|
|`dupBlocked`-12|`dupBlocked`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/dupBlocked-light.png`|
|`dupCompare`-01|`dupCompare`|Main nav x|345|446|drift|T-1038|`shots/dupCompare-light.png`|
|`dupCompare`-02|`dupCompare`|Main nav width|490|353|drift|T-1038|`shots/dupCompare-light.png`|
|`dupCompare`-03|`dupCompare`|Main nav gap|2px|normal|drift|T-1038|`shots/dupCompare-light.png`|
|`dupCompare`-04|`dupCompare`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/dupCompare-light.png`|
|`dupCompare`-05|`dupCompare`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/dupCompare-light.png`|
|`dupCompare`-06|`dupCompare`|Middle rail y|325|364|drift|T-1038|`shots/dupCompare-light.png`|
|`dupCompare`-07|`dupCompare`|Middle rail height|222|170|drift|T-1038|`shots/dupCompare-light.png`|
|`dupCompare`-08|`dupCompare`|Utility rail y|690|742|drift|T-1038|`shots/dupCompare-light.png`|
|`dupCompare`-09|`dupCompare`|Utility rail height|170|118|drift|T-1038|`shots/dupCompare-light.png`|
|`dupCompare`-10|`dupCompare`|Utility group x|969|1035|drift|T-1038|`shots/dupCompare-light.png`|
|`dupCompare`-11|`dupCompare`|Utility group width|228|178|drift|T-1038|`shots/dupCompare-light.png`|
|`dupCompare`-12|`dupCompare`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/dupCompare-light.png`|
|`dupEqual`-01|`dupEqual`|Main nav x|345|446|drift|T-1038|`shots/dupEqual-light.png`|
|`dupEqual`-02|`dupEqual`|Main nav width|490|353|drift|T-1038|`shots/dupEqual-light.png`|
|`dupEqual`-03|`dupEqual`|Main nav gap|2px|normal|drift|T-1038|`shots/dupEqual-light.png`|
|`dupEqual`-04|`dupEqual`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/dupEqual-light.png`|
|`dupEqual`-05|`dupEqual`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/dupEqual-light.png`|
|`dupEqual`-06|`dupEqual`|Middle rail y|325|364|drift|T-1038|`shots/dupEqual-light.png`|
|`dupEqual`-07|`dupEqual`|Middle rail height|222|170|drift|T-1038|`shots/dupEqual-light.png`|
|`dupEqual`-08|`dupEqual`|Utility rail y|690|742|drift|T-1038|`shots/dupEqual-light.png`|
|`dupEqual`-09|`dupEqual`|Utility rail height|170|118|drift|T-1038|`shots/dupEqual-light.png`|
|`dupEqual`-10|`dupEqual`|Utility group x|969|1035|drift|T-1038|`shots/dupEqual-light.png`|
|`dupEqual`-11|`dupEqual`|Utility group width|228|178|drift|T-1038|`shots/dupEqual-light.png`|
|`dupEqual`-12|`dupEqual`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/dupEqual-light.png`|
|`dupError`-01|`dupError`|Main nav x|345|446|drift|T-1038|`shots/dupError-light.png`|
|`dupError`-02|`dupError`|Main nav width|490|353|drift|T-1038|`shots/dupError-light.png`|
|`dupError`-03|`dupError`|Main nav gap|2px|normal|drift|T-1038|`shots/dupError-light.png`|
|`dupError`-04|`dupError`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/dupError-light.png`|
|`dupError`-05|`dupError`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/dupError-light.png`|
|`dupError`-06|`dupError`|Middle rail y|325|364|drift|T-1038|`shots/dupError-light.png`|
|`dupError`-07|`dupError`|Middle rail height|222|170|drift|T-1038|`shots/dupError-light.png`|
|`dupError`-08|`dupError`|Utility rail y|690|742|drift|T-1038|`shots/dupError-light.png`|
|`dupError`-09|`dupError`|Utility rail height|170|118|drift|T-1038|`shots/dupError-light.png`|
|`dupError`-10|`dupError`|Utility group x|969|1035|drift|T-1038|`shots/dupError-light.png`|
|`dupError`-11|`dupError`|Utility group width|228|178|drift|T-1038|`shots/dupError-light.png`|
|`dupError`-12|`dupError`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/dupError-light.png`|
|`dupMergeError`-01|`dupMergeError`|Main nav x|345|446|drift|T-1038|`shots/dupMergeError-light.png`|
|`dupMergeError`-02|`dupMergeError`|Main nav width|490|353|drift|T-1038|`shots/dupMergeError-light.png`|
|`dupMergeError`-03|`dupMergeError`|Main nav gap|2px|normal|drift|T-1038|`shots/dupMergeError-light.png`|
|`dupMergeError`-04|`dupMergeError`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/dupMergeError-light.png`|
|`dupMergeError`-05|`dupMergeError`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/dupMergeError-light.png`|
|`dupMergeError`-06|`dupMergeError`|Middle rail y|325|364|drift|T-1038|`shots/dupMergeError-light.png`|
|`dupMergeError`-07|`dupMergeError`|Middle rail height|222|170|drift|T-1038|`shots/dupMergeError-light.png`|
|`dupMergeError`-08|`dupMergeError`|Utility rail y|690|742|drift|T-1038|`shots/dupMergeError-light.png`|
|`dupMergeError`-09|`dupMergeError`|Utility rail height|170|118|drift|T-1038|`shots/dupMergeError-light.png`|
|`dupMergeError`-10|`dupMergeError`|Utility group x|969|1035|drift|T-1038|`shots/dupMergeError-light.png`|
|`dupMergeError`-11|`dupMergeError`|Utility group width|228|178|drift|T-1038|`shots/dupMergeError-light.png`|
|`dupMergeError`-12|`dupMergeError`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/dupMergeError-light.png`|
|`dupMerged`-01|`dupMerged`|Main nav x|345|446|drift|T-1038|`shots/dupMerged-light.png`|
|`dupMerged`-02|`dupMerged`|Main nav width|490|353|drift|T-1038|`shots/dupMerged-light.png`|
|`dupMerged`-03|`dupMerged`|Main nav gap|2px|normal|drift|T-1038|`shots/dupMerged-light.png`|
|`dupMerged`-04|`dupMerged`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/dupMerged-light.png`|
|`dupMerged`-05|`dupMerged`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/dupMerged-light.png`|
|`dupMerged`-06|`dupMerged`|Middle rail y|325|364|drift|T-1038|`shots/dupMerged-light.png`|
|`dupMerged`-07|`dupMerged`|Middle rail height|222|170|drift|T-1038|`shots/dupMerged-light.png`|
|`dupMerged`-08|`dupMerged`|Utility rail y|690|742|drift|T-1038|`shots/dupMerged-light.png`|
|`dupMerged`-09|`dupMerged`|Utility rail height|170|118|drift|T-1038|`shots/dupMerged-light.png`|
|`dupMerged`-10|`dupMerged`|Utility group x|969|1035|drift|T-1038|`shots/dupMerged-light.png`|
|`dupMerged`-11|`dupMerged`|Utility group width|228|178|drift|T-1038|`shots/dupMerged-light.png`|
|`dupMerged`-12|`dupMerged`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/dupMerged-light.png`|
|`dupOpen`-01|`dupOpen`|Main nav x|345|446|drift|T-1038|`shots/dupOpen-light.png`|
|`dupOpen`-02|`dupOpen`|Main nav width|490|353|drift|T-1038|`shots/dupOpen-light.png`|
|`dupOpen`-03|`dupOpen`|Main nav gap|2px|normal|drift|T-1038|`shots/dupOpen-light.png`|
|`dupOpen`-04|`dupOpen`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/dupOpen-light.png`|
|`dupOpen`-05|`dupOpen`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/dupOpen-light.png`|
|`dupOpen`-06|`dupOpen`|Middle rail y|325|364|drift|T-1038|`shots/dupOpen-light.png`|
|`dupOpen`-07|`dupOpen`|Middle rail height|222|170|drift|T-1038|`shots/dupOpen-light.png`|
|`dupOpen`-08|`dupOpen`|Utility rail y|690|742|drift|T-1038|`shots/dupOpen-light.png`|
|`dupOpen`-09|`dupOpen`|Utility rail height|170|118|drift|T-1038|`shots/dupOpen-light.png`|
|`dupOpen`-10|`dupOpen`|Utility group x|969|1035|drift|T-1038|`shots/dupOpen-light.png`|
|`dupOpen`-11|`dupOpen`|Utility group width|228|178|drift|T-1038|`shots/dupOpen-light.png`|
|`dupOpen`-12|`dupOpen`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/dupOpen-light.png`|
|`dupPairs`-01|`dupPairs`|Main nav x|345|446|drift|T-1038|`shots/dupPairs-light.png`|
|`dupPairs`-02|`dupPairs`|Main nav width|490|353|drift|T-1038|`shots/dupPairs-light.png`|
|`dupPairs`-03|`dupPairs`|Main nav gap|2px|normal|drift|T-1038|`shots/dupPairs-light.png`|
|`dupPairs`-04|`dupPairs`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/dupPairs-light.png`|
|`dupPairs`-05|`dupPairs`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/dupPairs-light.png`|
|`dupPairs`-06|`dupPairs`|Middle rail y|325|364|drift|T-1038|`shots/dupPairs-light.png`|
|`dupPairs`-07|`dupPairs`|Middle rail height|222|170|drift|T-1038|`shots/dupPairs-light.png`|
|`dupPairs`-08|`dupPairs`|Utility rail y|690|742|drift|T-1038|`shots/dupPairs-light.png`|
|`dupPairs`-09|`dupPairs`|Utility rail height|170|118|drift|T-1038|`shots/dupPairs-light.png`|
|`dupPairs`-10|`dupPairs`|Utility group x|969|1035|drift|T-1038|`shots/dupPairs-light.png`|
|`dupPairs`-11|`dupPairs`|Utility group width|228|178|drift|T-1038|`shots/dupPairs-light.png`|
|`dupPairs`-12|`dupPairs`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/dupPairs-light.png`|
|`dupReady`-01|`dupReady`|Main nav x|345|446|drift|T-1038|`shots/dupReady-light.png`|
|`dupReady`-02|`dupReady`|Main nav width|490|353|drift|T-1038|`shots/dupReady-light.png`|
|`dupReady`-03|`dupReady`|Main nav gap|2px|normal|drift|T-1038|`shots/dupReady-light.png`|
|`dupReady`-04|`dupReady`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/dupReady-light.png`|
|`dupReady`-05|`dupReady`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/dupReady-light.png`|
|`dupReady`-06|`dupReady`|Middle rail y|325|364|drift|T-1038|`shots/dupReady-light.png`|
|`dupReady`-07|`dupReady`|Middle rail height|222|170|drift|T-1038|`shots/dupReady-light.png`|
|`dupReady`-08|`dupReady`|Utility rail y|690|742|drift|T-1038|`shots/dupReady-light.png`|
|`dupReady`-09|`dupReady`|Utility rail height|170|118|drift|T-1038|`shots/dupReady-light.png`|
|`dupReady`-10|`dupReady`|Utility group x|969|1035|drift|T-1038|`shots/dupReady-light.png`|
|`dupReady`-11|`dupReady`|Utility group width|228|178|drift|T-1038|`shots/dupReady-light.png`|
|`dupReady`-12|`dupReady`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/dupReady-light.png`|
|`dupUndo`-01|`dupUndo`|Main nav x|345|446|drift|T-1038|`shots/dupUndo-light.png`|
|`dupUndo`-02|`dupUndo`|Main nav width|490|353|drift|T-1038|`shots/dupUndo-light.png`|
|`dupUndo`-03|`dupUndo`|Main nav gap|2px|normal|drift|T-1038|`shots/dupUndo-light.png`|
|`dupUndo`-04|`dupUndo`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/dupUndo-light.png`|
|`dupUndo`-05|`dupUndo`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/dupUndo-light.png`|
|`dupUndo`-06|`dupUndo`|Middle rail y|325|364|drift|T-1038|`shots/dupUndo-light.png`|
|`dupUndo`-07|`dupUndo`|Middle rail height|222|170|drift|T-1038|`shots/dupUndo-light.png`|
|`dupUndo`-08|`dupUndo`|Utility rail y|690|742|drift|T-1038|`shots/dupUndo-light.png`|
|`dupUndo`-09|`dupUndo`|Utility rail height|170|118|drift|T-1038|`shots/dupUndo-light.png`|
|`dupUndo`-10|`dupUndo`|Utility group x|969|1035|drift|T-1038|`shots/dupUndo-light.png`|
|`dupUndo`-11|`dupUndo`|Utility group width|228|178|drift|T-1038|`shots/dupUndo-light.png`|
|`dupUndo`-12|`dupUndo`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/dupUndo-light.png`|
|duplicate-01|duplicate|Main nav x|345|439|drift|T-1038|`shots/duplicate-light.png`|
|duplicate-02|duplicate|Main nav width|490|353|drift|T-1038|`shots/duplicate-light.png`|
|duplicate-03|duplicate|Main nav gap|2px|normal|drift|T-1038|`shots/duplicate-light.png`|
|duplicate-04|duplicate|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/duplicate-light.png`|
|duplicate-05|duplicate|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/duplicate-light.png`|
|duplicate-06|duplicate|Middle rail y|325|364|drift|T-1038|`shots/duplicate-light.png`|
|duplicate-07|duplicate|Middle rail height|222|170|drift|T-1038|`shots/duplicate-light.png`|
|duplicate-08|duplicate|Utility rail y|690|742|drift|T-1038|`shots/duplicate-light.png`|
|duplicate-09|duplicate|Utility rail height|170|118|drift|T-1038|`shots/duplicate-light.png`|
|duplicate-10|duplicate|Utility group x|969|1020|drift|T-1038|`shots/duplicate-light.png`|
|duplicate-11|duplicate|Utility group width|228|178|drift|T-1038|`shots/duplicate-light.png`|
|duplicate-12|duplicate|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/duplicate-light.png`|
|early-01|early|Main nav x|345|580|drift|T-1038|`shots/early-light.png`|
|early-02|early|Main nav width|490|71|drift|T-1038|`shots/early-light.png`|
|early-03|early|Main nav gap|2px|normal|drift|T-1038|`shots/early-light.png`|
|early-04|early|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Wiki|drift|T-1038|`shots/early-light.png`|
|early-05|early|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Documents|drift|T-1038|`shots/early-light.png`|
|early-06|early|Middle rail y|325|384|drift|T-1038|`shots/early-light.png`|
|early-07|early|Middle rail height|222|66|drift|T-1038|`shots/early-light.png`|
|early-08|early|Utility group x|969|1019|drift|T-1038|`shots/early-light.png`|
|early-09|early|Utility group width|228|178|drift|T-1038|`shots/early-light.png`|
|early-10|early|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/early-light.png`|
|`earlyAfterRetry`-01|`earlyAfterRetry`|Main nav x|345|587|drift|T-1038|`shots/earlyAfterRetry-light.png`|
|`earlyAfterRetry`-02|`earlyAfterRetry`|Main nav width|490|71|drift|T-1038|`shots/earlyAfterRetry-light.png`|
|`earlyAfterRetry`-03|`earlyAfterRetry`|Main nav gap|2px|normal|drift|T-1038|`shots/earlyAfterRetry-light.png`|
|`earlyAfterRetry`-04|`earlyAfterRetry`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Wiki|drift|T-1038|`shots/earlyAfterRetry-light.png`|
|`earlyAfterRetry`-05|`earlyAfterRetry`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Documents|drift|T-1038|`shots/earlyAfterRetry-light.png`|
|`earlyAfterRetry`-06|`earlyAfterRetry`|Middle rail y|325|384|drift|T-1038|`shots/earlyAfterRetry-light.png`|
|`earlyAfterRetry`-07|`earlyAfterRetry`|Middle rail height|222|66|drift|T-1038|`shots/earlyAfterRetry-light.png`|
|`earlyAfterRetry`-08|`earlyAfterRetry`|Utility group x|969|1034|drift|T-1038|`shots/earlyAfterRetry-light.png`|
|`earlyAfterRetry`-09|`earlyAfterRetry`|Utility group width|228|178|drift|T-1038|`shots/earlyAfterRetry-light.png`|
|`earlyAfterRetry`-10|`earlyAfterRetry`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/earlyAfterRetry-light.png`|
|`earlyConfirm`-01|`earlyConfirm`|Main nav x|345|587|drift|T-1038|`shots/earlyConfirm-light.png`|
|`earlyConfirm`-02|`earlyConfirm`|Main nav width|490|71|drift|T-1038|`shots/earlyConfirm-light.png`|
|`earlyConfirm`-03|`earlyConfirm`|Main nav gap|2px|normal|drift|T-1038|`shots/earlyConfirm-light.png`|
|`earlyConfirm`-04|`earlyConfirm`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Wiki|drift|T-1038|`shots/earlyConfirm-light.png`|
|`earlyConfirm`-05|`earlyConfirm`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Documents|drift|T-1038|`shots/earlyConfirm-light.png`|
|`earlyConfirm`-06|`earlyConfirm`|Middle rail y|325|384|drift|T-1038|`shots/earlyConfirm-light.png`|
|`earlyConfirm`-07|`earlyConfirm`|Middle rail height|222|66|drift|T-1038|`shots/earlyConfirm-light.png`|
|`earlyConfirm`-08|`earlyConfirm`|Utility group x|969|1034|drift|T-1038|`shots/earlyConfirm-light.png`|
|`earlyConfirm`-09|`earlyConfirm`|Utility group width|228|178|drift|T-1038|`shots/earlyConfirm-light.png`|
|`earlyConfirm`-10|`earlyConfirm`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/earlyConfirm-light.png`|
|`earlyCreated`-01|`earlyCreated`|Main nav x|345|587|drift|T-1038|`shots/earlyCreated-light.png`|
|`earlyCreated`-02|`earlyCreated`|Main nav width|490|71|drift|T-1038|`shots/earlyCreated-light.png`|
|`earlyCreated`-03|`earlyCreated`|Main nav gap|2px|normal|drift|T-1038|`shots/earlyCreated-light.png`|
|`earlyCreated`-04|`earlyCreated`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Wiki|drift|T-1038|`shots/earlyCreated-light.png`|
|`earlyCreated`-05|`earlyCreated`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Documents|drift|T-1038|`shots/earlyCreated-light.png`|
|`earlyCreated`-06|`earlyCreated`|Middle rail y|325|384|drift|T-1038|`shots/earlyCreated-light.png`|
|`earlyCreated`-07|`earlyCreated`|Middle rail height|222|66|drift|T-1038|`shots/earlyCreated-light.png`|
|`earlyCreated`-08|`earlyCreated`|Utility group x|969|1034|drift|T-1038|`shots/earlyCreated-light.png`|
|`earlyCreated`-09|`earlyCreated`|Utility group width|228|178|drift|T-1038|`shots/earlyCreated-light.png`|
|`earlyCreated`-10|`earlyCreated`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/earlyCreated-light.png`|
|`earlyError`-01|`earlyError`|Main nav x|345|587|drift|T-1038|`shots/earlyError-light.png`|
|`earlyError`-02|`earlyError`|Main nav width|490|71|drift|T-1038|`shots/earlyError-light.png`|
|`earlyError`-03|`earlyError`|Main nav gap|2px|normal|drift|T-1038|`shots/earlyError-light.png`|
|`earlyError`-04|`earlyError`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Wiki|drift|T-1038|`shots/earlyError-light.png`|
|`earlyError`-05|`earlyError`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Documents|drift|T-1038|`shots/earlyError-light.png`|
|`earlyError`-06|`earlyError`|Middle rail y|325|384|drift|T-1038|`shots/earlyError-light.png`|
|`earlyError`-07|`earlyError`|Middle rail height|222|66|drift|T-1038|`shots/earlyError-light.png`|
|`earlyError`-08|`earlyError`|Utility group x|969|1034|drift|T-1038|`shots/earlyError-light.png`|
|`earlyError`-09|`earlyError`|Utility group width|228|178|drift|T-1038|`shots/earlyError-light.png`|
|`earlyError`-10|`earlyError`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/earlyError-light.png`|
|`earlyInvalid`-01|`earlyInvalid`|Main nav x|345|580|drift|T-1038|`shots/earlyInvalid-light.png`|
|`earlyInvalid`-02|`earlyInvalid`|Main nav width|490|71|drift|T-1038|`shots/earlyInvalid-light.png`|
|`earlyInvalid`-03|`earlyInvalid`|Main nav gap|2px|normal|drift|T-1038|`shots/earlyInvalid-light.png`|
|`earlyInvalid`-04|`earlyInvalid`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Wiki|drift|T-1038|`shots/earlyInvalid-light.png`|
|`earlyInvalid`-05|`earlyInvalid`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Documents|drift|T-1038|`shots/earlyInvalid-light.png`|
|`earlyInvalid`-06|`earlyInvalid`|Middle rail y|325|384|drift|T-1038|`shots/earlyInvalid-light.png`|
|`earlyInvalid`-07|`earlyInvalid`|Middle rail height|222|66|drift|T-1038|`shots/earlyInvalid-light.png`|
|`earlyInvalid`-08|`earlyInvalid`|Utility group x|969|1019|drift|T-1038|`shots/earlyInvalid-light.png`|
|`earlyInvalid`-09|`earlyInvalid`|Utility group width|228|178|drift|T-1038|`shots/earlyInvalid-light.png`|
|`earlyInvalid`-10|`earlyInvalid`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/earlyInvalid-light.png`|
|`earlyList`-01|`earlyList`|Main nav x|345|587|drift|T-1038|`shots/earlyList-light.png`|
|`earlyList`-02|`earlyList`|Main nav width|490|71|drift|T-1038|`shots/earlyList-light.png`|
|`earlyList`-03|`earlyList`|Main nav gap|2px|normal|drift|T-1038|`shots/earlyList-light.png`|
|`earlyList`-04|`earlyList`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Wiki|drift|T-1038|`shots/earlyList-light.png`|
|`earlyList`-05|`earlyList`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Documents|drift|T-1038|`shots/earlyList-light.png`|
|`earlyList`-06|`earlyList`|Middle rail y|325|384|drift|T-1038|`shots/earlyList-light.png`|
|`earlyList`-07|`earlyList`|Middle rail height|222|66|drift|T-1038|`shots/earlyList-light.png`|
|`earlyList`-08|`earlyList`|Utility group x|969|1034|drift|T-1038|`shots/earlyList-light.png`|
|`earlyList`-09|`earlyList`|Utility group width|228|178|drift|T-1038|`shots/earlyList-light.png`|
|`earlyList`-10|`earlyList`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/earlyList-light.png`|
|`earlyRevokeError`-01|`earlyRevokeError`|Main nav x|345|587|drift|T-1038|`shots/earlyRevokeError-light.png`|
|`earlyRevokeError`-02|`earlyRevokeError`|Main nav width|490|71|drift|T-1038|`shots/earlyRevokeError-light.png`|
|`earlyRevokeError`-03|`earlyRevokeError`|Main nav gap|2px|normal|drift|T-1038|`shots/earlyRevokeError-light.png`|
|`earlyRevokeError`-04|`earlyRevokeError`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Wiki|drift|T-1038|`shots/earlyRevokeError-light.png`|
|`earlyRevokeError`-05|`earlyRevokeError`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Documents|drift|T-1038|`shots/earlyRevokeError-light.png`|
|`earlyRevokeError`-06|`earlyRevokeError`|Middle rail y|325|384|drift|T-1038|`shots/earlyRevokeError-light.png`|
|`earlyRevokeError`-07|`earlyRevokeError`|Middle rail height|222|66|drift|T-1038|`shots/earlyRevokeError-light.png`|
|`earlyRevokeError`-08|`earlyRevokeError`|Utility group x|969|1034|drift|T-1038|`shots/earlyRevokeError-light.png`|
|`earlyRevokeError`-09|`earlyRevokeError`|Utility group width|228|178|drift|T-1038|`shots/earlyRevokeError-light.png`|
|`earlyRevokeError`-10|`earlyRevokeError`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/earlyRevokeError-light.png`|
|`earlyRevoked`-01|`earlyRevoked`|Main nav x|345|587|drift|T-1038|`shots/earlyRevoked-light.png`|
|`earlyRevoked`-02|`earlyRevoked`|Main nav width|490|71|drift|T-1038|`shots/earlyRevoked-light.png`|
|`earlyRevoked`-03|`earlyRevoked`|Main nav gap|2px|normal|drift|T-1038|`shots/earlyRevoked-light.png`|
|`earlyRevoked`-04|`earlyRevoked`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Wiki|drift|T-1038|`shots/earlyRevoked-light.png`|
|`earlyRevoked`-05|`earlyRevoked`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Documents|drift|T-1038|`shots/earlyRevoked-light.png`|
|`earlyRevoked`-06|`earlyRevoked`|Middle rail y|325|384|drift|T-1038|`shots/earlyRevoked-light.png`|
|`earlyRevoked`-07|`earlyRevoked`|Middle rail height|222|66|drift|T-1038|`shots/earlyRevoked-light.png`|
|`earlyRevoked`-08|`earlyRevoked`|Utility group x|969|1034|drift|T-1038|`shots/earlyRevoked-light.png`|
|`earlyRevoked`-09|`earlyRevoked`|Utility group width|228|178|drift|T-1038|`shots/earlyRevoked-light.png`|
|`earlyRevoked`-10|`earlyRevoked`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/earlyRevoked-light.png`|
|`editEnd`-01|`editEnd`|Main nav x|345|407|drift|T-1038|`shots/editEnd-light.png`|
|`editEnd`-02|`editEnd`|Main nav width|490|353|drift|T-1038|`shots/editEnd-light.png`|
|`editEnd`-03|`editEnd`|Main nav gap|2px|normal|drift|T-1038|`shots/editEnd-light.png`|
|`editEnd`-04|`editEnd`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/editEnd-light.png`|
|`editEnd`-05|`editEnd`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/editEnd-light.png`|
|`editEnd`-06|`editEnd`|Middle rail y|325|364|drift|T-1038|`shots/editEnd-light.png`|
|`editEnd`-07|`editEnd`|Middle rail height|222|170|drift|T-1038|`shots/editEnd-light.png`|
|`editEnd`-08|`editEnd`|Utility rail y|690|742|drift|T-1038|`shots/editEnd-light.png`|
|`editEnd`-09|`editEnd`|Utility rail height|170|118|drift|T-1038|`shots/editEnd-light.png`|
|`editPerson`-01|`editPerson`|Main nav x|345|439|drift|T-1038|`shots/editPerson-light.png`|
|`editPerson`-02|`editPerson`|Main nav width|490|353|drift|T-1038|`shots/editPerson-light.png`|
|`editPerson`-03|`editPerson`|Main nav gap|2px|normal|drift|T-1038|`shots/editPerson-light.png`|
|`editPerson`-04|`editPerson`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/editPerson-light.png`|
|`editPerson`-05|`editPerson`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/editPerson-light.png`|
|`editPerson`-06|`editPerson`|Middle rail y|325|364|drift|T-1038|`shots/editPerson-light.png`|
|`editPerson`-07|`editPerson`|Middle rail height|222|170|drift|T-1038|`shots/editPerson-light.png`|
|`editPerson`-08|`editPerson`|Utility rail y|690|742|drift|T-1038|`shots/editPerson-light.png`|
|`editPerson`-09|`editPerson`|Utility rail height|170|118|drift|T-1038|`shots/editPerson-light.png`|
|`editPerson`-10|`editPerson`|Utility group x|969|1020|drift|T-1038|`shots/editPerson-light.png`|
|`editPerson`-11|`editPerson`|Utility group width|228|178|drift|T-1038|`shots/editPerson-light.png`|
|`editPerson`-12|`editPerson`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/editPerson-light.png`|
|ended-01|ended|Main nav x|345|501|drift|T-1038|`shots/ended-light.png`|
|ended-02|ended|Main nav width|490|249|drift|T-1038|`shots/ended-light.png`|
|ended-03|ended|Main nav gap|2px|normal|drift|T-1038|`shots/ended-light.png`|
|ended-04|ended|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Home, Wiki, Documents|drift|T-1038|`shots/ended-light.png`|
|ended-05|ended|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|People, Meetings, Messages, Tasks, Ministries, Launch, Plant Intelligence|drift|T-1038|`shots/ended-light.png`|
|ended-06|ended|Middle rail y|325|267|drift|T-1038|`shots/ended-light.png`|
|ended-07|ended|Middle rail height|222|378|drift|T-1038|`shots/ended-light.png`|
|ended-08|ended|Utility group x|969|1040|drift|T-1038|`shots/ended-light.png`|
|ended-09|ended|Utility group width|228|178|drift|T-1038|`shots/ended-light.png`|
|ended-10|ended|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/ended-light.png`|
|enroll-01|enroll|Main nav x|345|439|drift|T-1038|`shots/enroll-light.png`|
|enroll-02|enroll|Main nav width|490|353|drift|T-1038|`shots/enroll-light.png`|
|enroll-03|enroll|Main nav gap|2px|normal|drift|T-1038|`shots/enroll-light.png`|
|enroll-04|enroll|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/enroll-light.png`|
|enroll-05|enroll|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/enroll-light.png`|
|enroll-06|enroll|Middle rail y|325|364|drift|T-1038|`shots/enroll-light.png`|
|enroll-07|enroll|Middle rail height|222|170|drift|T-1038|`shots/enroll-light.png`|
|enroll-08|enroll|Utility rail y|690|742|drift|T-1038|`shots/enroll-light.png`|
|enroll-09|enroll|Utility rail height|170|118|drift|T-1038|`shots/enroll-light.png`|
|enroll-10|enroll|Utility group x|969|1020|drift|T-1038|`shots/enroll-light.png`|
|enroll-11|enroll|Utility group width|228|178|drift|T-1038|`shots/enroll-light.png`|
|enroll-12|enroll|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/enroll-light.png`|
|`enrollEnd`-01|`enrollEnd`|Main nav x|345|439|drift|T-1038|`shots/enrollEnd-light.png`|
|`enrollEnd`-02|`enrollEnd`|Main nav width|490|353|drift|T-1038|`shots/enrollEnd-light.png`|
|`enrollEnd`-03|`enrollEnd`|Main nav gap|2px|normal|drift|T-1038|`shots/enrollEnd-light.png`|
|`enrollEnd`-04|`enrollEnd`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/enrollEnd-light.png`|
|`enrollEnd`-05|`enrollEnd`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/enrollEnd-light.png`|
|`enrollEnd`-06|`enrollEnd`|Middle rail y|325|364|drift|T-1038|`shots/enrollEnd-light.png`|
|`enrollEnd`-07|`enrollEnd`|Middle rail height|222|170|drift|T-1038|`shots/enrollEnd-light.png`|
|`enrollEnd`-08|`enrollEnd`|Utility rail y|690|742|drift|T-1038|`shots/enrollEnd-light.png`|
|`enrollEnd`-09|`enrollEnd`|Utility rail height|170|118|drift|T-1038|`shots/enrollEnd-light.png`|
|`enrollEnd`-10|`enrollEnd`|Utility group x|969|1020|drift|T-1038|`shots/enrollEnd-light.png`|
|`enrollEnd`-11|`enrollEnd`|Utility group width|228|178|drift|T-1038|`shots/enrollEnd-light.png`|
|`enrollEnd`-12|`enrollEnd`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/enrollEnd-light.png`|
|`enrollNew`-01|`enrollNew`|Main nav x|345|439|drift|T-1038|`shots/enrollNew-light.png`|
|`enrollNew`-02|`enrollNew`|Main nav width|490|353|drift|T-1038|`shots/enrollNew-light.png`|
|`enrollNew`-03|`enrollNew`|Main nav gap|2px|normal|drift|T-1038|`shots/enrollNew-light.png`|
|`enrollNew`-04|`enrollNew`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/enrollNew-light.png`|
|`enrollNew`-05|`enrollNew`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/enrollNew-light.png`|
|`enrollNew`-06|`enrollNew`|Middle rail y|325|364|drift|T-1038|`shots/enrollNew-light.png`|
|`enrollNew`-07|`enrollNew`|Middle rail height|222|170|drift|T-1038|`shots/enrollNew-light.png`|
|`enrollNew`-08|`enrollNew`|Utility rail y|690|742|drift|T-1038|`shots/enrollNew-light.png`|
|`enrollNew`-09|`enrollNew`|Utility rail height|170|118|drift|T-1038|`shots/enrollNew-light.png`|
|`enrollNew`-10|`enrollNew`|Utility group x|969|1020|drift|T-1038|`shots/enrollNew-light.png`|
|`enrollNew`-11|`enrollNew`|Utility group width|228|178|drift|T-1038|`shots/enrollNew-light.png`|
|`enrollNew`-12|`enrollNew`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/enrollNew-light.png`|
|`errorRefresh`-01|`errorRefresh`|Main nav x|345|442|drift|T-1038|`shots/errorRefresh-light.png`|
|`errorRefresh`-02|`errorRefresh`|Main nav width|490|353|drift|T-1038|`shots/errorRefresh-light.png`|
|`errorRefresh`-03|`errorRefresh`|Main nav gap|2px|normal|drift|T-1038|`shots/errorRefresh-light.png`|
|`errorRefresh`-04|`errorRefresh`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/errorRefresh-light.png`|
|`errorRefresh`-05|`errorRefresh`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/errorRefresh-light.png`|
|`errorRefresh`-06|`errorRefresh`|Middle rail y|325|364|drift|T-1038|`shots/errorRefresh-light.png`|
|`errorRefresh`-07|`errorRefresh`|Middle rail height|222|170|drift|T-1038|`shots/errorRefresh-light.png`|
|`errorRefresh`-08|`errorRefresh`|Utility rail y|690|742|drift|T-1038|`shots/errorRefresh-light.png`|
|`errorRefresh`-09|`errorRefresh`|Utility rail height|170|118|drift|T-1038|`shots/errorRefresh-light.png`|
|`errorRefresh`-10|`errorRefresh`|Utility group x|969|1027|drift|T-1038|`shots/errorRefresh-light.png`|
|`errorRefresh`-11|`errorRefresh`|Utility group width|228|178|drift|T-1038|`shots/errorRefresh-light.png`|
|`errorRefresh`-12|`errorRefresh`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/errorRefresh-light.png`|
|`errorSearch`-01|`errorSearch`|Main nav x|345|297|drift|T-1038|`shots/errorSearch-light.png`|
|`errorSearch`-02|`errorSearch`|Main nav width|490|587|drift|T-1038|`shots/errorSearch-light.png`|
|`errorSearch`-03|`errorSearch`|Main nav gap|2px|normal|drift|T-1038|`shots/errorSearch-light.png`|
|`errorSearch`-04|`errorSearch`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/errorSearch-light.png`|
|`errorSearch`-05|`errorSearch`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/errorSearch-light.png`|
|`errorSearch`-06|`errorSearch`|Middle rail y|325|345|drift|T-1038|`shots/errorSearch-light.png`|
|`errorSearch`-07|`errorSearch`|Middle rail height|222|170|drift|T-1038|`shots/errorSearch-light.png`|
|`errorSend`-01|`errorSend`|Main nav x|345|322|drift|T-1038|`shots/errorSend-light.png`|
|`errorSend`-02|`errorSend`|Main nav width|490|587|drift|T-1038|`shots/errorSend-light.png`|
|`errorSend`-03|`errorSend`|Main nav gap|2px|normal|drift|T-1038|`shots/errorSend-light.png`|
|`errorSend`-04|`errorSend`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/errorSend-light.png`|
|`errorSend`-05|`errorSend`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/errorSend-light.png`|
|`errorSend`-06|`errorSend`|Middle rail y|325|345|drift|T-1038|`shots/errorSend-light.png`|
|`errorSend`-07|`errorSend`|Middle rail height|222|170|drift|T-1038|`shots/errorSend-light.png`|
|`errorSend`-08|`errorSend`|Utility group x|969|1019|drift|T-1038|`shots/errorSend-light.png`|
|`errorSend`-09|`errorSend`|Utility group width|228|178|drift|T-1038|`shots/errorSend-light.png`|
|`errorSend`-10|`errorSend`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/errorSend-light.png`|
|external-01|external|Main nav x|345|439|drift|T-1038|`shots/external-light.png`|
|external-02|external|Main nav width|490|353|drift|T-1038|`shots/external-light.png`|
|external-03|external|Main nav gap|2px|normal|drift|T-1038|`shots/external-light.png`|
|external-04|external|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/external-light.png`|
|external-05|external|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/external-light.png`|
|external-06|external|Middle rail y|325|364|drift|T-1038|`shots/external-light.png`|
|external-07|external|Middle rail height|222|170|drift|T-1038|`shots/external-light.png`|
|external-08|external|Utility rail y|690|742|drift|T-1038|`shots/external-light.png`|
|external-09|external|Utility rail height|170|118|drift|T-1038|`shots/external-light.png`|
|external-10|external|Utility group x|969|1020|drift|T-1038|`shots/external-light.png`|
|external-11|external|Utility group width|228|178|drift|T-1038|`shots/external-light.png`|
|external-12|external|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/external-light.png`|
|feedback-01|feedback|Main nav x|345|322|drift|T-1038|`shots/feedback-light.png`|
|feedback-02|feedback|Main nav width|490|587|drift|T-1038|`shots/feedback-light.png`|
|feedback-03|feedback|Main nav gap|2px|normal|drift|T-1038|`shots/feedback-light.png`|
|feedback-04|feedback|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/feedback-light.png`|
|feedback-05|feedback|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/feedback-light.png`|
|feedback-06|feedback|Middle rail y|325|345|drift|T-1038|`shots/feedback-light.png`|
|feedback-07|feedback|Middle rail height|222|170|drift|T-1038|`shots/feedback-light.png`|
|feedback-08|feedback|Utility group x|969|1019|drift|T-1038|`shots/feedback-light.png`|
|feedback-09|feedback|Utility group width|228|178|drift|T-1038|`shots/feedback-light.png`|
|feedback-10|feedback|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/feedback-light.png`|
|goal-01|goal|Main nav x|345|322|drift|T-1038|`shots/goal-light.png`|
|goal-02|goal|Main nav width|490|587|drift|T-1038|`shots/goal-light.png`|
|goal-03|goal|Main nav gap|2px|normal|drift|T-1038|`shots/goal-light.png`|
|goal-04|goal|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/goal-light.png`|
|goal-05|goal|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/goal-light.png`|
|goal-06|goal|Middle rail y|325|345|drift|T-1038|`shots/goal-light.png`|
|goal-07|goal|Middle rail height|222|170|drift|T-1038|`shots/goal-light.png`|
|goal-08|goal|Utility group x|969|1019|drift|T-1038|`shots/goal-light.png`|
|goal-09|goal|Utility group width|228|178|drift|T-1038|`shots/goal-light.png`|
|goal-10|goal|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/goal-light.png`|
|held-01|held|Main nav x|345|580|drift|T-1038|`shots/held-light.png`|
|held-02|held|Main nav width|490|71|drift|T-1038|`shots/held-light.png`|
|held-03|held|Main nav gap|2px|normal|drift|T-1038|`shots/held-light.png`|
|held-04|held|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Wiki|drift|T-1038|`shots/held-light.png`|
|held-05|held|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Documents|drift|T-1038|`shots/held-light.png`|
|held-06|held|Middle rail y|325|384|drift|T-1038|`shots/held-light.png`|
|held-07|held|Middle rail height|222|66|drift|T-1038|`shots/held-light.png`|
|held-08|held|Utility group x|969|1019|drift|T-1038|`shots/held-light.png`|
|held-09|held|Utility group width|228|178|drift|T-1038|`shots/held-light.png`|
|held-10|held|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/held-light.png`|
|history-01|history|Main nav x|345|322|drift|T-1038|`shots/history-light.png`|
|history-02|history|Main nav width|490|587|drift|T-1038|`shots/history-light.png`|
|history-03|history|Main nav gap|2px|normal|drift|T-1038|`shots/history-light.png`|
|history-04|history|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/history-light.png`|
|history-05|history|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/history-light.png`|
|history-06|history|Middle rail y|325|345|drift|T-1038|`shots/history-light.png`|
|history-07|history|Middle rail height|222|170|drift|T-1038|`shots/history-light.png`|
|history-08|history|Utility group x|969|1019|drift|T-1038|`shots/history-light.png`|
|history-09|history|Utility group width|228|178|drift|T-1038|`shots/history-light.png`|
|history-10|history|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/history-light.png`|
|`historyEnd`-01|`historyEnd`|Main nav x|345|329|drift|T-1038|`shots/historyEnd-light.png`|
|`historyEnd`-02|`historyEnd`|Main nav width|490|587|drift|T-1038|`shots/historyEnd-light.png`|
|`historyEnd`-03|`historyEnd`|Main nav gap|2px|normal|drift|T-1038|`shots/historyEnd-light.png`|
|`historyEnd`-04|`historyEnd`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/historyEnd-light.png`|
|`historyEnd`-05|`historyEnd`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/historyEnd-light.png`|
|`historyEnd`-06|`historyEnd`|Middle rail y|325|345|drift|T-1038|`shots/historyEnd-light.png`|
|`historyEnd`-07|`historyEnd`|Middle rail height|222|170|drift|T-1038|`shots/historyEnd-light.png`|
|`historyEnd`-08|`historyEnd`|Utility group x|969|1034|drift|T-1038|`shots/historyEnd-light.png`|
|`historyEnd`-09|`historyEnd`|Utility group width|228|178|drift|T-1038|`shots/historyEnd-light.png`|
|`historyEnd`-10|`historyEnd`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/historyEnd-light.png`|
|`historyResults`-01|`historyResults`|Main nav x|345|329|drift|T-1038|`shots/historyResults-light.png`|
|`historyResults`-02|`historyResults`|Main nav width|490|587|drift|T-1038|`shots/historyResults-light.png`|
|`historyResults`-03|`historyResults`|Main nav gap|2px|normal|drift|T-1038|`shots/historyResults-light.png`|
|`historyResults`-04|`historyResults`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/historyResults-light.png`|
|`historyResults`-05|`historyResults`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/historyResults-light.png`|
|`historyResults`-06|`historyResults`|Middle rail y|325|345|drift|T-1038|`shots/historyResults-light.png`|
|`historyResults`-07|`historyResults`|Middle rail height|222|170|drift|T-1038|`shots/historyResults-light.png`|
|`historyResults`-08|`historyResults`|Utility group x|969|1034|drift|T-1038|`shots/historyResults-light.png`|
|`historyResults`-09|`historyResults`|Utility group width|228|178|drift|T-1038|`shots/historyResults-light.png`|
|`historyResults`-10|`historyResults`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/historyResults-light.png`|
|`hopeArchive`-01|`hopeArchive`|Main nav x|345|334|drift|T-1038|`shots/hopeArchive-light.png`|
|`hopeArchive`-02|`hopeArchive`|Main nav width|490|587|drift|T-1038|`shots/hopeArchive-light.png`|
|`hopeArchive`-03|`hopeArchive`|Main nav gap|2px|normal|drift|T-1038|`shots/hopeArchive-light.png`|
|`hopeArchive`-04|`hopeArchive`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/hopeArchive-light.png`|
|`hopeArchive`-05|`hopeArchive`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/hopeArchive-light.png`|
|`hopeArchive`-06|`hopeArchive`|Middle rail y|325|345|drift|T-1038|`shots/hopeArchive-light.png`|
|`hopeArchive`-07|`hopeArchive`|Middle rail height|222|170|drift|T-1038|`shots/hopeArchive-light.png`|
|`hopeArchive`-08|`hopeArchive`|Utility group x|969|1044|drift|T-1038|`shots/hopeArchive-light.png`|
|`hopeArchive`-09|`hopeArchive`|Utility group width|228|178|drift|T-1038|`shots/hopeArchive-light.png`|
|`hopeArchive`-10|`hopeArchive`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/hopeArchive-light.png`|
|`hopeDocs`-01|`hopeDocs`|Main nav x|345|334|drift|T-1038|`shots/hopeDocs-light.png`|
|`hopeDocs`-02|`hopeDocs`|Main nav width|490|587|drift|T-1038|`shots/hopeDocs-light.png`|
|`hopeDocs`-03|`hopeDocs`|Main nav gap|2px|normal|drift|T-1038|`shots/hopeDocs-light.png`|
|`hopeDocs`-04|`hopeDocs`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/hopeDocs-light.png`|
|`hopeDocs`-05|`hopeDocs`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/hopeDocs-light.png`|
|`hopeDocs`-06|`hopeDocs`|Middle rail y|325|345|drift|T-1038|`shots/hopeDocs-light.png`|
|`hopeDocs`-07|`hopeDocs`|Middle rail height|222|170|drift|T-1038|`shots/hopeDocs-light.png`|
|`hopeDocs`-08|`hopeDocs`|Utility group x|969|1044|drift|T-1038|`shots/hopeDocs-light.png`|
|`hopeDocs`-09|`hopeDocs`|Utility group width|228|178|drift|T-1038|`shots/hopeDocs-light.png`|
|`hopeDocs`-10|`hopeDocs`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/hopeDocs-light.png`|
|import-01|import|Main nav x|345|439|drift|T-1038|`shots/import-light.png`|
|import-02|import|Main nav width|490|353|drift|T-1038|`shots/import-light.png`|
|import-03|import|Main nav gap|2px|normal|drift|T-1038|`shots/import-light.png`|
|import-04|import|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/import-light.png`|
|import-05|import|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/import-light.png`|
|import-06|import|Middle rail y|325|364|drift|T-1038|`shots/import-light.png`|
|import-07|import|Middle rail height|222|170|drift|T-1038|`shots/import-light.png`|
|import-08|import|Utility rail y|690|742|drift|T-1038|`shots/import-light.png`|
|import-09|import|Utility rail height|170|118|drift|T-1038|`shots/import-light.png`|
|import-10|import|Utility group x|969|1020|drift|T-1038|`shots/import-light.png`|
|import-11|import|Utility group width|228|178|drift|T-1038|`shots/import-light.png`|
|import-12|import|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/import-light.png`|
|`importError`-01|`importError`|Main nav x|345|439|drift|T-1038|`shots/importError-light.png`|
|`importError`-02|`importError`|Main nav width|490|353|drift|T-1038|`shots/importError-light.png`|
|`importError`-03|`importError`|Main nav gap|2px|normal|drift|T-1038|`shots/importError-light.png`|
|`importError`-04|`importError`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/importError-light.png`|
|`importError`-05|`importError`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/importError-light.png`|
|`importError`-06|`importError`|Middle rail y|325|364|drift|T-1038|`shots/importError-light.png`|
|`importError`-07|`importError`|Middle rail height|222|170|drift|T-1038|`shots/importError-light.png`|
|`importError`-08|`importError`|Utility rail y|690|742|drift|T-1038|`shots/importError-light.png`|
|`importError`-09|`importError`|Utility rail height|170|118|drift|T-1038|`shots/importError-light.png`|
|`importError`-10|`importError`|Utility group x|969|1020|drift|T-1038|`shots/importError-light.png`|
|`importError`-11|`importError`|Utility group width|228|178|drift|T-1038|`shots/importError-light.png`|
|`importError`-12|`importError`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/importError-light.png`|
|inactive-01|inactive|Main nav x|345|501|drift|T-1038|`shots/inactive-light.png`|
|inactive-02|inactive|Main nav width|490|249|drift|T-1038|`shots/inactive-light.png`|
|inactive-03|inactive|Main nav gap|2px|normal|drift|T-1038|`shots/inactive-light.png`|
|inactive-04|inactive|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Home, Wiki, Documents|drift|T-1038|`shots/inactive-light.png`|
|inactive-05|inactive|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|People, Meetings, Messages, Tasks, Ministries, Launch, Plant Intelligence|drift|T-1038|`shots/inactive-light.png`|
|inactive-06|inactive|Middle rail y|325|267|drift|T-1038|`shots/inactive-light.png`|
|inactive-07|inactive|Middle rail height|222|378|drift|T-1038|`shots/inactive-light.png`|
|inactive-08|inactive|Utility group x|969|1040|drift|T-1038|`shots/inactive-light.png`|
|inactive-09|inactive|Utility group width|228|178|drift|T-1038|`shots/inactive-light.png`|
|inactive-10|inactive|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/inactive-light.png`|
|inbox-01|inbox|Main nav x|345|439|drift|T-1038|`shots/inbox-light.png`|
|inbox-02|inbox|Main nav width|490|353|drift|T-1038|`shots/inbox-light.png`|
|inbox-03|inbox|Main nav gap|2px|normal|drift|T-1038|`shots/inbox-light.png`|
|inbox-04|inbox|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/inbox-light.png`|
|inbox-05|inbox|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/inbox-light.png`|
|inbox-06|inbox|Middle rail y|325|364|drift|T-1038|`shots/inbox-light.png`|
|inbox-07|inbox|Middle rail height|222|170|drift|T-1038|`shots/inbox-light.png`|
|inbox-08|inbox|Utility rail y|690|742|drift|T-1038|`shots/inbox-light.png`|
|inbox-09|inbox|Utility rail height|170|118|drift|T-1038|`shots/inbox-light.png`|
|inbox-10|inbox|Utility group x|969|1020|drift|T-1038|`shots/inbox-light.png`|
|inbox-11|inbox|Utility group width|228|178|drift|T-1038|`shots/inbox-light.png`|
|inbox-12|inbox|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/inbox-light.png`|
|initial-01|initial|Main nav x|345|438|drift|T-1038|`shots/initial-light.png`|
|initial-02|initial|Main nav width|490|370|drift|T-1038|`shots/initial-light.png`|
|initial-03|initial|Main nav gap|2px|normal|drift|T-1038|`shots/initial-light.png`|
|initial-04|initial|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Home, My residency, Wiki, Documents|drift|T-1038|`shots/initial-light.png`|
|initial-05|initial|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|People, Meetings, Messages, Tasks, Ministries, Launch, Plant Intelligence|drift|T-1038|`shots/initial-light.png`|
|initial-06|initial|Middle rail y|325|267|drift|T-1038|`shots/initial-light.png`|
|initial-07|initial|Middle rail height|222|378|drift|T-1038|`shots/initial-light.png`|
|initial-08|initial|Utility group x|969|1035|drift|T-1038|`shots/initial-light.png`|
|initial-09|initial|Utility group width|228|178|drift|T-1038|`shots/initial-light.png`|
|initial-10|initial|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/initial-light.png`|
|insert-01|insert|Main nav x|345|322|drift|T-1038|`shots/insert-light.png`|
|insert-02|insert|Main nav width|490|587|drift|T-1038|`shots/insert-light.png`|
|insert-03|insert|Main nav gap|2px|normal|drift|T-1038|`shots/insert-light.png`|
|insert-04|insert|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/insert-light.png`|
|insert-05|insert|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/insert-light.png`|
|insert-06|insert|Middle rail y|325|345|drift|T-1038|`shots/insert-light.png`|
|insert-07|insert|Middle rail height|222|170|drift|T-1038|`shots/insert-light.png`|
|insert-08|insert|Utility group x|969|1019|drift|T-1038|`shots/insert-light.png`|
|insert-09|insert|Utility group width|228|178|drift|T-1038|`shots/insert-light.png`|
|insert-10|insert|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/insert-light.png`|
|invite-01|invite|Main nav x|345|439|drift|T-1038|`shots/invite-light.png`|
|invite-02|invite|Main nav width|490|353|drift|T-1038|`shots/invite-light.png`|
|invite-03|invite|Main nav gap|2px|normal|drift|T-1038|`shots/invite-light.png`|
|invite-04|invite|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/invite-light.png`|
|invite-05|invite|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/invite-light.png`|
|invite-06|invite|Middle rail y|325|364|drift|T-1038|`shots/invite-light.png`|
|invite-07|invite|Middle rail height|222|170|drift|T-1038|`shots/invite-light.png`|
|invite-08|invite|Utility rail y|690|742|drift|T-1038|`shots/invite-light.png`|
|invite-09|invite|Utility rail height|170|118|drift|T-1038|`shots/invite-light.png`|
|invite-10|invite|Utility group x|969|1020|drift|T-1038|`shots/invite-light.png`|
|invite-11|invite|Utility group width|228|178|drift|T-1038|`shots/invite-light.png`|
|invite-12|invite|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/invite-light.png`|
|item-01|item|Main nav x|345|322|drift|T-1038|`shots/item-light.png`|
|item-02|item|Main nav width|490|587|drift|T-1038|`shots/item-light.png`|
|item-03|item|Main nav gap|2px|normal|drift|T-1038|`shots/item-light.png`|
|item-04|item|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/item-light.png`|
|item-05|item|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/item-light.png`|
|item-06|item|Middle rail y|325|345|drift|T-1038|`shots/item-light.png`|
|item-07|item|Middle rail height|222|170|drift|T-1038|`shots/item-light.png`|
|item-08|item|Utility group x|969|1019|drift|T-1038|`shots/item-light.png`|
|item-09|item|Utility group width|228|178|drift|T-1038|`shots/item-light.png`|
|item-10|item|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/item-light.png`|
|journey-01|journey|Main nav x|345|322|drift|T-1038|`shots/journey-light.png`|
|journey-02|journey|Main nav width|490|587|drift|T-1038|`shots/journey-light.png`|
|journey-03|journey|Main nav gap|2px|normal|drift|T-1038|`shots/journey-light.png`|
|journey-04|journey|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/journey-light.png`|
|journey-05|journey|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/journey-light.png`|
|journey-06|journey|Middle rail y|325|345|drift|T-1038|`shots/journey-light.png`|
|journey-07|journey|Middle rail height|222|170|drift|T-1038|`shots/journey-light.png`|
|journey-08|journey|Utility group x|969|1019|drift|T-1038|`shots/journey-light.png`|
|journey-09|journey|Utility group width|228|178|drift|T-1038|`shots/journey-light.png`|
|journey-10|journey|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/journey-light.png`|
|`journeyEnd`-01|`journeyEnd`|Main nav x|345|322|drift|T-1038|`shots/journeyEnd-light.png`|
|`journeyEnd`-02|`journeyEnd`|Main nav width|490|587|drift|T-1038|`shots/journeyEnd-light.png`|
|`journeyEnd`-03|`journeyEnd`|Main nav gap|2px|normal|drift|T-1038|`shots/journeyEnd-light.png`|
|`journeyEnd`-04|`journeyEnd`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/journeyEnd-light.png`|
|`journeyEnd`-05|`journeyEnd`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/journeyEnd-light.png`|
|`journeyEnd`-06|`journeyEnd`|Middle rail y|325|345|drift|T-1038|`shots/journeyEnd-light.png`|
|`journeyEnd`-07|`journeyEnd`|Middle rail height|222|170|drift|T-1038|`shots/journeyEnd-light.png`|
|`journeyEnd`-08|`journeyEnd`|Utility group x|969|1019|drift|T-1038|`shots/journeyEnd-light.png`|
|`journeyEnd`-09|`journeyEnd`|Utility group width|228|178|drift|T-1038|`shots/journeyEnd-light.png`|
|`journeyEnd`-10|`journeyEnd`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/journeyEnd-light.png`|
|`launchCorrect`-01|`launchCorrect`|Main nav x|345|322|drift|T-1038|`shots/launchCorrect-light.png`|
|`launchCorrect`-02|`launchCorrect`|Main nav width|490|587|drift|T-1038|`shots/launchCorrect-light.png`|
|`launchCorrect`-03|`launchCorrect`|Main nav gap|2px|normal|drift|T-1038|`shots/launchCorrect-light.png`|
|`launchCorrect`-04|`launchCorrect`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/launchCorrect-light.png`|
|`launchCorrect`-05|`launchCorrect`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/launchCorrect-light.png`|
|`launchCorrect`-06|`launchCorrect`|Middle rail y|325|345|drift|T-1038|`shots/launchCorrect-light.png`|
|`launchCorrect`-07|`launchCorrect`|Middle rail height|222|170|drift|T-1038|`shots/launchCorrect-light.png`|
|`launchCorrect`-08|`launchCorrect`|Utility group x|969|1019|drift|T-1038|`shots/launchCorrect-light.png`|
|`launchCorrect`-09|`launchCorrect`|Utility group width|228|178|drift|T-1038|`shots/launchCorrect-light.png`|
|`launchCorrect`-10|`launchCorrect`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/launchCorrect-light.png`|
|`launchCount`-01|`launchCount`|Main nav x|345|322|drift|T-1038|`shots/launchCount-light.png`|
|`launchCount`-02|`launchCount`|Main nav width|490|587|drift|T-1038|`shots/launchCount-light.png`|
|`launchCount`-03|`launchCount`|Main nav gap|2px|normal|drift|T-1038|`shots/launchCount-light.png`|
|`launchCount`-04|`launchCount`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/launchCount-light.png`|
|`launchCount`-05|`launchCount`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/launchCount-light.png`|
|`launchCount`-06|`launchCount`|Middle rail y|325|345|drift|T-1038|`shots/launchCount-light.png`|
|`launchCount`-07|`launchCount`|Middle rail height|222|170|drift|T-1038|`shots/launchCount-light.png`|
|`launchCount`-08|`launchCount`|Utility group x|969|1019|drift|T-1038|`shots/launchCount-light.png`|
|`launchCount`-09|`launchCount`|Utility group width|228|178|drift|T-1038|`shots/launchCount-light.png`|
|`launchCount`-10|`launchCount`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/launchCount-light.png`|
|`launchDebrief`-01|`launchDebrief`|Main nav x|345|322|drift|T-1038|`shots/launchDebrief-light.png`|
|`launchDebrief`-02|`launchDebrief`|Main nav width|490|587|drift|T-1038|`shots/launchDebrief-light.png`|
|`launchDebrief`-03|`launchDebrief`|Main nav gap|2px|normal|drift|T-1038|`shots/launchDebrief-light.png`|
|`launchDebrief`-04|`launchDebrief`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/launchDebrief-light.png`|
|`launchDebrief`-05|`launchDebrief`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/launchDebrief-light.png`|
|`launchDebrief`-06|`launchDebrief`|Middle rail y|325|345|drift|T-1038|`shots/launchDebrief-light.png`|
|`launchDebrief`-07|`launchDebrief`|Middle rail height|222|170|drift|T-1038|`shots/launchDebrief-light.png`|
|`launchDebrief`-08|`launchDebrief`|Utility group x|969|1019|drift|T-1038|`shots/launchDebrief-light.png`|
|`launchDebrief`-09|`launchDebrief`|Utility group width|228|178|drift|T-1038|`shots/launchDebrief-light.png`|
|`launchDebrief`-10|`launchDebrief`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/launchDebrief-light.png`|
|`launchDraft`-01|`launchDraft`|Main nav x|345|322|drift|T-1038|`shots/launchDraft-light.png`|
|`launchDraft`-02|`launchDraft`|Main nav width|490|587|drift|T-1038|`shots/launchDraft-light.png`|
|`launchDraft`-03|`launchDraft`|Main nav gap|2px|normal|drift|T-1038|`shots/launchDraft-light.png`|
|`launchDraft`-04|`launchDraft`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/launchDraft-light.png`|
|`launchDraft`-05|`launchDraft`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/launchDraft-light.png`|
|`launchDraft`-06|`launchDraft`|Middle rail y|325|345|drift|T-1038|`shots/launchDraft-light.png`|
|`launchDraft`-07|`launchDraft`|Middle rail height|222|170|drift|T-1038|`shots/launchDraft-light.png`|
|`launchDraft`-08|`launchDraft`|Utility group x|969|1019|drift|T-1038|`shots/launchDraft-light.png`|
|`launchDraft`-09|`launchDraft`|Utility group width|228|178|drift|T-1038|`shots/launchDraft-light.png`|
|`launchDraft`-10|`launchDraft`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/launchDraft-light.png`|
|`launchDue`-01|`launchDue`|Main nav x|345|322|drift|T-1038|`shots/launchDue-light.png`|
|`launchDue`-02|`launchDue`|Main nav width|490|587|drift|T-1038|`shots/launchDue-light.png`|
|`launchDue`-03|`launchDue`|Main nav gap|2px|normal|drift|T-1038|`shots/launchDue-light.png`|
|`launchDue`-04|`launchDue`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/launchDue-light.png`|
|`launchDue`-05|`launchDue`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/launchDue-light.png`|
|`launchDue`-06|`launchDue`|Middle rail y|325|345|drift|T-1038|`shots/launchDue-light.png`|
|`launchDue`-07|`launchDue`|Middle rail height|222|170|drift|T-1038|`shots/launchDue-light.png`|
|`launchDue`-08|`launchDue`|Utility group x|969|1019|drift|T-1038|`shots/launchDue-light.png`|
|`launchDue`-09|`launchDue`|Utility group width|228|178|drift|T-1038|`shots/launchDue-light.png`|
|`launchDue`-10|`launchDue`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/launchDue-light.png`|
|`launchEnd`-01|`launchEnd`|Main nav x|345|322|drift|T-1038|`shots/launchEnd-light.png`|
|`launchEnd`-02|`launchEnd`|Main nav width|490|587|drift|T-1038|`shots/launchEnd-light.png`|
|`launchEnd`-03|`launchEnd`|Main nav gap|2px|normal|drift|T-1038|`shots/launchEnd-light.png`|
|`launchEnd`-04|`launchEnd`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/launchEnd-light.png`|
|`launchEnd`-05|`launchEnd`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/launchEnd-light.png`|
|`launchEnd`-06|`launchEnd`|Middle rail y|325|345|drift|T-1038|`shots/launchEnd-light.png`|
|`launchEnd`-07|`launchEnd`|Middle rail height|222|170|drift|T-1038|`shots/launchEnd-light.png`|
|`launchEnd`-08|`launchEnd`|Utility group x|969|1019|drift|T-1038|`shots/launchEnd-light.png`|
|`launchEnd`-09|`launchEnd`|Utility group width|228|178|drift|T-1038|`shots/launchEnd-light.png`|
|`launchEnd`-10|`launchEnd`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/launchEnd-light.png`|
|`launchError`-01|`launchError`|Main nav x|345|322|drift|T-1038|`shots/launchError-light.png`|
|`launchError`-02|`launchError`|Main nav width|490|587|drift|T-1038|`shots/launchError-light.png`|
|`launchError`-03|`launchError`|Main nav gap|2px|normal|drift|T-1038|`shots/launchError-light.png`|
|`launchError`-04|`launchError`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/launchError-light.png`|
|`launchError`-05|`launchError`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/launchError-light.png`|
|`launchError`-06|`launchError`|Middle rail y|325|345|drift|T-1038|`shots/launchError-light.png`|
|`launchError`-07|`launchError`|Middle rail height|222|170|drift|T-1038|`shots/launchError-light.png`|
|`launchError`-08|`launchError`|Utility group x|969|1019|drift|T-1038|`shots/launchError-light.png`|
|`launchError`-09|`launchError`|Utility group width|228|178|drift|T-1038|`shots/launchError-light.png`|
|`launchError`-10|`launchError`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/launchError-light.png`|
|`launchGuest`-01|`launchGuest`|Main nav x|345|322|drift|T-1038|`shots/launchGuest-light.png`|
|`launchGuest`-02|`launchGuest`|Main nav width|490|587|drift|T-1038|`shots/launchGuest-light.png`|
|`launchGuest`-03|`launchGuest`|Main nav gap|2px|normal|drift|T-1038|`shots/launchGuest-light.png`|
|`launchGuest`-04|`launchGuest`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/launchGuest-light.png`|
|`launchGuest`-05|`launchGuest`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/launchGuest-light.png`|
|`launchGuest`-06|`launchGuest`|Middle rail y|325|345|drift|T-1038|`shots/launchGuest-light.png`|
|`launchGuest`-07|`launchGuest`|Middle rail height|222|170|drift|T-1038|`shots/launchGuest-light.png`|
|`launchGuest`-08|`launchGuest`|Utility group x|969|1019|drift|T-1038|`shots/launchGuest-light.png`|
|`launchGuest`-09|`launchGuest`|Utility group width|228|178|drift|T-1038|`shots/launchGuest-light.png`|
|`launchGuest`-10|`launchGuest`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/launchGuest-light.png`|
|`launchHistory`-01|`launchHistory`|Main nav x|345|322|drift|T-1038|`shots/launchHistory-light.png`|
|`launchHistory`-02|`launchHistory`|Main nav width|490|587|drift|T-1038|`shots/launchHistory-light.png`|
|`launchHistory`-03|`launchHistory`|Main nav gap|2px|normal|drift|T-1038|`shots/launchHistory-light.png`|
|`launchHistory`-04|`launchHistory`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/launchHistory-light.png`|
|`launchHistory`-05|`launchHistory`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/launchHistory-light.png`|
|`launchHistory`-06|`launchHistory`|Middle rail y|325|345|drift|T-1038|`shots/launchHistory-light.png`|
|`launchHistory`-07|`launchHistory`|Middle rail height|222|170|drift|T-1038|`shots/launchHistory-light.png`|
|`launchHistory`-08|`launchHistory`|Utility group x|969|1019|drift|T-1038|`shots/launchHistory-light.png`|
|`launchHistory`-09|`launchHistory`|Utility group width|228|178|drift|T-1038|`shots/launchHistory-light.png`|
|`launchHistory`-10|`launchHistory`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/launchHistory-light.png`|
|`launchMatch`-01|`launchMatch`|Main nav x|345|322|drift|T-1038|`shots/launchMatch-light.png`|
|`launchMatch`-02|`launchMatch`|Main nav width|490|587|drift|T-1038|`shots/launchMatch-light.png`|
|`launchMatch`-03|`launchMatch`|Main nav gap|2px|normal|drift|T-1038|`shots/launchMatch-light.png`|
|`launchMatch`-04|`launchMatch`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/launchMatch-light.png`|
|`launchMatch`-05|`launchMatch`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/launchMatch-light.png`|
|`launchMatch`-06|`launchMatch`|Middle rail y|325|345|drift|T-1038|`shots/launchMatch-light.png`|
|`launchMatch`-07|`launchMatch`|Middle rail height|222|170|drift|T-1038|`shots/launchMatch-light.png`|
|`launchMatch`-08|`launchMatch`|Utility group x|969|1019|drift|T-1038|`shots/launchMatch-light.png`|
|`launchMatch`-09|`launchMatch`|Utility group width|228|178|drift|T-1038|`shots/launchMatch-light.png`|
|`launchMatch`-10|`launchMatch`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/launchMatch-light.png`|
|`launchNamed`-01|`launchNamed`|Main nav x|345|322|drift|T-1038|`shots/launchNamed-light.png`|
|`launchNamed`-02|`launchNamed`|Main nav width|490|587|drift|T-1038|`shots/launchNamed-light.png`|
|`launchNamed`-03|`launchNamed`|Main nav gap|2px|normal|drift|T-1038|`shots/launchNamed-light.png`|
|`launchNamed`-04|`launchNamed`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/launchNamed-light.png`|
|`launchNamed`-05|`launchNamed`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/launchNamed-light.png`|
|`launchNamed`-06|`launchNamed`|Middle rail y|325|345|drift|T-1038|`shots/launchNamed-light.png`|
|`launchNamed`-07|`launchNamed`|Middle rail height|222|170|drift|T-1038|`shots/launchNamed-light.png`|
|`launchNamed`-08|`launchNamed`|Utility group x|969|1019|drift|T-1038|`shots/launchNamed-light.png`|
|`launchNamed`-09|`launchNamed`|Utility group width|228|178|drift|T-1038|`shots/launchNamed-light.png`|
|`launchNamed`-10|`launchNamed`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/launchNamed-light.png`|
|`launchNoDate`-01|`launchNoDate`|Main nav x|345|322|drift|T-1038|`shots/launchNoDate-light.png`|
|`launchNoDate`-02|`launchNoDate`|Main nav width|490|587|drift|T-1038|`shots/launchNoDate-light.png`|
|`launchNoDate`-03|`launchNoDate`|Main nav gap|2px|normal|drift|T-1038|`shots/launchNoDate-light.png`|
|`launchNoDate`-04|`launchNoDate`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/launchNoDate-light.png`|
|`launchNoDate`-05|`launchNoDate`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/launchNoDate-light.png`|
|`launchNoDate`-06|`launchNoDate`|Middle rail y|325|345|drift|T-1038|`shots/launchNoDate-light.png`|
|`launchNoDate`-07|`launchNoDate`|Middle rail height|222|170|drift|T-1038|`shots/launchNoDate-light.png`|
|`launchNoDate`-08|`launchNoDate`|Utility group x|969|1019|drift|T-1038|`shots/launchNoDate-light.png`|
|`launchNoDate`-09|`launchNoDate`|Utility group width|228|178|drift|T-1038|`shots/launchNoDate-light.png`|
|`launchNoDate`-10|`launchNoDate`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/launchNoDate-light.png`|
|`launchPreview`-01|`launchPreview`|Main nav x|345|322|drift|T-1038|`shots/launchPreview-light.png`|
|`launchPreview`-02|`launchPreview`|Main nav width|490|587|drift|T-1038|`shots/launchPreview-light.png`|
|`launchPreview`-03|`launchPreview`|Main nav gap|2px|normal|drift|T-1038|`shots/launchPreview-light.png`|
|`launchPreview`-04|`launchPreview`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/launchPreview-light.png`|
|`launchPreview`-05|`launchPreview`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/launchPreview-light.png`|
|`launchPreview`-06|`launchPreview`|Middle rail y|325|345|drift|T-1038|`shots/launchPreview-light.png`|
|`launchPreview`-07|`launchPreview`|Middle rail height|222|170|drift|T-1038|`shots/launchPreview-light.png`|
|`launchPreview`-08|`launchPreview`|Utility group x|969|1019|drift|T-1038|`shots/launchPreview-light.png`|
|`launchPreview`-09|`launchPreview`|Utility group width|228|178|drift|T-1038|`shots/launchPreview-light.png`|
|`launchPreview`-10|`launchPreview`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/launchPreview-light.png`|
|`launchRecord`-01|`launchRecord`|Main nav x|345|322|drift|T-1038|`shots/launchRecord-light.png`|
|`launchRecord`-02|`launchRecord`|Main nav width|490|587|drift|T-1038|`shots/launchRecord-light.png`|
|`launchRecord`-03|`launchRecord`|Main nav gap|2px|normal|drift|T-1038|`shots/launchRecord-light.png`|
|`launchRecord`-04|`launchRecord`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/launchRecord-light.png`|
|`launchRecord`-05|`launchRecord`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/launchRecord-light.png`|
|`launchRecord`-06|`launchRecord`|Middle rail y|325|345|drift|T-1038|`shots/launchRecord-light.png`|
|`launchRecord`-07|`launchRecord`|Middle rail height|222|170|drift|T-1038|`shots/launchRecord-light.png`|
|`launchRecord`-08|`launchRecord`|Utility group x|969|1019|drift|T-1038|`shots/launchRecord-light.png`|
|`launchRecord`-09|`launchRecord`|Utility group width|228|178|drift|T-1038|`shots/launchRecord-light.png`|
|`launchRecord`-10|`launchRecord`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/launchRecord-light.png`|
|`launchRevise`-01|`launchRevise`|Main nav x|345|322|drift|T-1038|`shots/launchRevise-light.png`|
|`launchRevise`-02|`launchRevise`|Main nav width|490|587|drift|T-1038|`shots/launchRevise-light.png`|
|`launchRevise`-03|`launchRevise`|Main nav gap|2px|normal|drift|T-1038|`shots/launchRevise-light.png`|
|`launchRevise`-04|`launchRevise`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/launchRevise-light.png`|
|`launchRevise`-05|`launchRevise`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/launchRevise-light.png`|
|`launchRevise`-06|`launchRevise`|Middle rail y|325|345|drift|T-1038|`shots/launchRevise-light.png`|
|`launchRevise`-07|`launchRevise`|Middle rail height|222|170|drift|T-1038|`shots/launchRevise-light.png`|
|`launchRevise`-08|`launchRevise`|Utility group x|969|1019|drift|T-1038|`shots/launchRevise-light.png`|
|`launchRevise`-09|`launchRevise`|Utility group width|228|178|drift|T-1038|`shots/launchRevise-light.png`|
|`launchRevise`-10|`launchRevise`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/launchRevise-light.png`|
|`launchSubmitted`-01|`launchSubmitted`|Main nav x|345|322|drift|T-1038|`shots/launchSubmitted-light.png`|
|`launchSubmitted`-02|`launchSubmitted`|Main nav width|490|587|drift|T-1038|`shots/launchSubmitted-light.png`|
|`launchSubmitted`-03|`launchSubmitted`|Main nav gap|2px|normal|drift|T-1038|`shots/launchSubmitted-light.png`|
|`launchSubmitted`-04|`launchSubmitted`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/launchSubmitted-light.png`|
|`launchSubmitted`-05|`launchSubmitted`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/launchSubmitted-light.png`|
|`launchSubmitted`-06|`launchSubmitted`|Middle rail y|325|345|drift|T-1038|`shots/launchSubmitted-light.png`|
|`launchSubmitted`-07|`launchSubmitted`|Middle rail height|222|170|drift|T-1038|`shots/launchSubmitted-light.png`|
|`launchSubmitted`-08|`launchSubmitted`|Utility group x|969|1019|drift|T-1038|`shots/launchSubmitted-light.png`|
|`launchSubmitted`-09|`launchSubmitted`|Utility group width|228|178|drift|T-1038|`shots/launchSubmitted-light.png`|
|`launchSubmitted`-10|`launchSubmitted`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/launchSubmitted-light.png`|
|`launchSummary`-01|`launchSummary`|Main nav x|345|322|drift|T-1038|`shots/launchSummary-light.png`|
|`launchSummary`-02|`launchSummary`|Main nav width|490|587|drift|T-1038|`shots/launchSummary-light.png`|
|`launchSummary`-03|`launchSummary`|Main nav gap|2px|normal|drift|T-1038|`shots/launchSummary-light.png`|
|`launchSummary`-04|`launchSummary`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/launchSummary-light.png`|
|`launchSummary`-05|`launchSummary`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/launchSummary-light.png`|
|`launchSummary`-06|`launchSummary`|Middle rail y|325|345|drift|T-1038|`shots/launchSummary-light.png`|
|`launchSummary`-07|`launchSummary`|Middle rail height|222|170|drift|T-1038|`shots/launchSummary-light.png`|
|`launchSummary`-08|`launchSummary`|Utility group x|969|1019|drift|T-1038|`shots/launchSummary-light.png`|
|`launchSummary`-09|`launchSummary`|Utility group width|228|178|drift|T-1038|`shots/launchSummary-light.png`|
|`launchSummary`-10|`launchSummary`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/launchSummary-light.png`|
|layout-01|layout|Main nav x|345|322|drift|T-1038|`shots/layout-light.png`|
|layout-02|layout|Main nav width|490|587|drift|T-1038|`shots/layout-light.png`|
|layout-03|layout|Main nav gap|2px|normal|drift|T-1038|`shots/layout-light.png`|
|layout-04|layout|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/layout-light.png`|
|layout-05|layout|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/layout-light.png`|
|layout-06|layout|Middle rail y|325|345|drift|T-1038|`shots/layout-light.png`|
|layout-07|layout|Middle rail height|222|170|drift|T-1038|`shots/layout-light.png`|
|layout-08|layout|Utility group x|969|1019|drift|T-1038|`shots/layout-light.png`|
|layout-09|layout|Utility group width|228|178|drift|T-1038|`shots/layout-light.png`|
|layout-10|layout|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/layout-light.png`|
|legal-01|legal|Main nav x|345|334|drift|T-1038|`shots/legal-light.png`|
|legal-02|legal|Main nav width|490|587|drift|T-1038|`shots/legal-light.png`|
|legal-03|legal|Main nav gap|2px|normal|drift|T-1038|`shots/legal-light.png`|
|legal-04|legal|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/legal-light.png`|
|legal-05|legal|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/legal-light.png`|
|legal-06|legal|Middle rail y|325|345|drift|T-1038|`shots/legal-light.png`|
|legal-07|legal|Middle rail height|222|170|drift|T-1038|`shots/legal-light.png`|
|legal-08|legal|Utility group x|969|1044|drift|T-1038|`shots/legal-light.png`|
|legal-09|legal|Utility group width|228|178|drift|T-1038|`shots/legal-light.png`|
|legal-10|legal|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/legal-light.png`|
|linked-01|linked|Main nav x|345|441|drift|T-1038|`shots/linked-light.png`|
|linked-02|linked|Main nav width|490|353|drift|T-1038|`shots/linked-light.png`|
|linked-03|linked|Main nav gap|2px|normal|drift|T-1038|`shots/linked-light.png`|
|linked-04|linked|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/linked-light.png`|
|linked-05|linked|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/linked-light.png`|
|linked-06|linked|Middle rail y|325|364|drift|T-1038|`shots/linked-light.png`|
|linked-07|linked|Middle rail height|222|170|drift|T-1038|`shots/linked-light.png`|
|linked-08|linked|Utility rail y|690|742|drift|T-1038|`shots/linked-light.png`|
|linked-09|linked|Utility rail height|170|118|drift|T-1038|`shots/linked-light.png`|
|linked-10|linked|Utility group x|969|1024|drift|T-1038|`shots/linked-light.png`|
|linked-11|linked|Utility group width|228|178|drift|T-1038|`shots/linked-light.png`|
|linked-12|linked|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/linked-light.png`|
|`listAdmin`-01|`listAdmin`|Main nav x|345|332|drift|T-1038|`shots/listAdmin-light.png`|
|`listAdmin`-02|`listAdmin`|Main nav width|490|587|drift|T-1038|`shots/listAdmin-light.png`|
|`listAdmin`-03|`listAdmin`|Main nav gap|2px|normal|drift|T-1038|`shots/listAdmin-light.png`|
|`listAdmin`-04|`listAdmin`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/listAdmin-light.png`|
|`listAdmin`-05|`listAdmin`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/listAdmin-light.png`|
|`listAdmin`-06|`listAdmin`|Middle rail y|325|345|drift|T-1038|`shots/listAdmin-light.png`|
|`listAdmin`-07|`listAdmin`|Middle rail height|222|170|drift|T-1038|`shots/listAdmin-light.png`|
|`listAdmin`-08|`listAdmin`|Utility group x|969|1040|drift|T-1038|`shots/listAdmin-light.png`|
|`listAdmin`-09|`listAdmin`|Utility group width|228|178|drift|T-1038|`shots/listAdmin-light.png`|
|`listAdmin`-10|`listAdmin`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/listAdmin-light.png`|
|`listStaff`-01|`listStaff`|Main nav x|345|443|drift|T-1038|`shots/listStaff-light.png`|
|`listStaff`-02|`listStaff`|Main nav width|490|353|drift|T-1038|`shots/listStaff-light.png`|
|`listStaff`-03|`listStaff`|Main nav gap|2px|normal|drift|T-1038|`shots/listStaff-light.png`|
|`listStaff`-04|`listStaff`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/listStaff-light.png`|
|`listStaff`-05|`listStaff`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/listStaff-light.png`|
|`listStaff`-06|`listStaff`|Middle rail y|325|364|drift|T-1038|`shots/listStaff-light.png`|
|`listStaff`-07|`listStaff`|Middle rail height|222|170|drift|T-1038|`shots/listStaff-light.png`|
|`listStaff`-08|`listStaff`|Utility rail y|690|742|drift|T-1038|`shots/listStaff-light.png`|
|`listStaff`-09|`listStaff`|Utility rail height|170|118|drift|T-1038|`shots/listStaff-light.png`|
|`listStaff`-10|`listStaff`|Utility group x|969|1028|drift|T-1038|`shots/listStaff-light.png`|
|`listStaff`-11|`listStaff`|Utility group width|228|178|drift|T-1038|`shots/listStaff-light.png`|
|`listStaff`-12|`listStaff`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/listStaff-light.png`|
|loadingatt-01|loadingatt|Main nav x|345|322|drift|T-1038|`shots/loadingatt-light.png`|
|loadingatt-02|loadingatt|Main nav width|490|587|drift|T-1038|`shots/loadingatt-light.png`|
|loadingatt-03|loadingatt|Main nav gap|2px|normal|drift|T-1038|`shots/loadingatt-light.png`|
|loadingatt-04|loadingatt|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/loadingatt-light.png`|
|loadingatt-05|loadingatt|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/loadingatt-light.png`|
|loadingatt-06|loadingatt|Middle rail y|325|345|drift|T-1038|`shots/loadingatt-light.png`|
|loadingatt-07|loadingatt|Middle rail height|222|170|drift|T-1038|`shots/loadingatt-light.png`|
|loadingatt-08|loadingatt|Utility group x|969|1019|drift|T-1038|`shots/loadingatt-light.png`|
|loadingatt-09|loadingatt|Utility group width|228|178|drift|T-1038|`shots/loadingatt-light.png`|
|loadingatt-10|loadingatt|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/loadingatt-light.png`|
|loadingchurch-01|loadingchurch|Main nav x|345|322|drift|T-1038|`shots/loadingchurch-light.png`|
|loadingchurch-02|loadingchurch|Main nav width|490|587|drift|T-1038|`shots/loadingchurch-light.png`|
|loadingchurch-03|loadingchurch|Main nav gap|2px|normal|drift|T-1038|`shots/loadingchurch-light.png`|
|loadingchurch-04|loadingchurch|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/loadingchurch-light.png`|
|loadingchurch-05|loadingchurch|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/loadingchurch-light.png`|
|loadingchurch-06|loadingchurch|Middle rail y|325|345|drift|T-1038|`shots/loadingchurch-light.png`|
|loadingchurch-07|loadingchurch|Middle rail height|222|170|drift|T-1038|`shots/loadingchurch-light.png`|
|loadingchurch-08|loadingchurch|Utility group x|969|1019|drift|T-1038|`shots/loadingchurch-light.png`|
|loadingchurch-09|loadingchurch|Utility group width|228|178|drift|T-1038|`shots/loadingchurch-light.png`|
|loadingchurch-10|loadingchurch|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/loadingchurch-light.png`|
|loadingdocs-01|loadingdocs|Main nav x|345|322|drift|T-1038|`shots/loadingdocs-light.png`|
|loadingdocs-02|loadingdocs|Main nav width|490|587|drift|T-1038|`shots/loadingdocs-light.png`|
|loadingdocs-03|loadingdocs|Main nav gap|2px|normal|drift|T-1038|`shots/loadingdocs-light.png`|
|loadingdocs-04|loadingdocs|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/loadingdocs-light.png`|
|loadingdocs-05|loadingdocs|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/loadingdocs-light.png`|
|loadingdocs-06|loadingdocs|Middle rail y|325|345|drift|T-1038|`shots/loadingdocs-light.png`|
|loadingdocs-07|loadingdocs|Middle rail height|222|170|drift|T-1038|`shots/loadingdocs-light.png`|
|loadingdocs-08|loadingdocs|Utility group x|969|1019|drift|T-1038|`shots/loadingdocs-light.png`|
|loadingdocs-09|loadingdocs|Utility group width|228|178|drift|T-1038|`shots/loadingdocs-light.png`|
|loadingdocs-10|loadingdocs|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/loadingdocs-light.png`|
|loadingintel-01|loadingintel|Main nav x|345|322|drift|T-1038|`shots/loadingintel-light.png`|
|loadingintel-02|loadingintel|Main nav width|490|587|drift|T-1038|`shots/loadingintel-light.png`|
|loadingintel-03|loadingintel|Main nav gap|2px|normal|drift|T-1038|`shots/loadingintel-light.png`|
|loadingintel-04|loadingintel|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/loadingintel-light.png`|
|loadingintel-05|loadingintel|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/loadingintel-light.png`|
|loadingintel-06|loadingintel|Middle rail y|325|345|drift|T-1038|`shots/loadingintel-light.png`|
|loadingintel-07|loadingintel|Middle rail height|222|170|drift|T-1038|`shots/loadingintel-light.png`|
|loadingintel-08|loadingintel|Utility group x|969|1019|drift|T-1038|`shots/loadingintel-light.png`|
|loadingintel-09|loadingintel|Utility group width|228|178|drift|T-1038|`shots/loadingintel-light.png`|
|loadingintel-10|loadingintel|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/loadingintel-light.png`|
|loadingjourney-01|loadingjourney|Main nav x|345|322|drift|T-1038|`shots/loadingjourney-light.png`|
|loadingjourney-02|loadingjourney|Main nav width|490|587|drift|T-1038|`shots/loadingjourney-light.png`|
|loadingjourney-03|loadingjourney|Main nav gap|2px|normal|drift|T-1038|`shots/loadingjourney-light.png`|
|loadingjourney-04|loadingjourney|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/loadingjourney-light.png`|
|loadingjourney-05|loadingjourney|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/loadingjourney-light.png`|
|loadingjourney-06|loadingjourney|Middle rail y|325|345|drift|T-1038|`shots/loadingjourney-light.png`|
|loadingjourney-07|loadingjourney|Middle rail height|222|170|drift|T-1038|`shots/loadingjourney-light.png`|
|loadingjourney-08|loadingjourney|Utility group x|969|1019|drift|T-1038|`shots/loadingjourney-light.png`|
|loadingjourney-09|loadingjourney|Utility group width|228|178|drift|T-1038|`shots/loadingjourney-light.png`|
|loadingjourney-10|loadingjourney|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/loadingjourney-light.png`|
|loadinglaunch-01|loadinglaunch|Main nav x|345|322|drift|T-1038|`shots/loadinglaunch-light.png`|
|loadinglaunch-02|loadinglaunch|Main nav width|490|587|drift|T-1038|`shots/loadinglaunch-light.png`|
|loadinglaunch-03|loadinglaunch|Main nav gap|2px|normal|drift|T-1038|`shots/loadinglaunch-light.png`|
|loadinglaunch-04|loadinglaunch|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/loadinglaunch-light.png`|
|loadinglaunch-05|loadinglaunch|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/loadinglaunch-light.png`|
|loadinglaunch-06|loadinglaunch|Middle rail y|325|345|drift|T-1038|`shots/loadinglaunch-light.png`|
|loadinglaunch-07|loadinglaunch|Middle rail height|222|170|drift|T-1038|`shots/loadinglaunch-light.png`|
|loadinglaunch-08|loadinglaunch|Utility group x|969|1019|drift|T-1038|`shots/loadinglaunch-light.png`|
|loadinglaunch-09|loadinglaunch|Utility group width|228|178|drift|T-1038|`shots/loadinglaunch-light.png`|
|loadinglaunch-10|loadinglaunch|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/loadinglaunch-light.png`|
|loadingtrends-01|loadingtrends|Main nav x|345|322|drift|T-1038|`shots/loadingtrends-light.png`|
|loadingtrends-02|loadingtrends|Main nav width|490|587|drift|T-1038|`shots/loadingtrends-light.png`|
|loadingtrends-03|loadingtrends|Main nav gap|2px|normal|drift|T-1038|`shots/loadingtrends-light.png`|
|loadingtrends-04|loadingtrends|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/loadingtrends-light.png`|
|loadingtrends-05|loadingtrends|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/loadingtrends-light.png`|
|loadingtrends-06|loadingtrends|Middle rail y|325|345|drift|T-1038|`shots/loadingtrends-light.png`|
|loadingtrends-07|loadingtrends|Middle rail height|222|170|drift|T-1038|`shots/loadingtrends-light.png`|
|loadingtrends-08|loadingtrends|Utility group x|969|1019|drift|T-1038|`shots/loadingtrends-light.png`|
|loadingtrends-09|loadingtrends|Utility group width|228|178|drift|T-1038|`shots/loadingtrends-light.png`|
|loadingtrends-10|loadingtrends|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/loadingtrends-light.png`|
|loadingwritten-01|loadingwritten|Main nav x|345|322|drift|T-1038|`shots/loadingwritten-light.png`|
|loadingwritten-02|loadingwritten|Main nav width|490|587|drift|T-1038|`shots/loadingwritten-light.png`|
|loadingwritten-03|loadingwritten|Main nav gap|2px|normal|drift|T-1038|`shots/loadingwritten-light.png`|
|loadingwritten-04|loadingwritten|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/loadingwritten-light.png`|
|loadingwritten-05|loadingwritten|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/loadingwritten-light.png`|
|loadingwritten-06|loadingwritten|Middle rail y|325|345|drift|T-1038|`shots/loadingwritten-light.png`|
|loadingwritten-07|loadingwritten|Middle rail height|222|170|drift|T-1038|`shots/loadingwritten-light.png`|
|loadingwritten-08|loadingwritten|Utility group x|969|1019|drift|T-1038|`shots/loadingwritten-light.png`|
|loadingwritten-09|loadingwritten|Utility group width|228|178|drift|T-1038|`shots/loadingwritten-light.png`|
|loadingwritten-10|loadingwritten|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/loadingwritten-light.png`|
|locked-01|locked|Main nav x|345|322|drift|T-1038|`shots/locked-light.png`|
|locked-02|locked|Main nav width|490|587|drift|T-1038|`shots/locked-light.png`|
|locked-03|locked|Main nav gap|2px|normal|drift|T-1038|`shots/locked-light.png`|
|locked-04|locked|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/locked-light.png`|
|locked-05|locked|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/locked-light.png`|
|locked-06|locked|Middle rail y|325|345|drift|T-1038|`shots/locked-light.png`|
|locked-07|locked|Middle rail height|222|170|drift|T-1038|`shots/locked-light.png`|
|locked-08|locked|Utility group x|969|1019|drift|T-1038|`shots/locked-light.png`|
|locked-09|locked|Utility group width|228|178|drift|T-1038|`shots/locked-light.png`|
|locked-10|locked|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/locked-light.png`|
|manage-01|manage|Main nav x|345|439|drift|T-1038|`shots/manage-light.png`|
|manage-02|manage|Main nav width|490|353|drift|T-1038|`shots/manage-light.png`|
|manage-03|manage|Main nav gap|2px|normal|drift|T-1038|`shots/manage-light.png`|
|manage-04|manage|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/manage-light.png`|
|manage-05|manage|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/manage-light.png`|
|manage-06|manage|Middle rail y|325|364|drift|T-1038|`shots/manage-light.png`|
|manage-07|manage|Middle rail height|222|170|drift|T-1038|`shots/manage-light.png`|
|manage-08|manage|Utility rail y|690|742|drift|T-1038|`shots/manage-light.png`|
|manage-09|manage|Utility rail height|170|118|drift|T-1038|`shots/manage-light.png`|
|manage-10|manage|Utility group x|969|1020|drift|T-1038|`shots/manage-light.png`|
|manage-11|manage|Utility group width|228|178|drift|T-1038|`shots/manage-light.png`|
|manage-12|manage|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/manage-light.png`|
|matt-01|matt|Main nav x|345|378|drift|T-1038|`shots/matt-light.png`|
|matt-02|matt|Main nav gap|2px|normal|drift|T-1038|`shots/matt-light.png`|
|matt-03|matt|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Documents|drift|T-1038|`shots/matt-light.png`|
|matt-04|matt|Middle rail y|325|364|drift|T-1038|`shots/matt-light.png`|
|matt-05|matt|Middle rail height|222|118|drift|T-1038|`shots/matt-light.png`|
|matt-06|matt|Utility group x|969|1036|drift|T-1038|`shots/matt-light.png`|
|matt-07|matt|Utility group width|228|178|drift|T-1038|`shots/matt-light.png`|
|matt-08|matt|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/matt-light.png`|
|mattend-01|mattend|Main nav x|345|378|drift|T-1038|`shots/mattend-light.png`|
|mattend-02|mattend|Main nav gap|2px|normal|drift|T-1038|`shots/mattend-light.png`|
|mattend-03|mattend|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Documents|drift|T-1038|`shots/mattend-light.png`|
|mattend-04|mattend|Middle rail y|325|364|drift|T-1038|`shots/mattend-light.png`|
|mattend-05|mattend|Middle rail height|222|118|drift|T-1038|`shots/mattend-light.png`|
|mattend-06|mattend|Utility group x|969|1036|drift|T-1038|`shots/mattend-light.png`|
|mattend-07|mattend|Utility group width|228|178|drift|T-1038|`shots/mattend-light.png`|
|mattend-08|mattend|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/mattend-light.png`|
|mcard-01|mcard|Main nav x|345|378|drift|T-1038|`shots/mcard-light.png`|
|mcard-02|mcard|Main nav gap|2px|normal|drift|T-1038|`shots/mcard-light.png`|
|mcard-03|mcard|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Documents|drift|T-1038|`shots/mcard-light.png`|
|mcard-04|mcard|Middle rail y|325|364|drift|T-1038|`shots/mcard-light.png`|
|mcard-05|mcard|Middle rail height|222|118|drift|T-1038|`shots/mcard-light.png`|
|mcard-06|mcard|Utility group x|969|1036|drift|T-1038|`shots/mcard-light.png`|
|mcard-07|mcard|Utility group width|228|178|drift|T-1038|`shots/mcard-light.png`|
|mcard-08|mcard|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/mcard-light.png`|
|mchurch-01|mchurch|Main nav x|345|378|drift|T-1038|`shots/mchurch-light.png`|
|mchurch-02|mchurch|Main nav gap|2px|normal|drift|T-1038|`shots/mchurch-light.png`|
|mchurch-03|mchurch|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Documents|drift|T-1038|`shots/mchurch-light.png`|
|mchurch-04|mchurch|Middle rail y|325|364|drift|T-1038|`shots/mchurch-light.png`|
|mchurch-05|mchurch|Middle rail height|222|118|drift|T-1038|`shots/mchurch-light.png`|
|mchurch-06|mchurch|Utility group x|969|1036|drift|T-1038|`shots/mchurch-light.png`|
|mchurch-07|mchurch|Utility group width|228|178|drift|T-1038|`shots/mchurch-light.png`|
|mchurch-08|mchurch|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/mchurch-light.png`|
|`memberAtt`-01|`memberAtt`|Main nav x|345|378|drift|T-1038|`shots/memberAtt-light.png`|
|`memberAtt`-02|`memberAtt`|Main nav gap|2px|normal|drift|T-1038|`shots/memberAtt-light.png`|
|`memberAtt`-03|`memberAtt`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Documents|drift|T-1038|`shots/memberAtt-light.png`|
|`memberAtt`-04|`memberAtt`|Middle rail y|325|364|drift|T-1038|`shots/memberAtt-light.png`|
|`memberAtt`-05|`memberAtt`|Middle rail height|222|118|drift|T-1038|`shots/memberAtt-light.png`|
|`memberAtt`-06|`memberAtt`|Utility group x|969|1036|drift|T-1038|`shots/memberAtt-light.png`|
|`memberAtt`-07|`memberAtt`|Utility group width|228|178|drift|T-1038|`shots/memberAtt-light.png`|
|`memberAtt`-08|`memberAtt`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/memberAtt-light.png`|
|`memberJourney`-01|`memberJourney`|Main nav x|345|378|drift|T-1038|`shots/memberJourney-light.png`|
|`memberJourney`-02|`memberJourney`|Main nav gap|2px|normal|drift|T-1038|`shots/memberJourney-light.png`|
|`memberJourney`-03|`memberJourney`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Documents|drift|T-1038|`shots/memberJourney-light.png`|
|`memberJourney`-04|`memberJourney`|Middle rail y|325|364|drift|T-1038|`shots/memberJourney-light.png`|
|`memberJourney`-05|`memberJourney`|Middle rail height|222|118|drift|T-1038|`shots/memberJourney-light.png`|
|`memberJourney`-06|`memberJourney`|Utility group x|969|1036|drift|T-1038|`shots/memberJourney-light.png`|
|`memberJourney`-07|`memberJourney`|Utility group width|228|178|drift|T-1038|`shots/memberJourney-light.png`|
|`memberJourney`-08|`memberJourney`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/memberJourney-light.png`|
|`memberList`-01|`memberList`|Main nav x|345|445|drift|T-1038|`shots/memberList-light.png`|
|`memberList`-02|`memberList`|Main nav width|490|353|drift|T-1038|`shots/memberList-light.png`|
|`memberList`-03|`memberList`|Main nav gap|2px|normal|drift|T-1038|`shots/memberList-light.png`|
|`memberList`-04|`memberList`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/memberList-light.png`|
|`memberList`-05|`memberList`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/memberList-light.png`|
|`memberList`-06|`memberList`|Middle rail y|325|364|drift|T-1038|`shots/memberList-light.png`|
|`memberList`-07|`memberList`|Middle rail height|222|170|drift|T-1038|`shots/memberList-light.png`|
|`memberList`-08|`memberList`|Utility rail y|690|742|drift|T-1038|`shots/memberList-light.png`|
|`memberList`-09|`memberList`|Utility rail height|170|118|drift|T-1038|`shots/memberList-light.png`|
|`memberList`-10|`memberList`|Utility group x|969|1032|drift|T-1038|`shots/memberList-light.png`|
|`memberList`-11|`memberList`|Utility group width|228|178|drift|T-1038|`shots/memberList-light.png`|
|`memberList`-12|`memberList`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/memberList-light.png`|
|`memberTrends`-01|`memberTrends`|Main nav x|345|378|drift|T-1038|`shots/memberTrends-light.png`|
|`memberTrends`-02|`memberTrends`|Main nav gap|2px|normal|drift|T-1038|`shots/memberTrends-light.png`|
|`memberTrends`-03|`memberTrends`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Documents|drift|T-1038|`shots/memberTrends-light.png`|
|`memberTrends`-04|`memberTrends`|Middle rail y|325|364|drift|T-1038|`shots/memberTrends-light.png`|
|`memberTrends`-05|`memberTrends`|Middle rail height|222|118|drift|T-1038|`shots/memberTrends-light.png`|
|`memberTrends`-06|`memberTrends`|Utility group x|969|1036|drift|T-1038|`shots/memberTrends-light.png`|
|`memberTrends`-07|`memberTrends`|Utility group width|228|178|drift|T-1038|`shots/memberTrends-light.png`|
|`memberTrends`-08|`memberTrends`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/memberTrends-light.png`|
|milestone-01|milestone|Main nav x|345|320|drift|T-1038|`shots/milestone-light.png`|
|milestone-02|milestone|Main nav width|490|587|drift|T-1038|`shots/milestone-light.png`|
|milestone-03|milestone|Main nav gap|2px|normal|drift|T-1038|`shots/milestone-light.png`|
|milestone-04|milestone|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/milestone-light.png`|
|milestone-05|milestone|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/milestone-light.png`|
|milestone-06|milestone|Middle rail y|325|345|drift|T-1038|`shots/milestone-light.png`|
|milestone-07|milestone|Middle rail height|222|170|drift|T-1038|`shots/milestone-light.png`|
|milestone-08|milestone|Utility group x|969|1015|drift|T-1038|`shots/milestone-light.png`|
|milestone-09|milestone|Utility group width|228|178|drift|T-1038|`shots/milestone-light.png`|
|milestone-10|milestone|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/milestone-light.png`|
|mine-01|mine|Main nav x|345|322|drift|T-1038|`shots/mine-light.png`|
|mine-02|mine|Main nav width|490|587|drift|T-1038|`shots/mine-light.png`|
|mine-03|mine|Main nav gap|2px|normal|drift|T-1038|`shots/mine-light.png`|
|mine-04|mine|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/mine-light.png`|
|mine-05|mine|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/mine-light.png`|
|mine-06|mine|Middle rail y|325|345|drift|T-1038|`shots/mine-light.png`|
|mine-07|mine|Middle rail height|222|170|drift|T-1038|`shots/mine-light.png`|
|mine-08|mine|Utility group x|969|1019|drift|T-1038|`shots/mine-light.png`|
|mine-09|mine|Utility group width|228|178|drift|T-1038|`shots/mine-light.png`|
|mine-10|mine|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/mine-light.png`|
|mintel-01|mintel|Main nav x|345|378|drift|T-1038|`shots/mintel-light.png`|
|mintel-02|mintel|Main nav gap|2px|normal|drift|T-1038|`shots/mintel-light.png`|
|mintel-03|mintel|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Documents|drift|T-1038|`shots/mintel-light.png`|
|mintel-04|mintel|Middle rail y|325|364|drift|T-1038|`shots/mintel-light.png`|
|mintel-05|mintel|Middle rail height|222|118|drift|T-1038|`shots/mintel-light.png`|
|mintel-06|mintel|Utility group x|969|1036|drift|T-1038|`shots/mintel-light.png`|
|mintel-07|mintel|Utility group width|228|178|drift|T-1038|`shots/mintel-light.png`|
|mintel-08|mintel|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/mintel-light.png`|
|`missingRun`-01|`missingRun`|Main nav x|345|442|drift|T-1038|`shots/missingRun-light.png`|
|`missingRun`-02|`missingRun`|Main nav width|490|353|drift|T-1038|`shots/missingRun-light.png`|
|`missingRun`-03|`missingRun`|Main nav gap|2px|normal|drift|T-1038|`shots/missingRun-light.png`|
|`missingRun`-04|`missingRun`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/missingRun-light.png`|
|`missingRun`-05|`missingRun`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/missingRun-light.png`|
|`missingRun`-06|`missingRun`|Middle rail y|325|364|drift|T-1038|`shots/missingRun-light.png`|
|`missingRun`-07|`missingRun`|Middle rail height|222|170|drift|T-1038|`shots/missingRun-light.png`|
|`missingRun`-08|`missingRun`|Utility rail y|690|742|drift|T-1038|`shots/missingRun-light.png`|
|`missingRun`-09|`missingRun`|Utility rail height|170|118|drift|T-1038|`shots/missingRun-light.png`|
|`missingRun`-10|`missingRun`|Utility group x|969|1027|drift|T-1038|`shots/missingRun-light.png`|
|`missingRun`-11|`missingRun`|Utility group width|228|178|drift|T-1038|`shots/missingRun-light.png`|
|`missingRun`-12|`missingRun`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/missingRun-light.png`|
|move-01|move|Main nav x|345|320|drift|T-1038|`shots/move-light.png`|
|move-02|move|Main nav width|490|587|drift|T-1038|`shots/move-light.png`|
|move-03|move|Main nav gap|2px|normal|drift|T-1038|`shots/move-light.png`|
|move-04|move|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/move-light.png`|
|move-05|move|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/move-light.png`|
|move-06|move|Middle rail y|325|345|drift|T-1038|`shots/move-light.png`|
|move-07|move|Middle rail height|222|170|drift|T-1038|`shots/move-light.png`|
|move-08|move|Utility group x|969|1015|drift|T-1038|`shots/move-light.png`|
|move-09|move|Utility group width|228|178|drift|T-1038|`shots/move-light.png`|
|move-10|move|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/move-light.png`|
|new-01|new|Main nav x|345|439|drift|T-1038|`shots/new-light.png`|
|new-02|new|Main nav width|490|353|drift|T-1038|`shots/new-light.png`|
|new-03|new|Main nav gap|2px|normal|drift|T-1038|`shots/new-light.png`|
|new-04|new|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/new-light.png`|
|new-05|new|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/new-light.png`|
|new-06|new|Middle rail y|325|364|drift|T-1038|`shots/new-light.png`|
|new-07|new|Middle rail height|222|170|drift|T-1038|`shots/new-light.png`|
|new-08|new|Utility rail y|690|742|drift|T-1038|`shots/new-light.png`|
|new-09|new|Utility rail height|170|118|drift|T-1038|`shots/new-light.png`|
|new-10|new|Utility group x|969|1020|drift|T-1038|`shots/new-light.png`|
|new-11|new|Utility group width|228|178|drift|T-1038|`shots/new-light.png`|
|new-12|new|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/new-light.png`|
|`newEnd`-01|`newEnd`|Main nav x|345|439|drift|T-1038|`shots/newEnd-light.png`|
|`newEnd`-02|`newEnd`|Main nav width|490|353|drift|T-1038|`shots/newEnd-light.png`|
|`newEnd`-03|`newEnd`|Main nav gap|2px|normal|drift|T-1038|`shots/newEnd-light.png`|
|`newEnd`-04|`newEnd`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/newEnd-light.png`|
|`newEnd`-05|`newEnd`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/newEnd-light.png`|
|`newEnd`-06|`newEnd`|Middle rail y|325|364|drift|T-1038|`shots/newEnd-light.png`|
|`newEnd`-07|`newEnd`|Middle rail height|222|170|drift|T-1038|`shots/newEnd-light.png`|
|`newEnd`-08|`newEnd`|Utility rail y|690|742|drift|T-1038|`shots/newEnd-light.png`|
|`newEnd`-09|`newEnd`|Utility rail height|170|118|drift|T-1038|`shots/newEnd-light.png`|
|`newEnd`-10|`newEnd`|Utility group x|969|1020|drift|T-1038|`shots/newEnd-light.png`|
|`newEnd`-11|`newEnd`|Utility group width|228|178|drift|T-1038|`shots/newEnd-light.png`|
|`newEnd`-12|`newEnd`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/newEnd-light.png`|
|`noAccess`-01|`noAccess`|Main nav x|345|322|drift|T-1038|`shots/noAccess-light.png`|
|`noAccess`-02|`noAccess`|Main nav width|490|587|drift|T-1038|`shots/noAccess-light.png`|
|`noAccess`-03|`noAccess`|Main nav gap|2px|normal|drift|T-1038|`shots/noAccess-light.png`|
|`noAccess`-04|`noAccess`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/noAccess-light.png`|
|`noAccess`-05|`noAccess`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/noAccess-light.png`|
|`noAccess`-06|`noAccess`|Middle rail y|325|345|drift|T-1038|`shots/noAccess-light.png`|
|`noAccess`-07|`noAccess`|Middle rail height|222|170|drift|T-1038|`shots/noAccess-light.png`|
|`noAccess`-08|`noAccess`|Utility group x|969|1019|drift|T-1038|`shots/noAccess-light.png`|
|`noAccess`-09|`noAccess`|Utility group width|228|178|drift|T-1038|`shots/noAccess-light.png`|
|`noAccess`-10|`noAccess`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/noAccess-light.png`|
|`noDiscovery`-01|`noDiscovery`|Main nav x|345|322|drift|T-1038|`shots/noDiscovery-light.png`|
|`noDiscovery`-02|`noDiscovery`|Main nav width|490|587|drift|T-1038|`shots/noDiscovery-light.png`|
|`noDiscovery`-03|`noDiscovery`|Main nav gap|2px|normal|drift|T-1038|`shots/noDiscovery-light.png`|
|`noDiscovery`-04|`noDiscovery`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/noDiscovery-light.png`|
|`noDiscovery`-05|`noDiscovery`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/noDiscovery-light.png`|
|`noDiscovery`-06|`noDiscovery`|Middle rail y|325|345|drift|T-1038|`shots/noDiscovery-light.png`|
|`noDiscovery`-07|`noDiscovery`|Middle rail height|222|170|drift|T-1038|`shots/noDiscovery-light.png`|
|`noDiscovery`-08|`noDiscovery`|Utility group x|969|1019|drift|T-1038|`shots/noDiscovery-light.png`|
|`noDiscovery`-09|`noDiscovery`|Utility group width|228|178|drift|T-1038|`shots/noDiscovery-light.png`|
|`noDiscovery`-10|`noDiscovery`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/noDiscovery-light.png`|
|`noNet`-01|`noNet`|Main nav x|345|322|drift|T-1038|`shots/noNet-light.png`|
|`noNet`-02|`noNet`|Main nav width|490|587|drift|T-1038|`shots/noNet-light.png`|
|`noNet`-03|`noNet`|Main nav gap|2px|normal|drift|T-1038|`shots/noNet-light.png`|
|`noNet`-04|`noNet`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/noNet-light.png`|
|`noNet`-05|`noNet`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/noNet-light.png`|
|`noNet`-06|`noNet`|Middle rail y|325|345|drift|T-1038|`shots/noNet-light.png`|
|`noNet`-07|`noNet`|Middle rail height|222|170|drift|T-1038|`shots/noNet-light.png`|
|`noNet`-08|`noNet`|Utility group x|969|1019|drift|T-1038|`shots/noNet-light.png`|
|`noNet`-09|`noNet`|Utility group width|228|178|drift|T-1038|`shots/noNet-light.png`|
|`noNet`-10|`noNet`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/noNet-light.png`|
|`noResidency`-01|`noResidency`|Main nav x|345|322|drift|T-1038|`shots/noResidency-light.png`|
|`noResidency`-02|`noResidency`|Main nav width|490|587|drift|T-1038|`shots/noResidency-light.png`|
|`noResidency`-03|`noResidency`|Main nav gap|2px|normal|drift|T-1038|`shots/noResidency-light.png`|
|`noResidency`-04|`noResidency`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/noResidency-light.png`|
|`noResidency`-05|`noResidency`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/noResidency-light.png`|
|`noResidency`-06|`noResidency`|Middle rail y|325|345|drift|T-1038|`shots/noResidency-light.png`|
|`noResidency`-07|`noResidency`|Middle rail height|222|170|drift|T-1038|`shots/noResidency-light.png`|
|`noResidency`-08|`noResidency`|Utility group x|969|1019|drift|T-1038|`shots/noResidency-light.png`|
|`noResidency`-09|`noResidency`|Utility group width|228|178|drift|T-1038|`shots/noResidency-light.png`|
|`noResidency`-10|`noResidency`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/noResidency-light.png`|
|`noTriage`-01|`noTriage`|Main nav x|345|322|drift|T-1038|`shots/noTriage-light.png`|
|`noTriage`-02|`noTriage`|Main nav width|490|587|drift|T-1038|`shots/noTriage-light.png`|
|`noTriage`-03|`noTriage`|Main nav gap|2px|normal|drift|T-1038|`shots/noTriage-light.png`|
|`noTriage`-04|`noTriage`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/noTriage-light.png`|
|`noTriage`-05|`noTriage`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/noTriage-light.png`|
|`noTriage`-06|`noTriage`|Middle rail y|325|345|drift|T-1038|`shots/noTriage-light.png`|
|`noTriage`-07|`noTriage`|Middle rail height|222|170|drift|T-1038|`shots/noTriage-light.png`|
|`noTriage`-08|`noTriage`|Utility group x|969|1019|drift|T-1038|`shots/noTriage-light.png`|
|`noTriage`-09|`noTriage`|Utility group width|228|178|drift|T-1038|`shots/noTriage-light.png`|
|`noTriage`-10|`noTriage`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/noTriage-light.png`|
|nwiki-01|nwiki|Main nav x|345|417|drift|T-1038|`shots/nwiki-light.png`|
|nwiki-02|nwiki|Main nav width|490|353|drift|T-1038|`shots/nwiki-light.png`|
|nwiki-03|nwiki|Main nav gap|2px|normal|drift|T-1038|`shots/nwiki-light.png`|
|nwiki-04|nwiki|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/nwiki-light.png`|
|nwiki-05|nwiki|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/nwiki-light.png`|
|nwiki-06|nwiki|Middle rail y|325|364|drift|T-1038|`shots/nwiki-light.png`|
|nwiki-07|nwiki|Middle rail height|222|170|drift|T-1038|`shots/nwiki-light.png`|
|nwiki-08|nwiki|Utility rail y|690|742|drift|T-1038|`shots/nwiki-light.png`|
|nwiki-09|nwiki|Utility rail height|170|118|drift|T-1038|`shots/nwiki-light.png`|
|nwiki-10|nwiki|Utility group x|969|977|drift|T-1038|`shots/nwiki-light.png`|
|`openWiki`-01|`openWiki`|Main nav x|345|297|drift|T-1038|`shots/openWiki-light.png`|
|`openWiki`-02|`openWiki`|Main nav width|490|587|drift|T-1038|`shots/openWiki-light.png`|
|`openWiki`-03|`openWiki`|Main nav gap|2px|normal|drift|T-1038|`shots/openWiki-light.png`|
|`openWiki`-04|`openWiki`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/openWiki-light.png`|
|`openWiki`-05|`openWiki`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/openWiki-light.png`|
|`openWiki`-06|`openWiki`|Middle rail y|325|345|drift|T-1038|`shots/openWiki-light.png`|
|`openWiki`-07|`openWiki`|Middle rail height|222|170|drift|T-1038|`shots/openWiki-light.png`|
|operator-01|operator|Main nav x|345|580|drift|T-1038|`shots/operator-light.png`|
|operator-02|operator|Main nav width|490|71|drift|T-1038|`shots/operator-light.png`|
|operator-03|operator|Main nav gap|2px|normal|drift|T-1038|`shots/operator-light.png`|
|operator-04|operator|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Wiki|drift|T-1038|`shots/operator-light.png`|
|operator-05|operator|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Documents|drift|T-1038|`shots/operator-light.png`|
|operator-06|operator|Middle rail y|325|384|drift|T-1038|`shots/operator-light.png`|
|operator-07|operator|Middle rail height|222|66|drift|T-1038|`shots/operator-light.png`|
|operator-08|operator|Utility group x|969|1019|drift|T-1038|`shots/operator-light.png`|
|operator-09|operator|Utility group width|228|178|drift|T-1038|`shots/operator-light.png`|
|operator-10|operator|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/operator-light.png`|
|orgadmin-01|orgadmin|Main nav x|345|417|drift|T-1038|`shots/orgadmin-light.png`|
|orgadmin-02|orgadmin|Main nav width|490|353|drift|T-1038|`shots/orgadmin-light.png`|
|orgadmin-03|orgadmin|Main nav gap|2px|normal|drift|T-1038|`shots/orgadmin-light.png`|
|orgadmin-04|orgadmin|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/orgadmin-light.png`|
|orgadmin-05|orgadmin|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/orgadmin-light.png`|
|orgadmin-06|orgadmin|Middle rail y|325|364|drift|T-1038|`shots/orgadmin-light.png`|
|orgadmin-07|orgadmin|Middle rail height|222|170|drift|T-1038|`shots/orgadmin-light.png`|
|orgadmin-08|orgadmin|Utility rail y|690|742|drift|T-1038|`shots/orgadmin-light.png`|
|orgadmin-09|orgadmin|Utility rail height|170|118|drift|T-1038|`shots/orgadmin-light.png`|
|orgadmin-10|orgadmin|Utility group x|969|977|drift|T-1038|`shots/orgadmin-light.png`|
|other-01|other|Main nav x|345|378|drift|T-1038|`shots/other-light.png`|
|other-02|other|Main nav gap|2px|normal|drift|T-1038|`shots/other-light.png`|
|other-03|other|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Documents|drift|T-1038|`shots/other-light.png`|
|other-04|other|Middle rail y|325|364|drift|T-1038|`shots/other-light.png`|
|other-05|other|Middle rail height|222|118|drift|T-1038|`shots/other-light.png`|
|other-06|other|Utility group x|969|1036|drift|T-1038|`shots/other-light.png`|
|other-07|other|Utility group width|228|178|drift|T-1038|`shots/other-light.png`|
|other-08|other|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/other-light.png`|
|`ownMenu`-01|`ownMenu`|Main nav x|345|503|drift|T-1038|`shots/ownMenu-light.png`|
|`ownMenu`-02|`ownMenu`|Main nav width|490|249|drift|T-1038|`shots/ownMenu-light.png`|
|`ownMenu`-03|`ownMenu`|Main nav gap|2px|normal|drift|T-1038|`shots/ownMenu-light.png`|
|`ownMenu`-04|`ownMenu`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Home, Wiki, Documents|drift|T-1038|`shots/ownMenu-light.png`|
|`ownMenu`-05|`ownMenu`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|People, Meetings, Messages, Tasks, Ministries, Launch, Plant Intelligence|drift|T-1038|`shots/ownMenu-light.png`|
|`ownMenu`-06|`ownMenu`|Middle rail y|325|267|drift|T-1038|`shots/ownMenu-light.png`|
|`ownMenu`-07|`ownMenu`|Middle rail height|222|378|drift|T-1038|`shots/ownMenu-light.png`|
|`ownMenu`-08|`ownMenu`|Utility group x|969|1044|drift|T-1038|`shots/ownMenu-light.png`|
|`ownMenu`-09|`ownMenu`|Utility group width|228|178|drift|T-1038|`shots/ownMenu-light.png`|
|`ownMenu`-10|`ownMenu`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/ownMenu-light.png`|
|`ownPreview`-01|`ownPreview`|Main nav x|345|503|drift|T-1038|`shots/ownPreview-light.png`|
|`ownPreview`-02|`ownPreview`|Main nav width|490|249|drift|T-1038|`shots/ownPreview-light.png`|
|`ownPreview`-03|`ownPreview`|Main nav gap|2px|normal|drift|T-1038|`shots/ownPreview-light.png`|
|`ownPreview`-04|`ownPreview`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Home, Wiki, Documents|drift|T-1038|`shots/ownPreview-light.png`|
|`ownPreview`-05|`ownPreview`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|People, Meetings, Messages, Tasks, Ministries, Launch, Plant Intelligence|drift|T-1038|`shots/ownPreview-light.png`|
|`ownPreview`-06|`ownPreview`|Middle rail y|325|267|drift|T-1038|`shots/ownPreview-light.png`|
|`ownPreview`-07|`ownPreview`|Middle rail height|222|378|drift|T-1038|`shots/ownPreview-light.png`|
|`ownPreview`-08|`ownPreview`|Utility group x|969|1044|drift|T-1038|`shots/ownPreview-light.png`|
|`ownPreview`-09|`ownPreview`|Utility group width|228|178|drift|T-1038|`shots/ownPreview-light.png`|
|`ownPreview`-10|`ownPreview`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/ownPreview-light.png`|
|`patternEnd`-01|`patternEnd`|Main nav x|345|450|drift|T-1038|`shots/patternEnd-light.png`|
|`patternEnd`-02|`patternEnd`|Main nav width|490|353|drift|T-1038|`shots/patternEnd-light.png`|
|`patternEnd`-03|`patternEnd`|Main nav gap|2px|normal|drift|T-1038|`shots/patternEnd-light.png`|
|`patternEnd`-04|`patternEnd`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/patternEnd-light.png`|
|`patternEnd`-05|`patternEnd`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/patternEnd-light.png`|
|`patternEnd`-06|`patternEnd`|Middle rail y|325|364|drift|T-1038|`shots/patternEnd-light.png`|
|`patternEnd`-07|`patternEnd`|Middle rail height|222|170|drift|T-1038|`shots/patternEnd-light.png`|
|`patternEnd`-08|`patternEnd`|Utility rail y|690|742|drift|T-1038|`shots/patternEnd-light.png`|
|`patternEnd`-09|`patternEnd`|Utility rail height|170|118|drift|T-1038|`shots/patternEnd-light.png`|
|`patternEnd`-10|`patternEnd`|Utility group x|969|1042|drift|T-1038|`shots/patternEnd-light.png`|
|`patternEnd`-11|`patternEnd`|Utility group width|228|178|drift|T-1038|`shots/patternEnd-light.png`|
|`patternEnd`-12|`patternEnd`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/patternEnd-light.png`|
|`patternRated`-01|`patternRated`|Main nav x|345|450|drift|T-1038|`shots/patternRated-light.png`|
|`patternRated`-02|`patternRated`|Main nav width|490|353|drift|T-1038|`shots/patternRated-light.png`|
|`patternRated`-03|`patternRated`|Main nav gap|2px|normal|drift|T-1038|`shots/patternRated-light.png`|
|`patternRated`-04|`patternRated`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/patternRated-light.png`|
|`patternRated`-05|`patternRated`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/patternRated-light.png`|
|`patternRated`-06|`patternRated`|Middle rail y|325|364|drift|T-1038|`shots/patternRated-light.png`|
|`patternRated`-07|`patternRated`|Middle rail height|222|170|drift|T-1038|`shots/patternRated-light.png`|
|`patternRated`-08|`patternRated`|Utility rail y|690|742|drift|T-1038|`shots/patternRated-light.png`|
|`patternRated`-09|`patternRated`|Utility rail height|170|118|drift|T-1038|`shots/patternRated-light.png`|
|`patternRated`-10|`patternRated`|Utility group x|969|1042|drift|T-1038|`shots/patternRated-light.png`|
|`patternRated`-11|`patternRated`|Utility group width|228|178|drift|T-1038|`shots/patternRated-light.png`|
|`patternRated`-12|`patternRated`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/patternRated-light.png`|
|`patternRegion`-01|`patternRegion`|Main nav x|345|450|drift|T-1038|`shots/patternRegion-light.png`|
|`patternRegion`-02|`patternRegion`|Main nav width|490|353|drift|T-1038|`shots/patternRegion-light.png`|
|`patternRegion`-03|`patternRegion`|Main nav gap|2px|normal|drift|T-1038|`shots/patternRegion-light.png`|
|`patternRegion`-04|`patternRegion`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/patternRegion-light.png`|
|`patternRegion`-05|`patternRegion`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/patternRegion-light.png`|
|`patternRegion`-06|`patternRegion`|Middle rail y|325|364|drift|T-1038|`shots/patternRegion-light.png`|
|`patternRegion`-07|`patternRegion`|Middle rail height|222|170|drift|T-1038|`shots/patternRegion-light.png`|
|`patternRegion`-08|`patternRegion`|Utility rail y|690|742|drift|T-1038|`shots/patternRegion-light.png`|
|`patternRegion`-09|`patternRegion`|Utility rail height|170|118|drift|T-1038|`shots/patternRegion-light.png`|
|`patternRegion`-10|`patternRegion`|Utility group x|969|1042|drift|T-1038|`shots/patternRegion-light.png`|
|`patternRegion`-11|`patternRegion`|Utility group width|228|178|drift|T-1038|`shots/patternRegion-light.png`|
|`patternRegion`-12|`patternRegion`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/patternRegion-light.png`|
|`patternSaveError`-01|`patternSaveError`|Main nav x|345|450|drift|T-1038|`shots/patternSaveError-light.png`|
|`patternSaveError`-02|`patternSaveError`|Main nav width|490|353|drift|T-1038|`shots/patternSaveError-light.png`|
|`patternSaveError`-03|`patternSaveError`|Main nav gap|2px|normal|drift|T-1038|`shots/patternSaveError-light.png`|
|`patternSaveError`-04|`patternSaveError`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/patternSaveError-light.png`|
|`patternSaveError`-05|`patternSaveError`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/patternSaveError-light.png`|
|`patternSaveError`-06|`patternSaveError`|Middle rail y|325|364|drift|T-1038|`shots/patternSaveError-light.png`|
|`patternSaveError`-07|`patternSaveError`|Middle rail height|222|170|drift|T-1038|`shots/patternSaveError-light.png`|
|`patternSaveError`-08|`patternSaveError`|Utility rail y|690|742|drift|T-1038|`shots/patternSaveError-light.png`|
|`patternSaveError`-09|`patternSaveError`|Utility rail height|170|118|drift|T-1038|`shots/patternSaveError-light.png`|
|`patternSaveError`-10|`patternSaveError`|Utility group x|969|1042|drift|T-1038|`shots/patternSaveError-light.png`|
|`patternSaveError`-11|`patternSaveError`|Utility group width|228|178|drift|T-1038|`shots/patternSaveError-light.png`|
|`patternSaveError`-12|`patternSaveError`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/patternSaveError-light.png`|
|person-01|person|Main nav x|345|439|drift|T-1038|`shots/person-light.png`|
|person-02|person|Main nav width|490|353|drift|T-1038|`shots/person-light.png`|
|person-03|person|Main nav gap|2px|normal|drift|T-1038|`shots/person-light.png`|
|person-04|person|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/person-light.png`|
|person-05|person|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/person-light.png`|
|person-06|person|Middle rail y|325|364|drift|T-1038|`shots/person-light.png`|
|person-07|person|Middle rail height|222|170|drift|T-1038|`shots/person-light.png`|
|person-08|person|Utility rail y|690|742|drift|T-1038|`shots/person-light.png`|
|person-09|person|Utility rail height|170|118|drift|T-1038|`shots/person-light.png`|
|person-10|person|Utility group x|969|1020|drift|T-1038|`shots/person-light.png`|
|person-11|person|Utility group width|228|178|drift|T-1038|`shots/person-light.png`|
|person-12|person|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/person-light.png`|
|`personEnd`-01|`personEnd`|Main nav x|345|439|drift|T-1038|`shots/personEnd-light.png`|
|`personEnd`-02|`personEnd`|Main nav width|490|353|drift|T-1038|`shots/personEnd-light.png`|
|`personEnd`-03|`personEnd`|Main nav gap|2px|normal|drift|T-1038|`shots/personEnd-light.png`|
|`personEnd`-04|`personEnd`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/personEnd-light.png`|
|`personEnd`-05|`personEnd`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/personEnd-light.png`|
|`personEnd`-06|`personEnd`|Middle rail y|325|364|drift|T-1038|`shots/personEnd-light.png`|
|`personEnd`-07|`personEnd`|Middle rail height|222|170|drift|T-1038|`shots/personEnd-light.png`|
|`personEnd`-08|`personEnd`|Utility rail y|690|742|drift|T-1038|`shots/personEnd-light.png`|
|`personEnd`-09|`personEnd`|Utility rail height|170|118|drift|T-1038|`shots/personEnd-light.png`|
|`personEnd`-10|`personEnd`|Utility group x|969|1020|drift|T-1038|`shots/personEnd-light.png`|
|`personEnd`-11|`personEnd`|Utility group width|228|178|drift|T-1038|`shots/personEnd-light.png`|
|`personEnd`-12|`personEnd`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/personEnd-light.png`|
|phase-01|phase|Main nav x|345|322|drift|T-1038|`shots/phase-light.png`|
|phase-02|phase|Main nav width|490|587|drift|T-1038|`shots/phase-light.png`|
|phase-03|phase|Main nav gap|2px|normal|drift|T-1038|`shots/phase-light.png`|
|phase-04|phase|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/phase-light.png`|
|phase-05|phase|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/phase-light.png`|
|phase-06|phase|Middle rail y|325|345|drift|T-1038|`shots/phase-light.png`|
|phase-07|phase|Middle rail height|222|170|drift|T-1038|`shots/phase-light.png`|
|phase-08|phase|Utility group x|969|1019|drift|T-1038|`shots/phase-light.png`|
|phase-09|phase|Utility group width|228|178|drift|T-1038|`shots/phase-light.png`|
|phase-10|phase|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/phase-light.png`|
|pipeline-01|pipeline|Main nav x|345|414|drift|T-1038|`shots/pipeline-light.png`|
|pipeline-02|pipeline|Main nav width|490|353|drift|T-1038|`shots/pipeline-light.png`|
|pipeline-03|pipeline|Main nav gap|2px|normal|drift|T-1038|`shots/pipeline-light.png`|
|pipeline-04|pipeline|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/pipeline-light.png`|
|pipeline-05|pipeline|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/pipeline-light.png`|
|pipeline-06|pipeline|Middle rail y|325|364|drift|T-1038|`shots/pipeline-light.png`|
|pipeline-07|pipeline|Middle rail height|222|170|drift|T-1038|`shots/pipeline-light.png`|
|pipeline-08|pipeline|Utility rail y|690|742|drift|T-1038|`shots/pipeline-light.png`|
|pipeline-09|pipeline|Utility rail height|170|118|drift|T-1038|`shots/pipeline-light.png`|
|pipeline-10|pipeline|Utility group x|969|970|drift|T-1038|`shots/pipeline-light.png`|
|`pipelineEnd`-01|`pipelineEnd`|Main nav x|345|414|drift|T-1038|`shots/pipelineEnd-light.png`|
|`pipelineEnd`-02|`pipelineEnd`|Main nav width|490|353|drift|T-1038|`shots/pipelineEnd-light.png`|
|`pipelineEnd`-03|`pipelineEnd`|Main nav gap|2px|normal|drift|T-1038|`shots/pipelineEnd-light.png`|
|`pipelineEnd`-04|`pipelineEnd`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/pipelineEnd-light.png`|
|`pipelineEnd`-05|`pipelineEnd`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/pipelineEnd-light.png`|
|`pipelineEnd`-06|`pipelineEnd`|Middle rail y|325|364|drift|T-1038|`shots/pipelineEnd-light.png`|
|`pipelineEnd`-07|`pipelineEnd`|Middle rail height|222|170|drift|T-1038|`shots/pipelineEnd-light.png`|
|`pipelineEnd`-08|`pipelineEnd`|Utility rail y|690|742|drift|T-1038|`shots/pipelineEnd-light.png`|
|`pipelineEnd`-09|`pipelineEnd`|Utility rail height|170|118|drift|T-1038|`shots/pipelineEnd-light.png`|
|`pipelineEnd`-10|`pipelineEnd`|Utility group x|969|970|drift|T-1038|`shots/pipelineEnd-light.png`|
|`plantEnd`-01|`plantEnd`|Main nav x|345|442|drift|T-1038|`shots/plantEnd-light.png`|
|`plantEnd`-02|`plantEnd`|Main nav width|490|353|drift|T-1038|`shots/plantEnd-light.png`|
|`plantEnd`-03|`plantEnd`|Main nav gap|2px|normal|drift|T-1038|`shots/plantEnd-light.png`|
|`plantEnd`-04|`plantEnd`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/plantEnd-light.png`|
|`plantEnd`-05|`plantEnd`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/plantEnd-light.png`|
|`plantEnd`-06|`plantEnd`|Middle rail y|325|364|drift|T-1038|`shots/plantEnd-light.png`|
|`plantEnd`-07|`plantEnd`|Middle rail height|222|170|drift|T-1038|`shots/plantEnd-light.png`|
|`plantEnd`-08|`plantEnd`|Utility rail y|690|742|drift|T-1038|`shots/plantEnd-light.png`|
|`plantEnd`-09|`plantEnd`|Utility rail height|170|118|drift|T-1038|`shots/plantEnd-light.png`|
|`plantEnd`-10|`plantEnd`|Utility group x|969|1027|drift|T-1038|`shots/plantEnd-light.png`|
|`plantEnd`-11|`plantEnd`|Utility group width|228|178|drift|T-1038|`shots/plantEnd-light.png`|
|`plantEnd`-12|`plantEnd`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/plantEnd-light.png`|
|`portfolioEnd`-01|`portfolioEnd`|Main nav x|345|442|drift|T-1038|`shots/portfolioEnd-light.png`|
|`portfolioEnd`-02|`portfolioEnd`|Main nav width|490|353|drift|T-1038|`shots/portfolioEnd-light.png`|
|`portfolioEnd`-03|`portfolioEnd`|Main nav gap|2px|normal|drift|T-1038|`shots/portfolioEnd-light.png`|
|`portfolioEnd`-04|`portfolioEnd`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/portfolioEnd-light.png`|
|`portfolioEnd`-05|`portfolioEnd`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/portfolioEnd-light.png`|
|`portfolioEnd`-06|`portfolioEnd`|Middle rail y|325|364|drift|T-1038|`shots/portfolioEnd-light.png`|
|`portfolioEnd`-07|`portfolioEnd`|Middle rail height|222|170|drift|T-1038|`shots/portfolioEnd-light.png`|
|`portfolioEnd`-08|`portfolioEnd`|Utility rail y|690|742|drift|T-1038|`shots/portfolioEnd-light.png`|
|`portfolioEnd`-09|`portfolioEnd`|Utility rail height|170|118|drift|T-1038|`shots/portfolioEnd-light.png`|
|`portfolioEnd`-10|`portfolioEnd`|Utility group x|969|1027|drift|T-1038|`shots/portfolioEnd-light.png`|
|`portfolioEnd`-11|`portfolioEnd`|Utility group width|228|178|drift|T-1038|`shots/portfolioEnd-light.png`|
|`portfolioEnd`-12|`portfolioEnd`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/portfolioEnd-light.png`|
|postpone-01|postpone|Main nav x|345|320|drift|T-1038|`shots/postpone-light.png`|
|postpone-02|postpone|Main nav width|490|587|drift|T-1038|`shots/postpone-light.png`|
|postpone-03|postpone|Main nav gap|2px|normal|drift|T-1038|`shots/postpone-light.png`|
|postpone-04|postpone|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/postpone-light.png`|
|postpone-05|postpone|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/postpone-light.png`|
|postpone-06|postpone|Middle rail y|325|345|drift|T-1038|`shots/postpone-light.png`|
|postpone-07|postpone|Middle rail height|222|170|drift|T-1038|`shots/postpone-light.png`|
|postpone-08|postpone|Utility group x|969|1015|drift|T-1038|`shots/postpone-light.png`|
|postpone-09|postpone|Utility group width|228|178|drift|T-1038|`shots/postpone-light.png`|
|postpone-10|postpone|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/postpone-light.png`|
|preview-01|preview|Main nav x|345|322|drift|T-1038|`shots/preview-light.png`|
|preview-02|preview|Main nav width|490|587|drift|T-1038|`shots/preview-light.png`|
|preview-03|preview|Main nav gap|2px|normal|drift|T-1038|`shots/preview-light.png`|
|preview-04|preview|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/preview-light.png`|
|preview-05|preview|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/preview-light.png`|
|preview-06|preview|Middle rail y|325|345|drift|T-1038|`shots/preview-light.png`|
|preview-07|preview|Middle rail height|222|170|drift|T-1038|`shots/preview-light.png`|
|preview-08|preview|Utility group x|969|1019|drift|T-1038|`shots/preview-light.png`|
|preview-09|preview|Utility group width|228|178|drift|T-1038|`shots/preview-light.png`|
|preview-10|preview|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/preview-light.png`|
|private-01|private|Main nav x|345|503|drift|T-1038|`shots/private-light.png`|
|private-02|private|Main nav width|490|249|drift|T-1038|`shots/private-light.png`|
|private-03|private|Main nav gap|2px|normal|drift|T-1038|`shots/private-light.png`|
|private-04|private|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Home, Wiki, Documents|drift|T-1038|`shots/private-light.png`|
|private-05|private|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|People, Meetings, Messages, Tasks, Ministries, Launch, Plant Intelligence|drift|T-1038|`shots/private-light.png`|
|private-06|private|Middle rail y|325|267|drift|T-1038|`shots/private-light.png`|
|private-07|private|Middle rail height|222|378|drift|T-1038|`shots/private-light.png`|
|private-08|private|Utility group x|969|1044|drift|T-1038|`shots/private-light.png`|
|private-09|private|Utility group width|228|178|drift|T-1038|`shots/private-light.png`|
|private-10|private|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/private-light.png`|
|`privateEnd`-01|`privateEnd`|Main nav x|345|503|drift|T-1038|`shots/privateEnd-light.png`|
|`privateEnd`-02|`privateEnd`|Main nav width|490|249|drift|T-1038|`shots/privateEnd-light.png`|
|`privateEnd`-03|`privateEnd`|Main nav gap|2px|normal|drift|T-1038|`shots/privateEnd-light.png`|
|`privateEnd`-04|`privateEnd`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Home, Wiki, Documents|drift|T-1038|`shots/privateEnd-light.png`|
|`privateEnd`-05|`privateEnd`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|People, Meetings, Messages, Tasks, Ministries, Launch, Plant Intelligence|drift|T-1038|`shots/privateEnd-light.png`|
|`privateEnd`-06|`privateEnd`|Middle rail y|325|267|drift|T-1038|`shots/privateEnd-light.png`|
|`privateEnd`-07|`privateEnd`|Middle rail height|222|378|drift|T-1038|`shots/privateEnd-light.png`|
|`privateEnd`-08|`privateEnd`|Utility group x|969|1044|drift|T-1038|`shots/privateEnd-light.png`|
|`privateEnd`-09|`privateEnd`|Utility group width|228|178|drift|T-1038|`shots/privateEnd-light.png`|
|`privateEnd`-10|`privateEnd`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/privateEnd-light.png`|
|`privateHome`-01|`privateHome`|Main nav x|345|503|drift|T-1038|`shots/privateHome-light.png`|
|`privateHome`-02|`privateHome`|Main nav width|490|249|drift|T-1038|`shots/privateHome-light.png`|
|`privateHome`-03|`privateHome`|Main nav gap|2px|normal|drift|T-1038|`shots/privateHome-light.png`|
|`privateHome`-04|`privateHome`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Home, Wiki, Documents|drift|T-1038|`shots/privateHome-light.png`|
|`privateHome`-05|`privateHome`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|People, Meetings, Messages, Tasks, Ministries, Launch, Plant Intelligence|drift|T-1038|`shots/privateHome-light.png`|
|`privateHome`-06|`privateHome`|Middle rail y|325|267|drift|T-1038|`shots/privateHome-light.png`|
|`privateHome`-07|`privateHome`|Middle rail height|222|378|drift|T-1038|`shots/privateHome-light.png`|
|`privateHome`-08|`privateHome`|Utility group x|969|1044|drift|T-1038|`shots/privateHome-light.png`|
|`privateHome`-09|`privateHome`|Utility group width|228|178|drift|T-1038|`shots/privateHome-light.png`|
|`privateHome`-10|`privateHome`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/privateHome-light.png`|
|program-01|program|Main nav x|345|439|drift|T-1038|`shots/program-light.png`|
|program-02|program|Main nav width|490|353|drift|T-1038|`shots/program-light.png`|
|program-03|program|Main nav gap|2px|normal|drift|T-1038|`shots/program-light.png`|
|program-04|program|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/program-light.png`|
|program-05|program|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/program-light.png`|
|program-06|program|Middle rail y|325|364|drift|T-1038|`shots/program-light.png`|
|program-07|program|Middle rail height|222|170|drift|T-1038|`shots/program-light.png`|
|program-08|program|Utility rail y|690|742|drift|T-1038|`shots/program-light.png`|
|program-09|program|Utility rail height|170|118|drift|T-1038|`shots/program-light.png`|
|program-10|program|Utility group x|969|1020|drift|T-1038|`shots/program-light.png`|
|program-11|program|Utility group width|228|178|drift|T-1038|`shots/program-light.png`|
|program-12|program|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/program-light.png`|
|`programEnd`-01|`programEnd`|Main nav x|345|439|drift|T-1038|`shots/programEnd-light.png`|
|`programEnd`-02|`programEnd`|Main nav width|490|353|drift|T-1038|`shots/programEnd-light.png`|
|`programEnd`-03|`programEnd`|Main nav gap|2px|normal|drift|T-1038|`shots/programEnd-light.png`|
|`programEnd`-04|`programEnd`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/programEnd-light.png`|
|`programEnd`-05|`programEnd`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/programEnd-light.png`|
|`programEnd`-06|`programEnd`|Middle rail y|325|364|drift|T-1038|`shots/programEnd-light.png`|
|`programEnd`-07|`programEnd`|Middle rail height|222|170|drift|T-1038|`shots/programEnd-light.png`|
|`programEnd`-08|`programEnd`|Utility rail y|690|742|drift|T-1038|`shots/programEnd-light.png`|
|`programEnd`-09|`programEnd`|Utility rail height|170|118|drift|T-1038|`shots/programEnd-light.png`|
|`programEnd`-10|`programEnd`|Utility group x|969|1020|drift|T-1038|`shots/programEnd-light.png`|
|`programEnd`-11|`programEnd`|Utility group width|228|178|drift|T-1038|`shots/programEnd-light.png`|
|`programEnd`-12|`programEnd`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/programEnd-light.png`|
|programs-01|programs|Main nav x|345|439|drift|T-1038|`shots/programs-light.png`|
|programs-02|programs|Main nav width|490|353|drift|T-1038|`shots/programs-light.png`|
|programs-03|programs|Main nav gap|2px|normal|drift|T-1038|`shots/programs-light.png`|
|programs-04|programs|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/programs-light.png`|
|programs-05|programs|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/programs-light.png`|
|programs-06|programs|Middle rail y|325|364|drift|T-1038|`shots/programs-light.png`|
|programs-07|programs|Middle rail height|222|170|drift|T-1038|`shots/programs-light.png`|
|programs-08|programs|Utility rail y|690|742|drift|T-1038|`shots/programs-light.png`|
|programs-09|programs|Utility rail height|170|118|drift|T-1038|`shots/programs-light.png`|
|programs-10|programs|Utility group x|969|1020|drift|T-1038|`shots/programs-light.png`|
|programs-11|programs|Utility group width|228|178|drift|T-1038|`shots/programs-light.png`|
|programs-12|programs|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/programs-light.png`|
|queue-01|queue|Main nav x|345|580|drift|T-1038|`shots/queue-light.png`|
|queue-02|queue|Main nav width|490|71|drift|T-1038|`shots/queue-light.png`|
|queue-03|queue|Main nav gap|2px|normal|drift|T-1038|`shots/queue-light.png`|
|queue-04|queue|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Wiki|drift|T-1038|`shots/queue-light.png`|
|queue-05|queue|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Documents|drift|T-1038|`shots/queue-light.png`|
|queue-06|queue|Middle rail y|325|384|drift|T-1038|`shots/queue-light.png`|
|queue-07|queue|Middle rail height|222|66|drift|T-1038|`shots/queue-light.png`|
|queue-08|queue|Utility group x|969|1019|drift|T-1038|`shots/queue-light.png`|
|queue-09|queue|Utility group width|228|178|drift|T-1038|`shots/queue-light.png`|
|queue-10|queue|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/queue-light.png`|
|rating-01|rating|Main nav x|345|329|drift|T-1038|`shots/rating-light.png`|
|rating-02|rating|Main nav width|490|587|drift|T-1038|`shots/rating-light.png`|
|rating-03|rating|Main nav gap|2px|normal|drift|T-1038|`shots/rating-light.png`|
|rating-04|rating|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/rating-light.png`|
|rating-05|rating|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/rating-light.png`|
|rating-06|rating|Middle rail y|325|345|drift|T-1038|`shots/rating-light.png`|
|rating-07|rating|Middle rail height|222|170|drift|T-1038|`shots/rating-light.png`|
|rating-08|rating|Utility group x|969|1034|drift|T-1038|`shots/rating-light.png`|
|rating-09|rating|Utility group width|228|178|drift|T-1038|`shots/rating-light.png`|
|rating-10|rating|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/rating-light.png`|
|`ratingError`-01|`ratingError`|Main nav x|345|329|drift|T-1038|`shots/ratingError-light.png`|
|`ratingError`-02|`ratingError`|Main nav width|490|587|drift|T-1038|`shots/ratingError-light.png`|
|`ratingError`-03|`ratingError`|Main nav gap|2px|normal|drift|T-1038|`shots/ratingError-light.png`|
|`ratingError`-04|`ratingError`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/ratingError-light.png`|
|`ratingError`-05|`ratingError`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/ratingError-light.png`|
|`ratingError`-06|`ratingError`|Middle rail y|325|345|drift|T-1038|`shots/ratingError-light.png`|
|`ratingError`-07|`ratingError`|Middle rail height|222|170|drift|T-1038|`shots/ratingError-light.png`|
|`ratingError`-08|`ratingError`|Utility group x|969|1034|drift|T-1038|`shots/ratingError-light.png`|
|`ratingError`-09|`ratingError`|Utility group width|228|178|drift|T-1038|`shots/ratingError-light.png`|
|`ratingError`-10|`ratingError`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/ratingError-light.png`|
|`ratingSave`-01|`ratingSave`|Main nav x|345|329|drift|T-1038|`shots/ratingSave-light.png`|
|`ratingSave`-02|`ratingSave`|Main nav width|490|587|drift|T-1038|`shots/ratingSave-light.png`|
|`ratingSave`-03|`ratingSave`|Main nav gap|2px|normal|drift|T-1038|`shots/ratingSave-light.png`|
|`ratingSave`-04|`ratingSave`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/ratingSave-light.png`|
|`ratingSave`-05|`ratingSave`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/ratingSave-light.png`|
|`ratingSave`-06|`ratingSave`|Middle rail y|325|345|drift|T-1038|`shots/ratingSave-light.png`|
|`ratingSave`-07|`ratingSave`|Middle rail height|222|170|drift|T-1038|`shots/ratingSave-light.png`|
|`ratingSave`-08|`ratingSave`|Utility group x|969|1034|drift|T-1038|`shots/ratingSave-light.png`|
|`ratingSave`-09|`ratingSave`|Utility group width|228|178|drift|T-1038|`shots/ratingSave-light.png`|
|`ratingSave`-10|`ratingSave`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/ratingSave-light.png`|
|`readOnly`-01|`readOnly`|Main nav x|345|378|drift|T-1038|`shots/readOnly-light.png`|
|`readOnly`-02|`readOnly`|Main nav gap|2px|normal|drift|T-1038|`shots/readOnly-light.png`|
|`readOnly`-03|`readOnly`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Documents|drift|T-1038|`shots/readOnly-light.png`|
|`readOnly`-04|`readOnly`|Middle rail y|325|364|drift|T-1038|`shots/readOnly-light.png`|
|`readOnly`-05|`readOnly`|Middle rail height|222|118|drift|T-1038|`shots/readOnly-light.png`|
|`readOnly`-06|`readOnly`|Utility group x|969|1036|drift|T-1038|`shots/readOnly-light.png`|
|`readOnly`-07|`readOnly`|Utility group width|228|178|drift|T-1038|`shots/readOnly-light.png`|
|`readOnly`-08|`readOnly`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/readOnly-light.png`|
|reading-01|reading|Main nav x|345|438|drift|T-1038|`shots/reading-light.png`|
|reading-02|reading|Main nav width|490|370|drift|T-1038|`shots/reading-light.png`|
|reading-03|reading|Main nav gap|2px|normal|drift|T-1038|`shots/reading-light.png`|
|reading-04|reading|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Home, My residency, Wiki, Documents|drift|T-1038|`shots/reading-light.png`|
|reading-05|reading|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|People, Meetings, Messages, Tasks, Ministries, Launch, Plant Intelligence|drift|T-1038|`shots/reading-light.png`|
|reading-06|reading|Middle rail y|325|267|drift|T-1038|`shots/reading-light.png`|
|reading-07|reading|Middle rail height|222|378|drift|T-1038|`shots/reading-light.png`|
|reading-08|reading|Utility group x|969|1035|drift|T-1038|`shots/reading-light.png`|
|reading-09|reading|Utility group width|228|178|drift|T-1038|`shots/reading-light.png`|
|reading-10|reading|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/reading-light.png`|
|refused-01|refused|Main nav x|345|503|drift|T-1038|`shots/refused-light.png`|
|refused-02|refused|Main nav width|490|249|drift|T-1038|`shots/refused-light.png`|
|refused-03|refused|Main nav gap|2px|normal|drift|T-1038|`shots/refused-light.png`|
|refused-04|refused|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Home, Wiki, Documents|drift|T-1038|`shots/refused-light.png`|
|refused-05|refused|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|People, Meetings, Messages, Tasks, Ministries, Launch, Plant Intelligence|drift|T-1038|`shots/refused-light.png`|
|refused-06|refused|Middle rail y|325|267|drift|T-1038|`shots/refused-light.png`|
|refused-07|refused|Middle rail height|222|378|drift|T-1038|`shots/refused-light.png`|
|refused-08|refused|Utility group x|969|1044|drift|T-1038|`shots/refused-light.png`|
|refused-09|refused|Utility group width|228|178|drift|T-1038|`shots/refused-light.png`|
|refused-10|refused|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/refused-light.png`|
|remove-01|remove|Main nav x|345|439|drift|T-1038|`shots/remove-light.png`|
|remove-02|remove|Main nav width|490|353|drift|T-1038|`shots/remove-light.png`|
|remove-03|remove|Main nav gap|2px|normal|drift|T-1038|`shots/remove-light.png`|
|remove-04|remove|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/remove-light.png`|
|remove-05|remove|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/remove-light.png`|
|remove-06|remove|Middle rail y|325|364|drift|T-1038|`shots/remove-light.png`|
|remove-07|remove|Middle rail height|222|170|drift|T-1038|`shots/remove-light.png`|
|remove-08|remove|Utility rail y|690|742|drift|T-1038|`shots/remove-light.png`|
|remove-09|remove|Utility rail height|170|118|drift|T-1038|`shots/remove-light.png`|
|remove-10|remove|Utility group x|969|1020|drift|T-1038|`shots/remove-light.png`|
|remove-11|remove|Utility group width|228|178|drift|T-1038|`shots/remove-light.png`|
|remove-12|remove|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/remove-light.png`|
|resident-01|resident|Main nav x|345|438|drift|T-1038|`shots/resident-light.png`|
|resident-02|resident|Main nav width|490|370|drift|T-1038|`shots/resident-light.png`|
|resident-03|resident|Main nav gap|2px|normal|drift|T-1038|`shots/resident-light.png`|
|resident-04|resident|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Home, My residency, Wiki, Documents|drift|T-1038|`shots/resident-light.png`|
|resident-05|resident|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|People, Meetings, Messages, Tasks, Ministries, Launch, Plant Intelligence|drift|T-1038|`shots/resident-light.png`|
|resident-06|resident|Middle rail y|325|267|drift|T-1038|`shots/resident-light.png`|
|resident-07|resident|Middle rail height|222|378|drift|T-1038|`shots/resident-light.png`|
|resident-08|resident|Utility group x|969|1035|drift|T-1038|`shots/resident-light.png`|
|resident-09|resident|Utility group width|228|178|drift|T-1038|`shots/resident-light.png`|
|resident-10|resident|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/resident-light.png`|
|`residentEnd`-01|`residentEnd`|Main nav x|345|438|drift|T-1038|`shots/residentEnd-light.png`|
|`residentEnd`-02|`residentEnd`|Main nav width|490|370|drift|T-1038|`shots/residentEnd-light.png`|
|`residentEnd`-03|`residentEnd`|Main nav gap|2px|normal|drift|T-1038|`shots/residentEnd-light.png`|
|`residentEnd`-04|`residentEnd`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Home, My residency, Wiki, Documents|drift|T-1038|`shots/residentEnd-light.png`|
|`residentEnd`-05|`residentEnd`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|People, Meetings, Messages, Tasks, Ministries, Launch, Plant Intelligence|drift|T-1038|`shots/residentEnd-light.png`|
|`residentEnd`-06|`residentEnd`|Middle rail y|325|267|drift|T-1038|`shots/residentEnd-light.png`|
|`residentEnd`-07|`residentEnd`|Middle rail height|222|378|drift|T-1038|`shots/residentEnd-light.png`|
|`residentEnd`-08|`residentEnd`|Utility group x|969|1035|drift|T-1038|`shots/residentEnd-light.png`|
|`residentEnd`-09|`residentEnd`|Utility group width|228|178|drift|T-1038|`shots/residentEnd-light.png`|
|`residentEnd`-10|`residentEnd`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/residentEnd-light.png`|
|restricted-01|restricted|Main nav x|345|420|drift|T-1038|`shots/restricted-light.png`|
|restricted-02|restricted|Main nav width|490|353|drift|T-1038|`shots/restricted-light.png`|
|restricted-03|restricted|Main nav gap|2px|normal|drift|T-1038|`shots/restricted-light.png`|
|restricted-04|restricted|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/restricted-light.png`|
|restricted-05|restricted|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/restricted-light.png`|
|restricted-06|restricted|Middle rail y|325|364|drift|T-1038|`shots/restricted-light.png`|
|restricted-07|restricted|Middle rail height|222|170|drift|T-1038|`shots/restricted-light.png`|
|restricted-08|restricted|Utility rail y|690|742|drift|T-1038|`shots/restricted-light.png`|
|restricted-09|restricted|Utility rail height|170|118|drift|T-1038|`shots/restricted-light.png`|
|restricted-10|restricted|Utility group x|969|982|drift|T-1038|`shots/restricted-light.png`|
|`restrictedRoster`-01|`restrictedRoster`|Main nav x|345|432|drift|T-1038|`shots/restrictedRoster-light.png`|
|`restrictedRoster`-02|`restrictedRoster`|Main nav width|490|353|drift|T-1038|`shots/restrictedRoster-light.png`|
|`restrictedRoster`-03|`restrictedRoster`|Main nav gap|2px|normal|drift|T-1038|`shots/restrictedRoster-light.png`|
|`restrictedRoster`-04|`restrictedRoster`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/restrictedRoster-light.png`|
|`restrictedRoster`-05|`restrictedRoster`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/restrictedRoster-light.png`|
|`restrictedRoster`-06|`restrictedRoster`|Middle rail y|325|364|drift|T-1038|`shots/restrictedRoster-light.png`|
|`restrictedRoster`-07|`restrictedRoster`|Middle rail height|222|170|drift|T-1038|`shots/restrictedRoster-light.png`|
|`restrictedRoster`-08|`restrictedRoster`|Utility rail y|690|742|drift|T-1038|`shots/restrictedRoster-light.png`|
|`restrictedRoster`-09|`restrictedRoster`|Utility rail height|170|118|drift|T-1038|`shots/restrictedRoster-light.png`|
|`restrictedRoster`-10|`restrictedRoster`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/restrictedRoster-light.png`|
|retire-01|retire|Main nav x|345|439|drift|T-1038|`shots/retire-light.png`|
|retire-02|retire|Main nav width|490|353|drift|T-1038|`shots/retire-light.png`|
|retire-03|retire|Main nav gap|2px|normal|drift|T-1038|`shots/retire-light.png`|
|retire-04|retire|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/retire-light.png`|
|retire-05|retire|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/retire-light.png`|
|retire-06|retire|Middle rail y|325|364|drift|T-1038|`shots/retire-light.png`|
|retire-07|retire|Middle rail height|222|170|drift|T-1038|`shots/retire-light.png`|
|retire-08|retire|Utility rail y|690|742|drift|T-1038|`shots/retire-light.png`|
|retire-09|retire|Utility rail height|170|118|drift|T-1038|`shots/retire-light.png`|
|retire-10|retire|Utility group x|969|1020|drift|T-1038|`shots/retire-light.png`|
|retire-11|retire|Utility group width|228|178|drift|T-1038|`shots/retire-light.png`|
|retire-12|retire|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/retire-light.png`|
|retired-01|retired|Main nav x|345|414|drift|T-1038|`shots/retired-light.png`|
|retired-02|retired|Main nav width|490|353|drift|T-1038|`shots/retired-light.png`|
|retired-03|retired|Main nav gap|2px|normal|drift|T-1038|`shots/retired-light.png`|
|retired-04|retired|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/retired-light.png`|
|retired-05|retired|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/retired-light.png`|
|retired-06|retired|Middle rail y|325|364|drift|T-1038|`shots/retired-light.png`|
|retired-07|retired|Middle rail height|222|170|drift|T-1038|`shots/retired-light.png`|
|retired-08|retired|Utility rail y|690|742|drift|T-1038|`shots/retired-light.png`|
|retired-09|retired|Utility rail height|170|118|drift|T-1038|`shots/retired-light.png`|
|retired-10|retired|Utility group x|969|970|drift|T-1038|`shots/retired-light.png`|
|review-01|review|Main nav x|345|439|drift|T-1038|`shots/review-light.png`|
|review-02|review|Main nav width|490|353|drift|T-1038|`shots/review-light.png`|
|review-03|review|Main nav gap|2px|normal|drift|T-1038|`shots/review-light.png`|
|review-04|review|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/review-light.png`|
|review-05|review|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/review-light.png`|
|review-06|review|Middle rail y|325|364|drift|T-1038|`shots/review-light.png`|
|review-07|review|Middle rail height|222|170|drift|T-1038|`shots/review-light.png`|
|review-08|review|Utility rail y|690|742|drift|T-1038|`shots/review-light.png`|
|review-09|review|Utility rail height|170|118|drift|T-1038|`shots/review-light.png`|
|review-10|review|Utility group x|969|1020|drift|T-1038|`shots/review-light.png`|
|review-11|review|Utility group width|228|178|drift|T-1038|`shots/review-light.png`|
|review-12|review|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/review-light.png`|
|reviewer-01|reviewer|Main nav x|345|453|drift|T-1038|`shots/reviewer-light.png`|
|reviewer-02|reviewer|Main nav width|490|353|drift|T-1038|`shots/reviewer-light.png`|
|reviewer-03|reviewer|Main nav gap|2px|normal|drift|T-1038|`shots/reviewer-light.png`|
|reviewer-04|reviewer|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/reviewer-light.png`|
|reviewer-05|reviewer|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/reviewer-light.png`|
|reviewer-06|reviewer|Middle rail y|325|364|drift|T-1038|`shots/reviewer-light.png`|
|reviewer-07|reviewer|Middle rail height|222|170|drift|T-1038|`shots/reviewer-light.png`|
|reviewer-08|reviewer|Utility rail y|690|742|drift|T-1038|`shots/reviewer-light.png`|
|reviewer-09|reviewer|Utility rail height|170|118|drift|T-1038|`shots/reviewer-light.png`|
|reviewer-10|reviewer|Utility group x|969|1048|drift|T-1038|`shots/reviewer-light.png`|
|reviewer-11|reviewer|Utility group width|228|178|drift|T-1038|`shots/reviewer-light.png`|
|reviewer-12|reviewer|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/reviewer-light.png`|
|reviews-01|reviews|Main nav x|345|439|drift|T-1038|`shots/reviews-light.png`|
|reviews-02|reviews|Main nav width|490|353|drift|T-1038|`shots/reviews-light.png`|
|reviews-03|reviews|Main nav gap|2px|normal|drift|T-1038|`shots/reviews-light.png`|
|reviews-04|reviews|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/reviews-light.png`|
|reviews-05|reviews|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/reviews-light.png`|
|reviews-06|reviews|Middle rail y|325|364|drift|T-1038|`shots/reviews-light.png`|
|reviews-07|reviews|Middle rail height|222|170|drift|T-1038|`shots/reviews-light.png`|
|reviews-08|reviews|Utility rail y|690|742|drift|T-1038|`shots/reviews-light.png`|
|reviews-09|reviews|Utility rail height|170|118|drift|T-1038|`shots/reviews-light.png`|
|reviews-10|reviews|Utility group x|969|1020|drift|T-1038|`shots/reviews-light.png`|
|reviews-11|reviews|Utility group width|228|178|drift|T-1038|`shots/reviews-light.png`|
|reviews-12|reviews|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/reviews-light.png`|
|roster-01|roster|Main nav x|345|441|drift|T-1038|`shots/roster-light.png`|
|roster-02|roster|Main nav width|490|353|drift|T-1038|`shots/roster-light.png`|
|roster-03|roster|Main nav gap|2px|normal|drift|T-1038|`shots/roster-light.png`|
|roster-04|roster|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/roster-light.png`|
|roster-05|roster|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/roster-light.png`|
|roster-06|roster|Middle rail y|325|364|drift|T-1038|`shots/roster-light.png`|
|roster-07|roster|Middle rail height|222|170|drift|T-1038|`shots/roster-light.png`|
|roster-08|roster|Utility rail y|690|742|drift|T-1038|`shots/roster-light.png`|
|roster-09|roster|Utility rail height|170|118|drift|T-1038|`shots/roster-light.png`|
|roster-10|roster|Utility group x|969|1024|drift|T-1038|`shots/roster-light.png`|
|roster-11|roster|Utility group width|228|178|drift|T-1038|`shots/roster-light.png`|
|roster-12|roster|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/roster-light.png`|
|run-01|run|Main nav x|345|580|drift|T-1038|`shots/run-light.png`|
|run-02|run|Main nav width|490|71|drift|T-1038|`shots/run-light.png`|
|run-03|run|Main nav gap|2px|normal|drift|T-1038|`shots/run-light.png`|
|run-04|run|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Wiki|drift|T-1038|`shots/run-light.png`|
|run-05|run|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Documents|drift|T-1038|`shots/run-light.png`|
|run-06|run|Middle rail y|325|384|drift|T-1038|`shots/run-light.png`|
|run-07|run|Middle rail height|222|66|drift|T-1038|`shots/run-light.png`|
|run-08|run|Utility group x|969|1019|drift|T-1038|`shots/run-light.png`|
|run-09|run|Utility group width|228|178|drift|T-1038|`shots/run-light.png`|
|run-10|run|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/run-light.png`|
|`saveFail`-01|`saveFail`|Main nav x|345|329|drift|T-1038|`shots/saveFail-light.png`|
|`saveFail`-02|`saveFail`|Main nav width|490|587|drift|T-1038|`shots/saveFail-light.png`|
|`saveFail`-03|`saveFail`|Main nav gap|2px|normal|drift|T-1038|`shots/saveFail-light.png`|
|`saveFail`-04|`saveFail`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/saveFail-light.png`|
|`saveFail`-05|`saveFail`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/saveFail-light.png`|
|`saveFail`-06|`saveFail`|Middle rail y|325|345|drift|T-1038|`shots/saveFail-light.png`|
|`saveFail`-07|`saveFail`|Middle rail height|222|170|drift|T-1038|`shots/saveFail-light.png`|
|`saveFail`-08|`saveFail`|Utility group x|969|1034|drift|T-1038|`shots/saveFail-light.png`|
|`saveFail`-09|`saveFail`|Utility group width|228|178|drift|T-1038|`shots/saveFail-light.png`|
|`saveFail`-10|`saveFail`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/saveFail-light.png`|
|`savedPreview`-01|`savedPreview`|Main nav x|345|503|drift|T-1038|`shots/savedPreview-light.png`|
|`savedPreview`-02|`savedPreview`|Main nav width|490|249|drift|T-1038|`shots/savedPreview-light.png`|
|`savedPreview`-03|`savedPreview`|Main nav gap|2px|normal|drift|T-1038|`shots/savedPreview-light.png`|
|`savedPreview`-04|`savedPreview`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Home, Wiki, Documents|drift|T-1038|`shots/savedPreview-light.png`|
|`savedPreview`-05|`savedPreview`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|People, Meetings, Messages, Tasks, Ministries, Launch, Plant Intelligence|drift|T-1038|`shots/savedPreview-light.png`|
|`savedPreview`-06|`savedPreview`|Middle rail y|325|267|drift|T-1038|`shots/savedPreview-light.png`|
|`savedPreview`-07|`savedPreview`|Middle rail height|222|378|drift|T-1038|`shots/savedPreview-light.png`|
|`savedPreview`-08|`savedPreview`|Utility group x|969|1044|drift|T-1038|`shots/savedPreview-light.png`|
|`savedPreview`-09|`savedPreview`|Utility group width|228|178|drift|T-1038|`shots/savedPreview-light.png`|
|`savedPreview`-10|`savedPreview`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/savedPreview-light.png`|
|`scheduleEnd`-01|`scheduleEnd`|Main nav x|345|320|drift|T-1038|`shots/scheduleEnd-light.png`|
|`scheduleEnd`-02|`scheduleEnd`|Main nav width|490|587|drift|T-1038|`shots/scheduleEnd-light.png`|
|`scheduleEnd`-03|`scheduleEnd`|Main nav gap|2px|normal|drift|T-1038|`shots/scheduleEnd-light.png`|
|`scheduleEnd`-04|`scheduleEnd`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/scheduleEnd-light.png`|
|`scheduleEnd`-05|`scheduleEnd`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/scheduleEnd-light.png`|
|`scheduleEnd`-06|`scheduleEnd`|Middle rail y|325|345|drift|T-1038|`shots/scheduleEnd-light.png`|
|`scheduleEnd`-07|`scheduleEnd`|Middle rail height|222|170|drift|T-1038|`shots/scheduleEnd-light.png`|
|`scheduleEnd`-08|`scheduleEnd`|Utility group x|969|1015|drift|T-1038|`shots/scheduleEnd-light.png`|
|`scheduleEnd`-09|`scheduleEnd`|Utility group width|228|178|drift|T-1038|`shots/scheduleEnd-light.png`|
|`scheduleEnd`-10|`scheduleEnd`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/scheduleEnd-light.png`|
|sedit-01|sedit|Main nav x|345|407|drift|T-1038|`shots/sedit-light.png`|
|sedit-02|sedit|Main nav width|490|353|drift|T-1038|`shots/sedit-light.png`|
|sedit-03|sedit|Main nav gap|2px|normal|drift|T-1038|`shots/sedit-light.png`|
|sedit-04|sedit|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/sedit-light.png`|
|sedit-05|sedit|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/sedit-light.png`|
|sedit-06|sedit|Middle rail y|325|364|drift|T-1038|`shots/sedit-light.png`|
|sedit-07|sedit|Middle rail height|222|170|drift|T-1038|`shots/sedit-light.png`|
|sedit-08|sedit|Utility rail y|690|742|drift|T-1038|`shots/sedit-light.png`|
|sedit-09|sedit|Utility rail height|170|118|drift|T-1038|`shots/sedit-light.png`|
|sent-01|sent|Main nav x|345|432|drift|T-1038|`shots/sent-light.png`|
|sent-02|sent|Main nav width|490|353|drift|T-1038|`shots/sent-light.png`|
|sent-03|sent|Main nav gap|2px|normal|drift|T-1038|`shots/sent-light.png`|
|sent-04|sent|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/sent-light.png`|
|sent-05|sent|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/sent-light.png`|
|sent-06|sent|Middle rail y|325|364|drift|T-1038|`shots/sent-light.png`|
|sent-07|sent|Middle rail height|222|170|drift|T-1038|`shots/sent-light.png`|
|sent-08|sent|Utility rail y|690|742|drift|T-1038|`shots/sent-light.png`|
|sent-09|sent|Utility rail height|170|118|drift|T-1038|`shots/sent-light.png`|
|sent-10|sent|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/sent-light.png`|
|staff-01|staff|Main nav x|345|418|drift|T-1038|`shots/staff-light.png`|
|staff-02|staff|Main nav width|490|353|drift|T-1038|`shots/staff-light.png`|
|staff-03|staff|Main nav gap|2px|normal|drift|T-1038|`shots/staff-light.png`|
|staff-04|staff|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/staff-light.png`|
|staff-05|staff|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/staff-light.png`|
|staff-06|staff|Middle rail y|325|364|drift|T-1038|`shots/staff-light.png`|
|staff-07|staff|Middle rail height|222|170|drift|T-1038|`shots/staff-light.png`|
|staff-08|staff|Utility rail y|690|742|drift|T-1038|`shots/staff-light.png`|
|staff-09|staff|Utility rail height|170|118|drift|T-1038|`shots/staff-light.png`|
|staff-10|staff|Utility group x|969|978|drift|T-1038|`shots/staff-light.png`|
|`staffOnly`-01|`staffOnly`|Main nav x|345|322|drift|T-1038|`shots/staffOnly-light.png`|
|`staffOnly`-02|`staffOnly`|Main nav width|490|587|drift|T-1038|`shots/staffOnly-light.png`|
|`staffOnly`-03|`staffOnly`|Main nav gap|2px|normal|drift|T-1038|`shots/staffOnly-light.png`|
|`staffOnly`-04|`staffOnly`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/staffOnly-light.png`|
|`staffOnly`-05|`staffOnly`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/staffOnly-light.png`|
|`staffOnly`-06|`staffOnly`|Middle rail y|325|345|drift|T-1038|`shots/staffOnly-light.png`|
|`staffOnly`-07|`staffOnly`|Middle rail height|222|170|drift|T-1038|`shots/staffOnly-light.png`|
|`staffOnly`-08|`staffOnly`|Utility group x|969|1019|drift|T-1038|`shots/staffOnly-light.png`|
|`staffOnly`-09|`staffOnly`|Utility group width|228|178|drift|T-1038|`shots/staffOnly-light.png`|
|`staffOnly`-10|`staffOnly`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/staffOnly-light.png`|
|`staffReview`-01|`staffReview`|Main nav x|345|443|drift|T-1038|`shots/staffReview-light.png`|
|`staffReview`-02|`staffReview`|Main nav width|490|353|drift|T-1038|`shots/staffReview-light.png`|
|`staffReview`-03|`staffReview`|Main nav gap|2px|normal|drift|T-1038|`shots/staffReview-light.png`|
|`staffReview`-04|`staffReview`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/staffReview-light.png`|
|`staffReview`-05|`staffReview`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/staffReview-light.png`|
|`staffReview`-06|`staffReview`|Middle rail y|325|364|drift|T-1038|`shots/staffReview-light.png`|
|`staffReview`-07|`staffReview`|Middle rail height|222|170|drift|T-1038|`shots/staffReview-light.png`|
|`staffReview`-08|`staffReview`|Utility rail y|690|742|drift|T-1038|`shots/staffReview-light.png`|
|`staffReview`-09|`staffReview`|Utility rail height|170|118|drift|T-1038|`shots/staffReview-light.png`|
|`staffReview`-10|`staffReview`|Utility group x|969|1028|drift|T-1038|`shots/staffReview-light.png`|
|`staffReview`-11|`staffReview`|Utility group width|228|178|drift|T-1038|`shots/staffReview-light.png`|
|`staffReview`-12|`staffReview`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/staffReview-light.png`|
|stages-01|stages|Main nav x|345|414|drift|T-1038|`shots/stages-light.png`|
|stages-02|stages|Main nav width|490|353|drift|T-1038|`shots/stages-light.png`|
|stages-03|stages|Main nav gap|2px|normal|drift|T-1038|`shots/stages-light.png`|
|stages-04|stages|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/stages-light.png`|
|stages-05|stages|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/stages-light.png`|
|stages-06|stages|Middle rail y|325|364|drift|T-1038|`shots/stages-light.png`|
|stages-07|stages|Middle rail height|222|170|drift|T-1038|`shots/stages-light.png`|
|stages-08|stages|Utility rail y|690|742|drift|T-1038|`shots/stages-light.png`|
|stages-09|stages|Utility rail height|170|118|drift|T-1038|`shots/stages-light.png`|
|stages-10|stages|Utility group x|969|970|drift|T-1038|`shots/stages-light.png`|
|stale-01|stale|Main nav x|345|414|drift|T-1038|`shots/stale-light.png`|
|stale-02|stale|Main nav width|490|353|drift|T-1038|`shots/stale-light.png`|
|stale-03|stale|Main nav gap|2px|normal|drift|T-1038|`shots/stale-light.png`|
|stale-04|stale|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/stale-light.png`|
|stale-05|stale|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/stale-light.png`|
|stale-06|stale|Middle rail y|325|364|drift|T-1038|`shots/stale-light.png`|
|stale-07|stale|Middle rail height|222|170|drift|T-1038|`shots/stale-light.png`|
|stale-08|stale|Utility rail y|690|742|drift|T-1038|`shots/stale-light.png`|
|stale-09|stale|Utility rail height|170|118|drift|T-1038|`shots/stale-light.png`|
|stale-10|stale|Utility group x|969|970|drift|T-1038|`shots/stale-light.png`|
|swiki-01|swiki|Main nav x|345|407|drift|T-1038|`shots/swiki-light.png`|
|swiki-02|swiki|Main nav width|490|353|drift|T-1038|`shots/swiki-light.png`|
|swiki-03|swiki|Main nav gap|2px|normal|drift|T-1038|`shots/swiki-light.png`|
|swiki-04|swiki|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/swiki-light.png`|
|swiki-05|swiki|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/swiki-light.png`|
|swiki-06|swiki|Middle rail y|325|364|drift|T-1038|`shots/swiki-light.png`|
|swiki-07|swiki|Middle rail height|222|170|drift|T-1038|`shots/swiki-light.png`|
|swiki-08|swiki|Utility rail y|690|742|drift|T-1038|`shots/swiki-light.png`|
|swiki-09|swiki|Utility rail height|170|118|drift|T-1038|`shots/swiki-light.png`|
|tag-01|tag|Main nav x|345|322|drift|T-1038|`shots/tag-light.png`|
|tag-02|tag|Main nav width|490|587|drift|T-1038|`shots/tag-light.png`|
|tag-03|tag|Main nav gap|2px|normal|drift|T-1038|`shots/tag-light.png`|
|tag-04|tag|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/tag-light.png`|
|tag-05|tag|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/tag-light.png`|
|tag-06|tag|Middle rail y|325|345|drift|T-1038|`shots/tag-light.png`|
|tag-07|tag|Middle rail height|222|170|drift|T-1038|`shots/tag-light.png`|
|tag-08|tag|Utility group x|969|1019|drift|T-1038|`shots/tag-light.png`|
|tag-09|tag|Utility group width|228|178|drift|T-1038|`shots/tag-light.png`|
|tag-10|tag|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/tag-light.png`|
|target-01|target|Main nav x|345|414|drift|T-1038|`shots/target-light.png`|
|target-02|target|Main nav width|490|353|drift|T-1038|`shots/target-light.png`|
|target-03|target|Main nav gap|2px|normal|drift|T-1038|`shots/target-light.png`|
|target-04|target|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/target-light.png`|
|target-05|target|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/target-light.png`|
|target-06|target|Middle rail y|325|364|drift|T-1038|`shots/target-light.png`|
|target-07|target|Middle rail height|222|170|drift|T-1038|`shots/target-light.png`|
|target-08|target|Utility rail y|690|742|drift|T-1038|`shots/target-light.png`|
|target-09|target|Utility rail height|170|118|drift|T-1038|`shots/target-light.png`|
|target-10|target|Utility group x|969|970|drift|T-1038|`shots/target-light.png`|
|`trendAlerts`-01|`trendAlerts`|Main nav x|345|329|drift|T-1038|`shots/trendAlerts-light.png`|
|`trendAlerts`-02|`trendAlerts`|Main nav width|490|587|drift|T-1038|`shots/trendAlerts-light.png`|
|`trendAlerts`-03|`trendAlerts`|Main nav gap|2px|normal|drift|T-1038|`shots/trendAlerts-light.png`|
|`trendAlerts`-04|`trendAlerts`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/trendAlerts-light.png`|
|`trendAlerts`-05|`trendAlerts`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/trendAlerts-light.png`|
|`trendAlerts`-06|`trendAlerts`|Middle rail y|325|345|drift|T-1038|`shots/trendAlerts-light.png`|
|`trendAlerts`-07|`trendAlerts`|Middle rail height|222|170|drift|T-1038|`shots/trendAlerts-light.png`|
|`trendAlerts`-08|`trendAlerts`|Utility group x|969|1034|drift|T-1038|`shots/trendAlerts-light.png`|
|`trendAlerts`-09|`trendAlerts`|Utility group width|228|178|drift|T-1038|`shots/trendAlerts-light.png`|
|`trendAlerts`-10|`trendAlerts`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/trendAlerts-light.png`|
|trends-01|trends|Main nav x|345|322|drift|T-1038|`shots/trends-light.png`|
|trends-02|trends|Main nav width|490|587|drift|T-1038|`shots/trends-light.png`|
|trends-03|trends|Main nav gap|2px|normal|drift|T-1038|`shots/trends-light.png`|
|trends-04|trends|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/trends-light.png`|
|trends-05|trends|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/trends-light.png`|
|trends-06|trends|Middle rail y|325|345|drift|T-1038|`shots/trends-light.png`|
|trends-07|trends|Middle rail height|222|170|drift|T-1038|`shots/trends-light.png`|
|trends-08|trends|Utility group x|969|1019|drift|T-1038|`shots/trends-light.png`|
|trends-09|trends|Utility group width|228|178|drift|T-1038|`shots/trends-light.png`|
|trends-10|trends|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/trends-light.png`|
|triage-01|triage|Main nav x|345|580|drift|T-1038|`shots/triage-light.png`|
|triage-02|triage|Main nav width|490|71|drift|T-1038|`shots/triage-light.png`|
|triage-03|triage|Main nav gap|2px|normal|drift|T-1038|`shots/triage-light.png`|
|triage-04|triage|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Wiki|drift|T-1038|`shots/triage-light.png`|
|triage-05|triage|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Documents|drift|T-1038|`shots/triage-light.png`|
|triage-06|triage|Middle rail y|325|384|drift|T-1038|`shots/triage-light.png`|
|triage-07|triage|Middle rail height|222|66|drift|T-1038|`shots/triage-light.png`|
|triage-08|triage|Utility group x|969|1019|drift|T-1038|`shots/triage-light.png`|
|triage-09|triage|Utility group width|228|178|drift|T-1038|`shots/triage-light.png`|
|triage-10|triage|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/triage-light.png`|
|`triageDone`-01|`triageDone`|Main nav x|345|580|drift|T-1038|`shots/triageDone-light.png`|
|`triageDone`-02|`triageDone`|Main nav width|490|71|drift|T-1038|`shots/triageDone-light.png`|
|`triageDone`-03|`triageDone`|Main nav gap|2px|normal|drift|T-1038|`shots/triageDone-light.png`|
|`triageDone`-04|`triageDone`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Wiki|drift|T-1038|`shots/triageDone-light.png`|
|`triageDone`-05|`triageDone`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Documents|drift|T-1038|`shots/triageDone-light.png`|
|`triageDone`-06|`triageDone`|Middle rail y|325|384|drift|T-1038|`shots/triageDone-light.png`|
|`triageDone`-07|`triageDone`|Middle rail height|222|66|drift|T-1038|`shots/triageDone-light.png`|
|`triageDone`-08|`triageDone`|Utility group x|969|1019|drift|T-1038|`shots/triageDone-light.png`|
|`triageDone`-09|`triageDone`|Utility group width|228|178|drift|T-1038|`shots/triageDone-light.png`|
|`triageDone`-10|`triageDone`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/triageDone-light.png`|
|`triageQuestion`-01|`triageQuestion`|Main nav x|345|580|drift|T-1038|`shots/triageQuestion-light.png`|
|`triageQuestion`-02|`triageQuestion`|Main nav width|490|71|drift|T-1038|`shots/triageQuestion-light.png`|
|`triageQuestion`-03|`triageQuestion`|Main nav gap|2px|normal|drift|T-1038|`shots/triageQuestion-light.png`|
|`triageQuestion`-04|`triageQuestion`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Wiki|drift|T-1038|`shots/triageQuestion-light.png`|
|`triageQuestion`-05|`triageQuestion`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Documents|drift|T-1038|`shots/triageQuestion-light.png`|
|`triageQuestion`-06|`triageQuestion`|Middle rail y|325|384|drift|T-1038|`shots/triageQuestion-light.png`|
|`triageQuestion`-07|`triageQuestion`|Middle rail height|222|66|drift|T-1038|`shots/triageQuestion-light.png`|
|`triageQuestion`-08|`triageQuestion`|Utility group x|969|1019|drift|T-1038|`shots/triageQuestion-light.png`|
|`triageQuestion`-09|`triageQuestion`|Utility group width|228|178|drift|T-1038|`shots/triageQuestion-light.png`|
|`triageQuestion`-10|`triageQuestion`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/triageQuestion-light.png`|
|unavailable-01|unavailable|Main nav x|345|443|drift|T-1038|`shots/unavailable-light.png`|
|unavailable-02|unavailable|Main nav width|490|353|drift|T-1038|`shots/unavailable-light.png`|
|unavailable-03|unavailable|Main nav gap|2px|normal|drift|T-1038|`shots/unavailable-light.png`|
|unavailable-04|unavailable|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/unavailable-light.png`|
|unavailable-05|unavailable|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/unavailable-light.png`|
|unavailable-06|unavailable|Middle rail y|325|364|drift|T-1038|`shots/unavailable-light.png`|
|unavailable-07|unavailable|Middle rail height|222|170|drift|T-1038|`shots/unavailable-light.png`|
|unavailable-08|unavailable|Utility rail y|690|742|drift|T-1038|`shots/unavailable-light.png`|
|unavailable-09|unavailable|Utility rail height|170|118|drift|T-1038|`shots/unavailable-light.png`|
|unavailable-10|unavailable|Utility group x|969|1028|drift|T-1038|`shots/unavailable-light.png`|
|unavailable-11|unavailable|Utility group width|228|178|drift|T-1038|`shots/unavailable-light.png`|
|unavailable-12|unavailable|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/unavailable-light.png`|
|upload-01|upload|Main nav x|345|322|drift|T-1038|`shots/upload-light.png`|
|upload-02|upload|Main nav width|490|587|drift|T-1038|`shots/upload-light.png`|
|upload-03|upload|Main nav gap|2px|normal|drift|T-1038|`shots/upload-light.png`|
|upload-04|upload|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/upload-light.png`|
|upload-05|upload|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/upload-light.png`|
|upload-06|upload|Middle rail y|325|345|drift|T-1038|`shots/upload-light.png`|
|upload-07|upload|Middle rail height|222|170|drift|T-1038|`shots/upload-light.png`|
|upload-08|upload|Utility group x|969|1019|drift|T-1038|`shots/upload-light.png`|
|upload-09|upload|Utility group width|228|178|drift|T-1038|`shots/upload-light.png`|
|upload-10|upload|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/upload-light.png`|
|`uploadCorrupt`-01|`uploadCorrupt`|Main nav x|345|329|drift|T-1038|`shots/uploadCorrupt-light.png`|
|`uploadCorrupt`-02|`uploadCorrupt`|Main nav width|490|587|drift|T-1038|`shots/uploadCorrupt-light.png`|
|`uploadCorrupt`-03|`uploadCorrupt`|Main nav gap|2px|normal|drift|T-1038|`shots/uploadCorrupt-light.png`|
|`uploadCorrupt`-04|`uploadCorrupt`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/uploadCorrupt-light.png`|
|`uploadCorrupt`-05|`uploadCorrupt`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/uploadCorrupt-light.png`|
|`uploadCorrupt`-06|`uploadCorrupt`|Middle rail y|325|345|drift|T-1038|`shots/uploadCorrupt-light.png`|
|`uploadCorrupt`-07|`uploadCorrupt`|Middle rail height|222|170|drift|T-1038|`shots/uploadCorrupt-light.png`|
|`uploadCorrupt`-08|`uploadCorrupt`|Utility group x|969|1034|drift|T-1038|`shots/uploadCorrupt-light.png`|
|`uploadCorrupt`-09|`uploadCorrupt`|Utility group width|228|178|drift|T-1038|`shots/uploadCorrupt-light.png`|
|`uploadCorrupt`-10|`uploadCorrupt`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/uploadCorrupt-light.png`|
|`uploadEmpty`-01|`uploadEmpty`|Main nav x|345|329|drift|T-1038|`shots/uploadEmpty-light.png`|
|`uploadEmpty`-02|`uploadEmpty`|Main nav width|490|587|drift|T-1038|`shots/uploadEmpty-light.png`|
|`uploadEmpty`-03|`uploadEmpty`|Main nav gap|2px|normal|drift|T-1038|`shots/uploadEmpty-light.png`|
|`uploadEmpty`-04|`uploadEmpty`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/uploadEmpty-light.png`|
|`uploadEmpty`-05|`uploadEmpty`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/uploadEmpty-light.png`|
|`uploadEmpty`-06|`uploadEmpty`|Middle rail y|325|345|drift|T-1038|`shots/uploadEmpty-light.png`|
|`uploadEmpty`-07|`uploadEmpty`|Middle rail height|222|170|drift|T-1038|`shots/uploadEmpty-light.png`|
|`uploadEmpty`-08|`uploadEmpty`|Utility group x|969|1034|drift|T-1038|`shots/uploadEmpty-light.png`|
|`uploadEmpty`-09|`uploadEmpty`|Utility group width|228|178|drift|T-1038|`shots/uploadEmpty-light.png`|
|`uploadEmpty`-10|`uploadEmpty`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/uploadEmpty-light.png`|
|`uploadFail`-01|`uploadFail`|Main nav x|345|329|drift|T-1038|`shots/uploadFail-light.png`|
|`uploadFail`-02|`uploadFail`|Main nav width|490|587|drift|T-1038|`shots/uploadFail-light.png`|
|`uploadFail`-03|`uploadFail`|Main nav gap|2px|normal|drift|T-1038|`shots/uploadFail-light.png`|
|`uploadFail`-04|`uploadFail`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/uploadFail-light.png`|
|`uploadFail`-05|`uploadFail`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/uploadFail-light.png`|
|`uploadFail`-06|`uploadFail`|Middle rail y|325|345|drift|T-1038|`shots/uploadFail-light.png`|
|`uploadFail`-07|`uploadFail`|Middle rail height|222|170|drift|T-1038|`shots/uploadFail-light.png`|
|`uploadFail`-08|`uploadFail`|Utility group x|969|1034|drift|T-1038|`shots/uploadFail-light.png`|
|`uploadFail`-09|`uploadFail`|Utility group width|228|178|drift|T-1038|`shots/uploadFail-light.png`|
|`uploadFail`-10|`uploadFail`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/uploadFail-light.png`|
|`uploadLarge`-01|`uploadLarge`|Main nav x|345|329|drift|T-1038|`shots/uploadLarge-light.png`|
|`uploadLarge`-02|`uploadLarge`|Main nav width|490|587|drift|T-1038|`shots/uploadLarge-light.png`|
|`uploadLarge`-03|`uploadLarge`|Main nav gap|2px|normal|drift|T-1038|`shots/uploadLarge-light.png`|
|`uploadLarge`-04|`uploadLarge`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/uploadLarge-light.png`|
|`uploadLarge`-05|`uploadLarge`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/uploadLarge-light.png`|
|`uploadLarge`-06|`uploadLarge`|Middle rail y|325|345|drift|T-1038|`shots/uploadLarge-light.png`|
|`uploadLarge`-07|`uploadLarge`|Middle rail height|222|170|drift|T-1038|`shots/uploadLarge-light.png`|
|`uploadLarge`-08|`uploadLarge`|Utility group x|969|1034|drift|T-1038|`shots/uploadLarge-light.png`|
|`uploadLarge`-09|`uploadLarge`|Utility group width|228|178|drift|T-1038|`shots/uploadLarge-light.png`|
|`uploadLarge`-10|`uploadLarge`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/uploadLarge-light.png`|
|`uploadMacro`-01|`uploadMacro`|Main nav x|345|329|drift|T-1038|`shots/uploadMacro-light.png`|
|`uploadMacro`-02|`uploadMacro`|Main nav width|490|587|drift|T-1038|`shots/uploadMacro-light.png`|
|`uploadMacro`-03|`uploadMacro`|Main nav gap|2px|normal|drift|T-1038|`shots/uploadMacro-light.png`|
|`uploadMacro`-04|`uploadMacro`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/uploadMacro-light.png`|
|`uploadMacro`-05|`uploadMacro`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/uploadMacro-light.png`|
|`uploadMacro`-06|`uploadMacro`|Middle rail y|325|345|drift|T-1038|`shots/uploadMacro-light.png`|
|`uploadMacro`-07|`uploadMacro`|Middle rail height|222|170|drift|T-1038|`shots/uploadMacro-light.png`|
|`uploadMacro`-08|`uploadMacro`|Utility group x|969|1034|drift|T-1038|`shots/uploadMacro-light.png`|
|`uploadMacro`-09|`uploadMacro`|Utility group width|228|178|drift|T-1038|`shots/uploadMacro-light.png`|
|`uploadMacro`-10|`uploadMacro`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/uploadMacro-light.png`|
|`uploadReady`-01|`uploadReady`|Main nav x|345|329|drift|T-1038|`shots/uploadReady-light.png`|
|`uploadReady`-02|`uploadReady`|Main nav width|490|587|drift|T-1038|`shots/uploadReady-light.png`|
|`uploadReady`-03|`uploadReady`|Main nav gap|2px|normal|drift|T-1038|`shots/uploadReady-light.png`|
|`uploadReady`-04|`uploadReady`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/uploadReady-light.png`|
|`uploadReady`-05|`uploadReady`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/uploadReady-light.png`|
|`uploadReady`-06|`uploadReady`|Middle rail y|325|345|drift|T-1038|`shots/uploadReady-light.png`|
|`uploadReady`-07|`uploadReady`|Middle rail height|222|170|drift|T-1038|`shots/uploadReady-light.png`|
|`uploadReady`-08|`uploadReady`|Utility group x|969|1034|drift|T-1038|`shots/uploadReady-light.png`|
|`uploadReady`-09|`uploadReady`|Utility group width|228|178|drift|T-1038|`shots/uploadReady-light.png`|
|`uploadReady`-10|`uploadReady`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/uploadReady-light.png`|
|`uploadSaving`-01|`uploadSaving`|Main nav x|345|329|drift|T-1038|`shots/uploadSaving-light.png`|
|`uploadSaving`-02|`uploadSaving`|Main nav width|490|587|drift|T-1038|`shots/uploadSaving-light.png`|
|`uploadSaving`-03|`uploadSaving`|Main nav gap|2px|normal|drift|T-1038|`shots/uploadSaving-light.png`|
|`uploadSaving`-04|`uploadSaving`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/uploadSaving-light.png`|
|`uploadSaving`-05|`uploadSaving`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/uploadSaving-light.png`|
|`uploadSaving`-06|`uploadSaving`|Middle rail y|325|345|drift|T-1038|`shots/uploadSaving-light.png`|
|`uploadSaving`-07|`uploadSaving`|Middle rail height|222|170|drift|T-1038|`shots/uploadSaving-light.png`|
|`uploadSaving`-08|`uploadSaving`|Utility group x|969|1034|drift|T-1038|`shots/uploadSaving-light.png`|
|`uploadSaving`-09|`uploadSaving`|Utility group width|228|178|drift|T-1038|`shots/uploadSaving-light.png`|
|`uploadSaving`-10|`uploadSaving`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/uploadSaving-light.png`|
|`uploadType`-01|`uploadType`|Main nav x|345|329|drift|T-1038|`shots/uploadType-light.png`|
|`uploadType`-02|`uploadType`|Main nav width|490|587|drift|T-1038|`shots/uploadType-light.png`|
|`uploadType`-03|`uploadType`|Main nav gap|2px|normal|drift|T-1038|`shots/uploadType-light.png`|
|`uploadType`-04|`uploadType`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/uploadType-light.png`|
|`uploadType`-05|`uploadType`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/uploadType-light.png`|
|`uploadType`-06|`uploadType`|Middle rail y|325|345|drift|T-1038|`shots/uploadType-light.png`|
|`uploadType`-07|`uploadType`|Middle rail height|222|170|drift|T-1038|`shots/uploadType-light.png`|
|`uploadType`-08|`uploadType`|Utility group x|969|1034|drift|T-1038|`shots/uploadType-light.png`|
|`uploadType`-09|`uploadType`|Utility group width|228|178|drift|T-1038|`shots/uploadType-light.png`|
|`uploadType`-10|`uploadType`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/uploadType-light.png`|
|`uploadUnconfirmed`-01|`uploadUnconfirmed`|Main nav x|345|329|drift|T-1038|`shots/uploadUnconfirmed-light.png`|
|`uploadUnconfirmed`-02|`uploadUnconfirmed`|Main nav width|490|587|drift|T-1038|`shots/uploadUnconfirmed-light.png`|
|`uploadUnconfirmed`-03|`uploadUnconfirmed`|Main nav gap|2px|normal|drift|T-1038|`shots/uploadUnconfirmed-light.png`|
|`uploadUnconfirmed`-04|`uploadUnconfirmed`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/uploadUnconfirmed-light.png`|
|`uploadUnconfirmed`-05|`uploadUnconfirmed`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/uploadUnconfirmed-light.png`|
|`uploadUnconfirmed`-06|`uploadUnconfirmed`|Middle rail y|325|345|drift|T-1038|`shots/uploadUnconfirmed-light.png`|
|`uploadUnconfirmed`-07|`uploadUnconfirmed`|Middle rail height|222|170|drift|T-1038|`shots/uploadUnconfirmed-light.png`|
|`uploadUnconfirmed`-08|`uploadUnconfirmed`|Utility group x|969|1034|drift|T-1038|`shots/uploadUnconfirmed-light.png`|
|`uploadUnconfirmed`-09|`uploadUnconfirmed`|Utility group width|228|178|drift|T-1038|`shots/uploadUnconfirmed-light.png`|
|`uploadUnconfirmed`-10|`uploadUnconfirmed`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/uploadUnconfirmed-light.png`|
|versions-01|versions|Main nav x|345|322|drift|T-1038|`shots/versions-light.png`|
|versions-02|versions|Main nav width|490|587|drift|T-1038|`shots/versions-light.png`|
|versions-03|versions|Main nav gap|2px|normal|drift|T-1038|`shots/versions-light.png`|
|versions-04|versions|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/versions-light.png`|
|versions-05|versions|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/versions-light.png`|
|versions-06|versions|Middle rail y|325|345|drift|T-1038|`shots/versions-light.png`|
|versions-07|versions|Middle rail height|222|170|drift|T-1038|`shots/versions-light.png`|
|versions-08|versions|Utility group x|969|1019|drift|T-1038|`shots/versions-light.png`|
|versions-09|versions|Utility group width|228|178|drift|T-1038|`shots/versions-light.png`|
|versions-10|versions|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/versions-light.png`|
|wiki-01|wiki|Main nav x|345|297|drift|T-1038|`shots/wiki-light.png`|
|wiki-02|wiki|Main nav width|490|587|drift|T-1038|`shots/wiki-light.png`|
|wiki-03|wiki|Main nav gap|2px|normal|drift|T-1038|`shots/wiki-light.png`|
|wiki-04|wiki|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/wiki-light.png`|
|wiki-05|wiki|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/wiki-light.png`|
|wiki-06|wiki|Middle rail y|325|345|drift|T-1038|`shots/wiki-light.png`|
|wiki-07|wiki|Middle rail height|222|170|drift|T-1038|`shots/wiki-light.png`|
|`wikiEnd`-01|`wikiEnd`|Main nav x|345|297|drift|T-1038|`shots/wikiEnd-light.png`|
|`wikiEnd`-02|`wikiEnd`|Main nav width|490|587|drift|T-1038|`shots/wikiEnd-light.png`|
|`wikiEnd`-03|`wikiEnd`|Main nav gap|2px|normal|drift|T-1038|`shots/wikiEnd-light.png`|
|`wikiEnd`-04|`wikiEnd`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/wikiEnd-light.png`|
|`wikiEnd`-05|`wikiEnd`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/wikiEnd-light.png`|
|`wikiEnd`-06|`wikiEnd`|Middle rail y|325|345|drift|T-1038|`shots/wikiEnd-light.png`|
|`wikiEnd`-07|`wikiEnd`|Middle rail height|222|170|drift|T-1038|`shots/wikiEnd-light.png`|
|`wikiIndexError`-01|`wikiIndexError`|Main nav x|345|407|drift|T-1038|`shots/wikiIndexError-light.png`|
|`wikiIndexError`-02|`wikiIndexError`|Main nav width|490|353|drift|T-1038|`shots/wikiIndexError-light.png`|
|`wikiIndexError`-03|`wikiIndexError`|Main nav gap|2px|normal|drift|T-1038|`shots/wikiIndexError-light.png`|
|`wikiIndexError`-04|`wikiIndexError`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/wikiIndexError-light.png`|
|`wikiIndexError`-05|`wikiIndexError`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/wikiIndexError-light.png`|
|`wikiIndexError`-06|`wikiIndexError`|Middle rail y|325|364|drift|T-1038|`shots/wikiIndexError-light.png`|
|`wikiIndexError`-07|`wikiIndexError`|Middle rail height|222|170|drift|T-1038|`shots/wikiIndexError-light.png`|
|`wikiIndexError`-08|`wikiIndexError`|Utility rail y|690|742|drift|T-1038|`shots/wikiIndexError-light.png`|
|`wikiIndexError`-09|`wikiIndexError`|Utility rail height|170|118|drift|T-1038|`shots/wikiIndexError-light.png`|
|`wikiNew`-01|`wikiNew`|Main nav x|345|417|drift|T-1038|`shots/wikiNew-light.png`|
|`wikiNew`-02|`wikiNew`|Main nav width|490|353|drift|T-1038|`shots/wikiNew-light.png`|
|`wikiNew`-03|`wikiNew`|Main nav gap|2px|normal|drift|T-1038|`shots/wikiNew-light.png`|
|`wikiNew`-04|`wikiNew`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/wikiNew-light.png`|
|`wikiNew`-05|`wikiNew`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/wikiNew-light.png`|
|`wikiNew`-06|`wikiNew`|Middle rail y|325|364|drift|T-1038|`shots/wikiNew-light.png`|
|`wikiNew`-07|`wikiNew`|Middle rail height|222|170|drift|T-1038|`shots/wikiNew-light.png`|
|`wikiNew`-08|`wikiNew`|Utility rail y|690|742|drift|T-1038|`shots/wikiNew-light.png`|
|`wikiNew`-09|`wikiNew`|Utility rail height|170|118|drift|T-1038|`shots/wikiNew-light.png`|
|`wikiNew`-10|`wikiNew`|Utility group x|969|977|drift|T-1038|`shots/wikiNew-light.png`|
|`wikiSaveError`-01|`wikiSaveError`|Main nav x|345|415|drift|T-1038|`shots/wikiSaveError-light.png`|
|`wikiSaveError`-02|`wikiSaveError`|Main nav width|490|353|drift|T-1038|`shots/wikiSaveError-light.png`|
|`wikiSaveError`-03|`wikiSaveError`|Main nav gap|2px|normal|drift|T-1038|`shots/wikiSaveError-light.png`|
|`wikiSaveError`-04|`wikiSaveError`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/wikiSaveError-light.png`|
|`wikiSaveError`-05|`wikiSaveError`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/wikiSaveError-light.png`|
|`wikiSaveError`-06|`wikiSaveError`|Middle rail y|325|364|drift|T-1038|`shots/wikiSaveError-light.png`|
|`wikiSaveError`-07|`wikiSaveError`|Middle rail height|222|170|drift|T-1038|`shots/wikiSaveError-light.png`|
|`wikiSaveError`-08|`wikiSaveError`|Utility rail y|690|742|drift|T-1038|`shots/wikiSaveError-light.png`|
|`wikiSaveError`-09|`wikiSaveError`|Utility rail height|170|118|drift|T-1038|`shots/wikiSaveError-light.png`|
|`wikiSteps`-01|`wikiSteps`|Main nav x|345|414|drift|T-1038|`shots/wikiSteps-light.png`|
|`wikiSteps`-02|`wikiSteps`|Main nav width|490|353|drift|T-1038|`shots/wikiSteps-light.png`|
|`wikiSteps`-03|`wikiSteps`|Main nav gap|2px|normal|drift|T-1038|`shots/wikiSteps-light.png`|
|`wikiSteps`-04|`wikiSteps`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/wikiSteps-light.png`|
|`wikiSteps`-05|`wikiSteps`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/wikiSteps-light.png`|
|`wikiSteps`-06|`wikiSteps`|Middle rail y|325|364|drift|T-1038|`shots/wikiSteps-light.png`|
|`wikiSteps`-07|`wikiSteps`|Middle rail height|222|170|drift|T-1038|`shots/wikiSteps-light.png`|
|`wikiSteps`-08|`wikiSteps`|Utility rail y|690|742|drift|T-1038|`shots/wikiSteps-light.png`|
|`wikiSteps`-09|`wikiSteps`|Utility rail height|170|118|drift|T-1038|`shots/wikiSteps-light.png`|
|`wikiSteps`-10|`wikiSteps`|Utility group x|969|970|drift|T-1038|`shots/wikiSteps-light.png`|
|wikiempty-01|wikiempty|Main nav x|345|297|drift|T-1038|`shots/wikiempty-light.png`|
|wikiempty-02|wikiempty|Main nav width|490|587|drift|T-1038|`shots/wikiempty-light.png`|
|wikiempty-03|wikiempty|Main nav gap|2px|normal|drift|T-1038|`shots/wikiempty-light.png`|
|wikiempty-04|wikiempty|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/wikiempty-light.png`|
|wikiempty-05|wikiempty|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/wikiempty-light.png`|
|wikiempty-06|wikiempty|Middle rail y|325|345|drift|T-1038|`shots/wikiempty-light.png`|
|wikiempty-07|wikiempty|Middle rail height|222|170|drift|T-1038|`shots/wikiempty-light.png`|
|wikiopen-01|wikiopen|Main nav x|345|297|drift|T-1038|`shots/wikiopen-light.png`|
|wikiopen-02|wikiopen|Main nav width|490|587|drift|T-1038|`shots/wikiopen-light.png`|
|wikiopen-03|wikiopen|Main nav gap|2px|normal|drift|T-1038|`shots/wikiopen-light.png`|
|wikiopen-04|wikiopen|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/wikiopen-light.png`|
|wikiopen-05|wikiopen|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/wikiopen-light.png`|
|wikiopen-06|wikiopen|Middle rail y|325|345|drift|T-1038|`shots/wikiopen-light.png`|
|wikiopen-07|wikiopen|Middle rail height|222|170|drift|T-1038|`shots/wikiopen-light.png`|
|wikisearch-01|wikisearch|Main nav x|345|297|drift|T-1038|`shots/wikisearch-light.png`|
|wikisearch-02|wikisearch|Main nav width|490|587|drift|T-1038|`shots/wikisearch-light.png`|
|wikisearch-03|wikisearch|Main nav gap|2px|normal|drift|T-1038|`shots/wikisearch-light.png`|
|wikisearch-04|wikisearch|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Overview, People, Meetings, Messages, Tasks, Ministries, Wiki|drift|T-1038|`shots/wikisearch-light.png`|
|wikisearch-05|wikisearch|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Plant Intelligence, Documents|drift|T-1038|`shots/wikisearch-light.png`|
|wikisearch-06|wikisearch|Middle rail y|325|345|drift|T-1038|`shots/wikisearch-light.png`|
|wikisearch-07|wikisearch|Middle rail height|222|170|drift|T-1038|`shots/wikisearch-light.png`|
|`writtenMember`-01|`writtenMember`|Main nav x|345|378|drift|T-1038|`shots/writtenMember-light.png`|
|`writtenMember`-02|`writtenMember`|Main nav gap|2px|normal|drift|T-1038|`shots/writtenMember-light.png`|
|`writtenMember`-03|`writtenMember`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Launch, Documents|drift|T-1038|`shots/writtenMember-light.png`|
|`writtenMember`-04|`writtenMember`|Middle rail y|325|364|drift|T-1038|`shots/writtenMember-light.png`|
|`writtenMember`-05|`writtenMember`|Middle rail height|222|118|drift|T-1038|`shots/writtenMember-light.png`|
|`writtenMember`-06|`writtenMember`|Utility group x|969|1036|drift|T-1038|`shots/writtenMember-light.png`|
|`writtenMember`-07|`writtenMember`|Utility group width|228|178|drift|T-1038|`shots/writtenMember-light.png`|
|`writtenMember`-08|`writtenMember`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/writtenMember-light.png`|
|`wrongReview`-01|`wrongReview`|Main nav x|345|445|drift|T-1038|`shots/wrongReview-light.png`|
|`wrongReview`-02|`wrongReview`|Main nav width|490|353|drift|T-1038|`shots/wrongReview-light.png`|
|`wrongReview`-03|`wrongReview`|Main nav gap|2px|normal|drift|T-1038|`shots/wrongReview-light.png`|
|`wrongReview`-04|`wrongReview`|Main items|Overview, People, Meetings, Tasks, Ministries, Wiki|Church plants, Pipeline, Sent for review|drift|T-1038|`shots/wrongReview-light.png`|
|`wrongReview`-05|`wrongReview`|Rail order and icons|Plant Intelligence, Launch, Communication, Documents|Connections, Sharing, Notifications|drift|T-1038|`shots/wrongReview-light.png`|
|`wrongReview`-06|`wrongReview`|Middle rail y|325|364|drift|T-1038|`shots/wrongReview-light.png`|
|`wrongReview`-07|`wrongReview`|Middle rail height|222|170|drift|T-1038|`shots/wrongReview-light.png`|
|`wrongReview`-08|`wrongReview`|Utility rail y|690|742|drift|T-1038|`shots/wrongReview-light.png`|
|`wrongReview`-09|`wrongReview`|Utility rail height|170|118|drift|T-1038|`shots/wrongReview-light.png`|
|`wrongReview`-10|`wrongReview`|Utility group x|969|1032|drift|T-1038|`shots/wrongReview-light.png`|
|`wrongReview`-11|`wrongReview`|Utility group width|228|178|drift|T-1038|`shots/wrongReview-light.png`|
|`wrongReview`-12|`wrongReview`|Search icon|44px before bell|No global search button before bell|drift|T-1038|`shots/wrongReview-light.png`|
|Dnew-1|Dnew|Create entry|Blank and three template options in popup|New opens blank editor. Template selection lives separately|drift|T-1041|`shots/Dnew-light.png`|
|Darchive-2|Darchive|Archived segment|Two rows in filtered side list|No written segment. Church archive uses a separate library|drift|T-1041|`shots/Darchive-light.png`|
|Dnone-3|Dnone|No selection|Choose a document in right pane|List on Documents, no split empty pane|drift|T-1041|`shots/Dnone-light.png`|
|Dempty-4|Dempty|Empty library|Two empty panels and creation button|No adjacent empty editor on landing|drift|T-1041|`shots/Dempty-light.png`|
|Doffline-5|Doffline|Offline state|Offline indicator beside edit status|No matching simulated connectivity switch|drift|T-1041|`shots/Doffline-light.png`|
|Dexport-6|Dexport|Download picker|PDF and Word in popup|Individual buttons on private document|drift|T-1041|`shots/Dexport-light.png`|
|Dexport-7|Dexport|Export history|Recent files in dropdown|No inline recent list at private download buttons|drift|T-1041|`shots/Dexport-light.png`|
|Ddrawer-8|Ddrawer|Finding detail|Centered breakdown grouped by evidence|Groups and plant links inside results|drift|T-1041|`shots/Ddrawer-light.png`|
|Dsearch-9|Dsearch|Search behavior|Text remains in article header|Search field opens results dialog|drift|T-1041|`shots/Dsearch-light.png`|
|`DwikiEnd`-10|`DwikiEnd`|Article reaction|Yes and Not really buttons|Helpful or unhelpful flow in article reader|drift|T-1041|`shots/DwikiEnd-light.png`|
|`DwikiEnd`-11|`DwikiEnd`|Next article|Outlined next button at end of prose|Navigation primarily in tree and index|drift|T-1041|`shots/DwikiEnd-light.png`|
|`DintelEnd`-12|`DintelEnd`|Suggested steps|Compact icon rows with action buttons|Phase criteria follow factors in `currentEnd`|drift|T-1041|`shots/DintelEnd-light.png`|
|`DintelEnd`-13|`DintelEnd`|Reading guide|Companion panel and status key|Inline guidance in `currentFactors`|drift|T-1041|`shots/DintelEnd-light.png`|
|`DniEnd`-14|`DniEnd`|Phase pipeline|Seven columns by phase|Absent in run groups, oversight.`listPlants` supplies phase|wiring-only|T-1041|`shots/DniEnd-light.png`|
|`DniEnd`-15|`DniEnd`|Launch calendar|Month cells with totals|Absent, oversight.`listPlants` path.date supplies scheduled dates|wiring-only|T-1041|`shots/DniEnd-light.png`|
|`DniEnd`-16|`DniEnd`|Area summary|One comparison table|Stacked groups selected by level|drift|T-1041|`shots/DniEnd-light.png`|
|`DnetEnd`-17|`DnetEnd`|Show all|Five records and expansion link|Single record fits without truncation|drift|T-1041|`shots/DnetEnd-light.png`|
|`DattEnd`-18|`DattEnd`|Core values note|Callout linking Documents|Values row in Foundations|drift|T-1041|`shots/DattEnd-light.png`|
|`DattEnd`-19|`DattEnd`|Relationship|Dated entry with Update|Separate journey declaration flow|drift|T-1041|`shots/DattEnd-light.png`|
|`DplantEnd`-20|`DplantEnd`|Concern tiles|Eight color-coded factors|Release-dependent health summary|drift|T-1041|`shots/DplantEnd-light.png`|
