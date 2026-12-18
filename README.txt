Bushi Stats Exporter v0.1 (Firefox)

1. In Firefox, open about:debugging#/runtime/this-firefox
2. Click Load Temporary Add-on and select manifest.json from the extracted folder.
3. Log into https://www.en.bushi-navi.com/ and visit My Events to trigger a normal API request.
4. Click the extension toolbar icon, then Open exporter.
5. Select 2026 and click Export. Allow multiple downloads if Firefox prompts.

The extension only watches Bushi Navi API request headers to reuse the current authenticated session. The X-Authentication value is held in volatile extension memory and never written to files. No data is sent to any other server.

LIMITATIONS: Not tested against a live logged-in session. If authentication isn't detected, revisit My Events. API response shapes, permissions, and site behaviour may change. Check the progress log for failures. Pagination assumes a normal 20-item page. Historical events with no rounds are exported as empty. CSV files are UTF-8 with BOM.

v0.2: On successful export, opens a Wrapped slideshow in a new tab. Use Next/Back or arrow keys. The Wrapped page can also load a previously exported bushi-YYYY-history.json file using Load JSON. It is fully local and does not contact third-party services. Keep the exporter tab open until Wrapped loads. Data remains in the Wrapped tab until it is closed; use the JSON export to replay later.

v0.3: Click the extension icon and choose Open Wrapped from JSON to view a previous export directly, without logging in or exporting again. Click Load JSON on the Wrapped page and select bushi-YYYY-history.json.

v0.3.1: Fixed Firefox global name collision (top) preventing Wrapped from loading.

v0.4: New Prize Chase slide counts first-place and Top 8 finishes in Bloom, Selection and Entry Cups. Top 8 includes winners; counts are placements, not verified prize receipt.

v0.5: Removed Best Finish slide. Added Metas You Survived: match counts grouped by English set-release eras (2026-02-20 Curious Universe, 04-17 Enchant Regalia, 06-19 Ayakashi Vermilion, 09-25 Summer hologram, 11-20 Diva Fever; Elite Spark is the January baseline).

v0.6: Conditional Final Challenge slide for recorded attendance at Bloom Cup DX 25-26 or DX 26 Final Challenge, with both official YouTube embeds and direct watch links. Embedded videos need internet access and YouTube may limit embedding.

v0.6.1: Added Developed by CraftWork credit to popup, exporter and Wrapped footer, plus extension description.

v0.7: Official product images are fetched at runtime from official product pages and may require online access. If unavailable, set name placeholders and official product links remain. Prize Vault displays verified rank-based prize card/playmat eligibility, not guaranteed receipt. Final Challenge embeds now appear only for the exact event attended (June vs October).

v0.8: Six user-provided set banners bundled for offline meta display. Prize cards aggregated by card number across tournaments and event series. Promo art is loaded best-effort from official promo card list, with fallback to text if unavailable. Playmats remain labeled, not substituted with unrelated artwork.

v0.9: Opponent standings now include W-L-D, win percentage and meetings. Highest win and loss ratios require at least 3 decided encounters, with transparent tie-breaking.
