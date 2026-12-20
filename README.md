# Margin | AI Financial Copilot

A local FP&A prototype for Polish-speaking budget owners. Inspect the gap between plan and actuals, identify which departments contributed to it and trace the figures to workbook rows.

Python · FastAPI · openpyxl · optional Ollama · HTML reports

[Polska instrukcja](START_PL.md)

## Run

On Windows with the Python launcher, double-click **start_windows.bat**. Alternatively use Python 3.12–3.14 in an active virtual environment at the project root.

```sh
python -m pip install -r requirements.txt
python -m margin
```

Open the loopback address printed in the terminal if needed. Stop with Ctrl+C. The initial package installation needs internet access.

## Demo investigation

The app generates a fictional workbook covering January–June 2026 with three departments. Download it via **Pobierz przykład**.

| Measure (PLN) | Plan | Actual | Actual less plan |
| --- | ---: | ---: | ---: |
| Revenue | 2,265,000 | 2,268,000 | +3,000 |
| Costs | 1,503,000 | 1,535,000 | +32,000 |
| Result | 762,000 | 733,000 | −29,000 |

1. Ask “Kto przekroczył budżet?” Operations has the largest cost overrun of PLN 26,000.
2. Select **Operacje**. Revenue missed plan by PLN 48,000. The combined result gap is PLN 74,000 below plan. Positive contributions from the other departments offset PLN 45,000.
3. Inspect **Źródła i obliczenia** for the contributing revenue and cost row numbers. Download the scoped HTML report with **Pobierz raport**. It contains the underlying rows and works offline.

## Input contract

Supply a trusted XLSX workbook with a sheet named **Dane**. Other sheets are ignored. Use the exact five headers in order. Hidden and filtered data rows are included. Paste values only.

| Miesiąc | Dział | Kategoria | Plan PLN | Wykonanie PLN |
| --- | --- | --- | ---: | ---: |
| 2026-01 | Doradztwo | Przychody | 110000 | 114000 |
| 2026-01 | Doradztwo | Koszty | 72000 | 73000 |

Use text YYYY-MM, a consistent case-sensitive department name and one row per category for each supplied department-month pair. Costs and revenue are nonnegative numeric PLN amounts with at most two decimal places. Duplicate and incomplete pairs fail validation. Absent combinations of observed departments and months trigger a warning. Entirely absent months cannot be inferred. No currency conversion. Limits include 2 MB compressed, 12 MB expanded, 3,000 data rows, 30 departments, 24 months and PLN 1 billion per amount.

## Calculation and AI boundary

Python converts amounts to integer grosze. Result is revenue less supplied costs. Result variance equals the revenue gap minus the cost gap. Margin is actual result divided by actual revenue and is undefined at zero revenue. Rankings use the first sorted entry in a tie.

Filters control scope. Questions select one of six analyses. Keyword matching is the default. For local semantic classification, install [Ollama](https://ollama.com/download/windows), start it, run **ollama pull qwen2.5:3b** and select **Ollama · Qwen**. The app sends only the question, fixed instructions and intent schema to the local chat endpoint. Both modes can misinterpret a request. Check the displayed interpretation. All calculations, prose templates and chart values come from code. No arbitrary formulas, forecasting or open-ended advice.

## Verification and limits

Run **python -m unittest -v** for the offline suite, including a simulated Ollama response. Run **python -m tests.live** to try two queries against a running Qwen model. GitHub Actions targets Windows 3.14 and Ubuntu 3.12.

The server binds to loopback and processes each workbook in memory. Questions are sent in a request header to the local server. The downloaded HTML contains readable financial data. Use fictional, trusted files. This single-user demo has no authentication and is unsuitable for confidential workbooks or public hosting.
