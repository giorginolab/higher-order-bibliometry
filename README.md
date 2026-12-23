# Higher Order Bibliometry

For those who believe it.

A static, browser-based research impact explorer using the OpenAlex REST API.

## Run locally

Serve the repository root with any static HTTP server, for example:

```sh
python3 -m http.server 8000
```

Open http://localhost:8000. No build step or backend is required. The same files can be served with GitHub Pages from the repository root.

The app starts with a compressed example snapshot of Toni Giorgino's publication network (2026-12-21), obtained from public OpenAlex data. Choose **New analysis** to search by author name, ORCID or DOI. An optional OpenAlex API key is sent to OpenAlex and is not saved. A successful live query also caches the resulting graph locally in IndexedDB. JSON graph import/export allows offline reuse.

## Analysis

- **First-order impact:** directly citing publications, h-index, citation history for all available years.
- **Second-order impact:** sum of citation counts of citing works (deduplicated across the portfolio), per-publication ranking, single-publication h-index, amplification, mean citing-work field-weighted citation impact (FWCI), FWCI coverage, and an interactive direct versus second-order scatter plot.
- **PageRank:** induced-subgraph, leakage-corrected and boundary-weighted stationary distributions, with adjustable damping. Computed using a Web Worker; scores are scaled by the number of graph nodes.

The second-order count is a count of citation paths through direct citers, not a deduplicated count of distinct second-generation publications. Self-citations are included. FWCI omits missing scores. Annual histories reflect OpenAlex's available time series; the latest year may be incomplete. Local PageRank variants are not global PageRank; their scores depend on the sampled network and the treatment of external edges.

## Data

Data from [OpenAlex](https://openalex.org), CC0. Live API coverage, limits, and citation counts can change. See the [API documentation](https://help.openalex.org/api/).

## Source

- `index.html` — dashboard and styles
- `app.js` — retrieval, dashboard, caching and exports
- `impact.js` — second-order rankings and scatter plot
- `worker.js` — graph metrics and PageRank
- `example.json.gz` — compressed public-data example
