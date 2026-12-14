# Regression evidence (unit scope only)
Fix commit: a19564f479b16bb5ba0fe3447e93f2bbd178724b. Updated caller paths and the fixture to `hdri/1k/hdr`. Invalid choices now return an actionable error listing available keys.
GitHub Actions run 49373981962, job 151954140528: https://github.com/ZSNS-O/photorealism-3d/actions/runs/49373981962
Actual log excerpts:
```
2026-12-14T19:33:43.0648421Z test_asset_selection (test_asset_and_sync.AssetAndSyncTests.test_asset_selection) ... ok
2026-12-14T19:33:43.0673284Z test_invalid_asset_choice_lists_available_keys (test_asset_and_sync.AssetAndSyncTests.test_invalid_asset_choice_lists_available_keys) ... ok
2026-12-14T19:33:43.9617748Z Ran 15 tests in 0.904s
2026-12-14T19:33:43.9619486Z OK
```
These tests use a fixture and mock the API. They establish selection/error-handling regression behavior only. The same run failed the newly enforced exposure gate on the original lighting; the separate live HDRI pilot is not yet verified. Independent review remains required.

## Live integration regression
Run [49375310006](https://github.com/ZSNS-O/photorealism-3d/actions/runs/49375310006), commit `a452c9f`, completed successfully. Logs record the `hdri/2k/hdr` selection, measured calibration, 240 actual frames, passing frame QC and 240 decoded frames. Downloaded artifact 16802525996 was independently decoded locally by the implementing assistant; the user's external review separately confirmed successful live acquisition and the corrected invalid-choice message. The HDRI key regression is resolved. A distinct authorized reviewer must explicitly promote the candidate; numeric pass does not resolve other scene defects.
