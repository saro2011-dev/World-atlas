# Data sources

| What | Source | Vintage |
|---|---|---|
| Country borders | Natural Earth via the `world-atlas` npm package (50m, plus 110m for fast spinning) | static |
| Provinces / states | Natural Earth admin-1 (10m), simplified with mapshaper | static |
| Country facts (capital, languages, currency, codes, neighbours, area) | `world-countries` npm package | package release |
| Population 1960 to 2025 | World Bank, via github.com/datasets/population | to 2025 |
| Population 2026, median age, fertility, urban share, migration | `data/world_population_by_country_2026.csv` (Kaggle dataset, provided by the project owner) | 2026 |
| GDP, current US$ | World Bank, via github.com/datasets/gdp | latest year per country |
| Cities | Natural Earth populated places; sizes are approximate and older | static |
| Flags | `flag-icons` npm package | package release |
| Kurdistan layer | whole provinces chosen to match a Kurdish-language "Greater Kurdistan" map; approximate | n/a |

## Adding newer data (2026)

Open the app, press **Add newer data** in the intro panel, choose Population or GDP and load a CSV.
Accepted layouts:

* long: `Country Code,Year,Value` (ISO3 codes such as IRN, TUR, IRQ)
* wide, World Bank style: `Country Name,Country Code,...,2025,2026`

Population imports extend the timeline to the newest year in the file. GDP imports use the newest year per country.
Imports are kept in the browser (localStorage) on that device. To bake new data into the files, send the CSVs and the data scripts can be rerun.
