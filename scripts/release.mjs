import fs from "node:fs/promises";
import path from "node:path";
import { execSync } from "node:child_process";

const repoRoot = process.cwd();

const manifestPath = path.join(repoRoot, "manifest.json");
const submissionPath = path.join(repoRoot, "OBSIDIAN_SUBMISSION.json");
const packagePath = path.join(repoRoot, "package.json");
const lockPath = path.join(repoRoot, "package-lock.json");

const args = process.argv.slice(2);
const options = {
  version: null,
  bump: null,
  minAppVersion: null,
  remote: "origin",
  skipTests: false,
  skipBuild: false,
  skipCheck: false,
  noPush: false,
  noCommit: false,
  noNotes: false,
  dryRun: false,
};

function usage(exitCode = 1) {
  console.log(
    [
      "Usage: node scripts/release.mjs --version <x.y.z> [options]",
      "Options:",
      "  --bump <major|minor|patch>  Increment from current manifest version",
      "  --min-app <x.y.z>           Override manifest minAppVersion",
      "  --remote <name>             Git remote to push (default: origin)",
      "  --skip-tests                Skip npm test",
      "  --skip-build                Skip npm run build",
      "  --skip-check                Skip npm run publish:check",
      "  --no-push                   Do not push commit or tag",
      "  --no-commit                 Do not create commit or tag",
      "  --no-notes                  Do not generate dist/release-notes.md",
      "  --dry-run                   Print actions without writing",
    ].join("\n")
  );
  process.exit(exitCode);
}

for (let i = 0; i < args.length; i += 1) {
  const arg = args[i];
  if (arg === "--version") {
    options.version = args[i + 1];
    i += 1;
  } else if (arg === "--bump") {
    options.bump = args[i + 1];
    i += 1;
  } else if (arg === "--min-app") {
    options.minAppVersion = args[i + 1];
    i += 1;
  } else if (arg === "--remote") {
    options.remote = args[i + 1];
    i += 1;
  } else if (arg === "--skip-tests") {
    options.skipTests = true;
  } else if (arg === "--skip-build") {
    options.skipBuild = true;
  } else if (arg === "--skip-check") {
    options.skipCheck = true;
  } else if (arg === "--no-push") {
    options.noPush = true;
  } else if (arg === "--no-commit") {
    options.noCommit = true;
  } else if (arg === "--no-notes") {
    options.noNotes = true;
  } else if (arg === "--dry-run") {
    options.dryRun = true;
  } else if (arg === "--help" || arg === "-h") {
    usage(0);
  } else if (!arg.startsWith("--") && !options.version) {
    options.version = arg;
  } else {
    console.error(`Unknown argument: ${arg}`);
    usage(1);
  }
}

if (options.version && options.bump) {
  console.error("Use either --version or --bump, not both.");
  usage(1);
}

function readJson(filePath) {
  return fs.readFile(filePath, "utf8").then((raw) => JSON.parse(raw));
}

async function writeJson(filePath, data) {
  if (options.dryRun) {
    console.log(`[dry-run] write ${path.relative(repoRoot, filePath)}`);
    return;
  }
  await fs.writeFile(filePath, `${JSON.stringify(data, null, 2)}\n`);
}

function run(command, { inherit = true } = {}) {
  if (options.dryRun) {
    console.log(`[dry-run] ${command}`);
    return "";
  }
  if (inherit) {
    execSync(command, { stdio: "inherit" });
    return "";
  }
  return execSync(command, {
    stdio: "pipe",
    encoding: "utf8",
  }).trim();
}

function bumpVersion(current, bump) {
  const match = current.match(/^(\d+)\.(\d+)\.(\d+)(.*)?$/);
  if (!match) {
    throw new Error(`Unsupported version format: ${current}`);
  }
  let major = Number(match[1]);
  let minor = Number(match[2]);
  let patch = Number(match[3]);
  const suffix = match[4] ?? "";

  if (bump === "major") {
    major += 1;
    minor = 0;
    patch = 0;
  } else if (bump === "minor") {
    minor += 1;
    patch = 0;
  } else if (bump === "patch") {
    patch += 1;
  } else {
    throw new Error(`Unknown bump type: ${bump}`);
  }

  return `${major}.${minor}.${patch}${suffix}`;
}

function ensureCleanTree() {
  const status = execSync("git status --porcelain", { encoding: "utf8" }).trim();
  if (status) {
    throw new Error("Working tree is dirty. Commit or stash changes first.");
  }
}

function ensureTagDoesNotExist(version) {
  try {
    execSync(`git rev-parse -q --verify refs/tags/${version}`, {
      stdio: "ignore",
    });
    throw new Error(`Tag ${version} already exists.`);
  } catch (error) {
    // rev-parse exits non-zero when tag is missing; ignore that case.
  }
}

function ensureRemoteExists(remote) {
  execSync(`git remote get-url ${remote}`, { stdio: "ignore" });
}

async function main() {
  const manifest = await readJson(manifestPath);
  const submission = await readJson(submissionPath);
  const pkg = await readJson(packagePath);
  const lock = await readJson(lockPath);

  const targetVersion =
    options.version || (options.bump ? bumpVersion(manifest.version, options.bump) : null);

  if (!targetVersion) {
    console.error("Missing version.");
    usage(1);
  }

  const minAppVersion = options.minAppVersion || manifest.minAppVersion;

  if (targetVersion === manifest.version && minAppVersion === manifest.minAppVersion) {
    throw new Error("Version and minAppVersion are unchanged.");
  }

  ensureCleanTree();
  ensureTagDoesNotExist(targetVersion);
  ensureRemoteExists(options.remote);

  manifest.version = targetVersion;
  manifest.minAppVersion = minAppVersion;

  const manifestKeys = [
    "id",
    "name",
    "version",
    "minAppVersion",
    "description",
    "author",
    "authorUrl",
    "isDesktopOnly",
  ];

  for (const key of manifestKeys) {
    submission[key] = manifest[key];
  }

  pkg.version = targetVersion;

  lock.version = targetVersion;
  if (lock.packages && lock.packages[""]) {
    lock.packages[""].version = targetVersion;
  }

  await writeJson(manifestPath, manifest);
  await writeJson(submissionPath, submission);
  await writeJson(packagePath, pkg);
  await writeJson(lockPath, lock);

  if (!options.skipTests) {
    run("npm test");
  }
  if (!options.skipBuild) {
    run("npm run build");
  }
  run("npm run preflight");
  if (!options.skipCheck) {
    run(`npm run publish:check -- --tag ${targetVersion}`);
  }

  if (!options.noNotes) {
    let lastTag = "";
    try {
      lastTag = execSync("git describe --tags --abbrev=0", {
        encoding: "utf8",
        stdio: "pipe",
      }).trim();
    } catch (error) {
      lastTag = "";
    }

    const range = lastTag ? `${lastTag}..HEAD` : "HEAD";
    const log = execSync(`git log ${range} --pretty=format:%s`, {
      encoding: "utf8",
      stdio: "pipe",
    }).trim();

    const notesLines = [
      `## ${targetVersion}`,
      "",
      ...(log ? log.split("\n").map((line) => `- ${line}`) : ["- Initial release"]),
      "",
    ];

    const notesPath = path.join(repoRoot, "dist", "release-notes.md");
    if (!options.dryRun) {
      await fs.mkdir(path.dirname(notesPath), { recursive: true });
      await fs.writeFile(notesPath, notesLines.join("\n"));
    }
    console.log(`Wrote ${path.relative(repoRoot, notesPath)}`);
  }

  if (!options.noCommit) {
    run(
      [
        "git add",
        "manifest.json",
        "OBSIDIAN_SUBMISSION.json",
        "package.json",
        "package-lock.json",
        "versions.json",
      ].join(" ")
    );
    run(`git commit -m "Release ${targetVersion}"`);
    run(`git tag -a ${targetVersion} -m "Release ${targetVersion}"`);
  }

  if (!options.noPush) {
    run("git push");
    run(`git push ${options.remote} ${targetVersion}`);
  }

  console.log(`Release ${targetVersion} complete.`);
}

main().catch((error) => {
  console.error(error.message || error);
  process.exit(1);
});
