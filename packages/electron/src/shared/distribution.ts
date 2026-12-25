/**
 * Where this build of the app comes from. Update checks, release and issue
 * links, and analytics all read this file. `build.publish` in package.json
 * repeats the repository, because electron-builder cannot import it.
 */
export const DISTRIBUTION_REPO = { owner: 'TimLiu1987', name: 'Nimbalyst-UI-localization' };

const REPO_URL = `https://github.com/${DISTRIBUTION_REPO.owner}/${DISTRIBUTION_REPO.name}`;
export const ISSUES_URL = `${REPO_URL}/issues`;
export const RELEASES_URL = `${REPO_URL}/releases`;

// The flags are typed `boolean` so the code behind them is not narrowed away.

/** Turn on once the repository publishes releases. */
export const AUTO_UPDATE_AVAILABLE: boolean = false;

/** Off because the built-in keys belong to the upstream PostHog and UserCurrent projects. */
export const ANALYTICS_AVAILABLE: boolean = false;

/** Off because the tip asks for a star on the upstream repository. */
export const GITHUB_STAR_TIP_AVAILABLE: boolean = false;
