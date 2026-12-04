//! Sessions get the template's installed dependencies, and stay fast to make.
//!
//! - `init` without --setup takes the setup command from ocean-graft.toml or
//!   the lockfile, as first use through hooks and MCP already did. Before,
//!   it ran none, so a session had no dependencies and nothing could run.
//!   One rule on every path (CLI init, hooks, MCP, refresh): a detected
//!   setup that installs into the tree (node_modules) runs only where clones
//!   are cheap, since elsewhere every session would copy it; one that writes
//!   nothing into the tree (cargo fetch, go mod download) runs everywhere;
//!   an explicit one (ocean-graft.toml, --setup) always runs. Python
//!   lockfiles are not detected: a virtualenv points into the template.
//! - Setup, exec, run and services use the Node version the repository pins
//!   (.nvmrc) when nvm has it: an engine-strict repository refuses any
//!   other. A pin nvm lacks is reported.
//! - Spares: clones of the template made ahead of time, so `new` is a rename
//!   however many files the dependencies add.

mod common;

use common::*;
use std::collections::BTreeMap;
use std::fs;
use std::os::unix::fs::MetadataExt;
use std::path::{Path, PathBuf};

/// A setup that "installs" into the ignored deps/ directory.
const SETUP: &str = "mkdir -p deps && echo installed > deps/marker";

fn commit_config(env: &Env, toml: &str) {
    let repo = env.repo();
    fs::write(repo.join("ocean-graft.toml"), toml).unwrap();
    env.git(&repo, &["add", "-A"]);
    env.git(&repo, &["commit", "-q", "-m", "config"]);
}

fn session_dir(env: &Env, name: &str) -> PathBuf {
    PathBuf::from(env.ocean_graft(&["path", name]).trim())
}

fn spares_of(env: &Env) -> Vec<String> {
    let mut names: Vec<String> = fs::read_dir(env.project_dir().join("spares"))
        .map(|d| {
            d.flatten()
                .map(|e| e.file_name().to_string_lossy().into_owned())
                .collect()
        })
        .unwrap_or_default();
    names.sort();
    names
}

/// Run ocean-graft with OCEAN_GRAFT_SPARES set, requiring success.
fn with_spares(env: &Env, spares: &str, args: &[&str]) -> String {
    let out = env
        .command(BIN, &env.repo())
        .env("OCEAN_GRAFT_SPARES", spares)
        .args(args)
        .output()
        .unwrap();
    assert!(
        out.status.success(),
        "ocean-graft {args:?} failed:\n{}{}",
        stdout(&out),
        stderr(&out)
    );
    stdout(&out)
}

#[test]
fn init_takes_setup_from_the_config_file() {
    let env = Env::new(6500);
    commit_config(&env, &format!("setup = {SETUP:?}\n"));
    let out = env.ocean_graft(&["init"]);
    assert!(out.contains(&format!("Setup: {SETUP}")), "{out}");
    env.ocean_graft(&["new", "a"]);
    let dir = session_dir(&env, "a");
    assert_eq!(read(dir.join("deps/marker")), "installed\n");
    assert_eq!(env.state()["setup"], SETUP);
}

#[test]
fn init_detects_setup_from_the_lockfile() {
    let env = Env::new(6502);
    // A lockfile ocean-graft knows, with a setup tool that is a stub on PATH.
    let repo = env.repo();
    fs::write(repo.join("Cargo.lock"), "# lock\n").unwrap();
    env.git(&repo, &["add", "-A"]);
    env.git(&repo, &["commit", "-q", "-m", "lockfile"]);
    let bin = env.root.path().join("bin");
    fs::create_dir_all(&bin).unwrap();
    let stub = bin.join("cargo");
    fs::write(
        &stub,
        "#!/bin/sh\nmkdir -p deps && echo \"$*\" > deps/marker\n",
    )
    .unwrap();
    fs::set_permissions(&stub, std::os::unix::fs::PermissionsExt::from_mode(0o755)).unwrap();
    let path = format!("{}:{}", bin.display(), std::env::var("PATH").unwrap());
    let out = env
        .command(BIN, &repo)
        .env("PATH", &path)
        .arg("init")
        .output()
        .unwrap();
    assert!(out.status.success(), "{}", stderr(&out));
    assert!(
        stdout(&out).contains("Setup: cargo fetch"),
        "{}",
        stdout(&out)
    );
    env.ocean_graft(&["new", "a"]);
    assert_eq!(read(session_dir(&env, "a").join("deps/marker")), "fetch\n");
}

#[test]
fn flags_win_over_the_config_file_and_no_setup_runs_none() {
    let env = Env::new(6504);
    commit_config(&env, "setup = \"exit 1\"\n");
    // --setup replaces the file's (failing) command.
    env.ocean_graft(&["init", "--setup", SETUP]);
    env.ocean_graft(&["new", "a"]);
    assert!(session_dir(&env, "a").join("deps/marker").exists());

    let env = Env::new(6506);
    commit_config(&env, &format!("setup = {SETUP:?}\n"));
    let out = env.ocean_graft(&["init", "--no-setup"]);
    assert!(out.contains("Setup: none"), "{out}");
    env.ocean_graft(&["new", "a"]);
    assert!(!session_dir(&env, "a").join("deps").exists());
    let both = env.ocean_graft_in(&env.repo(), &["init", "--no-setup", "--setup", "x"]);
    assert!(!both.status.success(), "--no-setup and --setup together");
}

#[test]
fn setup_runs_with_the_node_version_the_repository_pins() {
    let env = Env::new(6508);
    let nvm = env.root.path().join("nvm");
    let pinned = nvm.join("versions/node/v24.20.0/bin");
    fs::create_dir_all(&pinned).unwrap();
    fs::write(pinned.join("node"), "#!/bin/sh\necho v24.20.0-from-nvm\n").unwrap();
    fs::set_permissions(
        pinned.join("node"),
        std::os::unix::fs::PermissionsExt::from_mode(0o755),
    )
    .unwrap();
    let repo = env.repo();
    fs::write(repo.join(".nvmrc"), "24.20.0\n").unwrap();
    commit_config(&env, "setup = \"mkdir -p deps && node > deps/node\"\n");
    let out = env
        .command(BIN, &repo)
        .env("NVM_DIR", &nvm)
        .arg("init")
        .output()
        .unwrap();
    assert!(out.status.success(), "{}", stderr(&out));
    assert!(
        stderr(&out).contains("setup uses Node 24.20.0"),
        "{}",
        stderr(&out)
    );
    env.ocean_graft(&["new", "a"]);
    assert_eq!(
        read(session_dir(&env, "a").join("deps/node")),
        "v24.20.0-from-nvm\n"
    );
}

/// Whether clones share blocks here (APFS, reflinks): spares exist only then.
fn clones_are_cheap(env: &Env) -> bool {
    fs::read_to_string(env.project_dir().join(".reflink")).is_ok_and(|v| v.trim() == "yes")
}

/// Each spare's name with its inode. rename(2) keeps a directory's inode,
/// so a session taken from a spare has that spare's; a clone gets a new one.
fn spare_inodes(env: &Env) -> BTreeMap<String, u64> {
    spares_of(env)
        .into_iter()
        .map(|name| {
            let ino = fs::metadata(env.project_dir().join("spares").join(&name))
                .unwrap()
                .ino();
            (name, ino)
        })
        .collect()
}

/// Run `new` and require that it took one of the spares (rather than
/// cloning the template), returning that spare's name.
fn new_takes_a_spare(env: &Env, name: &str) -> String {
    let before = spare_inodes(env);
    assert!(!before.is_empty(), "no spares to take");
    let out = with_spares(env, "2", &["new", name]);
    let ino = fs::metadata(session_dir(env, name)).unwrap().ino();
    let taken: Vec<&String> = before
        .iter()
        .filter(|(_, i)| **i == ino)
        .map(|(n, _)| n)
        .collect();
    assert_eq!(
        taken.len(),
        1,
        "{name} is not one of the spares {before:?}:\n{out}"
    );
    // ...and that spare is gone from the pool (a background fill only adds).
    let after = spares_of(env);
    assert!(
        !after.contains(taken[0]),
        "{} is still a spare: {after:?}",
        taken[0]
    );
    taken[0].clone()
}

fn wait_for_fillers(env: &Env) {
    with_spares(env, "2", &["fill-spares", "--wait"]);
}

#[test]
fn new_sessions_take_spares_and_the_pool_follows_the_template() {
    let env = Env::new(6510);
    commit_config(&env, &format!("setup = {SETUP:?}\n"));
    with_spares(&env, "2", &["init"]);
    wait_for_fillers(&env);
    if !clones_are_cheap(&env) {
        if cfg!(target_os = "macos") {
            panic!("APFS clones are cheap, so there should be spares");
        }
        // A spare would be a full copy here: none are made.
        assert!(spares_of(&env).is_empty());
        return;
    }
    let spares = spares_of(&env);
    assert_eq!(spares.len(), 2, "{spares:?}");
    assert!(spares.iter().all(|s| s.starts_with("g1.")), "{spares:?}");

    // `new` takes one: the session is that spare, moved (the pool is down
    // to one until it is filled again)...
    let taken = new_takes_a_spare(&env, "a");
    assert!(taken.starts_with("g1."), "{taken}");
    let a = session_dir(&env, "a");
    assert_eq!(read(a.join("deps/marker")), "installed\n");
    assert_eq!(
        env.git(&a, &["branch", "--show-current"]).trim(),
        "ocean-graft/a"
    );
    assert_eq!(env.git(&a, &["status", "--porcelain"]), "");
    // ...and the session is its own copy, not shared with a spare or the template.
    fs::write(a.join("deps/marker"), "changed in a\n").unwrap();
    wait_for_fillers(&env);
    assert_eq!(spares_of(&env).len(), 2);
    new_takes_a_spare(&env, "b");
    assert_eq!(
        read(session_dir(&env, "b").join("deps/marker")),
        "installed\n"
    );

    // A new template generation: spares of the old one are never handed out.
    let repo = env.repo();
    fs::write(repo.join("src/new.txt"), "generation two\n").unwrap();
    env.git(&repo, &["add", "-A"]);
    env.git(&repo, &["commit", "-q", "-m", "g2"]);
    wait_for_fillers(&env);
    let old_spares = spare_inodes(&env);
    with_spares(&env, "2", &["refresh"]);
    with_spares(&env, "2", &["new", "c"]);
    let c_ino = fs::metadata(session_dir(&env, "c")).unwrap().ino();
    assert!(
        old_spares.values().all(|i| *i != c_ino),
        "c was given a g1 spare: {old_spares:?}"
    );
    assert_eq!(
        read(session_dir(&env, "c").join("src/new.txt")),
        "generation two\n"
    );
    wait_for_fillers(&env);
    let spares = spares_of(&env);
    assert_eq!(spares.len(), 2, "{spares:?}");
    assert!(spares.iter().all(|s| s.starts_with("g2.")), "{spares:?}");

    // Turned off: the pool is removed, and sessions are cloned as before.
    with_spares(&env, "0", &["fill-spares", "--wait"]);
    assert!(!env.project_dir().join("spares").exists());
    assert!(!env.project_dir().join(".spares-removed").exists());
    with_spares(&env, "0", &["new", "d"]);
    assert_eq!(
        read(session_dir(&env, "d").join("deps/marker")),
        "installed\n"
    );
}

#[test]
fn gc_removes_spares_of_old_generations() {
    let env = Env::new(6512);
    commit_config(&env, &format!("setup = {SETUP:?}\n"));
    with_spares(&env, "1", &["init"]);
    with_spares(&env, "1", &["fill-spares", "--wait"]);
    if !clones_are_cheap(&env) {
        return;
    }
    assert_eq!(spares_of(&env).len(), 1);
    let repo = env.repo();
    fs::write(repo.join("src/new.txt"), "two\n").unwrap();
    env.git(&repo, &["add", "-A"]);
    env.git(&repo, &["commit", "-q", "-m", "g2"]);
    // Refresh with no fillers, so only gc can clear the g1 spare.
    with_spares(&env, "0", &["refresh"]);
    let stale = spares_of(&env);
    assert!(
        stale.iter().all(|s| s.starts_with("g1.")) && stale.len() == 1,
        "{stale:?}"
    );
    let out = with_spares(&env, "1", &["gc"]);
    assert!(
        out.contains(&format!("Removed spares/{}", stale[0])),
        "{out}"
    );
    assert!(spares_of(&env).is_empty());
}

#[test]
fn spares_are_hidden_from_sandboxed_commands() {
    if !cfg!(target_os = "macos") {
        return; // the Linux sandbox hides the whole project dir the same way
    }
    let env = Env::new(6514);
    commit_config(&env, &format!("setup = {SETUP:?}\n"));
    with_spares(&env, "1", &["init"]);
    with_spares(&env, "1", &["fill-spares", "--wait"]);
    with_spares(&env, "1", &["new", "a"]);
    wait_for_fillers(&env);
    let spares = env.project_dir().join("spares");
    let one = spares_of(&env).pop().expect("a spare");
    let target = spares.join(one).join("deps/marker");
    let out = env
        .command(BIN, &env.repo())
        .env("OCEAN_GRAFT_SPARES", "0")
        .args(["exec", "--sandbox", "a", "--", "cat"])
        .arg(&target)
        .output()
        .unwrap();
    assert!(
        !out.status.success(),
        "a sandboxed command read {}",
        Path::new(&target).display()
    );
}

/// A tool stub on PATH that records it ran by writing into the tree.
fn stub_path(env: &Env, tools: &[(&str, &str)]) -> String {
    let bin = env.root.path().join("bin");
    fs::create_dir_all(&bin).unwrap();
    for (name, dir) in tools {
        let stub = bin.join(name);
        fs::write(
            &stub,
            format!("#!/bin/sh\nmkdir -p {dir} && echo \"{name} $*\" > {dir}/marker\n"),
        )
        .unwrap();
        fs::set_permissions(&stub, std::os::unix::fs::PermissionsExt::from_mode(0o755)).unwrap();
    }
    format!("{}:{}", bin.display(), std::env::var("PATH").unwrap())
}

fn commit_files(env: &Env, files: &[(&str, &str)]) {
    let repo = env.repo();
    for (name, body) in files {
        fs::write(repo.join(name), body).unwrap();
    }
    env.git(&repo, &["add", "-A"]);
    env.git(&repo, &["commit", "-q", "-m", "files"]);
}

/// `ocean-graft args` in the repository with extra environment, requiring success.
fn run_with(env: &Env, vars: &[(&str, &str)], args: &[&str]) -> std::process::Output {
    let mut cmd = env.command(BIN, &env.repo());
    for (k, v) in vars {
        cmd.env(k, v);
    }
    let out = cmd.args(args).output().unwrap();
    assert!(
        out.status.success(),
        "ocean-graft {args:?} failed:\n{}{}",
        stdout(&out),
        stderr(&out)
    );
    out
}

const FULL_COPIES: (&str, &str) = ("OCEAN_GRAFT_TEST_FULL_COPIES", "1");

#[test]
fn a_detected_install_into_the_tree_runs_only_where_clones_are_cheap() {
    // Where clones are full copies: skipped, with the way to turn it on.
    // Only the clone backend can make full copies (overlay sessions, the
    // default as root on Linux, are always cheap), so pin it.
    let env = Env::new(6516);
    commit_files(&env, &[("package-lock.json", "{}")]);
    let path = stub_path(&env, &[("npm", "node_modules")]);
    let out = run_with(
        &env,
        &[("PATH", &path), FULL_COPIES],
        &["init", "--backend", "clone"],
    );
    let text = stdout(&out);
    assert!(text.contains("Setup: none."), "{text}");
    assert!(text.contains("`npm ci` was detected but not run"), "{text}");
    assert!(
        text.contains("setup = \"npm ci\" in ocean-graft.toml"),
        "{text}"
    );
    assert_eq!(env.state()["setup"], serde_json::Value::Null);
    run_with(&env, &[("PATH", &path), FULL_COPIES], &["new", "a"]);
    assert!(!session_dir(&env, "a").join("node_modules").exists());

    // A refresh after ocean-graft.toml changes applies the same rule.
    commit_files(&env, &[("ocean-graft.toml", "test = \"true\"\n")]);
    run_with(&env, &[("PATH", &path), FULL_COPIES], &["refresh"]);
    run_with(&env, &[("PATH", &path), FULL_COPIES], &["new", "b"]);
    assert!(!session_dir(&env, "b").join("node_modules").exists());
    assert_eq!(env.state()["setup"], serde_json::Value::Null);

    // Where clones are cheap (APFS, reflinks, the overlay backend): it runs.
    let env = Env::new(6518);
    commit_files(&env, &[("package-lock.json", "{}")]);
    let path = stub_path(&env, &[("npm", "node_modules")]);
    let out = run_with(&env, &[("PATH", &path)], &["init"]);
    run_with(&env, &[("PATH", &path)], &["new", "a"]);
    let installed = session_dir(&env, "a").join("node_modules/marker");
    if clones_are_cheap(&env) || env.state()["backend"] == "overlay" {
        assert!(stdout(&out).contains("Setup: npm ci"), "{}", stdout(&out));
        assert_eq!(read(installed), "npm ci\n");
    } else {
        // Linux CI as a normal user: ext4 has no reflinks.
        assert!(
            stdout(&out).contains("was detected but not run"),
            "{}",
            stdout(&out)
        );
        assert!(!installed.exists());
    }
}

#[test]
fn first_use_through_mcp_follows_the_same_rule() {
    let env = Env::new(6520);
    // The clone backend (see above); ocean-graft.toml gives no setup, so the
    // detected one applies.
    commit_files(
        &env,
        &[
            ("package-lock.json", "{}"),
            ("ocean-graft.toml", "backend = \"clone\"\n"),
        ],
    );
    let path = stub_path(&env, &[("npm", "node_modules")]);
    let out = run_with(
        &env,
        &[("PATH", &path), FULL_COPIES],
        &["api", "fork", r#"{"name":"a"}"#],
    );
    assert!(
        stderr(&out).contains("`npm ci` was detected but not run"),
        "{}",
        stderr(&out)
    );
    assert!(!session_dir(&env, "a").join("node_modules").exists());
    assert_eq!(env.state()["setup"], serde_json::Value::Null);
}

#[test]
fn setups_that_write_nothing_into_the_tree_and_explicit_ones_always_run() {
    // cargo fetch fills a cache outside the tree: run even with full copies.
    let env = Env::new(6522);
    commit_files(&env, &[("Cargo.lock", "# lock\n")]);
    let path = stub_path(&env, &[("cargo", "deps")]);
    let out = run_with(&env, &[("PATH", &path), FULL_COPIES], &["init"]);
    assert!(
        stdout(&out).contains("Setup: cargo fetch"),
        "{}",
        stdout(&out)
    );

    // An explicit setup in ocean-graft.toml always runs.
    let env = Env::new(6524);
    commit_files(&env, &[("package-lock.json", "{}")]);
    commit_config(&env, &format!("setup = {SETUP:?}\n"));
    let out = run_with(&env, &[FULL_COPIES], &["init"]);
    assert!(
        stdout(&out).contains(&format!("Setup: {SETUP}")),
        "{}",
        stdout(&out)
    );
    run_with(&env, &[FULL_COPIES], &["new", "a"]);
    assert_eq!(
        read(session_dir(&env, "a").join("deps/marker")),
        "installed\n"
    );

    // So does --setup.
    let env = Env::new(6526);
    commit_files(&env, &[("package-lock.json", "{}")]);
    let path = stub_path(&env, &[("npm", "node_modules")]);
    run_with(
        &env,
        &[("PATH", &path), FULL_COPIES],
        &["init", "--setup", "npm ci"],
    );
    run_with(&env, &[("PATH", &path), FULL_COPIES], &["new", "a"]);
    assert_eq!(
        read(session_dir(&env, "a").join("node_modules/marker")),
        "npm ci\n"
    );
}

#[test]
fn python_lockfiles_are_not_detected_but_an_explicit_setup_runs() {
    // A virtualenv holds absolute paths into the template: a session's
    // .venv/bin/pytest would run the template's interpreter and sources.
    let env = Env::new(6528);
    commit_files(&env, &[("pyproject.toml", ""), ("uv.lock", "")]);
    let path = stub_path(&env, &[("uv", ".venv"), ("poetry", ".venv")]);
    let out = run_with(&env, &[("PATH", &path)], &["init"]);
    assert!(
        stdout(&out).contains("Setup: none, so sessions"),
        "{}",
        stdout(&out)
    );
    run_with(&env, &[("PATH", &path)], &["new", "a"]);
    assert!(!session_dir(&env, "a").join(".venv").exists());

    let env = Env::new(6530);
    commit_files(&env, &[("pyproject.toml", ""), ("poetry.lock", "")]);
    let path = stub_path(&env, &[("poetry", ".venv")]);
    let out = run_with(
        &env,
        &[("PATH", &path)],
        &["api", "fork", r#"{"name":"a"}"#],
    );
    assert!(
        !session_dir(&env, "a").join(".venv").exists(),
        "{}",
        stderr(&out)
    );

    let env = Env::new(6532);
    commit_files(&env, &[("pyproject.toml", ""), ("uv.lock", "")]);
    commit_config(&env, "setup = \"uv sync --frozen\"\n");
    let path = stub_path(&env, &[("uv", ".venv")]);
    run_with(&env, &[("PATH", &path)], &["init"]);
    run_with(&env, &[("PATH", &path)], &["new", "a"]);
    assert_eq!(
        read(session_dir(&env, "a").join(".venv/marker")),
        "uv sync --frozen\n"
    );
}

/// A fake nvm with Node `version` installed, whose `node` prints where it is from.
fn fake_nvm(env: &Env, version: &str) -> PathBuf {
    let nvm = env.root.path().join("nvm");
    let bin = nvm.join(format!("versions/node/v{version}/bin"));
    fs::create_dir_all(&bin).unwrap();
    fs::write(
        bin.join("node"),
        format!("#!/bin/sh\necho v{version}-from-nvm\n"),
    )
    .unwrap();
    fs::set_permissions(
        bin.join("node"),
        std::os::unix::fs::PermissionsExt::from_mode(0o755),
    )
    .unwrap();
    nvm
}

#[test]
fn exec_run_and_services_use_the_pinned_node() {
    let env = Env::new(6534);
    let nvm = fake_nvm(&env, "24.20.0");
    let nvm = nvm.to_str().unwrap();
    commit_files(&env, &[(".nvmrc", "24.20.0\n")]);
    run_with(&env, &[("NVM_DIR", nvm)], &["init", "--no-setup"]);
    run_with(&env, &[("NVM_DIR", nvm)], &["new", "a"]);

    let out = run_with(&env, &[("NVM_DIR", nvm)], &["exec", "a", "--", "node"]);
    assert_eq!(stdout(&out), "v24.20.0-from-nvm\n", "{}", stderr(&out));
    let out = run_with(
        &env,
        &[("NVM_DIR", nvm)],
        &["exec", "a", "--", "sh", "-c", "node"],
    );
    assert_eq!(stdout(&out), "v24.20.0-from-nvm\n", "{}", stderr(&out));
    let out = run_with(&env, &[("NVM_DIR", nvm)], &["run", "a", "--", "node"]);
    assert!(
        stdout(&out).contains("v24.20.0-from-nvm"),
        "{}",
        stdout(&out)
    );

    run_with(
        &env,
        &[("NVM_DIR", nvm)],
        &[
            "serve",
            "a",
            "--",
            "sh",
            "-c",
            "node > node.txt; exec sleep 300",
        ],
    );
    let written = session_dir(&env, "a").join("node.txt");
    let deadline = std::time::Instant::now() + std::time::Duration::from_secs(20);
    while read_or_empty(&written).is_empty() && std::time::Instant::now() < deadline {
        std::thread::sleep(std::time::Duration::from_millis(50));
    }
    assert_eq!(read(&written), "v24.20.0-from-nvm\n");
    env.ocean_graft(&["stop", "a"]);
}

#[test]
fn a_pin_nvm_does_not_have_is_reported_and_the_node_on_path_is_used() {
    let env = Env::new(6536);
    let nvm = fake_nvm(&env, "22.1.0"); // not the pinned version
    let nvm = nvm.to_str().unwrap();
    commit_files(&env, &[(".nvmrc", "24.20.0\n")]);
    let path = stub_path(&env, &[]);
    fs::write(
        env.root.path().join("bin/node"),
        "#!/bin/sh\necho node-on-path\n",
    )
    .unwrap();
    fs::set_permissions(
        env.root.path().join("bin/node"),
        std::os::unix::fs::PermissionsExt::from_mode(0o755),
    )
    .unwrap();
    commit_config(&env, "setup = \"mkdir -p deps && node > deps/node\"\n");
    let vars = [("NVM_DIR", nvm), ("PATH", path.as_str())];
    let out = run_with(&env, &vars, &["init"]);
    let why = "pins Node 24.20.0 (.nvmrc or .node-version), but nvm has no v24.20.0; using the Node on PATH (install it with: nvm install 24.20.0)";
    assert!(stderr(&out).contains(why), "{}", stderr(&out));
    run_with(&env, &vars, &["new", "a"]);
    assert_eq!(
        read(session_dir(&env, "a").join("deps/node")),
        "node-on-path\n"
    );
    let out = run_with(&env, &vars, &["exec", "a", "--", "node"]);
    assert_eq!(stdout(&out), "node-on-path\n");
    assert!(stderr(&out).contains(why), "{}", stderr(&out));
}

fn read_or_empty(path: &Path) -> String {
    fs::read_to_string(path).unwrap_or_default()
}
