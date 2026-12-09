#!/usr/bin/env bash
set -euo pipefail

echo "🌱 RivalUp Twin Islands — Private GitHub + Fly.io Auto-Deploy Setup"
echo "==================================================================="
echo ""

if [ ! -d ".git" ]; then
  git init -b main
fi

git add .
if ! git diff --cached --quiet; then
  git commit -m "Initial RivalUp Twin Islands v2 full-stack PWA"
fi

if command -v gh >/dev/null 2>&1; then
  echo "Detected GitHub CLI (gh). Checking login..."
  if ! gh auth status >/dev/null 2>&1; then
    gh auth login
  fi
  read -r -p "Private GitHub repo name [rivalup-twin-islands]: " REPO_NAME
  REPO_NAME="${REPO_NAME:-rivalup-twin-islands}"
  gh repo create "$REPO_NAME" --private --source=. --remote=origin --push

  read -r -p "Luis's GitHub username to invite as collaborator (leave blank to skip): " COLLAB
  if [ -n "$COLLAB" ]; then
    OWNER=$(gh api user --jq .login)
    gh api -X PUT "repos/$OWNER/$REPO_NAME/collaborators/$COLLAB" -f permission=push
    echo "✅ Invited $COLLAB to $OWNER/$REPO_NAME!"
  fi

  if command -v fly >/dev/null 2>&1; then
    echo ""
    read -r -p "Set FLY_API_TOKEN secret in GitHub so every push auto-deploys to Fly.io? [y/N]: " SET_FLY
    if [[ "$SET_FLY" =~ ^[Yy]$ ]]; then
      TOKEN=$(fly tokens create deploy -x 999999h)
      gh secret set FLY_API_TOKEN --body "$TOKEN"
      echo "✅ Auto-deploy enabled! Any push to main now tests & deploys to Fly.io automatically."
    fi
  fi
else
  echo "GitHub CLI (gh) not found — using standard git push."
  echo "1. Create a NEW PRIVATE repository at https://github.com/new (leave it empty, no README)."
  echo "2. Paste the repository URL below (e.g. https://github.com/<you>/rivalup-twin-islands.git):"
  read -r -p "GitHub repo URL: " REPO_URL
  git remote remove origin 2>/dev/null || true
  git remote add origin "$REPO_URL"
  git push -u origin main
  echo ""
  echo "✅ Pushed to $REPO_URL!"
  echo "Next: in GitHub -> Settings -> Collaborators, invite Luis."
  echo "Optional auto-deploy: run 'fly tokens create deploy' and add it as GitHub Secret FLY_API_TOKEN."
fi
