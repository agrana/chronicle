# Obsidian Community Plugin Submission

Use this checklist when preparing a release for the Obsidian community plugin registry.

## Preflight

- Ensure `manifest.json` and `OBSIDIAN_SUBMISSION.json` match exactly.
- Run the publish checks to validate release artifacts:
  ```bash
  npm run build
  npm run preflight
  npm run publish:check -- --tag <release-tag>
  ```

## Release workflow

1. Create a Git tag that matches `manifest.json` **exactly** (no `v` prefix).
2. Push the tag to GitHub.
3. The release workflow will build the plugin, run tests, regenerate `versions.json`, and publish a GitHub Release with:
   - `main.js`
   - `manifest.json`
   - `versions.json`
   - `styles.css` (if present)

## Registry submission

- Attach the GitHub Release link in the Obsidian community plugin submission form.
- Include the plugin name, author, and description from `OBSIDIAN_SUBMISSION.json`.
