//! Spares: clones of the latest template made ahead of time, so that a new
//! session from the template is one rename instead of a clone.
//!
//! On the clone backend a session is a clone of the whole template, and
//! clonefile(2) takes time in proportion to the number of entries: installed
//! dependencies are most of them (ocean-platform: 49,000 entries, about
//! 500 ms, against 25 ms without node_modules). Splitting the clone over
//! threads does not help on APFS (measured slower). So the clone is made
//! before anyone waits for it, in the background, and `new` takes a finished
//! one with rename(2), which is atomic: two sessions can never get the same
//! spare.
//!
//! Only on the clone backend, and only where clones are cheap (APFS,
//! reflinks): there a spare costs metadata (about 27 MB for ocean-platform),
//! not data. OCEAN_GRAFT_SPARES sets how many are kept (default 2, 0 for
//! none).
//!
//! Layout: `spares/g<generation>.<stamp>` is a finished spare of that
//! template generation; `spares/.building-<pid>` is one being cloned. A spare
//! appears under its final name only once complete, so whatever has that
//! name can be taken.

use crate::ops;
use crate::project::{Backend, Project};
use crate::sys;
use anyhow::{Context, Result};
use std::os::unix::io::AsRawFd;
use std::path::Path;
use std::time::{Duration, Instant};

const DIR: &str = "spares";
/// Where a pool being removed is moved first (see `fill`).
const REMOVED: &str = ".spares-removed";
const DEFAULT: usize = 2;
const MAX: usize = 16;

/// How many spares to keep (OCEAN_GRAFT_SPARES, default 2).
pub fn wanted() -> usize {
    std::env::var("OCEAN_GRAFT_SPARES")
        .ok()
        .and_then(|v| v.trim().parse::<usize>().ok())
        .unwrap_or(DEFAULT)
        .min(MAX)
}

fn prefix(generation: u32) -> String {
    format!("g{generation}.")
}

/// Whether this project keeps spares at all.
pub fn enabled(p: &Project) -> bool {
    wanted() > 0 && p.state.backend == Backend::Clone && ops::checkpoints_are_cheap(p)
}

/// Move a finished spare of `generation` to `dst` (which must not exist).
/// Called with the project lock held. False when there is none to take.
pub fn take(p: &Project, generation: u32, dst: &Path) -> bool {
    let Ok(entries) = std::fs::read_dir(p.dir.join(DIR)) else {
        return false;
    };
    let prefix = prefix(generation);
    for entry in entries.flatten() {
        if !entry.file_name().to_string_lossy().starts_with(&prefix) {
            continue;
        }
        // Another process may take the same one first: then rename fails
        // (ENOENT) and the next is tried.
        if std::fs::rename(entry.path(), dst).is_ok() {
            return true;
        }
    }
    false
}

/// Top the spares up in a detached process, so the caller never waits for
/// a clone. Best effort: a fork without a spare still works, only slower.
pub fn fill_in_background(p: &Project) {
    if !enabled(p) {
        return;
    }
    crate::hook::spawn_detached(&[
        "--project".as_ref(),
        p.dir.as_os_str(),
        "fill-spares".as_ref(),
    ]);
}

/// Remove spares of generations other than the latest (gc).
pub fn prune(p: &Project) -> Vec<String> {
    let latest = prefix(p.latest().id);
    let mut removed = Vec::new();
    let Ok(entries) = std::fs::read_dir(p.dir.join(DIR)) else {
        return removed;
    };
    for entry in entries.flatten() {
        let name = entry.file_name().to_string_lossy().into_owned();
        // `.building-*` belongs to a running filler (it holds spares.lock);
        // the next fill clears one whose filler died.
        if name.starts_with('.') || name.starts_with(&latest) {
            continue;
        }
        if sys::remove_tree(entry.path()).is_ok() {
            removed.push(format!("{DIR}/{name}"));
        }
    }
    removed
}

/// A spare taken this recently means more sessions may be on their way.
const QUIET: Duration = Duration::from_secs(2);
/// Clone anyway after this long, however busy the project is.
const QUIET_MAX_WAIT: Duration = Duration::from_secs(60);

/// Wait until no spare has been taken for QUIET (every take renames an
/// entry out of `spares/`, which updates its mtime). On APFS a large clone
/// stalls every rename on the volume until it is done (measured: about
/// 0.4 s for ocean-platform, for directories and files alike), taking a
/// spare included. Cloning in the middle of a burst of new sessions would
/// make each wait for it; after the burst, nobody is waiting.
fn wait_for_quiet(spares: &Path) {
    let deadline = Instant::now() + QUIET_MAX_WAIT;
    loop {
        let since = std::fs::metadata(spares)
            .and_then(|m| m.modified())
            .ok()
            .and_then(|t| t.elapsed().ok())
            .unwrap_or(QUIET);
        if since >= QUIET || Instant::now() >= deadline {
            return;
        }
        std::thread::sleep(QUIET - since);
    }
}

/// Bring the spares of the latest generation up to `wanted()`, removing
/// those of other generations and the leftovers of fills that died. Runs
/// without the project lock (a clone takes a while; templates are never
/// modified, so none is needed to read one); `spares.lock` keeps it to one
/// filler per project. With `wait` (an explicit fill), waits for a running
/// filler instead of leaving the work to it, and clones at once; without,
/// it is a background fill and waits for a quiet moment first (see
/// `wait_for_quiet`). Returns how many spares it made.
pub fn fill(dir: &Path, wait: bool) -> Result<usize> {
    let want = wanted();
    let lock = std::fs::File::options()
        .create(true)
        .truncate(false)
        .write(true)
        .open(dir.join("spares.lock"))
        .with_context(|| format!("could not open the spares lock in {}", dir.display()))?;
    let mode = if wait {
        libc::LOCK_EX
    } else {
        libc::LOCK_EX | libc::LOCK_NB
    };
    loop {
        if unsafe { libc::flock(lock.as_raw_fd(), mode) } == 0 {
            break;
        }
        let err = std::io::Error::last_os_error();
        match err.raw_os_error() {
            Some(libc::EINTR) => continue,
            Some(libc::EWOULDBLOCK) => return Ok(0), // another filler is at it
            _ => return Err(err).context("could not take the spares lock"),
        }
    }
    let spares = dir.join(DIR);
    let mut made = 0;
    // Bounded: sessions taking spares meanwhile can make it go round again,
    // but never forever.
    for _ in 0..(want * 4 + 4) {
        let (generation, template) = {
            let p = Project::open(dir.to_path_buf())?;
            if !enabled(&p) {
                // Turned off (or never possible here): nothing may be left.
                // The pool is moved aside while the project lock is held
                // (spares are taken under it), so a `new` sees all of it or
                // none of it, never a spare half deleted; then it is removed
                // without holding anyone up. One filler at a time (we hold
                // spares.lock), so a leftover of this name is from a filler
                // that died.
                let aside = dir.join(REMOVED);
                sys::remove_tree(&aside).ok();
                let moved = spares.exists() && std::fs::rename(&spares, &aside).is_ok();
                drop(p);
                if moved {
                    sys::remove_tree(&aside).ok();
                }
                return Ok(made);
            }
            let latest = p.latest();
            (latest.id, p.abs(&latest.layers[0]))
        }; // project lock released here
        std::fs::create_dir_all(&spares)?;
        let prefix = prefix(generation);
        let mut have = 0;
        for entry in std::fs::read_dir(&spares)?.flatten() {
            if entry.file_name().to_string_lossy().starts_with(&prefix) {
                have += 1;
            } else {
                // Another generation's, or a build whose filler died (we
                // hold the lock, so no build is running).
                sys::remove_tree(entry.path()).ok();
            }
        }
        if have >= want {
            break;
        }
        if !wait {
            wait_for_quiet(&spares);
        }
        let building = spares.join(format!(".building-{}", std::process::id()));
        sys::remove_tree(&building).ok();
        if let Err(err) = sys::clone_tree(&template, &building) {
            sys::remove_tree(&building).ok();
            return Err(err);
        }
        let stamp = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .map(|d| d.as_nanos())
            .unwrap_or_default();
        std::fs::rename(&building, spares.join(format!("{prefix}{stamp}")))?;
        made += 1;
    }
    Ok(made)
}
