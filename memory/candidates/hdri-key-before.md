# Observed failure
GitHub Actions run 49372509265, job 151948838899, commit a6491d212b451f2319bd06dc5393ea7c06e2e71e.
Source: https://github.com/ZSNS-O/photorealism-3d/actions/runs/49372509265
Actual log excerpts:
```
2026-12-14T19:27:30.8300702Z ##[group]Run python scripts/fetch_asset.py sunset_jhbcentral --choice hdr/1k/hdr --out assets/local/sky.hdr
2026-12-14T19:27:30.9718714Z KeyError: 'hdr/1k/hdr'
2026-12-14T19:27:30.9826444Z ##[error]Process completed with exit code 1.
```
