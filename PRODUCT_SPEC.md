# Wood Work Pro — Rebuild Specification

## Product goal
Build a polished, Urdu-first Android woodworking estimator for real workshop use. The app must produce measured material schedules and cutting lists, not only a price estimate.

## Main workflows
1. Create a project by entering dimensions manually.
2. Upload a photo of a hand-drawn paper sketch. Show the image and provide a dimension-confirmation step; never guess unreadable measurements.
3. Choose project type: kitchen, wardrobe, bed, door, or custom furniture.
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
- Hinge options: Patti, 2D, 3D. For 2D/3D kitchen hinges, do not add Patti-hinge wood allowance.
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


## Sketch reading: required full workflow and current implementation gap
- The owner can upload and preview a photo of a hand-drawn furniture sketch.
- Required target: recognize Urdu handwritten labels/notes, English and Urdu numerals (including 123-style dimensions), and mixed Urdu/English writing from the sketch.
- Required target: detect dimension lines, extension lines, arrows/arrowheads, and associate a written measurement with the correct line/part where the drawing is sufficiently clear.
- Required target: present extracted text, detected measurements, and line/arrow associations as editable suggestions; never silently convert uncertain sketch interpretation into a material calculation.
- The owner must review and confirm every suggested dimension and its associated part before calculating.
- Current implementation is only ML Kit Latin-script text recognition on supported Android builds. It does not meet the Urdu handwriting or dimension-line interpretation requirements.
- Treat Arabic-script OCR models such as PP-OCRv5 Arabic/Urdu as candidates for printed/mixed text evaluation, not proof of Urdu handwriting accuracy. A handwriting-capable Urdu model and representative real-sketch validation are required before claiming Urdu handwriting support.
- Dimension-line and arrow interpretation is a separate geometry/diagram-understanding task; OCR text detection alone cannot satisfy it.
- Web builds may not provide the native OCR service.


## Press/back sheet estimation and bill rows
- Back/press sheet selection defaults to “not included”; it is added only when the owner explicitly selects 4 mm or 5 mm.
- Estimate 4 mm and 5 mm press-sheet area separately and round each thickness to its own 48 × 96 inch stock sheet count with the configured waste allowance. Never combine unlike thicknesses into one sheet count.
- Customer material exports list each used press-sheet thickness separately and use English material names when English bill language is selected.
