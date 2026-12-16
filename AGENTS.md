# AGENTS.md

## Node version

Start every shell command that runs Node, pnpm or Astro with `source ~/.nvm/nvm.sh && nvm use`, which switches to the version in `.nvmrc`. Each command runs in a fresh shell, so chain it in the same command:

```sh
source ~/.nvm/nvm.sh && nvm use && pnpm test:smoke
```

`.nvmrc` is the project's Node version; the shell's default Node may differ. Without `nvm use`, Astro can exit with "Node.js vX is not supported by Astro!".
