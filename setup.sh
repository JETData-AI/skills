#!/bin/bash
# Installs the JET Starter skill.
#   bash setup.sh                  into ~/.claude/skills   (Claude Code; Cursor reads this folder too)
#   bash setup.sh --target DIR     into DIR, for example a project's .claude/skills
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
TARGET_DIR="${CLAUDE_CONFIG_DIR:-$HOME/.claude}/skills"
case "$1" in
  --target) [ -n "$2" ] || { echo "--target needs a folder"; exit 1; }; TARGET_DIR="$2" ;;
  "") ;;
  *) echo "Unknown option: $1  (use --target DIR)"; exit 1 ;;
esac
mkdir -p "$TARGET_DIR"
rm -rf "$TARGET_DIR/jet-starter"
cp -r "$SCRIPT_DIR/skills/jet-starter" "$TARGET_DIR/jet-starter"
cp "$SCRIPT_DIR/VERSION" "$TARGET_DIR/.jet-starter-skill.version"
echo "Installed $(head -1 "$SCRIPT_DIR/VERSION") into $TARGET_DIR/jet-starter"
echo "Start a new Claude session and say: hello JET"
