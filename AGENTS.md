<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## GERAif architecture
- Plant data currently comes from `src/data/simulatedData.ts`; swap it for server functions reading the team's PostgreSQL so pages keep the same data shape.
- Access levels live in `user_roles` (admin/operador/analista/observador); permissions are mapped in `src/lib/auth.tsx` and admin actions are re-checked server-side in `src/lib/users.functions.ts`.
- All app pages live under `src/routes/_authenticated/` and render prototype-derived screens from `src/features/`.
- Workspace framing belongs to AppShell and semantic CSS tokens; keep page sections unframed so navigation overlap and edge treatments stay consistent across screens.
- Expanded and collapsed navigation reuse AppShell's NAV registry; grouped compact shortcuts use side-opening menus so destinations and active states cannot drift between layouts.

- Historical simulation uses shared browser-safe data modules and semantic themed controls; keep real data replacement independent of UI.
- Auth session persistence is managed by the existing auth client; do not add separate credential or email persistence in the sign-in UI.
- Sign-in animation is isolated to the public entry screen and respects reduced motion to keep monitoring navigation fast.
- All temporal selectors delegate to DatePeriodSelector; PeriodPicker only adapts legacy period names so controls stay consistent.
- Metric explanations live in a shared browser-safe registry and can be overridden per metric to keep semantics consistent across screens.
- Plant selection and the selected plant's general-information popover are isolated in PlantSelector so header presentation remains consistent when additional plants are connected.
- Each data origin gets its own ingest route and table (weather is separate from the coming inverter feed) so a new source can be wired without touching the existing one; why: the inverter source is not defined yet and must not force changes in current screens or calculations.
- Meteorology uses authenticated server functions, an invoker-rights SQL period summary, and paginated original observations; why: all-period summaries stay accurate without transferring the full historical dataset or replacing raw readings with aggregates.
- Weather receipt integrity uses unfiltered non-null counts, separate from daylight statistics; why: night and zero readings must not be reported as missing in any period or sensor-quality screen.
- Data-quality history uses invoker-rights period aggregates and latest original PV readings with independent shared date selectors; why: month/year/all queries must remain complete without downloading raw telemetry or mixing readings across periods.
- Meteorology period, date, page and tab live in route search parameters; why: historical consultations remain shareable and browser navigation restores the selected interval.

- Online weather forecast is shared by Overview and Meteorology through WeatherForecast and remains independent of historical station selections; why: both pages show the same current forecast without mixing external forecasts with station observations.
- Inverter telemetry lives in its own tables (5-min readings + daily energy) read via authenticated server functions; why: spreadsheet imports now and a future API can feed the same shape without touching weather ingestion.
- Overview and Electrical Measurements use real inverter+weather data for a day via getPlantRealDay/usePlantRealDay and fall back to simulated data when that day has no inverter readings; why: only sample days exist until the inverter API arrives.
- All inverter (AC/DC) readings are averaged server-side into 15-min blocks (average15/slot15 in inverter.functions) aligned to the weather station; why: one shared timestamp base across every screen without interpolation.
- Inverters and Strings PV show 15-min curves for Dia and accumulated quantities (energy, yield, imbalance) for longer periods via PeriodViews; why: instantaneous curves are unreadable over weeks or years.
- Multi-day inverter AC/DC aggregates are computed in invoker-rights SQL functions (inverter_ac_period, inverter_dc_period) mirroring the 15-min average rules; why: paging raw readings made month/year views take tens of seconds.
- Chart X axes use date-format helpers: hourTicks (whole hours every 2h) for 15-min day curves, axisDate/axisInterval (dd/mm) for daily bars; why: every current and future chart shares one axis standard.
- Overview themed bands live in src/features/overview/ and reuse existing period server functions; automatic insights come from pure buildInsights in src/lib/overview-insights.ts; why: one summary page without duplicating calculations from detail pages.
- Borderless presentation is centralized in global CSS, preserving chart strokes and keyboard focus; why: the visual experiment can be reversed without changing each screen.
- Daily comparison consistency uses a pure browser-safe helper and daily energy, matching annual references by calendar day and other periods by ordinal day; why: monthly chart aggregates and leap years must not distort daily counts.
- Data-quality inverter readings group strings under their MPPT (MPPT n → PV 3n-2..3n via mpptStrings), and gaps/outliers come from the invoker-rights quality_gaps_outliers SQL; why: integrity checks stay complete across periods and match the plant's physical wiring.
- Gap duration bands and scroll thresholds use the browser-safe gap-periods helper, and SQL returns every gap; why: duration filtering must not omit smaller gaps due to a global result limit.
- GapsOutliers accepts page-owned content beneath outliers in its right column; why: source records share the layout without coupling their queries to gap checks.
- Reports use five themes with an independent period and shared ReportData for preview/CSV/XLSX/PDF; report-gaps preserves every gap and uses gap-periods for duration bands; why: exports stay consistent without truncating or aggregating gaps.
- AppShell's PageLoadGate shows skeletons until initial queries settle; why: no simulated values flash before real data.
