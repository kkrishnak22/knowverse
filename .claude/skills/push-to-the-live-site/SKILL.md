---
name: push-to-the-live-site
description: Commit, push to GitHub and wait for the GitHub Pages deploy of Knowverse with one command. Use whenever the owner says push, commit and push, ship it, put it on GitHub or Pages, or deploy.
---

# Push to the live site

One command does it all and prints only a few lines (keeps tokens low; never run the git steps by hand):

```
npm run ship -- "<Area>: <what changed, one line>"
```

It runs `npm run check` (stops and prints the failing tests if any fail), commits everything with
the message and the co-author line, pushes to `main`, waits for the Pages deploy and prints the
live link (https://kkrishnak22.github.io/knowverse/) or the failed run's link.

- Write the message yourself from what this session changed; one line, plain words.
- Run it in the background (`run_in_background`), since the deploy wait takes a few minutes, and
  report the printed lines when it finishes.
- If the checks fail, fix them first; never skip them.
