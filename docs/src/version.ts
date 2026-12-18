import packageMetadata from '../../package.json';

export const packageVersion = packageMetadata.version;
/** npm dist-tag for prereleases (beta, alpha); undefined for releases published to `latest`. */
export const distTag: string | undefined = packageVersion.split('-')[1]?.split('.')[0];
/** Shown in the header and install notes. 0.x releases are not yet stable even without a prerelease tag. */
export const releaseLabel = distTag ?? (packageVersion.startsWith('0.') ? 'pre-1.0' : 'stable');
export const packageName = packageMetadata.name;
