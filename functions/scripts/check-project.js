const { GCLOUD_PROJECT, CYLUS_DEPLOY_PROJECT } = process.env;
if (!GCLOUD_PROJECT || GCLOUD_PROJECT !== CYLUS_DEPLOY_PROJECT
    || /^(vyora|demo-)/i.test(GCLOUD_PROJECT) || !/^[a-z][a-z0-9-]{4,28}[a-z0-9]$/.test(GCLOUD_PROJECT)) {
  throw new Error('Select an isolated project with --project and matching CYLUS_DEPLOY_PROJECT.');
}
