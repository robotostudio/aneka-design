import { workspace } from "@/lib/workspace";

/** The sample invite. */
export const invite = {
  from: "Jonas Weber",
  fromFirstName: "Jonas",
  project: workspace.name,
  email: `maya@${workspace.domain}`,
};
