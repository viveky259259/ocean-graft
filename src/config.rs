//! Project configuration: `ocean-graft.toml` at the repository root, with every
//! key optional. Missing keys are detected from the repository's lockfiles
//! and manifests, so most projects need no file at all.

use crate::project::Backend;
use anyhow::{bail, Context, Result};
use serde::Deserialize;
use std::path::Path;

#[derive(Deserialize, Default, Debug, Clone, PartialEq)]
#[serde(deny_unknown_fields)]
pub struct FileConfig {
    pub setup: Option<String>,
    pub test: Option<String>,
    pub preview: Option<String>,
    #[serde(default)]
    pub copy: Vec<String>,
    #[serde(default)]
    pub setup_inputs: Vec<String>,
    pub port_base: Option<u16>,
    pub backend: Option<Backend>,
}

/// Configuration after detection fills the gaps.
#[derive(Debug, Clone, PartialEq, Default)]
pub struct Config {
    pub setup: Option<String>,
    /// The setup was detected from a lockfile (not written in
    /// ocean-graft.toml) and installs into the working tree, so every
    /// session carries a copy: it runs only where clones are cheap.
    pub setup_needs_cheap_clones: bool,
    pub test: Option<String>,
    pub preview: Option<String>,
    pub copy: Vec<String>,
    pub setup_inputs: Vec<String>,
    pub port_base: Option<u16>,
    pub backend: Option<Backend>,
}

pub const FILE_NAME: &str = "ocean-graft.toml";
const MAX_FILE: u64 = 256 * 1024;
/// Each session takes a block of ten ports, so the last base must leave room.
pub const PORT_BASE_MAX: u16 = u16::MAX - 9;

/// Read ocean-graft.toml without following a symlink out of the repository and
/// without blocking on a FIFO or device someone named ocean-graft.toml.
fn read_config_text(path: &Path) -> Result<Option<String>> {
    use std::io::Read;
    use std::os::unix::fs::OpenOptionsExt;
    let meta = match path.symlink_metadata() {
        Ok(meta) => meta,
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => return Ok(None),
        Err(e) => return Err(e).with_context(|| format!("could not read {}", path.display())),
    };
    if !meta.file_type().is_file() {
        bail!(
            "{} must be a regular file (not a symlink, directory or FIFO)",
            path.display()
        );
    }
    let file = std::fs::OpenOptions::new()
        .read(true)
        .custom_flags(libc::O_NOFOLLOW | libc::O_NONBLOCK)
        .open(path)
        .with_context(|| format!("could not read {}", path.display()))?;
    if !file.metadata()?.file_type().is_file() {
        bail!("{} must be a regular file", path.display());
    }
    let mut text = String::new();
    file.take(MAX_FILE + 1)
        .read_to_string(&mut text)
        .with_context(|| format!("could not read {} as UTF-8 text", path.display()))?;
    if text.len() as u64 > MAX_FILE {
        bail!("{} is larger than {} KiB", path.display(), MAX_FILE / 1024);
    }
    Ok(Some(text))
}

pub fn read_file(repo: &Path) -> Result<FileConfig> {
    let path = repo.join(FILE_NAME);
    let Some(text) = read_config_text(&path)? else {
        return Ok(FileConfig::default());
    };
    let parsed: FileConfig =
        toml::from_str(&text).with_context(|| format!("{} is not valid", path.display()))?;
    for item in &parsed.copy {
        let rel = Path::new(item);
        let mut normal_comps = Vec::new();
        let mut bad = item.is_empty() || rel.is_absolute();
        for c in rel.components() {
            match c {
                std::path::Component::Normal(s) => normal_comps.push(s),
                std::path::Component::CurDir => {}
                _ => bad = true,
            }
        }
        let first_is_git = normal_comps
            .first()
            .is_some_and(|c| c.to_string_lossy().eq_ignore_ascii_case(".git"));
        if bad || normal_comps.is_empty() || first_is_git {
            bail!(
                "{}: copy entries must be paths inside the repository (not .git), got {item:?}",
                path.display()
            );
        }
    }
    if let Some(port) = parsed.port_base {
        if port == 0 || port > PORT_BASE_MAX {
            bail!(
                "{}: port_base must be between 1 and {PORT_BASE_MAX}, got {port}",
                path.display()
            );
        }
    }
    Ok(parsed)
}

/// The JavaScript package manager the repository uses, from its lockfile.
fn js_runner(repo: &Path) -> Option<&'static str> {
    if repo.join("pnpm-lock.yaml").exists() {
        Some("pnpm")
    } else if repo.join("yarn.lock").exists() {
        Some("yarn")
    } else if repo.join("bun.lock").exists() || repo.join("bun.lockb").exists() {
        Some("bun")
    } else if repo.join("package-lock.json").exists() || repo.join("package.json").exists() {
        Some("npm")
    } else {
        None
    }
}

fn package_scripts(repo: &Path) -> Vec<String> {
    let Ok(Some(text)) = read_config_text(&repo.join("package.json")) else {
        return Vec::new();
    };
    let Ok(json) = serde_json::from_str::<serde_json::Value>(&text) else {
        return Vec::new();
    };
    json.get("scripts")
        .and_then(|s| s.as_object())
        .map(|m| m.keys().cloned().collect())
        .unwrap_or_default()
}

/// A setup command detected from the repository's lockfile, and whether it
/// installs into the working tree (node_modules) or only fills a cache
/// outside it (cargo fetch, go mod download).
///
/// Python lockfiles (uv.lock, poetry.lock) are not detected: a virtualenv
/// holds absolute paths (script shebangs, editable installs) into the
/// template, so in a session `.venv/bin/pytest` would run the template's
/// interpreter against the template's sources, not the session's. Such a
/// setup has to be given explicitly.
pub fn detect_setup(repo: &Path) -> Option<(String, bool)> {
    let has = |f: &str| repo.join(f).exists();
    let (command, into_tree) = if has("pnpm-lock.yaml") {
        ("pnpm install --frozen-lockfile", true)
    } else if has("yarn.lock") {
        ("yarn install --frozen-lockfile", true)
    } else if has("bun.lock") || has("bun.lockb") {
        ("bun install --frozen-lockfile", true)
    } else if has("package-lock.json") {
        ("npm ci", true)
    } else if has("Cargo.lock") {
        ("cargo fetch", false)
    } else if has("go.sum") {
        ("go mod download", false)
    } else {
        return None;
    };
    Some((command.to_string(), into_tree))
}

pub fn detect_test(repo: &Path) -> Option<String> {
    let scripts = package_scripts(repo);
    if scripts.iter().any(|s| s == "test") {
        return js_runner(repo).map(|r| format!("{r} test"));
    }
    if repo.join("Cargo.toml").exists() {
        return Some("cargo test".into());
    }
    if repo.join("go.mod").exists() {
        return Some("go test ./...".into());
    }
    if repo.join("pyproject.toml").exists() || repo.join("pytest.ini").exists() {
        if repo.join("uv.lock").exists() {
            return Some("uv run pytest".into());
        }
        if repo.join("poetry.lock").exists() {
            return Some("poetry run pytest".into());
        }
        return Some("pytest".into());
    }
    None
}

pub fn detect_preview(repo: &Path) -> Option<String> {
    let scripts = package_scripts(repo);
    let runner = js_runner(repo)?;
    for script in ["dev", "start", "serve"] {
        if scripts.iter().any(|s| s == script) {
            return Some(match (runner, script) {
                ("npm", "start") => "npm start".to_string(),
                ("npm", s) => format!("npm run {s}"),
                (r, s) => format!("{r} {s}"),
            });
        }
    }
    None
}

/// The exact Node version a repository pins in `.nvmrc` or `.node-version`
/// ("24.20.0" or "v24.20.0"). Aliases such as `lts/*` and partial versions
/// are not pins: nothing is chosen for them.
pub fn pinned_node(repo: &Path) -> Option<String> {
    for file in [".nvmrc", ".node-version"] {
        let Ok(Some(text)) = read_config_text(&repo.join(file)) else {
            continue;
        };
        let version = text.trim().trim_start_matches('v');
        let parts: Vec<&str> = version.split('.').collect();
        if parts.len() == 3
            && parts
                .iter()
                .all(|p| !p.is_empty() && p.bytes().all(|b| b.is_ascii_digit()))
        {
            return Some(version.to_string());
        }
    }
    None
}

/// The pinned Node version and its `bin` directory, when nvm has exactly
/// that version installed ($NVM_DIR, or ~/.nvm). Setup runs with it first on
/// PATH: a repository that refuses other Node versions (engine-strict) would
/// otherwise fail to install under whatever Node the agent's shell has.
pub fn pinned_node_bin(repo: &Path) -> Option<(String, std::path::PathBuf)> {
    let version = pinned_node(repo)?;
    let nvm = std::env::var_os("NVM_DIR")
        .filter(|d| !d.is_empty())
        .map(std::path::PathBuf::from)
        .or_else(|| std::env::var_os("HOME").map(|h| Path::new(&h).join(".nvm")))?;
    let bin = nvm
        .join("versions")
        .join("node")
        .join(format!("v{version}"))
        .join("bin");
    bin.join("node").is_file().then_some((version, bin))
}

/// PATH for commands run in `dir` (setup, exec, run, services): the pinned
/// Node's bin directory first, when the repository pins one and nvm has it.
/// Ok(None) when nothing is pinned; Err with a one-line explanation when a
/// version is pinned but nvm does not have it (the Node on PATH is used).
pub fn path_with_pinned_node(
    dir: &Path,
) -> std::result::Result<Option<(String, std::ffi::OsString)>, String> {
    let Some(version) = pinned_node(dir) else {
        return Ok(None);
    };
    let Some((version, bin)) = pinned_node_bin(dir) else {
        return Err(format!(
            "the repository pins Node {version} (.nvmrc or .node-version), but nvm has no v{version}; using the Node on PATH (install it with: nvm install {version})"
        ));
    };
    let path = std::env::var_os("PATH").unwrap_or_default();
    let entries = std::iter::once(bin).chain(std::env::split_paths(&path));
    match std::env::join_paths(entries) {
        Ok(joined) => Ok(Some((version, joined))),
        Err(_) => Err(format!(
            "the repository pins Node {version}, but its nvm directory cannot be put on PATH; using the Node on PATH"
        )),
    }
}

/// The file's values, with detection for anything it leaves out.
pub fn load(repo: &Path) -> Result<Config> {
    let file = read_file(repo)?;
    let (setup, setup_needs_cheap_clones) = match file.setup {
        Some(setup) => (Some(setup), false),
        None => match detect_setup(repo) {
            Some((command, into_tree)) => (Some(command), into_tree),
            None => (None, false),
        },
    };
    Ok(Config {
        setup,
        setup_needs_cheap_clones,
        test: file.test.or_else(|| detect_test(repo)),
        preview: file.preview.or_else(|| detect_preview(repo)),
        copy: file.copy,
        setup_inputs: file.setup_inputs,
        port_base: file.port_base,
        backend: file.backend,
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::fs;

    fn repo(files: &[(&str, &str)]) -> tempfile::TempDir {
        let dir = tempfile::tempdir().unwrap();
        for (name, body) in files {
            fs::write(dir.path().join(name), body).unwrap();
        }
        dir
    }

    #[test]
    fn empty_repo_detects_nothing() {
        let r = repo(&[]);
        assert_eq!(load(r.path()).unwrap(), Config::default());
    }

    #[test]
    fn npm_project_is_detected() {
        let r = repo(&[
            (
                "package.json",
                r#"{"scripts":{"test":"vitest run","dev":"vite"}}"#,
            ),
            ("package-lock.json", "{}"),
        ]);
        let c = load(r.path()).unwrap();
        assert_eq!(c.setup.as_deref(), Some("npm ci"));
        assert_eq!(c.test.as_deref(), Some("npm test"));
        assert_eq!(c.preview.as_deref(), Some("npm run dev"));
    }

    #[test]
    fn package_manager_follows_the_lockfile() {
        let r = repo(&[
            ("package.json", r#"{"scripts":{"test":"x","start":"y"}}"#),
            ("pnpm-lock.yaml", ""),
        ]);
        let c = load(r.path()).unwrap();
        assert_eq!(c.setup.as_deref(), Some("pnpm install --frozen-lockfile"));
        assert_eq!(c.test.as_deref(), Some("pnpm test"));
        assert_eq!(c.preview.as_deref(), Some("pnpm start"));
        let r = repo(&[("package.json", r#"{"scripts":{"start":"y"}}"#)]);
        assert_eq!(
            load(r.path()).unwrap().preview.as_deref(),
            Some("npm start")
        );
    }

    #[test]
    fn other_ecosystems_are_detected() {
        let rust = repo(&[("Cargo.toml", "[package]"), ("Cargo.lock", "")]);
        let c = load(rust.path()).unwrap();
        assert_eq!(c.setup.as_deref(), Some("cargo fetch"));
        assert_eq!(c.test.as_deref(), Some("cargo test"));
        let go = repo(&[("go.mod", "module x"), ("go.sum", "")]);
        let c = load(go.path()).unwrap();
        assert_eq!(c.setup.as_deref(), Some("go mod download"));
        assert_eq!(c.test.as_deref(), Some("go test ./..."));
        let py = repo(&[("pyproject.toml", ""), ("uv.lock", "")]);
        let c = load(py.path()).unwrap();
        // Not detected: a virtualenv points into the template.
        assert_eq!(c.setup, None);
        assert_eq!(c.test.as_deref(), Some("uv run pytest"));
    }

    #[test]
    fn file_values_win_over_detection() {
        let r = repo(&[
            ("package-lock.json", "{}"),
            ("package.json", r#"{"scripts":{"test":"x"}}"#),
            (
                "ocean-graft.toml",
                "setup = \"make deps\"\ntest = \"make check\"\ncopy = [\".env\"]\nport_base = 5000\nbackend = \"clone\"\n",
            ),
        ]);
        let c = load(r.path()).unwrap();
        assert_eq!(c.setup.as_deref(), Some("make deps"));
        assert_eq!(c.test.as_deref(), Some("make check"));
        assert_eq!(c.copy, vec![".env".to_string()]);
        assert_eq!(c.port_base, Some(5000));
        assert_eq!(c.backend, Some(Backend::Clone));
    }

    #[test]
    fn bad_files_are_rejected_with_the_reason() {
        let r = repo(&[("ocean-graft.toml", "setp = \"typo\"\n")]);
        let err = format!("{:#}", load(r.path()).unwrap_err());
        assert!(err.contains("ocean-graft.toml is not valid"), "{err}");
        let r = repo(&[("ocean-graft.toml", "copy = [\"../secrets\"]\n")]);
        assert!(load(r.path()).is_err());
        let r = repo(&[("ocean-graft.toml", "copy = [\"/etc/passwd\"]\n")]);
        assert!(load(r.path()).is_err());
        let r = repo(&[("ocean-graft.toml", "port_base = 99999\n")]);
        assert!(load(r.path()).is_err());
        let r = repo(&[("ocean-graft.toml", "backend = \"zfs\"\n")]);
        assert!(load(r.path()).is_err());
    }

    #[test]
    fn broken_package_json_does_not_break_detection() {
        let r = repo(&[("package.json", "{not json"), ("package-lock.json", "")]);
        let c = load(r.path()).unwrap();
        assert_eq!(c.setup.as_deref(), Some("npm ci"));
        assert_eq!(c.test, None);
    }

    #[test]
    fn only_detected_installs_into_the_tree_need_cheap_clones() {
        let c = load(repo(&[("package-lock.json", "{}")]).path()).unwrap();
        assert_eq!(c.setup.as_deref(), Some("npm ci"));
        assert!(c.setup_needs_cheap_clones);
        for (lock, cmd) in [("Cargo.lock", "cargo fetch"), ("go.sum", "go mod download")] {
            let c = load(repo(&[(lock, "")]).path()).unwrap();
            assert_eq!(c.setup.as_deref(), Some(cmd));
            assert!(
                !c.setup_needs_cheap_clones,
                "{cmd} writes nothing into the tree"
            );
        }
        for lock in ["uv.lock", "poetry.lock"] {
            let c = load(repo(&[(lock, "")]).path()).unwrap();
            assert_eq!(
                c.setup, None,
                "{lock}: a virtualenv points into the template"
            );
        }
        // Written in the file: always run, whatever it is.
        let c = load(
            repo(&[
                ("package-lock.json", "{}"),
                ("ocean-graft.toml", "setup = \"uv sync --frozen\"\n"),
            ])
            .path(),
        )
        .unwrap();
        assert_eq!(c.setup.as_deref(), Some("uv sync --frozen"));
        assert!(!c.setup_needs_cheap_clones);
    }

    #[test]
    fn only_exact_node_versions_are_pins() {
        assert_eq!(pinned_node(repo(&[]).path()), None);
        assert_eq!(
            pinned_node(repo(&[(".nvmrc", "24.20.0\n")]).path()).as_deref(),
            Some("24.20.0")
        );
        assert_eq!(
            pinned_node(repo(&[(".node-version", "v22.1.3")]).path()).as_deref(),
            Some("22.1.3")
        );
        for loose in ["lts/*", "24", "24.20", "node", "24.x.0", ""] {
            assert_eq!(
                pinned_node(repo(&[(".nvmrc", loose)]).path()),
                None,
                "{loose}"
            );
        }
    }
}
