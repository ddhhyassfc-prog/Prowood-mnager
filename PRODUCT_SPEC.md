# Wood Work Pro — Rebuild Specification

## Product goal
Build a polished, Urdu-first Android woodworking estimator for real workshop use. The app must produce measured material schedules and cutting lists, not only a price estimate.

## Main workflows

- Offer two explicit dimension-entry modes: manual size entry and optional sketch-assisted understanding. Manual mode is the reliable fallback and must always work without an uploaded sketch or OCR confirmation. Sketch mode requires an uploaded sketch and owner confirmation of every dimension before calculation. The same manual width, height, depth, and shelf-count fields remain available in either mode; never block manual calculations because a sketch is unreadable.

1. Create a project by entering dimensions manually.
2. Upload a photo of a hand-drawn paper sketch. Show the image and provide a dimension-confirmation step; never guess unreadable measurements.
3. Choose project type: kitchen, wardrobe, bed, door, ironing stand, or custom furniture.
4. Configure components, partitions, shelves, doors, drawers, back panels, hardware, and finish.
5. Generate a parts/cutting list, sheet estimate, hardware list, stock-length estimate, and owner cost summary.
6. Export a customer material list in Urdu or English as PDF/PNG/JPG. Customer exports must never include rates, costs, totals, or profit.

## Workshop defaults and rules to preserve
- Standard sheet: 48 × 96 inches (4 × 8 ft).
- Lasani: 16 mm; UV sheet: 17 mm.
- Back/press sheet: 4 mm or 5 mm, selectable; do not assume it is always used.
- Wood: 1 × 2.5 inches, usually 10 ft stock; use for Patti-hinge arrangements and under kitchen shelves with doors where applicable. Do not add it automatically to sheet-based lower boxes without Patti hinges.
- PVC Gola profile: 8 ft stock.
- Drawer runners: Soft Close, one pair per drawer unless user changes the rule.
- Patti hinge stock: 6 ft and 7 ft. A 6 ft length serves three 2 ft doors; use 7 ft stock for doors taller than 2 ft. Preserve user-supplied workshop cutting rules and ask for confirmation where a rule is not defined.
- Hinge options: Patti/lar frame, 2D, 3D. For 2D/3D kitchen hinges, do not add Patti-hinge wood allowance. Door cut sizes apply the selected hinge deductions described below.
- Battan and steel nails/keel are included only when required by the selected design.
- UV fronts do not receive extra press/lamination on the UV face.
- Accessories are included only when selected/required.

## Required screens
- Home/dashboard
- Project type selection
- Kitchen calculator
- Wardrobe calculator
- Bed calculator
- Door/custom furniture calculator
- Sketch/photo import and dimension confirmation
- 2D drawing and 3D preview (3D preview must be labelled as a visual preview unless dimensions are validated)
- Cutting list and material summary
- Hardware/accessories
- Rates and editable material catalogue
- Workshop settings and backup/restore
- Customer bill export

## Calculation integrity
- Keep material quantities separate from cost calculations.
- Show formulas/assumptions and warnings beside estimates.
- Do not label area-based sheet estimates as optimized cutting plans.
- Never invent missing dimensions or hardware requirements.
- Make every stock length, thickness, rate, and workshop rule editable.
- Add tests for common dimension cases before releasing an APK.

## Release acceptance
- Mobile-first, polished UI with RTL Urdu default and English switch.
- Works offline for manual dimension workflows.
- No prices in customer bill exports.
- Successful Android build is necessary but not sufficient; calculation tests and on-device workflow checks are required before calling it ready.


## Workshop identity and customer bill header
- Add editable workshop profile settings: workshop/business name, owner name, logo image, phone/mobile/WhatsApp number, address, optional email, and optional tax/registration details.
- Persist these details locally and let the owner edit them from Settings.
- Customer material bill must show workshop name/logo and selected contact details in a clear printable header. Include bill number, date, and optional customer name.
- Owner can choose which contact fields appear on the customer bill; phone number should be easy to read.
- Support Urdu RTL and English LTR layouts in PDF, PNG, and JPG.
- Customer bill contains only material description/name, size/specification, unit (if useful), and quantity. Never include unit price, rate, line amount, subtotal, grand total, cost, margin, or profit.
- Owner's internal estimate remains separate and may show material rates, costs, and profit.
- If workshop details are not configured, prompt the owner to fill them before exporting, but allow a clearly marked draft preview.


## Unlimited editable hardware catalogue
- Provide an owner-managed hardware catalogue with no hard-coded 100-item limit; it must support 100+ custom entries.
- Each hardware record stores name, category, unit, and editable unit rate.
- Owner can add and remove entries and set a per-project quantity for any catalogue item.
- Selected hardware quantities flow into the internal project material list and customer bill, but customer exports show only item name/specification/unit/quantity and never rates or costs.
- Persist catalogue locally and include it in backup/restore.


## Manual custom cut parts
- Allow the owner to add named parts with length, width, quantity, and thickness in inches/mm as selected.
- Include manually entered parts in the cutting list, sheet-area estimate, and customer material list.
- Persist this list locally and include it in backup/restore.
- This manual entry workflow is a practical custom-parts tool; it does not claim automatic wardrobe/bed/door design calculations or optimized sheet nesting.


## Kitchen drawer box dimensions (manual confirmation)
- Optional fields allow the owner to enter drawer-box internal width, depth, and height, plus 4 mm or 5 mm bottom material.
- Generate two side panels, two front/back panels, and one bottom panel per drawer from those entered dimensions.
- Require all three box dimensions together; do not calculate a partial box from incomplete dimensions.
- Do not invent runner clearance, joinery deductions, groove allowances, or bottom-panel overhang. The entered measurements are treated as cut sizes and the output must state this assumption.
- Drawer front panel dimensions remain a separate optional entry from internal box dimensions.

## Drawings and visual preview
- After calculation, render a dimension-labelled 2D front elevation and side elevation based on the entered cabinet dimensions.
- Render a simple 3D visual preview and clearly label it as visual-only, not a validated joinery or cutting drawing.


## Sketch reading: number-only workflow and current implementation gap
- The owner's clarified requirement is to read dimension numbers from a hand-drawn sketch; reading Urdu words, labels, or sentences is not required.
- Target inputs include handwritten dimension numerals such as 123, and Urdu/Arabic-style numerals such as ۱۲۳ when the OCR engine can recognize them.
- The first useful workflow is to extract and display candidate numbers only. The owner then assigns each number to length, width, depth, shelf, door, or another part and confirms it before calculation.
- Never infer which dimension a number belongs to from its value alone; never silently use an uncertain OCR result.
- Current implementation still relies on ML Kit Latin-script recognition on supported Android builds. The app now normalizes Urdu/Arabic digit characters if they are returned by OCR, but this normalization does not make the OCR engine capable of recognizing handwritten Urdu numerals.
- Handwritten numeral accuracy is not yet proven on representative workshop sketches. Do not claim it is complete until tested on real photos.
- Sketch OCR retains per-element number bounding boxes and checks the photo for nearby long horizontal/vertical strokes. It displays a non-binding hint (horizontal: possible width/depth; vertical: possible height/shelf) beside each recognized number. A heuristic also checks line endpoints for paired diagonal strokes that may resemble arrowheads; this is only a visual cue, not reliable arrowhead recognition or proof of a dimension line. The hint never assigns a dimension; the owner must choose each field and confirm. Reliable component-level association remains unimplemented, and all heuristic hints require validation on real workshop sketches.
- Web builds may not provide the native OCR service.

## Owner-provided calculation examples requiring implementation/verification
- Example sheet/part planning: for 16-inch depth and 8-foot length with a center shelf, the owner expects three 16 × 96-inch pieces.
- Example across a 5-foot width: the owner expects three 16 × 60-inch pieces and describes a 30 × 48-inch remaining piece. Preserve this as a workshop example, but verify the exact sheet orientation/cutting layout before encoding it as a general nesting rule; area estimates are not optimized cutting plans.
- Door width with a lar/frame: divide the usable opening across the number of doors after subtracting a total 4-inch frame allowance. Example: 60-inch opening / 3 doors, after 4-inch allowance, gives about 18.67 inches each (approximately 18 inches only if the workshop deliberately rounds down).
- Patti/lar doors: subtract 4 inches from total available width before dividing by the door count (equivalently, subtract 4/doorCount from each equal panel); subtract 3 inches from raw door height. 3D hinges: subtract 1/4 inch (2 soter) from each door panel's raw width and 1/4 inch (2 soter) from each door's raw height. 2D hinges: no automatic size deduction. Never stack Patti/lar and 3D deductions. A manually entered per-door width is pre-deduction.
- These rules must be explicit inputs/conditions in the calculator and have unit tests before they affect customer cut lists.


## Press/back sheet estimation and bill rows
- Back/press sheet selection defaults to “not included”; it is added only when the owner explicitly selects 4 mm or 5 mm.
- Estimate 4 mm and 5 mm press-sheet area separately and round each thickness to its own 48 × 96 inch stock sheet count with the configured waste allowance. Never combine unlike thicknesses into one sheet count.
- Customer material exports list each used press-sheet thickness separately and use English material names when English bill language is selected.


## Confirmed door cut-size deductions
- Door-height and optional per-door-width inputs are raw/pre-deduction measurements; the calculator applies the selected hinge rule once.
- Patti/lar: subtract 4 inches from total width before dividing equally across doors, or subtract 4/doorCount from each manually supplied raw per-door width; subtract 3 inches from height.
- 3D hinge: subtract 0.25 inch (2 soter) from each per-door raw width and 0.25 inch (2 soter) from each door's raw height.
- 2D hinge: no automatic width or height deduction.
- Never combine Patti/lar and 3D deductions. Reject any result with a zero or negative final door dimension.


## Shelf-position input and drawing
- Kitchen users may optionally enter each shelf height in inches measured upward from the cabinet bottom, separated by commas. The number of positions must equal the shelf count; positions must be unique and strictly inside the cabinet height. The 2D front reference uses these heights when supplied; if left blank, it retains the evenly spaced illustrative layout.
- This manual position control is the reliable way to specify shelf heights. Sketch OCR does not infer shelf positions or assign dimensions automatically; it only offers tentative nearby-line and possible-arrowhead cues that require owner confirmation.


## Timber-only lower kitchen frame (owner-selected mode)
- For a lower kitchen cabinet, the owner may select a timber-only front frame instead of the sheet carcass. Upper/tall cabinets retain the sheet workflow.
- The owner enters the number of equal front openings (1–20). The calculator displays nominal opening widths as overall width divided by opening count; no timber-thickness, joint, or clearance deduction is silently applied.
- The initial front-frame stock estimate consists of two full-width horizontal members and (opening count + 1) full-height vertical members. It is a front-plane estimate only; depth connectors, back members, and door hardware are not inferred. Confirm those separately before treating the cut list as a complete frame.
- Timber members are listed as wood, excluded from sheet-area estimates, and included in 10 ft timber stock estimation. The owner must confirm actual cut dimensions and joinery before cutting.
\n\n## Ironing stand project workflow\n- Provide a distinct "استری اسٹینڈ" project type rather than treating it as kitchen or wardrobe.\n- Use the existing manual custom-part workflow for its actual timber/sheet cut sizes; do not infer frame lengths, folding hardware, hinges, or joinery from overall dimensions.\n- Show a clearly illustrative stand reference only, with a warning that the owner must enter and confirm every cut part.\n- Preserve its project-specific custom parts and hardware quantities independently from other project types, and label its customer bill in Urdu and English.\n

## Ironing stand drawing limitations
- The 2D/3D ironing-stand views are illustrative only, not engineering drawings or cutting plans.
- Do not infer leg lengths, folding joints, metal tube/wood member sizes, or hardware from the illustration. The owner must enter and confirm each cut part and fitting.

## Urdu digit model training and Android integration status (2026-12-05)
- UHaT digit-only subset was used to train a 10-class single-cropped-digit CNN. The held-out test contains 1,414 samples; latest training run reported 97.60% test accuracy.
- Latest TFLite export is 478,000 bytes, input 1×28×28×1 float32 in [0,1], dark ink on bright background, output 10 Western digit classes (0–9).
- TFLite/Keras parity was checked on 64 held-out images with zero prediction mismatches in training run #7. This validates conversion consistency on those samples, not workshop photo accuracy.
- Android build workflow now downloads the latest successful training artifact and packages the model and metrics in APK assets. A native Capacitor bridge exposes model status and single-cropped-digit classification through TensorFlow Lite.
- Android preprocessing now resizes the complete segmented crop to 28×28 grayscale and inverts dark page ink to bright ink on dark background, matching the exported model's documented UHaT polarity and training resize pipeline.
- The native model readiness check now runs a zero-input TFLite inference and verifies all ten outputs are finite, within [0,1], and sum approximately to 1.0. Classification applies the same probability bounds. Native OCR rejects encoded crops over 2.8 MB, decoded payloads over 2 MB, and image dimensions/pixel counts above 2048×2048 / 4,194,304 before allocating a bitmap. This is input hardening and a runtime smoke test only, not a recognition-accuracy test on real handwriting.
- The native classifier is registered with Capacitor and the sketch OCR screen now attempts an experimental fallback when ML Kit returns no numeric candidates. It thresholds the sketch image, groups horizontal/vertical projection spans into candidate digit crops, classifies each crop with the TFLite bridge, and combines nearby digits into tentative multi-digit values only when the lowest digit confidence is at least 0.55.
- This projection-based segmentation is heuristic and may split joined digits, merge nearby numbers, or mistake drawing marks for digits. It has synthetic projection-grouping unit tests but has not yet been validated on real workshop photos or across multiple writers. Owner confirmation remains mandatory; uncertain or missing values must be entered manually.
- Never present the 97.60% dataset result as expected workshop-photo accuracy. Owner confirmation remains mandatory for every extracted dimension.
