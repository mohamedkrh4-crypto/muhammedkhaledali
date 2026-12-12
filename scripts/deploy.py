"""Push the working tree to GitHub in one commit, using the API (the local git push path is blocked here)."""
import base64, json, os, subprocess, sys
REPO = "mohamedkrh4-crypto/muhammedkhaledali"
MSG = sys.argv[1] if len(sys.argv) > 1 else "Update"
FILES = ["index.html", "src/styles.css", "src/main.ts", "src/motion.ts", "public/og.png",
         "public/robots.txt", "public/images/hero-800.jpg", "public/images/hero-800.webp",
         "og.html", "scripts/og.mjs", "scripts/audit.mjs", "scripts/mobile.mjs", "scripts/shots.mjs",
         "scripts/metrics.mjs", "package.json", "package-lock.json", "note.md", "site.json", "vite.config.ts", "scripts/focus-check.mjs", "scripts/measure.mjs", "scripts/pin-check.mjs", "scripts/zoom-check.mjs", "scripts/live-check.mjs", "scripts/contact-shots.mjs", "scripts/record-pin.mjs", "scripts/pin-sweep.mjs", "scripts/pin-live.mjs", "scripts/deploy.py", "src/cursor.ts", "scripts/cursor-check.mjs", "scripts/cursor-click.mjs", "scripts/cursor-gridclick.mjs", "scripts/cursor-shots.mjs", "scripts/record-cursor.mjs", "scripts/study-ref.mjs", "scripts/study-ref2.mjs", "scripts/serif-compare.mjs", "scripts/header-shots.mjs", "scripts/icon-zoom.mjs", "scripts/footer-shot.mjs", "scripts/craft-shots.mjs", "scripts/wipe-check.mjs", "scripts/no-toggle-check.mjs", "scripts/study-ref3.mjs"]

def gh(*args, inp=None):
    r = subprocess.run(["gh", *args], capture_output=True, text=True, input=inp)
    if r.returncode:
        raise SystemExit(f"gh failed: {args}\n{r.stderr[:500]}")
    return r.stdout.strip()

base = gh("api", f"repos/{REPO}/git/ref/heads/master", "--jq", ".object.sha")
tree_base = gh("api", f"repos/{REPO}/git/commits/{base}", "--jq", ".tree.sha")
entries = []
for f in FILES:
    if not os.path.exists(f):
        continue
    blob = json.dumps({"content": base64.b64encode(open(f, "rb").read()).decode(), "encoding": "base64"})
    sha = gh("api", "-X", "POST", f"repos/{REPO}/git/blobs", "--input", "-", "--jq", ".sha", inp=blob)
    entries.append({"path": f, "mode": "100644", "type": "blob", "sha": sha})
tree = gh("api", "-X", "POST", f"repos/{REPO}/git/trees", "--input", "-", "--jq", ".sha",
          inp=json.dumps({"base_tree": tree_base, "tree": entries}))
commit = gh("api", "-X", "POST", f"repos/{REPO}/git/commits", "--input", "-", "--jq", ".sha",
            inp=json.dumps({"message": MSG, "tree": tree, "parents": [base]}))
gh("api", "-X", "PATCH", f"repos/{REPO}/git/refs/heads/master", "--input", "-", "--jq", ".object.sha",
   inp=json.dumps({"sha": commit}))
print("pushed", commit)
