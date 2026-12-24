export type { ChangelogVersion, ChangelogItem, ChangeType } from "./types";
export { changelogVersions } from "./data";

import { changelogVersions } from "./data";

export function getLatestVersionString(): string {
  return changelogVersions[0].version;
}
