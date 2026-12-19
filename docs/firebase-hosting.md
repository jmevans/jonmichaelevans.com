# Deploy jonmichaelevans.com

Use **Firebase Hosting** for the static website. The canonical URL and link previews already use `https://jonmichaelevans.com`. Firebase serves the site from the selected project's default Hosting site. Choose a dedicated project if its existing default site is already in use.

## Test on your computer

Open the project folder containing `firebase.json` and `package.json`. In the download, this is `website/`. Use Node.js 22 or 24 and npm. The first Firebase command downloads the CLI version pinned in `package.json` through `npx`.

```sh
npm ci
npm run test:hosting
npm run firebase:serve
```

Open [the local site](http://127.0.0.1:5050/) and [Activities](http://127.0.0.1:5050/#activities). Both commands use the local Hosting emulator with a demo ID and require no Firebase login. Stop the server with Ctrl+C before running another emulator command. Rebuild after editing the source.

## Choose the Firebase project once

1. In the [Firebase console](https://console.firebase.google.com/), create or select the project for this website. Open **Hosting** and complete the welcome steps if prompted. The repository already has a Hosting configuration. Skip `firebase init` to preserve it.
2. Run `npm run firebase:setup`. Sign in, select the project by its Firebase project ID and give it the alias `default`. The alias lives in the local, Git-ignored `.firebaserc`.
3. Run `npm run firebase -- use` to verify the selected project. The project ID is separate from the custom domain. To override the selection for one command, append `-- --project YOUR_PROJECT_ID` to the preview or deploy command.

## Preview and publish

Run `npm run firebase:preview` to update the `review` channel. The CLI prints a temporary URL that expires after seven days. **Anyone with the URL can open the preview.** Check the copy, photos, links and public résumé before uploading. The offline file stays local.

When ready to publish, run the following command.

```sh
npm run deploy
```

This updates the live Hosting site and every domain already connected to it. Open the `.web.app` URL printed by the CLI and verify the site before connecting a new domain. Git pushes alone do not publish this project.

## Connect the custom domain

1. In **Hosting**, open the same site and choose **Add custom domain**. Enter `jonmichaelevans.com`. If the domain already serves another website, use **Advanced Setup** to prepare the certificate before moving traffic.
2. At your DNS provider, use the exact names and values shown by the wizard. Keep the ownership TXT record in place. Change only the requested website records for this domain. Leave email and unrelated verification records intact.
3. Add `www.jonmichaelevans.com` as a second custom domain, choose the redirect option and set the destination to `jonmichaelevans.com`. Follow the separate DNS instructions for `www`.
4. Wait for Firebase to show **Connected** and provision HTTPS. Verify [the homepage](https://jonmichaelevans.com/), [Travel](https://jonmichaelevans.com/#travel), [the link preview](https://jonmichaelevans.com/beyond-the-work.jpg), [the public PDF](https://jonmichaelevans.com/assets/resume.pdf) and [the www redirect](https://www.jonmichaelevans.com/).

## Future releases

- Run `npm run test:hosting` after changes. For the full browser tests, install Chromium with `npx playwright install chromium` and run `npm test`.
- Install Bun before uploading. Both preview and live uploads run `bun run build` through the Hosting predeploy hook. A failed build stops the upload. The build recreates `dist/site/` so removed assets stay out of the release.
- Firebase serves the book at the domain root. Share chapter links such as `/#work` and `/#activities`. The browser handles the fragment. Missing files return a real 404.
- Browsers revalidate HTML, JavaScript and the public PDF on each visit. Images and fonts can stay cached for one hour. Give a replacement image a new filename if it must appear immediately.
- For a rollback, open **Hosting → Release history**, find a known working release and select **Roll back** from its menu. Correct the source before the next deployment.

See Firebase's [CLI and project aliases](https://firebase.google.com/docs/cli), [preview channels and releases](https://firebase.google.com/docs/hosting/test-preview-deploy), [custom domains](https://firebase.google.com/docs/hosting/custom-domain) and [rollback instructions](https://firebase.google.com/docs/hosting/manage-hosting-resources).
